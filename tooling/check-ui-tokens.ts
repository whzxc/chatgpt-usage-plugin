import allowlist from "./ui-token-allowlist.json" with { type: "json" };
import { readFileSync } from "node:fs";
import path from "node:path";
import { deltaE2000, parseHex } from "./token-distance.ts";
import { walkFiles } from "./ui-paint.ts";

const root = path.resolve(import.meta.dirname, "..");
const designTokensPath = path.join(root, "design/tokens.css");
const uiTokensPath = path.join(root, "ui/tokens.css");
const allowedSmallDiff = new Set((allowlist.entries ?? []).map((e) => e.token));

const VALUE_NAME_RE =
  /--(?:white|black|gray|grey|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|silver|gold)\b/i;

function unwrapHostFallback(value: string) {
  const m = /^var\(\s*--[\w-]+\s*,\s*([\s\S]+)\)$/.exec(value.trim());
  return m
    ? m[1].replace(/\s+/g, " ").trim()
    : value.replace(/\s+/g, " ").trim();
}

function parseTokenBlocks(css: string, allowCssProps = false) {
  const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const selector = (block: RegExpMatchArray) =>
    block[1].replace(/\/\*[\s\S]*?\*\//g, "").trim();
  const lightBlock = blocks.find((b) => selector(b) === ":root");
  const darkBlock = blocks.find(
    (b) => selector(b) === ':root[data-theme="dark"]',
  );
  if (!lightBlock || !darkBlock) {
    throw new Error('Expected :root and :root[data-theme="dark"] blocks');
  }
  const headings: string[] = [];
  const motionTokens = new Set<string>();
  const parseDecls = (body: string, isLight = false) => {
    const map = new Map<string, string>();
    let heading;
    for (const raw of body.split(/(\/\*[\s\S]*?\*\/)|;/)) {
      if (!raw) continue;
      if (raw.startsWith("/*")) {
        heading = raw.slice(2, -2).trim();
        if (isLight) headings.push(heading);
        continue;
      }
      const compact = raw.replace(/\s+/g, " ").trim();
      if (!compact) continue;
      const m = /^(--[\w-]+)\s*:\s*([\s\S]+)$/.exec(compact);
      if (m) {
        if (map.has(m[1])) throw new Error(`Duplicate token ${m[1]}`);
        map.set(m[1], m[2].trim());
        if (isLight && heading === "Motion") motionTokens.add(m[1]);
      } else if (!allowCssProps) {
        throw new Error(`Unexpected declaration in tokens: ${compact}`);
      }
    }
    return map;
  };
  return {
    headings,
    light: parseDecls(lightBlock[2], true),
    dark: parseDecls(darkBlock[2]),
    motionTokens,
  };
}

const designCss = readFileSync(designTokensPath, "utf8");
const uiCss = readFileSync(uiTokensPath, "utf8");
const design = parseTokenBlocks(designCss, false);
const ui = parseTokenBlocks(uiCss, true);

const errors = [];
if (design.headings.length === 0 || ui.headings.length === 0) {
  errors.push(
    "Both design/tokens.css and ui/tokens.css need /* Heading */ section comments.",
  );
}
const designHeadings = ui.headings.includes("Motion")
  ? design.headings
  : design.headings.filter((heading) => heading !== "Motion");
if (JSON.stringify(designHeadings) !== JSON.stringify(ui.headings)) {
  errors.push(
    `Token section headings differ: design=[${design.headings.join(", ")}] ui=[${ui.headings.join(", ")}]`,
  );
}

for (const [key, designValue] of design.light) {
  if (VALUE_NAME_RE.test(key)) {
    errors.push(`Value-named token forbidden: ${key}`);
  }
  const uiValue = ui.light.get(key);
  if (uiValue === undefined) {
    if (!design.motionTokens.has(key)) {
      errors.push(`Token ${key} missing from ui/tokens.css :root`);
    }
  } else {
    const dVal = designValue.replace(/\s+/g, " ").trim();
    const uVal = unwrapHostFallback(uiValue);
    if (dVal !== uVal) {
      errors.push(
        `Token ${key} light fallback mismatch: design="${dVal}" ui="${uVal}"`,
      );
    }
  }
}

for (const key of ui.light.keys()) {
  if (!design.light.has(key)) {
    errors.push(
      `Extra or legacy token ${key} in ui/tokens.css not in design/tokens.css`,
    );
  }
}

for (const key of design.dark.keys()) {
  if (!design.light.has(key))
    errors.push(`Dark token ${key} missing in design :root`);
  const uiValue = ui.dark.get(key);
  if (uiValue === undefined)
    errors.push(`Dark token ${key} missing in ui/tokens.css`);
  else if (design.dark.get(key) !== unwrapHostFallback(uiValue)) {
    errors.push(`Dark token ${key} mismatch between design and ui`);
  }
}
for (const key of ui.dark.keys()) {
  if (!design.dark.has(key))
    errors.push(`Extra dark token ${key} in ui/tokens.css`);
}

const uiFiles = walkFiles(path.join(root, "ui"), /\.(css|ts|tsx)$/);
const uiUsage = new Map([...ui.light.keys()].map((k) => [k, 0]));
for (const file of uiFiles) {
  const rel = path.relative(root, file);
  const lines = readFileSync(file, "utf8").split("\n");
  for (const line of lines) {
    if (rel === "ui/tokens.css" && /^\s*--[\w-]+\s*:/.test(line)) continue;
    for (const m of line.matchAll(/var\(\s*(--[\w-]+)/g)) {
      if (uiUsage.has(m[1])) {
        uiUsage.set(m[1], (uiUsage.get(m[1]) ?? 0) + 1);
      }
    }
  }
}

for (const [key, count] of uiUsage) {
  if (count === 0) errors.push(`Unused token in ui/: ${key}`);
}

const isAlias = (value: string) => /^var\(--[\w-]+\)$/.test(value.trim());
const resolveThemeColor = (
  tokens: Map<string, string>,
  key: string,
  seen = new Set<string>(),
): string | null => {
  if (seen.has(key)) return null;
  seen.add(key);
  const val = tokens.get(key);
  if (!val) return null;
  if (parseHex(val)) return val;
  const m = /^var\((--[\w-]+)\)$/.exec(val);
  return m ? resolveThemeColor(tokens, m[1], seen) : null;
};

const effectiveDark = new Map([...design.light, ...design.dark]);
const nonAliasPaintKeys = [...design.light]
  .filter(([, value]) => !isAlias(value) && parseHex(value))
  .map(([key]) => key);
const allPaintKeys = [...design.light.keys()].filter((k) =>
  resolveThemeColor(design.light, k),
);

for (const a of nonAliasPaintKeys) {
  for (const b of allPaintKeys) {
    if (a === b) continue;
    const deLight = deltaE2000(
      resolveThemeColor(design.light, a),
      resolveThemeColor(design.light, b),
    );
    const deDark = deltaE2000(
      resolveThemeColor(effectiveDark, a),
      resolveThemeColor(effectiveDark, b),
    );
    if (deLight < 5 || deDark < 5) {
      const u = uiUsage.get(a) ?? 0;
      if (u < 3 && !allowedSmallDiff.has(a)) {
        errors.push(
          `Low-use (${u}) paint token ${a} is close to ${b} (dE light=${deLight.toFixed(2)}, dark=${deDark.toFixed(2)}); consolidate or allowlist`,
        );
      }
    }
  }
}

if (errors.length) {
  console.error("UI token policy errors:");
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}

console.log(
  `check-ui-tokens: ok (${ui.light.size} declarations, ${allowlist.entries?.length ?? 0} allowlisted exceptions)`,
);

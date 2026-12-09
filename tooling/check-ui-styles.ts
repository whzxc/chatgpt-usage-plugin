import allowlist from "./ui-style-allowlist.json" with { type: "json" };
import path from "node:path";
import { scanCssPaint, scanTsxStylePaint, walkFiles } from "./ui-paint.ts";

const root = path.resolve(import.meta.dirname, "..");
const uiDir = path.join(root, "ui");
const entries: { file: string; property: string; value: string }[] =
  allowlist.entries;
const allowed = new Set(
  entries.map((e) => `${e.file}:${e.property}:${e.value}`),
);

const findings = [];
for (const file of walkFiles(uiDir, /\.css$/)) {
  if (path.relative(root, file) === "ui/tokens.css") continue;
  findings.push(...scanCssPaint(file, root));
}
for (const file of walkFiles(uiDir, /\.tsx$/)) {
  findings.push(...scanTsxStylePaint(file, root));
}

const unallowlisted = findings.filter(
  (f) => !allowed.has(`${f.file}:${f.property}:${f.value}`),
);

if (unallowlisted.length) {
  console.error("Literal UI style violations found:");
  for (const f of unallowlisted) {
    console.error(
      `  ${f.file}:${f.line} [${f.selector}] ${f.property}: ${f.value}`,
    );
  }
  process.exit(1);
}

console.log(`check-ui-styles: ok (${findings.length} allowlisted exceptions)`);

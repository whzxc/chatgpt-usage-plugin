import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkManifests } from "./plugin-manifests.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const failures = [];

function trackedFiles(subpath = "") {
  const args = [
    "-C",
    root,
    "ls-files",
    "-z",
    "--cached",
    "--others",
    "--exclude-standard",
  ];
  if (subpath) args.push("--", subpath);
  return [
    ...new Set(
      execFileSync("git", args, { encoding: "utf8" })
        .split("\0")
        .filter(Boolean),
    ),
  ].filter((rel) => existsSync(path.join(root, rel)));
}

function stripFences(md: string) {
  return md.replace(/^```[\s\S]*?^```[ \t]*$/gm, "");
}

function headingSlugs(md: string) {
  const slugs = new Set();
  const counts = new Map();
  for (const line of stripFences(md).split(/\r?\n/)) {
    const m = /^#{1,6}\s+(.+?)\s*#*$/.exec(line);
    if (!m) continue;
    const base = m[1]
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, "")
      .replace(/\s+/g, "-");
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    slugs.add(seen === 0 ? base : `${base}-${seen}`);
  }
  return slugs;
}

const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
if (pkg.private !== true) failures.push("package.json must set private: true.");
for (const section of [
  "dependencies",
  "devDependencies",
  "optionalDependencies",
]) {
  for (const dep of Object.keys(pkg[section] ?? {})) {
    if (dep === "adg" || dep === "@whzxc/agent-design-gallery") {
      failures.push(
        `package.json ${section} must not include ${dep}; use global adg CLI.`,
      );
    }
  }
}

const lock = JSON.parse(
  readFileSync(path.join(root, "package-lock.json"), "utf8"),
);
if (
  lock.version !== pkg.version ||
  lock.packages?.[""]?.version !== pkg.version
) {
  failures.push(
    `package-lock.json version must match package.json (${pkg.version}).`,
  );
}

const releaseNotes = readFileSync(
  path.join(root, "docs/release-notes.md"),
  "utf8",
);
const topRelease = /^##\s+(\S+)/m.exec(releaseNotes)?.[1];
if (topRelease !== pkg.version) {
  failures.push(
    `docs/release-notes.md top version (${topRelease ?? "missing"}) must match package.json (${pkg.version}).`,
  );
}

try {
  await checkManifests(path.join(root, "plugins/usage"), pkg.version);
} catch (error) {
  failures.push(
    `plugins/usage manifest check failed: ${error instanceof Error ? error.message : String(error)}`,
  );
}

const allFiles = trackedFiles();
for (const rel of allFiles) {
  if (
    /(?:^|\/)(?:tests|__tests__)\/|\.(?:test|spec)\.[cm]?[jt]sx?$/.test(rel)
  ) {
    failures.push(`${rel}: persistent test files are forbidden.`);
  }
  if (
    /^(?:server|ui|runtime|tooling|plugins)\//.test(rel) &&
    /\.(?:[cm]?[jt]sx?|json)$/.test(rel) &&
    rel !== "tooling/check-repo.ts"
  ) {
    const text = readFileSync(path.join(root, rel), "utf8");
    if (/(?:\/Users\/[A-Za-z0-9._-]+\/|C:\\\\Users\\\\)/i.test(text)) {
      failures.push(`${rel}: hardcoded personal user paths are forbidden.`);
    }
    if (
      rel.startsWith("server/") &&
      rel.endsWith(".ts") &&
      /\.function\s*\(/.test(text)
    ) {
      failures.push(
        `${rel}: custom SQLite JS UDF registration (.function()) is forbidden; use standard SQL expressions.`,
      );
    }
  }
}

const agentsPath = path.join(root, "AGENTS.md");
if (existsSync(agentsPath)) {
  const chars = Array.from(readFileSync(agentsPath, "utf8")).length;
  if (chars > 1900) {
    failures.push(`AGENTS.md exceeds its 1,900 character budget (${chars}).`);
  }
}

const mdFiles = allFiles.filter((rel) => rel.endsWith(".md"));
const slugCache = new Map();
const linkPattern = /(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
for (const rel of mdFiles) {
  const abs = path.join(root, rel);
  for (const match of stripFences(readFileSync(abs, "utf8")).matchAll(
    linkPattern,
  )) {
    const target = match[1];
    if (/^(?:https?:|mailto:)/i.test(target)) continue;
    const [filePart, anchorPart] = target.split("#", 2);
    const resolved = filePart ? path.resolve(path.dirname(abs), filePart) : abs;
    if (!existsSync(resolved)) {
      failures.push(`${rel}: broken relative link -> ${target}`);
    } else if (
      anchorPart &&
      resolved.endsWith(".md") &&
      statSync(resolved).isFile()
    ) {
      let slugs = slugCache.get(resolved);
      if (!slugs) {
        slugs = headingSlugs(readFileSync(resolved, "utf8"));
        slugCache.set(resolved, slugs);
      }
      if (!slugs.has(decodeURIComponent(anchorPart).toLowerCase())) {
        failures.push(
          `${rel}: broken heading anchor #${anchorPart} in ${filePart || rel}`,
        );
      }
    }
  }
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(
    `Plugin repo check passed: ${mdFiles.length} markdown files, manifest/version parity (${pkg.version}), personal-path guard, and zero test files.`,
  );
}

import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const scriptFiles = "*.{js,jsx,cjs,mjs,ts,tsx,cts,mts}";
const files = globSync(
  [scriptFiles, `{design,runtime,server,tooling,ui}/**/${scriptFiles}`],
  { cwd: root, exclude: ["design/.adg/**"] },
).sort();
const directive =
  /^[\t /*]*(eslint-disable(?:-next-line|-line)?|@ts-(?:ignore|expect-error|nocheck))\b/m;

let violations = 0;
for (const file of files) {
  const text = readFileSync(join(root, file), "utf8");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
  visit(source);

  function visit(node) {
    if (
      node.kind === ts.SyntaxKind.JSDoc ||
      node.kind === ts.SyntaxKind.JsxText
    )
      return;
    const children = node.getChildren(source);
    if (children.length) {
      children.forEach(visit);
      return;
    }
    const start = node.getFullStart();
    const trivia = text.slice(start, node.getStart(source));
    for (const comment of trivia.matchAll(/\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g)) {
      const match = directive.exec(comment[0]);
      if (!match) continue;
      const name = match[1];
      const offset =
        start + comment.index + match.index + match[0].lastIndexOf(name);
      const { line } = source.getLineAndCharacterOfPosition(offset);
      console.error(`${file}:${line + 1}: forbidden suppression ${name}`);
      violations++;
    }
  }
}

if (violations) process.exitCode = 1;
else console.log(`check-source-directives: ok (${files.length} source files)`);

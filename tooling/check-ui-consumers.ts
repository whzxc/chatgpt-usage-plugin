import path from "node:path";
import { API, SymbolFlags, type Symbol as TsSymbol } from "typescript/sync";
import {
  isImportDeclaration,
  isExportDeclaration,
  isTypeNode,
  isIdentifier,
  isShorthandPropertyAssignment,
  type Node,
  type Declaration,
} from "typescript/ast";

const root = path.resolve(import.meta.dirname, "..");
const uiDir = path.join(root, "ui");
const configPath = path.join(uiDir, "tsconfig.json");
using api = new API({ cwd: root });
const config = api.parseConfigFile(configPath);
if (config.errors.length) {
  throw new Error(config.errors.map((error) => error.text).join("\n"));
}
using snapshot = api.createSnapshot({
  createPrograms: [
    { rootFiles: config.fileNames, compilerOptions: config.options },
  ],
});
const [program] = snapshot.operation.createdPrograms;
const project = snapshot.getProject(program.id);
if (!project) throw new Error("TypeScript did not create the UI project");
const { checker } = project;
const sources = config.fileNames
  .map((file) => program.getSourceFile(file))
  .filter(
    (source): source is NonNullable<typeof source> =>
      source !== undefined && !source.isDeclarationFile,
  );

function featureOf(file: string) {
  const rel = path.relative(uiDir, file).split(path.sep).join("/");
  if (rel.startsWith("components/ui/") || rel === "shared/status.tsx")
    return null;
  if (rel.startsWith("task/waterfall/")) return "task/waterfall";
  const parts = rel.split("/");
  if (parts.length >= 2)
    return `${parts[0]}/${parts[1].replace(/\.(tsx|ts)$/, "")}`;
  return rel.replace(/\.(tsx|ts)$/, "");
}

const sharedExports = new Map<TsSymbol, Declaration>();
for (const source of sources) {
  if (featureOf(source.fileName)) continue;
  const module = checker.getSymbolOfSourceFile(source.fileName);
  if (!module) continue;
  for (const symbol of checker.getExportsOfModule(module)) {
    const declaration = symbol.valueDeclaration?.resolve();
    if (declaration && declaration.getSourceFile() === source) {
      sharedExports.set(symbol, declaration);
    }
  }
}

type Consumer = string | TsSymbol;
const reverseEdges = new Map<TsSymbol, Set<Consumer>>();
function recordReferences(node: Node, consumer: Consumer) {
  if (
    isImportDeclaration(node) ||
    isExportDeclaration(node) ||
    isTypeNode(node)
  )
    return;

  if (isIdentifier(node)) {
    let symbol =
      node.parent && isShorthandPropertyAssignment(node.parent)
        ? checker.getShorthandAssignmentValueSymbol(node.parent)
        : checker.getSymbolAtLocation(node);
    if (symbol && symbol.flags & SymbolFlags.Alias) {
      symbol = checker.getAliasedSymbol(symbol);
    }
    if (symbol && sharedExports.has(symbol) && symbol !== consumer) {
      const edges = reverseEdges.get(symbol) ?? new Set<Consumer>();
      edges.add(consumer);
      reverseEdges.set(symbol, edges);
    }
  }
  node.forEachChild((child) => recordReferences(child, consumer));
}

for (const source of sources) {
  const feature = featureOf(source.fileName);
  if (feature) recordReferences(source, feature);
}
for (const [symbol, declaration] of sharedExports) {
  recordReferences(declaration, symbol);
}

const errors = [];
for (const [symbol, declaration] of sharedExports) {
  const queue = [symbol];
  const seen = new Set(queue);
  const consumers = new Set();
  while (queue.length) {
    const cur = queue.shift()!;
    for (const prev of reverseEdges.get(cur) ?? []) {
      if (typeof prev === "string") consumers.add(prev);
      else if (!seen.has(prev)) {
        seen.add(prev);
        queue.push(prev);
      }
    }
  }
  if (consumers.size < 2) {
    const rel = path
      .relative(root, declaration.getSourceFile().fileName)
      .split(path.sep)
      .join("/");
    errors.push(
      `${rel}#${symbol.name} has ${consumers.size} feature module consumers (${[...consumers].join(", ") || "none"})`,
    );
  }
}

if (errors.length) {
  console.error("Single-consumer or dead shared UI exports found:");
  for (const err of errors) console.error(`  ${err}`);
  process.exitCode = 1;
} else {
  console.log(
    `check-ui-consumers: ok (${sharedExports.size} shared exports verified)`,
  );
}

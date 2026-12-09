// Why: ChatGPT/Codex bundled Node is an internal host runtime; reject unvalidated majors (outside 24.x) explicitly.
const [major, minor] = process.versions.node.split(".").map(Number);
if (major !== 24 || minor < 19) {
  console.error(
    `Usage requires host Node 24.19+ within the 24.x line; found ${process.versions.node}.`,
  );
  process.exit(1);
}
try {
  if (typeof require("node:sqlite").DatabaseSync !== "function")
    throw new Error("DatabaseSync unavailable");
  if (typeof require("node:worker_threads").Worker !== "function")
    throw new Error("Worker unavailable");
  if (typeof fetch !== "function") throw new Error("fetch unavailable");
} catch (error) {
  console.error(`Usage host runtime is incomplete: ${error.message}`);
  process.exit(1);
}

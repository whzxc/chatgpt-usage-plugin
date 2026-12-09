import { build } from "vite-plus";
import react from "@vitejs/plugin-react";
import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
const root = new URL("../", import.meta.url);
const pkg = JSON.parse(await readFile(new URL("package.json", root), "utf8"));
const result = await build({
  configFile: false,
  plugins: [react()],
  define: {
    __PLUGIN_VERSION__: JSON.stringify(pkg.version),
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    // Why: Keep light-dark() unlowered by Vite so host color-scheme updates stay reactive.
    cssTarget: "chrome123",
    write: false,
    minify: true,
    // Why: MCP SDK console.debug logs retain polled payloads in Chromium even with DevTools closed.
    rolldownOptions: {
      treeshake: { manualPureFunctions: ["console.debug"] },
    },
    lib: {
      entry: fileURLToPath(new URL("ui/app/main.tsx", root)),
      name: "UsageInsights",
      formats: ["iife"],
    },
  },
});
const outputs = (Array.isArray(result) ? result : [result]).flatMap((r) => {
  if (!("output" in r)) throw new Error("Expected Vite build output");
  return r.output;
});
const js = outputs
  .filter((o) => o.type === "chunk")
  .map((o) => o.code)
  .join("\n")
  .replace(/<\/script/gi, "<\\/script");
const css = outputs
  .flatMap((o) =>
    o.type === "asset" && o.fileName.endsWith(".css") ? [o.source] : [],
  )
  .join("\n");
const compressed = gzipSync(js, { level: 9 });
// Why: Set RFC 1952 OS byte to 255 (unknown) so macOS and Windows builds produce byte-identical archives.
compressed[9] = 255;
const packed = compressed.toString("base64");
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Usage Insights</title><style>${css}</style></head><body><div id="root"></div><script type="module">const bytes=Uint8Array.from(atob("${packed}"),c=>c.charCodeAt(0));const source=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).text();const script=document.createElement("script");script.textContent=source;document.body.append(script);</script></body></html>`;
await mkdir(new URL("dist/plugin/", root), { recursive: true });
await writeFile(new URL("dist/plugin/app.html.tmp", root), html);
await rename(
  new URL("dist/plugin/app.html.tmp", root),
  new URL("dist/plugin/app.html", root),
);
console.log(
  `Built self-contained MCP resource (${Buffer.byteLength(html)} bytes).`,
);

await writeFile(
  new URL("dist/plugin/modules.json", root),
  JSON.stringify(
    outputs
      .filter((o) => o.type === "chunk")
      .flatMap((o) => Object.keys(o.modules)),
  ),
);

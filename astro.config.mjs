import { defineConfig } from "astro/config";
import { fileURLToPath } from "node:url";
import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";

async function walk(dir) {
  const out = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

function redirects() {
  return {
    name: "utiao-redirects",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        const dist = fileURLToPath(dir);
        const files = await walk(dist);
        const rules = [];
        for (const file of files) {
          const rel = path.relative(dist, file).split(path.sep).join("/");
          if (rel === "index.html") {
            rules.push("/index.html / 301");
            continue;
          }
          if (!rel.endsWith("/index.html")) continue;
          const route = rel.slice(0, -"/index.html".length);
          rules.push(`/${route} /${route}/ 301`);
          rules.push(`/${route}/index.html /${route}/ 301`);
        }
        rules.sort();
        const body = [
          "# Trailing slash only. www and http to https://utiao.com are a Cloudflare zone rule.",
          ...rules,
          "",
        ].join("\n");
        await writeFile(path.join(dist, "_redirects"), body);
      },
    },
  };
}

export default defineConfig({
  site: "https://utiao.com",
  trailingSlash: "always",
  build: {
    format: "directory",
  },
  integrations: [redirects()],
});

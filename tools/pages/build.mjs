import { build } from "vite";
import { fileURLToPath } from "node:url";
import { join, relative, sep } from "node:path";
import { lstat, readdir, readFile } from "node:fs/promises";
import { pagesPath, siteOrigin } from "../../lib/addresses.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const project = join(root, "../..");
const publicDir = join(project, "public");
const outDir = join(project, "out", pagesPath);
const media =
  /^(?:favicon\.svg|(?:kasumi|seigaiha)\.svg|(?:lecture\/)?[a-z-]+\.webp|sons\/objets\.wav|voix\/(?:[a-z0-9-]+\.mp3|partition\.json)|[a-z0-9-]+\.woff2|(?:DM-Sans|Alegreya|Three)-LICENSE\.txt)$/;
const files = await readdir(publicDir, { recursive: true });
for (const file of files) {
  const stat = await lstat(join(publicDir, file));
  if (stat.isDirectory()) continue;
  if (!stat.isFile() || !media.test(file.split(sep).join("/")))
    throw Error("Fichier imprévu dans public/ " + file);
}
const result = await build({
  configFile: false,
  root,
  base: pagesPath,
  publicDir,
  resolve: { alias: { "@": project } },
  css: { postcss: { plugins: [] } },
  build: { outDir, emptyOutDir: true, sourcemap: false, target: "es2022", chunkSizeWarningLimit: 1350 },
});
const chunks = result.output.filter((p) => p.type === "chunk");
for (const part of chunks)
  for (const path of Object.keys(part.modules)) {
    if (
      /\/(?:app\/api|worker|db|drizzle)\/|\/(?:lib\/(?:game|questions|scoring-server|pages-access)|app\/chatgpt-auth)\./.test(
        path.replaceAll("\\", "/"),
      )
    )
      throw Error("Module serveur dans le client " + relative(project, path));
  }
const js = chunks.map((c) => c.code).join("\n");
const html = await readFile(join(outDir, "index.html"), "utf8");
if (
  !js.includes(siteOrigin) ||
  !js.includes("/api/game") ||
  !js.includes("/api/scores") ||
  !html.includes(pagesPath + "assets/")
)
  throw Error("Vérifier les adresses du client et de son serveur");
if (/["'`\x28]\/(?:[a-z-]+\.webp|voix\/|sons\/|lecture\/)/.test(js)) throw Error("Ressource hors du jeu");
for (const file of result.output.filter((p) => p.fileName.endsWith(".css"))) {
  for (const entry of String(file.source).matchAll(/url\(["']?(\/[^"')]+)/g))
    if (!entry[1].startsWith(pagesPath)) throw Error("Ressource CSS hors du jeu " + entry[1]);
}
for (const match of html.matchAll(/(?:src|href)="(\/[^"]*)"/g)) {
  if (!match[1].startsWith(pagesPath)) throw Error("Lien hors du jeu " + match[1]);
}
console.log("Client de Kōban prêt dans " + relative(project, outDir));

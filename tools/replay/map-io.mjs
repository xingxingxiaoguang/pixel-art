import path from "node:path";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { readMapDocument } from "./tiled-map.js";

export async function readLayout(source) {
  const file = path.resolve(source), url = pathToFileURL(file);
  const json = async (file) => JSON.parse(await readFile(file, "utf8"));
  return readMapDocument(await json(url), {
    readTileset: (source) => json(new URL(source, url)),
    name: path.basename(file, path.extname(file)),
  });
}

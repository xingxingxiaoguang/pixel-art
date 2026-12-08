import { parseArgs } from "node:util";
import { exportReplay, readExportProfile } from "./export-replay.mjs";

const { values } = parseArgs({ options: {
  config: { type: "string" }, out: { type: "string" }, map: { type: "string" }, assets: { type: "string" },
  force: { type: "boolean" },
} });
if (!values.config || !values.out) {
  throw new Error("Usage: npm run replay:export -- --config <profile.mjs> --out <directory> [--map <layout.json|layout.tmj>] [--assets id,id] [--force]");
}
const profile = await readExportProfile(values.config);
await exportReplay({ ...profile, output: values.out, mapFile: values.map, assets: values.assets, force: values.force });

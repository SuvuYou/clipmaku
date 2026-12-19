import { writeFileSync } from "node:fs";
import { buildOpenApiDocument } from "../dist/core/openapi.js";

const target = new URL("../openapi.json", import.meta.url);
writeFileSync(target, `${JSON.stringify(buildOpenApiDocument(), null, 2)}\n`);
console.log(`Wrote ${target.pathname}`);

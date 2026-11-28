/**
 * JSON Schema validation of published-blogs v2 documents (Ajv 2020-12 + ajv-formats, strict mode),
 * as the contract requires of every reader. Legacy documents (no schemaVersion) cannot pass the
 * schema and keep the v1 reading path in blog-normalize.ts.
 *
 * Runs in Node directly (scripts/sync-blog.ts, node:test), so imports carry explicit extensions.
 */
import Ajv2020 from "ajv/dist/2020.js";
import type { ErrorObject } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import schema from "./published-blogs.v2.schema.json" with { type: "json" };

const ajv = new Ajv2020({ strict: true, allErrors: true });
addFormats(ajv);
const validate = ajv.compile(schema);

function describe(error: ErrorObject): string {
  const where = error.instancePath || "/";
  const params = Object.entries(error.params)
    .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
    .join(", ");
  return `${where} ${error.message ?? "is invalid"}${params ? ` (${params})` : ""}`;
}

/** Returns every schema violation of a v2 document (empty when valid). */
export function validateV2Document(doc: unknown): string[] {
  if (validate(doc)) return [];
  return (validate.errors ?? []).map(describe);
}

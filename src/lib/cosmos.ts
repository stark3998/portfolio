/**
 * Cosmos DB access for the blog build, with Entra ID only (the v2 account has key auth disabled).
 *
 * The credential is DefaultAzureCredential: in CI it uses the `az login` session that the
 * azure/login step creates with GitHub OIDC (AzureCliCredential); locally, your own `az login`.
 * The identity needs the Cosmos DB Built-in Data Reader role on the container it reads.
 *
 * Runs in Node directly (scripts/sync-blog.ts), so imports carry explicit extensions.
 */
import { CosmosClient } from "@azure/cosmos";
import type { Container, SqlQuerySpec } from "@azure/cosmos";
import { DefaultAzureCredential } from "@azure/identity";
import type { TokenCredential } from "@azure/identity";
import { DEFAULT_COSMOS_CONTAINER, formatUtcTimestamp } from "./blog-types.ts";

/** Environment variables (process.env or a test double). */
export type Environment = Readonly<Record<string, string | undefined>>;

export interface CosmosSettings {
  endpoint: string;
  database: string;
  /** COSMOS_CONTAINER: published-blogs (deploy) or published-blogs-staging (preview). */
  container: string;
}

const HTTPS_ENDPOINT = /^https:\/\/[^\s/?#]+\/?$/u;
const RESOURCE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,254}$/u;

/** Reads COSMOS_ENDPOINT, COSMOS_DATABASE and COSMOS_CONTAINER. Never falls back to an empty blog. */
export function readCosmosSettings(env: Environment): { settings?: CosmosSettings; problems: string[] } {
  const endpoint = env.COSMOS_ENDPOINT?.trim() ?? "";
  const database = env.COSMOS_DATABASE?.trim() ?? "";
  const container = env.COSMOS_CONTAINER?.trim() || DEFAULT_COSMOS_CONTAINER;
  const problems: string[] = [];
  if (!endpoint) problems.push("COSMOS_ENDPOINT is not set (https://<account>.documents.azure.com:443/)");
  else if (!HTTPS_ENDPOINT.test(endpoint)) problems.push("COSMOS_ENDPOINT must be an https:// account endpoint");
  if (!database) problems.push("COSMOS_DATABASE is not set (blog-writer)");
  else if (!RESOURCE_NAME.test(database)) problems.push("COSMOS_DATABASE is not a valid database name");
  if (!RESOURCE_NAME.test(container)) problems.push("COSMOS_CONTAINER is not a valid container name");
  return problems.length > 0 ? { problems } : { settings: { endpoint, database, container }, problems };
}

let credential: TokenCredential | undefined;

/** The build's Entra ID credential (shared with the Blob download). */
export function getBuildCredential(): TokenCredential {
  credential ??= new DefaultAzureCredential();
  return credential;
}

/**
 * Renderable documents: published v2 documents and legacy v1 documents (no schemaVersion, so no
 * status either) whose publishedAt has passed. `c.status = 'published'` alone would drop every
 * legacy document. Fixed-width UTC timestamps compare correctly as strings.
 */
export const RENDERABLE_QUERY =
  "SELECT * FROM c WHERE (c.status = 'published' OR NOT IS_DEFINED(c.schemaVersion)) AND c.publishedAt <= @now";

/** Redirect stubs (they carry no publishedAt). */
export const REDIRECT_QUERY = "SELECT * FROM c WHERE c.status = 'redirect'";

const PAGE_SIZE = 100;

/** Runs a query to the end, page by page: there is no cap on the number of posts. */
export async function queryAll(container: Container, query: SqlQuerySpec): Promise<unknown[]> {
  const results: unknown[] = [];
  const iterator = container.items.query<unknown>(query, { maxItemCount: PAGE_SIZE });
  for await (const page of iterator.getAsyncIterator()) {
    results.push(...page.resources);
  }
  return results;
}

function describeCosmosError(error: unknown, settings: CosmosSettings): string {
  const target = `${settings.endpoint} database ${settings.database} container ${settings.container}`;
  const name = error instanceof Error ? error.name : "";
  const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
  const message = error instanceof Error ? error.message.split("\n")[0] : String(error);
  if (name === "CredentialUnavailableError" || name === "AuthenticationError" || name === "AggregateAuthenticationError") {
    return (
      `Could not get an Entra ID token for Cosmos DB (${message}). Locally, run \`az login\`; ` +
      "in CI, the azure/login step must run before the build."
    );
  }
  if (code === 401 || code === 403) {
    return (
      `Cosmos DB refused the build identity (HTTP ${code}) on ${target}. It needs the Cosmos DB ` +
      `Built-in Data Reader role on that container. ${message}`
    );
  }
  if (code === 404 || code === "NotFound") {
    return `Cosmos DB ${target} was not found (HTTP 404). Check COSMOS_DATABASE and COSMOS_CONTAINER.`;
  }
  return `Cosmos DB query failed on ${target}: ${message}`;
}

export interface PublishedDocuments {
  renderable: unknown[];
  redirects: unknown[];
}

/** Reads every renderable document and every redirect stub of the configured container. */
export async function readPublishedDocuments(
  settings: CosmosSettings,
  now: Date,
  aadCredentials: TokenCredential = getBuildCredential()
): Promise<PublishedDocuments> {
  const client = new CosmosClient({ endpoint: settings.endpoint, aadCredentials });
  try {
    const container = client.database(settings.database).container(settings.container);
    const renderable = await queryAll(container, {
      query: RENDERABLE_QUERY,
      parameters: [{ name: "@now", value: formatUtcTimestamp(now) }],
    });
    const redirects = await queryAll(container, { query: REDIRECT_QUERY });
    return { renderable, redirects };
  } catch (error) {
    throw new Error(describeCosmosError(error, settings), { cause: error });
  } finally {
    client.dispose();
  }
}

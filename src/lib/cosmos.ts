/**
 * Cosmos DB access for the site, with Entra ID only (the v2 account has key auth disabled).
 *
 * The credential is DefaultAzureCredential. In the container app it uses the user-assigned managed
 * identity named by AZURE_CLIENT_ID; locally, your own `az login` (set
 * AZURE_TOKEN_CREDENTIALS=AzureCliCredential to skip the other credentials). The identity needs the
 * Cosmos DB Built-in Data Reader role on the container it reads (and Storage Blob Data Reader on the
 * media container, blog-assets.ts).
 *
 * One client per process, reused by every load. Each load first lists the renderable documents'
 * ids and versions (_etag, a few KB) and then reads only the documents that changed; it also reads
 * the redirect stubs and the ids of the tombstones.
 *
 * Runs in Node directly (node:test) as well as in Next.js, so imports carry explicit extensions.
 */
import { CosmosClient } from "@azure/cosmos";
import type { Container, SqlParameter, SqlQuerySpec } from "@azure/cosmos";
import { DefaultAzureCredential } from "@azure/identity";
import type { TokenCredential } from "@azure/identity";
import { DEFAULT_COSMOS_CONTAINER, formatUtcTimestamp } from "./blog-types.ts";
import type { DocumentSource, DocumentVersion } from "./blog-types.ts";
import { processSingleton } from "./process-singleton.ts";
import schema from "./published-blogs.v2.schema.json" with { type: "json" };

/** Environment variables (process.env or a test double). */
export type Environment = Readonly<Record<string, string | undefined>>;

export interface CosmosSettings {
  endpoint: string;
  database: string;
  /** COSMOS_CONTAINER: published-blogs by default. */
  container: string;
}

const HTTPS_ENDPOINT = /^https:\/\/[^\s/?#]+\/?$/u;
const RESOURCE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,254}$/u;
/** The contract's timestamp form: a version row is not validated, so its contentModifiedAt is checked. */
const UTC_TIMESTAMP = new RegExp(schema.$defs.utcTimestamp.pattern, "u");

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

/** The process's Entra ID credential, shared by Cosmos DB and Blob storage. */
export function getCredential(): TokenCredential {
  return processSingleton("azure-credential", () => new DefaultAzureCredential());
}

/**
 * Renderable documents: published v2 documents and legacy v1 documents (no schemaVersion, so no
 * status either) whose publishedAt has passed. `c.status = 'published'` alone would drop every
 * legacy document. Fixed-width UTC timestamps compare correctly as strings.
 */
export const RENDERABLE_FILTER =
  "(c.status = 'published' OR NOT IS_DEFINED(c.schemaVersion)) AND c.publishedAt <= @now";

/** Redirect stubs (they carry no publishedAt). */
export const REDIRECT_QUERY = "SELECT * FROM c WHERE c.status = 'redirect'";

/** The tombstones of posts taken down (status unpublished): their ids, which are their slugs. */
export const UNPUBLISHED_QUERY = "SELECT VALUE c.id FROM c WHERE c.status = 'unpublished'";

/**
 * Ids and versions of the renderable documents, newest first, at most `maxPosts` (0 = all), with the
 * fields the sitemap needs for a post that is not processed (publishedAt, contentModifiedAt,
 * corrections, canonicalUrl). ORDER BY on one path is served by the container's default range index.
 */
export function renderableVersionsQuery(now: Date, maxPosts: number): SqlQuerySpec {
  const parameters: SqlParameter[] = [{ name: "@now", value: formatUtcTimestamp(now) }];
  if (maxPosts > 0) parameters.push({ name: "@max", value: maxPosts });
  const top = maxPosts > 0 ? "TOP @max " : "";
  return {
    query:
      `SELECT ${top}c.id, c._etag, c.publishedAt, c.contentModifiedAt, c.corrections, c.canonicalUrl FROM c ` +
      `WHERE ${RENDERABLE_FILTER} ORDER BY c.publishedAt DESC`,
    parameters,
  };
}

/** Whole documents by id (a cross-partition query: the partition key is /id). */
export function documentsByIdQuery(ids: string[]): SqlQuerySpec {
  return { query: "SELECT * FROM c WHERE ARRAY_CONTAINS(@ids, c.id)", parameters: [{ name: "@ids", value: ids }] };
}

const PAGE_SIZE = 100;
/** The id list is small rows: fewer, larger pages. */
const VERSION_PAGE_SIZE = 1000;
const IDS_PER_QUERY = 100;
/** Upper bound for one query, all pages and retries included. */
const QUERY_TIMEOUT_MS = 20_000;
/** Upper bound for one HTTP request to Cosmos DB (the SDK default is 60 s). */
const REQUEST_TIMEOUT_MS = 10_000;

/** Runs a query to the end, page by page. */
export async function queryAll<T = unknown>(container: Container, query: SqlQuerySpec, pageSize = PAGE_SIZE): Promise<T[]> {
  const results: T[] = [];
  const iterator = container.items.query<T>(query, {
    maxItemCount: pageSize,
    abortSignal: AbortSignal.timeout(QUERY_TIMEOUT_MS),
  });
  for await (const page of iterator.getAsyncIterator()) {
    results.push(...page.resources);
  }
  return results;
}

/** One line, no secrets: what failed and what to check. */
export function describeCosmosError(error: unknown, settings: CosmosSettings): string {
  const target = `${settings.endpoint} database ${settings.database} container ${settings.container}`;
  const name = error instanceof Error ? error.name : "";
  const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
  const message = error instanceof Error ? error.message.split("\n")[0] : String(error);
  if (name === "CredentialUnavailableError" || name === "AuthenticationError" || name === "AggregateAuthenticationError") {
    return (
      `Could not get an Entra ID token for Cosmos DB (${message}). In the container app, AZURE_CLIENT_ID ` +
      "must name the managed identity attached to the app; locally, run `az login`."
    );
  }
  if (code === 401 || code === 403) {
    return (
      `Cosmos DB refused the site identity (HTTP ${code}) on ${target}. It needs the Cosmos DB ` +
      `Built-in Data Reader role on that container. ${message}`
    );
  }
  if (code === 404 || code === "NotFound") {
    return `Cosmos DB ${target} was not found (HTTP 404). Check COSMOS_DATABASE and COSMOS_CONTAINER.`;
  }
  if (name === "AbortError" || name === "TimeoutError") {
    return `Cosmos DB did not answer within ${QUERY_TIMEOUT_MS / 1000} s on ${target}.`;
  }
  return `Cosmos DB query failed on ${target}: ${message}`;
}

function cosmosContainer(settings: CosmosSettings, aadCredentials: TokenCredential): Container {
  const client = processSingleton(
    `cosmos-client:${settings.endpoint}`,
    () =>
      new CosmosClient({
        endpoint: settings.endpoint,
        aadCredentials,
        connectionPolicy: { requestTimeout: REQUEST_TIMEOUT_MS },
        userAgentSuffix: "portfolio-site",
      })
  );
  return client.database(settings.database).container(settings.container);
}

interface VersionRow {
  id?: unknown;
  _etag?: unknown;
  publishedAt?: unknown;
  contentModifiedAt?: unknown;
  corrections?: unknown;
  canonicalUrl?: unknown;
}

/** The sitemap fields of a version row, where they have the shape the contract gives them. */
export function versionDetails(
  row: VersionRow
): Pick<DocumentVersion, "publishedAt" | "contentModifiedAt" | "corrections" | "canonicalUrl"> {
  const corrections = Array.isArray(row.corrections)
    ? row.corrections.flatMap((item: unknown) => {
        const date = typeof item === "object" && item !== null ? (item as { date?: unknown }).date : undefined;
        return typeof date === "string" ? [{ date }] : [];
      })
    : undefined;
  return {
    ...(typeof row.publishedAt === "string" ? { publishedAt: row.publishedAt } : {}),
    ...(typeof row.contentModifiedAt === "string" && UTC_TIMESTAMP.test(row.contentModifiedAt)
      ? { contentModifiedAt: row.contentModifiedAt }
      : {}),
    ...(corrections && corrections.length > 0 ? { corrections } : {}),
    ...(typeof row.canonicalUrl === "string" ? { canonicalUrl: row.canonicalUrl } : {}),
  };
}

/** The documents of a Cosmos DB container (published-blogs), read with Entra ID. */
export function cosmosDocumentSource(
  settings: CosmosSettings,
  credential: TokenCredential = getCredential()
): DocumentSource {
  const container = cosmosContainer(settings, credential);
  const run = async <T>(query: SqlQuerySpec, pageSize?: number): Promise<T[]> => {
    try {
      return await queryAll<T>(container, query, pageSize);
    } catch (error) {
      throw new Error(describeCosmosError(error, settings), { cause: error });
    }
  };
  return {
    description: `Cosmos DB ${settings.database}/${settings.container}`,
    async listRenderable(now: Date, maxPosts: number): Promise<DocumentVersion[]> {
      const rows = await run<VersionRow>(renderableVersionsQuery(now, maxPosts), VERSION_PAGE_SIZE);
      return rows.flatMap((row) =>
        typeof row.id === "string" && typeof row._etag === "string"
          ? [{ id: row.id, version: row._etag, ...versionDetails(row) }]
          : []
      );
    },
    async readDocuments(ids: string[]): Promise<unknown[]> {
      const documents: unknown[] = [];
      for (let start = 0; start < ids.length; start += IDS_PER_QUERY) {
        documents.push(...(await run<unknown>(documentsByIdQuery(ids.slice(start, start + IDS_PER_QUERY)))));
      }
      return documents;
    },
    async readRedirects(): Promise<unknown[]> {
      return run<unknown>({ query: REDIRECT_QUERY });
    },
    async listUnpublished(): Promise<string[]> {
      const ids = await run<unknown>({ query: UNPUBLISHED_QUERY }, VERSION_PAGE_SIZE);
      return ids.filter((id): id is string => typeof id === "string");
    },
  };
}

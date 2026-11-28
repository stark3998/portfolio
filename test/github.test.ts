/**
 * The homepage's GitHub list (src/lib/github.ts): refreshes are conditional, so an unchanged list
 * costs 304s (free under the rate limit), and a README that cannot be fetched keeps its last text.
 */
import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { loadRepos } from "../src/lib/github.ts";

type Reply = { status: number; etag?: string; body?: unknown };
const realFetch = globalThis.fetch;

function stubFetch(routes: Record<string, (ifNoneMatch: string | null) => Reply>) {
  const calls: Array<{ path: string; ifNoneMatch: string | null }> = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    const ifNoneMatch = new Headers(init?.headers).get("if-none-match");
    calls.push({ path: url.pathname, ifNoneMatch });
    const route = routes[url.pathname];
    const reply = route ? route(ifNoneMatch) : { status: 404 };
    return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
      status: reply.status,
      headers: reply.etag ? { etag: reply.etag } : {},
    });
  }) as typeof fetch;
  return calls;
}

afterEach(() => {
  globalThis.fetch = realFetch;
});

const repos = [
  { name: "agent-skills-sync", description: "Sync", html_url: "https://github.com/stark3998/agent-skills-sync", language: "TypeScript", stargazers_count: 3, fork: false, archived: false },
  { name: "forked", description: null, html_url: "https://github.com/stark3998/forked", language: null, stargazers_count: 0, fork: true, archived: false },
];
const readme = { content: Buffer.from("# Agent skills sync").toString("base64"), encoding: "base64" };

describe("GitHub repositories", () => {
  test("refreshes are conditional and a failed README keeps its last good text", async () => {
    let readmeStatus = 200;
    const calls = stubFetch({
      "/users/stark3998/repos": (etag) => (etag === 'W/"list-1"' ? { status: 304 } : { status: 200, etag: 'W/"list-1"', body: repos }),
      "/repos/stark3998/agent-skills-sync/readme": (etag) =>
        readmeStatus !== 200 ? { status: readmeStatus } : etag === '"readme-1"' ? { status: 304 } : { status: 200, etag: '"readme-1"', body: readme },
    });

    const first = await loadRepos();
    assert.deepEqual(first.map((repo) => [repo.name, repo.readme]), [["agent-skills-sync", "# Agent skills sync"]]);
    assert.deepEqual(calls.map((call) => call.ifNoneMatch), [null, null]);

    const second = await loadRepos();
    assert.deepEqual(second, first);
    assert.deepEqual(calls.slice(2).map((call) => call.ifNoneMatch), ['W/"list-1"', '"readme-1"']);

    readmeStatus = 403; // rate limited
    const third = await loadRepos();
    assert.equal(third[0].readme, "# Agent skills sync");
  });

  test("a failed list request is an error (the cache keeps the last good list)", async () => {
    stubFetch({ "/users/stark3998/repos": () => ({ status: 403 }) });
    await assert.rejects(loadRepos(), /403/u);
  });
});

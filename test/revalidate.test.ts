/**
 * The request checks of POST /_bw/revalidate (src/lib/revalidate.ts), which Blog Writer calls after
 * it upserts a published-blogs document.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  isContractSlug,
  isInternalRequest,
  MAX_SLUGS,
  parseRevalidateBody,
  readBodyText,
  revalidationPaths,
} from "../src/lib/revalidate.ts";

describe("POST /_bw/revalidate", () => {
  test("needs x-bw-internal: 1", () => {
    assert.equal(isInternalRequest(new Headers({ "x-bw-internal": "1" })), true);
    assert.equal(isInternalRequest(new Headers({ "x-bw-internal": "true" })), false);
    assert.equal(isInternalRequest(new Headers()), false);
  });

  test("takes an optional list of contract slugs", () => {
    assert.deepEqual(parseRevalidateBody(""), { slugs: [] });
    assert.deepEqual(parseRevalidateBody("{}"), { slugs: [] });
    assert.deepEqual(parseRevalidateBody('{"slugs":["a-post","a-post","b"]}'), { slugs: ["a-post", "b"] });
    for (const bad of ["[]", "null", '"a"', "{", '{"slugs":"a"}', '{"slugs":["A"]}', '{"slugs":["a--b"]}', '{"slugs":["../x"]}', '{"slugs":[1]}']) {
      assert.ok("error" in parseRevalidateBody(bad), bad);
    }
    assert.ok("error" in parseRevalidateBody(JSON.stringify({ slugs: Array.from({ length: MAX_SLUGS + 1 }, (_, i) => `p${i}`) })));
    assert.equal(isContractSlug("x".repeat(80)), true);
    assert.equal(isContractSlug("x".repeat(81)), false);
  });

  test("revalidates every page that lists posts, and each post", () => {
    assert.deepEqual(revalidationPaths(["a-post"]), ["/", "/blog", "/ai", "/blog/a-post", "/sitemap.xml", "/blog/rss.xml"]);
  });

  test("refuses a body over the limit", async () => {
    const small = new Request("http://localhost/", { method: "POST", body: '{"slugs":[]}' });
    assert.equal(await readBodyText(small, 100), '{"slugs":[]}');
    const large = new Request("http://localhost/", { method: "POST", body: "x".repeat(101) });
    assert.equal(await readBodyText(large, 100), null);
  });
});

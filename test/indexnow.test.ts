/**
 * The IndexNow key file (src/lib/indexnow.ts): served only when INDEXNOW_KEY is a valid key, and
 * only under that exact name.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { indexNowKey, indexNowKeyFile } from "../src/lib/indexnow.ts";

const KEY = "3f9a1c0e7b2d4a6f8e5c1b0a9d7e6f52";

describe("IndexNow key", () => {
  test("is read from INDEXNOW_KEY when it is a valid key", () => {
    assert.equal(indexNowKey({ INDEXNOW_KEY: KEY }), KEY);
    assert.equal(indexNowKey({ INDEXNOW_KEY: ` ${KEY}\n` }), KEY);
    assert.equal(indexNowKey({ INDEXNOW_KEY: "abc-DEF-12345" }), "abc-DEF-12345");
  });

  test("is unset when missing, too short, too long or not letters, digits and dashes", () => {
    assert.equal(indexNowKey({}), undefined);
    assert.equal(indexNowKey({ INDEXNOW_KEY: "" }), undefined);
    assert.equal(indexNowKey({ INDEXNOW_KEY: "short" }), undefined);
    assert.equal(indexNowKey({ INDEXNOW_KEY: "a".repeat(129) }), undefined);
    assert.equal(indexNowKey({ INDEXNOW_KEY: "has spaces in it" }), undefined);
    assert.equal(indexNowKey({ INDEXNOW_KEY: "../../etc/passwd" }), undefined);
  });

  test("the key file answers only for the exact key", () => {
    const env = { INDEXNOW_KEY: KEY };
    assert.equal(indexNowKeyFile(KEY, env), KEY);
    assert.equal(indexNowKeyFile(KEY.toUpperCase(), env), undefined);
    assert.equal(indexNowKeyFile(`${KEY}0`, env), undefined);
    assert.equal(indexNowKeyFile("robots", env), undefined);
    assert.equal(indexNowKeyFile(KEY, {}), undefined);
  });
});

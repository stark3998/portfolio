/**
 * Topic hubs and the Ignite 2026 hub (src/lib/topics.ts): which posts each one lists, how a hub
 * introduces itself, and which hub a retired post's address points to.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  TOPICS,
  groupByTopic,
  isIgnite2026,
  isInTopic,
  isTopicId,
  normalizeTag,
  postsInTopic,
  primaryTopic,
  topicOfSlug,
} from "../src/lib/topics.ts";

describe("topic hubs", () => {
  test("there is a hub for each pillar: agents, identity, governance", () => {
    assert.deepEqual(
      TOPICS.map((t) => t.id),
      ["agents", "identity", "governance"],
    );
    assert.equal(isTopicId("identity"), true);
    assert.equal(isTopicId("platform"), false);
  });

  test("each hub opens with one or two sentences on what it covers, and none describes the retired posts", () => {
    for (const hub of TOPICS) {
      const sentences = hub.intro.trim().split(/(?<=[.?!])\s+/u);
      assert.ok(sentences.length >= 1 && sentences.length <= 2, `${hub.id}: ${sentences.length} sentences`);
      assert.doesNotMatch(hub.intro, /AI-drafted|summar(?:y|ies)|earlier pipeline/iu, hub.id);
    }
  });

  test("a post is in its pillar's hub", () => {
    assert.equal(isInTopic({ pillar: "identity", tags: [] }, "identity"), true);
    assert.equal(isInTopic({ pillar: "identity", tags: [] }, "agents"), false);
  });

  test("a post is also in a hub whose tags it carries, however the tag is written", () => {
    assert.equal(isInTopic({ pillar: "agents", tags: ["identity", "mcp"] }, "identity"), true);
    assert.equal(isInTopic({ pillar: "agents", tags: ["Entra-ID"] }, "identity"), true);
    assert.equal(isInTopic({ pillar: undefined, tags: ["Azure Policy", "Governance"] }, "governance"), true);
    assert.equal(isInTopic({ pillar: "agents", tags: ["azure", "networking"] }, "governance"), false);
    assert.equal(normalizeTag("  Azure Policy "), "azure-policy");
  });

  test("postsInTopic keeps the order it is given", () => {
    const posts = [
      { slug: "a", pillar: "identity", tags: [] },
      { slug: "b", pillar: "agents", tags: [] },
      { slug: "c", pillar: "agents", tags: ["entra-agent-id"] },
    ];
    assert.deepEqual(
      postsInTopic(posts, "identity").map((p) => p.slug),
      ["a", "c"],
    );
  });

  test("the primary topic is the pillar's hub, if it has one", () => {
    assert.equal(primaryTopic({ pillar: "governance" })?.name, "Governance");
    assert.equal(primaryTopic({ pillar: "platform" }), undefined);
    assert.equal(primaryTopic({}), undefined);
  });
});

describe("the hub closest to a retired post's address", () => {
  test("the topic whose id and tags cover the most words of the slug", () => {
    assert.equal(topicOfSlug("entra-conditional-access-for-agents")?.id, "identity");
    assert.equal(topicOfSlug("azure-policy-guardrails-for-landing-zones")?.id, "governance");
    assert.equal(topicOfSlug("securing-mcp-servers-on-foundry")?.id, "agents");
    assert.equal(topicOfSlug("copilot-studio-agent-flows")?.id, "agents");
    assert.equal(topicOfSlug("identity-governance-lifecycle-workflows")?.id, "identity");
  });

  test("a tag of several words matches only where they stand together; plurals count", () => {
    // "conditional" and "access" apart are not the conditional-access tag.
    assert.equal(topicOfSlug("conditional-launch-access-review"), undefined);
    assert.equal(topicOfSlug("hosted-agent-runbooks")?.id, "agents");
    assert.equal(topicOfSlug("why-agents-fail")?.id, "agents");
  });

  test("a slug with no word of any hub points nowhere", () => {
    assert.equal(topicOfSlug("withdrawn-post"), undefined);
    assert.equal(topicOfSlug("microsoft-purview-dlp-tips"), undefined);
    assert.equal(topicOfSlug(""), undefined);
  });
});

describe("Microsoft Ignite 2026", () => {
  const post = (title: string, tags: string[] = []) => ({ title, tags });

  test("a title that says Ignite 2026 counts, in any case", () => {
    assert.equal(isIgnite2026(post("Entra Agent ID after Ignite 2026: blueprints")), true);
    assert.equal(isIgnite2026(post("Autonomous agents with Microsoft Foundry IGNITE 2026")), true);
  });

  test("a tag containing ignite counts", () => {
    assert.equal(isIgnite2026(post("Sessions and experts", ["microsoft-ignite"])), true);
    assert.equal(isIgnite2026(post("Blueprints", ["ignite-2026"])), true);
    assert.equal(isIgnite2026(post("Blueprints", ["Ignite"])), true);
  });

  test("another Ignite year does not count", () => {
    assert.equal(isIgnite2026(post("Security innovations at Ignite 2025", ["ignite2025"])), false);
    assert.equal(isIgnite2026(post("Copilot governance", ["ignite2025"])), false);
    assert.equal(isIgnite2026(post("What shipped at Ignite 2025", ["microsoft-ignite"])), false);
  });

  test("other posts do not count", () => {
    assert.equal(isIgnite2026(post("Sovereign AI at NVIDIA GTC", ["nvidia-gtc"])), false);
    assert.equal(isIgnite2026(post("Igniting a migration", ["migration"])), false);
  });

  test("posts are grouped by hub in hub order, the rest last", () => {
    const groups = groupByTopic([
      { slug: "g", pillar: "governance" },
      { slug: "i", pillar: "identity" },
      { slug: "a", pillar: "agents" },
      { slug: "x", pillar: "platform" },
      { slug: "a2", pillar: "agents" },
    ]);
    assert.deepEqual(
      groups.map((group) => [group.topic?.id ?? "more", group.posts.map((p) => p.slug)]),
      [
        ["agents", ["a", "a2"]],
        ["identity", ["i"]],
        ["governance", ["g"]],
        ["more", ["x"]],
      ],
    );
  });
});

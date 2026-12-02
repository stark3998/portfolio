// The deploy freeze in scripts/deploy-aca.sh: the same publish windows as Blog Writer's
// scripts/deploy-v2.sh (every portfolio deploy restarts the container app Blog Writer shares),
// checked without Azure tools, and skipped only with --force or DEPLOY_FORCE.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

const SCRIPT = "scripts/deploy-aca.sh";
// No az, git or jq on this PATH: the freeze must not need them.
const BARE_ENV: NodeJS.ProcessEnv = { NODE_ENV: "test", PATH: "/usr/bin:/bin", HOME: process.env.HOME ?? "/tmp" };

function windowAt(weekday: number, hhmm: string): string {
  return execFileSync("bash", ["-c", `source ${SCRIPT}; freeze_window ${weekday} ${hhmm}`], {
    encoding: "utf8",
    env: BARE_ENV,
  }).trim();
}

describe("deploy freeze", () => {
  test("the windows are Blog Writer's: Monday 08:30-09:30 and Tuesday-Thursday 09:30-12:30, New York time", () => {
    const script = readFileSync(SCRIPT, "utf8");
    assert.ok(script.includes('readonly TIMEZONE="America/New_York"'));
    const rules = [...script.matchAll(/\[\[ "\$day" == \[?([0-9]+)\]? \]\] && \(\(hhmm >= ([0-9]+) && hhmm < ([0-9]+)\)\)/gu)].map(
      (match) => [match[1], match[2], match[3]]
    );
    assert.deepEqual(rules, [
      ["1", "830", "930"],
      ["234", "930", "1230"],
    ]);
  });

  for (const [weekday, hhmm, expected] of [
    [1, "0829", ""],
    [1, "0830", "Monday 08:30-09:30"],
    [1, "0929", "Monday 08:30-09:30"],
    [1, "0930", ""], // half-open: 09:30 on a Monday is already outside
    [2, "0929", ""],
    [2, "0930", "Tuesday-Thursday 09:30-12:30"],
    [3, "1015", "Tuesday-Thursday 09:30-12:30"],
    [4, "1229", "Tuesday-Thursday 09:30-12:30"],
    [4, "1230", ""],
    [5, "1015", ""],
    [7, "1000", ""],
  ] as const) {
    test(`weekday ${weekday} at ${hhmm}: ${expected || "outside"}`, () => {
      assert.equal(windowAt(weekday, hhmm), expected);
    });
  }

  test("a forced freeze check passes at any time, with no Azure tools installed", () => {
    for (const args of [["freeze"], ["--force", "freeze"]]) {
      const env = args.includes("--force") ? BARE_ENV : { ...BARE_ENV, DEPLOY_FORCE: "true" };
      const run = spawnSync("bash", [SCRIPT, ...args], { encoding: "utf8", env });
      assert.equal(run.status, 0, run.stderr);
      assert.match(run.stderr, /Deploy freeze: (outside the publish windows|inside the .* publish window .*continuing \(--force\))\./u);
    }
  });

  test("the deploy workflow checks the freeze before signing in, and only a manual run can force it", () => {
    const workflow = readFileSync(".github/workflows/deploy.yml", "utf8");
    const freeze = workflow.indexOf("run: scripts/deploy-aca.sh freeze");
    const login = workflow.indexOf("azure/login@");
    assert.ok(freeze > 0 && freeze < login);
    assert.ok(workflow.includes("DEPLOY_FORCE: ${{ inputs.force && 'true' || 'false' }}"));
    assert.ok(workflow.includes("run: scripts/deploy-aca.sh build update wait"));
  });
});

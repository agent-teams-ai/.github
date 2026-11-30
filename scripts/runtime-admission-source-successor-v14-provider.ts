import assert from "node:assert/strict";
import {
  assertExactReviewedBinding,
  requireTargetBinding,
} from "./runtime-admission-source-successor-v14-target.ts";

type Mapping = Record<string, unknown>;
function isMapping(value: unknown): value is Mapping {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function mapping(value: unknown): Mapping {
  assert.ok(isMapping(value));
  return value;
}
function array(value: unknown): unknown[] {
  assert.ok(Array.isArray(value));
  return value;
}
function string(value: unknown): string {
  assert.ok(typeof value === "string" && value.length > 0);
  return value;
}
const target = requireTargetBinding();
assertExactReviewedBinding(target);
const token = process.env["GITHUB_TOKEN"];
assert.ok(typeof token === "string" && token.length > 0, "Read-only GitHub token required");
const root = "/repos/agent-teams-ai/.github";
async function get(path: string): Promise<unknown> {
  assert.ok(path.startsWith(root + "/"), "Unexpected provider path");
  const response = await fetch("https://api.github.com" + path, {
    method: "GET",
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "agent-teams-v14-readonly-preparation",
    },
  });
  assert.equal(response.status, 200, "Provider snapshot unavailable: HTTP " + response.status);
  return (await response.json()) as unknown;
}
function validatePull(raw: unknown): void {
  const pull = mapping(raw),
    base = mapping(pull["base"]),
    head = mapping(pull["head"]);
  assert.equal(pull["number"], target.target.pullRequest);
  assert.equal(pull["id"], target.target.pullId);
  assert.equal(pull["state"], "open");
  assert.equal(pull["merged"], false);
  assert.equal(pull["changed_files"], target.tuple.length);
  assert.equal(pull["commits"], 1);
  assert.equal(mapping(pull["user"])["login"], "777genius");
  assert.equal(base["ref"], "main");
  assert.equal(base["sha"], target.target.baseSHA);
  assert.equal(mapping(base["repo"])["id"], target.target.repositoryId);
  assert.equal(head["ref"], target.target.headRef);
  assert.equal(head["sha"], target.target.headSHA);
  assert.equal(mapping(head["repo"])["id"], target.target.repositoryId);
}
function tree(raw: unknown, sha: string): Map<string, Mapping> {
  const rootTree = mapping(raw);
  assert.equal(rootTree["sha"], sha, "Git tree drift");
  assert.equal(rootTree["truncated"], false, "Incomplete Git tree");
  const result = new Map<string, Mapping>();
  for (const entry of array(rootTree["tree"])) {
    const leaf = mapping(entry),
      path = string(leaf["path"]);
    assert.ok(!result.has(path), "Repeated tree path");
    result.set(path, leaf);
  }
  return result;
}
function shaOf(treeMap: Map<string, Mapping>, path: string): string | null {
  const leaf = treeMap.get(path);
  if (!leaf) {
    return null;
  }
  assert.equal(leaf["mode"], "100644", "Nonregular/executable target file");
  assert.equal(leaf["type"], "blob", "Target file is not a blob");
  return string(leaf["sha"]);
}
async function main(): Promise<void> {
  validatePull(await get(root + "/pulls/498"));
  const current = mapping(await get(root + "/branches/main"));
  assert.equal(
    mapping(current["commit"])["sha"],
    target.target.baseSHA,
    "main advanced; requalify",
  );
  assert.equal(current["protected"], true, "Protected main required");
  const baseCommit = mapping(await get(root + "/git/commits/" + target.target.baseSHA));
  const headCommit = mapping(await get(root + "/git/commits/" + target.target.headSHA));
  assert.equal(mapping(baseCommit["tree"])["sha"], target.target.baseTreeSHA);
  assert.equal(mapping(headCommit["tree"])["sha"], target.target.headTreeSHA);
  const parents = array(headCommit["parents"]);
  assert.equal(parents.length, 1);
  assert.equal(mapping(parents[0])["sha"], target.target.baseSHA);
  const commits = array(await get(root + "/pulls/498/commits?per_page=100"));
  assert.deepEqual(
    commits.map((v) => mapping(v)["sha"]),
    target.commits,
  );
  const [before, after, files, comparison] = await Promise.all([
    get(root + "/git/trees/" + target.target.baseTreeSHA + "?recursive=1"),
    get(root + "/git/trees/" + target.target.headTreeSHA + "?recursive=1"),
    get(root + "/pulls/498/files?per_page=100"),
    get(root + "/compare/" + target.target.baseSHA + "..." + target.target.headSHA),
  ]);
  const b = tree(before, target.target.baseTreeSHA),
    h = tree(after, target.target.headTreeSHA);
  const changed = array(files);
  assert.equal(changed.length, target.tuple.length, "Incomplete changed-file page");
  const expected = new Map(
    target.tuple.map(([path, oldSha, newSha]) => [path, [oldSha, newSha]] as const),
  );
  const observed = new Set<string>();
  for (const raw of changed) {
    const file = mapping(raw),
      path = string(file["filename"]);
    assert.ok(!observed.has(path), "Duplicate path");
    observed.add(path);
    assert.equal(file["previous_filename"], undefined, "Rename/copy outside target");
    const tuple = expected.get(path);
    assert.ok(tuple, "Unreviewed path");
    assert.equal(file["status"], tuple[0] === null ? "added" : "modified");
    assert.equal(file["sha"], tuple[1], "Change SHA drift");
    assert.equal(shaOf(b, path), tuple[0], "Base blob drift");
    assert.equal(shaOf(h, path), tuple[1], "Head blob drift");
    assert.notEqual(tuple[0], tuple[1]);
  }
  assert.deepEqual([...observed].toSorted(), [...expected.keys()].toSorted());
  const cmp = mapping(comparison);
  assert.equal(cmp["status"], "ahead");
  assert.equal(cmp["ahead_by"], 1);
  assert.equal(cmp["behind_by"], 0);
  assert.equal(cmp["total_commits"], 1);
  assert.deepEqual(
    array(cmp["files"])
      .map((v) => string(mapping(v)["filename"]))
      .toSorted(),
    [...expected.keys()].toSorted(),
  );
  const authority = mapping(
    await get(root + "/git/blobs/4549f390eaaae82984223dfc2dd26852fddbf149"),
  );
  assert.equal(authority["sha"], "4549f390eaaae82984223dfc2dd26852fddbf149");
  assert.equal(authority["encoding"], "base64");
  const payload: unknown = JSON.parse(
    Buffer.from(string(authority["content"]).replace(/\s/gu, ""), "base64").toString("utf8"),
  );
  assert.deepEqual(payload, {
    schema_version: 1,
    runtime: null,
    token: null,
    ef: null,
    orch: null,
  });
  validatePull(await get(root + "/pulls/498"));
  assert.equal(
    mapping(mapping(await get(root + "/branches/main"))["commit"])["sha"],
    target.target.baseSHA,
  );
  process.stdout.write(
    JSON.stringify({
      result: "READ_ONLY_FINITE_TARGET_PREPARATION_VERIFIED",
      note: "not an authorization, V14 source qualification, protected-ruleset transition or consumer E2E",
      head: target.target.headSHA,
      base: target.target.baseSHA,
      tree: target.target.headTreeSHA,
      files: changed.length,
      added: target.tuple.filter(([, oldSha]) => oldSha === null).length,
      modified: target.tuple.filter(([, oldSha]) => oldSha !== null).length,
      authority: "exact four-null Git blob",
    }) + "\n",
  );
}
await main();

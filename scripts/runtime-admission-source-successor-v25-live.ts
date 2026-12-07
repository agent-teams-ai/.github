import assert from "node:assert/strict";
import { assertCommitIdentity, readVerifiedDocument, targetPullSnapshot } from "./runtime-admission-source-successor-v4.ts";
import type { GitHubReadApi } from "./runtime-admission-source-successor-v4.ts";
import { mapping, array, gitSHA, positive, treeData, assertPreservedV15Protection, assertPreservedV18Protection, assertPreservedV19Protection, assertPreservedSource20Protection, assertPreservedSource21Protection, assertPreservedSource22Protection, assertPreservedSource23Protection } from "./runtime-admission-source-successor-v24.ts";
import { pages, tree, repoIdentity, owner } from "./runtime-admission-source-successor-v24-execution.ts";
import { assertNativeWorkflowImage, assertFiniteOwnerImage } from "./runtime-admission-source-successor-v24-installation.ts";
import { verifyNativeEvidence } from "./runtime-admission-source-successor-v18-evidence.ts";
import { assertPreviousSourceProtection } from "./runtime-admission-source-successor-v14.ts";
import { createProvider } from "./runtime-admission-source-successor-v24-transport.ts";
import { assertMainProtection, assertPreservedSource24Protection } from "./runtime-admission-source-successor-v25-authority.ts";
import { assertReviewedLockProduct, LOCK_PATH, TARGET } from "./runtime-admission-source-successor-v25-target.ts";
import { fileURLToPath } from "node:url";

const root = "repos/" + TARGET.repository;

/** Read-only preparation on the real D product. No status or settings writes. */
export async function verifyCurrentProduct(api: GitHubReadApi): Promise<{ snapshot: string; native: string }> {
  const observe = async () => {
    const [pullRaw, repo, branch, main, identity, commits, open, listed] = await Promise.all([
      api.get(root + "/pulls/" + TARGET.pullRequest),
      api.get(root),
      api.get(root + "/branches/main"),
      api.get(root + "/rulesets/19979783"),
      api.get(root + "/rulesets/24363205"),
      pages(api, root + "/pulls/" + TARGET.pullRequest + "/commits"),
      pages(api, root + "/pulls?state=open&base=main"),
      pages(api, root + "/rulesets?includes_parents=true"),
    ]);
    repoIdentity(repo);
    const pull = mapping(pullRaw), base = mapping(pull.base), head = mapping(pull.head);
    targetPullSnapshot(pull, false);
    owner(pull.user);
    assert.equal(pull.id, TARGET.pullId);
    assert.equal(pull.number, TARGET.pullRequest);
    assert.equal(pull.draft, false);
    assert.equal(pull.changed_files, 1);
    assert.equal(base.sha, TARGET.baseSHA);
    assert.equal(head.sha, TARGET.productSHA);
    assert.equal(head.ref, TARGET.headRef);
    const current = mapping(branch);
    assert.equal(current.name, "main");
    assert.equal(current.protected, true);
    assert.equal(mapping(current.commit).sha, TARGET.baseSHA);
    assertMainProtection(main, identity, "public_read");
    const ids = listed.map(value => positive(mapping(value).id)).toSorted((a, b) => a - b);
    assert.equal(new Set(ids).size, ids.length);
    const rules = await Promise.all(ids.map(id => api.get(root + "/rulesets/" + id)));
    for (const check of [
      assertPreviousSourceProtection, assertPreservedV15Protection, assertPreservedV18Protection,
      assertPreservedV19Protection, assertPreservedSource20Protection, assertPreservedSource21Protection,
      assertPreservedSource22Protection, assertPreservedSource23Protection, assertPreservedSource24Protection,
    ]) check(rules, "public_read");
    const predecessor = mapping(await api.get(root + "/branches/" + encodeURIComponent("governance/runtime-admission-source-successor-v24")));
    assert.equal(predecessor.protected, true);
    assert.equal(mapping(predecessor.commit).sha, TARGET.predecessorSHA);
    const identityProof = assertCommitIdentity(pull, commits, open);
    const prefix = commits.map(value => {
      const row = mapping(value);
      return { sha: gitSHA(row.sha), parents: array(row.parents).map(parent => gitSHA(mapping(parent).sha)) };
    });
    return { snapshot: JSON.stringify({ base: base.sha, head: head.sha, prefix, main, identity, rules, predecessor, identityProof }), prefix };
  };
  const observed = await observe();
  const [base, product, files] = await Promise.all([
    tree(api, TARGET.baseSHA), tree(api, TARGET.productSHA),
    pages(api, root + "/pulls/" + TARGET.pullRequest + "/files"),
  ]);
  assertNativeWorkflowImage(base);
  assertNativeWorkflowImage(product);
  assertFiniteOwnerImage(base);
  assertFiniteOwnerImage(product);
  assert.equal(files.length, 1);
  const file = mapping(files[0]);
  assert.equal(file.filename, LOCK_PATH);
  assert.equal(file.status, "modified");
  assert.equal(file.previous_filename, undefined);
  assert.equal(file.sha, TARGET.after.sha);
  const [before, after] = await Promise.all([
    readVerifiedDocument(api, base, TARGET.baseSHA, LOCK_PATH),
    readVerifiedDocument(api, product, TARGET.productSHA, LOCK_PATH),
  ]);
  assertReviewedLockProduct({
    baseRevision: TARGET.baseSHA, productRevision: TARGET.productSHA,
    baseTree: treeData(base), productTree: treeData(product), prefix: observed.prefix,
    beforeBytes: before.bytes, afterBytes: after.bytes,
  });
  const native = await verifyNativeEvidence(api, {
    pullRequest: TARGET.pullRequest, pullId: TARGET.pullId,
    baseSHA: TARGET.baseSHA, headSHA: TARGET.productSHA, headRef: TARGET.headRef,
  });
  assert.equal((await observe()).snapshot, observed.snapshot, "Target, identity or protections moved");
  await native.recheck();
  return { snapshot: observed.snapshot, native: native.snapshot };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const provider = createProvider(process.env.GITHUB_TOKEN ?? "");
  const result = await verifyCurrentProduct({ get: path => provider.get(path) });
  console.log("Read-only real product and native evidence verified; no required status published.");
  console.log("Native original evidence: " + result.native);
}

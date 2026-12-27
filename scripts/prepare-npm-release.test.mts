import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { decide, prepare, type Fetch, type RegistryState } from "./prepare-npm-release.mts";

const source = "a".repeat(40);
const workflow = ".github/workflows/ci.yml";

async function archive(directory: string, name: string, version: string): Promise<string> {
  const root = await mkdtemp(join(directory, "pack-"));
  await mkdir(join(root, "package"));
  await writeFile(join(root, "package/package.json"), JSON.stringify({ name, version }));
  const file = `${name}-${version}.tgz`;
  execFileSync("tar", ["-czf", join(directory, file), "-C", root, "package"]);
  await rm(root, { recursive: true });
  return file;
}

interface World {
  packages?: readonly (readonly [string, string])[];
  run?: Record<string, unknown>;
  jobs?: readonly string[];
  artifacts?: readonly Record<string, unknown>[];
  digest?: string;
  registry?: Record<string, { published?: boolean; latest?: string; differentBytes?: boolean }>;
}

async function release(t: TestContext, world: World = {}, env: Record<string, string> = {}) {
  const root = await mkdtemp(join(tmpdir(), "prepare-npm-release-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const content = join(root, "content");
  await mkdir(content);
  const integrities = new Map<string, string>();
  for (const [name, version] of world.packages ?? [["one", "1.0.0"]]) {
    const file = await archive(content, name, version);
    integrities.set(
      name,
      `sha512-${createHash("sha512")
        .update(await readFile(join(content, file)))
        .digest("base64")}`,
    );
  }
  const zipped = join(root, "npm-packages.zip");
  execFileSync("zip", ["-q", "-r", zipped, "."], { cwd: content });
  const zip = await readFile(zipped);
  const artifact = {
    id: 7,
    name: "npm-packages",
    expired: false,
    created_at: "2026-01-01T00:01:00Z",
    digest: world.digest ?? `sha256:${createHash("sha256").update(zip).digest("hex")}`,
  };
  const run = {
    id: 5,
    path: workflow,
    head_sha: source,
    head_branch: "main",
    event: "push",
    status: "completed",
    conclusion: "success",
    run_attempt: 1,
    run_started_at: "2026-01-01T00:00:00Z",
    repository: { full_name: "owner/repo" },
    ...world.run,
  };
  const request: Fetch = (url) => {
    const { hostname, pathname } = new URL(url);
    if (hostname === "registry.npmjs.org") {
      const name = decodeURIComponent(pathname.slice(1));
      const entry = world.registry?.[name];
      const version = (world.packages ?? [["one", "1.0.0"]]).find(([key]) => key === name)?.[1];
      return Promise.resolve(
        Response.json({
          "dist-tags": entry?.latest === undefined ? {} : { latest: entry.latest },
          versions:
            entry?.published === true && version !== undefined
              ? {
                  [version]: {
                    dist: {
                      integrity: entry.differentBytes === true ? "other" : integrities.get(name),
                    },
                  },
                }
              : {},
        }),
      );
    }
    if (pathname.endsWith("/zip")) {
      return Promise.resolve(new Response(new Uint8Array(zip)));
    }
    if (pathname.endsWith("/jobs")) {
      const jobs = (world.jobs ?? ["success"]).map((conclusion) => ({ conclusion }));
      return Promise.resolve(Response.json({ jobs }));
    }
    if (pathname.endsWith("/artifacts")) {
      const artifacts = (world.artifacts ?? [{}]).map((patch) => ({ ...artifact, ...patch }));
      return Promise.resolve(Response.json({ artifacts }));
    }
    if (pathname.endsWith("/runs")) {
      return Promise.resolve(Response.json({ workflow_runs: [run] }));
    }
    return Promise.resolve(Response.json(run));
  };
  const publish = await prepare(
    {
      GITHUB_REPOSITORY: "owner/repo",
      GITHUB_SHA: source,
      GITHUB_REF: "refs/heads/main",
      GITHUB_EVENT_NAME: "workflow_run",
      GH_TOKEN: "token",
      CI_WORKFLOW: workflow,
      PACKAGES: "one",
      RUNNER_TEMP: root,
      GITHUB_STEP_SUMMARY: join(root, "summary.md"),
      ...env,
    },
    request,
  );
  return { publish, root };
}

await test("retains the checked archives of the exact commit", async (t) => {
  const { publish, root } = await release(
    t,
    {
      packages: [
        ["two", "1.0.0"],
        ["one", "1.0.0"],
      ],
    },
    { PACKAGES: "one\ntwo\n" },
  );
  assert.equal(publish, true);
  const text = await readFile(join(root, "npm-release/release.json"), "utf8");
  assert.ok(text.includes(`"source": "${source}"`));
  assert.ok(text.indexOf('"name": "one"') < text.indexOf('"name": "two"'));
});

await test("refuses anything but the successful exact-source run and its artifact", async (t) => {
  const refused = (world: World, message: RegExp, env: Record<string, string> = {}) =>
    assert.rejects(release(t, world, env), message);
  await refused({}, /only on main/u, { GITHUB_REF: "refs/heads/other" });
  await refused({}, /id-token/u, { ACTIONS_ID_TOKEN_REQUEST_TOKEN: "x" });
  await refused({ run: { path: ".github/workflows/other.yml" } }, /is not the main push/u);
  await refused({ run: { head_branch: "other" } }, /is not the main push/u);
  await refused({ run: { head_sha: "b".repeat(40) } }, /is not the main push/u);
  await refused({ run: { conclusion: "failure" } }, /did not succeed/u);
  await refused({ jobs: ["success", "skipped"] }, /Every job/u);
  await refused({ digest: `sha256:${"0".repeat(64)}` }, /SHA-256 digest/u);
  await refused({ artifacts: [{}, { id: 8 }] }, /exactly one npm-packages/u);
  await refused({ artifacts: [{ expired: true }] }, /exactly one npm-packages/u);
  await refused({ artifacts: [{ created_at: "2025-12-31T00:00:00Z" }] }, /exactly one/u);
  await refused({}, /exactly the listed packages/u, { PACKAGES: "one two" });
  await refused(
    {
      packages: [
        ["one", "1.0.0"],
        ["two", "1.0.1"],
      ],
    },
    /same version/u,
    { PACKAGES: "one two" },
  );
  await refused({}, /is not the one on main/u, {
    GITHUB_EVENT_NAME: "workflow_dispatch",
    EXPECTED_VERSION: "2.0.0",
  });
});

function state(registry: RegistryState["registry"]): RegistryState {
  return { name: "one", version: "1.1.0", integrity: "same", registry };
}

await test("decides what may be published", () => {
  const published = { integrity: "same", deprecated: false, latest: "1.1.0" };
  const unpublished = { integrity: undefined, deprecated: false, latest: "1.0.0" };
  const action = (registry: RegistryState["registry"], manual = false) =>
    decide([state(registry)], manual).action;
  // A package that is not on npm at all.
  const absent: RegistryState = {
    name: "two",
    version: "1.1.0",
    integrity: "same",
    registry: void 0,
  };
  assert.equal(action(unpublished), "publish");
  assert.equal(action(published), "none");
  assert.equal(decide([absent], false).action, "none");
  // An automatic run never moves latest back to an existing version.
  assert.equal(action({ ...published, latest: "1.0.0" }), "none");
  assert.equal(
    decide([state({ ...published, latest: "1.0.0" })], false).status,
    "existing-not-latest",
  );
  assert.equal(action({ ...published, latest: "1.0.0" }, true), "publish");
  assert.equal(action({ ...published, integrity: "other" }), "blocked");
  assert.equal(
    decide([state({ ...published, integrity: "other" })], true).status,
    "content-mismatch",
  );
  assert.equal(action({ ...published, deprecated: true }), "blocked");
  assert.equal(action({ ...unpublished, latest: "2.0.0" }), "blocked");
  assert.equal(decide([state({ ...unpublished, latest: "2.0.0" })], true).status, "newer-latest");
  assert.equal(decide([state(published), absent], true).action, "blocked");
});

await test("reports interrupted candidates without assuming rollback intent or authorizing replay", async (t) => {
  const cases = [
    { status: "partial-candidate", second: { latest: "0.9.0" } },
    { status: "partial-promotion", second: { published: true, latest: "0.9.0" } },
    {
      status: "existing-not-latest",
      second: { published: true, latest: "0.9.0" },
      firstLatest: "0.9.0",
    },
  ];
  for (const entry of cases) {
    const result = await release(
      t,
      {
        packages: [
          ["one", "1.0.0"],
          ["two", "1.0.0"],
        ],
        run: { head_sha: "b".repeat(40) },
        registry: {
          one: { published: true, latest: entry.firstLatest ?? "1.0.0" },
          two: entry.second,
        },
      },
      { PACKAGES: "one two", GITHUB_SHA: "b".repeat(40) },
    );
    assert.equal(result.publish, false);
    const summary = await readFile(join(result.root, "summary.md"), "utf8");
    assert.match(summary, new RegExp(`preparation: ${entry.status}`, "u"));
    assert.match(summary, /No upload or promotion is authorized/u);
    assert.match(summary, /intentional rollback/u);
    assert.match(summary, /fresh manual release/u);
    assert.match(summary, /Candidate bytes \| Observed latest/u);
  }
});

await test("manual recovery keeps exact-version and immutable-byte refusals", async (t) => {
  await assert.rejects(
    release(
      t,
      {
        registry: { one: { published: true, latest: "0.9.0", differentBytes: true } },
      },
      { GITHUB_EVENT_NAME: "workflow_dispatch", EXPECTED_VERSION: "1.0.0" },
    ),
    /other content/u,
  );
  await assert.rejects(
    release(
      t,
      {
        registry: { one: { published: true, latest: "2.0.0" } },
      },
      { GITHUB_EVENT_NAME: "workflow_dispatch", EXPECTED_VERSION: "1.0.0" },
    ),
    /older than latest/u,
  );
  const result = await release(
    t,
    {
      registry: { one: { published: true, latest: "0.9.0" } },
    },
    { GITHUB_EVENT_NAME: "workflow_dispatch", EXPECTED_VERSION: "1.0.0" },
  );
  assert.equal(result.publish, true);
  assert.match(
    await readFile(join(result.root, "summary.md"), "utf8"),
    /preparation: manual-release/u,
  );
});

import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

const CENTRAL = "agent-teams-ai/.github";
const POLICY = "governance/docs-protocol-policy-v2.json";
const REGISTRY = "governance/docs-qualified-cohorts.json";
const POLICY_SCHEMA = "governance/docs-protocol-policy-v2.schema.json";
const REGISTRY_SCHEMA = "governance/docs-qualified-cohorts.schema.json";
const MAIN = "5a6f97e4caac1bf16ef6360298ed0047be10ece5";
const HISTORY = "d17901e6975fdb4388b1f75cad901e7f448aebbe";
const B304 = "b30455e32cf5d54ade6d8301637701347e4ce57c";
const PREDECESSOR = "757122cb08ed15aba6c9eef1b1f655b77d1ac54b";
const CURRENT_READER = "3312954a5cb94624917bb59810ffa4731ea5bfa6";
const FIXTURES = fileURLToPath(new URL("./fixtures/docs-reader-compatibility/", import.meta.url));
const ROOT = fileURLToPath(new URL("../", import.meta.url));

function isMapping(entry: unknown): entry is Record<string, unknown> {
  return entry !== null && typeof entry === "object" && !Array.isArray(entry);
}

function mapping(value: unknown): Record<string, unknown> {
  assert.ok(isMapping(value));
  return value;
}

function string(value: unknown): string {
  assert.ok(typeof value === "string");
  return value;
}

const manifest: unknown = JSON.parse(readFileSync(join(FIXTURES, "manifest.json"), "utf8"));

function fixture(revision: string, path: string) {
  const files = mapping(manifest)["files"];
  assert.ok(Array.isArray(files));
  const entry: unknown = files.find((value: unknown) => {
    const row = mapping(value);
    return row["revision"] === revision && row["path"] === path;
  });
  const row = mapping(entry);
  return {
    path,
    tree: string(row["tree"]),
    blob: string(row["git_blob"]),
    bytes: gunzipSync(readFileSync(join(FIXTURES, string(row["file"]))), {
      maxOutputLength: 8 * 1024 * 1024,
    }),
  };
}

function schemaResponses(revision: string): Record<string, string> {
  const schemas = [POLICY_SCHEMA, REGISTRY_SCHEMA].map((path) => fixture(revision, path));
  const first = schemas[0];
  assert.ok(first);
  assert.ok(schemas.every((schema) => schema.tree === first.tree));
  const prefix = `repos/${CENTRAL}`;
  const responses: Record<string, string> = {
    [JSON.stringify(["api", `${prefix}/git/commits/${revision}`])]: JSON.stringify({
      sha: revision,
      tree: { sha: first.tree },
    }),
    [JSON.stringify(["api", `${prefix}/git/trees/${first.tree}?recursive=1`])]: JSON.stringify({
      sha: first.tree,
      truncated: false,
      tree: schemas.map((schema) => ({
        path: schema.path,
        mode: "100644",
        type: "blob",
        sha: schema.blob,
      })),
    }),
  };
  for (const schema of schemas) {
    responses[
      JSON.stringify([
        "api",
        `${prefix}/contents/${schema.path}?ref=${revision}`,
        "--jq",
        ".content",
      ])
    ] = schema.bytes.toString("base64");
  }
  return responses;
}

// Disposable host IO fixture. Every request is logged; unknown requests fail.
// It cannot delegate to a real gh binary, use credentials, or publish evidence.
const FAKE_GH = String.raw`
const fs = require("node:fs");
const responses = JSON.parse(fs.readFileSync(process.env.DOCS_READER_TEST_RESPONSES, "utf8"));
const request = JSON.stringify(process.argv.slice(2));
fs.appendFileSync(process.env.DOCS_READER_TEST_CALLS, request + "\n");
if (!Object.hasOwn(responses, request)) {
  process.stderr.write("Unexpected offline Docs request: " + request + "\n");
  process.exit(2);
}
process.stdout.write(responses[request]);
`;

function environment(t: TestContext, policyRevision: string = MAIN) {
  const directory = mkdtempSync(join(tmpdir(), "docs-reader-cli-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  mkdirSync(join(directory, "governance"));
  // The existing community-file import validates repository markers at load time.
  // Keep its actual support files; materialize only the data under test separately.
  for (const entry of readdirSync(ROOT)) {
    if (!["governance", "package.json", ".git", "node_modules"].includes(entry)) {
      symlinkSync(join(ROOT, entry), join(directory, entry));
    }
  }
  for (const entry of readdirSync(join(ROOT, "governance"))) {
    const path = `governance/${entry}`;
    if (![POLICY, REGISTRY, POLICY_SCHEMA, REGISTRY_SCHEMA].includes(path)) {
      symlinkSync(join(ROOT, path), join(directory, path));
    }
  }
  writeFileSync(join(directory, "package.json"), '{"type":"commonjs"}\n');
  writeFileSync(join(directory, "gh"), `#!${process.execPath}\n${FAKE_GH}`, { mode: 0o700 });
  writeFileSync(join(directory, POLICY), fixture(policyRevision, POLICY).bytes);
  writeFileSync(join(directory, REGISTRY), fixture(MAIN, REGISTRY).bytes);
  writeFileSync(join(directory, POLICY_SCHEMA), fixture(CURRENT_READER, POLICY_SCHEMA).bytes);
  writeFileSync(join(directory, REGISTRY_SCHEMA), fixture(CURRENT_READER, REGISTRY_SCHEMA).bytes);
  const responses = join(directory, "responses.json");
  const calls = join(directory, "calls.jsonl");
  writeFileSync(
    responses,
    JSON.stringify({ ...schemaResponses(B304), ...schemaResponses(PREDECESSOR) }),
  );
  writeFileSync(calls, "");
  return {
    directory,
    run(script: string, args: string[] = [], extraEnv: Record<string, string> = {}) {
      return spawnSync(
        process.execPath,
        [fileURLToPath(new URL(script, import.meta.url)), ...args],
        {
          cwd: directory,
          // Do not inherit credentials, NODE_OPTIONS or real executables from the host.
          env: {
            PATH: directory,
            GH_TOKEN: "offline-fixture-token",
            DOCS_READER_TEST_RESPONSES: responses,
            DOCS_READER_TEST_CALLS: calls,
            ...extraEnv,
          },
          encoding: "utf8",
          timeout: 20_000,
          maxBuffer: 1024 * 1024,
        },
      );
    },
    assertSchemaReadsOnly(revision: string) {
      const actual = readFileSync(calls, "utf8").trim().split("\n");
      assert.deepEqual(actual.toSorted(), Object.keys(schemaResponses(revision)).toSorted());
    },
    assertNoTransport() {
      assert.equal(readFileSync(calls, "utf8"), "");
    },
  };
}

function assertIncompatible(result: SpawnSyncReturns<string>, reader: string, document: string) {
  assert.equal(result.error, undefined);
  assert.equal(result.signal, null);
  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes(`Docs reader ${reader} (`), result.stderr);
  assert.ok(
    result.stderr.includes(`complete ${document} does not satisfy its JSON Schema`),
    result.stderr,
  );
  assert.doesNotMatch(
    result.stdout,
    /reader_compatibility|historical_verified|live evidence verified/u,
  );
}

await test("policy admission CLI rejects the complete policy before reading admission evidence", (t) => {
  const sandbox = environment(t);
  const result = sandbox.run("./verify-docs-admission-change.mjs", [], {
    DOCS_ADMISSION_POLICY_PATH: join(sandbox.directory, POLICY),
    // These deliberately absent files must never be reached after the compatibility failure.
    DOCS_ADMISSION_EXCEPTIONS_PATH: join(sandbox.directory, "unread-exceptions.json"),
    DOCS_ADMISSION_INVENTORY_PATH: join(sandbox.directory, "unread-inventory.json"),
    DOCS_ADMISSION_EXECUTION_PATH: join(sandbox.directory, "unread-execution.json"),
  });
  assertIncompatible(result, B304, "policy");
  sandbox.assertSchemaReadsOnly(B304);
});

await test("fleet admission CLI rejects the complete policy before current consumer evidence", (t) => {
  const sandbox = environment(t);
  const result = sandbox.run("./verify-docs-cohort-evidence.mjs", ["--admission-policy", POLICY]);
  assertIncompatible(result, B304, "policy");
  sandbox.assertSchemaReadsOnly(B304);
});

await test("changed-cohort CLI rejects the complete registry even when its policy is compatible", (t) => {
  const sandbox = environment(t, HISTORY);
  const previous = join(sandbox.directory, "previous-registry.json");
  writeFileSync(previous, fixture(HISTORY, REGISTRY).bytes);
  const result = sandbox.run("./verify-docs-cohort-evidence.mjs", ["--changed-from", previous]);
  // The historical policy also has an active canary on the earlier immutable reader.
  assertIncompatible(result, PREDECESSOR, "registry");
  sandbox.assertSchemaReadsOnly(PREDECESSOR);
});

for (const change of ["new immutable cohort", "new top-level format"] as const) {
  await test(`offline emergency CLI rejects a ${change} without provider access`, (t) => {
    const sandbox = environment(t, HISTORY);
    const previous = join(sandbox.directory, "previous-registry.json");
    const bytes = fixture(HISTORY, REGISTRY).bytes;
    writeFileSync(previous, bytes);
    const parsed: unknown = JSON.parse(bytes.toString("utf8"));
    const current = mapping(parsed);
    if (change === "new immutable cohort") {
      const cohorts = current["cohorts"];
      assert.ok(Array.isArray(cohorts));
      cohorts.push({ ...mapping(cohorts[0]), cohort_id: "docs-2099-01-01-unpublished" });
    } else {
      current["unsupported_format"] = "next-generation";
    }
    writeFileSync(join(sandbox.directory, REGISTRY), JSON.stringify(current));
    const result = sandbox.run("./check-cohort-emergency-append.mjs", [], {
      DOCS_COHORT_BASE_PATH: previous,
      DOCS_COHORT_CURRENT_PATH: join(sandbox.directory, REGISTRY),
    });
    assert.equal(result.error, undefined);
    assert.equal(result.signal, null);
    assert.equal(result.status, 1, result.stderr);
    assert.match(
      result.stderr,
      /Emergency append cannot change Cohort policy or immutable records/u,
    );
    assert.equal(result.stdout, "");
    sandbox.assertNoTransport();
  });
}

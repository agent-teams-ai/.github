// Retains the archives checked by the caller's CI for one exact main commit and decides whether to
// publish them. The central npm-publish workflow does every registry write.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFile,
  copyFile,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const artifactName = "npm-packages";
const stableVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/u;

export interface RegistryState {
  readonly name: string;
  readonly version: string;
  /** Integrity of the archive checked in CI. */
  readonly integrity: string;
  /** Undefined when the package does not exist on npm. */
  readonly registry:
    | {
        /** Integrity of this version on npm. */
        readonly integrity: string | undefined;
        readonly deprecated: boolean;
        readonly latest: string | undefined;
      }
    | undefined;
}

export interface Decision {
  /** `blocked` publishes nothing and fails a manual run. */
  readonly action: "publish" | "none" | "blocked";
  readonly status:
    | "content-mismatch"
    | "deprecated"
    | "newer-latest"
    | "first-publication-required"
    | "partial-bootstrap"
    | "manual-release"
    | "new-version"
    | "already-latest"
    | "partial-candidate"
    | "partial-promotion"
    | "existing-not-latest";
  readonly message: string;
}

function isOlder(version: string, latest: string): boolean {
  const [left = [], right = []] = [version, latest].map((value) => {
    assert.match(value, stableVersion, `${value} is a stable version`);
    return value.split(".").map(BigInt);
  });
  const index = left.findIndex((part, position) => part !== right[position]);
  return index !== -1 && (left[index] ?? 0n) < (right[index] ?? 0n);
}

const list = (selected: readonly RegistryState[]) =>
  selected.map((item) => `${item.name}@${item.version}`).join(", ");

/**
 * An automatic run only uploads new versions. Every main commit starts one, so moving `latest` to an
 * existing version there would undo a rollback made by the owner. That needs a manual run.
 */
export function decide(packages: readonly RegistryState[], manual: boolean): Decision {
  const blocked = (
    status: Decision["status"],
    reason: string,
    matches: (item: RegistryState) => boolean,
  ): Decision | undefined => {
    const selected = packages.filter(matches);
    return selected.length > 0
      ? { action: "blocked", status, message: `${list(selected)} ${reason}` }
      : undefined;
  };
  const problem =
    blocked(
      "content-mismatch",
      "is on npm with other content. A release needs a new version.",
      ({ registry, integrity }) =>
        registry?.integrity !== undefined && registry.integrity !== integrity,
    ) ??
    blocked(
      "deprecated",
      "is deprecated on npm. A release needs a new version.",
      ({ registry }) => registry?.deprecated === true,
    ) ??
    blocked(
      "newer-latest",
      "is older than latest on npm.",
      ({ registry, version }) =>
        registry?.latest !== undefined && isOlder(version, registry.latest),
    );
  if (problem) {
    return problem;
  }

  const missing = packages.filter((item) => item.registry === undefined);
  if (missing.length > 0) {
    // A manual run confirms the first publication, so it must not pass with only a part of it.
    if (manual && missing.length < packages.length) {
      return {
        action: "blocked",
        status: "partial-bootstrap",
        message: `${list(missing)} is not on npm yet, but the rest of the release is. The owner publishes it first.`,
      };
    }
    return {
      action: "none",
      status: "first-publication-required",
      message: `${list(missing)} needs the first publication by the owner.`,
    };
  }
  if (manual) {
    return {
      action: "publish",
      status: "manual-release",
      message: `${list(packages)} will be published if absent, checked and set as latest.`,
    };
  }
  if (packages.every((item) => item.registry?.integrity === undefined)) {
    return {
      action: "publish",
      status: "new-version",
      message: `${list(packages)} is new and will be published.`,
    };
  }
  if (packages.every((item) => item.registry?.latest === item.version)) {
    return {
      action: "none",
      status: "already-latest",
      message: `${list(packages)} is already published and latest. No release is needed.`,
    };
  }
  const status = packages.some((item) => item.registry?.integrity === undefined)
    ? "partial-candidate"
    : packages.some((item) => item.registry?.latest === item.version)
      ? "partial-promotion"
      : "existing-not-latest";
  return {
    action: "none",
    status,
    message: `${list(packages)} requires manual reconciliation (${status}). No upload or promotion is authorized. A tag difference does not distinguish an interrupted release from an intentional rollback. Retain the prior release evidence, confirm the intended current source, versions and archive bytes, then start a fresh manual release only if that intent is still approved. Do not repeat an uncertain upload or undo a rollback. See docs/npm-trusted-publishing.md#qualification-and-recovery.`,
  };
}

type Json = Record<string, unknown>;
export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown): Json {
  assert.ok(isRecord(value), "JSON object");
  return value;
}

function records(value: unknown): readonly Json[] {
  assert.ok(Array.isArray(value), "JSON array");
  return value.map(record);
}

/** Runs one release preparation. Returns whether the archives must be published. */
export async function prepare(
  env: Readonly<Record<string, string | undefined>>,
  request: Fetch = fetch,
): Promise<boolean> {
  const required = (name: string) => {
    const value = env[name];
    assert.ok(value, `${name} is required`);
    return value;
  };
  const repository = required("GITHUB_REPOSITORY");
  const source = required("GITHUB_SHA");
  const workflow = required("CI_WORKFLOW");
  const manual = env["GITHUB_EVENT_NAME"] === "workflow_dispatch";
  assert.ok(manual || env["GITHUB_EVENT_NAME"] === "workflow_run", "Unsupported release trigger");
  assert.equal(env["GITHUB_REF"], "refs/heads/main", "A release runs only on main");
  assert.equal(
    env["ACTIONS_ID_TOKEN_REQUEST_TOKEN"],
    undefined,
    "The preparing job must not have the id-token permission",
  );
  assert.match(source, /^[0-9a-f]{40}$/u, "GITHUB_SHA is the release source");
  assert.match(workflow, /^\.github\/workflows\/[A-Za-z0-9_.-]+\.ya?ml$/u, "ci-workflow path");
  const names = required("PACKAGES").split(/\s+/u).filter(Boolean);
  assert.ok(names.length > 0 && new Set(names).size === names.length, "Unique package names");

  const api = async (path: string): Promise<Response> => {
    const response = await request(`https://api.github.com/repos/${repository}/${path}`, {
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${required("GH_TOKEN")}`,
        "x-github-api-version": "2022-11-28",
      },
      signal: AbortSignal.timeout(60_000),
    });
    assert.equal(response.status, 200, `GitHub answered ${String(response.status)} for ${path}`);
    return response;
  };
  const read = async (path: string) => record(await (await api(path)).json());
  const readAll = async (path: string, key: string) => {
    const items: Json[] = [];
    for (let page = 1; ; page += 1) {
      const separator = path.includes("?") ? "&" : "?";
      const batch = records(
        (await read(`${path}${separator}per_page=100&page=${String(page)}`))[key],
      );
      items.push(...batch);
      if (batch.length < 100) {
        return items;
      }
    }
  };

  const file = workflow.slice(workflow.lastIndexOf("/") + 1);
  const runs = records(
    (
      await read(
        `actions/workflows/${file}/runs?head_sha=${source}&branch=main&event=push&per_page=2`,
      )
    )["workflow_runs"],
  );
  assert.equal(runs.length, 1, `Expected exactly one push run of ${workflow} for ${source}`);
  const runId = Number(runs[0]?.["id"]);
  const successfulRun = async () => {
    const run = await read(`actions/runs/${String(runId)}`);
    assert.ok(
      run["path"] === workflow &&
        run["head_sha"] === source &&
        run["head_branch"] === "main" &&
        run["event"] === "push" &&
        record(run["repository"])["full_name"] === repository,
      `Run ${String(runId)} is not the main push of ${workflow} for ${source}`,
    );
    assert.ok(
      run["status"] === "completed" && run["conclusion"] === "success",
      `Run ${String(runId)} did not succeed`,
    );
    return run;
  };
  const run = await successfulRun();
  const attempt = Number(run["run_attempt"]);
  const jobs = await readAll(
    `actions/runs/${String(runId)}/attempts/${String(attempt)}/jobs`,
    "jobs",
  );
  assert.ok(
    jobs.length > 0 && jobs.every((job) => job["conclusion"] === "success"),
    `Every job of run ${String(runId)} attempt ${String(attempt)} must succeed`,
  );

  const started = Date.parse(String(run["run_started_at"]));
  const artifacts = (await readAll(`actions/runs/${String(runId)}/artifacts`, "artifacts")).filter(
    (artifact) =>
      artifact["name"] === artifactName &&
      artifact["expired"] === false &&
      Date.parse(String(artifact["created_at"])) >= started,
  );
  assert.equal(
    artifacts.length,
    1,
    `Expected exactly one ${artifactName} artifact of this attempt; rerun all CI jobs`,
  );
  const artifact = record(artifacts[0]);
  const zip = Buffer.from(
    await (await api(`actions/artifacts/${String(artifact["id"])}/zip`)).arrayBuffer(),
  );
  assert.equal(
    `sha256:${createHash("sha256").update(zip).digest("hex")}`,
    artifact["digest"],
    "The downloaded artifact differs from its recorded SHA-256 digest",
  );

  const output = join(required("RUNNER_TEMP"), "npm-release");
  await mkdir(output, { recursive: true });
  assert.deepEqual(await readdir(output), [], "The output directory is empty");
  const unpacked = await mkdtemp(join(tmpdir(), "npm-packages-"));
  const packages = [];
  const states: RegistryState[] = [];
  try {
    const download = join(unpacked, "artifact.zip");
    const directory = join(unpacked, "files");
    await writeFile(download, zip);
    execFileSync("unzip", ["-q", download, "-d", directory]);
    const archives = new Map<string, { file: string; version: string }>();
    for (const entry of await readdir(directory)) {
      assert.ok(
        entry.endsWith(".tgz") && (await lstat(join(directory, entry))).isFile(),
        `Unexpected file in ${artifactName}: ${entry}`,
      );
      const manifest = record(
        JSON.parse(
          execFileSync("tar", ["-xOzf", join(directory, entry), "package/package.json"], {
            encoding: "utf8",
          }),
        ),
      );
      const name = String(manifest["name"]);
      assert.ok(!archives.has(name), `${artifactName} has two archives of ${name}`);
      archives.set(name, { file: entry, version: String(manifest["version"]) });
    }
    assert.deepEqual(
      [...archives.keys()].toSorted(),
      names.toSorted(),
      `${artifactName} must contain exactly the listed packages`,
    );
    for (const name of names) {
      const { file: archive, version } = archives.get(name) ?? assert.fail(name);
      assert.match(version, stableVersion, `${name} has a stable version`);
      const bytes = await readFile(join(directory, archive));
      const integrity = `sha512-${createHash("sha512").update(bytes).digest("base64")}`;
      await copyFile(join(directory, archive), join(output, archive));
      packages.push({
        name,
        version,
        file: archive,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        integrity,
      });
      states.push({
        name,
        version,
        integrity,
        registry: await readRegistry(request, name, version),
      });
    }
  } finally {
    await rm(unpacked, { recursive: true, force: true });
  }
  const version = packages[0]?.version;
  assert.ok(
    packages.every((item) => item.version === version),
    "Packages of one release have the same version",
  );
  if (manual) {
    assert.equal(
      version,
      env["EXPECTED_VERSION"],
      `The requested version ${String(env["EXPECTED_VERSION"])} is not the one on main`,
    );
  }
  await writeFile(
    join(output, "release.json"),
    `${JSON.stringify({ schemaVersion: 1, repository, source, packages }, null, 2)}\n`,
  );
  // A rerun of the CI while this job reads it replaces what was checked.
  assert.equal(
    Number((await successfulRun())["run_attempt"]),
    attempt,
    "The CI run was started again",
  );

  const { action, status, message } = decide(states, manual);
  const summary = [
    `## npm release preparation: ${status}`,
    message,
    `Decision: ${action}. Preparation performs no registry writes. Source: \`${source}\`.`,
    [
      "| Package | Candidate bytes | Observed latest |\n| --- | --- | --- |",
      ...states.map(
        (item) =>
          `| ${item.name}@${item.version} | ${item.registry === undefined ? "package absent" : item.registry.integrity === undefined ? "version absent" : item.registry.integrity === item.integrity ? "matching" : "different"} | ${item.registry?.latest ?? "absent"} |`,
      ),
    ].join("\n"),
    `CI run ${String(runId)}, attempt ${String(attempt)}, artifact ${String(artifact["id"])}`,
    ...packages.map((item) => `- \`${item.sha256}\` ${item.file}`),
  ].join("\n\n");
  process.stdout.write(`${summary}\n`);
  if (env["GITHUB_STEP_SUMMARY"]) {
    await appendFile(env["GITHUB_STEP_SUMMARY"], `${summary}\n`);
  }
  assert.ok(!(manual && action === "blocked"), message);
  return action === "publish";
}

async function readRegistry(
  request: Fetch,
  name: string,
  version: string,
): Promise<RegistryState["registry"]> {
  const response = await request(`https://registry.npmjs.org/${encodeURIComponent(name)}`, {
    signal: AbortSignal.timeout(60_000),
  });
  if (response.status === 404) {
    return undefined;
  }
  assert.equal(response.status, 200, `npm answered ${String(response.status)} for ${name}`);
  const document = record(await response.json());
  const versions = record(document["versions"] ?? {});
  const found = versions[version];
  const published = found === undefined ? undefined : record(found);
  const latest = record(document["dist-tags"] ?? {})["latest"];
  const integrity = published === undefined ? undefined : record(published["dist"])["integrity"];
  return {
    integrity: typeof integrity === "string" ? integrity : undefined,
    deprecated: Boolean(published?.["deprecated"]),
    latest: typeof latest === "string" ? latest : undefined,
  };
}

if (
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const publish = await prepare(process.env);
  const output = process.env["GITHUB_OUTPUT"];
  assert.ok(output, "GITHUB_OUTPUT is required");
  await appendFile(output, `publish=${String(publish)}\n`);
}

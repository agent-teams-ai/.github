import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { getQualityCommandOutput, runQualityCommand } from "./quality-process.ts";

type Mapping = Record<string, unknown>;
export interface MainFormatImage {
  readonly path: string;
  readonly blob: string;
  readonly bytes: number;
}
interface ImageDescriptor {
  readonly bytes: number;
  readonly gitBlob: string;
  readonly sha256: string;
}
interface FormatContext {
  readonly root: string;
  readonly mainRoot: string;
  readonly artifact: string;
  readonly head: string;
  readonly beforeTree: string;
}
interface Formatter {
  readonly command: string;
  readonly prefix: readonly string[];
  readonly ownerRoot: string;
  readonly preset: string;
}
interface ImageChange {
  readonly path: string;
  readonly before: ImageDescriptor;
  readonly after: ImageDescriptor;
}

export const FORMAT_SOURCE_PATHS: readonly string[] = Object.freeze([
  ".github/workflows/ci.yml",
  ".github/workflows/docs-admission-evidence.yml",
  ".github/workflows/docs-cohort-authority-evolution-v8.yml",
  ".github/workflows/docs-fleet-audit.yml",
  ".github/workflows/node24-compatibility.yml",
  ".github/workflows/organization-inventory-drift.yml",
  ".github/workflows/repository-admission-check.yml",
  ".github/workflows/runtime-admission-source-successor-v18-full-preparation.yml",
  ".github/workflows/runtime-admission-source-successor-v18.yml",
  "docs/decisions/runtime-admission-source-successor-v18.md",
  "docs/engineering-quality-profile.json",
  "docs/node-runtime-compatibility.md",
  "governance/evidence/docs-source-successor/runtime-admission-source-successor-v18-installation.md",
  "package.json",
  "scripts/check-quality-scope.mjs",
  "scripts/check-quality-scope.test.mjs",
  "scripts/run-governance-tests.test.ts",
  "scripts/run-governance-tests.ts",
  "scripts/runtime-admission-source-successor-v18-provider.ts",
  "scripts/runtime-admission-source-successor-v18-evidence.ts",
  "scripts/runtime-admission-source-successor-v18-target.ts",
  "scripts/runtime-admission-source-successor-v18.test.ts",
  "scripts/runtime-admission-source-successor-v18.ts",
  "scripts/runtime-admission-v18-format-preparation.ts",
  "scripts/validate-renovate.test.ts",
  "toolchain.config.json",
  "tools/renovate-validation/package.json",
  "tsconfig.runtime-admission-source-successor-v18.json",
  "tsconfig.tooling.json",
]);
export const MAIN_FORMAT_IMAGES: readonly MainFormatImage[] = Object.freeze([
  {
    path: "docs/engineering-quality-profile.json",
    blob: "5cdc84f1cf4e28dc6442c97744ce43432072290f",
    bytes: 3370,
  },
  {
    path: "scripts/check-quality-scope.mjs",
    blob: "cec8455ce448bb04941c37459a4cdcb7bdd4770c",
    bytes: 31658,
  },
  {
    path: "scripts/check-quality-scope.test.mjs",
    blob: "3578463c0f2268e4c2519aeb421521506c3c25ae",
    bytes: 33330,
  },
]);

const isMapping = (value: unknown): value is Mapping =>
  value !== null && typeof value === "object" && !Array.isArray(value);
function mapping(value: unknown): Mapping {
  assert.ok(isMapping(value));
  return value;
}
function string(value: unknown): string {
  assert.ok(typeof value === "string");
  return value;
}
const gitBlob = (bytes: Buffer): string =>
  createHash("sha1")
    .update("blob " + bytes.length + "\0")
    .update(bytes)
    .digest("hex");
function describe(bytes: Buffer): ImageDescriptor {
  return {
    bytes: bytes.length,
    gitBlob: gitBlob(bytes),
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}
function requiredBytes(values: ReadonlyMap<string, Buffer>, key: string): Buffer {
  const value = values.get(key);
  assert.ok(value !== undefined, "Missing before-image: " + key);
  return value;
}

export function validateCapturedMainBlob(raw: unknown, expected: MainFormatImage): Buffer {
  const value = mapping(raw);
  assert.equal(value.sha, expected.blob);
  assert.equal(value.size, expected.bytes);
  assert.equal(value.encoding, "base64");
  const content = string(value.content);
  assert.match(content, /^[A-Za-z0-9+/=\r\n]*$/u);
  const bytes = Buffer.from(content, "base64");
  assert.equal(bytes.length, expected.bytes);
  assert.equal(gitBlob(bytes), expected.blob);
  return bytes;
}

export function assertFormatGateReport(raw: unknown): Mapping {
  const value = mapping(raw);
  assert.equal(value.command, "format:check");
  assert.equal(value.status, "passed");
  assert.equal(value.exitCode, 0);
  return value;
}

async function execute(command: string, args: readonly string[], cwd: string): Promise<string> {
  try {
    const result = await runQualityCommand({
      command,
      args: [...args],
      cwd,
      timeoutMs: 300_000,
    });
    return result.stdout;
  } catch (error) {
    const output = getQualityCommandOutput(error);
    if (output !== null) {
      process.stdout.write(output.stdout);
      process.stderr.write(output.stderr);
    }
    throw error;
  }
}
function git(root: string, args: readonly string[]): Promise<string> {
  return execute("git", args, root);
}
function inside(base: string, filename: string): void {
  const suffix = relative(base, filename);
  assert.ok(suffix && suffix !== ".." && !suffix.startsWith(".." + sep) && !isAbsolute(suffix));
}
async function context(): Promise<FormatContext> {
  assert.equal(process.env.GITHUB_REPOSITORY, "agent-teams-ai/.github");
  assert.equal(process.env.GITHUB_EVENT_NAME, "push");
  assert.equal(
    process.env.GITHUB_REF,
    "refs/heads/prep/runtime-admission-security-v18-format-20261202",
  );
  assert.equal(process.version, "v26.11.1");
  const temporary = string(process.env.RUNNER_TEMP);
  assert.ok(isAbsolute(temporary));
  const root = await realpath(process.cwd());
  const head = (await git(root, ["rev-parse", "HEAD"])).trim();
  assert.match(head, /^[0-9a-f]{40}$/u);
  assert.equal(head, process.env.GITHUB_SHA);
  assert.equal((await git(root, ["status", "--porcelain=v1", "--untracked-files=all"])).trim(), "");
  return {
    root,
    head,
    beforeTree: (await git(root, ["rev-parse", "HEAD^{tree}"])).trim(),
    mainRoot: join(temporary, "v18-format-main-inputs"),
    artifact: join(temporary, "v18-format-preparation"),
  };
}

async function captureMainInputs(selected: FormatContext): Promise<void> {
  const token = string(process.env.READ_TOKEN);
  assert.ok(token.length > 0);
  for (const image of MAIN_FORMAT_IMAGES) {
    const response = await fetch(
      "https://api.github.com/repos/agent-teams-ai/.github/git/blobs/" + image.blob,
      {
        redirect: "error",
        signal: AbortSignal.timeout(20_000),
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: "Bearer " + token,
          "X-GitHub-Api-Version": "2022-11-28",
        },
      },
    );
    assert.ok(response.ok, "Read-only main-image capture failed: HTTP " + response.status);
    const text = await response.text();
    assert.ok(Buffer.byteLength(text) <= 1024 * 1024);
    const raw: unknown = JSON.parse(text);
    const bytes = validateCapturedMainBlob(raw, image);
    const filename = join(selected.mainRoot, image.path);
    await mkdir(dirname(filename), { recursive: true });
    await writeFile(filename, bytes, { flag: "wx" });
    assert.deepEqual(await readFile(filename), bytes);
  }
  await writeFile(
    join(selected.mainRoot, "inputs.json"),
    JSON.stringify({ schemaVersion: 1, images: MAIN_FORMAT_IMAGES }, null, 2) + "\n",
    { flag: "wx" },
  );
}

function assertResolver(value: unknown): asserts value is (tool: "oxfmt") => unknown {
  assert.ok(typeof value === "function", "Installed formatter resolver is missing");
}
async function resolveFormatter(root: string): Promise<Formatter> {
  const require = createRequire(join(root, "package.json"));
  const ownerPath = await realpath(require.resolve("stack-toolchain/package.json"));
  inside(await realpath(join(root, "node_modules")), ownerPath);
  const ownerRoot = dirname(ownerPath);
  const ownerRaw: unknown = JSON.parse(await readFile(ownerPath, "utf8"));
  const owner = mapping(ownerRaw);
  assert.equal(owner.name, "stack-toolchain");
  assert.equal(owner.version, "0.1.1");
  const pinsRaw: unknown = JSON.parse(
    await readFile(join(ownerRoot, "toolchain-manifest.json"), "utf8"),
  );
  assert.equal(mapping(pinsRaw).oxfmt, "0.74.0");
  const moduleRaw: unknown = await import(
    pathToFileURL(join(ownerRoot, "dist/features/toolchain-execution/adapters/executables.js")).href
  );
  const resolver = mapping(moduleRaw).resolveToolExecutable;
  assertResolver(resolver);
  const executable = mapping(resolver("oxfmt"));
  const command = string(executable.command);
  assert.equal(command, process.execPath);
  assert.ok(Array.isArray(executable.prefix));
  const prefix = executable.prefix.map((value: unknown) => string(value));
  assert.equal(prefix.length, 1);
  const preset = join(ownerRoot, "presets/format.json");
  const presetRaw: unknown = JSON.parse(await readFile(preset, "utf8"));
  assert.deepEqual(presetRaw, {});
  return { command, prefix, ownerRoot, preset };
}
async function readBeforeImages(selected: FormatContext): Promise<Map<string, Buffer>> {
  const before = new Map<string, Buffer>();
  for (const path of FORMAT_SOURCE_PATHS) {
    assert.ok((await lstat(join(selected.root, path))).isFile());
    const bytes = await readFile(join(selected.root, path));
    assert.equal(gitBlob(bytes), (await git(selected.root, ["rev-parse", "HEAD:" + path])).trim());
    before.set(path, bytes);
  }
  for (const image of MAIN_FORMAT_IMAGES) {
    const filename = join(selected.mainRoot, image.path);
    assert.ok((await lstat(filename)).isFile());
    const bytes = await readFile(filename);
    assert.equal(bytes.length, image.bytes);
    assert.equal(gitBlob(bytes), image.blob);
    before.set("main:" + image.path, bytes);
  }
  return before;
}
async function invokeFormatter(
  formatter: Formatter,
  mode: "--write" | "--check",
  paths: readonly string[],
  cwd: string,
): Promise<void> {
  await execute(
    formatter.command,
    [
      ...formatter.prefix,
      mode,
      "--config",
      formatter.preset,
      "--disable-nested-config",
      "--",
      ...paths,
    ],
    cwd,
  );
}
async function writeArtifact(
  artifact: string,
  path: string,
  bytes: Buffer,
  members: (ImageDescriptor & { readonly path: string })[],
): Promise<void> {
  const filename = join(artifact, path);
  inside(artifact, filename);
  await mkdir(dirname(filename), { recursive: true });
  await writeFile(filename, bytes, { flag: "wx" });
  members.push({ path, ...describe(bytes) });
}
async function collectPostimages(
  selected: FormatContext,
  before: ReadonlyMap<string, Buffer>,
  members: (ImageDescriptor & { readonly path: string })[],
): Promise<{ sourceImages: ImageChange[]; mainImages: ImageChange[] }> {
  const sourceImages: ImageChange[] = [];
  const mainImages: ImageChange[] = [];
  for (const path of FORMAT_SOURCE_PATHS) {
    assert.ok((await lstat(join(selected.root, path))).isFile());
    const bytes = await readFile(join(selected.root, path));
    sourceImages.push({
      path,
      before: describe(requiredBytes(before, path)),
      after: describe(bytes),
    });
    await writeArtifact(selected.artifact, "source/postimages/" + path, bytes, members);
  }
  for (const image of MAIN_FORMAT_IMAGES) {
    assert.ok((await lstat(join(selected.mainRoot, image.path))).isFile());
    const bytes = await readFile(join(selected.mainRoot, image.path));
    mainImages.push({
      path: image.path,
      before: describe(requiredBytes(before, "main:" + image.path)),
      after: describe(bytes),
    });
    await writeArtifact(selected.artifact, "main/postimages/" + image.path, bytes, members);
  }
  return { sourceImages, mainImages };
}

async function prepareFormatting(selected: FormatContext): Promise<void> {
  assert.equal((await execute("pnpm", ["--version"], selected.root)).trim(), "11.28.10");
  const before = await readBeforeImages(selected);
  const formatter = await resolveFormatter(selected.root);
  await invokeFormatter(formatter, "--write", FORMAT_SOURCE_PATHS, selected.root);
  await invokeFormatter(formatter, "--check", FORMAT_SOURCE_PATHS, selected.root);
  const mainPaths = MAIN_FORMAT_IMAGES.map((image) => image.path);
  await invokeFormatter(formatter, "--write", mainPaths, selected.mainRoot);
  await invokeFormatter(formatter, "--check", mainPaths, selected.mainRoot);
  const checkOutput = await execute(
    process.execPath,
    [join(formatter.ownerRoot, "dist/cli.js"), "format:check", "--json"],
    selected.root,
  );
  const checkRaw: unknown = JSON.parse(checkOutput);
  assertFormatGateReport(checkRaw);
  const changed = (await git(selected.root, ["diff", "--name-only", "-z", "HEAD"]))
    .split("\0")
    .filter(Boolean)
    .toSorted();
  assert.ok(
    changed.every((path) => FORMAT_SOURCE_PATHS.includes(path)),
    "Formatter changed a path outside the closed source set",
  );
  assert.equal(
    (await git(selected.root, ["ls-files", "--others", "--exclude-standard"])).trim(),
    "",
  );
  const members: (ImageDescriptor & { readonly path: string })[] = [];
  const images = await collectPostimages(selected, before, members);
  const patch = await git(selected.root, [
    "diff",
    "--binary",
    "--full-index",
    "HEAD",
    "--",
    ...FORMAT_SOURCE_PATHS,
  ]);
  await writeArtifact(selected.artifact, "source-format.patch", Buffer.from(patch), members);
  await writeArtifact(selected.artifact, "format-check.json", Buffer.from(checkOutput), members);
  const receipt = {
    schemaVersion: 1,
    purpose:
      "Reviewable formatting output only; no committed-head full qualification, source admission or installer authorization.",
    source: {
      repository: process.env.GITHUB_REPOSITORY,
      head: selected.head,
      beforeTree: selected.beforeTree,
      workflowRef: process.env.GITHUB_WORKFLOW_REF,
      runId: process.env.GITHUB_RUN_ID,
      attempt: process.env.GITHUB_RUN_ATTEMPT,
    },
    tools: {
      node: process.version,
      pnpm: "11.28.10",
      stackToolchain: "0.1.1",
      oxfmt: "0.74.0",
      preset: describe(await readFile(formatter.preset)),
    },
    ...images,
    changedSourcePaths: changed,
    formatCheck: "passed",
    fullPreparation: "not-executed",
    historicalManagerExecution: "not-executed",
    next: "Review and commit the exact artifact output through ordinary Git before full committed-head preparation.",
  };
  await writeArtifact(
    selected.artifact,
    "format-preparation-receipt.json",
    Buffer.from(JSON.stringify(receipt, null, 2) + "\n"),
    members,
  );
  await writeFile(
    join(selected.artifact, "manifest.json"),
    JSON.stringify({ schemaVersion: 1, members }, null, 2) + "\n",
    { flag: "wx" },
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  assert.equal(process.argv.length, 3, "Select exactly one formatter preparation mode");
  const mode = process.argv[2];
  assert.ok(mode === "capture" || mode === "format", "Unknown formatter preparation mode");
  const selected = await context();
  if (mode === "capture") {
    await captureMainInputs(selected);
  } else {
    await prepareFormatting(selected);
  }
}

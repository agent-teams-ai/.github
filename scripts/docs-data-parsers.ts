import { isAlias, isNode, parseAllDocuments, parseDocument, visit, type Document } from "yaml";

export class DocsDataPolicyError extends Error {}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new DocsDataPolicyError(message);
  }
}

class JsonDuplicateScanner {
  readonly source: string;
  readonly label: string;
  offset: number;

  constructor(source: string, label: string) {
    this.source = source;
    this.label = label;
    this.offset = 0;
  }

  scan() {
    this.#value();
    this.#space();
    assert(this.offset === this.source.length, `${this.label} has trailing JSON input.`);
  }

  #space() {
    while (/\s/u.test(this.source[this.offset] ?? "")) {
      this.offset += 1;
    }
  }

  #value() {
    this.#space();
    const character = this.source[this.offset]!;
    if (character === "{") {
      this.#object();
      return;
    }
    if (character === "[") {
      this.#array();
      return;
    }
    if (character === '"') {
      this.#string();
      return;
    }
    const tail = this.source.slice(this.offset);
    const literal =
      /^(?:true|false|null|-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?)/u.exec(tail)?.[0];
    assert(literal !== undefined, `${this.label} is not valid JSON near byte ${this.offset}.`);
    this.offset += literal.length;
  }

  #object() {
    this.offset += 1;
    const keys = new Set<string>();
    this.#space();
    if (this.source[this.offset] === "}") {
      this.offset += 1;
      return;
    }
    while (true) {
      this.#space();
      assert(this.source[this.offset] === '"', `${this.label} object key is not a JSON string.`);
      const key = this.#string();
      assert(!keys.has(key), `${this.label} contains duplicate JSON key ${JSON.stringify(key)}.`);
      keys.add(key);
      this.#space();
      assert(this.source[this.offset] === ":", `${this.label} object key has no value.`);
      this.offset += 1;
      this.#value();
      this.#space();
      if (this.source[this.offset] === "}") {
        this.offset += 1;
        return;
      }
      assert(
        this.source[this.offset] === ",",
        `${this.label} object entries are not comma-separated.`,
      );
      this.offset += 1;
    }
  }

  #array() {
    this.offset += 1;
    this.#space();
    if (this.source[this.offset] === "]") {
      this.offset += 1;
      return;
    }
    while (true) {
      this.#value();
      this.#space();
      if (this.source[this.offset] === "]") {
        this.offset += 1;
        return;
      }
      assert(
        this.source[this.offset] === ",",
        `${this.label} array entries are not comma-separated.`,
      );
      this.offset += 1;
    }
  }

  #string(): string {
    const start = this.offset;
    this.offset += 1;
    while (this.offset < this.source.length) {
      const character = this.source[this.offset]!;
      if (character === '"') {
        this.offset += 1;
        const value: unknown = JSON.parse(this.source.slice(start, this.offset));
        assert(typeof value === "string", `${this.label} requires a JSON string.`);
        return value;
      }
      if (character === "\\") {
        this.offset += 2;
      } else {
        assert(character.charCodeAt(0) >= 0x20, `${this.label} contains a control character.`);
        this.offset += 1;
      }
    }
    throw new Error(`${this.label} contains an unterminated JSON string.`);
  }
}

export function parseJsonStrict(source: string, label: string, limit: number): unknown {
  assert(Buffer.byteLength(source) <= limit, `${label} exceeds its ${limit}-byte safety bound.`);
  new JsonDuplicateScanner(source, label).scan();
  return JSON.parse(source);
}

function strictDocumentValue(document: Document.Parsed, label: string): unknown {
  assert(
    document.errors.length === 0,
    `${label} is not strict duplicate-free YAML: ${document.errors.map(({ message }) => message).join("; ")}`,
  );
  visit(document, (_key, node) => {
    assert(!isAlias(node), `${label} must not contain YAML aliases.`);
    if (isNode(node)) {
      assert(node.anchor === undefined, `${label} must not contain YAML anchors.`);
      assert(node.tag === undefined, `${label} must not contain explicit YAML tags.`);
    }
  });
  return document.toJS({ maxAliasCount: 0 });
}

const YAML_OPTIONS = { prettyErrors: false, strict: true, uniqueKeys: true } as const;

export function parseYamlStrict(source: string, label: string, limit: number): unknown {
  assert(Buffer.byteLength(source) <= limit, `${label} exceeds its ${limit}-byte safety bound.`);
  return strictDocumentValue(parseDocument(source, YAML_OPTIONS), label);
}

function mapping(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : undefined;
}

function onlyKeys(value: Record<string, unknown> | undefined, allowed: readonly string[]): boolean {
  return value !== undefined && Object.keys(value).every((key) => allowed.includes(key));
}

const MANAGER_VERSION = /^(?:1[2-9]|[2-9][0-9])\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)$/u;
const MANAGER_EXECUTABLE = /^@pnpm\/exe\.[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const SHA512_INTEGRITY = /^sha512-[A-Za-z0-9+/]{86}==$/u;
const MANAGER_PACKAGE_FIELDS = ["resolution", "cpu", "os", "libc", "engines", "hasBin"];

function isRegistryArtifact(value: unknown): boolean {
  const artifact = mapping(value);
  const resolution = mapping(artifact?.["resolution"]);
  return (
    onlyKeys(artifact, MANAGER_PACKAGE_FIELDS) &&
    onlyKeys(resolution, ["integrity"]) &&
    typeof resolution?.["integrity"] === "string" &&
    SHA512_INTEGRITY.test(resolution["integrity"])
  );
}

function isManagerLocator(locator: string, version: string): boolean {
  const suffix = `@${version}`;
  const name = locator.endsWith(suffix) ? locator.slice(0, -suffix.length) : "";
  return name === "pnpm" || MANAGER_EXECUTABLE.test(name);
}

function isManagerSnapshot(locator: string, value: unknown, version: string): boolean {
  const snapshot = mapping(value);
  if (locator !== `pnpm@${version}`) {
    return (
      onlyKeys(snapshot, ["optional"]) && typeof (snapshot?.["optional"] ?? true) === "boolean"
    );
  }
  const executables = mapping(snapshot?.["optionalDependencies"] ?? {});
  return (
    onlyKeys(snapshot, ["optionalDependencies"]) &&
    executables !== undefined &&
    Object.entries(executables).every(
      ([name, resolved]) => MANAGER_EXECUTABLE.test(name) && resolved === version,
    )
  );
}

/** Returns the exact pnpm release when the importer declares pnpm and nothing else. */
function selectedManagerVersion(
  importers: Record<string, unknown> | undefined,
): string | undefined {
  const root = mapping(importers?.["."]);
  const managers = mapping(root?.["packageManagerDependencies"]);
  const manager = mapping(managers?.["pnpm"]);
  const version = manager?.["version"];
  const closed =
    onlyKeys(importers, ["."]) &&
    onlyKeys(root, ["configDependencies", "packageManagerDependencies"]) &&
    onlyKeys(mapping(root?.["configDependencies"] ?? {}), []) &&
    onlyKeys(managers, ["pnpm"]) &&
    onlyKeys(manager, ["specifier", "version"]) &&
    manager?.["specifier"] === version;
  return closed && typeof version === "string" && MANAGER_VERSION.test(version)
    ? version
    : undefined;
}

/**
 * pnpm 12 records its own integrity in a separate leading document. It may describe one pnpm
 * release and nothing else: every artifact must resolve from the registry by a single sha512
 * integrity, so no tarball, directory, git or configuration dependency can hide here.
 */
function packageManagerDocumentVersion(value: unknown): string | undefined {
  const environment = mapping(value);
  const version = selectedManagerVersion(mapping(environment?.["importers"]));
  const packages = mapping(environment?.["packages"]);
  const snapshots = mapping(environment?.["snapshots"]);
  if (version === undefined || packages === undefined || snapshots === undefined) {
    return undefined;
  }
  const locators = Object.keys(packages);
  const closed =
    onlyKeys(environment, ["lockfileVersion", "importers", "packages", "snapshots"]) &&
    String(environment?.["lockfileVersion"]) === "9.0" &&
    locators.includes(`pnpm@${version}`) &&
    Object.keys(snapshots).length === locators.length &&
    locators.every(
      (locator) =>
        isManagerLocator(locator, version) &&
        isRegistryArtifact(packages[locator]) &&
        Object.hasOwn(snapshots, locator) &&
        isManagerSnapshot(locator, snapshots[locator], version),
    );
  return closed ? version : undefined;
}

/**
 * Reads the project lock. A leading pnpm 12 document is admitted only when it records exactly the
 * manifest's packageManager; pnpm 11 consumers therefore cannot carry one.
 */
export function parsePnpmLockStrict(
  source: string,
  label: string,
  limit: number,
  packageManager: unknown,
): unknown {
  assert(Buffer.byteLength(source) <= limit, `${label} exceeds its ${limit}-byte safety bound.`);
  const values = [...parseAllDocuments(source, YAML_OPTIONS)].map((document) =>
    strictDocumentValue(document, label),
  );
  assert(values.length === 1 || values.length === 2, `${label} has unexpected YAML documents.`);
  if (values.length === 2) {
    const recorded = packageManagerDocumentVersion(values[0]);
    assert(
      recorded !== undefined &&
        typeof packageManager === "string" &&
        packageManager.replace(/\+sha512\.[0-9a-f]{128}$/u, "") === `pnpm@${recorded}`,
      `${label} leading document must describe only the selected pnpm release.`,
    );
  }
  return values.at(-1);
}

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

const PACKAGE_MANAGER_LOCATOR =
  /^(?:pnpm|@pnpm\/exe(?:\.[a-z0-9-]+)?)@[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?$/u;

function closedMapping(
  value: unknown,
  allowed: readonly string[],
  label: string,
): Record<string, unknown> {
  assert(
    value !== null &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      Object.keys(value).every((key) => allowed.includes(key)),
    `${label} leading document must describe only pnpm itself.`,
  );
  return Object.fromEntries(Object.entries(value));
}

/**
 * pnpm 12 records its own integrity in a separate leading document. That document may describe
 * pnpm and nothing else: configuration dependencies can change resolution and stay refused.
 */
function assertPackageManagerDocument(value: unknown, label: string): void {
  const environment = closedMapping(
    value,
    ["lockfileVersion", "importers", "packages", "snapshots"],
    label,
  );
  const importers = closedMapping(environment.importers, ["."], label);
  const root = closedMapping(
    importers["."],
    ["configDependencies", "packageManagerDependencies"],
    label,
  );
  closedMapping(root.configDependencies ?? {}, [], label);
  closedMapping(root.packageManagerDependencies, ["pnpm", "@pnpm/exe"], label);
  const packages = environment.packages;
  assert(
    packages !== null &&
      typeof packages === "object" &&
      Object.keys(packages).every((locator) => PACKAGE_MANAGER_LOCATOR.test(locator)),
    `${label} leading document must describe only pnpm itself.`,
  );
}

/** Reads the project lock from a pnpm 11 or pnpm 12 lockfile. */
export function parsePnpmLockStrict(source: string, label: string, limit: number): unknown {
  assert(Buffer.byteLength(source) <= limit, `${label} exceeds its ${limit}-byte safety bound.`);
  const values = [...parseAllDocuments(source, YAML_OPTIONS)].map((document) =>
    strictDocumentValue(document, label),
  );
  assert(values.length === 1 || values.length === 2, `${label} has unexpected YAML documents.`);
  if (values.length === 2) {
    assertPackageManagerDocument(values[0], label);
  }
  return values.at(-1);
}

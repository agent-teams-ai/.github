import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  assertActionsWorkflowPermissions,
  assertIdentityRuleset,
  assertRegularGitFile,
} from "./audit-commit-author-identity.mjs";

const workflow = await readFile(".github/workflows/commit-author-identity-check.yml", "utf8");
const source = workflow
  .split("          script: |\n")[1]
  .split("\n")
  .map((line) => line.slice(12))
  .join("\n");
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const execute = new AsyncFunction("context", "github", "core", source);
const policy = JSON.parse(await readFile("governance/commit-author-identity.json", "utf8"));
const template = await readFile("scripts/fixtures/commit-author-identity-caller.yml", "utf8");
const base = "a".repeat(40),
  head = "b".repeat(40),
  central = "c".repeat(40);
const human = { login: "777genius", type: "User" };
const commit = (author = human, name = "iliya", email = "iliyazelenkog@gmail.com", sha = head) => ({
  sha,
  author,
  commit: {
    author: { name, email },
    committer: { name: "iliya", email: "iliyazelenkog@gmail.com" },
  },
  committer: human,
});
const clone = (value) => structuredClone(value);
function fixture() {
  const repository = { id: 10, full_name: "agent-teams-ai/example", default_branch: "main" };
  const pull = {
    id: 20,
    number: 7,
    state: "open",
    merged: false,
    user: human,
    commits: 1,
    base: { sha: base, ref: "main", repo: repository },
    head: { sha: head, repo: { id: 30, full_name: "contributor/fork" } },
  };
  return {
    repository,
    pull,
    commits: [commit()],
    policy: clone(policy),
    template,
    baseCaller: template.replace("CENTRAL_REVISION", central),
    headCaller: template.replace("CENTRAL_REVISION", central),
    statuses: [],
    failures: [],
    pullReads: 0,
  };
}
async function run(f) {
  f.operations = [];
  const unavailable = (stage) => {
    f.operations.push(stage);
    if (f.unavailable === stage) throw new Error(`Transport unavailable: ${stage}`);
  };
  const target = (ref) => (Object.hasOwn(f.targets ?? {}, ref) ? f.targets[ref] : workflow);
  const github = {
    request: async (route, parameters) => {
      unavailable("activity");
      assert.equal(route, "GET /repos/{owner}/{repo}/activity");
      assert.equal(parameters.ref, `refs/heads/${f.pull.head.ref}`);
      return { data: clone(f.activity ?? []) };
    },
    rest: {
      pulls: {
        get: async () => {
          unavailable(++f.pullReads === 1 ? "pull" : "refresh");
          return { data: clone(f.pullReads === 1 ? f.pull : (f.latePull ?? f.pull)) };
        },
        listCommits: "commits",
        list: "open",
      },
      repos: {
        get: async () => {
          unavailable("repository");
          await f.onRepositoryRead?.(++f.repositoryReads);
          return { data: f.repository };
        },
        getBranch: async () => {
          unavailable("central");
          return {
            data: { commit: { sha: ++f.branchReads === 1 ? central : (f.lateCentral ?? central) } },
          };
        },
        getContent: async ({ path, ref }) => {
          unavailable(path);
          let text =
            path === "governance/commit-author-identity.json"
              ? JSON.stringify(f.policy)
              : path === "scripts/fixtures/commit-author-identity-caller.yml"
                ? f.template
                : path === ".github/workflows/commit-author-identity-check.yml"
                  ? target(ref)
                  : ref === base
                    ? f.baseCaller
                    : f.headCaller;
          if (f.contentOverride) text = f.contentOverride(path, ref, text);
          if (text === null) throw new Error("404 missing caller");
          return {
            data: {
              type: "file",
              encoding: "base64",
              sha: createHash("sha1").update(text).digest("hex"),
              content: Buffer.from(text).toString("base64"),
            },
          };
        },
        createCommitStatus: async (value) => {
          unavailable(value.state);
          f.statuses.push(value);
          f.onStatus?.(value);
        },
      },
      git: {
        getTree: async ({ tree_sha }) => {
          unavailable("git");
          const values = {
            "governance/commit-author-identity.json": JSON.stringify(f.policy),
            "scripts/fixtures/commit-author-identity-caller.yml": f.template,
            ".github/workflows/commit-author-identity-check.yml": target(tree_sha),
            ".github/workflows/commit-author-identity.yml":
              tree_sha === base ? f.baseCaller : f.headCaller,
          };
          const tree = Object.entries(values)
            .filter(([, value]) => value !== null)
            .map(([path, value]) => ({
              path,
              type: "blob",
              mode:
                path.endsWith("identity-check.yml") && tree_sha === f.upgrade
                  ? (f.targetMode ?? "100644")
                  : tree_sha === head
                    ? (f.gitMode ?? "100644")
                    : "100644",
              sha: createHash("sha1").update(value).digest("hex"),
            }));
          return { data: { truncated: f.gitTruncated ?? false, tree } };
        },
      },
    },
    paginate: async (method, parameters) => {
      unavailable(method);
      assert.equal(parameters.per_page, 100);
      return clone(method === "open" ? (f.open ?? [f.pull]) : f.commits);
    },
  };
  const context = {
    repo: { owner: "agent-teams-ai", repo: f.repository.full_name.split("/")[1] },
    eventName: f.event ?? "pull_request_target",
    payload: {
      pull_request: { number: f.pull.number, head: { sha: "e".repeat(40) }, user: human },
    },
  };
  f.repositoryReads = 0;
  f.branchReads = 0;
  await execute(context, github, {
    setFailed: (value) => f.failures.push(value),
    warning: () => {},
  });
  return f;
}
const states = (f) => f.statuses.map((value) => value.state);
async function rejected(mutate) {
  const f = fixture();
  mutate(f);
  await run(f);
  assert.ok(f.failures.length > 0);
  assert.ok(!states(f).includes("success"));
  if (states(f).includes("pending")) assert.equal(states(f).at(-1), "failure");
  return f;
}
test("exact owner source identity and external original metadata pass on the independent head", async () => {
  for (const [user, commits] of [
    [human, [commit()]],
    [human, [commit(null)]],
    [
      { login: "alice", type: "User" },
      [commit({ login: "alice", type: "User" }, "Alice", "alice@example.org")],
    ],
    [{ login: "alice", type: "User" }, [commit(null, "Alice", "alice@example.org")]],
    [
      { login: "alice", type: "User" },
      [commit({ login: "alice", type: "User" }, "iliya", "alice@example.org")],
    ],
  ]) {
    const f = fixture();
    f.pull.user = user;
    f.commits = commits;
    if (user !== human) {
      commits[0].commit.committer = { name: "GitHub", email: "noreply@github.com" };
      commits[0].committer = { login: "web-flow", type: "User" };
    }
    await run(f);
    assert.deepEqual(f.failures, []);
    assert.deepEqual(states(f), ["pending", "success"]);
    assert.ok(
      f.statuses.every((value) => value.sha === head && value.context === "commit-author-identity"),
    );
    assert.equal(f.pullReads, 2);
    assert.equal(
      f.operations.at(-2),
      "open",
      "Same-head PR ownership must be the last metadata read",
    );
  }
  const f = fixture();
  f.commits = [commit(null, "Alice", "alice@openai.com")];
  f.commits[0].commit.committer = { name: "Alice", email: "alice@openai.com" };
  f.commits[0].committer = null;
  await run(f);
  assert.deepEqual(states(f), ["pending", "success"]);
});
test("owner source committers must be exact, including unassociated owner authors", async () => {
  for (const author of [human, null])
    for (const committer of [
      undefined,
      null,
      {},
      { name: "iliya" },
      { email: "iliyazelenkog@gmail.com" },
      { name: "wrong", email: "iliyazelenkog@gmail.com" },
      { name: "iliya", email: "wrong@example.org" },
      { name: "GitHub", email: "noreply@github.com" },
      { name: "web-flow", email: "noreply@github.com" },
      { name: "technical", email: "technical@example.org" },
      { name: "Iliya", email: "iliyazelenkog@gmail.com" },
      { name: "iliya", email: "iliyazelenkog@gmail.com " },
    ]) {
      const f = await rejected((value) => {
        value.commits = [commit(author)];
        value.commits[0].commit.committer = committer;
      });
      assert.match(f.failures[0], /exact raw author AND committer/u);
    }
});
test("all four exact canonical and alias raw-role combinations pass", async () => {
  for (const authorName of ["iliya", "Илия"])
    for (const committerName of ["iliya", "Илия"]) {
      const f = fixture();
      f.policy.owner.name_aliases = ["Илия"];
      f.commits = [commit(human, authorName)];
      f.commits[0].commit.committer.name = committerName;
      await run(f);
      assert.deepEqual(f.failures, []);
      assert.deepEqual(states(f), ["pending", "success"]);
    }
});
test("connector owner metadata passes for every source commit without rewriting", async () => {
  const f = fixture();
  f.policy.owner.name_aliases = ["Илия"];
  f.pull.commits = 4;
  f.commits = ["d".repeat(40), "e".repeat(40), "f".repeat(40), head].map((sha) => {
    const value = commit(human, "Илия", "iliyazelenkog@gmail.com", sha);
    value.commit.committer = { name: "Илия", email: "iliyazelenkog@gmail.com" };
    return value;
  });
  await run(f);
  assert.deepEqual(f.failures, []);
  assert.deepEqual(states(f), ["pending", "success"]);
});
test("absent aliases preserve canonical-only raw-role admission", async () => {
  const canonical = fixture();
  delete canonical.policy.owner.name_aliases;
  await run(canonical);
  assert.deepEqual(states(canonical), ["pending", "success"]);
  for (const role of ["author", "committer"]) {
    const f = await rejected((value) => {
      delete value.policy.owner.name_aliases;
      value.commits[0].commit[role].name = "Илия";
    });
    assert.match(f.failures[0], /exact raw author AND committer/u);
  }
});
test("empty aliases remain canonical-only and ordinary internal spaces require explicit admission", async () => {
  const canonical = fixture();
  canonical.policy.owner.name_aliases = [];
  await run(canonical);
  assert.deepEqual(canonical.failures, []);
  assert.deepEqual(states(canonical), ["pending", "success"]);
  const spaced = fixture();
  spaced.policy.owner.name_aliases = ["Iliya Owner"];
  spaced.commits[0].commit.author.name = "Iliya Owner";
  spaced.commits[0].commit.committer.name = "Iliya Owner";
  await run(spaced);
  assert.deepEqual(spaced.failures, []);
  assert.deepEqual(states(spaced), ["pending", "success"]);
  const unauthorized = await rejected((value) => {
    value.policy.owner.name_aliases = [];
    value.commits[0].commit.author.name = "Илия";
  });
  assert.match(unauthorized.failures[0], /exact raw author AND committer/u);
});
test("malformed alias policies fail closed before commit inspection", async () => {
  for (const aliases of [
    null,
    false,
    1,
    "Илия",
    {},
    [null],
    [1],
    [""],
    [" "],
    [" Илия"],
    ["Илия "],
    ["Илия\t"],
    ["Илия\n"],
    ["Илия\u0000"],
    ["Ил\u200bия"],
    ["Илия\u00a0"],
    ["Ил\u2028ия"],
    ["Ил\u2029ия"],
    ["iliya"],
    ["Илия", "Илия"],
    ["Илия", "iliya"],
  ]) {
    const f = await rejected((value) => {
      value.policy.owner.name_aliases = aliases;
    });
    assert.match(f.failures[0], /Invalid owner identity name aliases/u);
    assert.ok(!f.operations.includes("commits"));
  }
});
test("alias owner names and emails require exact bytes for both raw roles", async () => {
  for (const role of ["author", "committer"])
    for (const [field, values] of [
      ["name", ["ИЛИЯ", "илия", " Илия", "Илия ", "Ил\u200bия", "wrong"]],
      ["email", ["wrong@example.org", "iliyazelenkog@gmail.com ", "ILIYAZELENKOG@gmail.com"]],
    ])
      for (const value of values) {
        const f = await rejected((changed) => {
          changed.policy.owner.name_aliases = ["Илия"];
          changed.commits[0].commit.author.name = "Илия";
          changed.commits[0].commit.committer.name = "Илия";
          changed.commits[0].commit[role][field] = value;
        });
        assert.match(f.failures[0], /exact raw author AND committer/u);
      }
});
test("unassociated aliases classify owner claims case-insensitively and reject wrong email", async () => {
  for (const name of ["Илия", "ИЛИЯ", "илия"]) {
    const f = await rejected((value) => {
      value.policy.owner.name_aliases = ["Илия"];
      value.commits = [commit(null, name, "wrong@example.org")];
    });
    assert.match(f.failures[0], /exact raw author AND committer/u);
  }
  const f = fixture();
  f.policy.owner.name_aliases = ["Илия"];
  f.commits = [commit(null, "Илия")];
  f.commits[0].commit.committer.name = "Илия";
  await run(f);
  assert.deepEqual(f.failures, []);
  assert.deepEqual(states(f), ["pending", "success"]);
});
test("associated external authors sharing an alias retain original display and technical committer", async () => {
  const f = fixture();
  f.policy.owner.name_aliases = ["Илия"];
  f.pull.user = { login: "alice", type: "User" };
  f.commits = [commit(f.pull.user, "Илия", "alice@example.org")];
  f.commits[0].committer = { login: "web-flow", type: "User" };
  f.commits[0].commit.committer = { name: "GitHub", email: "noreply@github.com" };
  const original = clone(f.commits);
  await run(f);
  assert.deepEqual(f.failures, []);
  assert.deepEqual(states(f), ["pending", "success"]);
  assert.deepEqual(f.commits, original);
});
test("known unassociated Codex/OpenAI source authors cannot masquerade as humans", async () => {
  for (const [name, email] of [
    ["Codex", "codex@openai.com"],
    ["OpenAI", "openai@openai.com"],
    [" OpenAI Codex ", "CODEX@OPENAI.COM"],
    ["Codex", "unknown@example.org"],
    ["Alice", "codex@openai.com"],
    ["Alice", "openai@users.noreply.github.com"],
  ]) {
    const f = await rejected((value) => {
      value.commits = [commit(null, name, email)];
    });
    assert.match(f.failures[0], /Codex\/OpenAI source commit AUTHOR/u);
  }
});
test("repository publisher serialization is a workflow concurrency contract", () => {
  const block = /^concurrency:\n((?:  .*\n)+)/mu.exec(workflow)?.[1];
  assert.deepEqual(
    block?.split("\n").filter((line) => line && !line.trimStart().startsWith("#")),
    [
      "  group: commit-author-identity-${{ github.repository }}",
      "  cancel-in-progress: false",
      "  queue: max",
    ],
  );
});
test("overlapping older human run cannot overwrite a same-head Bot failure with success", async () => {
  const older = fixture(),
    bot = fixture(),
    published = [];
  bot.pull.number = 8;
  bot.pull.user = { login: "renovate", type: "Bot" };
  older.onStatus = (value) => published.push(["human", value.sha, value.state]);
  bot.onStatus = (value) => published.push(["bot", value.sha, value.state]);
  older.onRepositoryRead = async (count) => {
    if (count === 2) {
      older.open = [clone(older.pull), clone(bot.pull)];
      await run(bot);
    }
  };
  await run(older);
  assert.deepEqual(published, [
    ["human", head, "pending"],
    ["bot", head, "pending"],
    ["bot", head, "failure"],
    ["human", head, "failure"],
  ]);
  assert.match(bot.failures[0], /Bot\/GitHub PR authors/u);
  assert.match(older.failures[0], /Conflicting Bot\/GitHub PR author/u);
});
test("canonical pin-only upgrade admits reviewed implementation bytes and rejects other targets", async () => {
  const upgrade = "d".repeat(40);
  const upgraded = () => {
    const f = fixture();
    f.upgrade = upgrade;
    f.headCaller = template.replace("CENTRAL_REVISION", upgrade);
    return f;
  };
  const good = upgraded();
  await run(good);
  assert.deepEqual(good.failures, []);
  assert.deepEqual(states(good), ["pending", "success"]);
  for (const mutate of [
    (f) => {
      f.targets = { [upgrade]: workflow + "# unreviewed implementation\n" };
    },
    (f) => {
      f.targets = { [upgrade]: null };
    },
    (f) => {
      let reads = 0;
      f.contentOverride = (path, ref, text) =>
        path.endsWith("identity-check.yml") && ref === upgrade && ++reads === 2 ? null : text;
    },
    (f) => {
      f.targetMode = "120000";
    },
    (f) => {
      f.targetMode = "160000";
    },
    (f) => {
      f.headCaller += "# extra caller text\n";
    },
    (f) => {
      f.baseCaller += "# extra caller text\n";
    },
    (f) => {
      f.headCaller = f.headCaller.replace(upgrade, "0".repeat(40));
    },
    (f) => {
      f.headCaller = f.headCaller.replace(upgrade, "main");
    },
    (f) => {
      f.lateCentral = "e".repeat(40);
      f.targets = { [f.lateCentral]: workflow + "# authority moved\n" };
    },
  ]) {
    const f = upgraded();
    mutate(f);
    await run(f);
    assert.ok(f.failures.length > 0);
    assert.deepEqual(states(f), ["pending", "failure"]);
  }
});
test("central local caller uses trusted base workflow; same-head Bot PR cannot borrow human success", async () => {
  const f = fixture();
  f.repository.full_name = "agent-teams-ai/.github";
  f.baseCaller = f.headCaller = await readFile(
    ".github/workflows/commit-author-identity.yml",
    "utf8",
  );
  await run(f);
  assert.deepEqual(f.failures, []);
  f.statuses = [];
  f.failures = [];
  f.pullReads = 0;
  f.contentOverride = (path, ref, text) =>
    path.endsWith("identity-check.yml") && ref === head ? text + " " : text;
  await run(f);
  assert.ok(f.failures.length > 0);
  assert.deepEqual(states(f), ["pending", "failure"]);
  await rejected((value) => {
    value.open = [
      value.pull,
      { ...value.pull, number: 8, user: { type: "Bot", login: "renovate" } },
    ];
  });
});
test("rejects Bot PR authors with owner commits, and bot/GitHub commit authors", async () => {
  for (const login of ["github-actions[bot]", "dependabot[bot]", "renovate"]) {
    await rejected((f) => {
      f.pull.user = { login, type: "Bot" };
    });
    await rejected((f) => {
      f.commits = [commit({ login, type: "Bot" })];
    });
  }
  for (const [author, name, email] of [
    [null, "github-actions[bot]", "41898282+github-actions[bot]@users.noreply.github.com"],
    [null, "dependabot[bot]", "49699333+dependabot[bot]@users.noreply.github.com"],
    [null, "GitHub", "noreply@github.com"],
    [null, " GitHub ", "noreply@github.com "],
    [null, "Alice", "NOREPLY@GITHUB.COM"],
    [{ login: "web-flow", type: "User" }, "Alice", "alice@example.org"],
    [human, "iliya", "wrong@example.org"],
    [null, "iliya", "wrong@example.org"],
    [human, "wrong", "iliyazelenkog@gmail.com"],
  ])
    await rejected((f) => {
      f.commits = [commit(author, name, email)];
    });
});
const renovate = { id: 29139614, login: "renovate[bot]", type: "Bot" };
function renovateFixture() {
  const f = fixture();
  f.repository.full_name = "agent-teams-ai/typescript-frontend-template";
  f.pull.user = renovate;
  f.pull.head.ref = "renovate/pnpm-12.x";
  f.pull.head.repo = { id: f.repository.id, full_name: f.repository.full_name };
  const value = commit(
    renovate,
    "renovate[bot]",
    "29139614+renovate[bot]@users.noreply.github.com",
  );
  value.commit.committer = { name: "GitHub", email: "noreply@github.com" };
  value.commit.verification = { verified: true, reason: "valid" };
  value.committer = { id: 19864447, login: "web-flow", type: "User" };
  f.commits = [value];
  f.activity = [{ ref: "refs/heads/renovate/pnpm-12.x", after: head, actor: renovate }];
  return f;
}
test("Renovate policy names one real app account and one repository", () => {
  assert.deepEqual(policy.renovate_pull_requests, {
    repositories: ["agent-teams-ai/typescript-frontend-template"],
    account: renovate,
  });
});
test("a Renovate PR with app-pushed GitHub-signed commits passes in the listed repository", async () => {
  const f = renovateFixture();
  await run(f);
  assert.deepEqual(f.failures, []);
  assert.deepEqual(states(f), ["pending", "success"]);
});
test("a Renovate PR fails closed for forged, foreign, mixed or out-of-scope evidence", async () => {
  const dependabot = { id: 49699333, login: "dependabot[bot]", type: "Bot" };
  for (const [name, [reason, mutate]] of Object.entries({
    "unlisted repository": [
      /Bot\/GitHub PR authors/u,
      (f) => {
        f.repository.full_name = "agent-teams-ai/example";
      },
    ],
    "policy without Renovate": [
      /Bot\/GitHub PR authors/u,
      (f) => {
        delete f.policy.renovate_pull_requests;
      },
    ],
    "policy with another bot": [
      /Invalid Renovate pull request policy/u,
      (f) => {
        f.policy.renovate_pull_requests.account = dependabot;
        f.pull.user = dependabot;
      },
    ],
    "policy with another login": [
      /Invalid Renovate pull request policy/u,
      (f) => {
        f.policy.renovate_pull_requests.account = { ...renovate, login: "dependabot[bot]" };
      },
    ],
    "malformed policy": [
      /Invalid Renovate pull request policy/u,
      (f) => {
        f.policy.renovate_pull_requests = { repositories: "all", account: renovate };
      },
    ],
    "another bot": [
      /Bot\/GitHub PR authors/u,
      (f) => {
        f.pull.user = dependabot;
      },
    ],
    "same login with another account ID": [
      /Bot\/GitHub PR authors/u,
      (f) => {
        f.pull.user = { ...renovate, id: 1 };
      },
    ],
    "same ID with another login": [
      /Bot\/GitHub PR authors/u,
      (f) => {
        f.pull.user = { ...renovate, login: "renovate" };
      },
    ],
    "same ID with a user type": [
      /Bot\/GitHub/u,
      (f) => {
        f.pull.user = { ...renovate, type: "User" };
      },
    ],
    "human PR with a Renovate commit": [
      /Bot\/GitHub/u,
      (f) => {
        f.pull.user = human;
      },
    ],
    "fork head": [
      /Bot\/GitHub PR authors/u,
      (f) => {
        f.pull.head.repo = { id: 30, full_name: "contributor/fork" };
      },
    ],
    "unsigned commit with the Renovate email": [
      /only GitHub-signed commits/u,
      (f) => {
        f.commits[0].commit.verification = { verified: false, reason: "unsigned" };
      },
    ],
    "unverified commit": [
      /only GitHub-signed commits/u,
      (f) => {
        f.commits[0].commit.verification.verified = false;
      },
    ],
    "verification without a valid reason": [
      /only GitHub-signed commits/u,
      (f) => {
        f.commits[0].commit.verification.reason = "expired_key";
      },
    ],
    "wrong raw name": [
      /only GitHub-signed commits/u,
      (f) => {
        f.commits[0].commit.author.name = "Renovate";
      },
    ],
    "wrong raw committer": [
      /only GitHub-signed commits/u,
      (f) => {
        f.commits[0].commit.committer.email = "someone@example.org";
      },
    ],
    "missing verification": [
      /only GitHub-signed commits/u,
      (f) => {
        delete f.commits[0].commit.verification;
      },
    ],
    "commit not linked to the account": [
      /only GitHub-signed commits/u,
      (f) => {
        f.commits[0].author = null;
      },
    ],
    "commit linked to a human": [
      /only GitHub-signed commits/u,
      (f) => {
        f.commits[0].author = human;
      },
    ],
    "committer that is not GitHub": [
      /only GitHub-signed commits/u,
      (f) => {
        f.commits[0].committer = human;
      },
    ],
    "wrong raw email": [
      /only GitHub-signed commits/u,
      (f) => {
        f.commits[0].commit.author.email = "bot@renovateapp.com";
      },
    ],
    "additional human commit": [
      /only GitHub-signed commits/u,
      (f) => {
        f.commits.unshift(commit(human, "iliya", "iliyazelenkog@gmail.com", central));
        f.pull.commits = 2;
      },
    ],
    "head pushed by a human": [
      /not pushed by the Renovate app/u,
      (f) => {
        f.activity[0].actor = { ...human, id: 13103045 };
      },
    ],
    "activity for another head": [
      /not pushed by the Renovate app/u,
      (f) => {
        f.activity[0].after = central;
      },
    ],
    "activity of another branch": [
      /not pushed by the Renovate app/u,
      (f) => {
        f.activity[0].ref = "refs/heads/other";
      },
    ],
    "missing activity": [
      /not pushed by the Renovate app/u,
      (f) => {
        f.activity = [];
      },
    ],
    "unavailable activity": [
      /Transport unavailable: activity/u,
      (f) => {
        f.unavailable = "activity";
      },
    ],
    "head moved to another branch name": [
      /changed during verification/u,
      (f) => {
        f.latePull = clone(f.pull);
        f.latePull.head.ref = "other";
      },
    ],
    "PR author ID changed during the check": [
      /changed during verification/u,
      (f) => {
        f.latePull = clone(f.pull);
        f.latePull.user.id = 1;
      },
    ],
    "human PR on the same head": [
      /Conflicting/u,
      (f) => {
        f.open = [f.pull, { ...f.pull, number: 8, user: human }];
      },
    ],
  })) {
    const f = renovateFixture();
    mutate(f);
    await run(f);
    assert.match(f.failures[0] ?? "", reason, name);
    assert.deepEqual(states(f), ["pending", "failure"], name);
  }
});
test("complete pagination checks every commit including earlier bots", async () => {
  const f = fixture();
  f.commits = Array.from({ length: 101 }, (_, i) =>
    commit(human, "iliya", "iliyazelenkog@gmail.com", (i + 1).toString(16).padStart(40, "0")),
  );
  f.commits.at(-1).sha = head;
  f.pull.commits = 101;
  await run(f);
  assert.deepEqual(f.failures, []);
  await rejected((value) => {
    value.pull.commits = 2;
    value.commits = [commit(null, "dependabot[bot]", "bot@example.org", central), commit()];
  });
  for (const mutate of [
    (f) => {
      f.pull.commits = 2;
    },
    (f) => {
      f.pull.commits = 251;
    },
    (f) => {
      f.commits[0].sha = central;
    },
    (f) => {
      f.pull.commits = 2;
      f.commits.push(commit());
    },
    (f) => {
      f.commits = [];
    },
    (f) => {
      f.commits[0].commit.author = null;
    },
    (f) => {
      f.commits[0].author = undefined;
    },
  ])
    await rejected(mutate);
});
test("rejects absent, deleted, broken, filtered, unpinned or changed caller", async () => {
  for (const mutate of [
    (f) => {
      f.headCaller = null;
    },
    (f) => {
      f.baseCaller = null;
    },
    (f) => {
      f.headCaller = f.headCaller.replace("statuses: write", "statuses: read");
    },
    (f) => {
      f.baseCaller = f.headCaller = f.baseCaller.replace("pull_request_target:", "pull_request:");
    },
    (f) => {
      f.baseCaller = f.headCaller = f.baseCaller.replace(central, "main");
    },
    (f) => {
      f.baseCaller = f.headCaller = f.baseCaller.replace(central, "0".repeat(40));
    },
    (f) => {
      f.baseCaller = f.headCaller = f.baseCaller.replace("synchronize, ", "");
    },
  ])
    await rejected(mutate);
});
test("head/base/user/count movement and API/status transport failure cannot pass", async () => {
  for (const mutate of [
    (f) => {
      f.latePull = clone(f.pull);
      f.latePull.head.sha = central;
    },
    (f) => {
      f.latePull = clone(f.pull);
      f.latePull.base.sha = central;
    },
    (f) => {
      f.latePull = clone(f.pull);
      f.latePull.user = { login: "dependabot[bot]", type: "Bot" };
    },
    (f) => {
      f.latePull = clone(f.pull);
      f.latePull.commits = 2;
    },
    (f) => {
      f.pull.base.ref = "topic";
    },
    (f) => {
      f.pull.state = "closed";
    },
    (f) => {
      f.event = "pull_request";
    },
    (f) => {
      f.policy.owner = {};
    },
  ])
    await rejected(mutate);
  for (const stage of [
    "pull",
    "refresh",
    "repository",
    "central",
    "git",
    "commits",
    "open",
    "success",
    "pending",
    "governance/commit-author-identity.json",
    "scripts/fixtures/commit-author-identity-caller.yml",
    ".github/workflows/commit-author-identity.yml",
  ]) {
    const f = fixture();
    f.unavailable = stage;
    await run(f);
    assert.ok(f.failures.length > 0);
    assert.ok(!states(f).includes("success"));
  }
});
test("late policy/template drift and failure-status write error fail closed", async () => {
  for (const path of [
    "governance/commit-author-identity.json",
    "scripts/fixtures/commit-author-identity-caller.yml",
  ]) {
    let reads = 0;
    await rejected((f) => {
      f.contentOverride = (currentPath, ref, text) =>
        currentPath === path && ++reads === 2 ? text + " " : text;
    });
  }
  const f = fixture();
  f.pull.user = { type: "Bot", login: "renovate" };
  f.unavailable = "failure";
  await run(f);
  assert.ok(f.failures.length > 0);
  assert.deepEqual(states(f), ["pending"]);
});
const ownerPrRepositories = [
  "agent-teams-ai/.github",
  "agent-teams-ai/engineering-foundation",
  "agent-teams-ai/extension-foundation",
  "agent-teams-ai/agent-runtime",
  "agent-teams-ai/agent-teams-platform",
  "agent-teams-ai/agent-teams-orchestrator",
];
const ownerPrActor = { actor_id: 13103045, actor_type: "User", bypass_mode: "pull_request" };

// This independent scope oracle catches an unintended expansion of the canonical policy.
test("identity policy retains the default and only the six approved owner PR compatibility targets", () => {
  assert.equal(policy.schema_version, 1);
  assert.deepEqual(policy.ruleset.bypass_actors, []);
  assert.deepEqual(policy.owner_pr_bypass, {
    repositories: ownerPrRepositories,
    actor: ownerPrActor,
  });
});

test("audit accepts current no-bypass rules and the exact optional owner PR shape in scope", () => {
  for (const repository of ownerPrRepositories) {
    for (const bypassActors of [[], [ownerPrActor]]) {
      const rule = {
        ...clone(policy.ruleset),
        source_type: "Repository",
        source: repository,
        bypass_actors: clone(bypassActors),
      };
      const before = clone(rule);
      assertIdentityRuleset(rule, policy.ruleset, {
        repository,
        ownerPrBypass: policy.owner_pr_bypass,
      });
      assert.deepEqual(rule, before, "Audit must not normalize or mutate the observed rule");
    }
  }
});

test("audit refuses owner bypass outside the named repository and exact repository source", () => {
  for (const repository of [
    "agent-teams-ai/engineering-research",
    "agent-teams-ai/example",
    "agent-teams-ai/agent-runtime-extra",
    "another-owner/agent-runtime",
    undefined,
  ]) {
    const rule = { ...clone(policy.ruleset), source_type: "Repository", source: repository };
    const scope = { repository, ownerPrBypass: policy.owner_pr_bypass };
    assertIdentityRuleset(rule, policy.ruleset, scope);
    rule.bypass_actors = [clone(ownerPrActor)];
    assert.throws(() => assertIdentityRuleset(rule, policy.ruleset, scope), /Identity rule/u);
  }
  const repository = "agent-teams-ai/agent-runtime";
  for (const metadata of [
    { source_type: "Organization", source: "agent-teams-ai" },
    { source_type: "Repository", source: "agent-teams-ai/engineering-foundation" },
    { source_type: "Repository" },
    { source: repository },
    {},
  ]) {
    const rule = { ...clone(policy.ruleset), ...metadata, bypass_actors: [clone(ownerPrActor)] };
    assert.throws(
      () =>
        assertIdentityRuleset(rule, policy.ruleset, {
          repository,
          ownerPrBypass: policy.owner_pr_bypass,
        }),
      /Identity rule/u,
    );
  }
});

test("audit refuses other actors, modes, cardinalities and undeclared compatibility", () => {
  const repository = "agent-teams-ai/agent-runtime";
  const scope = { repository, ownerPrBypass: policy.owner_pr_bypass };
  for (const bypassActors of [
    undefined,
    null,
    {},
    ownerPrActor,
    [{ ...ownerPrActor, actor_id: 1 }],
    [{ ...ownerPrActor, actor_id: "13103045" }],
    [{ ...ownerPrActor, actor_type: "Team" }],
    [{ ...ownerPrActor, actor_type: "Integration" }],
    [{ ...ownerPrActor, actor_type: "RepositoryRole" }],
    [{ ...ownerPrActor, bypass_mode: "always" }],
    [{ ...ownerPrActor, bypass_mode: "exempt" }],
    [{ actor_id: 13103045, actor_type: "User" }],
    [{ ...ownerPrActor, extra: true }],
    [ownerPrActor, ownerPrActor],
    [ownerPrActor, { ...ownerPrActor, actor_id: 1 }],
  ]) {
    const rule = {
      ...clone(policy.ruleset),
      source_type: "Repository",
      source: repository,
      bypass_actors: clone(bypassActors),
    };
    assert.throws(() => assertIdentityRuleset(rule, policy.ruleset, scope), /Identity rule/u);
  }
  const rule = {
    ...clone(policy.ruleset),
    source_type: "Repository",
    source: repository,
    bypass_actors: [clone(ownerPrActor)],
  };
  assert.throws(() => assertIdentityRuleset(rule, policy.ruleset), /Identity rule/u);
  assert.throws(
    () => assertIdentityRuleset(rule, policy.ruleset, { repository }),
    /Identity rule/u,
  );
  assert.throws(
    () => assertIdentityRuleset(rule, { ...policy.ruleset, bypass_actors: [ownerPrActor] }, scope),
    /no-bypass default/u,
  );
});

test("audit rejects identity rule drift with and without the scoped owner PR bypass", () => {
  const rule = {
    name: "Commit author identity",
    target: "branch",
    enforcement: "active",
    bypass_actors: [],
    conditions: { ref_name: { include: ["~DEFAULT_BRANCH"], exclude: [] } },
    rules: [
      {
        type: "required_status_checks",
        parameters: {
          strict_required_status_checks_policy: true,
          do_not_enforce_on_create: false,
          required_status_checks: [{ context: "commit-author-identity", integration_id: 15368 }],
        },
      },
    ],
  };
  assertIdentityRuleset(rule, policy.ruleset);
  const repository = "agent-teams-ai/agent-runtime";
  const scope = { repository, ownerPrBypass: policy.owner_pr_bypass };
  for (const mutate of [
    (f) => {
      f.name = "Protect main";
    },
    (f) => {
      f.target = "tag";
    },
    (f) => {
      f.enforcement = "disabled";
    },
    (f) => {
      f.bypass_actors = [{ actor_id: 1 }];
    },
    (f) => {
      f.conditions.ref_name.include = ["~ALL"];
    },
    (f) => {
      f.conditions.ref_name.exclude = ["refs/heads/main"];
    },
    (f) => {
      f.rules = [];
    },
    (f) => {
      f.rules.push({ type: "deletion" });
    },
    (f) => {
      f.rules[0].parameters.required_status_checks[0].context = "other";
    },
    (f) => {
      f.rules[0].parameters.required_status_checks[0].integration_id = null;
    },
    (f) => {
      f.rules[0].parameters.required_status_checks.push({ context: "other", integration_id: 1 });
    },
    (f) => {
      f.rules[0].parameters.strict_required_status_checks_policy = false;
    },
    (f) => {
      delete f.rules[0].parameters.do_not_enforce_on_create;
    },
    (f) => {
      f.rules[0].parameters.do_not_enforce_on_create = true;
    },
  ]) {
    for (const bypassActors of [[], [ownerPrActor]]) {
      const changed = {
        ...clone(rule),
        source_type: "Repository",
        source: repository,
        bypass_actors: clone(bypassActors),
      };
      mutate(changed);
      assert.throws(() => assertIdentityRuleset(changed, policy.ruleset, scope));
    }
  }
  assert.throws(() => assertIdentityRuleset(null, policy.ruleset));
});

test("rejects symlink/submodule callers and incomplete Git trees even if Contents resolves identical bytes", async () => {
  const regular = fixture();
  regular.gitMode = "100755";
  await run(regular);
  assert.deepEqual(regular.failures, []);
  for (const mode of ["120000", "160000", "040000"])
    await rejected((f) => {
      f.gitMode = mode;
    });
  await rejected((f) => {
    f.gitTruncated = true;
  });
  const entry = { path: "caller.yml", type: "blob", mode: "100644", sha: head };
  assertRegularGitFile({ truncated: false, tree: [entry] }, "caller.yml", { sha: head });
  for (const tree of [
    { truncated: true, tree: [entry] },
    { truncated: false, tree: [entry, entry] },
    { truncated: false, tree: [{ ...entry, mode: "120000" }] },
  ])
    assert.throws(() => assertRegularGitFile(tree, "caller.yml", { sha: head }));
  assert.throws(() =>
    assertRegularGitFile({ truncated: false, tree: [entry] }, "caller.yml", { sha: base }),
  );
});

test("canonical Actions permission and observed creation/approval must be explicitly false", () => {
  assert.equal(policy.actions_workflow_permissions.can_approve_pull_request_reviews, false);
  assertActionsWorkflowPermissions(
    { can_approve_pull_request_reviews: false },
    policy.actions_workflow_permissions,
  );
  for (const actual of [
    null,
    {},
    { can_approve_pull_request_reviews: true },
    { can_approve_pull_request_reviews: null },
    { can_approve_pull_request_reviews: "false" },
  ]) {
    assert.throws(
      () => assertActionsWorkflowPermissions(actual, policy.actions_workflow_permissions),
      /explicitly false/u,
    );
  }
  assert.throws(
    () =>
      assertActionsWorkflowPermissions(
        { can_approve_pull_request_reviews: false },
        { can_approve_pull_request_reviews: true },
      ),
    /Canonical/u,
  );
});

// Release and deploy MTV: `npm run release` (or `bun run release`). Add `--dry-run` to see what it would do.
//
// 1. Checks: clean working tree on main; typecheck, lint, format and tests pass.
// 2. Version: works out the next version from the Conventional Commits since the last release
//    (fix → patch, feat → minor, breaking change → major), updates package.json and CHANGELOG.md,
//    commits "chore(release): vX.Y.Z" and tags it. Skipped if HEAD is already a release.
// 3. Builds, so the app shows the new version and the release commit.
// 4. Deploys dist/ with rsync to DEPLOY_TARGET, set in .env.local (git-ignored), e.g.
//    DEPLOY_TARGET=host:/path/to/www/
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const dryRun = process.argv.includes("--dry-run");
// Use whichever package manager started us, so `bun run release` stays on Bun.
const pm = (process.env.npm_config_user_agent ?? "").startsWith("bun") ? "bun" : "npm";

/** @param {string} message @returns {never} */
const fail = (message) => {
  console.error(`\n✗ ${message}`);
  process.exit(1);
};

/** Run a command with its output shown, stopping the release if it fails. @param {string} cmd @param {string[]} args */
const run = (cmd, args) => {
  console.log(`\n$ ${[cmd, ...args].join(" ")}`);
  const result = spawnSync(cmd, args, { stdio: "inherit" });
  if (result.status !== 0) fail(`${cmd} ${args[0] ?? ""} failed`);
};

/** @param {string[]} args */
const git = (args) => execFileSync("git", args, { encoding: "utf8" }).trim();

const version = () => JSON.parse(readFileSync("package.json", "utf8")).version;

// ── 1. Checks ────────────────────────────────────────────────────────────

const target =
  process.env.DEPLOY_TARGET ||
  fail("DEPLOY_TARGET isn't set. Add it to .env.local, e.g. DEPLOY_TARGET=host:/path/to/www/");

if (git(["branch", "--show-current"]) !== "main") fail("Releases are made from main.");
if (git(["status", "--porcelain"]) !== "") fail("Commit or stash your changes first: the working tree isn't clean.");

for (const script of ["typecheck", "lint", "format:check", "test"]) run(pm, ["run", script]);

// ── 2. Version, CHANGELOG and tag ────────────────────────────────────────

const releaseTags = git(["tag", "--list", "v*"]).split("\n").filter(Boolean);
const headTags = git(["tag", "--points-at", "HEAD", "--list", "v*"]);

if (headTags) {
  console.log(`\nHEAD is already released as ${headTags}: deploying it again without a new version.`);
} else {
  // The first release starts at 1.0.0; after that the commits decide.
  const args = releaseTags.length === 0 ? ["--release-as", "1.0.0"] : [];
  run("node_modules/.bin/commit-and-tag-version", [...args, ...(dryRun ? ["--dry-run"] : [])]);
}

// ── 3. Build ─────────────────────────────────────────────────────────────

run(pm, ["run", "build"]);

// ── 4. Deploy ────────────────────────────────────────────────────────────

run("rsync", ["-az", "--delete", ...(dryRun ? ["--dry-run", "--itemize-changes"] : ["--stats"]), "dist/", target]);

console.log(
  dryRun
    ? "\n✓ Dry run finished: nothing was committed, tagged or deployed."
    : `\n✓ Released and deployed v${version()}. Push the release with: git push --follow-tags`,
);

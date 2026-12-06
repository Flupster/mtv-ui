/** The version from package.json, e.g. "1.2.0". Bumped by `npm run release`. */
export const VERSION = __APP_VERSION__;

/** The short git commit the build was made from, or "" when built outside a git checkout. */
export const COMMIT = __GIT_COMMIT__;

/** The build had uncommitted changes, so COMMIT alone doesn't describe it. */
export const DIRTY = __GIT_DIRTY__;

/**
 * How the version is shown to people:
 * - "v1.2.0 · d03e6f9" for a release build
 * - "v1.2.0-dev · d03e6f9*" from the dev server (* = uncommitted changes)
 */
export const formatVersion = ({
  version = VERSION,
  commit = COMMIT,
  dirty = DIRTY,
  dev = import.meta.env.DEV,
} = {}) => {
  const name = `v${version}${dev ? "-dev" : ""}`;
  return commit ? `${name} · ${commit}${dirty ? "*" : ""}` : name;
};

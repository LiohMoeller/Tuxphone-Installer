const fs = require("node:fs/promises");
const path = require("node:path");

// Budget for the compressed archive and extracted image coexisting.
const requiredBytes = 7_000_000_000;
async function createWorkspace(
  home,
  temp,
  io = fs,
  platform = process.platform,
  env = process.env,
) {
  const cache =
    platform === "linux"
      ? path.join(
          env.XDG_CACHE_HOME && path.isAbsolute(env.XDG_CACHE_HOME)
            ? env.XDG_CACHE_HOME
            : path.join(home, ".cache"),
          "tuxphone-installer",
        )
      : platform === "darwin"
        ? path.join(home, "Library", "Caches", "tuxphone-installer")
        : platform === "win32" && env.LOCALAPPDATA && path.isAbsolute(env.LOCALAPPDATA)
          ? path.join(env.LOCALAPPDATA, "tuxphone-installer", "Cache")
          : null;
  let failure;
  for (const root of new Set([cache, temp].filter(Boolean))) {
    try {
      if (root === cache)
        await io.mkdir(root, { recursive: true, mode: 0o700 });
      const { bavail, bsize } = await io.statfs(root);
      if (bavail * bsize < requiredBytes) {
        failure = Object.assign(new Error("noSpace"), { code: "ENOSPC" });
        continue;
      }
      return await io.mkdtemp(path.join(root, "tuxphone-"));
    } catch (error) {
      if (!failure || error.code === "ENOSPC") failure = error;
    }
  }
  throw failure || new Error("noSpace");
}
module.exports = { createWorkspace };

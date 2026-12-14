const fs = require("node:fs");
if (process.platform !== "win32")
  for (const p of Object.values(require("./tools").paths)) {
    if (!require("node:path").isAbsolute(p))
      throw Error("Expected bundled tools");
    fs.chmodSync(p, 0o755);
  }

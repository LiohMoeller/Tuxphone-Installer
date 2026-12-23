const { getAndroidToolPath } = require("android-tools-bin");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const paths = {
  adb: getAndroidToolPath("adb", false),
  fastboot: getAndroidToolPath("fastboot", false),
  zip: require("7zip-bin").path7za,
};
for (const k in paths)
  paths[k] = paths[k].replace(/app\.asar([\\/])/, "app.asar.unpacked$1");
async function run(tool, args, timeout = 15000, onLine) {
  const result = promisify(execFile)(paths[tool], args, {
    timeout,
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
  });
  if (onLine) {
    const { createInterface } = require("node:readline");
    for (const input of [result.child.stdout, result.child.stderr]) {
      if (input) createInterface({ input, crlfDelay: Infinity }).on("line", onLine);
    }
  }
  const listing = (tool === "adb" || tool === "fastboot") && args.length === 1 && args[0] === "devices";
  const permissionDenied = /no permissions|permission denied|insufficient permissions|access denied/i;
  const failure = tool === "fastboot" ? "reply" : "device";
  const { stdout, stderr } = await result.catch((error) => {
    if (listing && permissionDenied.test(String(error.stdout || "") + "\n" + String(error.stderr || "")))
      throw Error("usbPermission");
    throw Error(failure);
  });
  const out = (stdout + "\n" + stderr).trim();
  if (listing && permissionDenied.test(out)) throw Error("usbPermission");
  if (/FAILED|error:|unknown command|not found|no permissions/i.test(out))
    throw Error(failure);
  return out;
}
module.exports = { paths, run };

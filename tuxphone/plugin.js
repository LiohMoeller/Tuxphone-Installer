const Plugin = require("../src/core/plugins/plugin");
const device = require("./device.json");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function ensure(ok, key = "device") {
  if (!ok) throw Error(key);
}
function value(out, key, allowed) {
  const lines = out
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.startsWith(key + ":"));
  const result = lines[0]?.slice(key.length + 1).trim();
  ensure(
    !/FAILED|error:|unknown command/i.test(out) &&
      lines.length === 1 &&
      allowed.includes(result),
    "reply",
  );
  return result;
}
class TuxPhone extends Plugin {
  constructor(event, run = require("./tools").run, pause = sleep) {
    super(device, null, event);
    this.run = run;
    this.pause = pause;
  }
  async detect() {
    const a = (await this.run("adb", ["devices"]))
      .split(/\r?\n/)
      .filter(
        (l) =>
          l.trim() &&
          !l.startsWith("List of devices") &&
          !l.startsWith("* daemon"),
      );
    const f = (await this.run("fastboot", ["devices"]))
      .split(/\r?\n/)
      .filter((l) => l.trim());
    ensure(a.length + f.length === 1);
    const m = (a[0] || f[0])
      .trim()
      .match(/^([a-zA-Z0-9._-]+)\s+(device|fastboot)$/);
    ensure(m && m[2] === (a.length ? "device" : "fastboot"));
    const serial = m[1];
    if (a.length) {
      const props = await this.run("adb", ["-s", serial, "shell", "getprop"]);
      const info = ["device", "model"].map((k) =>
        props
          .split(/\r?\n/)
          .find((l) => l.startsWith("[ro.product." + k + "]: ["))
          ?.split("[")[2]
          ?.split("]")[0]
          .trim()
          .toLowerCase(),
      );
      ensure(
        info.every((v) => this.props.aliases.includes(v)),
        "model",
      );
      this.android = serial;
      return { serial, mode: "adb" };
    }
    if (this.android) ensure(this.android === serial, "changed");
    return { serial, mode: "fastboot", identified: !!this.android };
  }
  async same(serial, mode = "fastboot") {
    const current = await this.detect();
    ensure(current.serial === serial && current.mode === mode, "changed");
  }
  async reboot(serial) {
    await this.same(serial, "adb");
    await this.run("adb", ["-s", serial, "reboot", "bootloader"]);
  }
  async inspect(serial, boot) {
    await this.same(serial);
    const query = async (key, allowed) => {
      await this.pause(5000);
      return value(
        await this.run("fastboot", ["-s", serial, "getvar", key]),
        key,
        allowed,
      );
    };
    const unlocked = await query("unlocked", ["yes", "no"]);
    if (unlocked === "no") return { locked: true, serial };
    const slot = boot ? await query("current-slot", ["a", "b"]) : null;
    return { serial, slot, locked: false };
  }
  async unlock(serial) {
    const state = await this.inspect(serial, false);
    ensure(state.locked, "changed");
    await this.pause(5000);
    await this.same(serial);
    const out = await this.run(
      "fastboot",
      ["-s", serial, "oem", "unlock"],
      120000,
    );
    ensure(/\bOKAY\b/.test(out) && !/FAILED|error:/i.test(out), "reply");
  }
  async action__install(plan, images) {
    const { serial, slot } = plan;
    const now = await this.inspect(serial, !!slot);
    ensure(!now.locked && now.slot === slot, "changed");
    const write = async (step, percent, ...args) => {
      this.event.emit("step", step, percent);
      await this.pause(5000);
      await this.same(serial);
      const out = await this.run("fastboot", ["-s", serial, ...args], 0);
      ensure(!/FAILED|error:/i.test(out) && /\bOKAY\b/.test(out), "reply");
    };
    if (slot) await write("boot", 82, "flash", "boot_" + slot, images.loader);
    await write("erase", 86, "erase", "dtbo");
    await write("system", 90, "-S", "100M", "flash", "userdata", images.file);
    await write("restart", 98, "reboot");
  }
}
module.exports = { TuxPhone, value };

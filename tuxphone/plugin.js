const Plugin = require("../src/core/plugins/plugin");
const {
  matchProduct,
  identify,
  describe,
  requireInstaller,
} = require("./profiles");
const target = require("./targets");
const device = target("enchilada");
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
      result &&
      (!allowed || allowed.includes(result)),
    "reply",
  );
  return result;
}
class TuxPhone extends Plugin {
  constructor(event, run = require("./tools").run) {
    super(device, null, event);
    this.run = run;
    this.known = new Map();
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
    const rows = [...a, ...f];
    if (rows.some(row => /no permissions|permission denied|insufficient permissions|access denied/i.test(row)))
      throw Error("usbPermission");
    ensure(rows.length > 0, "noDevice");
    ensure(rows.length === 1, "multipleDevices");
    const m = rows[0].trim().match(/^([a-zA-Z0-9._-]+)\s+(device|fastboot|unauthorized|offline)$/);
    ensure(m);
    if (a.length && m[2] === "unauthorized") throw Error("adbUnauthorized");
    if (a.length && m[2] === "offline") throw Error("adbOffline");
    ensure(m[2] === (a.length ? "device" : "fastboot"));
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
      // A failed or conflicting ADB match must not turn into a manual fallback.
      const previous = this.known.get(serial);
      this.known.set(serial, null);
      const profile = describe(identify(...info));
      ensure(!previous || previous.codename === profile.codename, "changed");
      this.known.set(serial, profile);
      this.android = serial;
      return {
        serial,
        profile,
        mode: profile.available ? "adb" : "unavailable",
      };
    }
    if (this.android) ensure(this.android === serial, "changed");
    const profile = this.known.get(serial);
    ensure(profile !== null, "model");
    return {
      serial,
      profile,
      identified: !!profile,
      mode: profile && !profile.available ? "unavailable" : "fastboot",
    };
  }
  async same(serial, mode = "fastboot") {
    const current = await this.detect();
    if (current.profile) requireInstaller(current.profile);
    ensure(current.serial === serial && current.mode === mode, "changed");
  }
  async reboot(serial) {
    await this.same(serial, "adb");
    await this.run("adb", ["-s", serial, "reboot", "bootloader"]);
  }
  // After a deliberate ADB reboot, wait for the same phone to enumerate.
  // Only the read-only scan is retried; no unlock, flash or reboot is repeated.
  async waitForFastboot(serial, attempts = 12, pause = () =>
    require("node:timers/promises").setTimeout(1000)) {
    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        const current = await this.scan();
        ensure(current.serial === serial, "changed");
        if (current.mode === "fastboot") return current;
        ensure(current.mode === "adb", "changed");
      } catch (error) {
        if (!["noDevice", "adbOffline"].includes(error.message)) throw error;
      }
      if (attempt + 1 < attempts) await pause();
    }
    throw Error("waitingFastboot");
  }
  async product(serial) {
    const out = await this.run("fastboot", ["-s", serial, "getvar", "product"]);
    return value(out.toLowerCase(), "product");
  }
  async scan() {
    const current = await this.detect();
    if (current.mode !== "fastboot") return current;
    const product = await this.product(current.serial);
    const match = matchProduct(product);
    ensure(product !== "sdm670", "model");
    if (current.profile) {
      this.verify(current.profile.codename, product);
      return { ...current, source: "adb" };
    }
    if (!match.profile) return { ...current, ...match };
    return {
      ...current,
      ...match,
      identified: true,
      source: "fastboot",
      mode: match.profile.available ? "fastboot" : "unavailable",
    };
  }
  verify(code, product) {
    target(code);
    if (code === "sargo") ensure(product === "sargo", "model");
    else
      ensure(
        product === "sdm845" ||
          matchProduct(product).profile?.codename === code,
        "model",
      );
  }
  async checkProduct(serial, code) {
    const identified = this.known.get(serial);
    ensure(!identified || identified.codename === code, "changed");
    this.verify(code, await this.product(serial));
  }
  async inspect(serial, boot, code = "enchilada") {
    await this.same(serial);
    await this.checkProduct(serial, code);
    const query = async (key, allowed) => {
      return value(
        await this.run("fastboot", ["-s", serial, "getvar", key]),
        key,
        allowed,
      );
    };
    const unlocked = await query("unlocked", ["yes", "no"]);
    if (unlocked === "no") return { locked: true, serial, code };
    const slot = boot ? await query("current-slot", ["a", "b"]) : null;
    return { serial, slot, code, locked: false };
  }
  async unlock(serial, code = "enchilada") {
    const state = await this.inspect(serial, false, code);
    ensure(state.locked, "changed");
    await this.same(serial);
    const out = await this.run(
      "fastboot",
      ["-s", serial, target(code).unlock, "unlock"],
      120000,
    );
    ensure(/\bOKAY\b/.test(out) && !/FAILED|error:/i.test(out), "reply");
  }
  async action__install(plan, images) {
    const { serial, slot, code } = plan;
    const device = target(code);
    ensure(images.code === code, "changed");
    const path = require("node:path");
    ensure(
      path.basename(images.file) === device.image &&
        (!slot || path.basename(images.loader) === device.loader),
      "changed",
    );
    const now = await this.inspect(serial, !!slot, code);
    ensure(!now.locked && now.slot === slot, "changed");
    const write = async (step, percent, ...args) => {
      this.event.emit("step", step, percent);
      await this.same(serial);
      const report = step === "system" ? (line) => {
        const text = line.replaceAll(images.file, path.basename(images.file)).replaceAll(serial, "***");
        this.event.emit("output", text);
      } : undefined;
      const out = await this.run("fastboot", ["-s", serial, ...args], 0, report);
      ensure(!/FAILED|error:/i.test(out) && /\bOKAY\b/.test(out), "reply");
    };
    if (slot) await write("boot", 82, "flash", "boot_" + slot, images.loader);
    await write("erase", 86, "erase", "dtbo");
    await write("system", 90, "-S", "100M", "flash", "userdata", images.file);
    await write("restart", 98, "reboot");
  }
}
module.exports = { TuxPhone, value };

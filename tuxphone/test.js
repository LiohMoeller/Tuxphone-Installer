const test = require("node:test");
const assert = require("node:assert/strict");
const { TuxPhone, value } = require("./plugin");
const { parts, validate } = require("./image");
const fs = require("node:fs");
const { crc32 } = require("node:zlib");
const { EventEmitter } = require("node:events");
function fake({
  serial = "test",
  product = "sdm845",
  slot = "a",
  locked = false,
  fail = "",
  model = "",
  list,
} = {}) {
  const writes = [];
  const plugin = new TuxPhone(new EventEmitter(), async (tool, args) => {
    if (args[0] === "devices")
      return tool === "adb"
        ? model
          ? "test device"
          : ""
        : (list ?? (model ? "" : serial + " fastboot"));
    assert.deepEqual(args.slice(0, 2), ["-s", "test"]);
    if (tool === "adb")
      return (
        "[ro.product.device]: [" +
        model +
        "]\n[ro.product.model]: [ONEPLUS A6003]"
      );
    if (args[2] === "getvar") {
      if (args[3] === "product") return "product: " + product;
      assert.ok(["unlocked", "current-slot"].includes(args[3]));
      return (
        args[3] +
        ": " +
        (args[3] === "unlocked" ? (locked ? "no" : "yes") : slot)
      );
    }
    writes.push(args.slice(2).join(" "));
    return fail && writes.at(-1).includes(fail) ? "FAILED" : "OKAY";
  });
  return { plugin, writes };
}
const target = require("./targets");
const install = (p, slot = "a", code = "enchilada") =>
  p.action__install(
    { serial: "test", slot, code },
    { file: target(code).image, loader: target(code).loader, code },
  );
test("ADB recognizes enchilada and rejects fajita", async () => {
  assert.equal(
    (await fake({ model: "enchilada" }).plugin.detect()).mode,
    "adb",
  );
  await assert.rejects(fake({ model: "fajita" }).plugin.detect());
});
test("connection diagnostics distinguish no phone, unauthorized, offline, permissions and multiple devices", async () => {
  const cases = [
    ["List of devices attached", "", "noDevice"],
    ["List of devices attached\n* daemon started successfully\ntest unauthorized", "", "adbUnauthorized"],
    ["List of devices attached\ntest offline", "", "adbOffline"],
    ["", "???????? no permissions fastboot", "usbPermission"],
    ["test no permissions (user)", "other fastboot", "usbPermission"],
    ["test device", "other fastboot", "multipleDevices"],
    ["", "test fastboot\nother fastboot", "multipleDevices"],
  ];
  for (const [adb, fastboot, reason] of cases) {
    const calls = [];
    const plugin = new TuxPhone(new EventEmitter(), async (tool, args) => {
      calls.push([tool, ...args]);
      assert.deepEqual(args, ["devices"], "unrecognized transport must never be queried or written");
      return tool === "adb" ? adb : fastboot;
    });
    await assert.rejects(plugin.scan(), { message: reason });
    calls.length = 0;
    await assert.rejects(install(plugin), { message: reason });
    assert.deepEqual(calls, [["adb", "devices"], ["fastboot", "devices"]]);
  }
});
test("after one explicit ADB reboot, wait through USB re-enumeration for the same phone", async () => {
  const plugin = fake({ model: "enchilada" }).plugin;
  const adbRun = plugin.run;
  const fastbootRun = fake().plugin.run;
  let rebooted = false, polls = 0, rebootCount = 0, writes = 0;
  plugin.run = async (tool, args) => {
    if (args.includes("reboot")) {
      assert.equal(tool, "adb");
      assert.deepEqual(args, ["-s", "test", "reboot", "bootloader"]);
      rebooted = true;
      rebootCount++;
      return "";
    }
    if (!rebooted) return adbRun(tool, args);
    if (polls < 2) {
      assert.deepEqual(args, ["devices"]);
      if (tool === "adb" && polls === 1) return "test offline";
      return "";
    }
    if (args[0] !== "devices" && args[2] !== "getvar") writes++;
    return fastbootRun(tool, args);
  };
  assert.equal((await plugin.scan()).mode, "adb");
  await plugin.reboot("test");
  const result = await plugin.waitForFastboot("test", 4, async () => { polls++; });
  assert.equal(result.mode, "fastboot");
  assert.equal(result.source, "adb");
  assert.equal(result.profile.codename, "enchilada");
  assert.equal(rebootCount, 1);
  assert.equal(writes, 0);
});
test("Fastboot wait stops safely on timeout, unexpected devices or model conflicts", async () => {
  for (const [opts, reason, pauses] of [
    [{ list: "" }, "waitingFastboot", 2],
    [{ serial: "other" }, "changed", 0],
    [{ list: "test fastboot\nother fastboot" }, "multipleDevices", 0],
    [{ product: "sargo" }, "model", 0],
  ]) {
    const plugin = fake({ model: "enchilada" }).plugin;
    await plugin.scan();
    const { plugin: next, writes } = fake(opts);
    plugin.run = next.run;
    let count = 0;
    await assert.rejects(plugin.waitForFastboot("test", 3, async () => { count++; }), { message: reason });
    assert.equal(count, pauses);
    assert.deepEqual(writes, []);
  }
});
test("reject zero, multiple, switched or locked devices and slot changes", async () => {
  for (const opts of [
    { list: "" },
    { list: "test fastboot\nother fastboot" },
    { serial: "other" },
    { locked: true },
    { slot: "b" },
  ]) {
    const { plugin, writes } = fake(opts);
    await assert.rejects(install(plugin));
    assert.deepEqual(writes, []);
  }
});
test("reject ambiguous, invalid and failed replies even at exit zero", () => {
  for (const s of [
    "current-slot: a\nFAILED",
    "current-slot: a\ncurrent-slot: a",
    "current-slot: c",
    "",
  ])
    assert.throws(() => value(s, "current-slot", ["a", "b"]));
});
for (const slot of ["a", "b", null])
  test("install with slot " + slot, async () => {
    const { plugin, writes } = fake({ slot });
    await install(plugin, slot);
    assert.deepEqual(writes, [
      ...(slot ? ["flash boot_" + slot + " u-boot-oneplus-enchilada.img"] : []),
      "erase dtbo",
      "-S 100M flash userdata Tuxphone-OnePlus6.img",
      "reboot",
    ]);
  });
test("no next write or reboot on failure", async () => {
  for (const [i, fail] of ["boot_", "dtbo", "userdata"].entries()) {
    const { plugin, writes } = fake({ fail });
    await assert.rejects(install(plugin));
    assert.equal(writes.length, i + 1);
  }
});
test("reject wrong part order and paths", () => {
  const first = "Tuxphone-OnePlus6.img.xz.part-00";
  assert.deepEqual(parts(first + "\n"), [first]);
  for (const val of ["../" + first, first + "\n" + first, ""])
    assert.throws(() => parts(val));
});
for (const code of ["sargo", "enchilada"])
  test(code + " sparse GPT CRC and UTF-16 limit", async () => {
    const dir = fs.mkdtempSync(
      require("node:path").join(require("node:os").tmpdir(), "gpt-"),
    );
    try {
      const file = dir + "/" + target(code).image;
      const b = Buffer.alloc(40 + 3 * 4096);
      b.writeUInt32LE(0xed26ff3a);
      b.writeUInt16LE(1, 4);
      b.writeUInt16LE(28, 8);
      b.writeUInt16LE(12, 10);
      b.writeUInt32LE(4096, 12);
      b.writeUInt32LE(3, 16);
      b.writeUInt32LE(1, 20);
      b.writeUInt16LE(0xcac1, 28);
      b.writeUInt32LE(3, 32);
      b.writeUInt32LE(12 + 3 * 4096, 36);
      const sector = target(code).sector,
        g = b.subarray(40 + sector, 40 + sector + 92),
        table = b.subarray(40 + 2 * sector, 40 + 2 * sector + 128);
      g.write("EFI PART");
      g.writeUInt32LE(92, 12);
      g.writeBigUInt64LE(2n, 72);
      g.writeUInt32LE(1, 80);
      g.writeUInt32LE(128, 84);
      table[0] = 1;
      for (const n of [24, 25]) {
        table.write("X".repeat(n), 56, "utf16le");
        g.writeUInt32LE(crc32(table), 88);
        g.writeUInt32LE(0, 16);
        g.writeUInt32LE(crc32(g), 16);
        fs.writeFileSync(file, b);
        if (n === 24) {
          validate(file, code);
          const digest = require("node:crypto").createHash("sha256").update(b).digest("hex");
          const files = { file, code, digest };
          const { verifyPrepared } = require("./image");
          await verifyPrepared(files, code, false);
          fs.appendFileSync(file, "tampered");
          await assert.rejects(verifyPrepared(files, code, false), /SHA-256/);
        }
        else assert.throws(() => validate(file, code), /24/);
        table[1] ^= 1;
        fs.writeFileSync(file, b);
        assert.throws(() => validate(file, code), /GPT/);
      }
    } finally {
      fs.rmSync(dir, { recursive: true });
    }
  });
test("unlock only on a locked device with matching serial", async () => {
  const { plugin, writes } = fake({ locked: true });
  await plugin.unlock("test");
  assert.deepEqual(writes, ["oem unlock"]);
  await assert.rejects(fake().plugin.unlock("test"));
  await assert.rejects(plugin.unlock("other"));
});
test(
  "wait for each Fastboot reply without fixed delays",
  { timeout: 2000 },
  async () => {
    const { plugin, writes } = fake();
    const run = plugin.run;
    let pending = false;
    plugin.run = async (...args) => {
      assert.equal(pending, false, "overlapping commands");
      pending = true;
      await new Promise((resolve) => setImmediate(resolve));
      const out = await run(...args);
      pending = false;
      return out;
    };
    await install(plugin);
    assert.equal(pending, false);
    assert.equal(writes.at(-1), "reboot");
  },
);
const { releases, selectedTag } = require("./image");
function release(tag_name, day = 1) {
  return {
    tag_name,
    published_at: new Date(2026, 11, day).toISOString(),
    body: "Changes",
    assets: ["SHA256SUMS", "parts.txt", "Tuxphone-OnePlus6.img.xz.part-00"].map(
      (name) => ({ name, state: "uploaded", size: 1 }),
    ),
  };
}
function pages(...data) {
  return async (url) => {
    const i = Number(new URL(url).searchParams.get("page")) - 1;
    return {
      json: async () => data[i],
      headers: new Headers(
        i + 1 < data.length ? { link: '<next>; rel="next"' } : {},
      ),
    };
  };
}
test("newest publication first across pages; preserve explicit selection", async () => {
  const old = "oneplus6-preview-90-1",
    latest = "oneplus6-preview-85-2";
  const list = await releases(
    pages([release(old)], [release(latest, 3), release(old)]),
  );
  assert.deepEqual(
    list.map((r) => r.tag),
    [latest, old],
  );
  assert.equal(selectedTag(list, old), old);
  assert.throws(() => selectedTag(list, "oneplus6-preview-1-1"), /selection/);
  assert.throws(() => selectedTag(list, "../other"), /selection/);
});
test("exclude incomplete images, drafts, prereleases, other models and OTA", async () => {
  const r = release("oneplus6-preview-91-1");
  await assert.rejects(
    releases(
      pages([
        release("ota-plasma-sdm845"),
        release("oneplus6t-preview-91-1"),
        { ...r, draft: true },
        { ...r, prerelease: true },
        { ...r, assets: r.assets.slice(1) },
      ]),
    ),
    /empty/,
  );
});
const {
  profiles,
  identify,
  describe,
  requireInstaller,
} = require("./profiles");
test("SHIFTphone 8 is recognised defensively but omitted from public device lists", () => {
  const { publicProfiles, isListed } = require("./profiles");
  assert.deepEqual(publicProfiles().map(p => p.codename), ["enchilada","sargo","fp5"]);
  const shift = describe(identify("otter","otter"));
  assert.equal(isListed(shift), false);
  assert.equal(shift.available, false);
});
test("Fastboot entry hints are model-specific, including planned devices", () => {
  assert.deepEqual(profiles.map(p => [p.codename, describe(p).fastbootKey]), [
    ["enchilada", "up"], ["sargo", "down"], ["fp5", "down"], ["otter", "up"],
  ]);
  const {translate} = require("./i18n");
  for (const locale of ["de-DE","en-US","fr-FR","it-IT","es-ES","nl-NL","pt-BR","ja-JP"]) {
    assert.notEqual(translate(locale,"fastbootUp"),translate(locale,"fastbootDown"));
    assert.ok(translate(locale,"fastbootUp").includes("Fastboot"));
    assert.ok(translate(locale,"fastbootDown").includes("Fastboot"));
    assert.ok(translate(locale,"check").includes(translate(locale,"models")));
  }
});
test("only enchilada and sargo can install", () => {
  assert.equal(profiles.length, 4);
  for (const p of profiles) {
    const profile = describe(identify(p.codename, p.models[0]));
    if (["sargo", "enchilada"].includes(p.codename)) requireInstaller(profile);
    else
      assert.throws(
        () => requireInstaller({ ...profile, available: true }),
        /unavailable/,
      );
  }
  assert.throws(() => identify("sargo", "pixel 3"), /model/);
  assert.throws(() => identify("fajita", "oneplus 6t"), /model/);
});
for (const [codename, model] of [
  ["FP5", "FP5"],
  ["otter", "SHIFTphone 8"],
]) {
  test(model + " stays read-only across ADB and Fastboot", async () => {
    let adb = true;
    const calls = [];
    const p = new TuxPhone(new EventEmitter(), async (tool, args) => {
      if (args[0] === "devices")
        return (tool === "adb") === adb
          ? "test " + (adb ? "device" : "fastboot")
          : "";
      if (tool === "adb" && args.at(-1) === "getprop")
        return (
          "[ro.product.device]: [" +
          codename +
          "]\n[ro.product.model]: [" +
          model +
          "]"
        );
      calls.push(args);
      throw Error("unexpected action");
    });
    const info = await p.detect();
    assert.equal(info.profile.codename, codename.toLowerCase());
    assert.equal(info.mode, "unavailable");
    await assert.rejects(p.reboot("test"), /unavailable/);
    adb = false;
    assert.equal((await p.detect()).mode, "unavailable");
    await assert.rejects(p.unlock("test"), /unavailable/);
    await assert.rejects(install(p), /unavailable/);
    assert.deepEqual(calls, []);
  });
}
test("Fastboot identifies all four profiles and rejects unsupported devices", async () => {
  for (const p of profiles) {
    const r = await fake({ product: p.codename.toUpperCase() }).plugin.scan();
    assert.deepEqual(r.profile, describe(p));
    assert.equal(r.mode, p.installer ? "fastboot" : "unavailable");
  }
  for (const product of [
    "blueline",
    "axolotl",
    "bonito",
    "sdm670",
    "fajita",
    "OnePlus6T",
    "sargo\nproduct: sargo",
    "",
  ]) {
    const { plugin, writes } = fake({ product });
    await assert.rejects(plugin.scan());
    await assert.rejects(install(plugin));
    await assert.rejects(install(plugin, "a", "sargo"));
    assert.deepEqual(writes, []);
  }
});
test("chip names alone never identify a phone", async () => {
  for (const product of ["sdm845", "sc7280"]) {
    const { plugin } = fake({ product });
    const r = await plugin.scan();
    assert.ok(!r.identified && !r.profile);
    assert.deepEqual(
      r.candidates,
      profiles.filter((p) => p.platform === product).map(describe),
    );
    await assert.rejects(install(plugin, "a", "sargo"));
  }
});
test("Pixel requires its own U-Boot and image and uses flashing unlock", async () => {
  const locked = fake({ locked: true, product: "sargo" });
  await locked.plugin.unlock("test", "sargo");
  assert.deepEqual(locked.writes, ["flashing unlock"]);
  const { plugin, writes } = fake({ product: "sargo" });
  await assert.rejects(install(plugin));
  await assert.rejects(
    plugin.action__install(
      { serial: "test", slot: "a", code: "sargo" },
      {
        code: "sargo",
        file: target("sargo").image,
        loader: target("enchilada").loader,
      },
    ),
  );
  assert.deepEqual(writes, []);
  await install(plugin, "a", "sargo");
  assert.deepEqual(writes, [
    "flash boot_a u-boot-google-sargo.img",
    "erase dtbo",
    "-S 100M flash userdata Tuxphone-Pixel3a.img",
    "reboot",
  ]);
});
test("Pixel sees only matching release files", async () => {
  const old = release("oneplus6-preview-88-1"),
    r = release("oneplus6-preview-89-1");
  const part = "Tuxphone-Pixel3a.img.xz.part-00";
  r.assets.push(
    ...[part, "Pixel3a-parts.txt", "Pixel3a-SHA256SUMS"].map((name) => ({
      name,
      state: "uploaded",
      size: 1,
    })),
  );
  const list = await releases(pages([old, r]), "sargo");
  assert.equal(list.length, 1);
  assert.equal(selectedTag(list, r.tag_name, "sargo"), r.tag_name);
  assert.throws(() => selectedTag(list, r.tag_name, "enchilada"));
  assert.deepEqual(parts(part, "sargo"), [part]);
  assert.throws(() => parts(part));
  assert.throws(() => parts("Tuxphone-OnePlus6.img.xz.part-00", "sargo"));
});
test("ADB model persists across Fastboot and conflicting products stop the scan", async () => {
  const { plugin } = fake({ model: "OnePlus6" });
  assert.equal((await plugin.scan()).profile.codename, "enchilada");
  plugin.run = fake().plugin.run;
  assert.equal((await plugin.scan()).source, "adb");
  plugin.run = fake({ product: "sargo" }).plugin.run;
  await assert.rejects(plugin.scan(), /model/);
});
const { createWorkspace } = require("./storage");
test("select a writable workspace with enough user-available space before downloading", async () => {
  const path = require("node:path");
  const cache = path.join("home", ".cache", "tuxphone-installer");
  const tmp = "temp";
  const spaces = new Map([
    [cache, 23_000_000_000],
    [tmp, 1_900_000_000],
  ]);
  const io = {
    mkdir: async (root, opts) => assert.equal(opts.mode, 0o700),
    statfs: async (root) => ({
      bsize: 4096,
      bavail: Math.floor(spaces.get(root) / 4096),
      bfree: 99999999,
    }),
    mkdtemp: async (prefix) => path.dirname(prefix),
  };
  const create = () => createWorkspace("home", tmp, io, "linux", {});
  assert.equal(await create(), cache);
  spaces.set(cache, 0);
  await assert.rejects(create(), { code: "ENOSPC" });
  spaces.set(tmp, 8_000_000_000);
  assert.equal(await create(), tmp);
  io.mkdir = async () => {
    throw Error("read-only");
  };
  assert.equal(await create(), tmp);
  assert.equal(await createWorkspace("home", tmp, io, "win32", {}), tmp);
});
test("close during prepare can continue or abort; flashing stays protected", async (t) => {
  const path = require("node:path"),
    fsp = fs.promises;
  const root = fs.mkdtempSync(
    path.join(require("node:os").tmpdir(), "installer-close-"),
  );
  const electron = require.resolve("electron"),
    old = require.cache[electron];
  const frame = {},
    dialogs = [],
    ready = Promise.withResolvers();
  let window,
    closed = false;
  class Window extends EventEmitter {
    webContents = {
      mainFrame: frame,
      setWindowOpenHandler() {},
      on() {},
      send() {},
    };
    constructor() {
      super();
      window = this;
    }
    loadFile() {}
    isDestroyed() { return closed; }
    close() {
      let blocked = false;
      this.emit("close", {
        preventDefault() {
          blocked = true;
        },
      });
      if (!blocked) {
        closed = true;
        this.emit("closed");
      }
    }
  }
  require.cache[electron] = {
    loaded: true,
    exports: {
      BrowserWindow: Window,
      app: {
        requestSingleInstanceLock: () => true,
        whenReady: () => Promise.resolve(),
        getPath: () => root,
        getPreferredSystemLanguages: () => ["de"],
        getSystemLocale: () => "de-CH",
        on() {},
        quit() {},
      },
      dialog: {
        showMessageBox: async (_, options) => {
          dialogs.push(options);
          return { response: dialogs.length === 1 ? 0 : 1 };
        },
      },
      ipcMain: { handle: (_, fn) => ready.resolve(fn) },
      powerSaveBlocker: { start() {}, stop() {} },
    },
  };
  t.after(() => {
    delete require.cache[require.resolve("./main")];
    if (old) require.cache[electron] = old;
    else delete require.cache[electron];
    fs.rmSync(root, { recursive: true, force: true });
  });
  const mock = (obj, key, fn) => t.mock.method(obj, key, fn);
  mock(require("./storage"), "createWorkspace", () =>
    fsp.mkdtemp(path.join(root, "run-")),
  );
  const tag = "oneplus6-preview-78-1",
    code = "enchilada",
    profile = describe(profiles[0]);
  const images = require("./image");
  mock(images, "releases", async () => [{ tag, code }]);
  const proto = TuxPhone.prototype;
  let scanIssue = "noDevice";
  mock(proto, "scan", async () => {
    if (scanIssue) throw Error(scanIssue);
    return { mode: "fastboot", serial: "test", identified: true, profile };
  });
  mock(proto, "same", async () => {});
  mock(proto, "checkProduct", async () => {});
  mock(proto, "inspect", async () => ({ serial: "test", code, slot: "a" }));
  let flashAttempts = 0;
  mock(proto, "action__install", async () => {
    window.close();
    assert.equal(closed, false);
    if (++flashAttempts <= 2) throw Error("device");
  });
  let invalidCache = false;
  const verify = mock(images, "verifyPrepared", async () => {
    if (invalidCache) throw Error("SHA-256 mismatch");
  });

  let networkFail = true;
  const prep = mock(
    images,
    "prepare",
    async (dir, tag, boot, progress, code, signal) => {
      if (networkFail) {
        networkFail = false;
        throw Error("networkUnavailable");
      }
      if (!dialogs.length) {
        window.close();
        window.close();
      }
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(signal.aborted, false);
      return {};
    },
  );
  require("./main");
  const handler = await ready.promise;
  const call = (op, options) => handler({ senderFrame: frame }, op, options);
  const opts = { model: profile.name, boot: true, tag, locale: "de-CH" };
  for (const issue of ["noDevice", "multipleDevices", "adbUnauthorized", "adbOffline", "usbPermission"]) {
    scanIssue = issue;
    assert.deepEqual(await call("scan"), { mode: "connect", issue });
    assert.equal((await call("releases", opts)).mode, "error");
    assert.equal((await call("install", { confirm: "FLASH", backup: true })).mode, "error");
  }
  scanIssue = "";
  await call("scan");
  await call("releases", opts);
  const failed = await call("prepare", opts);
  assert.equal(failed.reason, "networkUnavailable");
  assert.deepEqual(failed.retryPrepare, { model: opts.model, boot: opts.boot, tag: opts.tag });
  assert.equal((await call("prepare", { ...failed.retryPrepare, locale: opts.locale })).mode, "ready");
  assert.deepEqual(dialogs[0].buttons, [
    "Weiter herunterladen",
    "Abbrechen und beenden",
  ]);
  assert.equal(dialogs[0].cancelId, 0);
  const confirm = { confirm: "FLASH", backup: true, locale: "fr-CH" };
  assert.equal((await call("install", confirm)).mode, "error");
  assert.equal(fs.readdirSync(root).length, 1);
  await call("scan");
  await call("releases", opts);
  assert.equal((await call("prepare", opts)).mode, "ready");
  assert.equal(prep.mock.callCount(), 2);
  assert.equal(verify.mock.callCount(), 1);
  assert.equal((await call("install", confirm)).mode, "error");
  invalidCache = true;
  await call("scan");
  await call("releases", opts);
  assert.equal((await call("prepare", opts)).mode, "ready");
  assert.equal(prep.mock.callCount(), 3);
  assert.equal((await call("install", confirm)).mode, "done");
  assert.deepEqual(fs.readdirSync(root), []);

  assert.deepEqual(dialogs[1].buttons, ["Annuler", "Tout effacer et installer"]);
  assert.equal(dialogs[1].defaultId, 0);
  assert.equal(dialogs[1].cancelId, 0);
  prep.mock.restore();
  verify.mock.restore();
  // Hold the image response open after the first bytes reach disk.
  const part = target(code).image + ".xz.part-00";
  const started = Promise.withResolvers();
  mock(globalThis, "fetch", async (url, { signal }) => {
    if (url.endsWith("part-00")) {
      const body = new ReadableStream({
        start(c) {
          c.enqueue(new Uint8Array(8192));
          signal.addEventListener("abort", () => c.error(signal.reason), {
            once: true,
          });
          started.resolve(signal);
        },
      });
      return { ok: true, url, body, headers: new Headers() };
    }
    return {
      ok: true,
      url,
      text: async () =>
        url.endsWith("parts.txt")
          ? part
          : "0".repeat(64) + "  " + target(code).image + ".xz",
    };
  });
  const running = call("prepare", { ...opts, locale: "en-US" });
  const signal = await started.promise;
  const partial = path.join(
    root,
    fs.readdirSync(root)[0],
    part + ".partial",
  );
  for (
    let attempt = 0;
    attempt < 200 && !fs.statSync(partial, { throwIfNoEntry: false })?.size;
    attempt++
  )
    await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(fs.statSync(partial).size, 8192);
  window.close();
  await running;
  assert.equal(dialogs.at(-1).message, "Cancel download?");
  assert.equal(signal.aborted, true);
  assert.equal(closed, true);
  assert.deepEqual(fs.readdirSync(root), []);
});
test("stream both output channels and preserve the command result", async (t) => {
  const { paths, run } = require("./tools");
  const previous = paths.fastboot;
  t.after(() => { paths.fastboot = previous });
  paths.fastboot = process.execPath;
  const lines = [];
  const out = await run("fastboot", ["-e", "console.log('sending'); console.error('OKAY')"], 10000, line => lines.push(line));
  assert.deepEqual(lines.sort(), ["OKAY", "sending"]);
  assert.match(out,/OKAY/);
  await assert.rejects(run("fastboot",["-e","console.error('FAILED')"],10000,line=>lines.push(line)),/reply/);
  assert.equal(lines.at(-1),"FAILED");
});

const { languages, locales, resolveLocale, catalogs, translate, dialogText, errorText } = require("./i18n");
test("system locale, POSIX names, regional and unsupported fallbacks", () => {
  for (const id of locales) {
    assert.equal(resolveLocale(id), id);
    assert.equal(resolveLocale(id.toLowerCase().replace("-", "_") + ".UTF-8"), id);
  }
  assert.equal(resolveLocale("it", "de-CH"), "it-CH");
  assert.equal(resolveLocale("de-AT", "de-CH"), "de-AT");
  for (const [input, expected] of [
    ["fr-CA","fr-FR"], ["de-LI","de-DE"], ["pt-PT","pt-BR"], ["es-MX","es-ES"],
    ["nl-BE","nl-NL"], ["ja","ja-JP"], ["en-AU","en-US"], ["ru-RU","en-US"],
    ["C","en-US"], [null,"en-US"], ["en-UK","en-GB"],
  ]) assert.equal(resolveLocale(input), expected);
  assert.match(translate("de-CH","usb"), /Schliesse/);
  assert.match(translate("de-AT","usb"), /Schließe/);
  assert.match(translate("en-GB","device"), /authorisation/);
});
for (const id of locales) {
  test(id + " complete translations, placeholders and native warnings", () => {
    const strings = catalogs[id.split("-")[0]];
    assert.deepEqual(Object.keys(strings).sort(), Object.keys(catalogs.en).sort());
    const tokens = text => (text.match(/\{\w+\}|FLASH|UNLOCK/g) || []).sort();
    for (const [key, value] of Object.entries(strings)) {
      assert.ok(value.trim(), key);
      assert.deepEqual(tokens(value), tokens(catalogs.en[key]), key);
    }
    for (const action of ["install","unlock","abort"]) {
      const { buttons, detail } = dialogText(id, action);
      assert.equal(buttons[0], strings[action === "abort" ? "resume" : "cancel"]);
      assert.equal(buttons[1], strings[action === "abort" ? "stop" : action + "Action"]);
      assert.equal(detail, translate(id, action + "Detail"));
      if (!id.startsWith("en")) assert.notEqual(detail, dialogText("en-US", action).detail);
    }
    assert.match(errorText(id,"Download HTTP 404"), /404/);
    assert.equal(errorText(id,"SHA-256 mismatch"), strings.hash);
  });
}

test("eight picker entries preserve all supported system regions", () => {
  assert.deepEqual(languages.map(l => l.id), ["de","en","fr","it","es","nl","pt","ja"]);
  assert.equal(locales.length, 13);
  for (const locale of locales) {
    const language = locale.split("-")[0];
    assert.equal(resolveLocale(language, locale), locale);
  }
  assert.equal(resolveLocale("de", "fr-CH"), "de-CH");
  assert.equal(resolveLocale("fr", "de-CH"), "fr-CH");
  assert.equal(resolveLocale("en", "de-CH"), "en-US");
  assert.equal(resolveLocale("pt", "en-GB"), "pt-BR");
});

test("resume partial downloads and never append an ignored range response", async () => {
  const { downloadPart } = require("./image");
  const root = fs.mkdtempSync(require("node:path").join(require("node:os").tmpdir(), "resume-"));
  const file = root + "/part";
  const url = "https://example.test/part";
  const request = (status, body, headers, expected) => async (u, actual) => {
    assert.equal(u, url);
    assert.deepEqual(actual, expected);
    return new Response(body, { status, headers });
  };
  try {
    fs.writeFileSync(file + ".partial", "abc");
    await downloadPart(url, file, request(206, "def", {
      "content-range": "bytes 3-5/6", "content-length": "3",
    }, { Range: "bytes=3-" }), () => {});
    assert.equal(fs.readFileSync(file, "utf8"), "abcdef");
    await downloadPart(url, file, () => assert.fail("completed part downloaded again"), () => {});
    fs.unlinkSync(file);
    fs.writeFileSync(file + ".partial", "bad");
    await downloadPart(url, file, request(200, "abcdef", {
      "content-length": "6",
    }, { Range: "bytes=3-" }), () => {});
    assert.equal(fs.readFileSync(file, "utf8"), "abcdef");
    fs.unlinkSync(file);
    fs.writeFileSync(file + ".partial", "abc");
    await assert.rejects(downloadPart(url, file, request(206, "def", {
      "content-range": "bytes 2-4/5", "content-length": "3",
    }, { Range: "bytes=3-" }), () => {}), /range/);
    assert.equal(fs.existsSync(file), false);
    assert.equal(fs.existsSync(file + ".partial"), false);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
test("aggregate SHA-256 is checked even when all parts were cached", async () => {
  const { verifiedArchive } = require("./image");
  const root = fs.mkdtempSync(require("node:path").join(require("node:os").tmpdir(), "verify-"));
  const p = require("node:path");
  const list = ["part-00", "part-01"];
  const archive = p.join(root, "image.xz");
  const expected = require("node:crypto").createHash("sha256").update("abcdef").digest("hex");
  const noFetch = () => assert.fail("cached parts downloaded again");
  try {
    for (const [i, part] of list.entries()) fs.writeFileSync(p.join(root, part), i ? "def" : "abc");
    await verifiedArchive(root, "https://example.test/", list, archive, expected, noFetch, () => {});
    assert.equal(fs.readFileSync(archive, "utf8"), "abcdef");
    assert.equal(fs.existsSync(p.join(root, list[0])), false);
    await verifiedArchive(root, "https://example.test/", list, archive, expected, noFetch, () => {});
    fs.unlinkSync(archive);
    for (const part of list) fs.writeFileSync(p.join(root, part), "bad");
    await assert.rejects(verifiedArchive(root, "https://example.test/", list, archive, expected, noFetch, () => {}), /SHA-256/);
    assert.equal(fs.existsSync(archive), false);
    assert.equal(fs.existsSync(p.join(root, list[0])), false);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("an interrupted stream leaves only resumable partial data", async () => {
  const { downloadPart } = require("./image");
  const root = fs.mkdtempSync(require("node:path").join(require("node:os").tmpdir(), "interrupt-"));
  const file = root + "/part";
  const url = "https://example.test/part";
  const request = async () => new Response(new ReadableStream({
    start(controller) {
      controller.enqueue(Buffer.from("abc"));
      setTimeout(() => controller.error(new Error("connection interrupted")), 30);
    },
  }), { headers: { "content-length": "6" } });
  try {
    await assert.rejects(downloadPart(url, file, request, () => {}), /connection interrupted/);
    assert.equal(fs.existsSync(file), false);
    assert.equal(fs.readFileSync(file + ".partial", "utf8"), "abc");
    await downloadPart(url, file, async (u, headers) => {
      assert.deepEqual(headers, { Range: "bytes=3-" });
      return new Response("def", { status: 206, headers: { "content-range": "bytes 3-5/6", "content-length": "3" } });
    }, () => {});
    assert.equal(fs.readFileSync(file, "utf8"), "abcdef");
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("network retry resumes interrupted part and stops after five retries", async () => {
  const { downloadPart, retryNetwork } = require("./image");
  const root = fs.mkdtempSync(require("node:path").join(require("node:os").tmpdir(), "retry-"));
  const file = root + "/part";
  const url = "https://example.test/part";
  const failure = () => Object.assign(new Error("connection reset"), { code: "ECONNRESET" });
  let requests = 0;
  const notifications = [], sleeps = [];
  try {
    await retryNetwork(() => downloadPart(url, file, async (u, headers) => {
      requests++;
      if (requests === 1) {
        assert.deepEqual(headers, {});
        return new Response(new ReadableStream({
          start(controller) {
            controller.enqueue(Buffer.from("abc"));
            setTimeout(() => controller.error(failure()), 30);
          },
        }), { headers: { "content-length": "6" } });
      }
      assert.deepEqual(headers, { Range: "bytes=3-" });
      return new Response("def", { status: 206, headers: {
        "content-range": "bytes 3-5/6", "content-length": "3",
      } });
    }, () => {}), (attempt, seconds) => notifications.push([attempt, seconds]),
    undefined, async seconds => sleeps.push(seconds));
    assert.equal(fs.readFileSync(file, "utf8"), "abcdef");
    assert.equal(requests, 2);
    assert.deepEqual(notifications, [[1, 5]]);
    assert.deepEqual(sleeps, [5]);

    requests = 0;
    sleeps.length = 0;
    await assert.rejects(retryNetwork(async () => {
      requests++;
      throw failure();
    }, () => {}, undefined, async seconds => sleeps.push(seconds)), /networkUnavailable/);
    assert.equal(requests, 6);
    assert.deepEqual(sleeps, [5, 10, 20, 40, 60]);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("retry skips permanent HTTP, integrity and disk failures and honours cancellation", async () => {
  const { retryNetwork, isTransient } = require("./image");
  const permanent = [
    Object.assign(Error("Download HTTP 404"), { status: 404 }),
    Object.assign(Error("No space"), { code: "ENOSPC" }),
    Error("SHA-256 mismatch"),
    Error("Invalid download range"),
  ];
  for (const error of permanent) {
    await assert.rejects(retryNetwork(async () => { throw error; },
      () => assert.fail("permanent error retried")), e => e === error);
  }
  assert.equal(isTransient(new TypeError("fetch failed", {
    cause: Object.assign(Error("DNS unavailable"), { code: "EAI_AGAIN" }),
  })), true);
  assert.equal(isTransient(Object.assign(Error("503"), { status: 503 })), true);
  assert.equal(isTransient(new DOMException("timeout", "TimeoutError")), true);
  const controller = new AbortController();
  let calls = 0;
  await assert.rejects(retryNetwork(async () => {
    calls++;
    throw Object.assign(Error("offline"), { code: "ENETUNREACH" });
  }, () => controller.abort(), controller.signal), { name: "AbortError" });
  assert.equal(calls, 1);
});

test("progress hints follow the current phase for every locale", () => {
  const { progressHint } = require("./i18n");
  for (const locale of locales) {
    const cable = translate(locale, "cable");
    assert.equal(progressHint(locale, "download"), translate(locale, "wait"));
    for (const [key, hint] of [["verifyImage", "waitVerify"], ["extract", "waitExtract"], ["loader", "waitLoader"]]) {
      assert.equal(progressHint(locale, key), cable + " " + translate(locale, hint));
      assert.notEqual(progressHint(locale, key), progressHint(locale, "download"));
    }
    assert.equal(progressHint(locale, "networkRetry", { attempt: 2, seconds: 10 }),
      cable + " " + translate(locale, "waitRetry", { attempt: 2, seconds: 10 }));
    assert.equal(progressHint(locale, "system"), cable);
    assert.equal(errorText(locale, "networkUnavailable"), translate(locale, "networkUnavailable"));
  }
});

// Exact corrected public Preview 334 notes exercise the parser used by the
// real version-selection screen, with the API's CRLF and LF line endings.
test("Preview 334 release notes display all eight actual languages", () => {
  const { releaseNotes } = require("./i18n");
  const body = "**Sid migration test only.** Hardware and upgrades from earlier images are unverified. Flashing can erase user data. Do not use as an OTA.\n\n[Français](#français) · [Italiano](#italiano) · [Español](#español) · [Nederlands](#nederlands) · [Português (Brasil)](#português-brasil) · [日本語](#日本語) · [Deutsch](#deutsch) · [English](#english)\n\n[GitHub · oneplus6-preview-329-1 → oneplus6-preview-334-1](https://github.com/LiohMoeller/Tuxphone/compare/oneplus6-preview-329-1...oneplus6-preview-334-1)\n\n<details>\n<summary>Technical changes · Git history</summary>\n\n- Keep native keyboard QA awake and verify donation completion (96fb287)\n- Use adaptive encrypted Btrfs for new homes and the compact stable phone avatar (40bed30)\n- Show KDE Connect on the Tuxphone website (24e91e5)\n- Sync localized installer screenshots (fbb3709)\n\n</details>\n\n## Français\n\n### Nouveautés\n\n- Sur une nouvelle installation, ton espace personnel chiffré utilise Btrfs et adapte sa taille à tes besoins. Une mise à jour conserve ton espace personnel ext4 existant, sans conversion ni suppression de tes fichiers.\n- Le portrait rond et compact reste de la même taille pendant la première configuration et sur l’écran de connexion, même lorsque le clavier apparaît.\n\n### Mettre à jour ou installer ?\n\nTu utilises déjà Tuxphone ? Ouvre Tuxupdate et vérifie si une mise à jour est disponible pour ton appareil. Lorsqu'elle est proposée, tu peux l'installer sans effacer tes fichiers.\n\nPour une première installation, utilise Tuxphone Installer. Le flash efface toutes les données du téléphone : fais d'abord une sauvegarde sur un autre appareil.\n\nTuxphone est encore en phase de préversion. Merci de le découvrir et de nous aider à l'améliorer !\n\n## Italiano\n\n### Novità\n\n- Con una nuova installazione, il tuo spazio personale cifrato usa Btrfs e adatta le sue dimensioni alle tue esigenze. Un aggiornamento mantiene il tuo spazio personale ext4 esistente, senza convertirlo né cancellare i tuoi file.\n- Il ritratto rotondo e compatto mantiene le stesse dimensioni durante la prima configurazione e nella schermata di accesso, anche quando compare la tastiera.\n\n### Aggiornare o installare?\n\nUsi già Tuxphone? Apri Tuxupdate e verifica la disponibilità di aggiornamenti per il tuo dispositivo. Quando viene proposto, puoi installare l'aggiornamento senza cancellare i file personali.\n\nPer la prima installazione usa Tuxphone Installer. Il flash cancella tutti i dati del telefono: esegui prima un backup su un altro dispositivo.\n\nTuxphone è ancora una versione di anteprima. Grazie per provarlo e aiutarci a migliorarlo!\n\n## Español\n\n### Novedades\n\n- En una instalación nueva, tu espacio personal cifrado utiliza Btrfs y adapta su tamaño a tus necesidades. Una actualización conserva tu espacio personal ext4 existente, sin convertirlo ni borrar tus archivos.\n- El retrato circular y compacto mantiene el mismo tamaño durante la configuración inicial y en la pantalla de inicio de sesión, incluso cuando aparece el teclado.\n\n### ¿Actualizar o instalar?\n\n¿Ya usas Tuxphone? Abre Tuxupdate y busca actualizaciones para tu dispositivo. Cuando se ofrezca una actualización, puedes instalarla sin borrar tus archivos.\n\nPara instalarlo por primera vez, usa Tuxphone Installer. El flasheo borra todos los datos del teléfono: haz antes una copia en otro dispositivo.\n\nTuxphone sigue en fase de pruebas. ¡Gracias por probarlo y ayudarnos a mejorarlo!\n\n## Nederlands\n\n### Nieuw in deze versie\n\n- Bij een nieuwe installatie gebruikt je versleutelde persoonlijke opslag Btrfs en past de omvang zich aan je behoeften aan. Een update behoudt je bestaande ext4-thuismap, zonder conversie of verlies van bestanden.\n- De compacte ronde profielfoto blijft even groot tijdens de eerste installatie en op het aanmeldscherm, ook wanneer het toetsenbord verschijnt.\n\n### Bijwerken of installeren?\n\nGebruik je Tuxphone al? Open Tuxupdate en controleer of er een update voor je toestel beschikbaar is. Zodra deze wordt aangeboden, kun je hem installeren zonder je bestanden te wissen.\n\nGebruik Tuxphone Installer voor de eerste installatie. Flashen wist alle gegevens op je telefoon: maak eerst een back-up op een ander apparaat.\n\nTuxphone is nog een preview. Bedankt dat je het probeert en ons helpt het te verbeteren!\n\n## Português (Brasil)\n\n### Novidades\n\n- Em uma nova instalação, seu espaço pessoal criptografado usa Btrfs e ajusta seu tamanho às suas necessidades. Uma atualização mantém seu espaço pessoal ext4 existente, sem convertê-lo nem apagar seus arquivos.\n- O retrato circular e compacto mantém o mesmo tamanho durante a configuração inicial e na tela de login, mesmo quando o teclado aparece.\n\n### Atualizar ou instalar?\n\nJá usa o Tuxphone? Abra o Tuxupdate e confira se há uma atualização para o seu aparelho. Quando ela estiver disponível, você poderá instalá-la sem apagar seus arquivos.\n\nPara a primeira instalação, use o Tuxphone Installer. A gravação da imagem apaga todos os dados do celular: faça antes um backup em outro dispositivo.\n\nO Tuxphone ainda está em fase de testes. Obrigado por experimentar e nos ajudar a melhorar!\n\n## 日本語\n\n### 新機能と改善点\n\n- 新規インストールでは、暗号化された個人領域に Btrfs を採用し、必要に応じて容量を調整します。アップデートの場合は既存の ext4 個人領域をそのまま維持し、変換やファイルの削除は行いません。\n- 初回設定とログイン画面の丸いプロフィール画像をコンパクトにし、キーボードが表示されてもサイズが変わらないようにしました。\n\n### 更新する場合と新規インストールの場合\n\nすでにTuxphoneをお使いですか？ Tuxupdateで、お使いの端末向けの更新があるか確認してください。更新が表示されたら、個人ファイルを消去せずにインストールできます。\n\n初めてインストールする場合はTuxphone Installerを使用してください。イメージの書き込みは電話内のすべてのデータを消去します。事前に別の端末へバックアップしてください。\n\nTuxphoneはまだプレビュー版です。試していただき、改善にご協力くださりありがとうございます！\n\n## Deutsch\n\n### Änderungen\n\n- Bei einer Neuinstallation passt sich dein verschlüsselter persönlicher Speicher mit Btrfs flexibel deinem Bedarf an. Bei einem Update bleibt dein bisheriger ext4-Speicher unverändert. Deine Dateien bleiben erhalten.\n- Dein rundes Profilbild bleibt bei der Ersteinrichtung und auf dem Anmeldebildschirm kompakt und gleich gross, auch wenn die Tastatur erscheint.\n\n### Aktualisieren oder neu installieren?\n\nDu nutzt Tuxphone bereits? Öffne Tuxupdate und prüfe, ob ein Update für dein Gerät angeboten wird. Sobald es verfügbar ist, kannst du es installieren, ohne deine persönlichen Dateien zu löschen.\n\nDu möchtest Tuxphone zum ersten Mal installieren? Verwende Tuxphone Installer. Beim Flashen werden alle Daten auf deinem Telefon gelöscht. Sichere sie vorher auf einem anderen Gerät.\n\nTuxphone ist noch in der Preview-Phase. Danke, dass du es ausprobierst und mit uns weiterentwickelst!\n\n## English\n\n### Changes\n\n- On a fresh installation, your encrypted personal storage uses Btrfs and adjusts its size to your needs. An update keeps your existing ext4 home unchanged, without converting it or deleting your files.\n- Your compact, round profile picture stays the same size during first-time setup and on the sign-in screen, even when the keyboard appears.\n\n### Update or install?\n\nAlready using Tuxphone? Open Tuxupdate and check for an update for your device. When an update is offered, you can install it without erasing your personal files.\n\nInstalling Tuxphone for the first time? Use Tuxphone Installer. Flashing erases all data on your phone. Back up your files to another device first.\n\nTuxphone is still a preview. Thank you for trying it and helping us improve it!";
  const expected = {
    "fr-FR": "Sur une nouvelle installation",
    "fr-CH": "Sur une nouvelle installation",
    "it-IT": "Con una nuova installazione",
    "it-CH": "Con una nuova installazione",
    "es-ES": "En una instalación nueva",
    "nl-NL": "Bij een nieuwe installatie",
    "pt-BR": "Em uma nova instalação",
    "ja-JP": "新規インストールでは",
    "de-DE": "Bei einer Neuinstallation",
    "de-CH": "Bei einer Neuinstallation",
    "de-AT": "Bei einer Neuinstallation",
    "en-US": "On a fresh installation",
    "en-GB": "On a fresh installation",
  };
  for (const source of [body, body.replaceAll("\n", "\r\n")]) {
    for (const [locale, first] of Object.entries(expected)) {
      const result = releaseNotes(locale, source);
      assert.ok(result.startsWith("• " + first), locale);
      assert.ok(result.includes("Btrfs") && result.includes("ext4"), locale);
      assert.equal(result.split("\n").filter(line => line.startsWith("• ")).length, 2, locale);
      assert.ok(!result.includes("Technical changes"), locale);
      for (const other of new Set(Object.values(expected))) {
        if (other !== first) assert.ok(!result.includes(other), locale + ": mixed language");
      }
    }
  }
});
test("historical bilingual, unstructured and missing notes fall back gracefully", () => {
  const { releaseNotes, translate } = require("./i18n");
  const historical = "## Deutsch\n\n### Änderungen\n\n- Alte Version\n\n## English\n\n### Changes\n\n- Old version";
  assert.equal(releaseNotes("de-CH", historical), "• Alte Version");
  assert.equal(releaseNotes("ja-JP", historical), "• Old version");
  assert.equal(releaseNotes("en-US", "## Deutsch\n- Nur Deutsch"), "• Nur Deutsch");
  assert.equal(releaseNotes("nl-NL", "### Changes\n- Older notes"), "• Older notes");
  assert.equal(releaseNotes("pt-BR", "Plain old notes"), "Plain old notes");
  assert.equal(releaseNotes("ja-JP", ""), translate("ja-JP", "noNotes"));
});

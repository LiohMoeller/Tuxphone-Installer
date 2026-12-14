const test = require("node:test");
const assert = require("node:assert/strict");
const { TuxPhone, value } = require("./plugin");
const { parts, validate } = require("./image");
const fs = require("node:fs");
const { crc32 } = require("node:zlib");
const { EventEmitter } = require("node:events");
function fake({
  serial = "test",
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
const install = (p, slot = "a") =>
  p.action__install(
    { serial: "test", slot },
    { file: "image", loader: "uboot" },
  );
test("ADB recognizes enchilada and rejects fajita", async () => {
  assert.equal(
    (await fake({ model: "enchilada" }).plugin.detect()).mode,
    "adb",
  );
  await assert.rejects(fake({ model: "fajita" }).plugin.detect());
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
      ...(slot ? ["flash boot_" + slot + " uboot"] : []),
      "erase dtbo",
      "-S 100M flash userdata image",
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
test("sparse GPT CRC and UTF-16 limit", () => {
  const dir = fs.mkdtempSync(
    require("node:path").join(require("node:os").tmpdir(), "gpt-"),
  );
  try {
    const file = dir + "/test";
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
    const g = b.subarray(40 + 4096, 40 + 4096 + 92),
      table = b.subarray(40 + 8192, 40 + 8192 + 128);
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
      if (n === 24) validate(file);
      else assert.throws(() => validate(file), /24/);
      table[1] ^= 1;
      fs.writeFileSync(file, b);
      assert.throws(() => validate(file), /GPT/);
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
test("only enchilada has an installation route, even on shared platforms", () => {
  assert.equal(profiles.length, 6);
  for (const p of profiles) {
    const profile = describe(identify(p.codename, p.models[0]));
    if (p.codename === "enchilada") requireInstaller(profile);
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
  ["blueline", "Pixel 3"],
  ["sargo", "Pixel 3a"],
  ["axolotl", "SHIFT6mq"],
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

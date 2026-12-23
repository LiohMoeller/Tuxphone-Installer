// Mirrors Tuxphone/devices.tsv. A shared SoC never implies a shared bootloader.
const op6 = require("./device.json");
const profiles = [
  {
    name: op6.name,
    codename: op6.codename,
    platform: "sdm845",
    devices: op6.aliases,
    models: [...op6.aliases, "oneplus 6"],
    installer: "enchilada",
    fastbootKey: "up",
  },
  {
    name: "Google Pixel 3a",
    codename: "sargo",
    installer: "sargo",
    fastbootKey: "down",
    platform: "sdm670",
    models: ["pixel 3a", "google pixel 3a", "sargo"],
  },
  {
    name: "Fairphone 5",
    codename: "fp5",
    platform: "sc7280",
    models: ["fairphone 5", "fp5"],
    fastbootKey: "down",
  },
  {
    // Keep recognition to reject unsupported hardware, never advertise it.
    listed: false,
    name: "SHIFTphone 8",
    codename: "otter",
    platform: "sc7280",
    devices: ["otter", "shiftphone8"],
    models: ["shiftphone 8", "shiftphone8", "otter"],
    fastbootKey: "up",
  },
];
function identify(device, model) {
  const matches = profiles.filter(
    (p) =>
      (p.devices ?? [p.codename]).includes(device) && p.models.includes(model),
  );
  if (matches.length !== 1) throw Error("model");
  return matches[0];
}
function describe(p) {
  return {
    name: p.name,
    codename: p.codename,
    platform: p.platform,
    fastbootKey: p.fastbootKey,
    available:
      p.installer === p.codename && ["enchilada", "sargo"].includes(p.codename),
  };
}
function isListed(profile) {
  return profiles.some(p => p.codename === profile?.codename && p.listed !== false);
}
function publicProfiles() {
  return profiles.filter(isListed).map(describe);
}
function requireInstaller(profile) {
  if (
    profile?.available !== true ||
    !profiles.some(
      (p) =>
        p.installer === profile.codename &&
        p.name === profile.name &&
        p.platform === profile.platform,
    )
  )
    throw Error("unavailable");
}
function matchProduct(product) {
  const exact = profiles.filter((p) =>
    [p.codename, ...(p.devices || []), ...p.models].includes(product),
  );
  if (exact.length === 1) return { profile: describe(exact[0]) };
  const candidates = profiles
    .filter((p) => p.platform === product)
    .map(describe);
  if (!candidates.length) throw Error("model");
  return { candidates, platform: product };
}
module.exports = {
  matchProduct,
  profiles,
  isListed,
  publicProfiles,
  identify,
  describe,
  requireInstaller,
};

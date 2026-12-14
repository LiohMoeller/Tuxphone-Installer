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
  },
  {
    name: "Google Pixel 3a",
    codename: "sargo",
    installer: "sargo",
    platform: "sdm670",
    models: ["pixel 3a", "google pixel 3a", "sargo"],
  },
  {
    name: "Fairphone 5",
    codename: "fp5",
    platform: "sc7280",
    models: ["fairphone 5", "fp5"],
  },
  {
    name: "SHIFTphone 8",
    codename: "otter",
    platform: "sc7280",
    devices: ["otter", "shiftphone8"],
    models: ["shiftphone 8", "shiftphone8", "otter"],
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
    available:
      p.installer === p.codename && ["enchilada", "sargo"].includes(p.codename),
  };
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
  identify,
  describe,
  requireInstaller,
};

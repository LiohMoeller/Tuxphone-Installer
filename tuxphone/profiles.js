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
    name: "Google Pixel 3",
    codename: "blueline",
    platform: "sdm845",
    models: ["pixel 3", "google pixel 3", "blueline"],
  },
  {
    name: "Google Pixel 3a",
    codename: "sargo",
    platform: "sdm670",
    models: ["pixel 3a", "google pixel 3a", "sargo"],
  },
  {
    name: "SHIFT6mq",
    codename: "axolotl",
    platform: "sdm845",
    devices: ["axolotl", "shift6mq"],
    models: ["shift6mq", "shift 6mq", "axolotl"],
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
    available: p.installer === "enchilada" && p.codename === "enchilada",
  };
}
function requireInstaller(profile) {
  if (profile?.codename !== op6.codename || profile?.available !== true)
    throw Error("unavailable");
}
module.exports = { profiles, identify, describe, requireInstaller };

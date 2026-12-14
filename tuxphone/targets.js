const oneplus = require("./device.json");
const targets = {
  enchilada: {
    ...oneplus,
    image: "Tuxphone-OnePlus6.img",
    sector: 4096,
    prefix: "",
    loader: "u-boot-oneplus-enchilada.img",
    unlock: "oem",
  },
  sargo: {
    codename: "sargo",
    name: "Google Pixel 3a",
    image: "Tuxphone-Pixel3a.img",
    sector: 512,
    prefix: "Pixel3a-",
    loader: "u-boot-google-sargo.img",
    unlock: "flashing",
    uboot:
      "https://gitlab.nura.eco/tauchgang/u-boot/-/jobs/1616170/artifacts/download?file_type=archive",
    sha256: "0ee3b0f159f8d42b336826e248fb8089968d9308c5db0b4b6cfbbd36e0d50095",
  },
};
module.exports = function target(code) {
  if (!Object.hasOwn(targets, code)) throw Error("unavailable");
  return targets[code];
};

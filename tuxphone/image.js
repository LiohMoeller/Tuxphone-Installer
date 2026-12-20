const fs = require("node:fs");
const { crc32 } = require("node:zlib");
const { createHash } = require("node:crypto");
const path = require("node:path");
const target = require("./targets");

const repository = "LiohMoeller/Tuxphone";

function check(ok) {
  if (!ok) throw Error("Invalid image / GPT");
}
function validate(file, code = "enchilada") {
  const sector = target(code).sector;
  const fd = fs.openSync(file, "r");
  try {
    let pos = 0;
    function read(n) {
      const b = Buffer.alloc(n);
      check(fs.readSync(fd, b, 0, n, pos) === n);
      pos += n;
      return b;
    }
    const h = read(28),
      bs = 4096,
      cs = h.readUInt16LE(10);
    pos = h.readUInt16LE(8);
    check(
      h.readUInt32LE() === 0xed26ff3a &&
        h.readUInt16LE(4) === 1 &&
        pos >= 28 &&
        cs >= 12 &&
        h.readUInt32LE(12) === bs,
    );
    const data = Buffer.alloc(Math.min(1048576, bs * h.readUInt32LE(16)));
    let offset = 0;
    for (let i = 0; i < h.readUInt32LE(20) && offset < data.length; i++) {
      const c = read(cs),
        kind = c.readUInt16LE(),
        size = c.readUInt32LE(8) - cs;
      const bytes = bs * c.readUInt32LE(4),
        n = Math.min(bytes, data.length - offset);
      check(bytes && [0xcac1, 0xcac2, 0xcac3].includes(kind));
      check(size === (kind === 0xcac1 ? bytes : kind === 0xcac2 ? 4 : 0));
      if (kind === 0xcac1) read(n).copy(data, offset);
      if (kind === 0xcac2) data.fill(read(4), offset, offset + n);
      offset += n;
    }
    const g = data.subarray(sector, sector * 2);
    check(offset === data.length && g.toString("ascii", 0, 8) === "EFI PART");
    const len = g.readUInt32LE(12),
      expected = g.readUInt32LE(16);
    g.writeUInt32LE(0, 16);
    check(len >= 92 && len <= sector && crc32(g.subarray(0, len)) === expected);
    const start = Number(g.readBigUInt64LE(72)) * sector,
      count = g.readUInt32LE(80),
      stride = g.readUInt32LE(84);
    const end = start + count * stride;
    check(start >= 2 * sector && count && stride >= 128 && end <= offset);
    check(crc32(data.subarray(start, end)) === g.readUInt32LE(88));
    let used = 0;
    for (let p = start; p < end; p += stride) {
      if (!data.subarray(p, p + 16).some(Boolean)) continue;
      used++;
      const name = data.toString("utf16le", p + 56, p + 128).split("\0")[0];
      if (name.length > 24 || !name.isWellFormed())
        throw Error("GPT name > 24 / UTF-16");
    }
    check(used);
  } finally {
    fs.closeSync(fd);
  }
}
async function get(url, timeout = 3600000, signal, headers = {}) {
  const r = await fetch(url, {
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(timeout)])
      : AbortSignal.timeout(timeout),
    headers: { "User-Agent": "TuxPhone-Installer", "Accept-Encoding": "identity", ...headers },
  });
  if (!r.ok || !r.url.startsWith("https://"))
    throw Object.assign(Error("Download HTTP " + r.status), { status: r.status });
  return r;
}
const compatibleTag = /^oneplus6-(preview|stable)-\d+-\d+$/;
async function releases(request = get, code = "enchilada") {
  const { image, prefix } = target(code);
  const available = new Map();
  for (let page = 1; ; page++) {
    const response = await request(
      "https://api.github.com/repos/" +
        repository +
        "/releases?per_page=100&page=" +
        page,
      20000,
    );
    const rows = await response.json();
    for (const r of rows) {
      const tag = r.tag_name;
      const published = Date.parse(r.published_at);
      if (
        r.draft ||
        r.prerelease ||
        !compatibleTag.test(tag) ||
        !Number.isFinite(published)
      )
        continue;
      const assets = new Set(
        (r.assets ?? [])
          .filter((a) => a.state === "uploaded" && a.size > 0)
          .map((a) => a.name),
      );
      if (
        ![
          prefix + "parts.txt",
          prefix + "SHA256SUMS",
          image + ".xz.part-00",
        ].every((name) => assets.has(name))
      )
        continue;
      available.set(tag, { tag, code, published, notes: r.body?.trim() || "" });
    }
    if (!response.headers.get("link")?.includes('rel="next"')) break;
  }
  if (!available.size) throw Error("empty");
  return [...available.values()].sort(
    (a, b) =>
      b.published - a.published ||
      b.tag.localeCompare(a.tag, "en", { numeric: true }),
  );
}
function selectedTag(list, tag, code = "enchilada") {
  if (
    !compatibleTag.test(tag) ||
    !list?.some((r) => r.tag === tag && r.code === code)
  )
    throw Error("selection");
  return tag;
}
function parts(s, code = "enchilada") {
  const { image } = target(code);
  const list = s.trim().split(/\r?\n/);
  check(
    list.length <= 100 &&
      list.every(
        (f, i) => f === image + ".xz.part-" + String(i).padStart(2, "0"),
      ),
  );
  return list;
}
// A completed part is renamed only after the response has ended successfully.
// An interrupted part remains private to this session and can resume by byte range.
async function downloadPart(url, file, request, progress, signal) {
  const partial = file + ".partial";
  const complete = await fs.promises.stat(file).catch(e => {
    if (e.code !== "ENOENT") throw e;
  });
  if (complete) { progress(1); return; }
  let offset = (await fs.promises.stat(partial).catch(e => {
    if (e.code !== "ENOENT") throw e;
  }))?.size || 0;
  let response;
  try {
    response = await request(url, offset ? { Range: "bytes=" + offset + "-" } : {});
  } catch (e) {
    if (!offset || e.status !== 416) throw e;
    await fs.promises.rm(partial, { force: true });
    offset = 0;
    response = await request(url, {});
  }
  let size = Number(response.headers.get("content-length")) || 0;
  if (response.status === 206) {
    const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(response.headers.get("content-range") || "");
    if (!offset || !range || Number(range[1]) !== offset ||
        Number(range[2]) + 1 !== Number(range[3]) ||
        (size && size !== Number(range[3]) - offset)) {
      await response.body?.cancel();
      await fs.promises.rm(partial, { force: true });
      throw Error("Invalid download range");
    }
    size = Number(range[3]);
  } else {
    // A server can ignore Range. Never append a complete response.
    offset = 0;
  }
  let total = offset;
  progress(size ? total / size : 0);
  await require("node:stream/promises").pipeline(
    response.body,
    async function* (source) {
      for await (const chunk of source) {
        total += chunk.length;
        progress(size ? Math.min(1, total / size) : 0);
        yield chunk;
      }
    },
    fs.createWriteStream(partial, { flags: offset ? "a" : "w" }),
    { signal },
  );
  if (size && total !== size) {
    if (total > size) await fs.promises.rm(partial, { force: true });
    throw Error("Incomplete download");
  }
  await fs.promises.rename(partial, file);
  progress(1);
}
async function verifiedArchive(dir, base, list, archive, expected, request, progress, signal) {
  // The archive is only renamed after the aggregate SHA-256 matches the manifest.
  if (await fs.promises.stat(archive).catch(e => {
    if (e.code !== "ENOENT") throw e;
  })) {
    if (await digestFile(archive, signal, fraction => progress("verifyImage", 65 + Math.floor(5 * fraction))) === expected)
      return;
    await fs.promises.rm(archive, { force: true });
  }
  for (const [i, part] of list.entries()) {
    await downloadPart(base + part, path.join(dir, part), request,
      fraction => progress("download", Math.floor(65 * (i + fraction) / list.length)), signal);
  }
  const hash = createHash("sha256");
  const files = list.map(part => path.join(dir, part));
  const total = (await Promise.all(files.map(file => fs.promises.stat(file))))
    .reduce((n, st) => n + st.size, 0);
  const tmp = archive + ".assembling";
  let bytes = 0;
  progress("verifyImage", 65);
  try {
    await require("node:stream/promises").pipeline(
      async function* () {
        for (const file of files)
          for await (const chunk of fs.createReadStream(file, { signal })) {
            hash.update(chunk);
            bytes += chunk.length;
            progress("verifyImage", 65 + Math.floor(5 * bytes / total));
            yield chunk;
          }
      },
      fs.createWriteStream(tmp, { flags: "w" }),
      { signal },
    );
    if (hash.digest("hex") !== expected) {
      for (const file of files) await fs.promises.rm(file, { force: true });
      throw Error("SHA-256 mismatch");
    }
    await fs.promises.rename(tmp, archive);
    for (const file of files) await fs.promises.rm(file, { force: true });
  } finally {
    await fs.promises.rm(tmp, { force: true });
  }
}
async function prepare(dir, tag, boot, progress, code = "enchilada", signal) {
  const request = (url, headers) => get(url, undefined, signal, headers);
  const device = target(code),
    { image, prefix } = device;
  if (!compatibleTag.test(tag)) throw Error("selection");
  const base =
    "https://github.com/" + repository + "/releases/download/" + tag + "/";
  const list = parts(
    await (await request(base + prefix + "parts.txt")).text(),
    code,
  );
  const sum = (await (await request(base + prefix + "SHA256SUMS")).text())
    .trim()
    .match(/^([0-9a-f]{64})  (.+)$/);
  check(sum && sum[2] === image + ".xz");
  const file = path.join(dir, image),
    archive = file + ".xz",
    loader = path.join(dir, device.loader);
  await verifiedArchive(dir, base, list, archive, sum[1], request, progress, signal);
  progress("extract", 71);
  await fs.promises.rm(file, { force: true });
  // Hash the extracted bytes as they are written rather than rereading the image.
  const digest = await extract(archive, file, [], signal, true);
  validate(file, code);
  if (boot) {
    progress("loader", 78);
    const zip = path.join(dir, "uboot.zip");
    await fs.promises.rm(loader, { force: true });
    await downloadPart(device.uboot, zip, request, () => {}, signal);
    try {
      await extract(zip, loader, ["binaries/" + path.basename(loader)], signal);
    } catch (error) {
      await fs.promises.rm(zip, { force: true });
      throw error;
    }
    if (await digestFile(loader, signal) !== device.sha256) {
      await fs.promises.rm(zip, { force: true });
      throw Error("U-Boot SHA-256 mismatch");
    }
    await fs.promises.rm(zip, { force: true });
  }
  await fs.promises.rm(archive, { force: true });
  return { file, loader, code, digest };
}
async function digestFile(file, signal, progress = () => {}) {
  const digest = createHash("sha256");
  const size = (await fs.promises.stat(file)).size;
  let bytes = 0;
  progress(0);
  for await (const chunk of fs.createReadStream(file, { signal })) {
    digest.update(chunk);
    bytes += chunk.length;
    if (size) progress(bytes / size);
  }
  progress(1);
  return digest.digest("hex");
}
async function verifyPrepared(files, code, boot, progress = () => {}, signal) {
  const device = target(code);
  check(files.code === code && path.basename(files.file) === device.image);
  if (await digestFile(files.file, signal, fraction => progress("verifyImage", Math.floor(75 * fraction))) !== files.digest)
    throw Error("SHA-256 mismatch");
  validate(files.file, code);
  if (boot) {
    progress("loader", 78);
    check(path.basename(files.loader) === device.loader);
    if (await digestFile(files.loader, signal) !== device.sha256)
      throw Error("U-Boot SHA-256 mismatch");
  }
}
async function extract(source, target, entries, signal, withDigest = false) {
  signal?.throwIfAborted();
  const proc = require("node:child_process").spawn(
    require("./tools").paths.zip,
    ["e", "-so", "-bd", "-y", source, ...entries],
    { windowsHide: true, stdio: ["ignore", "pipe", "ignore"] },
  );
  const done = require("node:events").once(proc, "close");
  const hash = withDigest ? createHash("sha256") : null;
  try {
    const [[status]] = await Promise.all([
      done,
      require("node:stream/promises").pipeline(
        proc.stdout,
        async function* (source) {
          for await (const chunk of source) {
            hash?.update(chunk);
            yield chunk;
          }
        },
        fs.createWriteStream(target, { flags: "wx" }),
        { signal },
      ),
    ]);
    check(status === 0);
    return hash?.digest("hex");
  } catch (e) {
    proc.kill();
    await done.catch(() => {});
    throw e;
  }
}
module.exports = { validate, releases, selectedTag, prepare, parts, extract, verifyPrepared, downloadPart, verifiedArchive };

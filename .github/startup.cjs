// Only the disposable CI runner launches Chromium with debugging enabled.
const assert = require("node:assert/strict");
const wait = require("node:timers/promises").setTimeout;
const once = require("node:events").once;
async function main() {
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await wait(500);
    const pages = await fetch("http://127.0.0.1:9222/json/list")
      .then((r) => r.json())
      .catch(() => []);
    target = pages.find(
      (p) =>
        p.type === "page" &&
        p.url.endsWith("/tuxphone/index.html") &&
        p.title === "TuxPhone Installer",
    );
  }
  assert.ok(target, "Installer window did not appear");
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await once(socket, "open");
  let id = 0;
  async function command(method, params) {
    const expected = ++id;
    // Ignore unsolicited CDP events while awaiting the response.
    return new Promise((resolve, reject) => {
      function onMessage(event) {
        const message = JSON.parse(event.data);
        if (message.id !== expected) return;
        socket.removeEventListener("message", onMessage);
        if (message.error) reject(Error(JSON.stringify(message.error)));
        else resolve(message.result);
      }
      socket.addEventListener("message", onMessage);
      socket.send(JSON.stringify({ id: expected, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await command("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    assert.ok(!result.exceptionDetails, JSON.stringify(result));
    return result.result.value;
  }
  const heading = "document.querySelector('h1')?.textContent";
  for (let n = 0; n < 30 && !(await evaluate(heading)); n++) await wait(200);
  const first = await evaluate(heading);
  const { translate, releaseNotes } = require("../tuxphone/i18n");
  const notes334 = require("./preview-334-notes.json");
  const noteStarts = {de:"Bei einer Neuinstallation",en:"On a fresh installation",fr:"Sur une nouvelle installation",it:"Con una nuova installazione",es:"En una instalación nueva",nl:"Bij een nieuwe installatie",pt:"Em uma nova instalação",ja:"新規インストールでは"};
  const ids = "de-DE de-CH de-AT en-US en-GB fr-FR fr-CH it-IT it-CH es-ES nl-NL pt-BR ja-JP".split(" ");
  const initial = await evaluate("window.installer.locale");
  assert.ok(ids.includes(initial));
  assert.equal(first, translate(initial, "heading"));
  assert.equal(await evaluate("document.documentElement.lang"), initial);
  assert.equal(await evaluate("typeof window.require"), "undefined");
  assert.equal(await evaluate("typeof window.installer.call"), "function");
  assert.deepEqual(
    await evaluate("Array.from(document.querySelectorAll('#language-menu button'), o => o.dataset.language)"),
    ["de","en","fr","it","es","nl","pt","ja"],
  );
  assert.deepEqual(
    await evaluate("Array.from(document.querySelectorAll('#language-menu button'), o => o.textContent)"),
    ["Deutsch","English","Français","Italiano","Español","Nederlands","Português","日本語"],
  );
  assert.ok(await evaluate(`(() => {
    const menu = document.querySelector("#language-menu");
    const picker = document.querySelector("#language");
    // Exercise overflow even when all eight entries fit at the default height.
    menu.style.maxHeight = "220px";
    picker.click();
    menu.dispatchEvent(new KeyboardEvent("keydown", {key:"End"}));
    const ok = menu.scrollHeight > menu.clientHeight && menu.scrollTop > 0 &&
      menu.getBoundingClientRect().bottom <= innerHeight &&
      menu.scrollWidth <= menu.clientWidth &&
      document.activeElement === menu.lastElementChild &&
      getComputedStyle(menu).borderRadius === getComputedStyle(picker).borderRadius &&
      parseFloat(getComputedStyle(menu).borderRadius) > 0;
    menu.dispatchEvent(new KeyboardEvent("keydown", {key:"Escape"}));
    menu.style.removeProperty("max-height");
    return ok && menu.hidden && document.activeElement === picker;
  })()`));
  for (const language of ids) {
    const id = language.split("-")[0];
    const previous = id === "de" ? "en" : "de";
    const result = await evaluate(`(() => {
      systemLocale = installerI18n.resolveLocale("${language}");
      const choose = id => {
        document.querySelector("#language").click();
        document.querySelector('[data-language="' + id + '"]').click();
      };
      const profile = {name:"OnePlus 6", codename:"enchilada"};
      const tag = "oneplus6-preview-78-1";
      const warnings = [];
      for (const [mode, value] of [["fastboot", profile.name], ["locked","UNLOCK"], ["ready","FLASH"]]) {
        choose("${previous}");
        render({mode, profile, tag});
        const input = document.querySelector('input[type=text]');
        if (mode === "ready") document.querySelector("input[type=checkbox]").click();
        input.value = value;
        input.dispatchEvent(new Event("input"));
        if (document.querySelector("footer button:last-child").disabled) throw Error(mode);
        choose("${id}");
        if (document.querySelector('input[type=text]').value ||
            !document.querySelector("footer button:last-child").disabled ||
            (mode === "ready" && document.querySelector("input[type=checkbox]").checked))
          throw Error("Unsafe confirmation: " + mode);
        if (mode !== "fastboot") warnings.push(document.querySelector(".warn").textContent);
      }
      // The recommendation is visible before unlocking or flashing, only for Pixel 3a.
      for (const mode of ["adb", "fastboot"]) {
        for (const p of [profile, {name:"Google Pixel 3a", codename:"sargo"}]) {
          render({mode, profile:p, identified:true, source:mode});
          const hint = document.querySelector(".sargo-firmware-notice");
          if (p.codename === "sargo") {
            if (!hint || hint.textContent !== tr("sargoFirmwareNotice")) throw Error("Missing localized firmware notice: " + mode);
            if (hint.getBoundingClientRect().width <= 0 || hint.getBoundingClientRect().height <= 0) throw Error("Hidden firmware notice");
          } else if (hint) throw Error("Pixel notice on other phone");
        }
      }
      const published = "2026-04-05T12:00:00Z";
      render({mode:"releases", profile, versions:[{tag:"oneplus6-preview-334-1", published, notes:${JSON.stringify(notes334)}}]});
      const date = document.querySelector("time").textContent;
      const pane = document.querySelector(".notes");
      if (!pane || pane.getBoundingClientRect().width <= 0 || pane.getBoundingClientRect().height <= 0) throw Error("Missing or hidden release notes");
      const displayedNotes = pane.textContent;
      render({mode:"connect"});
      return {warnings, date, displayedNotes, selected:document.querySelector('[aria-checked=true]').dataset.language};
    })()`);
    assert.equal(result.selected, id);
    assert.ok(result.displayedNotes.startsWith("• " + noteStarts[id]), "Wrong notes language: " + language);
    assert.equal(result.displayedNotes, releaseNotes(language, notes334));
    assert.deepEqual(result.warnings, ["wipe","eraseAll"].map(key => translate(language, key)));
    assert.equal(result.date, new Date("2026-04-05T12:00:00Z").toLocaleDateString(language, {dateStyle:"long"}));
    const expected = language.startsWith("de") ? "Telefon verbinden" :
      language.startsWith("en") ? "Connect your phone" : translate(language, "heading");
    assert.equal(await evaluate(heading), expected);
    assert.equal(await evaluate("document.documentElement.lang"), language);
  }
  if (process.env.INSTALLER_SCREENSHOTS) {
    const fs = require("node:fs");
    const path = require("node:path");
    const { publicProfiles } = require("../tuxphone/profiles");
    const modelList = publicProfiles();
    const examples = [
      { mode:"connect" },
      { mode:"choose", platform:"sdm845", profiles:modelList },
      { mode:"fastboot", profile:{name:"OnePlus 6",codename:"enchilada"}, identified:true, source:"fastboot", model:"OnePlus 6", boot:true },
      { mode:"releases", profile:{name:"OnePlus 6",codename:"enchilada"}, versions:[
        {tag:"oneplus6-preview-334-1",published:"2026-12-27T16:56:27Z",notes:notes334}
      ] },
      { mode:"busy", op:"prepare" },
      { mode:"locked", profile:{name:"OnePlus 6",codename:"enchilada"} },
      { mode:"ready", profile:{name:"OnePlus 6",codename:"enchilada"}, tag:"oneplus6-preview-267-1" },
      { mode:"connect", issue:"noDevice" },
      { mode:"profiles", profiles:modelList }
    ];
    for (const language of ["de-DE","en-US","fr-FR","it-IT","es-ES","nl-NL","pt-BR","ja-JP"]) {
      const directory = path.join(process.env.INSTALLER_SCREENSHOTS, language.split("-")[0]);
      fs.mkdirSync(directory, {recursive:true});
      for (const [index, example] of examples.entries()) {
        await evaluate(`(async () => {
          locale = systemLocale = installerI18n.resolveLocale(${JSON.stringify(language)});
          render(${JSON.stringify(example)});
          if (${index} === 4) {
            document.querySelector("h1").textContent = tr("download");
            document.querySelector("progress").value = 42;
            document.querySelector("#progress-hint").textContent = progressHint(locale,"download");
          }
          await document.fonts.ready;
          await Promise.all([...document.images].map(img => img.decode().catch(() => {})));
        })()`);
        await wait(250);
        assert.ok(await evaluate(`(() => {
          const heading = document.querySelector("h1");
          const footer = document.querySelector("footer").getBoundingClientRect();
          const main = document.querySelector("main");
          const section = document.querySelector("section");
          const contentFits = section.scrollHeight <= section.clientHeight + 2;
          return !!heading.textContent && footer.bottom <= innerHeight - 20 &&
            document.documentElement.scrollWidth <= innerWidth &&
            main.scrollHeight <= main.clientHeight + 1 &&
            (${index} !== 7 && ${index} !== 8 || contentFits);
        })()`), "Wizard layout overflow: " + language + " screen " + (index+1));
        const png = await command("Page.captureScreenshot", {format:"png",captureBeyondViewport:false});
        fs.writeFileSync(path.join(directory, (index+1)+".png"), Buffer.from(png.data,"base64"));
      }
    }
    await evaluate("render({mode:'connect'})");
    console.log("Captured 9 simulated installer screens in all 8 languages");
  }
  const models = await evaluate("window.installer.call('profiles')");
  assert.equal(models.mode, "profiles");
  for (const [codename, expected] of [["enchilada","up"],["sargo","down"],["fp5","down"]]) {
    assert.equal(models.profiles.find(p => p.codename === codename).fastbootKey, expected);
  }
  await evaluate(`render(${JSON.stringify(models)})`);
  assert.equal(await evaluate("document.querySelectorAll('.profiles .fastboot-hint').length"), 3);
  assert.ok(!models.profiles.some(p => p.codename === "otter"));
  assert.ok(await evaluate("Array.from(document.querySelectorAll('.fastboot-hint')).every(e => e.textContent.includes('Fastboot'))"));
  const result = await evaluate("window.installer.call('scan')");
  assert.equal(result.mode, "connect");
  assert.equal(result.issue, "noDevice");
  await evaluate(`render(${JSON.stringify(result)})`);
  assert.equal(await evaluate("document.querySelector('section [role=status]').textContent"), translate(await evaluate("locale"), "noDevice"));
  assert.ok(await evaluate("Array.from(document.querySelectorAll('footer button')).some(b => b.textContent === tr('detect') && !b.disabled)"));
  assert.ok(await evaluate("document.querySelector('section').textContent.includes('Fastboot')"));
  socket.close();
  console.log("Packaged wizard, translations, IPC and no-device guard passed");
}
setTimeout(() => process.exit(1), 60000).unref();
main().then(() => process.exit(0)).catch((e) => {
  console.error(e);
  process.exit(1);
});

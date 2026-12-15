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
  async function evaluate(expression) {
    const reply = once(socket, "message");
    socket.send(
      JSON.stringify({
        id: ++id,
        method: "Runtime.evaluate",
        params: { expression, returnByValue: true, awaitPromise: true },
      }),
    );
    const message = JSON.parse((await reply)[0].data);
    assert.equal(message.id, id);
    assert.ok(!message.result.exceptionDetails, JSON.stringify(message));
    return message.result.result.value;
  }
  const heading = "document.querySelector('h1')?.textContent";
  for (let n = 0; n < 30 && !(await evaluate(heading)); n++) await wait(200);
  const first = await evaluate(heading);
  const { translate } = require("../tuxphone/i18n");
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
      const published = "2026-04-05T12:00:00Z";
      render({mode:"releases", profile, versions:[{tag, published, notes:""}]});
      const date = document.querySelector("time").textContent;
      render({mode:"connect"});
      return {warnings, date, selected:document.querySelector('[aria-checked=true]').dataset.language};
    })()`);
    assert.equal(result.selected, id);
    assert.deepEqual(result.warnings, ["wipe","eraseAll"].map(key => translate(language, key)));
    assert.equal(result.date, new Date("2026-04-05T12:00:00Z").toLocaleDateString(language, {dateStyle:"long"}));
    const expected = language.startsWith("de") ? "Telefon verbinden" :
      language.startsWith("en") ? "Connect your phone" : translate(language, "heading");
    assert.equal(await evaluate(heading), expected);
    assert.equal(await evaluate("document.documentElement.lang"), language);
  }
  const result = await evaluate("window.installer.call('scan')");
  assert.equal(result.mode, "error");
  assert.equal(result.reason, "device");
  socket.close();
  console.log("Packaged wizard, translations, IPC and no-device guard passed");
}
setTimeout(() => process.exit(1), 60000).unref();
main().then(() => process.exit(0)).catch((e) => {
  console.error(e);
  process.exit(1);
});

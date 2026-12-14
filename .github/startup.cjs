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
  assert.ok(["Telefon verbinden", "Connect your phone"].includes(first));
  assert.equal(await evaluate("typeof window.require"), "undefined");
  assert.equal(await evaluate("typeof window.installer.call"), "function");
  assert.deepEqual(
    await evaluate("Array.from(document.querySelectorAll('#language-menu button'), o => o.dataset.language)"),
    ["de", "en"],
  );
  for (const [language, expected] of [
    ["de", "Telefon verbinden"],
    ["en", "Connect your phone"],
  ]) {
    await evaluate(`(() => {
      document.querySelector('#language').click();
      document.querySelector('#language-menu [data-language=' + ${JSON.stringify(language)} + ']').click();
    })()`);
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

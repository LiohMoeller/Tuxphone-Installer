const $ = (q) => document.querySelector(q);
let de = navigator.language.startsWith("de"),
  current = { mode: "connect" };
const tr = (a, b) => (de ? a : b);
const messages = {
  empty: [
    "Keine passenden OnePlus-6-Versionen auf GitHub gefunden.",
    "No matching OnePlus 6 releases found on GitHub.",
  ],
  selection: [
    "Bitte lade die Versionsliste erneut.",
    "Reload the list of versions.",
  ],
  device: [
    "Verbinde genau ein Gerät. Prüfe das USB-Kabel, die USB-Berechtigungen und gegebenenfalls die ADB-Freigabe.",
    "Connect exactly one device. Check cable, USB permissions and ADB authorization.",
  ],
  model: [
    "Das Android-Modell passt nicht zum OnePlus 6.",
    "Android model does not match OnePlus 6.",
  ],
  changed: ["Gerät oder Slot hat sich geändert.", "Device or slot changed."],
  reply: [
    "Fastboot hat keine eindeutige Antwort geliefert. Prüfe das Menü am Telefon.",
    "Ambiguous Fastboot reply. Check the phone menu.",
  ],
  download: ["System herunterladen", "Downloading system"],
  extract: [
    "Image entpacken und GPT prüfen",
    "Extracting image and checking GPT",
  ],
  loader: ["U-Boot laden und prüfen", "Downloading and verifying U-Boot"],
  boot: ["U-Boot schreiben", "Writing U-Boot"],
  erase: ["dtbo löschen", "Erasing dtbo"],
  system: ["System schreiben", "Writing system"],
  restart: ["Telefon neu starten", "Restarting phone"],
};
function add(parent, tag, text, cls) {
  const e = document.createElement(tag);
  e.textContent = text;
  if (cls) e.className = cls;
  $(parent).append(e);
  return e;
}
const line = (text, cls) => add("section", "p", text, cls);
function button(text, fn, cls) {
  const b = add("footer", "button", text, cls);
  b.onclick = fn;
  return b;
}
function box(text, checked = false) {
  const l = add("section", "label", text),
    e = document.createElement("input");
  e.type = "checkbox";
  e.checked = checked;
  l.prepend(e);
  return e;
}
function field(text) {
  const e = add("section", "input", "");
  e.type = "text";
  e.placeholder = text;
  e.setAttribute("aria-label", text);
  return e;
}
async function call(op, input) {
  render({ mode: "busy", op });
  try {
    render(await window.installer.call(op, input));
  } catch (e) {
    render({ mode: "error", reason: e.message, partial: op === "install" });
  }
}
function render(s) {
  current = s;
  const { mode, serial, slot } = s;
  document.documentElement.lang = tr("de", "en");
  $("#lang").textContent = tr("EN", "DE");
  $("#lang").disabled = mode === "busy";
  for (const el of ["nav", "section", "footer"]) $(el).replaceChildren();
  const i =
    mode === "done"
      ? 3
      : mode === "ready" || s.op === "install"
        ? 2
        : mode === "fastboot" ||
            mode === "releases" ||
            s.op === "releases" ||
            s.op === "prepare"
          ? 1
          : 0;
  tr(
    ["Verbinden", "Vorbereiten", "Installieren", "Fertig"],
    ["Connect", "Prepare", "Install", "Done"],
  ).forEach((v, n) =>
    add("nav", "span", n + 1 + "  " + v, n <= i ? "active" : ""),
  );
  add("section", "b", "ONEPLUS 6  /  ENCHILADA");
  const title = (text) => add("section", "h1", text);
  const back = () => button(tr("Zurück", "Back"), () => call("scan"), "back");
  if (mode === "connect") {
    title(tr("Telefon verbinden", "Connect your phone"));
    line(
      tr(
        "Schliesse nur dein OnePlus 6 per USB an. Aktiviere unter Android USB-Debugging und bestätige den Zugriff am Telefon.",
        "Connect only your OnePlus 6 via USB. Enable USB debugging in Android and allow access on the phone.",
      ),
    );
    line(
      tr(
        "Schon im Fastboot-Modus? Du kannst direkt fortfahren. Zum Starten am ausgeschalteten Telefon Lauter und Ein/Aus gedrückt halten.",
        "Already in Fastboot? Continue directly. To enter Fastboot, power off and hold Volume Up and Power.",
      ),
    );
    line(
      tr(
        "Experimentell · Kein OnePlus 6T. Sichere deine Daten extern und halte ein Wiederherstellungsimage bereit.",
        "Experimental · No OnePlus 6T. Back up your data externally and keep a recovery image ready.",
      ),
      "warn",
    );
    button(tr("Gerät erkennen", "Detect device"), () => call("scan"));
  } else if (mode === "adb") {
    title("OnePlus 6 · " + serial);
    line(
      tr(
        "Über Android erkannt. Starte ins Fastboot-Menü und klicke dort erneut auf «Gerät erkennen».",
        "Detected via Android. Reboot to Fastboot and select Detect device again.",
      ),
    );
    button(tr("In Fastboot starten", "Reboot to Fastboot"), () => call("adb"));
  } else if (mode === "fastboot") {
    title("Fastboot · " + serial);
    line(
      tr(
        s.identified
          ? "ADB-Zuordnung bestätigt."
          : "Fastboot erkennt das Modell nicht eindeutig.",
        s.identified
          ? "ADB identity matched."
          : "Fastboot cannot identify the exact model.",
      ),
    );
    line(
      tr(
        "Prüfe das Modell am Gerät. Gib «OnePlus 6» ein. Das 6T wird nicht unterstützt.",
        "Check the physical model. Type “OnePlus 6”. The 6T is unsupported.",
      ),
    );
    const model = field("OnePlus 6");
    const boot = box(
      tr(
        "U-Boot installieren (Erstinstallation)",
        "Install U-Boot (first installation)",
      ),
      true,
    );
    line(
      tr(
        "Nur abwählen, wenn dieselbe U-Boot-Version bereits installiert ist. Die Vorbereitung schreibt nichts auf das Telefon.",
        "Uncheck only if the same U-Boot is already installed. Preparation does not write to your phone.",
      ),
    );
    back();
    const next = button(tr("Version wählen", "Select version"), () =>
      call("releases", { model: model.value, boot: boot.checked }),
    );
    next.disabled = true;
    model.oninput = () => (next.disabled = model.value !== "OnePlus 6");
  } else if (mode === "releases") {
    title(tr("TuxPhone-Version wählen", "Select TuxPhone version"));
    const select = add("section", "select", "");
    select.setAttribute("aria-label", tr("Version wählen", "Select version"));
    for (const [i, v] of s.versions.entries()) {
      const date = new Date(v.published).toLocaleDateString(
        tr("de-CH", "en-GB"),
      );
      select.add(
        new Option(
          v.tag +
            " · " +
            date +
            (i === 0 ? tr(" · Empfohlen", " · Recommended") : ""),
          v.tag,
        ),
      );
    }
    select.value = s.choice ?? s.versions[0].tag;
    const info = line("");
    add(
      "section",
      "strong",
      tr("Versionshinweise auf GitHub", "GitHub release notes"),
    );
    const notes = add("section", "div", "", "notes");
    select.onchange = () => {
      s.choice = select.value;
      const version = s.versions[select.selectedIndex];
      info.textContent = version.tag.includes("-stable-")
        ? "Stable"
        : "Preview";
      if (select.selectedIndex)
        info.textContent += tr(" · Ältere Version", " · Older version");
      const blocks = version.notes.split(/^## (Deutsch|English)\s*$/m);
      const index = blocks.indexOf(tr("Deutsch", "English"));
      const local = index > 0 ? blocks[index + 1] : version.notes;
      notes.textContent =
        local
          .trim()
          .replace(/^#{1,6} /gm, "")
          .replace(/^- /gm, "• ") ||
        tr("Keine Versionshinweise vorhanden.", "No release notes available.");
      notes.scrollTop = 0;
    };
    select.onchange();
    const data = { model: "OnePlus 6", boot: s.boot };
    back();
    button(
      tr("Aktualisieren", "Refresh"),
      () => call("releases", data),
      "refresh",
    );
    button(tr("Vorbereiten", "Prepare"), () =>
      call("prepare", { ...data, tag: select.value }),
    );
  } else if (mode === "locked") {
    title(tr("Bootloader gesperrt", "Bootloader locked"));
    line(
      tr(
        "Aktiviere die OEM-Entsperrung in den Android-Entwickleroptionen. Gib UNLOCK ein und bestätige anschliessend am Telefon.",
        "Enable OEM unlocking in Android developer options. Type UNLOCK and then confirm on the phone.",
      ),
    );
    line(
      tr(
        "Auch das Entsperren löscht alle Daten. Vorher sichern!",
        "Unlocking also wipes all data. Back up first!",
      ),
      "warn",
    );
    const confirm = field("UNLOCK");
    back();
    const unlock = button(
      tr("Entsperrung prüfen", "Review unlock"),
      () => call("unlock", { de, confirm: confirm.value }),
      "danger",
    );
    unlock.disabled = true;
    confirm.oninput = () => (unlock.disabled = confirm.value !== "UNLOCK");
  } else if (mode === "unlocked") {
    title(tr("Entsperrung angefordert", "Unlock requested"));
    line(
      tr(
        "Folge den Hinweisen auf dem Telefon und starte es wieder in Fastboot. Prüfe den Entsperrstatus erneut.",
        "Follow the prompts on the phone and return to Fastboot. Check the unlock status again.",
      ),
    );
    button(tr("Erneut erkennen", "Detect again"), () => call("scan"));
  } else if (mode === "ready") {
    title(tr("Installation bestätigen", "Confirm installation"));
    line(s.tag + " · " + serial);
    line(
      slot
        ? "U-Boot → boot_" + slot
        : tr("U-Boot bleibt erhalten", "Keep existing U-Boot"),
    );
    line(
      tr(
        "Alle Daten gehen verloren. Der Installer löscht dtbo und überschreibt userdata. Prüfe Seriennummer und Fastboot-Menü.",
        "All data will be lost. The installer erases dtbo and overwrites userdata. Verify serial and Fastboot menu.",
      ),
      "warn",
    );
    const backup = box(
      tr(
        "Daten gesichert und Gerät geprüft",
        "Data backed up and phone verified",
      ),
    );
    const confirm = field(tr("FLASH eingeben", "Type FLASH"));
    back();
    const go = button(
      tr("Installation prüfen", "Review installation"),
      () =>
        call("install", { de, backup: backup.checked, confirm: confirm.value }),
      "danger",
    );
    go.disabled = true;
    backup.onchange = confirm.oninput = () =>
      (go.disabled = !backup.checked || confirm.value !== "FLASH");
  } else if (mode === "busy") {
    title(
      s.op === "releases"
        ? tr("Versionen von GitHub laden …", "Loading GitHub releases …")
        : s.op === "unlock"
          ? tr("Am Telefon bestätigen", "Confirm on phone")
          : tr("Gerät wird geprüft …", "Checking phone …"),
    );
    add("section", "progress", "").max = 100;
    line(
      tr(
        "USB-Verbindung bestehen lassen. Die Prüfung kann mehrere Sekunden dauern.",
        "Keep the USB cable connected. Checks may take several seconds.",
      ),
    );
  } else if (mode === "done") {
    title(tr("Telefon startet neu", "Phone restarting"));
    line(
      tr(
        "Fastboot hat den Schreibvorgang bestätigt. Prüfe den ersten Start am Telefon.",
        "Fastboot confirmed the write. Check the first boot on the phone.",
      ),
    );
  } else {
    title(tr("Vorgang gestoppt", "Operation stopped"));
    if (s.partial)
      line(
        tr(
          "Das Gerät ist möglicherweise teilweise beschrieben. Prüfe den Zustand vor einem Neustart.",
          "The phone may be partially written. Check its state before rebooting.",
        ),
        "warn",
      );
    line(
      Object.hasOwn(messages, s.reason) ? tr(...messages[s.reason]) : s.reason,
    );
    button(tr("Erneut erkennen", "Detect again"), () => call("scan"));
  }
}
$("#lang").onclick = () => {
  de = !de;
  render(current);
};
window.installer.progress((key, n) => {
  $("h1").textContent = tr(...messages[key]);
  $("progress").value = n;
});
render(current);

const $ = (q) => document.querySelector(q);
const languages = [
  { id: "de", label: "Deutsch", locale: "de_DE.UTF-8" },
  { id: "en", label: "English (US)", locale: "en_US.UTF-8" },
];
const languageSelect = $("#language");
const languageMenu = $("#language-menu");
const languageOptions = languages.map(language => {
  const option = document.createElement("button");
  option.type = "button";
  option.setAttribute("role", "menuitemradio");
  option.dataset.language = language.id;
  option.lang = language.id;
  option.textContent = language.label;
  option.onclick = () => {
    de = language.id === "de";
    closeLanguage(true);
    render(current);
  };
  languageMenu.append(option);
  return option;
});
function closeLanguage(focus = false) {
  languageMenu.hidden = true;
  languageSelect.setAttribute("aria-expanded", "false");
  if (focus) languageSelect.focus();
}
function openLanguage() {
  if (languageSelect.disabled) return;
  languageMenu.hidden = false;
  languageSelect.setAttribute("aria-expanded", "true");
  languageOptions.find(o => o.getAttribute("aria-checked") === "true")?.focus();
}
languageSelect.onclick = () => languageMenu.hidden ? openLanguage() : closeLanguage(true);
languageSelect.onkeydown = e => {
  if (["ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); openLanguage(); }
};
languageMenu.onkeydown = e => {
  const i = languageOptions.indexOf(document.activeElement);
  if (e.key === "Escape") { e.preventDefault(); closeLanguage(true); }
  else if (e.key === "Tab") closeLanguage(true);
  else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    const n = languageOptions.length;
    languageOptions[e.key === "Home" ? 0 : e.key === "End" ? n-1 : (i+n+(e.key === "ArrowDown" ? 1 : -1))%n].focus();
  }
};
document.addEventListener("pointerdown", e => {
  if (!e.target.closest(".language-picker")) closeLanguage();
});
let de = navigator.language.startsWith("de"),
  current = { mode: "connect" };
const tr = (a, b) => (de ? a : b);
const messages = {
  noSpace: [
    "Für den Download und das Entpacken ist zu wenig Platz frei. Stelle auf deinem Computer mindestens 7 GB für temporäre Dateien bereit und versuche es erneut.",
    "Not enough space to download and extract the image. Make at least 7 GB available for temporary files on your computer and try again.",
  ],
  empty: [
    "Keine passenden Versionen für dieses Modell auf GitHub gefunden.",
    "No matching releases for this model on GitHub.",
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
    "Die Gerätekennung ist unbekannt oder widersprüchlich.",
    "Unknown or conflicting device identifiers.",
  ],
  unavailable: [
    "Für dieses Modell ist noch keine Installation verfügbar.",
    "Installation is not yet available for this model.",
  ],
  changed: ["Gerät oder Slot hat sich geändert.", "Device or slot changed."],
  reply: [
    "Fastboot hat keine eindeutige Antwort geliefert. Prüfe das Menü am Telefon.",
    "Ambiguous Fastboot reply. Check the phone menu.",
  ],
  download: ["System herunterladen", "Downloading system"],
  extract: [
    "Image entpacken",
    "Extracting image",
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
  const { mode } = s;
  if (mode !== "error" && mode !== "done") {
    logResize.disconnect();
    logBox = null;
  }
  document.documentElement.lang = tr("de", "en");
  languageSelect.querySelector("span").textContent = languages.find(l => l.id === (de ? "de" : "en")).label;
  for (const option of languageOptions) option.setAttribute("aria-checked", String(option.dataset.language === (de ? "de" : "en")));
  languageSelect.disabled = mode === "busy";
  languageSelect.setAttribute("aria-label", tr("Sprache", "Language") + ": " + languageSelect.textContent);
  if (mode === "busy") closeLanguage();
  $("nav").setAttribute("aria-label", tr("Installation", "Installation steps"));
  $("main").scrollTop = 0;
  for (const el of ["nav", "section", "footer"]) $(el).replaceChildren();
  const i =
    mode === "done"
      ? 3
      : mode === "ready" || s.op === "install" || s.partial
        ? 2
        : mode === "releases" || ["prepare", "releases"].includes(s.op)
          ? 1
          : 0;
  tr(
    ["Gerät verbinden", "Version wählen", "Installieren", "Fertig"],
    ["Connect device", "Select version", "Install", "Done"],
  ).forEach((v, n) => {
    const step = add(
      "nav",
      "span",
      v,
      n < i ? "passed" : n === i ? "active" : "",
    );
    step.dataset.step = n + 1;
    if (n === i) step.setAttribute("aria-current", "step");
  });
  const title = (text) => add("section", "h1", text);
  const back = () => button(tr("Zurück", "Back"), () => call("scan"), "back");
  if (mode === "connect") {
    title(tr("Telefon verbinden", "Connect your phone"));
    line(
      tr(
        "Schliesse ein einziges Telefon per USB an. Aktiviere unter Android USB-Debugging und bestätige den Zugriff am Telefon.",
        "Connect just one phone via USB. Enable USB debugging in Android and allow access on the phone.",
      ),
    );
    line(
      tr(
        "In Fastboot prüft der Installer die Produktkennung.",
        "In Fastboot, the installer checks the product identifier.",
      ),
    );
    line(
      tr(
        "Alpha für OnePlus 6 und Pixel 3a (kein 6T oder XL). Sichere deine Daten extern und halte ein Wiederherstellungsimage bereit.",
        "Alpha for OnePlus 6 and Pixel 3a (no 6T or XL). Back up your data externally and keep a recovery image ready.",
      ),
      "warn",
    );
    button(tr("Modelle", "Models"), () => call("profiles"), "refresh models");
    button(tr("Gerät erkennen", "Detect device"), () => call("scan"));
  } else if (mode === "profiles" || mode === "choose") {
    const choose = mode === "choose";
    title(
      choose
        ? tr("Modell wählen", "Select model")
        : tr("Gerätemodelle", "Device profiles"),
    );
    line(
      choose
        ? tr(
            "Fastboot · " +
              s.platform.toUpperCase() +
              " · Prüfe das Modell am Telefon.",
            "Fastboot · " +
              s.platform.toUpperCase() +
              " · Verify the physical model.",
          )
        : tr(
            "Für die vorgemerkten Modelle ist noch kein Flash-Paket freigegeben.",
            "Models marked as planned have no approved installation package yet.",
          ),
    );
    const list = add("section", "div", "", "profiles");
    for (const p of s.profiles) {
      const row = document.createElement(choose ? "button" : "div");
      const name = document.createElement("span");
      name.textContent = p.name;
      const detail = document.createElement("small");
      detail.textContent = p.codename + " · " + p.platform;
      name.append(detail);
      const state = document.createElement("span");
      state.textContent = p.available ? "Alpha" : tr("Vorgemerkt", "Planned");
      if (p.available) state.className = "available";
      row.append(name, state);
      if (choose) row.onclick = () => call("select", { codename: p.codename });
      list.append(row);
    }
    button(tr("Zurück", "Back"), () => render({ mode: "connect" }), "back");
  } else if (mode === "unavailable") {
    title(s.profile.name);
    line(s.profile.codename + " · " + s.profile.platform);
    line(
      tr(
        "Für dieses Modell fehlt noch ein freigegebenes Flash-Paket mit passender Startsoftware. Das Telefon bleibt unverändert.",
        "This model still needs an approved installation package and compatible boot software. Your phone has not been changed.",
      ),
    );
    button(tr("Zurück", "Back"), () => render({ mode: "connect" }), "back");
  } else if (mode === "adb") {
    title(s.profile.name);
    line(
      tr(
        "Über Android erkannt. Starte ins Fastboot-Menü und klicke dort erneut auf «Gerät erkennen».",
        "Detected via Android. Reboot to Fastboot and select Detect device again.",
      ),
    );
    button(tr("In Fastboot starten", "Reboot to Fastboot"), () => call("adb"));
  } else if (mode === "fastboot") {
    const name = s.profile.name;
    title(name);
    line(
      s.identified
        ? tr("Erkannt über ", "Detected via ") +
            (s.source === "adb" ? "ADB" : "Fastboot") +
            " · " +
            s.profile.codename
        : tr(
            "Modell manuell gewählt. Prüfe das Gerät.",
            "Model selected manually. Check your phone.",
          ),
    );
    const excluded =
      s.profile.codename === "sargo" ? "Pixel 3a XL" : "OnePlus 6T";
    line(
      tr(
        "Gib «" + name + "» ein. Das " + excluded + " wird nicht unterstützt.",
        "Type “" + name + "”. The " + excluded + " is unsupported.",
      ),
    );
    const model = field(name);
    model.value = s.model ?? "";
    const boot = box(
      tr(
        "U-Boot installieren (Erstinstallation)",
        "Install U-Boot (first installation)",
      ),
      s.boot ?? true,
    );
    boot.onchange = () => (s.boot = boot.checked);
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
    model.oninput = () => {
      s.model = model.value;
      next.disabled = model.value !== name;
    };
    model.oninput();
  } else if (mode === "releases") {
    title(tr("Version wählen", "Select version"));
    line(
      tr(
        "Welche Version möchtest du auf dem " +
          s.profile.name +
          " installieren?",
        "Which version would you like to install on your " +
          s.profile.name +
          "?",
      ),
    );
    const select = add("section", "select", "");
    select.setAttribute("aria-label", tr("Version wählen", "Select version"));
    for (const [i, v] of s.versions.entries()) {
      const label = v.tag
        .replace(/^oneplus6-preview-/, "Preview ")
        .replace(/^oneplus6-stable-/, "Stable ");
      select.add(
        new Option(
          label + (i === 0 ? tr(" · Empfohlen", " · Recommended") : ""),
          v.tag,
        ),
      );
    }
    select.value = s.choice ?? s.versions[0].tag;
    add("section", "div", "", "meta");
    const date = add(".meta", "time", "");
    const refresh = add(
      ".meta",
      "button",
      tr("Aktualisieren", "Refresh"),
      "refresh",
    );
    refresh.onclick = () =>
      call("releases", { model: s.profile.name, boot: s.boot });
    add("section", "strong", tr("Neu in dieser Version", "What's new"));
    const notes = add("section", "div", "", "notes");
    notes.tabIndex = 0;
    select.onchange = () => {
      s.choice = select.value;
      const version = s.versions[select.selectedIndex];
      const published = new Date(version.published);
      date.dateTime = published.toISOString();
      date.textContent = published.toLocaleDateString(tr("de-CH", "en-GB"), {
        dateStyle: "long",
      });
      const blocks = version.notes.split(/^## (Deutsch|English)\s*$/m);
      const index = blocks.indexOf(tr("Deutsch", "English"));
      const local = index > 0 ? blocks[index + 1] : version.notes;
      const changes = local.split(/^### (?:Änderungen|Changes)\s*$/im);
      notes.textContent =
        (changes[1] || local)
          .trim()
          .replace(/^#{1,6} /gm, "")
          .replace(/^- /gm, "• ") ||
        tr("Keine Versionshinweise vorhanden.", "No release notes available.");
      notes.scrollTop = 0;
    };
    select.onchange();
    const data = { model: s.profile.name, boot: s.boot };
    back();
    button(tr("Weiter", "Next"), () =>
      call("prepare", { ...data, de, tag: select.value }),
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
    line(s.profile.name + " · " + s.tag.replace(/^oneplus6-/, ""));
    line(
      tr(
        "Alle Daten auf dem Telefon werden gelöscht. Prüfe das Modell und das Fastboot-Menü.",
        "All data on the phone will be erased. Check the model and the Fastboot menu.",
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
    const spinner = add("section", "img", "", "spinner");
    spinner.src = "transition-spinner.svg";
    spinner.alt = "";
    title(
      s.op === "releases"
        ? tr("Versionen von GitHub laden …", "Loading GitHub releases …")
        : s.op === "unlock"
          ? tr("Am Telefon bestätigen", "Confirm on phone")
          : tr("Gerät wird geprüft …", "Checking phone …"),
    );
    add("section", "progress", "").max = 100;
    line(
      s.op === "prepare"
        ? tr(
            "Lass das USB-Kabel angeschlossen. Der Download kann mehrere Minuten dauern.",
            "Keep the USB cable connected. The download may take several minutes.",
          )
        : tr(
            "Lass das USB-Kabel angeschlossen.",
            "Keep the USB cable connected.",
          ),
    );
  } else if (mode === "done") {
    title(tr("Telefon startet neu", "Phone restarting"));
    line(
      tr(
        "Fastboot hat den Schreibvorgang bestätigt. Beim ersten Start kann das Telefon nochmals neu starten. Warte, bis die Einrichtung erscheint.",
        "Fastboot confirmed the write. The phone may reboot again during first startup. Wait for setup to appear.",
      ),
    );
    button(tr("Beenden", "Quit"), () => window.close());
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
  if (logBox) attachLog(mode === "error" || !logBox.hidden);
}

function attachLog(open) {
  const toggle = add("section", "button", "", "log-toggle");
  toggle.setAttribute("aria-controls", "flash-output");
  $("section").append(logBox);
  function expand(show) {
    toggle.setAttribute("aria-expanded", String(show));
    toggle.textContent = show ? tr("Details ausblenden", "Hide details") : tr("Details anzeigen", "Show details");
    logBox.hidden = !show;
    if (show) {
      // The window can shrink before ResizeObserver delivers its first entry.
      logHeight = logBox.clientHeight;
      logBox.scrollTop = logBox.scrollHeight;
    }
  }
  toggle.onclick = () => expand(logBox.hidden);
  expand(open);
}
let logBox = null;
let logHeight = 0;
function shouldFollowLog() {
  // Output can arrive between layout and the resize notification.
  const previous = logHeight;
  logHeight = logBox.clientHeight;
  return logBox.scrollHeight - logBox.scrollTop - Math.max(previous, logHeight) < 4;
}
const logResize = new ResizeObserver(() => {
  if (logBox && !logBox.hidden && shouldFollowLog())
    logBox.scrollTop = logBox.scrollHeight;
});
window.installer.output((text) => {
  if (!logBox) return;
  const follow = !logBox.hidden && shouldFollowLog();
  logBox.append(document.createTextNode(text + "\n"));
  if (logBox.childNodes.length > 1000) logBox.firstChild.remove();
  if (follow) logBox.scrollTop = logBox.scrollHeight;
});
window.installer.progress((key, n) => {
  if (key === "system" && !logBox) {
    logBox = document.createElement("pre");
    logBox.id = "flash-output";
    logBox.className = "flash-log";
    attachLog(false);
    logHeight = logBox.clientHeight;
    logResize.observe(logBox);
    logBox.tabIndex = 0;
    logBox.setAttribute("role", "log");
    logBox.setAttribute("aria-label", tr("Installationsprotokoll", "Installation log"));
  }
  $("h1").textContent = tr(...messages[key]);
  $("progress").value = n;
});
render(current);

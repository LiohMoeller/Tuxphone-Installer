const $ = (q) => document.querySelector(q);
const { languages, resolveLocale, translate, errorText, versionLabel, progressHint } = installerI18n;
let systemLocale = resolveLocale(window.installer.locale || navigator.language);
let locale = systemLocale;
const tr = (key, params) => translate(locale, key, params);
let current = { mode: "connect" };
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
    const nextLocale = resolveLocale(language.id, systemLocale);
    if (locale !== nextLocale && current.mode === "fastboot") delete current.model;
    locale = nextLocale;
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
  document.documentElement.lang = locale;
  const languageId = locale.split("-")[0];
  languageSelect.querySelector("span").textContent = languages.find(l => l.id === languageId).label;
  for (const option of languageOptions) option.setAttribute("aria-checked", String(option.dataset.language === languageId));
  languageSelect.disabled = mode === "busy";
  languageSelect.setAttribute("aria-label", tr("language") + ": " + languageSelect.textContent);
  if (mode === "busy") closeLanguage();
  $("nav").setAttribute("aria-label", tr("steps"));
  $("main").dataset.mode = mode;
  $("section").scrollTop = 0;
  for (const el of ["nav", "section", "footer"]) $(el).replaceChildren();
  const i =
    mode === "done"
      ? 3
      : mode === "ready" || s.op === "install" || s.partial
        ? 2
        : mode === "releases" || ["prepare", "releases"].includes(s.op)
          ? 1
          : 0;
  [tr("connect"), tr("select"), tr("install"), tr("done")].forEach((v, n) => {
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
  const back = () => button(tr("back"), () => call("scan"), "back");
  if (mode === "connect") {
    title(tr("heading"));
    if (s.issue) {
      const message = line(tr(s.issue), "warn");
      message.setAttribute("role", "status");
    }
    line(
      tr("usb"),
    );
    line(
      tr("check"),
    );
    line(
      tr("alpha"),
      "warn",
    );
    button(tr("models"), () => call("profiles"), "refresh models");
    button(tr("detect"), () => call("scan"));
  } else if (mode === "profiles" || mode === "choose") {
    const choose = mode === "choose";
    title(
      choose
        ? tr("choose")
        : tr("profiles"),
    );
    line(
      choose
        ? tr("verify", { platform: s.platform.toUpperCase() })
        : tr("plannedInfo"),
    );
    const list = add("section", "div", "", "profiles");
    for (const p of s.profiles) {
      const row = document.createElement(choose ? "button" : "div");
      const name = document.createElement("span");
      name.textContent = p.name;
      const detail = document.createElement("small");
      detail.textContent = p.codename + " · " + p.platform;
      name.append(detail);
      if (p.fastbootKey) {
        const hint = document.createElement("small");
        hint.className = "fastboot-hint";
        hint.textContent = tr(p.fastbootKey === "up" ? "fastbootUp" : "fastbootDown");
        name.append(hint);
      }
      const state = document.createElement("span");
      state.textContent = p.available ? "Alpha" : tr("planned");
      if (p.available) state.className = "available";
      row.append(name, state);
      if (choose) row.onclick = () => call("select", { codename: p.codename });
      list.append(row);
    }
    button(tr("back"), () => render({ mode: "connect" }), "back");
  } else if (mode === "unavailable") {
    title(s.profile.name);
    line(s.profile.codename + " · " + s.profile.platform);
    line(
      tr("missing"),
    );
    button(tr("back"), () => render({ mode: "connect" }), "back");
  } else if (mode === "adb") {
    title(s.profile.name);
    line(
      tr("android"),
    );
    if (s.profile.codename === "sargo") line(tr("sargoFirmwareNotice"), "warn sargo-firmware-notice");
    button(tr("reboot"), () => call("adb"));
  } else if (mode === "fastboot") {
    const name = s.profile.name;
    title(name);
    line(
      s.identified
        ? tr("via") +
            (s.source === "adb" ? "ADB" : "Fastboot") +
            " · " +
            s.profile.codename
        : tr("manual"),
    );
    const excluded =
      s.profile.codename === "sargo" ? "Pixel 3a XL" : "OnePlus 6T";
    line(
      tr("typeModel", { name, excluded }),
    );
    if (s.profile.codename === "sargo") line(tr("sargoFirmwareNotice"), "warn sargo-firmware-notice");
    const model = field(name);
    model.value = s.model ?? "";
    const boot = box(
      tr("uboot"),
      s.boot ?? true,
    );
    boot.onchange = () => (s.boot = boot.checked);
    line(
      tr("skipBoot"),
    );
    back();
    const next = button(tr("select"), () =>
      call("releases", { model: model.value, boot: boot.checked }),
    );
    model.oninput = () => {
      s.model = model.value;
      next.disabled = model.value !== name;
    };
    model.oninput();
  } else if (mode === "releases") {
    title(tr("select"));
    line(
      tr("version", { name: s.profile.name }),
    );
    const select = add("section", "select", "");
    select.setAttribute("aria-label", tr("select"));
    for (const [i, v] of s.versions.entries()) {
      const label = versionLabel(locale, v.tag);
      select.add(
        new Option(
          label + (i === 0 ? tr("recommended") : ""),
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
      tr("refresh"),
      "refresh",
    );
    refresh.onclick = () =>
      call("releases", { model: s.profile.name, boot: s.boot });
    add("section", "strong", tr("news"));
    const notes = add("section", "div", "", "notes");
    notes.tabIndex = 0;
    select.onchange = () => {
      s.choice = select.value;
      const version = s.versions[select.selectedIndex];
      const published = new Date(version.published);
      date.dateTime = published.toISOString();
      date.textContent = published.toLocaleDateString(locale, {
        dateStyle: "long",
      });
      const blocks = version.notes.split(/^## (Deutsch|English)\s*$/m);
      const index = blocks.indexOf(locale.startsWith("de-") ? "Deutsch" : "English");
      const local = index > 0 ? blocks[index + 1] : version.notes;
      const changes = local.split(/^### (?:Änderungen|Changes)\s*$/im);
      notes.textContent =
        (changes[1] || local)
          .trim()
          .replace(/^#{1,6} /gm, "")
          .replace(/^- /gm, "• ") ||
        tr("noNotes");
      notes.scrollTop = 0;
    };
    select.onchange();
    const data = { model: s.profile.name, boot: s.boot };
    back();
    button(tr("next"), () =>
      call("prepare", { ...data, locale, tag: select.value }),
    );
  } else if (mode === "locked") {
    title(tr("locked"));
    line(
      tr("enable"),
    );
    line(
      tr("wipe"),
      "warn",
    );
    const confirm = field("UNLOCK");
    back();
    const unlock = button(
      tr("reviewUnlock"),
      () => call("unlock", { locale, confirm: confirm.value }),
      "danger",
    );
    unlock.disabled = true;
    confirm.oninput = () => (unlock.disabled = confirm.value !== "UNLOCK");
  } else if (mode === "unlocked") {
    title(tr("requested"));
    line(
      tr("follow"),
    );
    button(tr("again"), () => call("scan"));
  } else if (mode === "ready") {
    title(tr("confirm"));
    line(s.profile.name + " · " + s.tag.replace(/^oneplus6-/, ""));
    line(
      tr("eraseAll"),
      "warn",
    );
    const backup = box(
      tr("backup"),
    );
    const confirm = field(tr("typeFlash"));
    back();
    const go = button(
      tr("startInstall"),
      () =>
        call("install", { locale, backup: backup.checked, confirm: confirm.value }),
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
        ? tr("loading")
        : s.op === "unlock"
          ? tr("onPhone")
          : s.op === "adb"
            ? tr("fastbootStarting")
            : tr("checking"),
    );
    add("section", "progress", "").max = 100;
    const hint = line(progressHint(locale, s.op === "prepare" ? "download" : ""));
    hint.id = "progress-hint";
    hint.setAttribute("aria-live", "polite");
  } else if (mode === "done") {
    title(tr("restarting"));
    line(
      tr("success"),
    );
    button(tr("quit"), () => window.close());
  } else {
    title(tr("stopped"));
    if (s.partial)
      line(
        tr("partial"),
        "warn",
      );
    line(
      errorText(locale, s.reason),
    );
    if (s.retryPrepare) {
      button(tr("again"), () => call("scan"), "secondary");
      button(tr("tryAgain"), () => call("prepare", { ...s.retryPrepare, locale }));
    } else {
      button(tr("again"), () => call("scan"));
    }
  }
  if (logBox) {
    logBox.setAttribute("aria-label", tr("log"));
    attachLog(mode === "error" || !logBox.hidden);
  }
}

function attachLog(open) {
  const toggle = add("section", "button", "", "log-toggle");
  toggle.setAttribute("aria-controls", "flash-output");
  $("section").append(logBox);
  function expand(show) {
    toggle.setAttribute("aria-expanded", String(show));
    toggle.textContent = show ? tr("hide") : tr("show");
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
window.installer.progress((key, n, params) => {
  if (current.mode !== "busy") return;
  if (key === "system" && !logBox) {
    logBox = document.createElement("pre");
    logBox.id = "flash-output";
    logBox.className = "flash-log";
    attachLog(false);
    logHeight = logBox.clientHeight;
    logResize.observe(logBox);
    logBox.tabIndex = 0;
    logBox.setAttribute("role", "log");
    logBox.setAttribute("aria-label", tr("log"));
  }
  $("h1").textContent = tr(key);
  $("progress").value = n;
  const hint = $("#progress-hint");
  const message = progressHint(locale, key, params);
  if (hint && hint.textContent !== message) hint.textContent = message;
});
render(current);

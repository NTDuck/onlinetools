/* Web Toolbox — hash router + tool registry. All tools run client-side. */
"use strict";

/* ---------- shared helpers ---------- */

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "checked") el.checked = v;
    else if (k === "value") el.value = v;
    else el.setAttribute(k, v);
  }
  for (const child of children) {
    if (child == null) continue;
    el.append(child.nodeType ? child : document.createTextNode(child));
  }
  return el;
}

function field(labelText, control) {
  const label = h("label", {}, labelText);
  const wrap = h("div", { class: "field" }, label, control);
  if (control.id) label.htmlFor = control.id;
  return wrap;
}

function labeledCheck(text, checked) {
  const box = h("input", { type: "checkbox", checked });
  return { box, label: h("label", { class: "check" }, box, text) };
}

function outputBlock(titleText) {
  const status = h("p", { class: "status", "aria-live": "polite" });
  const out = h("textarea", { readonly: "", "aria-label": titleText });
  const copy = copyButton(out, status);
  const block = h(
    "section",
    { class: "output-block" },
    h("div", { class: "output-head" }, h("h2", {}, titleText), copy),
    out,
    status
  );
  return { block, out, status, copy };
}

function setFlash(status, text, kind) {
  status.textContent = text;
  status.className = "status" + (kind ? " " + kind : "");
  if (text) setTimeout(() => { if (status.textContent === text) status.textContent = ""; }, 2500);
}

function copyButton(out, status) {
  const btn = h("button", { type: "button" }, "Copy");
  btn.addEventListener("click", async () => {
    if (!out.value) { setFlash(status, "Nothing to copy.", "err"); return; }
    try {
      await navigator.clipboard.writeText(out.value);
    } catch {
      out.select();
      document.execCommand("copy");
      out.setSelectionRange(0, 0);
    }
    setFlash(status, "Copied!", "ok");
    btn.classList.add("copied");
    setTimeout(() => btn.classList.remove("copied"), 1000);
  });
  return btn;
}

/* ---------- tool implementations ---------- */

function findReplace(el) {
  const input = h("textarea", { id: "fr-input", placeholder: "Paste your text here…" });
  const find = h("input", { id: "fr-find", type: "text", placeholder: "Text or pattern to find" });
  const replace = h("input", { id: "fr-replace", type: "text", placeholder: "Replacement" });
  const { box: caseBox, label: caseLabel } = labeledCheck("Case-sensitive", false);
  const { box: regexBox, label: regexLabel } = labeledCheck("Regular expression", false);
  const { block, out, status } = outputBlock("Result");

  function run() {
    if (!find.value) { out.value = input.value; return; }
    try {
      const flags = "g" + (caseBox.checked ? "" : "i");
      const pattern = regexBox.checked ? find.value : find.value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      out.value = input.value.replace(new RegExp(pattern, flags), replace.value);
    } catch (err) {
      out.value = "";
      setFlash(status, "Invalid pattern: " + err.message, "err");
    }
  }

  for (const c of [input, find, replace, caseBox, regexBox]) c.addEventListener(c.type === "checkbox" ? "change" : "input", run);

  el.append(
    field("Your text", input),
    h("div", { class: "controls" },
      field("Find", find),
      field("Replace with", replace)
    ),
    h("fieldset", { class: "options" },
      h("legend", {}, "Options"),
      caseLabel,
      regexLabel
    ),
    block
  );
  run();
}

function base64Tool(el) {
  const input = h("textarea", { id: "b64-input", placeholder: "Type or paste text…" });
  const { block, out, status } = outputBlock("Result");

  function convert(encode) {
    try {
      if (encode) {
        out.value = btoa(String.fromCharCode(...new TextEncoder().encode(input.value)));
      } else {
        const bytes = Uint8Array.from(atob(input.value.trim()), (c) => c.charCodeAt(0));
        out.value = new TextDecoder().decode(bytes);
      }
      setFlash(status, encode ? "Encoded." : "Decoded.", "ok");
    } catch {
      out.value = "";
      setFlash(status, "Not valid Base64.", "err");
    }
  }

  const enc = h("button", { type: "button", class: "primary" }, "Encode");
  const dec = h("button", { type: "button" }, "Decode");
  enc.addEventListener("click", () => convert(true));
  dec.addEventListener("click", () => convert(false));

  el.append(
    field("Text", input),
    h("div", { class: "controls" }, enc, dec),
    block
  );
}

function sortList(el) {
  const input = h("textarea", { id: "sort-input", placeholder: "One item per line…" });
  const asc = h("input", { type: "radio", name: "sort-dir", id: "sort-asc", checked: "" });
  const desc = h("input", { type: "radio", name: "sort-dir", id: "sort-desc" });
  const { box: ciBox, label: ciLabel } = labeledCheck("Case-insensitive", true);
  const { box: dupeBox, label: dupeLabel } = labeledCheck("Remove duplicates", false);
  const { block, out, status } = outputBlock("Sorted list");

  function run() {
    let lines = input.value.split("\n");
    if (dupeBox.checked) lines = [...new Set(lines)];
    const dir = desc.checked ? -1 : 1;
    lines.sort((a, b) => {
      const x = ciBox.checked ? a.toLowerCase() : a;
      const y = ciBox.checked ? b.toLowerCase() : b;
      return x < y ? -dir : x > y ? dir : 0;
    });
    out.value = lines.join("\n");
  }

  input.addEventListener("input", run);
  for (const c of [asc, desc, ciBox, dupeBox]) c.addEventListener("change", run);

  el.append(
    field("List (one item per line)", input),
    h("fieldset", { class: "options" },
      h("legend", {}, "Options"),
      h("label", { class: "check", htmlFor: "sort-asc" }, asc, "Ascending"),
      h("label", { class: "check", htmlFor: "sort-desc" }, desc, "Descending"),
      ciLabel,
      dupeLabel,
      (() => { const btn = h("button", { type: "button", class: "primary" }, "Sort"); btn.addEventListener("click", () => { run(); setFlash(status, "Sorted.", "ok"); }); return btn; })()
    ),
    block
  );
  run();
}

function jsonPrettify(el) {
  const input = h("textarea", { id: "json-input", placeholder: '{"paste":"json here"}' });
  const indent = h("select", { id: "json-indent" },
    h("option", { value: "2" }, "2 spaces"),
    h("option", { value: "4" }, "4 spaces"),
    h("option", { value: "tab" }, "Tabs")
  );
  const { block, out, status } = outputBlock("Result");

  function convert(prettify) {
    try {
      const data = JSON.parse(input.value);
      const pad = indent.value === "tab" ? "\t" : Number(indent.value);
      out.value = JSON.stringify(data, null, prettify ? pad : 0);
      setFlash(status, prettify ? "Prettified." : "Minified.", "ok");
    } catch (err) {
      out.value = "";
      setFlash(status, "Invalid JSON: " + err.message, "err");
    }
  }

  const pretty = h("button", { type: "button", class: "primary" }, "Prettify");
  const minify = h("button", { type: "button" }, "Minify");
  pretty.addEventListener("click", () => convert(true));
  minify.addEventListener("click", () => convert(false));

  el.append(
    field("JSON", input),
    h("div", { class: "controls" }, pretty, minify, field("Indent", indent)),
    block
  );
}

function csvToJson(el) {
  const input = h("textarea", { id: "csv-input", placeholder: "name,age\nAda,36\nGrace,45" });
  const delim = h("select", { id: "csv-delim" },
    h("option", { value: "," }, "Comma"),
    h("option", { value: ";" }, "Semicolon"),
    h("option", { value: "\t" }, "Tab")
  );
  const { box: headerBox, label: headerLabel } = labeledCheck("First row is header", true);
  const { block, out, status } = outputBlock("JSON");

  // Character-by-character CSV parse: quotes may wrap fields containing
  // delimiters or newlines, and "" inside quotes is a literal quote.
  function parseCsv(text, d) {
    const rows = [[]];
    let cell = "";
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"') {
          if (text[i + 1] === '"') { cell += '"'; i++; }
          else quoted = false;
        } else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === d) { rows[rows.length - 1].push(cell); cell = ""; }
      else if (c === "\n") { rows[rows.length - 1].push(cell); rows.push([]); cell = ""; }
      else if (c !== "\r") cell += c;
    }
    rows[rows.length - 1].push(cell);
    if (rows.length === 1 && rows[0].length === 1 && rows[0][0] === "") return [];
    return rows;
  }

  function run() {
    const rows = parseCsv(input.value.replace(/\r\n?/g, "\n"), delim.value);
    if (!rows.length) { out.value = "[]"; return; }
    let json;
    if (headerBox.checked) {
      const [head, ...body] = rows;
      json = body.map((r) => Object.fromEntries(head.map((key, i) => [key, r[i] ?? ""])));
    } else {
      json = rows;
    }
    out.value = JSON.stringify(json, null, 2);
    setFlash(status, rows.length + " row(s) converted.", "ok");
  }

  input.addEventListener("input", run);
  delim.addEventListener("change", run);
  headerBox.addEventListener("change", run);

  el.append(
    field("CSV", input),
    h("div", { class: "controls" }, field("Delimiter", delim), headerLabel),
    block
  );
  run();
}

function passwordGenerator(el) {
  const SETS = {
    Upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    Lower: "abcdefghijklmnopqrstuvwxyz",
    Digits: "0123456789",
    Symbols: "!@#$%^&*()-_=+[]{};:,.<>?"
  };
  const AMBIGUOUS = "Il1O0";

  const len = h("input", { type: "range", id: "pw-len", min: "8", max: "64", value: "16" });
  const lenVal = h("span", { class: "slider-value" }, "16");
  const checks = Object.keys(SETS).map((name) => labeledCheck(name, true));
  const { box: noAmbig, label: ambigLabel } = labeledCheck("Exclude ambiguous characters (Il1O0)", false);
  const { block, out, status } = outputBlock("Password");

  function generate() {
    let pool = "";
    checks.forEach(({ box }, i) => { if (box.checked) pool += SETS[Object.keys(SETS)[i]]; });
    if (noAmbig.checked) pool = [...pool].filter((c) => !AMBIGUOUS.includes(c)).join("");
    if (!pool) { out.value = ""; setFlash(status, "Select at least one character set.", "err"); return; }
    const bytes = crypto.getRandomValues(new Uint32Array(Number(len.value)));
    out.value = [...bytes].map((b) => pool[b % pool.length]).join("");
  }

  len.addEventListener("input", () => { lenVal.textContent = len.value; generate(); });
  for (const { box } of checks) box.addEventListener("change", generate);
  noAmbig.addEventListener("change", generate);

  const gen = h("button", { type: "button", class: "primary" }, "Regenerate");
  gen.addEventListener("click", generate);

  el.append(
    h("div", { class: "field" },
      h("label", { htmlFor: "pw-len" }, "Length"),
      h("div", { class: "slider-row" }, len, lenVal)
    ),
    h("fieldset", { class: "options" },
      h("legend", {}, "Character sets"),
      ...checks.map((c) => c.label),
      ambigLabel,
      gen
    ),
    block
  );
  generate();
}

function baseConverter(el) {
  const BASES = [2, 8, 10, 16];
  const value = h("input", { type: "text", id: "base-value", placeholder: "e.g. 255 or -ff", autocomplete: "off", spellcheck: "false" });
  const fromBase = h("select", { id: "base-from" }, ...BASES.map((b) => h("option", { value: String(b) }, "Base " + b)));
  fromBase.value = "10";
  const cells = new Map(BASES.map((b) => [b, h("div", { class: "base-cell" }, h("span", { class: "base-name" }, "Base " + b))]));

  function showError(msg) {
    cells.get(10).textContent = msg;
  }

  function run() {
    for (const b of BASES) cells.get(b).textContent = "";
    const text = value.value.trim().replace(/^([-+]?)0[xX]/, "$1");
    if (!text) return;
    const m = /^([+-]?)([0-9a-zA-Z]+)$/.exec(text);
    if (!m) { showError("Not a valid number."); return; }
    const base = Number(fromBase.value);
    const digits = [...m[2].toLowerCase()].map((ch) => parseInt(ch, 36));
    if (digits.some((d) => Number.isNaN(d) || d >= base)) {
      showError("Contains digits invalid in base " + base + ".");
      return;
    }
    // Horner's method; refuse values that would lose float precision.
    let n = 0;
    for (const d of digits) {
      n = n * base + d;
      if (!Number.isSafeInteger(n)) { showError("Value is too large to convert exactly."); return; }
    }
    if (m[1] === "-") n = -n;
    for (const b of BASES) {
      const s = n.toString(b);
      cells.get(b).textContent = b === 10 ? s : s.toUpperCase();
    }
  }

  value.addEventListener("input", run);
  fromBase.addEventListener("change", run);

  el.append(
    h("div", { class: "controls" },
      h("div", { class: "field", style: "flex:1" }, h("label", { htmlFor: "base-value" }, "Number"), value),
      field("Input base", fromBase)
    ),
    h("div", { class: "base-results" }, ...cells.values())
  );
  value.value = "255";
  run();
}

function imageToBase64(el) {
  const fileInput = h("input", { type: "file", accept: "image/*", id: "img-file", style: "display:none" });
  const zone = h("div", { class: "dropzone", role: "button", tabindex: "0", "aria-label": "Choose an image or drop it here" }, "Drop an image here, or click to choose a file");
  const preview = h("img", { class: "preview", alt: "Selected image preview", hidden: "" });
  const meta = h("p", { class: "output-meta" });
  const { block, out, status } = outputBlock("Data URI");

  function load(file) {
    if (!file || !file.type.startsWith("image/")) { setFlash(status, "Please choose an image file.", "err"); return; }
    const reader = new FileReader();
    reader.onload = () => {
      out.value = reader.result;
      preview.src = reader.result;
      preview.hidden = false;
      const img = new Image();
      img.onload = () => {
        meta.textContent = file.name + " · " + (file.size / 1024).toFixed(1) + " KB · " + img.naturalWidth + "×" + img.naturalHeight + " px";
      };
      img.src = reader.result;
      setFlash(status, "Converted.", "ok");
    };
    reader.onerror = () => setFlash(status, "Could not read that file.", "err");
    reader.readAsDataURL(file);
  }

  zone.addEventListener("click", () => fileInput.click());
  zone.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); } });
  fileInput.addEventListener("change", () => load(fileInput.files[0]));
  zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("dragover"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("dragover"));
  zone.addEventListener("drop", (e) => {
    e.preventDefault();
    zone.classList.remove("dragover");
    load(e.dataTransfer.files[0]);
  });

  el.append(
    field("Image", h("div", {}, zone, fileInput)),
    preview,
    meta,
    block
  );
}

/* ---------- registry + router ---------- */

const TOOLS = [
  { id: "find-replace", name: "Find & Replace Text", glyph: "🔍", blurb: "Search a block of text and replace every match, in plain or regex mode.", render: findReplace },
  { id: "base64", name: "Base64 Encode / Decode", glyph: "🔁", blurb: "Convert text to and from Base64, safe for any Unicode input.", render: base64Tool },
  { id: "sort-list", name: "Sort List", glyph: "🔤", blurb: "Sort lines alphabetically, optionally ignoring case or dropping duplicates.", render: sortList },
  { id: "json-prettify", name: "JSON Prettify & Minify", glyph: "{ }", blurb: "Format JSON with your preferred indentation, or strip it down to one line.", render: jsonPrettify },
  { id: "csv-to-json", name: "CSV to JSON", glyph: "📊", blurb: "Turn CSV data into a JSON array, with quoted fields handled correctly.", render: csvToJson },
  { id: "password-generator", name: "Random Password", glyph: "🔑", blurb: "Generate strong passwords locally using your browser's secure random source.", render: passwordGenerator },
  { id: "base-converter", name: "Number Base Converter", glyph: "010", blurb: "See one number at once in binary, octal, decimal, and hexadecimal.", render: baseConverter },
  { id: "image-to-base64", name: "Image to Base64", glyph: "🖼", blurb: "Convert an image file into a Base64 data URI you can embed anywhere.", render: imageToBase64 },
];

const TINTS = ["#eef4fb", "#fdeeea", "#eefaf1", "#f5f0fb", "#fdf6e7", "#eaf6f8", "#fbeef5", "#f0f2f6"];

function landing() {
  const main = document.getElementById("app");
  main.replaceChildren(
    h("div", { class: "container" },
      h("nav", { class: "quick-links", "aria-label": "Quick links" },
        ...TOOLS.map((t) => h("a", { class: "quick-link", href: "#/" + t.id }, t.name))
      ),
      h("h2", { class: "section-title" }, "All tools"),
      h("section", { class: "tool-grid", "aria-label": "Tools" },
        ...TOOLS.map((t, i) =>
          h("a", { class: "tool-card", href: "#/" + t.id, "data-name": (t.name + " " + t.blurb).toLowerCase() },
            h("span", { class: "glyph", "aria-hidden": "true", style: "background:" + TINTS[i % TINTS.length] }, t.glyph),
            h("h2", {}, t.name),
            h("p", {}, t.blurb),
            h("span", { class: "open-link", "aria-hidden": "true" }, "Open →")
          )
        )
      ),
      h("div", { class: "no-match", hidden: "" }, "No tools match your search. Try a different word."),
      h("section", { class: "features", "aria-label": "Why Web Toolbox" },
        h("div", { class: "feature" },
          h("span", { class: "feature-emoji", "aria-hidden": "true" }, "🔒"),
          h("h2", {}, "Private by design"),
          h("p", {}, "Your data never leaves your device — there is no server to upload it to.")
        ),
        h("div", { class: "feature" },
          h("span", { class: "feature-emoji", "aria-hidden": "true" }, "🚪"),
          h("h2", {}, "No sign-up"),
          h("p", {}, "No accounts, no email, no tracking. Open the page and start working.")
        ),
        h("div", { class: "feature" },
          h("span", { class: "feature-emoji", "aria-hidden": "true" }, "🔌"),
          h("h2", {}, "Works offline"),
          h("p", {}, "Once the page is loaded, the tools keep running even without a connection.")
        )
      )
    )
  );
  bindSearch();
}

function bindSearch() {
  const input = document.getElementById("tool-search");
  if (!input || input.dataset.bound) return;
  input.dataset.bound = "1";
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    let visible = 0;
    document.querySelectorAll(".tool-card").forEach((card) => {
      const show = !q || card.dataset.name.includes(q);
      card.hidden = !show;
      if (show) visible++;
    });
    const none = document.querySelector(".no-match");
    if (none) none.hidden = visible > 0;
  });
}

function notFound(id) {
  document.getElementById("app").replaceChildren(
    h("div", { class: "not-found" },
      h("h1", {}, "Tool not found"),
      h("p", {}, 'No tool matches "' + id + '".'),
      h("p", {}, h("a", { href: "#/" }, "← Back to all tools"))
    )
  );
}

function renderTool(tool) {
  const inputs = h("div", { class: "tool-inputs" });
  const page = h("div", { class: "tool-page" },
    h("a", { class: "back-link", href: "#/" }, "← All tools"),
    h("h1", {}, tool.name),
    h("p", { class: "tool-desc" }, tool.blurb),
    h("div", { class: "tool-cols" }, inputs)
  );
  tool.render(inputs);
  // Lift the output block out of the inputs wrapper so the grid can place
  // input (left) and output (right) side by side on wide screens.
  for (const block of inputs.querySelectorAll(":scope > .output-block")) {
    page.querySelector(".tool-cols").append(block);
  }
  document.getElementById("app").replaceChildren(page);
  document.title = tool.name + " — Web Toolbox";
}

function fillFooterTools() {
  const list = document.getElementById("footer-tools");
  if (!list) return;
  for (const t of TOOLS) {
    const li = document.createElement("li");
    li.append(Object.assign(document.createElement("a"), { href: "#/" + t.id, textContent: t.name }));
    list.append(li);
  }
}

function route() {
  const id = location.hash.replace(/^#\/?/, "").split("?")[0];
  document.body.classList.toggle("home", !id);
  document.title = "Web Toolbox — Free tools that run entirely in your browser";
  if (!id) { landing(); return; }
  const tool = TOOLS.find((t) => t.id === id);
  if (tool) renderTool(tool);
  else notFound(id);
}

fillFooterTools();
window.addEventListener("hashchange", route);
route();

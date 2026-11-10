(() => {
  const $ = (id) => document.getElementById(id);

  const state = {
    engines: [],
    engine: "auto",
    file: null,
    jobId: null,
    es: null,
    polling: null,
  };

  const LUA_KW = /\b(local|function|end|if|then|else|elseif|for|while|do|repeat|until|return|and|or|not|in|break|nil|true|false)\b/g;
  const GLOBS = /\b(game|workspace|script|shared|_G|getgenv|loadstring|print|warn|error|pcall|task|wait)\b/g;

  function escapeHtml(s) {
    return s.replace(/[&<>]/g, (c) => ({ "&": "&", "<": "<", ">": ">" }[c]));
  }

  function highlightLua(src) {
    let out = escapeHtml(src.slice(0, 220000));
    out = out.replace(/(--[^\n]*)/g, "\u0001$1\u0002");
    out = out.replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/g, '<span class="tok-str">$1</span>');
    out = out.replace(/\b(\d+\.?\d*(?:e[+-]?\d+)?)\b/gi, '<span class="tok-num">$1</span>');
    out = out.replace(LUA_KW, '<span class="tok-kw">$1</span>');
    out = out.replace(GLOBS, '<span class="tok-glob">$1</span>');
    out = out.replace(/\b([A-Za-z_]\w*)(?=\s*\()/g, '<span class="tok-fn">$1</span>');
    out = out.replace(/\u0001([\s\S]*?)\u0002/g, (_, c) => '<span class="tok-com">' + c.replace(/<[^>]+>/g, "") + "</span>");
    return out;
  }

  async function init() {
    const [engRes, statsRes] = await Promise.all([fetch("/api/engines").then((r) => r.json()).catch(() => null), fetch("/api/stats").then((r) => r.json()).catch(() => null)]);
    if (engRes) {
      state.engines = [{ id: "auto", label: "Auto-detect", heavy: false }, ...engRes.engines];
      $("maxSize").textContent = Math.round(engRes.limits.maxBytes / 1048576);
    } else {
      state.engines = [{ id: "auto", label: "Auto-detect" }];
    }
    renderChips();
    renderEngineCards();
    if (statsRes) countUp($("statJobs"), statsRes.total);
    initReveals();
    initNav();
    initTabs();
    initModeSwitch();
    initDropzone();
    initRun();
    bindNavCtas();
    setInterval(refreshJobCount, 30000);
  }

  function renderChips() {
    const wrap = $("epChips");
    wrap.innerHTML = "";
    for (const e of state.engines) {
      const chip = document.createElement("button");
      chip.className = "chip" + (e.id === state.engine ? " active" : "");
      chip.textContent = e.label + (e.heavy ? " ⚙" : "");
      chip.onclick = () => {
        state.engine = e.id;
        wrap.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
      };
      wrap.appendChild(chip);
    }
  }

  function renderEngineCards() {
    const info = {
      luraph: ["Full devirtualization: CFG + SSA lifting, live constant decryption, anti-tamper bypass. Fast mode = sandbox trace."],
      prometheus: ["In-process AST pipeline: wrap unwrap → constant folding → string decrypt → control-flow lifting → renaming."],
      moonsec: ["Constant pool + string extraction, endpoint/remote discovery, embedded Lua 5.1 bytecode recovery + decompile."],
      f77: ["Peels LZW+base36 layers, recovers XOR keys, deserializes bytecode, lifts instructions and decompiles to Lua."],
      luaobfuscator: ["Handles luaobfuscator.com chaotic good/evil families: VM reconstruction + opcode lifting."],
      moonveil: ["Static strings + luau structured decompile without executor. Discord bot supports the full two-phase trace flow."],
      tsb: ["TSB / buffer-VM static recovery: cracks the lxm XOR decoder, dumps decoded blobs + string pool."],
      clyde: ["Static deobfuscator for Clyde Protection Luau scripts: CFG rebuild, symbolic execution, register lifting, control-flow resugar."],
      ironveil: ["Ironveil v1: salt extraction, XOR + LZW payload unpack, binary opcode lifting back to clean Lua."],
      goofyscator: ["Goofyfuscator v10 polymorphic VM devirtualizer: handler discovery, static data-flow, structured Lua recovery."],
      luast: ["LUAST v1.0.1 incl. level-3: flattened dispatcher reconstruction, opaque predicates, static payload decoding."],
      generic: ["Loaders (PSU, gsub, Luarmor): unwrapping, restructuring, string + endpoint dumps. The safety net."],
    };
    const grid = $("engineGrid");
    grid.innerHTML = "";
    for (const e of state.engines.filter((x) => x.id !== "auto")) {
      const card = document.createElement("div");
      card.className = "card engine-card reveal";
      card.innerHTML =
        '<div class="ec-head"><span class="ec-name">' + e.label + '</span><span class="ec-tag ' + (e.heavy ? "heavy" : "fast") + '">' + (e.heavy ? "heavy queue" : "fast queue") + "</span></div>" +
        '<div class="ec-desc">' + (info[e.id] ? info[e.id][0] : "") + "</div>" +
        '<div class="ec-meta"><span>id: ' + e.id + "</span><span>bundled ✓</span></div>";
      card.addEventListener("pointermove", (ev) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", ev.clientX - r.left + "px");
        card.style.setProperty("--my", ev.clientY - r.top + "px");
      });
      grid.appendChild(card);
    }
    initReveals();
  }

  function initNav() {
    const nav = $("nav");
    addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 30), { passive: true });
  }

  function bindNavCtas() {
    const go = () => $("studio").scrollIntoView({ behavior: "smooth" });
    $("heroCta").onclick = go;
    $("navCta").onclick = go;
  }

  function initReveals() {
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll(".reveal:not(.in)").forEach((el) => io.observe(el));
  }

  function countUp(el, target, suffix) {
    if (!el) return;
    const dur = 900, start = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - start) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + (suffix || "");
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  async function refreshJobCount() {
    try {
      const s = await fetch("/api/stats").then((r) => r.json());
      countUp($("statJobs"), s.total);
    } catch {}
  }

  function initTabs() {
    document.querySelectorAll(".tab").forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        document.querySelectorAll(".tabpane").forEach((p) => p.classList.toggle("hidden", p.dataset.pane !== tab.dataset.tab));
        updateRunButton();
      };
    });
  }

  // ---------------------------------------------------------- mode (deobf/obf)
  const PRESETS = [
    { id: "maximum", label: "🛡️ Maximum", desc: "bytecode VM · no source at runtime" },
    { id: "extreme", label: "🛡️ Extreme", desc: "program VM" },
    { id: "strong", label: "🔒 Strong", desc: "program VM" },
    { id: "balanced", label: "⚖️ Balanced", desc: "transform tier" },
    { id: "fast", label: "⚡ Fast", desc: "transform tier" },
  ];

  function activeMode() {
    const b = document.querySelector(".mode-btn.active");
    return b ? b.dataset.mode : "deobf";
  }

  function setMode(mode) {
    document.querySelectorAll(".mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    const obf = mode === "obf";
    $("enginePicker").classList.toggle("hidden", obf);
    $("presetPicker").classList.toggle("hidden", !obf);
    $("modeHint").textContent = obf
      ? "protect a clean script · program VM on strong+ · result stays private to you"
      : "unprotect a script · 22 engines · auto-detection";
    $("runBtn").querySelector(".run-label").textContent = obf ? "Protect script" : "Run pipeline";
    $("pasteArea").placeholder = obf ? "-- paste the CLEAN Lua here…" : "-- paste the obfuscated Lua here…";
    updateRunButton();
  }

  function initModeSwitch() {
    document.querySelectorAll(".mode-btn").forEach((b) => { b.onclick = () => setMode(b.dataset.mode); });
    const chips = $("presetChips");
    chips.innerHTML = "";
    PRESETS.forEach((p, i) => {
      const b = document.createElement("button");
      b.className = "ep-chip" + (i === 0 ? " active" : "");
      b.textContent = p.label;
      b.title = p.desc;
      b.onclick = () => {
        chips.querySelectorAll(".ep-chip").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        state.preset = p.id;
      };
      chips.appendChild(b);
    });
    state.preset = PRESETS[0].id;
    setMode("deobf");
  }

  function activePreset() {
    const b = $("presetChips").querySelector(".ep-chip.active");
    if (!b) return "maximum";
    const found = PRESETS.find((p) => b.textContent === p.label);
    return found ? found.id : "maximum";
  }

  function activeTab() {
    return document.querySelector(".tab.active").dataset.tab;
  }

  function initDropzone() {
    const dz = $("dropzone");
    const input = $("fileInput");
    dz.onclick = () => input.click();
    dz.ondragover = (e) => { e.preventDefault(); dz.classList.add("drag"); };
    dz.ondragleave = () => dz.classList.remove("drag");
    dz.ondrop = (e) => {
      e.preventDefault();
      dz.classList.remove("drag");
      if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
    };
    input.onchange = () => input.files[0] && setFile(input.files[0]);

    $("pasteArea").addEventListener("input", updateRunButton);
    $("urlInput").addEventListener("input", updateRunButton);
  }

  function setFile(f) {
    const okExt = /\.(lua|luau|txt)$/i.test(f.name);
    if (!okExt) { flashNote("only .lua / .luau / .txt files"); return; }
    if (f.size > 64 * 1024 * 1024) { flashNote("file exceeds the 64 MB hard upload cap"); return; }
    state.file = f;
    const dz = $("dropzone");
    dz.innerHTML =
      '<div class="file-chip"><span>📄</span><span><b>' + escapeHtml(f.name) + "</b> · " + (f.size / 1024).toFixed(1) + " KB</span><button class='x'>✕</button></div>" +
      '<div class="dz-sub" style="margin-top:12px">click or drop another file to replace</div><input type="file" id="fileInput" accept=".lua,.luau,.txt" hidden>';
    dz.querySelector(".x").onclick = (e) => { e.stopPropagation(); resetFile(); };
    const newInput = dz.querySelector("#fileInput");
    newInput.onchange = () => newInput.files[0] && setFile(newInput.files[0]);
    updateRunButton();
  }

  function resetFile() {
    state.file = null;
    location.hash = "";
    $("dropzone").innerHTML =
      '<input type="file" id="fileInput" accept=".lua,.luau,.txt" hidden><div class="dz-icon">📂</div><div class="dz-title">Drop your <b>.lua / .luau / .txt</b></div><div class="dz-sub">or click to browse · max <span id="maxSize">8</span> MB</div>';
    initDropzone();
    updateRunButton();
  }

  function flashNote(msg) {
    $("progressNote").textContent = msg;
    setTimeout(() => { if ($("progressNote").textContent === msg) $("progressNote").textContent = "waiting for input…"; }, 2600);
  }

  function updateRunButton() {
    const tab = activeTab();
    let ready = false;
    if (tab === "file") ready = !!state.file;
    else if (tab === "paste") ready = $("pasteArea").value.trim().length > 0;
    else ready = /^https?:\/\//i.test($("urlInput").value.trim());
    $("runBtn").disabled = !ready;
  }
  const STEPS = ["detect", "route", "engine", "polish", "done"];
  const STAGE_MAP = { detect: "detect", luraph: "engine", prometheus: "engine", moonsec: "engine", f77: "engine", luaobfuscator: "engine", moonveil: "engine", generic: "engine" };

  function setStepper(activeStage, pct) {
    const activeIdx = Math.max(0, STEPS.indexOf(activeStage === "detect" ? "detect" : activeStage === "done" ? "done" : pct >= 100 ? "done" : activeStage === "route" ? "route" : "engine"));
    document.querySelectorAll("#stepper li").forEach((li, i) => {
      li.classList.toggle("done", i < activeIdx);
      li.classList.toggle("active", i === activeIdx);
    });
    $("progressFill").style.width = Math.max(4, pct) + "%";
  }

  function badge(txt, cls) {
    const b = $("pcBadge");
    b.textContent = txt;
    b.className = "pc-badge " + (cls || "");
  }

  function initRun() {
    $("runBtn").onclick = runPipeline;
  }

  async function runPipeline() {
    if (state.es) { state.es.close(); state.es = null; }
    if (state.polling) { clearInterval(state.polling); state.polling = null; }
    $("runBtn").disabled = true;
    $(".run-label").textContent = "Running…";
    $(".run-dots").hidden = false;
    $("resultCard").classList.add("hidden");
    badge("running", "running");
    setStepper("detect", 6);
    $("progressNote").textContent = "uploading & detecting…";
    $("progressMeta").innerHTML = "";

    const obf = activeMode() === "obf";
    try {
      const fd = new FormData();
      const tab = activeTab();
      if (tab === "file") fd.append("file", state.file);
      else if (tab === "paste") fd.append("source", $("pasteArea").value);
      else fd.append("source", (await fetchUrl($("urlInput").value.trim())) || "");

      if (obf) {
        // obfuscation is synchronous — no job/stream needed
        fd.append("preset", activePreset());
        fd.append("download", "true");
        $("progressNote").textContent = "encrypting program + string pool…";
        const res = await fetch("/api/obfuscate", { method: "POST", body: fd });
        if (res.ok && res.headers.get("content-type")?.includes("text/plain")) {
          const text = await res.text();
          renderObfResult(text);
          badge("done", "ok");
          setStepper("done", 100);
          $("progressNote").textContent = "protected — program VM (" + activePreset() + ")";
          resetRunBtn();
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "obfuscation failed");
        renderObfResult(data.output || "");
        badge("done", "ok");
        setStepper("done", 100);
        const st = data.stats || {};
        $("progressNote").textContent = "protected · " + (st.vm || "transform") + " · " + (st.outputBytes || 0) + " bytes";
        $("progressMeta").innerHTML = st.integrity ? "<code>integrity " + st.integrity + "</code>" : "";
        resetRunBtn();
        return;
      }

      fd.append("engine", state.engine);
      fd.append("fast", $("optFast").checked ? "true" : "false");

      const res = await fetch("/api/jobs", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "upload failed");
      state.jobId = data.id;
      listen(data.id);
    } catch (err) {
      badge("failed", "failed");
      $("progressNote").textContent = err.message;
      resetRunBtn();
    }
  }

  function renderObfResult(text) {
    $("resultCard").classList.remove("hidden");
    $("resTitle").textContent = "Protected script";
    $("codeView").querySelector("code").textContent = text;
    $("resFoot").textContent = text.split("\n").length + " lines · " + (new Blob([text]).size / 1024).toFixed(1) + " KB · program VM";
    $("btnDownload").href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    $("btnDownload").setAttribute("download", "obfuscated.lua");
  }

  async function fetchUrl(url) {
    return url;
  }

  function listen(id) {
    const es = new EventSource("/api/jobs/" + id + "/stream");
    state.es = es;
    es.addEventListener("hello", (e) => renderProgress(JSON.parse(e.data)));
    es.addEventListener("progress", (e) => renderProgress(JSON.parse(e.data)));
    es.addEventListener("start", (e) => renderProgress(JSON.parse(e.data)));
    es.addEventListener("done", (e) => {
      renderProgress(JSON.parse(e.data), true);
      es.close();
      loadResult(id);
    });
    es.addEventListener("failed", (e) => {
      const job = JSON.parse(e.data);
      badge("failed", "failed");
      setStepper("done", 100);
      $("progressNote").textContent = (job.error || "pipeline failed").slice(0, 400);
      resetRunBtn();
      es.close();
    });
    es.onerror = () => {
      es.close();
      state.polling = setInterval(async () => {
        const r = await fetch("/api/jobs/" + id).then((x) => x.json()).catch(() => null);
        if (!r) return;
        renderProgress(r.job);
        if (r.job.status === "done") { clearInterval(state.polling); state.polling = null; loadResult(id); }
        if (r.job.status === "failed") { clearInterval(state.polling); state.polling = null; badge("failed", "failed"); $("progressNote").textContent = r.job.error || "failed"; resetRunBtn(); }
      }, 1500);
    };
  }

  function renderProgress(job, finished) {
    const stage = job.stage || "detect";
    const pct = Math.max(6, job.progress || 6);
    setStepper(finished || stage === "done" ? "done" : STAGE_MAP[stage] || "route", pct);
    if (job.detected && job.detected.engine) {
      $("progressNote").textContent = "detected: " + job.detected.engine + " (" + Math.round((job.detected.confidence || 0) * 100) + "%)";
    } else if (job.stage) {
      $("progressNote").textContent = "stage: " + stage;
    }
    $("progressMeta").innerHTML =
      '<span class="pmeta">size <b>' + fmtBytes(job.sourceSize || 0) + "</b></span>" +
      (job.durationMs ? '<span class="pmeta">time <b>' + (job.durationMs / 1000).toFixed(1) + "s</b></span>" : "");
  }

  function resetRunBtn() {
    $("runBtn").disabled = false;
    $(".run-label").textContent = "Run pipeline";
    $(".run-dots").hidden = true;
  }

  async function loadResult(id) {
    const job = await fetch("/api/jobs/" + id).then((r) => r.json()).catch(() => null);
    if (!job || !job.job) return;
    const j = job.job;
    if (j.status !== "done" || !j.result || !j.result.ok) {
      badge("failed", "failed");
      $("progressNote").textContent = j.error || "no output";
      resetRunBtn();
      return;
    }
    badge("done", "done");
    setStepper("done", 100);
    resetRunBtn();
    refreshJobCount();

    const card = $("resultCard");
    card.classList.remove("hidden");
    $("resTitle").innerHTML = (j.result.partial ? "🟡 Partial deobfuscation" : "✅ Deobfuscated") + ' <span class="grad">— ' + (j.stage || "") + "</span>";

    const tabs = [];
    tabs.push({ key: "output", label: "Output", type: "content" });
    if (j.result.log && j.result.log.length) tabs.push({ key: "report", label: "Report", type: "log", content: j.result.log.join("\n") });
    for (const a of j.result.artifacts || []) tabs.push({ key: "art:" + a.name, label: a.name, type: "artifact", name: a.name });
    renderResTabs(id, tabs, "output");

    const stats = j.result.stats || {};
    $("resFoot").innerHTML =
      '<span>lines <b>' + (j.result.lines || 0).toLocaleString() + "</b></span>" +
      "<span>size <b>" + fmtBytes(j.result.outputSize) + "</b></span>" +
      "<span>time <b>" + ((j.durationMs || 0) / 1000).toFixed(1) + "s</b></span>" +
      (stats.strings != null ? "<span>strings <b>" + stats.strings + "</b></span>" : "") +
      (stats.urls != null ? "<span>endpoints <b>" + stats.urls + "</b></span>" : "") +
      (j.detected && j.detected.engine ? "<span>detected <b>" + j.detected.engine + " " + Math.round((j.detected.confidence || 0) * 100) + "%</b></span>" : "");
    $("btnDownload").href = "/api/jobs/" + id + "/download";

    card.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function renderResTabs(id, tabs, activeKey) {
    const wrap = $("resTabs");
    wrap.innerHTML = "";
    for (const t of tabs) {
      const b = document.createElement("button");
      b.className = "res-tab" + (t.key === activeKey ? " active" : "");
      b.textContent = t.label;
      b.onclick = () => {
        wrap.querySelectorAll(".res-tab").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        showTab(id, t);
      };
      wrap.appendChild(b);
    }
    const active = tabs.find((t) => t.key === activeKey) || tabs[0];
    showTab(id, active);
  }

  async function showTab(id, t) {
    const code = $("codeView").querySelector("code");
    $("btnCopy").onclick = () => navigator.clipboard.writeText(code.textContent);
    try {
      if (t.type === "content") {
        const text = await fetch("/api/jobs/" + id + "/content").then((r) => r.text());
        code.innerHTML = highlightLua(text);
      } else if (t.type === "log") {
        code.textContent = t.content;
      } else {
        const text = await fetch("/api/jobs/" + id + "/artifact/" + encodeURIComponent(t.name)).then((r) => r.text());
        code.textContent = text.slice(0, 220000);
      }
    } catch (e) {
      code.textContent = "failed to load: " + e.message;
    }
  }

  function fmtBytes(n) {
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
    return (n / 1048576).toFixed(2) + " MB";
  }

  init();
})();

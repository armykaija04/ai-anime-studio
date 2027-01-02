(() => {
  "use strict";

  const STORAGE_KEY = "ai-anime-studio-project-v1";
  const CHECKLIST_KEY = "ai-anime-studio-production-checklist-v1";
  const root = document.querySelector("#workspace");
  const storyOutput = document.querySelector("#story-output");
  if (!root || !storyOutput) return;

  const checklistItems = [
    ["story", "บทและลำดับเรื่องผ่านการตรวจ"],
    ["characters", "หน้าตาและชุดตัวละครได้รับการอนุมัติ"],
    ["images", "ภาพทุกฉากผ่านการตรวจเนื้อหาโดยคน"],
    ["voices", "เสียงพากย์ทุกตัวละครพร้อม"],
    ["subtitles", "ซับไตเติลผ่านการตรวจ"],
    ["render", "เรนเดอร์และตรวจไฟล์ MP4 แล้ว"],
    ["publish", "ตรวจชื่อ คำอธิบาย และอนุมัติก่อนเผยแพร่"]
  ];

  function readProject() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); }
    catch (_) { return null; }
  }

  function readChecklist() {
    try {
      const value = JSON.parse(localStorage.getItem(CHECKLIST_KEY) || "{}");
      return value && typeof value === "object" ? value : {};
    } catch (_) { return {}; }
  }

  function saveChecklist(value) {
    try { localStorage.setItem(CHECKLIST_KEY, JSON.stringify(value)); }
    catch (_) { setStatus("บันทึกเช็กลิสต์ไม่ได้ พื้นที่จัดเก็บอาจเต็ม"); }
  }

  function make(tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value !== undefined) el.textContent = value;
    return el;
  }

  function download(name, data, type) {
    const blob = new Blob([data], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function safeName(value) {
    return String(value || "anime-project").replace(/[\\/:*?"<>|]+/g, "-").slice(0, 70);
  }

  function getScript() {
    const data = readProject();
    return data && data.script && typeof data.script === "object" ? data.script : null;
  }

  function validate(script) {
    const checks = [];
    const add = (label, ok, detail) => checks.push({ label, ok: Boolean(ok), detail: detail || "" });
    if (!script) {
      add("พบข้อมูลบทตอนปัจจุบัน", false, "ยังไม่มีบทที่บันทึกไว้");
      return checks;
    }
    const characters = Array.isArray(script.characters) ? script.characters : [];
    const scenes = Array.isArray(script.scenes) ? script.scenes : [];
    const ids = characters.map(c => c && c.id).filter(Boolean);
    add("มีชื่อตอนและเลขตอน", Boolean(script.title && Number(script.episode) > 0));
    add("มีตัวละครและ ID ไม่ซ้ำ", characters.length > 0 && ids.length === characters.length && new Set(ids).size === ids.length);
    add("มีฉากอย่างน้อยหนึ่งฉาก", scenes.length > 0);
    add("ทุกฉากมีสถานที่และคำบรรยายภาพ", scenes.length > 0 && scenes.every(s => s && s.place && s.visual));
    add("บทพูดอ้างอิงตัวละครที่มีอยู่", scenes.length > 0 && scenes.every(s =>
      Array.isArray(s.dialogue) && s.dialogue.every(line =>
        line && line.line && (line.character_id === "narrator" || ids.includes(line.character_id))
      )
    ));
    add("ช่วงเวลาฉากไม่ย้อนกลับ", scenes.length > 0 && scenes.every(s =>
      Number.isFinite(Number(s.start_seconds)) && Number.isFinite(Number(s.end_seconds)) &&
      Number(s.start_seconds) >= 0 && Number(s.end_seconds) > Number(s.start_seconds)
    ));
    add("ความยาวอยู่ในช่วง 1–3 นาที", Number(script.duration_seconds) >= 60 && Number(script.duration_seconds) <= 180);
    return checks;
  }

  function srtTime(seconds) {
    const ms = Math.max(0, Math.round(seconds * 1000));
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const rest = ms % 1000;
    return [h, m, s].map(n => String(n).padStart(2, "0")).join(":") + "," + String(rest).padStart(3, "0");
  }

  function makeSrt(script) {
    const cues = [];
    (script.scenes || []).forEach(scene => {
      const lines = Array.isArray(scene.dialogue) ? scene.dialogue : [];
      if (!lines.length) return;
      const start = Number(scene.start_seconds) || 0;
      const end = Number(scene.end_seconds) || start + 1;
      const slot = Math.max(1, (end - start) / lines.length);
      lines.forEach((line, index) => {
        const from = start + slot * index;
        const to = index === lines.length - 1 ? end : Math.min(end, from + slot);
        const speaker = line.who && line.who !== "ผู้บรรยาย" ? line.who + ": " : "";
        cues.push({ start: from, end: Math.max(from + 0.8, to), text: speaker + String(line.line || "") });
      });
    });
    return cues.map((cue, index) =>
      (index + 1) + "\n" + srtTime(cue.start) + " --> " + srtTime(cue.end) + "\n" + cue.text
    ).join("\n\n") + (cues.length ? "\n" : "");
  }

  let panel = document.querySelector("#production-control-center");
  if (!panel) {
    panel = make("section", "production-center");
    panel.id = "production-control-center";
    const heading = make("div", "production-center-heading");
    heading.append(make("div", "", "PRODUCTION CONTROL CENTER"), make("h3", "", "ศูนย์ควบคุมการผลิต"));
    panel.append(heading);
    const status = make("p", "production-status");
    status.id = "production-status";
    panel.append(status);
    const metrics = make("div", "production-metrics");
    metrics.id = "production-metrics";
    panel.append(metrics);
    const actions = make("div", "production-actions");
    actions.id = "production-actions";
    panel.append(actions);
    const qa = make("div", "production-qa");
    qa.id = "production-qa";
    panel.append(qa);
    const checklist = make("div", "production-checklist");
    checklist.id = "production-checklist";
    panel.append(checklist);
    storyOutput.insertAdjacentElement("afterend", panel);
  }

  function setStatus(message) {
    const el = document.querySelector("#production-status");
    if (el) el.textContent = message;
  }

  function render() {
    const data = readProject();
    const script = getScript();
    const episodes = data && Array.isArray(data.episodes) ? data.episodes : [];
    const scenes = script && Array.isArray(script.scenes) ? script.scenes : [];
    const imageCount = scenes.filter(s => s.generated_image_url).length;
    const checks = validate(script);
    const passed = checks.filter(c => c.ok).length;

    const metrics = document.querySelector("#production-metrics");
    metrics.replaceChildren();
    [
      ["ตอนที่บันทึก", String(episodes.length)],
      ["ฉากในตอนนี้", String(scenes.length)],
      ["มีลิงก์ภาพ", imageCount + "/" + scenes.length],
      ["โครงสร้างบท", passed + "/" + checks.length]
    ].forEach(([label, value]) => {
      const card = make("div", "production-metric");
      card.append(make("small", "", label), make("b", "", value));
      metrics.append(card);
    });

    const actions = document.querySelector("#production-actions");
    actions.replaceChildren();
    const backup = make("button", "prompt-copy", "สำรองโปรเจกต์ทั้งหมด (.json)");
    backup.type = "button";
    backup.addEventListener("click", () => {
      const latest = readProject();
      if (!latest || !latest.project) return setStatus("ยังไม่มีโปรเจกต์ให้สำรอง");
      const payload = { format: "AI_ANIME_STUDIO_BACKUP", version: 1, exported_at: new Date().toISOString(), data: latest };
      download(safeName(latest.project.title) + "-backup.json", JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
      setStatus("ส่งออกไฟล์สำรองแล้ว · เก็บไฟล์นี้ไว้เพื่อกู้คืนโปรเจกต์และตอนทั้งหมด");
    });
    const importLabel = make("label", "prompt-copy import-backup", "นำเข้าไฟล์สำรอง");
    const input = make("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.setAttribute("aria-label", "เลือกไฟล์สำรอง AI Anime Studio");
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        const candidate = parsed && parsed.format === "AI_ANIME_STUDIO_BACKUP" ? parsed.data : parsed;
        if (!candidate || !candidate.project || !Array.isArray(candidate.episodes)) throw new Error("รูปแบบไฟล์ไม่ถูกต้อง");
        if (!window.confirm("นำเข้าโปรเจกต์นี้และแทนที่ข้อมูลโปรเจกต์ที่เปิดอยู่หรือไม่? แนะนำให้สำรองข้อมูลปัจจุบันก่อน")) return;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(candidate));
        setStatus("นำเข้าข้อมูลแล้ว · กำลังโหลดหน้าใหม่เพื่อเปิดโปรเจกต์ที่กู้คืน");
        window.location.reload();
      } catch (error) {
        setStatus("นำเข้าไม่สำเร็จ: " + (error && error.message ? error.message : "อ่านไฟล์ไม่ได้"));
      }
    });
    importLabel.append(input);
    const srt = make("button", "prompt-copy", "ส่งออกซับไตเติล SRT");
    srt.type = "button";
    srt.disabled = !script || !scenes.some(scene => Array.isArray(scene.dialogue) && scene.dialogue.length);
    srt.addEventListener("click", () => {
      const latest = getScript();
      if (!latest) return setStatus("ยังไม่มีบทสำหรับสร้างซับไตเติล");
      download(safeName(latest.title) + "-episode-" + latest.episode + ".srt", makeSrt(latest), "application/x-subrip;charset=utf-8");
      setStatus("สร้างไฟล์ SRT จากเวลาฉากและบทพูดแล้ว · ควรตรวจจังหวะซับก่อนใช้จริง");
    });
    actions.append(backup, importLabel, srt);

    const qa = document.querySelector("#production-qa");
    qa.replaceChildren(make("h4", "", "ด่านตรวจคุณภาพก่อนผลิต"));
    checks.forEach(item => {
      const row = make("p", item.ok ? "production-pass" : "production-fail",
        (item.ok ? "✓ " : "⚠ ") + item.label + (item.detail ? " — " + item.detail : ""));
      qa.append(row);
    });
    const imageNote = make("p", "production-warning",
      "ข้อจำกัดสำคัญ: มีลิงก์ภาพ ≠ ภาพตรงกับฉาก ระบบนี้ยังไม่ได้เชื่อมโมเดล AI ตรวจความหมายของภาพ จึงไม่สร้างคะแนนความแม่นยำปลอม และต้องให้คนตรวจภาพก่อนอนุมัติ");
    qa.append(imageNote);

    const list = document.querySelector("#production-checklist");
    list.replaceChildren(make("h4", "", "เช็กลิสต์อนุมัติงาน"));
    const state = readChecklist();
    checklistItems.forEach(([key, label]) => {
      const row = make("label", "production-check-row");
      const checkbox = make("input");
      checkbox.type = "checkbox";
      checkbox.checked = state[key] === true;
      checkbox.addEventListener("change", () => {
        const latest = readChecklist();
        latest[key] = checkbox.checked;
        saveChecklist(latest);
        updateChecklistSummary();
      });
      row.append(checkbox, document.createTextNode(label));
      list.append(row);
    });
    updateChecklistSummary();
    setStatus(script ? "ข้อมูลพร้อมตรวจ · ระบบยังไม่ถือว่าผลิตเสร็จจนกว่าจะผ่านการตรวจและอนุมัติ" : "สร้างหรือเปิดตอนที่บันทึกไว้เพื่อเริ่มตรวจความพร้อมการผลิต");
  }

  function updateChecklistSummary() {
    const state = readChecklist();
    const done = checklistItems.filter(([key]) => state[key] === true).length;
    const summary = document.querySelector("#production-checklist-summary");
    if (summary) summary.textContent = "อนุมัติแล้ว " + done + "/" + checklistItems.length + " ขั้นตอน";
    else document.querySelector("#production-checklist").append(make("p", "production-check-summary", "อนุมัติแล้ว " + done + "/" + checklistItems.length + " ขั้นตอน"));
  }

  render();
  window.addEventListener("storage", event => {
    if (event.key === STORAGE_KEY || event.key === CHECKLIST_KEY) render();
  });
})();
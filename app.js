const form = document.querySelector("#project-form");
const workspace = document.querySelector("#workspace");
const summary = document.querySelector("#project-summary");
const titleOutput = document.querySelector("#workspace-title");
const reset = document.querySelector("#reset-project");
const generateStoryButton = document.querySelector("#generate-story");
const storyOutput = document.querySelector("#story-output");

const STORAGE_KEY = "ai-anime-studio-project-v1";
let currentProject = null;
let currentScript = null;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      project: currentProject,
      script: currentScript
    }));
  } catch (error) {
    console.warn("ไม่สามารถบันทึกโปรเจกต์ในเบราว์เซอร์ได้", error);
  }
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || !saved.project) return;
    currentProject = saved.project;
    currentScript = saved.script || null;
    showProject(currentProject);
    if (currentScript) renderEpisode(currentScript);
  } catch (error) {
    console.warn("ข้อมูลโปรเจกต์เดิมอ่านไม่ได้", error);
  }
}

function showProject(project) {
  const subtitleMap = { both: "ไทย + English", th: "ไทยเท่านั้น", en: "English only" };
  titleOutput.textContent = project.title;
  const values = [
    ["แนวเรื่อง / ไอเดีย", project.premise],
    ["ความยาวต่อตอน", project.duration + " นาที"],
    ["เสียงพากย์", project.language],
    ["คำบรรยาย", subtitleMap[project.subtitle] || "ไทย + English"]
  ];
  summary.replaceChildren(...values.map(([label, value]) => {
    const item = document.createElement("div");
    item.className = "summary-item";
    const small = document.createElement("small");
    small.textContent = label;
    const strong = document.createElement("b");
    strong.textContent = value;
    item.append(small, strong);
    return item;
  }));
  workspace.hidden = false;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const title = String(data.get("title") || "").trim();
  const premise = String(data.get("premise") || "").trim();
  if (!title || !premise) return;
  currentProject = {
    title,
    premise,
    duration: Number(data.get("duration")),
    language: data.get("language") === "en" ? "English" : "ไทย",
    subtitle: data.get("subtitle")
  };
  currentScript = null;
  saveState();
  showProject(currentProject);
  storyOutput.hidden = true;
  storyOutput.replaceChildren();
  workspace.scrollIntoView({ behavior: "smooth", block: "start" });
});

function addText(parent, tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = value;
  parent.append(element);
  return element;
}

function formatTime(seconds) {
  const whole = Math.round(seconds);
  return String(Math.floor(whole / 60)).padStart(2, "0") + ":" +
    String(whole % 60).padStart(2, "0");
}

function buildOfflineEpisode(project) {
  const premise = project.premise;
  const isMoonStory = /จันทร์|พระจันทร์|คืน|ลึกลับ|หญิงสาว|เด็กหนุ่ม/.test(premise);
  const boy = { id: "char_aki", name: "อากิ", role: "เด็กหนุ่มผู้ช่างสงสัย", age_range: "วัยรุ่นตอนปลาย", personality: ["ช่างสงสัย", "กล้าตัดสินใจเมื่อคนสำคัญเดือดร้อน", "เก็บความรู้สึกเก่ง"], motivation: "ค้นหาความจริงของจี้รูปดาวและคำสัญญาในอดีต", look: "ผมดำยุ่งเล็กน้อย ดวงตาสีน้ำตาล เสื้อคลุมสีกรมท่า", voice: "ชายวัยหนุ่ม นุ่มนวล ช่างสงสัย", voice_id: "th-male-gentle-01", continuity_lock: "ผมดำยุ่งเล็กน้อย ดวงตาสีน้ำตาล เสื้อคลุมสีกรมท่า; ห้ามเปลี่ยนสีผม สีตา หรือชุดหลัก", visual_prompt: "cinematic semi-realistic anime young man, slightly messy black hair, brown eyes, navy jacket, consistent face and outfit, moonlit lakeside, detailed film lighting", negative_prompt: "different hair color, different eye color, costume change, duplicate character, extra limbs, distorted hands, text, watermark" };
  const girl = { id: "char_luna", name: "ลูน่า", role: "หญิงสาวปริศนา", age_range: "รูปลักษณ์วัยสาว", personality: ["อ่อนโยน", "ลึกลับ", "ซ่อนความเศร้าและความทรงจำที่เลือนหาย"], motivation: "ตามหาคนที่เคยให้คำสัญญาและรักษาความทรงจำของตน", look: "ผมยาวสีเงิน ดวงตาสีฟ้าอ่อน ชุดสีขาวพลิ้ว", voice: "หญิงสาวเสียงใส นุ่มลึกและเศร้าเล็กน้อย", voice_id: "th-female-soft-01", continuity_lock: "ผมยาวสีเงิน ดวงตาสีฟ้าอ่อน ชุดสีขาวพลิ้ว; ห้ามเปลี่ยนสีผม สีตา หรือชุดหลัก", visual_prompt: "cinematic semi-realistic anime mysterious young woman, long silver hair, pale blue eyes, flowing white dress, consistent face and outfit, moonlit lakeside, delicate silver particles", negative_prompt: "different hair color, different eye color, costume change, duplicate character, extra limbs, distorted hands, text, watermark" };
  const setting = isMoonStory ? "ลานชมจันทร์ริมทะเลสาบในคืนพระจันทร์เต็มดวง" : "ถนนเงียบสงบในยามค่ำคืน";
  const duration = Math.max(1, Math.min(3, Number(project.duration) || 1)) * 60;
  const scenes = [
    { place: setting, visual: "ภาพเปิดมุมกว้าง แสงจันทร์สะท้อนผิวน้ำ ลมพัดใบไม้ กล้องค่อย ๆ เคลื่อนเข้าหาอากิ", dialogue: [{ who: "ผู้บรรยาย", line: "ในคืนที่ทุกคนหลับใหล มีบางสิ่งกำลังรอให้ถูกค้นพบ" }, { who: boy.name, line: "แปลกจัง... ทำไมคืนนี้ถึงรู้สึกเหมือนมีใครกำลังเรียกเราอยู่" }] },
    { place: "ริมทะเลสาบใต้ต้นไม้ใหญ่", visual: "ลูน่าปรากฏตัวท่ามกลางละอองแสงสีเงิน กล้องจับภาพสีหน้าตกใจของอากิ", dialogue: [{ who: girl.name, line: "ในที่สุด... เธอก็มาถึง" }, { who: boy.name, line: "เธอเป็นใคร แล้วรู้จักฉันได้ยังไง?" }] },
    { place: "สะพานไม้เหนือผิวน้ำ", visual: "ทั้งสองยืนห่างกันเล็กน้อย แสงจันทร์ส่องผ่านหมอกบาง สีหน้าเธอเศร้าลง", dialogue: [{ who: girl.name, line: "ฉันกลับมาได้แค่คืนพระจันทร์เต็มดวง และทุกครั้ง ความทรงจำของฉันจะหายไปอีกนิด" }, { who: boy.name, line: "ถ้าอย่างนั้น... ฉันจะช่วยเธอจำทุกอย่างเอง" }] },
    { place: "ท้องฟ้าเหนือทะเลสาบ", visual: "จี้รูปดาวบนคออากิส่องแสงตอบรับกับแสงบนมือของลูน่า ตัดภาพใกล้ก่อนจบด้วยเงาปริศนาไกล ๆ", dialogue: [{ who: girl.name, line: "จี้นั่น... เป็นของคนที่เคยสัญญาว่าจะกลับมาหาฉัน" }, { who: "ผู้บรรยาย", line: "คำสัญญาที่ถูกลืม กำลังจะเปิดเผยความจริงในคืนถัดไป..." }] }
  ];
  const characterIds = { [boy.name]: boy.id, [girl.name]: girl.id, "ผู้บรรยาย": "narrator" };
  scenes.forEach((scene, index) => {
    scene.id = "scene_" + String(index + 1).padStart(2, "0");
    scene.shot_type = ["establishing_wide", "medium_reveal", "two_shot", "close_up_cliffhanger"][index];
    scene.continuity_notes = index === 0
      ? "กำหนดตำแหน่งทะเลสาบและทิศทางแสงจันทร์เป็นภาพอ้างอิงของตอน"
      : "คงชุด ทรงผม สีตา และทิศทางแสงจันทร์ให้ตรงกับฉากก่อนหน้า";
    scene.dialogue = scene.dialogue.map((line, lineIndex) => ({
      ...line,
      character_id: characterIds[line.who] || "narrator",
      emotion: line.who === boy.name ? (index === 0 ? "curious" : "determined") :
        line.who === girl.name ? (index === 2 ? "sad" : "gentle_mysterious") : "dramatic",
      delivery: line.who === "ผู้บรรยาย" ? "narration" : "character_voice"
    }));
    scene.start_seconds = duration * index / scenes.length;
    scene.end_seconds = duration * (index + 1) / scenes.length;
    scene.time = formatTime(scene.start_seconds) + "–" + formatTime(scene.end_seconds);
  });
  return { episode: 1, title: project.title, logline: premise, duration_seconds: duration, style_guide: "อนิเมะกึ่งสมจริงแบบภาพยนตร์ แสงและสีต่อเนื่อง โทนแฟนตาซีดราม่า รายละเอียดตัวละครคงเดิมทุกฉาก", continuity_rules: ["ใช้ character_id เดิมทุกครั้งที่ตัวละครเดิมปรากฏ", "ห้ามเปลี่ยนใบหน้า ทรงผม สีตา และชุดหลักโดยไม่มีเหตุการณ์ในบท", "รักษาตำแหน่งทะเลสาบ ทิศทางแสงจันทร์ และพร็อพสำคัญให้ต่อเนื่อง", "เสียงของตัวละครต้องใช้ voice_id เดิมและคงบุคลิกการพูด"], relationships: [{ from: boy.id, to: girl.id, type: "คนแปลกหน้าที่เชื่อมโยงกันด้วยคำสัญญาในอดีต", status: "เริ่มต้นจากความสงสัยและค่อย ๆ เกิดความผูกพัน" }], characters: [boy, girl], scenes };
}

function renderEpisode(script) {
  storyOutput.replaceChildren();
  addText(storyOutput, "h3", "story-section-title", "ตอนที่ " + script.episode + " · " + script.title);
  addText(storyOutput, "p", "story-logline", "แก่นเรื่อง: " + script.logline);
  addText(storyOutput, "h4", "story-subtitle", "ตัวละครหลัก");
  const cast = document.createElement("div");
  cast.className = "cast-grid";
  script.characters.forEach(character => {
    const card = document.createElement("article");
    card.className = "cast-card";
    addText(card, "b", "", character.name + " · " + character.role);
    addText(card, "p", "", "รูปลักษณ์: " + character.look);
    addText(card, "p", "", "ช่วงวัย: " + character.age_range);
    addText(card, "p", "", "บุคลิก: " + character.personality.join(" · "));
    addText(card, "p", "", "แรงจูงใจ: " + character.motivation);
    addText(card, "p", "", "แนวเสียง: " + character.voice + " (" + character.voice_id + ")");
    addText(card, "p", "character-lock", "ล็อกรูปลักษณ์: " + character.continuity_lock);
    addText(card, "p", "character-prompt", "แนวทางสร้างภาพ: " + character.visual_prompt);
    addText(card, "p", "character-prompt", "สิ่งที่ห้ามเกิด: " + character.negative_prompt);
    cast.append(card);
  });
  storyOutput.append(cast);
  addText(storyOutput, "h4", "story-subtitle", "กฎประจำจักรวาลเรื่อง");
  addText(storyOutput, "p", "story-visual-guide", "สไตล์ภาพ: " + script.style_guide);
  script.continuity_rules.forEach(rule => addText(storyOutput, "p", "story-rule", "• " + rule));
  addText(storyOutput, "h4", "story-subtitle", "ความสัมพันธ์ตัวละคร");
  script.relationships.forEach(link => {
    const from = script.characters.find(character => character.id === link.from);
    const to = script.characters.find(character => character.id === link.to);
    addText(storyOutput, "p", "story-rule", from.name + " ↔ " + to.name + ": " + link.type + " — " + link.status);
  });
  addText(storyOutput, "h4", "story-subtitle", "ลำดับฉากและบทสนทนา");
  script.scenes.forEach((scene, index) => {
    const card = document.createElement("article");
    card.className = "scene-card";
    addText(card, "div", "scene-time", "ฉาก " + (index + 1) + " · " + scene.time);
    addText(card, "b", "", scene.place);
    addText(card, "p", "scene-visual", "ภาพ: " + scene.visual);
    addText(card, "p", "scene-visual", "มุมกล้อง: " + scene.shot_type + " · ความต่อเนื่อง: " + scene.continuity_notes);
    scene.dialogue.forEach(line => addText(card, "p", "dialogue-line", line.who + ": “" + line.line + "” · อารมณ์: " + line.emotion));
    storyOutput.append(card);
  });
  addText(storyOutput, "p", "story-disclaimer", "ต้นแบบนี้ใช้แม่แบบออฟไลน์เพื่อจัดโครงเรื่อง ไม่ใช่ผลลัพธ์จากโมเดล AI และยังไม่มีภาพ เสียง หรือไฟล์ MP4");
  addText(storyOutput, "p", "story-disclaimer", "บันทึกโปรเจกต์ไว้ในเบราว์เซอร์เครื่องนี้แล้ว หากใช้ Safari เดิมและไม่ล้างข้อมูลเว็บไซต์ จะกลับมาเปิดต่อได้");
  storyOutput.hidden = false;
}

generateStoryButton.addEventListener("click", () => {
  if (!currentProject) return;
  currentScript = buildOfflineEpisode(currentProject);
  saveState();
  renderEpisode(currentScript);
  storyOutput.scrollIntoView({ behavior: "smooth", block: "start" });
});

reset.addEventListener("click", () => {
  form.reset();
  currentProject = null;
  currentScript = null;
  try { localStorage.removeItem(STORAGE_KEY); } catch (error) {}
  storyOutput.hidden = true;
  storyOutput.replaceChildren();
  workspace.hidden = true;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
});

loadState();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}

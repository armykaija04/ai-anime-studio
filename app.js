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
let episodeArchive = [];

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      project: currentProject,
      script: currentScript,
      episodes: episodeArchive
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
    episodeArchive = Array.isArray(saved.episodes) ? saved.episodes : (currentScript ? [currentScript] : []);
    showProject(currentProject);
    if (currentScript) renderEpisode(currentScript);
    updateEpisodeControls();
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
  episodeArchive = [];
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

function buildNextEpisode(previous) {
  const number = previous.episode + 1;
  const characters = previous.characters.map(character => ({ ...character, personality: [...character.personality] }));
  const boy = characters.find(character => character.id === "char_aki") || characters[0];
  const girl = characters.find(character => character.id === "char_luna") || characters[1];
  const arcs = {
    2: {
      title: "รอยทางสู่ประตูหิน",
      logline: "แสงจากจี้รูปดาวนำอากิและลูน่าไปพบประตูหินที่ซ่อนอยู่ใต้ซากวิหาร",
      scenes: [
        ["ริมทะเลสาบใต้แสงจันทร์", "อากิกับลูน่ายืนข้างกัน จี้รูปดาวส่องแสงลงบนผิวน้ำและเผยสัญลักษณ์วงกลมใต้ผิวน้ำ", [[boy.name, "แสงจากจี้กำลังชี้อะไรบางอย่างอยู่ใต้น้ำ"], [girl.name, "ฉันจำสัญลักษณ์นี้ได้ มันอยู่บนประตูที่ถูกผนึกไว้"]]],
        ["ทางเดินหินริมทะเลสาบ", "ลูน่าหยุดตรงแนวรากไม้เก่าและแตะสัญลักษณ์รูปดาวบนก้อนหิน", [[girl.name, "ทางเข้าน่าจะอยู่หลังแนวหินนี้"], [boy.name, "ถ้าเราเปิดมันได้ เราอาจรู้ว่าจี้นี้เป็นของใคร"]]],
        ["ซุ้มประตูหินใต้รากไม้", "อากิยกจี้รูปดาวแตะช่องบนประตู ลวดลายหินค่อย ๆ สว่างขึ้น ขณะที่ลูน่ายืนอยู่ข้างเขา", [[boy.name, "มันตอบสนองกับจี้จริง ๆ"], [girl.name, "รอเดี๋ยว... ประตูนี้ไม่ควรถูกเปิด"]]],
        ["หน้าประตูวิหารที่กำลังเปิด", "ประตูหินเลื่อนออก เผยบันไดมืดลงไปใต้ดิน เงาปริศนาทอดยาวอยู่ด้านใน ทั้งคู่ยืนมองจากด้านนอก", [["ผู้บรรยาย", "เมื่อประตูเปิด ความทรงจำที่ถูกผนึกก็เริ่มตื่นขึ้น"], [boy.name, "เรามาไกลขนาดนี้แล้ว ฉันจะไม่ปล่อยให้เธอเผชิญมันคนเดียว"]]]
      ]
    },
    3: {
      title: "ประตูที่ไม่ควรเปิด",
      logline: "อากิและลูน่าก้าวผ่านประตูหิน และพบความทรงจำที่ถูกผนึกไว้",
      scenes: [
        ["ห้องโถงหลังประตูหิน", "ประตูเปิดออกสู่ห้องโถงใต้ดิน แสงจากจี้รูปดาวส่องลวดลายบนผนัง", [[boy.name, "ข้างในนี้เหมือนมีคนเตรียมรอเราอยู่"], [girl.name, "ที่นี่คือสถานที่ที่ฉันพยายามลืมมาตลอด"]]],
        ["ผนังภาพวาดโบราณ", "ภาพวาดสองเงายืนใต้แสงจันทร์ค่อย ๆ ปรากฏเมื่อฝุ่นถูกปัดออก", [[girl.name, "ภาพนี้บันทึกคืนที่คำสัญญาของเราถือกำเนิด"], [boy.name, "แต่ทำไมคนในภาพถึงมีใบหน้าคล้ายฉัน?"]]],
        ["แท่นหินกลางห้อง", "จี้รูปดาวลอยขึ้นเหนือแท่น ภาพเหตุการณ์ในอดีตฉายเป็นแสง", [[boy.name, "ฉันเริ่มจำเสียงหนึ่งได้... เสียงที่เรียกชื่อลูน่า"], [girl.name, "อย่าเพิ่งฝืนจำ ถ้าความทรงจำกลับมาเร็วเกินไป เงานั้นจะรู้ตัว"]]],
        ["ทางออกที่ถูกปิด", "เงาดำทอดยาวบนพื้น แม้ไม่มีใครยืนอยู่ตรงนั้น ประตูปิดลงเอง", [["ผู้บรรยาย", "ความทรงจำถูกปลุกแล้ว และบางสิ่งก็เริ่มตื่นขึ้นเช่นกัน"], [girl.name, "มันตามเรามาถึงที่นี่แล้ว"]]]
      ]
    },
    4: {
      title: "เงาที่จดจำชื่อ",
      logline: "เงาปริศนาเริ่มไล่ตามทั้งคู่ ขณะที่อากิพบว่ามันรู้จักอดีตของเขา",
      scenes: [
        ["อุโมงค์ใต้ซากวิหาร", "ทั้งคู่วิ่งผ่านอุโมงค์ แสงจากจี้กะพริบตามจังหวะเสียงฝีเท้าที่ไล่หลัง", [[boy.name, "มันอยู่ข้างหลังเรา!"], [girl.name, "อย่าหันกลับไป ไม่ว่าเสียงนั้นจะพูดอะไร"]]],
        ["ห้องกระจกแตกร้าว", "เงาสะท้อนของอากิขยับช้ากว่าตัวจริงและยิ้มขึ้นมาเอง", [["ผู้บรรยาย", "ในกระจก อดีตที่ถูกลืมกำลังมองกลับมา"], [boy.name, "นายเป็นใครกันแน่?"]]],
        ["ระเบียงหินเหนือเหว", "ลูน่ายื่นมือจับอากิไว้ ขณะที่เงาค่อย ๆ กลายเป็นรูปร่างคล้ายมนุษย์", [[girl.name, "มันคือเศษความทรงจำที่ถูกทิ้งไว้ อย่าปล่อยให้มันแยกเรา"], [boy.name, "ฉันเชื่อเธอ เราจะผ่านเรื่องนี้ไปด้วยกัน"]]],
        ["บันไดสู่ผิวน้ำ", "เงาหยุดอยู่หลังเส้นแสงและเอ่ยชื่ออากิ ก่อนทิ้งเศษกระดาษไว้", [["ผู้บรรยาย", "เงาไม่ได้ต้องการทำร้ายพวกเขาเพียงอย่างเดียว แต่มันกำลังเตือนถึงบางสิ่ง"], [girl.name, "ข้อความนั้น... เป็นลายมือของฉันเอง"]]]
      ]
    },
    5: {
      title: "จดหมายจากคืนเก่า",
      logline: "จดหมายของลูน่าเผยเหตุผลที่เธอต้องกลับมาทุกคืนพระจันทร์เต็มดวง",
      scenes: [
        ["กระท่อมริมทะเลสาบ", "อากิคลี่จดหมายเก่าบนโต๊ะไม้ แสงเช้าส่องผ่านหน้าต่าง", [[boy.name, "จดหมายนี้เขียนถึงฉันจริง ๆ ใช่ไหม?"], [girl.name, "ใช่ แต่ฉันไม่รู้ว่าเธอจะยังจำมันได้หรือเปล่า"]]],
        ["สวนดอกไม้สีขาว", "ภาพความทรงจำของลูน่าปรากฏเป็นประกายรอบดอกไม้ที่กำลังบาน", [[girl.name, "ฉันเคยขอให้เธอช่วยเก็บความทรงจำนี้ไว้"], [boy.name, "ฉันอาจลืมเรื่องราว แต่ฉันยังเลือกอยู่ข้างเธอได้"]]],
        ["ริมหน้าผาใต้เมฆ", "ลมแรงพัดจดหมายเกือบปลิว อากิคว้าไว้ทันและเห็นข้อความด้านหลัง", [["ผู้บรรยาย", "ด้านหลังจดหมายมีคำตอบที่ทั้งคู่ตามหามาตลอด"], [boy.name, "คำสัญญาไม่ได้ให้ฉันกลับมา... แต่มันให้ฉันเลือกเธออีกครั้ง"]]],
        ["ทะเลสาบยามเย็น", "แสงสีเงินบนตัวลูน่าจางลงชั่วครู่ เธอมองอากิด้วยรอยยิ้มและน้ำตา", [[girl.name, "ถ้าเธอจำได้ทั้งหมด ฉันอาจหายไปจากคืนนี้"], [boy.name, "งั้นเราจะหาทางที่ไม่ต้องเสียใครไป"]]]
      ]
    },
    6: {
      title: "คำตอบใต้แสงจันทร์",
      logline: "ทั้งคู่เผชิญหน้ากับต้นกำเนิดของคำสาปและตัดสินใจร่วมกัน",
      scenes: [
        ["แท่นหินกลางทะเลสาบ", "จี้รูปดาวส่องแสงเชื่อมกับวงแหวนบนผิวน้ำ", [["ผู้บรรยาย", "คืนพระจันทร์เต็มดวงครั้งสุดท้ายมาถึงแล้ว"], [girl.name, "นี่คือจุดเริ่มต้นของคำสาป และอาจเป็นจุดจบของฉัน"]]],
        ["วงแหวนแห่งความทรงจำ", "ภาพอดีตของทั้งคู่ปรากฏรอบวงแหวน ทั้งเสียงหัวเราะและวันที่ต้องจากลา", [[boy.name, "ฉันจำได้แล้ว เราเคยสัญญาว่าจะไม่ทิ้งกัน"], [girl.name, "ฉันรอคำตอบนี้มานานเหลือเกิน"]]],
        ["ใจกลางแสงจันทร์", "เงาปริศนากลับกลายเป็นความทรงจำที่แตกสลายและค่อย ๆ สงบลง", [[girl.name, "มันไม่ใช่ศัตรู แต่มันคือความกลัวที่เราไม่เคยยอมรับ"], [boy.name, "ถ้าอย่างนั้นเราจะยอมรับมัน แล้วเดินต่อไปด้วยกัน"]]],
        ["สะพานไม้ยามรุ่งสาง", "แสงจันทร์ค่อย ๆ เปลี่ยนเป็นแสงเช้า ลูน่ายังคงยืนอยู่ข้างอากิ", [["ผู้บรรยาย", "คำสัญญาได้รับคำตอบ แต่การเดินทางของทั้งคู่ยังไม่จบลง"], [girl.name, "คราวนี้... ฉันจะได้เห็นพระอาทิตย์ขึ้นกับเธอแล้ว"]]]
      ]
    },
    7: {
      title: "เช้าที่ไม่เคยมาถึง",
      logline: "หลังคำสาปคลายลง ลูน่าได้สัมผัสวันใหม่ แต่โลกเริ่มเปลี่ยนไปอย่างประหลาด",
      scenes: [
        ["ริมทะเลสาบยามเช้า", "ลูน่ายื่นมือรับแสงอาทิตย์และมองเงาของตนบนผิวน้ำ", [[girl.name, "ฉันไม่เคยเห็นแสงเช้าแบบนี้มาก่อน"], [boy.name, "จากนี้เรายังมีวันพรุ่งนี้ให้ค้นหาอีกมาก"]]],
        ["ตลาดเล็กในหมู่บ้าน", "ผู้คนเดินผ่านลูน่าโดยไม่มีใครสังเกตเห็นเธอ", [[boy.name, "ทำไมไม่มีใครมองเห็นเธอเลย?"], [girl.name, "บางทีฉันอาจยังอยู่ระหว่างความทรงจำกับโลกจริง"]]],
        ["หอนาฬิกาเก่า", "เข็มนาฬิกาหยุดนิ่งเมื่อจี้รูปดาวเริ่มส่องแสงอีกครั้ง", [["ผู้บรรยาย", "การปลดปล่อยหนึ่งคำสาป อาจเปิดประตูสู่อีกปริศนา"], [girl.name, "มีใครบางคนกำลังเรียกฉันจากอีกฝั่ง"]]],
        ["ลานหอนาฬิกา", "เงาของคนแปลกหน้าปรากฏบนหน้าปัดนาฬิกา", [[boy.name, "ถ้าเรื่องนี้ยังไม่จบ เราจะหาคำตอบไปด้วยกัน"], ["ผู้บรรยาย", "เสียงระฆังดังขึ้น ทั้งที่เข็มนาฬิกายังคงหยุดอยู่"]]]
      ]
    },
    8: {
      title: "เสียงเรียกจากอีกฝั่ง",
      logline: "สัญญาณจากหอนาฬิกานำทั้งคู่ไปสู่ผู้เฝ้าประตูแห่งความทรงจำ",
      scenes: [
        ["ห้องใต้หอนาฬิกา", "บันไดวนทอดลงสู่ห้องที่เต็มไปด้วยนาฬิกาหยุดเดิน", [[boy.name, "นาฬิกาทุกเรือนหยุดตรงเวลาเดียวกัน"], [girl.name, "เวลาที่ฉันหายไปจากโลกนี้"]]],
        ["ห้องเก็บเสียง", "กล่องดนตรีเล่นทำนองที่ลูน่าจำได้ทันที", [[girl.name, "เพลงนี้มีเพียงคนในครอบครัวฉันที่รู้"], [boy.name, "งั้นคนที่ส่งเสียงเรียกอาจกำลังรอเธออยู่"]]],
        ["ประตูวงกลม", "ชายชราผู้เฝ้าประตูปรากฏเป็นภาพเงาและยื่นกุญแจให้", [["ผู้บรรยาย", "ผู้เฝ้าประตูยอมเปิดทาง แต่มีข้อแลกเปลี่ยนหนึ่งข้อ"], [girl.name, "ฉันจะไม่ยอมแลกความทรงจำของอากิอีกแล้ว"]]],
        ["หน้าประตูแสง", "กุญแจหมุนเอง ประตูเปิดให้เห็นท้องฟ้าที่เต็มไปด้วยดวงดาว", [[boy.name, "ไม่ว่าอีกฝั่งจะเป็นอะไร เราจะเลือกทางด้วยกัน"], ["ผู้บรรยาย", "ทั้งคู่ก้าวเข้าสู่โลกที่ไม่มีใครเคยกลับออกมา"]]]
      ]
    }
  };
  const arc = arcs[number] || {
    title: number === 12 ? "คำสัญญาครั้งใหม่" : "เส้นทางที่เราเลือก · " + number,
    logline: number === 12 ? "อากิและลูน่าตัดสินใจเขียนอนาคตด้วยตัวเอง" : "ทั้งคู่ค้นพบเบาะแสใหม่และร่วมกันเลือกเส้นทางต่อไป",
    scenes: [
      ["โลกอีกฟากของประตู", "ภูมิทัศน์ใหม่เผยให้เห็นร่องรอยของความทรงจำที่ยังไม่ถูกค้นพบ", [[boy.name, "ที่นี่ไม่เหมือนที่ไหนที่เราเคยเห็น"], [girl.name, "แต่ฉันรู้สึกว่าเรามาถูกทางแล้ว"]]],
      ["หอคอยแห่งแสง", "สัญลักษณ์รูปดาวปรากฏบนผนังและตอบสนองต่อจี้", [[girl.name, "สัญลักษณ์นี้เชื่อมโยงกับเรื่องราวของฉัน"], [boy.name, "เราจะเก็บทุกเบาะแสไว้ แล้วค่อย ๆ ต่อภาพให้ครบ"]]],
      ["สะพานข้ามหมอก", "ทั้งคู่ช่วยกันข้ามสะพานที่แตกร้าว แสงจากจี้นำทาง", [[boy.name, "จับมือฉันไว้ อย่ามองลงไป"], [girl.name, "ฉันไม่กลัวแล้วเมื่อเราเดินไปด้วยกัน"]]],
      ["ลานดาวตก", "ดาวตกพาดผ่านท้องฟ้า เผยแผนที่เส้นทางถัดไป", [["ผู้บรรยาย", "คำตอบหนึ่งนำไปสู่อีกคำถาม และการเดินทางยังคงดำเนินต่อ"], [girl.name, number === 12 ? "จากนี้ไป เราจะเป็นคนกำหนดเรื่องราวของเราเอง" : "ฉันเห็นทางต่อไปแล้ว ไปด้วยกันนะ"]]]
    ]
  };
  const scenes = arc.scenes.map((entry, index) => {
    const [place, visual, lines] = entry;
    const characterIds = { [boy.name]: boy.id, [girl.name]: girl.id, "ผู้บรรยาย": "narrator" };
    const start = previous.duration_seconds * index / arc.scenes.length;
    const end = previous.duration_seconds * (index + 1) / arc.scenes.length;
    return {
      id: "ep" + number + "_scene_" + String(index + 1).padStart(2, "0"),
      place, visual,
      shot_type: ["establishing_wide", "medium_reveal", "emotional_two_shot", "close_up_cliffhanger"][index],
      continuity_notes: "ต่อจากตอน " + previous.episode + ": คง character_id, voice_id, รูปลักษณ์ และพร็อพจี้รูปดาว; เหตุการณ์ใหม่ต้องไม่ขัดกับสิ่งที่เกิดขึ้นแล้ว",
      dialogue: lines.map(([who, line], lineIndex) => ({
        who, line, character_id: characterIds[who] || "narrator",
        emotion: who === boy.name ? (lineIndex === 0 ? "determined" : "hopeful") : who === girl.name ? (number === 12 ? "hopeful_resolved" : "mysterious_emotional") : "dramatic",
        delivery: who === "ผู้บรรยาย" ? "narration" : "character_voice"
      })),
      start_seconds: start, end_seconds: end,
      time: formatTime(start) + "–" + formatTime(end)
    };
  });
  return {
    ...previous,
    episode: number,
    title: "ตอนที่ " + number + " · " + arc.title,
    logline: arc.logline,
    characters,
    scenes,
    previous_episode: previous.episode,
    continuity_summary: "ต่อจากตอน " + previous.episode + " (" + previous.title + "): " + arc.logline + " ตัวละครเดิมและรหัสเสียงเดิมยังคงใช้ต่อเนื่อง; เบาะแสจี้รูปดาวและเหตุการณ์ก่อนหน้ายังคงมีผล"
  };
}

function updateEpisodeControls() {
  const next = document.querySelector("#next-episode");
  const archive = document.querySelector("#episode-archive");
  if (next) next.disabled = episodeArchive.length === 0 || episodeArchive.length >= 12;
  if (!archive) return;
  archive.replaceChildren();
  episodeArchive.forEach((episode, index) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "episode-chip" + (currentScript && currentScript.episode === episode.episode ? " selected" : "");
    item.textContent = "ตอนที่ " + episode.episode + (index === episodeArchive.length - 1 ? " · ล่าสุด" : "");
    item.addEventListener("click", () => {
      currentScript = episode;
      saveState();
      renderEpisode(episode);
      updateEpisodeControls();
    });
    archive.append(item);
  });
}

function validateEpisode(script) {
  const checks = [];
  const characters = Array.isArray(script.characters) ? script.characters : [];
  const scenes = Array.isArray(script.scenes) ? script.scenes : [];
  const ids = new Set(characters.map(character => character.id));
  checks.push({ label: "มีตัวละครและรหัสประจำตัวครบ", ok: characters.length > 0 && characters.every(c => c.id && c.name) });
  checks.push({ label: "ตัวละครทุกตัวมีรหัสเสียง", ok: characters.length > 0 && characters.every(c => c.voice_id) });
  checks.push({ label: "มีฉากและรหัสฉากไม่ซ้ำ", ok: scenes.length > 0 && new Set(scenes.map(s => s.id)).size === scenes.length && scenes.every(s => s.id) });
  const dialogueLines = scenes.flatMap(scene => Array.isArray(scene.dialogue) ? scene.dialogue : []);
  checks.push({ label: "บทสนทนาอ้างถึงตัวละครที่มีอยู่", ok: dialogueLines.length > 0 && dialogueLines.every(line => line.character_id === "narrator" || ids.has(line.character_id)) });
  checks.push({ label: "ทุกฉากมีสถานที่ ภาพ และบทสนทนา", ok: scenes.length > 0 && scenes.every(scene => scene.place && scene.visual && Array.isArray(scene.dialogue) && scene.dialogue.length > 0) });
  checks.push({ label: "ช่วงเวลาฉากเรียงต่อกันและไม่เกินความยาวตอน", ok: scenes.length > 0 && scenes.every((scene, i) => Number.isFinite(scene.start_seconds) && Number.isFinite(scene.end_seconds) && scene.end_seconds > scene.start_seconds && (i === 0 ? scene.start_seconds === 0 : Math.abs(scene.start_seconds - scenes[i-1].end_seconds) < 0.01) && scene.end_seconds <= script.duration_seconds + 0.01) });
  checks.push({ label: "มีกฎคุมความต่อเนื่อง", ok: Array.isArray(script.continuity_rules) && script.continuity_rules.length > 0 && scenes.every(scene => scene.continuity_notes) });
  return checks;
}

function makeCharacterPrompt(character, styleGuide) {
  return [
    styleGuide || "cinematic semi-realistic anime, consistent visual design",
    "CHARACTER: " + character.name + " (" + character.role + ")",
    "APPEARANCE LOCK: " + character.continuity_lock,
    "VISUAL DESCRIPTION: " + character.visual_prompt,
    "Keep the same face, hairstyle, eye color, body proportions and primary outfit in every image.",
    "No text, captions, logos or watermark."
  ].join("\n");
}

function makeScenePrompt(script, scene) {
  const visual = String(scene.visual || "");
  const characters = Array.isArray(script.characters) ? script.characters : [];
  const escapeRegExp = value => String(value || "").replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
  const lower = value => String(value || "").toLocaleLowerCase();

  // Dialogue identifies a voice, not necessarily an on-screen person.
  let visualEvidence = visual;
  characters.forEach(character => {
    if (!character.name) return;
    const name = escapeRegExp(character.name);
    const spokenName = new RegExp("(?:เอ่ยชื่อ|เรียกชื่อ|พูดชื่อ|กล่าวชื่อ|กระซิบชื่อ)\\s*" + name, "gi");
    visualEvidence = visualEvidence.replace(spokenName, " ");
  });

  const groupPresence = /ทั้งคู่|ทั้งสองคน|ทั้งสอง|พวกเขาทั้งคู่|the two of them|both characters/i.test(visualEvidence);
  const cast = characters.filter(character => {
    if (!character.name) return false;
    return lower(visualEvidence).includes(lower(character.name)) || (groupPresence && characters.length === 2);
  });

  const locks = cast.map(character => {
    const namePattern = escapeRegExp(character.name);
    const namedReflection = new RegExp("(?:เงาสะท้อน|ภาพสะท้อน|reflection)\\s*(?:ของ|of)\\s*" + namePattern, "i").test(visual);
    const namedShadow = new RegExp("(?:เงา|ร่างเงา|shadow)\\s*(?:ของ|of)\\s*" + namePattern, "i").test(visual);
    const realPersonAlsoShown = namedReflection && /ตัวจริง|ร่างจริง|ตัวเขาเอง|ตัวเธอเอง|real person|actual person/i.test(visual);
    const presence = namedReflection && realPersonAlsoShown
      ? "SCENE PRESENCE: depict the named character physically AND show their separate reflection in the mirror. The reflection must move independently or later than the real person exactly as described; do not create any additional duplicate people."
      : namedReflection
        ? "SCENE PRESENCE: show this character only as their explicitly described reflection; do not add a physical copy unless explicitly described."
        : namedShadow
          ? "SCENE PRESENCE: show only the specifically described shadow/form of this character; do not transform other characters."
          : "SCENE PRESENCE: this character is explicitly named in the visual action; depict them physically as described. Do not add other characters.";
    return character.name + ": " + (character.continuity_lock || "preserve established appearance") + "\n" + presence;
  }).join("\n");

  let unassignedShadowText = visual;
  characters.forEach(character => {
    if (!character.name) return;
    const name = escapeRegExp(character.name);
    const attributedShadow = new RegExp("(?:เงาสะท้อน|ภาพสะท้อน|เงา|ร่างเงา|shadow|reflection)\\s*(?:ของ|of)\\s*" + name, "gi");
    unassignedShadowText = unassignedShadowText.replace(attributedShadow, " ");
  });
  const hasUnidentifiedShadow = /เงา|ร่างเงา|shadow/i.test(unassignedShadowText);
  const entityNote = hasUnidentifiedShadow
    ? "MYSTERY ENTITY: include one separate, unidentified shadow-like presence only because the visual action explicitly describes an unattributed shadow. Do not assign it to a named character or duplicate the cast."
    : "";

  const negativeItems = [
    ...cast.flatMap(character => (character.negative_prompt || "").split(",")),
    "unlisted characters",
    "unintended duplicate people",
    "different face",
    "inconsistent costume",
    "extra fingers",
    "deformed hands",
    "text",
    "subtitles",
    "logo",
    "watermark"
  ];
  const seenNegatives = new Set();
  const negatives = negativeItems.map(item => item.trim()).filter(Boolean).filter(item => {
    const key = lower(item);
    if (seenNegatives.has(key)) return false;
    seenNegatives.add(key);
    return true;
  });

  return [
    script.style_guide || "cinematic semi-realistic anime",
    "EPISODE " + script.episode + " / " + script.title,
    "SCENE: " + scene.place,
    "VISUAL ACTION: " + visual,
    "CAMERA: " + (scene.shot_type || "cinematic composition"),
    "CHARACTER CONTINUITY:\n" + (locks || "No named character is confirmed visible. Do not invent or add a character; show only the environment and any explicitly described unidentified presence."),
    entityNote,
    "SCENE CONTINUITY: " + (scene.continuity_notes || ""),
    "PROP AND LIGHTING CONTINUITY: preserve recurring important props, including the star-shaped pendant, and maintain established lighting direction and geography whenever relevant to this scene.",
    "COMPOSITION: vertical 9:16 frame, cinematic lighting, detailed background, expressive natural poses, coherent perspective.",
    "NEGATIVE: " + negatives.join(", ")
  ].filter(Boolean).join("\n\n");
}
function getScenePromptParts(script, scene) {
  const fullPrompt = makeScenePrompt(script, scene);
  const marker = "\n\nNEGATIVE: ";
  const splitAt = fullPrompt.lastIndexOf(marker);
  return splitAt < 0
    ? { visual_prompt: fullPrompt, negative_prompt: "extra people, duplicate characters, wrong appearance, malformed anatomy, text, logo, watermark" }
    : { visual_prompt: fullPrompt.slice(0, splitAt), negative_prompt: fullPrompt.slice(splitAt + marker.length).trim() };
}

function prepareScenePromptData(script) {
  if (!script || !Array.isArray(script.scenes)) return false;
  let changed = false;
  script.scenes.forEach(scene => {
    if (!scene || typeof scene !== "object") return;
    const parts = getScenePromptParts(script, scene);
    if (!String(scene.visual_prompt || "").trim()) {
      scene.visual_prompt = parts.visual_prompt;
      changed = true;
    }
    if (!String(scene.negative_prompt || "").trim()) {
      scene.negative_prompt = parts.negative_prompt;
      changed = true;
    }
    if (Number(scene.prompt_version) !== 2) { scene.prompt_version = 2; changed = true; }
  });
  return changed;
}

function buildVisualPackage(script) {
  return {
    format: "AI Anime Studio Visual Prompt Pack",
    version: 2,
    episode: script.episode,
    title: script.title,
    aspect_ratio: "9:16",
    style_guide: script.style_guide,
    continuity_rules: script.continuity_rules,
    characters: script.characters.map(character => ({
      id: character.id,
      name: character.name,
      role: character.role,
      continuity_lock: character.continuity_lock,
      voice: character.voice,
      voice_id: character.voice_id,
      visual_prompt: makeCharacterPrompt(character, script.style_guide),
      negative_prompt: character.negative_prompt
    })),
    voice_profiles: script.characters.map(character => ({
      character_id: character.id,
      character_name: character.name,
      voice_id: character.voice_id,
      voice_description: character.voice,
      continuity_rule: "ใช้ voice_id เดิมและคงบุคลิก น้ำเสียง จังหวะ และอารมณ์การพูดของตัวละครนี้ในทุกตอน"
    })),
    scenes: script.scenes.map(scene => ({
      id: scene.id,
      prompt_version: scene.prompt_version || 2,
      time: scene.time,
      place: scene.place,
      prompt: scene.visual_prompt || makeScenePrompt(script, scene),
      visual_prompt: scene.visual_prompt || getScenePromptParts(script, scene).visual_prompt,
      negative_prompt: scene.negative_prompt || getScenePromptParts(script, scene).negative_prompt,
      image_prompt: makeSceneImagePrompt(script, scene)
    }))
  };
}

async function copyStudioText(value, button) {
  const original = button.textContent;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
    } else {
      const field = document.createElement("textarea");
      field.value = value;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      if (!copied) throw new Error("copy unavailable");
    }
    button.textContent = "คัดลอกแล้ว ✓";
  } catch (error) {
    button.textContent = "คัดลอกไม่สำเร็จ";
  }
  window.setTimeout(() => { button.textContent = original; }, 1800);
}

function downloadVisualPackage(script) {
  const data = JSON.stringify(buildVisualPackage(script), null, 2);
  const blob = new Blob([data], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "anime-visual-prompts-episode-" + script.episode + ".json";
  document.body.append(link);
  link.click();
  link.remove();
  // Give Safari time to begin the download before releasing the object URL.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const IMAGE_COOLDOWN_KEY = "ai-anime-studio-image-next-allowed-v1";
let nextImageAllowedAt = (() => {
  try { return Number(localStorage.getItem(IMAGE_COOLDOWN_KEY)) || 0; }
  catch (_) { return 0; }
})();
let imageCooldownTimer = null;

// Keep the full production prompt for export, but send a short, scene-first
// prompt to image services so the main action and cast are not buried.
function makeSceneImagePrompt(script, scene) {
  const visual = String(scene.visual || "");
  const characters = Array.isArray(script.characters) ? script.characters : [];
  const escapeRegExp = value => String(value || "").replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
  let visualEvidence = visual;
  characters.forEach(character => {
    if (!character.name) return;
    const spokenName = new RegExp("(?:เอ่ยชื่อ|เรียกชื่อ|พูดชื่อ|กล่าวชื่อ|กระซิบชื่อ)\\s*" + escapeRegExp(character.name), "gi");
    visualEvidence = visualEvidence.replace(spokenName, " ");
  });
  const groupPresence = /ทั้งคู่|ทั้งสองคน|ทั้งสอง|พวกเขาทั้งคู่|the two of them|both characters/i.test(visualEvidence);
  const cast = characters.filter(character =>
    character.name && (visualEvidence.includes(character.name) || (groupPresence && characters.length === 2))
  );
  const characterDescriptions = cast.map(character => {
    if (character.id === "char_aki") return "AKI: young man, slightly messy BLACK hair, BROWN eyes, NAVY-BLUE cloak/jacket, clearly visible STAR-SHAPED PENDANT. Preserve the same face and outfit.";
    if (character.id === "char_luna") return "LUNA: young woman, unmistakably LONG SILVER-WHITE hair, PALE BLUE eyes, flowing PURE WHITE dress. Preserve the same face and outfit.";
    return String(character.name || "Character") + ": " + String(character.visual_prompt || character.continuity_lock || character.name).replace(/\s+/g, " ").slice(0, 300);
  });

  let sceneDescription = "Show this exact scene and action without adding events: " + visual;
  if (/ทั้งคู่.*วิ่งผ่านอุโมงค์|ทั้งคู่วิ่งผ่านอุโมงค์/.test(visual)) {
    sceneDescription = "Exactly two characters, Aki and Luna, actively SPRINT toward the camera through an ancient ruined stone temple tunnel at night. Both faces are visible. Aki has messy BLACK hair, BROWN eyes, a NAVY-BLUE cloak and a glowing STAR-SHAPED PENDANT. Luna has LONG SILVER-WHITE hair, PALE BLUE eyes and a flowing PURE WHITE dress streaming behind her. Show forward-leaning running poses, lifted feet and urgent frightened expressions. No other people.";
  } else if (/เงาสะท้อนของอากิ/.test(visual)) {
    sceneDescription = "Aki stands before a large cracked mirror in a ruined chamber. Show his real body and one separate mirror reflection in the same frame. The reflection moves later and smiles independently. Exactly one real Aki and his mirror reflection; no other people.";
  } else if (/ลูน่ายื่นมือจับอากิ/.test(visual)) {
    sceneDescription = "On a narrow stone balcony above a deep abyss, Luna reaches out and firmly holds Aki. Behind them, one separate unidentified shadow slowly takes a human-like shape. Show Aki, Luna and the shadow as three distinct visual subjects; do not duplicate either character.";
  } else if (/เงาหยุดอยู่หลังเส้นแสง/.test(visual)) {
    sceneDescription = "On stone stairs leading toward the water, one unidentified shadow stops behind a bright line of moonlight and leaves one small scrap of paper on the ground. Show the stairs, waterward direction, bright light boundary, single shadow and paper clearly. Do NOT show Aki or Luna.";
  }

  const castText = characterDescriptions.length
    ? "ONLY THE FOLLOWING NAMED CHARACTERS MAY APPEAR: " + characterDescriptions.join(" ")
    : "NO NAMED CHARACTERS ARE VISIBLE. Show only the environment and subjects explicitly described in the scene action.";
  const negativeItems = [
    ...cast.flatMap(character => String(character.negative_prompt || "").split(",")),
    ...String(scene.negative_prompt || "").split(","),
    "unlisted people", "extra people", "duplicate characters", "wrong character identity",
    "wrong hair color", "wrong eye color", "wrong primary outfit", "unrelated animals",
    "bees", "insects", "random butterflies", "unrelated props", "random objects",
    "extra limbs", "extra fingers", "deformed hands", "distorted face",
    "collage", "multiple panels", "comic layout", "text", "subtitles", "logo", "watermark",
    "photorealistic live action", "3d render"
  ];
  const seen = new Set();
  const negatives = negativeItems.map(value => value.trim()).filter(Boolean).filter(value => {
    const key = value.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return [
    "Create ONE single cinematic semi-realistic Japanese anime film still. Vertical portrait 9:16.",
    "EXACT LOCATION: " + String(scene.place || "the location described by the scene") + ".",
    "SHOT TYPE: " + String(scene.shot_type || "cinematic establishing composition") + ".",
    "EXACT ACTION: " + sceneDescription,
    castText,
    "VISUAL EVIDENCE: " + visual,
    "CONTINUITY: " + String(scene.continuity_notes || "Preserve established character and world continuity."),
    "COMPOSITION: Show the complete described action, required characters and important props clearly. Keep the environment recognizable. Use a close-up only when the shot type or action explicitly requires it. Do not invent extra subjects.",
    "STYLE: illustrated semi-realistic anime, refined anime facial design and linework, painterly cinematic shading, natural anatomy, coherent perspective, detailed film lighting and consistent color grading.",
    "NEGATIVE PROMPT: " + negatives.join(", ")
  ].join("\n\n");
}

function makeSceneImageUrl(prompt) {
  // Use the anonymous Classic endpoint's supported no-key default model.
  // Do not force Flux here: the free classic route currently serves its own default model.
  // Keep a unique seed so a repeated click does not reuse the previous cached image.
  const seed = Date.now() + Math.floor(Math.random() * 1000000);
  return "https://image.pollinations.ai/prompt/" + encodeURIComponent(prompt) +
    "?width=768&height=1365&nologo=true&seed=" + seed;
}

function updateImageCooldownUI() {
  const update = () => {
    const remaining = Math.max(0, Math.ceil((nextImageAllowedAt - Date.now()) / 1000));
    document.querySelectorAll(".generate-scene-image").forEach(button => {
      button.disabled = remaining > 0;
      button.textContent = remaining > 0 ? "รอ " + remaining + " วินาที" : "สร้างภาพฉากนี้ (ฟรี)";
    });
    if (!remaining && imageCooldownTimer) {
      window.clearInterval(imageCooldownTimer);
      imageCooldownTimer = null;
    }
  };
  update();
  if (nextImageAllowedAt > Date.now() && !imageCooldownTimer) {
    imageCooldownTimer = window.setInterval(update, 1000);
  }
}

function startImageCooldown() {
  nextImageAllowedAt = Date.now() + 46000;
  try { localStorage.setItem(IMAGE_COOLDOWN_KEY, String(nextImageAllowedAt)); } catch (_) {}
  if (imageCooldownTimer) window.clearInterval(imageCooldownTimer);
  imageCooldownTimer = null;
  updateImageCooldownUI();
}

function attachSceneImageControls(container, script, scene) {
  const panel = document.createElement("div");
  panel.className = "scene-image-panel";
  const title = document.createElement("b");
  title.textContent = "ภาพฉาก";
  const note = document.createElement("p");
  note.className = "scene-image-note";
  note.textContent = "ส่งคำสั่งไปยังบริการสร้างภาพภายนอกแบบไม่ใช้ API key · ระบบเว้นระยะการกดสร้างประมาณ 46 วินาทีต่อครั้ง แต่คิวและข้อจำกัดของผู้ให้บริการอาจเปลี่ยนได้ รุ่นโมเดล ความละเอียด และโลโก้ขึ้นกับบริการ ภาพที่โหลดสำเร็จยังไม่ยืนยันว่าเนื้อหาตรงกับฉาก";
  panel.append(title, note);

  const preview = document.createElement("img");
  preview.className = "scene-image-preview";
  preview.alt = "ภาพอนิเมะ " + scene.place;
  preview.hidden = true;
  preview.loading = "lazy";
  const status = document.createElement("p");
  status.className = "scene-image-status";
  const openLink = document.createElement("a");
  openLink.className = "scene-image-open";
  openLink.target = "_blank";
  openLink.rel = "noopener";
  openLink.textContent = "เปิดภาพเพื่อบันทึก";
  openLink.hidden = true;

  const generate = document.createElement("button");
  generate.type = "button";
  generate.className = "prompt-copy generate-scene-image";
  generate.textContent = "สร้างภาพฉากนี้ (ฟรี)";
  generate.disabled = Date.now() < nextImageAllowedAt;
  generate.addEventListener("click", () => {
    if (Date.now() < nextImageAllowedAt) return;
    // Keep the original short, English-led image prompt separate from the full export prompt.
    // If the provider rejected the previous request, retry that exact URL after cooldown.
    const prompt = makeSceneImagePrompt(script, scene);
    const previousImageUrl = scene.generated_image_url || "";
    const imageUrl = scene.image_retry_url || makeSceneImageUrl(prompt);
    delete scene.image_retry_url;
    status.textContent = "กำลังส่งคำสั่งสร้างภาพ…";
    preview.hidden = false;
    openLink.hidden = true;
    preview.onload = () => {
      scene.generated_image_url = imageUrl;
      delete scene.image_retry_url;
      saveState();
      status.textContent = "โหลดไฟล์ภาพได้แล้ว · โปรดตรวจว่าภาพตรงกับฉาก เพราะระบบยังไม่มี AI ตรวจเนื้อหาภาพ";
      openLink.href = imageUrl;
      openLink.hidden = false;
    };
    preview.onerror = () => {
      scene.image_retry_url = imageUrl;
      saveState();
      status.textContent = "สร้างภาพใหม่ไม่สำเร็จ ระบบเก็บคำขอเดิมไว้ให้ลองอีกครั้ง" +
        (previousImageUrl ? " และยังคงภาพเดิมไว้" : " หลังรอเวลาพัก");
      if (previousImageUrl) {
        preview.src = previousImageUrl;
        preview.hidden = false;
        openLink.href = previousImageUrl;
        openLink.hidden = false;
      } else {
        preview.hidden = true;
        openLink.hidden = true;
      }
    };
    preview.src = imageUrl;
    startImageCooldown();
  });

  if (scene.generated_image_url) {
    preview.src = scene.generated_image_url;
    preview.hidden = false;
    openLink.href = scene.generated_image_url;
    openLink.hidden = false;
    status.textContent = "มีลิงก์ภาพที่เคยสร้างไว้ในตอนนี้";
    preview.onerror = () => {
      status.textContent = "ลิงก์ภาพเดิมเปิดไม่ได้แล้ว อาจถูกลบหรือบริการไม่พร้อม";
      preview.hidden = true;
    };
  }
  panel.append(generate, status, preview, openLink);
  container.append(panel);
  // Resume the persisted countdown after a page refresh.
  updateImageCooldownUI();
}

function renderEpisode(script) {
  const promptsChanged = prepareScenePromptData(script);
  if (promptsChanged) {
    const archiveIndex = episodeArchive.findIndex(episode => Number(episode.episode) === Number(script.episode));
    if (archiveIndex >= 0) episodeArchive[archiveIndex] = script;
    if (currentScript && Number(currentScript.episode) === Number(script.episode)) currentScript = script;
    saveState();
  }
  storyOutput.replaceChildren();
  addText(storyOutput, "h3", "story-section-title", "ตอนที่ " + script.episode + " · " + script.title);
  addText(storyOutput, "p", "story-logline", "แก่นเรื่อง: " + script.logline);
  if (script.continuity_summary) addText(storyOutput, "p", "story-rule", "สรุปความต่อเนื่อง: " + script.continuity_summary);
  const validation = validateEpisode(script);
  const report = document.createElement("section");
  report.className = "validation-report";
  addText(report, "h4", "", "ตรวจสอบความต่อเนื่องของตอน");
  addText(report, "p", "validation-score", validation.every(item => item.ok) ? "ผ่าน " + validation.filter(item => item.ok).length + "/" + validation.length + " รายการ" : "ผ่าน " + validation.filter(item => item.ok).length + "/" + validation.length + " รายการ · พบจุดที่ต้องตรวจ");
  validation.forEach(item => {
    const row = document.createElement("p");
    row.className = item.ok ? "validation-pass" : "validation-fail";
    row.textContent = (item.ok ? "✓ " : "⚠ ") + item.label;
    report.append(row);
  });
  storyOutput.append(report);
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
    const promptButton = document.createElement("button");
    promptButton.type = "button";
    promptButton.className = "prompt-copy";
    promptButton.textContent = "คัดลอก Prompt ตัวละคร";
    promptButton.addEventListener("click", () => copyStudioText(makeCharacterPrompt(character, script.style_guide), promptButton));
    card.append(promptButton);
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
  const visualSection = document.createElement("section");
  visualSection.className = "visual-pack";
  addText(visualSection, "h4", "", "ชุดเตรียมภาพสำหรับผลิตอนิเมะ");
  addText(visualSection, "p", "story-help", "สร้าง Prompt แยกตามตัวละครและฉาก พร้อมล็อกรูปลักษณ์และสัดส่วนแนวตั้ง 9:16 ข้อมูลนี้ยังเป็นคำสั่งข้อความ ไม่ใช่ภาพที่สร้างเสร็จแล้ว");
  const visualActions = document.createElement("div");
  visualActions.className = "visual-actions";
  const copyAll = document.createElement("button");
  copyAll.type = "button";
  copyAll.className = "prompt-copy";
  copyAll.textContent = "คัดลอก Prompt ทั้งตอน";
  copyAll.addEventListener("click", () => copyStudioText(JSON.stringify(buildVisualPackage(script), null, 2), copyAll));
  const exportAll = document.createElement("button");
  exportAll.type = "button";
  exportAll.className = "prompt-copy";
  exportAll.textContent = "ส่งออกชุด Prompt (.json)";
  exportAll.addEventListener("click", () => downloadVisualPackage(script));
  visualActions.append(copyAll, exportAll);
  visualSection.append(visualActions);
  script.characters.forEach(character => {
    const item = document.createElement("p");
    item.className = "visual-item";
    item.textContent = "ตัวละคร: " + character.name + " · มีคำสั่งภาพและล็อกรูปลักษณ์";
    visualSection.append(item);
  });
  script.scenes.forEach((scene, index) => {
    const item = document.createElement("p");
    item.className = "visual-item";
    item.textContent = "ฉาก " + (index + 1) + ": " + scene.place + " · Prompt พร้อม";
    const copyScene = document.createElement("button");
    copyScene.type = "button";
    copyScene.className = "prompt-copy";
    copyScene.textContent = "คัดลอก Prompt ฉากนี้";
    copyScene.addEventListener("click", () => copyStudioText(makeScenePrompt(script, scene), copyScene));
    item.append(copyScene);
    visualSection.append(item);
    attachSceneImageControls(visualSection, script, scene);
  });
  storyOutput.append(visualSection);
  addText(storyOutput, "h4", "story-subtitle", "ลำดับฉากและบทสนทนา");
  script.scenes.forEach((scene, index) => {
    const card = document.createElement("article");
    card.className = "scene-card";
    addText(card, "div", "scene-time", "ฉาก " + (index + 1) + " · " + scene.time);
    addText(card, "b", "", scene.place);
    addText(card, "p", "scene-visual", "ภาพ: " + scene.visual);
    addText(card, "p", "scene-visual", "มุมกล้อง: " + scene.shot_type + " · ความต่อเนื่อง: " + scene.continuity_notes);
    scene.dialogue.forEach(line => addText(card, "p", "dialogue-line", line.who + ": “" + line.line + "” · อารมณ์: " + line.emotion));
    const scenePromptButton = document.createElement("button");
    scenePromptButton.type = "button";
    scenePromptButton.className = "prompt-copy";
    scenePromptButton.textContent = "คัดลอก Prompt ภาพฉาก";
    scenePromptButton.addEventListener("click", () => copyStudioText(makeScenePrompt(script, scene), scenePromptButton));
    card.append(scenePromptButton);
    storyOutput.append(card);
  });
  addText(storyOutput, "p", "story-disclaimer", "ต้นแบบนี้ใช้แม่แบบออฟไลน์เพื่อจัดโครงเรื่อง ไม่ใช่ผลลัพธ์จากโมเดล AI และยังไม่มีภาพ เสียง หรือไฟล์ MP4");
  addText(storyOutput, "p", "story-disclaimer", "บันทึกโปรเจกต์ไว้ในเบราว์เซอร์เครื่องนี้แล้ว หากใช้ Safari เดิมและไม่ล้างข้อมูลเว็บไซต์ จะกลับมาเปิดต่อได้");
  storyOutput.hidden = false;
}

generateStoryButton.addEventListener("click", () => {
  if (!currentProject) return;
  currentScript = buildOfflineEpisode(currentProject);
  episodeArchive = [currentScript];
  saveState();
  renderEpisode(currentScript);
  updateEpisodeControls();
  storyOutput.scrollIntoView({ behavior: "smooth", block: "start" });
});

const nextEpisodeButton = document.querySelector("#next-episode");
if (nextEpisodeButton) nextEpisodeButton.addEventListener("click", () => {
  if (!currentScript) return;
  const currentIndex = episodeArchive.findIndex(episode => episode.episode === currentScript.episode);
  if (currentIndex < 0) return;
  // Re-open the already saved next episode instead of creating duplicate episode numbers.
  if (currentIndex < episodeArchive.length - 1) {
    currentScript = episodeArchive[currentIndex + 1];
    saveState();
    renderEpisode(currentScript);
    updateEpisodeControls();
    storyOutput.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (episodeArchive.length >= 12) return;
  const next = buildNextEpisode(currentScript);
  episodeArchive.push(next);
  currentScript = next;
  saveState();
  renderEpisode(next);
  updateEpisodeControls();
  storyOutput.scrollIntoView({ behavior: "smooth", block: "start" });
});

reset.addEventListener("click", () => {
  form.reset();
  currentProject = null;
  currentScript = null;
  episodeArchive = [];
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

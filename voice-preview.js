(() => {
"use strict";
const KEY="ai-anime-studio-project-v1",PREF_KEY="ai-anime-studio-voice-preview-v1";
const root=document.querySelector("#workspace"),anchor=document.querySelector("#ai-director-desk")||document.querySelector("#studio-workbench")||document.querySelector("#story-output");
if(!root||!anchor)return;
const make=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"null");}catch(_){return null;}};
const readPrefs=()=>{try{return JSON.parse(localStorage.getItem(PREF_KEY)||"{}")||{};}catch(_){return {};}};
const writePrefs=p=>{try{localStorage.setItem(PREF_KEY,JSON.stringify(p));return true;}catch(_){setStatus("บันทึกการเลือกเสียงไม่ได้ · พื้นที่จัดเก็บอาจเต็ม");return false;}};
const safe=v=>String(v||"anime-voice").replace(/[\\/:*?"<>|]+/g,"-").slice(0,60);
let panel=document.querySelector("#voice-preview-desk");
if(!panel){
 panel=make("section","voice-preview-desk");panel.id="voice-preview-desk";
 const head=make("div","voice-preview-head"),intro=make("div");
 intro.append(make("p","eyebrow","CHARACTER VOICE · DEVICE TTS"),make("h3","","ห้องทดลองเสียงตัวละคร"));
 head.append(intro,make("span","step","VOICE LAB"));panel.append(head);
 panel.append(make("p","voice-preview-copy","ทดลองฟังบทพูดด้วยเสียงสังเคราะห์ที่ติดตั้งอยู่ใน iPhone หรืออุปกรณ์ที่เปิดเว็บนี้ เลือกเสียงแยกตามตัวละครได้ และบันทึกการเลือกไว้ในเครื่อง"));
 const controls=make("div","voice-preview-actions");controls.id="voice-preview-actions";panel.append(controls);
 const list=make("div","voice-preview-list");list.id="voice-preview-list";panel.append(list);
 const status=make("p","voice-preview-status","กำลังตรวจสอบเสียงในอุปกรณ์…");status.id="voice-preview-status";panel.append(status);
 panel.append(make("p","voice-preview-note","ข้อจำกัด: ใช้เสียง TTS ที่อุปกรณ์มีให้ทดลองฟังเท่านั้น ยังไม่สร้างหรือดาวน์โหลดไฟล์ MP3/WAV และเสียงที่ได้อาจต่างกันตามรุ่นอุปกรณ์ ภาษา และเสียงที่ติดตั้ง"));
 anchor.insertAdjacentElement("afterend",panel);
}
function setStatus(msg){const n=document.querySelector("#voice-preview-status");if(n)n.textContent=msg;}
function getVoices(){try{return window.speechSynthesis?window.speechSynthesis.getVoices():[];}catch(_){return [];}}
function getSample(script,character){
 const scenes=Array.isArray(script.scenes)?script.scenes:[];
 for(const scene of scenes){for(const line of (Array.isArray(scene.dialogue)?scene.dialogue:[])){if(line.character_id===character.id&&String(line.line||"").trim())return String(line.line).trim();}}
 return "สวัสดี นี่คือตัวอย่างเสียงของ "+(character.name||"ตัวละคร")+"";
}
function render(){
 const data=read(),list=document.querySelector("#voice-preview-list"),actions=document.querySelector("#voice-preview-actions");
 list.replaceChildren();actions.replaceChildren();
 if(!data||!data.script||!Array.isArray(data.script.characters)||!data.script.characters.length){panel.hidden=true;return;}
 panel.hidden=false;
 const synth=window.speechSynthesis,voices=getVoices(),prefs=readPrefs();
 const stop=make("button","prompt-copy","หยุดเสียงทั้งหมด");stop.type="button";stop.addEventListener("click",()=>{if(synth)synth.cancel();setStatus("หยุดเสียงทดลองแล้ว");});actions.append(stop);
 if(!synth){setStatus("เบราว์เซอร์นี้ไม่รองรับ Speech Synthesis · ยังทดลองเสียงจากหน้านี้ไม่ได้");return;}
 if(!voices.length){setStatus("ยังไม่พบรายการเสียงจากอุปกรณ์ · ลองกดโหลดเสียงอีกครั้ง หรือเปิดเสียงภาษาไทยในการตั้งค่าอุปกรณ์");const refresh=make("button","prompt-copy","โหลดรายการเสียงอีกครั้ง");refresh.type="button";refresh.addEventListener("click",render);actions.append(refresh);return;}
 const projectKey=safe(data.project&&data.project.title);
 const preferred=(data.project&&String(data.project.language).toLowerCase().includes("english"))?"en":"th";
 data.script.characters.forEach(character=>{
  const card=make("article","voice-preview-card"),head=make("div","voice-card-head");
  const identity=make("div");identity.append(make("b","",""+(character.name||character.id)),make("small","",cleanProfile(character)));
  head.append(identity,make("span","voice-profile",character.voice_id||"voice profile"));card.append(head);
  const select=make("select","voice-select");select.setAttribute("aria-label","เลือกเสียงของ "+(character.name||character.id));
  const sorted=[...voices].sort((a,b)=>Number(String(b.lang||"").toLowerCase().startsWith(preferred))-Number(String(a.lang||"").toLowerCase().startsWith(preferred)));
  sorted.forEach((voice,i)=>{const option=make("option","",(voice.name||"Voice "+(i+1))+" · "+(voice.lang||"unknown"));option.value=voice.voiceURI||voice.name;select.append(option);});
  const key=projectKey+"::"+character.id,saved=prefs[key];
  const selected=sorted.find(v=>(v.voiceURI||v.name)===saved)||sorted.find(v=>String(v.lang||"").toLowerCase().startsWith(preferred))||sorted[0];
  if(selected)select.value=selected.voiceURI||selected.name;
  select.addEventListener("change",()=>{const p=readPrefs();p[key]=select.value;if(writePrefs(p))setStatus("บันทึกเสียงสำหรับ "+(character.name||character.id)+" แล้ว");});
  card.append(make("label","voice-select-label","เสียงที่ติดตั้งในอุปกรณ์"),select);
  const sample=getSample(data.script,character);card.append(make("p","voice-sample","ตัวอย่างบทพูด: "+sample));
  const play=make("button","prompt-copy","ฟังตัวอย่างเสียง");play.type="button";
  play.addEventListener("click",()=>{
   const chosen=sorted.find(v=>(v.voiceURI||v.name)===select.value);if(!chosen)return setStatus("ไม่พบเสียงที่เลือก");
   try{synth.cancel();const utterance=new SpeechSynthesisUtterance(sample);utterance.voice=chosen;utterance.lang=chosen.lang|| (preferred==="th"?"th-TH":"en-US");utterance.rate=1;utterance.pitch=1;
    utterance.onstart=()=>setStatus("กำลังทดลองเสียง "+(character.name||character.id)+" · "+chosen.name);
    utterance.onend=()=>setStatus("ทดลองเสียงเสร็จแล้ว · "+(character.name||character.id));
    utterance.onerror=event=>setStatus("เสียงทดลองหยุดหรือเล่นไม่ได้ · "+(event.error||"ตรวจสอบเสียงในอุปกรณ์"));
    synth.speak(utterance);
   }catch(error){setStatus("เล่นเสียงไม่ได้ · "+String(error&&error.message||error));}
  });
  card.append(play);list.append(card);
 });
 const matched=voices.filter(v=>String(v.lang||"").toLowerCase().startsWith(preferred)).length;
 setStatus("พบเสียงในอุปกรณ์ "+voices.length+" เสียง · เสียงภาษาที่ต้องการ "+matched+" เสียง · เลือกเสียงแยกแต่ละตัวละครได้");
}
function cleanProfile(c){return String(c.voice||"ยังไม่มีคำอธิบายเสียง");}
render();
if(window.speechSynthesis){window.speechSynthesis.onvoiceschanged=render;}
window.addEventListener("storage",e=>{if(e.key===KEY||e.key===PREF_KEY)render();});
})();
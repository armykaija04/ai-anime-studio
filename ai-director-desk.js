(() => {
"use strict";
const KEY="ai-anime-studio-project-v1",root=document.querySelector("#workspace"),anchor=document.querySelector("#studio-workbench")||document.querySelector("#story-output");
if(!root||!anchor)return;
const make=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"null");}catch(_){return null;}};
const safe=v=>String(v||"anime-director").replace(/[\\/:*?"<>|]+/g,"-").slice(0,70);
const download=(name,data,type)=>{const url=URL.createObjectURL(new Blob([data],{type})),a=make("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);};
const clean=v=>String(v==null?"":v).trim();
function buildPrompt(data){
 const s=data.script,archive=Array.isArray(data.episodes)?data.episodes:[s].filter(Boolean);
 const context={project:{title:data.project&&data.project.title,premise:data.project&&data.project.premise,target_duration_seconds:s.duration_seconds||Math.max(60,Math.min(180,(Number(data.project&&data.project.duration)||1)*60)),language:data.project&&data.project.language,subtitle:data.project&&data.project.subtitle},current_episode:{episode:s.episode,title:s.title,logline:s.logline,style_guide:s.style_guide,continuity_rules:s.continuity_rules,relationships:s.relationships,characters:s.characters,scenes:s.scenes},previous_episodes:archive.filter(Boolean).sort((a,b)=>(Number(a.episode)||0)-(Number(b.episode)||0)).slice(-4,-1).map(e=>({episode:e.episode,title:e.title,logline:e.logline,characters:e.characters,scenes:e.scenes}))};
 const rules=[
 "คุณคือ AI ANIME SHOWRUNNER, SCREENWRITER, STORYBOARD DIRECTOR และ CONTINUITY SUPERVISOR",
 "สร้างตอนถัดไปของซีรีส์จากข้อมูลที่แนบ ส่งออก JSON เท่านั้น ห้ามมี Markdown หรือข้อความนอก JSON",
 "เป้าหมาย: อนิเมะกึ่งสมจริงแบบภาพยนตร์ แนวตั้ง 9:16 ความยาว 60–180 วินาที ตาม target_duration_seconds",
 "เขียนเรื่องใหม่ที่มีเหตุผล มีจุดเริ่ม กลาง จุดพีค และจบแบบชวนติดตาม ห้ามรีเซ็ตความสัมพันธ์หรือประวัติตัวละคร",
 "รักษาใบหน้า เสื้อผ้า สีผม สีตา บุคลิก voice_id และ character id ของตัวละครเดิม ห้ามเปลี่ยนโดยไม่มีเหตุการณ์ในบท",
 "ทุกฉากต้องมีสถานที่ ภาพที่เห็นจริง มุมกล้อง visual_prompt negative_prompt และ continuity_notes",
 "บทพูดทุกบรรทัดต้องอ้าง character_id ที่มีจริง หรือ narrator; ห้ามให้ตัวละครที่ไม่ได้อยู่ในภาพพูด เว้นแต่ระบุเสียงนอกฉาก",
 "เวลา start_seconds/end_seconds ต้องเรียงต่อเนื่อง ไม่ซ้อน ไม่ย้อน และรวมเวลาใกล้ target_duration_seconds",
 "ห้ามสร้าง URL ภาพปลอม ห้ามอ้างว่าได้สร้างเสียง วิดีโอ หรือ MP4 แล้ว",
 "โครง JSON: {episode,title,logline,duration_seconds,aspect_ratio,style_guide,continuity_rules,relationships,characters,scenes}",
 "characters: [{id,name,role,age_range,personality,motivation,look,voice,voice_id,continuity_lock,visual_prompt,negative_prompt}]",
 "scenes: [{id,place,start_seconds,end_seconds,shot_type,visual,visual_prompt,negative_prompt,continuity_notes,dialogue:[{who,character_id,line,emotion,delivery}]}]",
 "ก่อนตอบให้ตรวจ JSON parse ได้, id ไม่ซ้ำ, character_id ถูกต้อง, เวลาไม่ซ้อน, ทุกฉากมี visual_prompt และ negative_prompt, ตัวละครเดิมคงหน้าตาและ voice_id",
 "ข้อมูลซีรีส์และตอนก่อนหน้า:"
 ];
 return rules.join("\n")+"\n"+JSON.stringify(context,null,2);
}
function audit(s){
 const chars=Array.isArray(s.characters)?s.characters:[],scenes=Array.isArray(s.scenes)?s.scenes:[];
 const ids=chars.map(c=>clean(c&&c.id)),known=new Set(ids),sceneIds=scenes.map(x=>clean(x&&x.id));
 const refs=scenes.every(x=>Array.isArray(x.dialogue)&&x.dialogue.every(d=>clean(d&&d.line)&&(d.character_id==="narrator"||known.has(clean(d&&d.character_id)))));
 const timed=scenes.length>0&&scenes.every((x,i)=>Number.isFinite(Number(x.start_seconds))&&Number.isFinite(Number(x.end_seconds))&&Number(x.start_seconds)>=0&&Number(x.end_seconds)>Number(x.start_seconds)&&(!i||Number(x.start_seconds)>=Number(scenes[i-1].end_seconds)-.05));
 const duration=Number(s.duration_seconds),last=scenes.length?Number(scenes[scenes.length-1].end_seconds):0;
 return [
 ["ตัวละครมี ID ไม่ซ้ำ",ids.length>0&&ids.every(Boolean)&&new Set(ids).size===ids.length],
 ["ฉากมี ID ไม่ซ้ำ",sceneIds.length===scenes.length&&sceneIds.every(Boolean)&&new Set(sceneIds).size===sceneIds.length],
 ["บทพูดเชื่อมกับตัวละครถูกต้อง",refs],
 ["เวลาเรียงลำดับและไม่ซ้อน",timed],
 ["ความยาวตอน 1–3 นาที",duration>=60&&duration<=180],
 ["เวลาฉากรวมใกล้ความยาวตอน",Math.abs(last-duration)<=Math.max(3,duration*.05)],
 ["ตัวละครมี continuity lock, visual prompt และ voice ID",chars.length>0&&chars.every(c=>clean(c.continuity_lock)&&clean(c.visual_prompt)&&clean(c.voice_id))],
 ["ทุกฉากมีสถานที่ ภาพ และมุมกล้อง",scenes.length>0&&scenes.every(x=>clean(x.place)&&clean(x.visual)&&clean(x.shot_type))],
 ["ทุกฉากมี continuity notes",scenes.length>0&&scenes.every(x=>clean(x.continuity_notes))],
 ["ทุกฉากมี visual prompt และ negative prompt",scenes.length>0&&scenes.every(x=>clean(x.visual_prompt)&&clean(x.negative_prompt))]
 ];
}
let panel=document.querySelector("#ai-director-desk");
if(!panel){
 panel=make("section","ai-director-desk");panel.id="ai-director-desk";
 const head=make("div","director-head"),intro=make("div");
 intro.append(make("p","eyebrow","SHOWRUNNER · SCRIPT DOCTOR · CONTINUITY SUPERVISOR"),make("h3","","AI Director Desk"));
 head.append(intro,make("span","step","DIRECTOR"));panel.append(head);
 panel.append(make("p","director-copy","สร้างคำสั่งผู้กำกับแบบครบชุดจากเรื่อง ตัวละคร และตอนก่อนหน้า เพื่อส่งให้โมเดล AI ที่เลือก โดยไม่เรียก API หรือใช้เครดิต"));
 const actions=make("div","director-actions");actions.id="director-actions";panel.append(actions);
 const report=make("div","director-report");report.id="director-report";panel.append(report);
 panel.append(make("p","director-note","ข้อจำกัด: โมดูลนี้จัดทำ prompt และตรวจโครงสร้างข้อมูลในเครื่อง ไม่ใช่โมเดล AI ที่เขียนบทให้เอง และไม่ได้ตรวจความหมายของภาพจริง"));
 anchor.insertAdjacentElement("afterend",panel);
}
function status(msg){const n=document.querySelector("#workbench-status")||document.querySelector("#production-status");if(n)n.textContent=msg;}
function render(){
 const data=read(),actions=document.querySelector("#director-actions"),report=document.querySelector("#director-report");actions.replaceChildren();report.replaceChildren();
 if(!data||!data.script||!Array.isArray(data.script.scenes)){panel.hidden=true;return;}
 panel.hidden=false;const prompt=buildPrompt(data),checks=audit(data.script),ok=checks.filter(x=>x[1]).length;
 const copy=make("button","prompt-copy","คัดลอกคำสั่ง AI Director สำหรับตอนถัดไป");copy.type="button";
 copy.addEventListener("click",async()=>{try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(prompt);status("คัดลอกคำสั่ง AI Director แล้ว");}else throw new Error("clipboard unavailable");}catch(_){download(safe(data.script.title)+"-ai-director-prompt.txt",prompt,"text/plain;charset=utf-8");status("ดาวน์โหลดคำสั่ง AI Director แล้ว");}});
 const save=make("button","prompt-copy","ส่งออก Director Brief (.json)");save.type="button";
 save.addEventListener("click",()=>{const latest=read();if(!latest||!latest.script)return;const brief={format:"AI_ANIME_STUDIO_DIRECTOR_BRIEF",version:1,created_at:new Date().toISOString(),project:latest.project,current_episode:latest.script,previous_episodes:(latest.episodes||[]).filter(e=>e&&e.episode!==latest.script.episode).slice(-3),quality_audit:audit(latest.script).map(([label,pass])=>({label,pass})),next_episode_prompt:buildPrompt(latest),limitations:["Prompt package only; no AI inference is performed.","Generated JSON must be validated and reviewed before replacing an episode.","No image, audio, video or publishing asset is created by this export."]};download(safe(latest.script.title)+"-director-brief.json",JSON.stringify(brief,null,2),"application/json;charset=utf-8");status("ส่งออก Director Brief แล้ว");});
 actions.append(copy,save);report.append(make("h4","","ตรวจบทเชิงลึก · "+ok+"/"+checks.length+" ผ่าน"));
 checks.forEach(([label,pass])=>report.append(make("p",pass?"director-pass":"director-fail",(pass?"✓ ":"⚠ ")+label)));
 status("AI Director Desk พร้อม · คำสั่งตอนถัดไปสร้างจากข้อมูลที่บันทึกไว้");
}
render();const observer=new MutationObserver(render),target=document.querySelector("#story-output");if(target)observer.observe(target,{childList:true,subtree:true});
window.addEventListener("storage",e=>{if(e.key===KEY)render();});
})();
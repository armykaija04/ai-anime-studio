(() => {
  "use strict";
  const PROJECT_KEY="ai-anime-studio-project-v1", WORKBENCH_KEY="ai-anime-studio-workbench-v1";
  const workspace=document.querySelector("#workspace"), storyOutput=document.querySelector("#story-output");
  if(!workspace||!storyOutput)return;
  const stages=[["image_reviewed","ตรวจภาพแล้ว"],["voice_ready","เสียงพากย์พร้อม"],["sfx_ready","เสียงประกอบพร้อม"],["edit_ready","จัดวางในไทม์ไลน์แล้ว"]];
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  function readProject(){try{return JSON.parse(localStorage.getItem(PROJECT_KEY)||"null");}catch(_){return null;}}
  function readProgress(){try{const v=JSON.parse(localStorage.getItem(WORKBENCH_KEY)||"{}");return v&&typeof v==="object"?v:{};}catch(_){return {};}}
  function writeProgress(v){try{localStorage.setItem(WORKBENCH_KEY,JSON.stringify(v));return true;}catch(_){setStatus("บันทึกสถานะการผลิตไม่ได้ · พื้นที่จัดเก็บอาจเต็ม");return false;}}
  function episodeKey(data,script){return[(data&&data.project?data.project.title:"untitled"),Number(script&&script.episode)||0].join("::");}
  function getSceneState(progress,key,id){const ep=progress[key]&&typeof progress[key]==="object"?progress[key]:{};return ep[id]&&typeof ep[id]==="object"?ep[id]:{};}
  function setStatus(message){const n=document.querySelector("#workbench-status");if(n)n.textContent=message;}
  function format(seconds){const n=Math.max(0,Math.round(Number(seconds)||0));return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");}
  function safeFileName(v){return String(v||"anime-episode").replace(/[\\/:*?"<>|]+/g,"-").slice(0,70);}
  function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const link=el("a");link.href=url;link.download=name;document.body.append(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1500);}
  function qualityChecks(script){
    const scenes=Array.isArray(script&&script.scenes)?script.scenes:[], chars=Array.isArray(script&&script.characters)?script.characters:[];
    const ids=chars.map(c=>c&&c.id).filter(Boolean), sceneIds=scenes.map(s=>s&&s.id).filter(Boolean), known=new Set(ids);
    const dialogue=scenes.length>0&&scenes.every(s=>Array.isArray(s.dialogue)&&s.dialogue.every(l=>l&&String(l.line||"").trim()&&(l.character_id==="narrator"||known.has(l.character_id))));
    const timing=scenes.length>0&&scenes.every((s,i)=>{const a=Number(s.start_seconds),b=Number(s.end_seconds),next=scenes[i+1];return Number.isFinite(a)&&Number.isFinite(b)&&a>=0&&b>a&&(!next||Number(next.start_seconds)>=b-0.05);});
    return [
      ["ข้อมูลตอนและความยาว",!!(script&&script.title&&Number(script.duration_seconds)>=60&&Number(script.duration_seconds)<=180)],
      ["รหัสตัวละครไม่ซ้ำ",ids.length>0&&ids.length===chars.length&&new Set(ids).size===ids.length],
      ["รหัสฉากไม่ซ้ำ",sceneIds.length===scenes.length&&new Set(sceneIds).size===sceneIds.length],
      ["ทุกฉากมีสถานที่และภาพอธิบาย",scenes.length>0&&scenes.every(s=>s&&String(s.place||"").trim()&&String(s.visual||"").trim())],
      ["บทพูดอ้างอิงตัวละครถูกต้อง",dialogue],
      ["เวลาไม่ซ้อนทับหรือย้อนกลับ",timing]
    ];
  }
  let panel=document.querySelector("#studio-workbench");
  if(!panel){
    panel=el("section","studio-workbench");panel.id="studio-workbench";
    const head=el("div","workbench-head"),tw=el("div");
    tw.append(el("p","eyebrow","STORYBOARD · ASSET TRACKER · QA"),el("h3","","โต๊ะควบคุมสตอรีบอร์ดและทรัพยากร"));
    head.append(tw,el("span","step","WORKBENCH"));panel.append(head);
    const status=el("p","workbench-status","รอเปิดตอนที่บันทึกไว้");status.id="workbench-status";panel.append(status);
    const metrics=el("div","workbench-metrics");metrics.id="workbench-metrics";panel.append(metrics);
    const actions=el("div","workbench-actions");actions.id="workbench-actions";panel.append(actions);
    const qa=el("div","workbench-qa");qa.id="workbench-qa";panel.append(qa);
    const board=el("div","workbench-board");board.id="workbench-board";panel.append(board);
    panel.append(el("p","workbench-note","สถานะในตารางเป็นการติดตามงานและการอนุมัติโดยผู้ใช้ ไม่ได้สร้างภาพ เสียง หรือ MP4 แทนบริการ AI จริง และการมี URL ภาพไม่ได้ยืนยันว่าเนื้อหาภาพตรงกับฉาก"));
    storyOutput.insertAdjacentElement("afterend",panel);
  }
  function render(){
    const data=readProject(),script=data&&data.script;
    const metrics=document.querySelector("#workbench-metrics"),actions=document.querySelector("#workbench-actions"),qa=document.querySelector("#workbench-qa"),board=document.querySelector("#workbench-board");
    metrics.replaceChildren();actions.replaceChildren();qa.replaceChildren();board.replaceChildren();
    if(!script||!Array.isArray(script.scenes)||!script.scenes.length){panel.hidden=true;setStatus("สร้างหรือเปิดตอนที่บันทึกไว้เพื่อใช้โต๊ะควบคุมการผลิต");return;}
    panel.hidden=false;
    const scenes=script.scenes,progress=readProgress(),key=episodeKey(data,script);
    const states=scenes.map(s=>getSceneState(progress,key,s.id||"scene-unknown"));
    const done=states.reduce((sum,s)=>sum+stages.filter(([field])=>s[field]===true).length,0),total=scenes.length*stages.length;
    const images=scenes.filter(s=>!!s.generated_image_url).length,dialogues=scenes.reduce((sum,s)=>sum+(Array.isArray(s.dialogue)?s.dialogue.length:0),0);
    [["ฉากทั้งหมด",String(scenes.length)],["บทพูด",String(dialogues)],["ลิงก์ภาพ",images+"/"+scenes.length],["งานที่ติ๊กเสร็จ",done+"/"+total]].forEach(([label,value])=>{const c=el("div","workbench-metric");c.append(el("small","",label),el("b","",value));metrics.append(c);});
    const manifestButton=el("button","prompt-copy","ส่งออก Production Package (.json)");manifestButton.type="button";
    manifestButton.addEventListener("click",()=>{
      const latest=readProject(),s=latest&&latest.script;if(!s)return setStatus("ไม่พบบทตอนปัจจุบัน");
      const p=readProgress(),k=episodeKey(latest,s);
      const manifest={format:"AI_ANIME_STUDIO_PRODUCTION_PACKAGE",version:1,exported_at:new Date().toISOString(),project:latest.project,episode:s,
        scene_work_status:s.scenes.map(scene=>({scene_id:scene.id,place:scene.place,image_url:scene.generated_image_url||null,tasks:Object.fromEntries(stages.map(([field,label])=>[field,{label,complete:getSceneState(p,k,scene.id||"scene-unknown")[field]===true}]))})),
        limitations:["This package is a production handoff manifest, not a rendered video.","Image URLs are not semantic image approvals.","Voice, music, sound effects, rendering and publishing require their own actual providers or local tools."]};
      download(safeFileName(s.title)+"-production-package.json",JSON.stringify(manifest,null,2),"application/json;charset=utf-8");
      setStatus("ส่งออก Production Package แล้ว · เป็นไฟล์แผนงานและข้อมูลส่งต่อ ไม่ใช่ MP4");
    });
    const shotlist=el("button","prompt-copy","ส่งออก Shot List (.csv)");shotlist.type="button";
    shotlist.addEventListener("click",()=>{
      const latest=readProject();if(!latest||!latest.script)return setStatus("ไม่พบบทตอนปัจจุบัน");
      const rows=[["scene_id","start","end","duration_seconds","location","shot_type","visual","dialogue_count","image_url"]];
      latest.script.scenes.forEach(s=>rows.push([s.id||"",format(s.start_seconds),format(s.end_seconds),Math.max(0,Number(s.end_seconds)-Number(s.start_seconds)),s.place||"",s.shot_type||"",s.visual||"",Array.isArray(s.dialogue)?s.dialogue.length:0,s.generated_image_url||""]));
      const csv="\uFEFF"+rows.map(row=>row.map(v=>'"'+String(v==null?"":v).replace(/"/g,'""')+'"').join(",")).join("\r\n");
      download(safeFileName(latest.script.title)+"-shot-list.csv",csv,"text/csv;charset=utf-8");setStatus("ส่งออก Shot List แล้ว · ใช้เป็นเอกสารวางแผนถ่ายทำและตัดต่อ");
    });
    actions.append(manifestButton,shotlist);
    qa.append(el("h4","","ด่านตรวจบทและโครงสร้างก่อนผลิต"));
    const checks=qualityChecks(script);checks.forEach(([label,ok])=>qa.append(el("p",ok?"workbench-pass":"workbench-fail",(ok?"✓ ":"⚠ ")+label)));
    setStatus("ตอนที่ "+script.episode+" · "+script.title+" · ด่านตรวจโครงสร้าง "+checks.filter(([,ok])=>ok).length+"/"+checks.length+(checks.every(([,ok])=>ok)?" ผ่าน":" · ต้องแก้รายการที่เตือน"));
    board.append(el("h4","","Storyboard และรายการทรัพยากรรายฉาก"));
    scenes.forEach((scene,index)=>{
      const id=scene.id||"scene-"+(index+1),state=getSceneState(progress,key,id),start=Number(scene.start_seconds)||0,end=Number(scene.end_seconds)||start;
      const card=el("article","workbench-scene"),top=el("div","workbench-scene-top"),heading=el("div");
      heading.append(el("b","","ฉาก "+(index+1)+" · "+(scene.place||"ยังไม่ระบุสถานที่")),el("small","",format(start)+" – "+format(end)+" · "+Math.max(0,Math.round(end-start))+" วินาที"));
      top.append(heading,el("span","workbench-shot",scene.shot_type||"SHOT TBD"));card.append(top);
      card.append(el("p","workbench-visual",scene.visual||"ยังไม่มีคำอธิบายภาพ"));
      const speakers=Array.isArray(scene.dialogue)?[...new Set(scene.dialogue.map(l=>l.who).filter(Boolean))]:[];
      card.append(el("p","workbench-meta","ผู้พูด: "+(speakers.length?speakers.join(" · "):"ไม่มีบทพูด")+" · บทพูด "+(Array.isArray(scene.dialogue)?scene.dialogue.length:0)+" บรรทัด"));
      card.append(el("p","workbench-meta",scene.generated_image_url?"พบ URL ภาพ · ยังต้องตรวจเนื้อหาภาพ":"ยังไม่มี URL ภาพของฉากนี้"));
      const tasks=el("div","workbench-task-grid");
      stages.forEach(([field,label])=>{
        const task=el("label","workbench-task"),box=el("input");box.type="checkbox";box.checked=state[field]===true;
        box.addEventListener("change",()=>{const latest=readProgress();if(!latest[key])latest[key]={};if(!latest[key][id])latest[key][id]={};latest[key][id][field]=box.checked;if(writeProgress(latest)){setStatus("บันทึกสถานะฉาก "+(index+1)+" แล้ว");render();}});
        task.append(box,document.createTextNode(label));tasks.append(task);
      });
      card.append(tasks);board.append(card);
    });
  }
  render();
  const observer=new MutationObserver(()=>render());observer.observe(storyOutput,{childList:true,subtree:true});
  window.addEventListener("storage",event=>{if(event.key===PROJECT_KEY||event.key===WORKBENCH_KEY)render();});
})();
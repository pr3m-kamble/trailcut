window.TRAILCUT_PROMO = {
    brand:"Trailcut",
    entryTitle:"Your travels in 28 seconds.",
    rewardTitle:"Every trip tells a story.",
    copy:"Follow your route from the first stop to the last with a satellite view of your journey.",
    video:"./travel-promo.mp4", poster:"./travel-poster.jpg"
  };
// Direct creative only. Do not embed Google-served ads inside this dialog.
(()=>{
 const get=id=>document.getElementById(id),panel=get("promotion"),clip=get("spot"),bar=get("watchFill");
 let pending=null,raf=0;
 const cfg=window.TRAILCUT_PROMO;
 function show(resolution){
  if(pending)return Promise.resolve(false);
  return new Promise(resolve=>{
   const gating=!!resolution;
   let done=false,elapsed=0,previous=0,staticMode=false;
   get("promoLabel").textContent="Advertisement · "+cfg.brand;
   get("promoTitle").textContent=gating?cfg.rewardTitle:cfg.entryTitle;
   get("promoCopy").textContent=gating?"Watch this 5-second promotion to unlock one "+resolution+"p download. Closing early cancels the download.":cfg.copy;
   get("promoBrand").textContent=cfg.brand;
   get("skipPromo").textContent=gating?"Cancel ×":"Close ×";
   get("watchTrack").hidden=get("watchText").hidden=!gating;
   get("enterStudio").hidden=gating;get("watchText").textContent="5 seconds remaining";bar.style.width="0%";
   function finish(grant){
    if(done)return;
    done=true;clearTimeout(raf);clip.pause();clip.onerror=null;
    document.removeEventListener("visibilitychange",visibility);
    pending=null;panel.close();resolve(grant);
   }
   pending=finish;
   panel.showModal();
   clip.muted=true;clip.loop=!gating;clip.currentTime=0;
   function still(){if(!done){staticMode=true;clip.pause();clip.style.visibility="hidden";clip.parentElement.style.backgroundImage='url("'+cfg.poster+'")'}}
   function run(){if(!staticMode&&!document.hidden)clip.play().catch(()=>{if(!document.hidden)still()})}
   function visibility(){if(document.hidden){if(previous)elapsed+=performance.now()-previous;previous=0;clip.pause()}else{previous=performance.now();run()}}
   clip.style.visibility="visible";clip.parentElement.style.backgroundImage="none";
   clip.onerror=still;
   document.addEventListener("visibilitychange",visibility);
   if(!gating&&matchMedia("(prefers-reduced-motion: reduce)").matches)still();else run();
   if(!gating)return;
   previous=document.hidden?0:performance.now();
   function tick(){
    if(done)return;
    if(!document.hidden){
     const now=performance.now();
     if(previous)elapsed+=now-previous;
     previous=now;
     if(!staticMode&&elapsed>1200&&clip.currentTime===0)still();
     const fraction=Math.min(1,elapsed/5000);
     bar.style.width=100*fraction+"%";
     const remaining=Math.ceil(5*(1-fraction));
     get("watchText").textContent=remaining+" second"+(remaining===1?"":"s")+" remaining";
     if(fraction>=1){finish(true);return}
    }
    raf=setTimeout(tick,80);
   }
   tick();
  })
 }
 get("skipPromo").onclick=get("enterStudio").onclick=()=>pending?.(false);
 panel.oncancel=e=>{e.preventDefault();pending?.(false)};
 window.directReward=resolution=>show(resolution);
 clip.poster=cfg.poster;clip.src=cfg.video;
 document.querySelectorAll(".creative").forEach(b=>b.onclick=()=>get(b.dataset.action==="privacy"?"privacyDialog":"helpDialog").showModal());
 document.addEventListener("DOMContentLoaded",async()=>{
  const resume=playing;stopPlayback();sync();
  await show(0);
  document.querySelectorAll("[data-placement]").forEach(el=>el.hidden=false);
  window.trailcutAds?.display();
  if(resume&&!playing)play()
 });
})();

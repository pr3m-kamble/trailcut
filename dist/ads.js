(() => {
 const cfg=window.TRAILCUT_ADS||{};
 const allowed=()=>cfg.enabled && typeof cfg.consentAllowed==="function" && cfg.consentAllowed();
 let ready=null, gpt;
 function load(){
   if(!allowed()) return Promise.reject(new Error("Ads are not configured or consent is unavailable."));
   if(ready)return ready;
   ready=new Promise((resolve,reject)=>{
     const script=document.createElement("script");script.async=true;script.src="https://securepubads.g.doubleclick.net/tag/js/gpt.js";script.crossOrigin="anonymous";
     window.googletag=window.googletag||{cmd:[]};gpt=window.googletag;
     const timeout=setTimeout(()=>reject(new Error("Ad service unavailable.")),12000);
     script.onerror=()=>{clearTimeout(timeout);reject(new Error("Ad service unavailable."))};
     gpt.cmd.push(()=>{clearTimeout(timeout);gpt.enableServices();resolve(gpt)});
     document.head.append(script);
   });
   return ready.catch(e=>{ready=null;throw e});
 }
 const registered=new Set();
 async function display(){
  if(!allowed()||!Object.values(cfg.displayUnits||{}).some(Boolean))return;
  try{
   const gt=await load();
   if(!allowed())return;
   const nodes=document.querySelectorAll("[data-placement]");
   const slots=new Map();
   gt.pubads().addEventListener("slotRenderEnded",e=>{
    const el=slots.get(e.slot);
    if(el)el.classList.toggle("filled",!e.isEmpty)
   });
   function requestVisible(){
    if(!allowed())return;
    for(const el of nodes){
     const key=el.dataset.placement,unit=cfg.displayUnits[key],w=el.clientWidth;
     if(!unit||!w||registered.has(key))continue;
     const size=key==="leader"?(w>=728?[728,90]:[320,100]):el.classList.contains("rail")?(w>=160?[160,600]:[120,600]):(w>=300?[300,250]:[250,250]);
     if(size[0]>w)continue;
     const id="inventory-"+key,slot=gt.defineSlot(unit,size,id);
     if(!slot)continue;
     registered.add(key);slots.set(slot,el);slot.addService(gt.pubads());gt.display(id)
    }
   }
   requestVisible();
   const observer=new ResizeObserver(requestVisible);
   nodes.forEach(el=>observer.observe(el))
  }catch(e){/* Keep the local creatives when the network is unavailable. */}
 }
 window.trailcutAds={display};
})();

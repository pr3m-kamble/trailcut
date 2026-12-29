"use strict";
const $=id=>document.getElementById(id);
const canvas=$("preview"), ctx=canvas.getContext("2d",{willReadFrequently:true,alpha:false});
const themes={
 night:{bg:"#101a1d",grid:"#26373a",ink:"#f5f9ef",sub:"#9cadab",muted:"#607575",accent:"#b5f36d",tileFilter:"grayscale(1) invert(1) brightness(.72) sepia(.24) hue-rotate(95deg)"},
 light:{bg:"#e4ede5",grid:"#c4d3c9",ink:"#18382e",sub:"#526e63",muted:"#94aca0",accent:"#184d36",tileFilter:"grayscale(.7) brightness(1.09) sepia(.12)"},
 warm:{bg:"#352721",grid:"#5a4235",ink:"#ffece0",sub:"#c1a89a",muted:"#9c7764",accent:"#ffad67",tileFilter:"grayscale(1) invert(1) brightness(.64) sepia(.8) hue-rotate(335deg)"}
};
const sample=makeSample();
let all=sample, points=sample, theme="night", routeColor=themes.night.accent, duration=28, progress=1, playing=false, exporting=false, waitingReward=false, raf=0, geometry, mapImage=null,mapSeq=0,quality=720,isSample=true,filename="Gujarat & Maharashtra",renderCancel=null,lastDownload=null;
let currentFileRequest=0;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const validDate=t=>Number.isFinite(t);
function timeOf(v){
 if(v===undefined||v===null||v==="")return NaN;
 if(typeof v==="number"||/^\d{10,13}$/.test(String(v))) {let n=Number(v);return n<1e12?n*1000:n}
 return Date.parse(v);
}
function coords(v) {
 if(!v)return null;
 if(typeof v==="string") {const m=v.match(/(?:geo:\s*)?([-+]?\d+(?:\.\d+)?)\s*°?\s*,\s*([-+]?\d+(?:\.\d+)?)\s*°?/i);return m?[+m[1],+m[2]]:null}
 if(Array.isArray(v)&&v.length>=2&&typeof v[0]==="number")return [v[1],v[0]];
 if(typeof v!=="object")return null;
 if(v.latitudeE7!=null&&v.longitudeE7!=null)return [v.latitudeE7/1e7,v.longitudeE7/1e7];
 if(v.latE7!=null&&v.lngE7!=null)return [v.latE7/1e7,v.lngE7/1e7];
 if(v.lat!=null&&(v.lng!=null||v.lon!=null))return [+v.lat,+(v.lng??v.lon)];
 if(v.latitude!=null&&v.longitude!=null)return [+v.latitude,+v.longitude];
 return coords(v.latLng??v.point??v.location??v.placeLocation??v.coordinates);
}
function parseTimeline(input){
 const out=[];let segment=0,trip=false;
 function add(v,t,name=""){const p=coords(v);if(!p||!p.every(Number.isFinite)||Math.abs(p[0])>90||Math.abs(p[1])>180)return;out.push({segment,trip,lat:p[0],lon:p[1],t:timeOf(t),name:typeof name==="string"?name.slice(0,90):""})}
 function processRecord(r){segment++;
  if(!r||typeof r!=="object")return;trip=!!(r.activitySegment||r.activity||r.timelinePath?.length);
  const start=r.startTime??r.startTimestamp??r.duration?.startTimestamp??r.duration?.startTimestampMs;
  const end=r.endTime??r.endTimestamp??r.duration?.endTimestamp??r.duration?.endTimestampMs;
  if(r.placeVisit){const p=r.placeVisit;add(p.location,p.duration?.startTimestamp??p.duration?.startTimestampMs,p.location?.name??p.location?.address);return}
  if(r.activitySegment){const s=r.activitySegment, st=s.duration?.startTimestamp??s.duration?.startTimestampMs, en=s.duration?.endTimestamp??s.duration?.endTimestampMs;
    add(s.startLocation,st); const path=s.simplifiedRawPath?.points??s.waypointPath?.waypoints??[]; path.forEach((p,i)=>add(p,p.timestamp??p.timestampMs??(timeOf(st)+(timeOf(en)-timeOf(st))*(i+1)/(path.length+1))));add(s.endLocation,en);return
  }
  if(r.visit){const v=r.visit.topCandidate??r.visit;add(v.placeLocation??v.location??v,start,v.name??v.placeName??v.address)}
  if(r.activity&&!r.timelinePath?.length){const a=r.activity;add(a.start??a.startLocation,start);add(a.end??a.endLocation,end)}
  if(Array.isArray(r.timelinePath)){r.timelinePath.forEach((p,i)=>{const mins=Number(p.durationMinutesOffsetFromStartTime);const t=p.time??p.timestamp??(Number.isFinite(mins)&&Number.isFinite(timeOf(start))?timeOf(start)+mins*60000:timeOf(start)+(timeOf(end)-timeOf(start))*i/Math.max(1,r.timelinePath.length-1));add(p.point??p,t,p.name)})}
  if(r.latitudeE7!=null||r.latitude!=null||r.lat!=null||r.latLng||r.point||r.location){add(r,r.timestamp??r.timestampMs??r.time??start,r.name??r.placeName)}
 }
 function geo(g,props={}){segment++;trip=g?.type==="LineString";if(!g)return;if(g.type==="FeatureCollection")g.features?.forEach(x=>geo(x));else if(g.type==="Feature")geo(g.geometry,g.properties||{});else if(g.type==="Point")add(g.coordinates,props.time??props.timestamp??props.date,props.name);else if(g.type==="MultiPoint"||g.type==="LineString")g.coordinates?.forEach((p,i)=>add(p,props.coordTimes?.[i]??props.times?.[i]??props.time??props.timestamp,props.name&&i===0?props.name:""));else if(g.type==="MultiLineString")g.coordinates?.forEach(line=>geo({type:"LineString",coordinates:line},props));else if(g.type==="GeometryCollection")g.geometries?.forEach(x=>geo(x,props))}
 if(input?.type)geo(input);
 else if(Array.isArray(input))input.forEach(processRecord);
 else if(input&&typeof input==="object"){const records=input.semanticSegments??input.timelineObjects??input.locations??input.timelineSegments??input.records??input.points;if(Array.isArray(records))records.forEach(processRecord);else processRecord(input)}
 if(!out.length)throw new Error("No supported coordinates found. Please upload a Google Maps Timeline JSON or GeoJSON route.");
 // Keep input order when timestamps are missing. Sort only fully timestamped input.
 if(out.every(p=>validDate(p.t)))out.sort((a,b)=>a.t-b.t);
 return out.filter((p,i)=>i===0||Math.abs(p.lat-out[i-1].lat)>1e-7||Math.abs(p.lon-out[i-1].lon)>1e-7||p.name!==out[i-1].name);
}
window.parseTimeline=parseTimeline;
const rad=Math.PI/180;
function hav(a,b){let dlat=(b.lat-a.lat)*rad,dlon=(b.lon-a.lon)*rad;let v=Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlon/2)**2;return 6371*2*Math.asin(Math.sqrt(clamp(v,0,1)))}
function dateInput(t){if(!validDate(t))return "";const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function dateLabel(t,opts={}){if(!validDate(t))return "";return new Date(t).toLocaleDateString("en-GB",{day:"numeric",month:"short",...opts})}
function localTime(s,ending=false){return s?new Date(s+(ending?"T23:59:59.999":"T00:00:00")).getTime():NaN}
function setDates(){
 let lo=Infinity,hi=-Infinity;for(const p of all){if(validDate(p.t)){lo=Math.min(lo,p.t);hi=Math.max(hi,p.t)}}
 for(const id of ["from","to"]){const e=$(id);e.disabled=!Number.isFinite(lo);e.min=dateInput(lo);e.max=dateInput(hi);e.value=id==="from"?dateInput(lo):dateInput(hi)}
}
function applyDates(){
 const lo=localTime($("from").value),hi=localTime($("to").value,true);
 if(Number.isFinite(lo)&&Number.isFinite(hi)&&lo>hi){$("dataNote").textContent="The start date must be before the end date.";return}
 const filtered=all.filter(p=>!validDate(p.t)||((!Number.isFinite(lo)||p.t>=lo)&&(!Number.isFinite(hi)||p.t<=hi)));
 points=filtered; "distance pointCount".split(" ").forEach(id=>$(id).textContent="—");
 let total=0;for(let i=1;i<points.length;i++)total+=hav(points[i-1],points[i]);
 $("distance").textContent=Math.round(total).toLocaleString("en-IN");$("pointCount").textContent=points.length.toLocaleString("en-IN");
 $("dataNote").textContent=points.length? "Distance connects recorded points. Trips use movement records or gaps over 30 minutes.":"No locations in this date range.";
 $("export").disabled=$("export2").disabled=!points.length;
 buildGeometry();stopPlayback();progress=1;if(!isSample&&!bundledArea(geometry)&&!allowRemoteEarth)$("earth").value="illustrated";sync();loadMap();
}
let allowRemoteEarth=false;
function useData(p,name,isDemo){
 allowRemoteEarth=false;$("earth").value="satellite";
 all=p;isSample=isDemo;filename=name;$("basemap").checked=isDemo;$("fileName").textContent=name;$("sourceCaption").textContent=isDemo?"Sample data":"Local timeline";$("title").value="My Travel Timeline"+(p.find(x=>validDate(x.t))?" "+new Date(p.find(x=>validDate(x.t)).t).getFullYear():"");$("fileStatus").className="file-status";$("fileStatus").textContent=isDemo?"Showing a sample trip.":p.length.toLocaleString()+" locations imported successfully.";setDates();applyDates();if(!matchMedia("(prefers-reduced-motion: reduce)").matches)play();
}
async function openFile(file){
 if(!file)return;
 const id=++currentFileRequest;
 $("fileStatus").className="file-status";$("fileStatus").textContent="Reading "+file.name+"…";
 try{if(file.size>150*1024*1024)throw new Error("This file is over 150 MB. Export a smaller file or split it first.");const data=JSON.parse(await file.text());const p=parseTimeline(data);if(id===currentFileRequest)useData(p,file.name,false)}
 catch(e){if(id===currentFileRequest){$("fileStatus").textContent=e instanceof SyntaxError?"This is not valid JSON. Select the extracted Timeline JSON file.":e.message;$("fileStatus").className="file-status error"}}
}
function merc(p){return {x:(p.lon+180)/360,y:(1-Math.asinh(Math.tan(clamp(p.lat,-85.05,85.05)*rad))/Math.PI)/2}}
function buildGeometry(){
 mapImage=null;mapSeq++;
 if(!points.length){geometry=null;return}
 const projected=points.map(merc);let prev=projected[0].x;
 for(const p of projected){while(p.x-prev>.5)p.x-=1;while(p.x-prev<-.5)p.x+=1;prev=p.x}
 let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity,cum=[0],total=0;
 projected.forEach((p,i)=>{minx=Math.min(minx,p.x);maxx=Math.max(maxx,p.x);miny=Math.min(miny,p.y);maxy=Math.max(maxy,p.y);if(i){total+=hav(points[i-1],points[i]);cum.push(total)}});
 const map={x:0,y:205,w:720,h:820};
 const scale=Math.min(580/Math.max(maxx-minx,.00009),640/Math.max(maxy-miny,.00009));const cx=(minx+maxx)/2,cy=(miny+maxy)/2;
 const positions=projected.map(p=>({x:map.w/2+(p.x-cx)*scale,y:map.y+map.h/2+(p.y-cy)*scale}));
 // Render at most 8000 points; always retain endpoints, with exact totals calculated above.
 const stride=Math.max(1,Math.ceil(positions.length/8000));const indices=[];for(let i=0;i<positions.length;i+=stride)indices.push(i);if(indices.at(-1)!==positions.length-1)indices.push(positions.length-1);
 const tripIds=new Set();let inferred=1;
 for(let i=0;i<points.length;i++){const a=points[i];if(a.trip||isSample)tripIds.add(a.segment);if(i&&a.t-points[i-1].t>1800000)inferred++}
 geometry={trips:tripIds.size||(points.length>1?inferred:0),segmented:tripIds.size>0,map,scale,cx,cy,positions:indices.map(i=>positions[i]),pts:indices.map(i=>points[i]),cum:indices.map(i=>cum[i]),total};
}
async function loadMap(){
 const seq=++mapSeq;mapImage=null;chooseEarth();if($("mode").value==="recap")return;
 if(!$("basemap").checked||!geometry){$("mapNote").textContent="Enable to request map tiles for this trip area from OpenStreetMap. Imported trips start with maps off for privacy.";sync();return}
 $("mapNote").textContent="Loading geographic map…";const g=geometry;
 // Select a zoom that requests only the few visible tiles, never prefetch the route.
 const z=clamp(Math.floor(Math.log2(g.scale/256)),0,16),n=2**z,px=g.cx*n*256,py=g.cy*n*256;
 const ratio=g.scale/(n*256), width=720/ratio, height=g.map.h/ratio,left=px-width/2,top=py-height/2;
 const bg=document.createElement("canvas");bg.width=720;bg.height=g.map.h;const bc=bg.getContext("2d");let jobs=[];
 const xmin=Math.floor(left/256),xmax=Math.floor((left+width)/256),ymin=Math.floor(top/256),ymax=Math.floor((top+height)/256);
 for(let x=xmin;x<=xmax;x++)for(let y=ymin;y<=ymax;y++){
  if(y<0||y>=n)continue;let tx=((x%n)+n)%n;
  jobs.push(new Promise(resolve=>{const im=new Image();im.crossOrigin="anonymous";let settled=false;const end=(ok)=>{if(settled)return;settled=true;clearTimeout(timer);if(ok)bc.drawImage(im,(x*256-left)*ratio,(y*256-top)*ratio,256*ratio+.5,256*ratio+.5);resolve(ok)};const timer=setTimeout(()=>end(false),8000);im.onload=()=>end(true);im.onerror=()=>end(false);im.src="https://tile.openstreetmap.org/"+z+"/"+tx+"/"+y+".png"}))
 }
 const results=await Promise.all(jobs);if(seq!==mapSeq)return;
 if(results.length&&results.every(Boolean)){mapImage=bg;$("mapNote").textContent="Geographic map loaded. © OpenStreetMap contributors."}else{$("mapNote").textContent="Map tiles unavailable. Using the offline coordinate grid."}
 sync();
}
function rounded(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function ftext(c,s,x,y,size,color,weight=500,align="left"){c.font=weight+" "+size+"px system-ui, -apple-system, sans-serif";c.textAlign=align;c.textBaseline="alphabetic";c.fillStyle=color;c.fillText(String(s),x,y)}
function wrap(c,s,x,y,maxWidth,size,lineHeight,color,weight=750){c.font=weight+" "+size+"px system-ui";let line="",lines=[];for(const w of s.split(/\s+/)){let t=line?line+" "+w:w;if(c.measureText(t).width>maxWidth&&line){lines.push(line);line=w}else line=t}if(line)lines.push(line);lines.slice(0,2).forEach((v,i)=>{if(c.measureText(v).width>maxWidth){while(v.length&&c.measureText(v+"…").width>maxWidth)v=v.slice(0,-1);v+="…"}ftext(c,v,x,y+i*lineHeight,size,color,weight)});}
function routeLine(c,ps,end,tail,color,width){c.beginPath();c.moveTo(ps[0].x,ps[0].y);for(let i=1;i<=end;i++)c.lineTo(ps[i].x,ps[i].y);if(tail)c.lineTo(tail.x,tail.y);c.strokeStyle=color;c.lineWidth=width;c.lineJoin="round";c.lineCap="round";c.stroke()}
function ease(p){return p<.04?0:p>.94?1:(p-.04)/.9}
function draw(target,p,settings){
 if(settings.recap && settings.geometry)return drawRecap(target,p,settings);
 const c=target.getContext("2d"),w=target.width,h=target.height,T=themes[settings.theme],color=settings.color;
 c.save();c.scale(w/720,h/1280);c.fillStyle=T.bg;c.fillRect(0,0,720,1280);
 const g=settings.geometry;
 let routeP=clamp(ease(p),0,1),distance=0,currentTimestamp=NaN;
 if(g){
  const {map,positions:ps,pts,cum,total}=g;
  c.save();c.beginPath();c.rect(0,map.y,720,map.h);c.clip();
  if(settings.map){c.filter=T.tileFilter;c.drawImage(settings.map,0,map.y,720,map.h);c.filter="none";c.globalAlpha=.16;c.fillStyle=T.bg;c.fillRect(0,map.y,720,map.h);c.globalAlpha=1}
  else {
   c.strokeStyle=T.grid;c.lineWidth=1;const spacing=72,ox=((360-g.cx*g.scale)%spacing+spacing)%spacing,oy=((map.y+map.h/2-g.cy*g.scale)%spacing+spacing)%spacing;
   for(let x=ox;x<720;x+=spacing){c.beginPath();c.moveTo(x,map.y);c.lineTo(x,map.y+map.h);c.stroke()}
   for(let y=map.y+oy;y<map.y+map.h;y+=spacing){c.beginPath();c.moveTo(0,y);c.lineTo(720,y);c.stroke()}
   c.globalAlpha=.35;for(let x=ox;x<720;x+=spacing)for(let y=map.y+oy;y<map.y+map.h;y+=spacing){c.fillStyle=T.muted;c.fillRect(x-2,y-2,4,4)}c.globalAlpha=1;
   ftext(c,"COORDINATE GRID",34,map.y+34,13,T.muted,650);ftext(c,"N ↑",686,map.y+34,16,T.muted,700,"right");
  }
  if(ps.length){
   c.globalAlpha=.32;c.setLineDash([9,11]);routeLine(c,ps,ps.length-1,null,T.muted,3);c.setLineDash([]);c.globalAlpha=1;
   const targetDistance=routeP*total;distance=targetDistance;let lo=0,hi=cum.length-1;while(lo<hi){let mid=Math.ceil((lo+hi)/2);if(cum[mid]<=targetDistance)lo=mid;else hi=mid-1}const i=lo, next=Math.min(i+1,ps.length-1),frac=next===i?0:clamp((targetDistance-cum[i])/Math.max(.00000001,cum[next]-cum[i]),0,1);
   const marker={x:ps[i].x+(ps[next].x-ps[i].x)*frac,y:ps[i].y+(ps[next].y-ps[i].y)*frac};
   currentTimestamp=validDate(pts[i].t)&&validDate(pts[next].t)?pts[i].t+(pts[next].t-pts[i].t)*frac:pts[i].t;
   c.shadowColor=color;c.shadowBlur=17;routeLine(c,ps,i,marker,color,8);c.shadowBlur=0;
   c.strokeStyle=T.bg;c.lineWidth=4;c.fillStyle=color;c.beginPath();c.arc(ps[0].x,ps[0].y,9,0,Math.PI*2);c.fill();c.stroke();
   if(settings.labels){let labeled=[];for(let j=0;j<ps.length;j++){if(!pts[j].name||j>i&&routeP<.94||labeled.some(q=>Math.hypot(q.x-ps[j].x,q.y-ps[j].y)<86))continue;labeled.push(ps[j]);let x=ps[j].x,y=ps[j].y;c.fillStyle=color;c.beginPath();c.arc(x,y,5,0,7);c.fill();const label=pts[j].name.length>22?pts[j].name.slice(0,21)+"…":pts[j].name;c.font="650 21px system-ui";let tw=c.measureText(label).width, tx=x+12;if(tx+tw>650)tx=x-tw-12;const ty=clamp(y-12,map.y+62,map.y+map.h-26);c.lineWidth=6;c.strokeStyle=T.bg;c.strokeText(label,tx,ty);ftext(c,label,tx,ty,21,T.ink,650)}}
   c.globalAlpha=.23;c.fillStyle=color;c.beginPath();c.arc(marker.x,marker.y,23+3*Math.sin(p*90),0,Math.PI*2);c.fill();c.globalAlpha=1;
   c.fillStyle=color;c.strokeStyle=T.bg;c.lineWidth=5;c.beginPath();c.arc(marker.x,marker.y,13,0,Math.PI*2);c.fill();c.stroke();c.fillStyle=T.ink;c.beginPath();c.arc(marker.x,marker.y,4,0,Math.PI*2);c.fill();
  }
  let grd=c.createLinearGradient(0,map.y,0,map.y+map.h);grd.addColorStop(0,T.bg);grd.addColorStop(.1,T.bg+"00");grd.addColorStop(.85,T.bg+"00");grd.addColorStop(1,T.bg);c.fillStyle=grd;c.fillRect(0,map.y,720,map.h);c.restore();
  // Small geographic attribution remains readable inside all exported frames.
  if(settings.map){ftext(c,"© OpenStreetMap contributors",685,1015,14,T.sub,550,"right")}
 }else ftext(c,"No locations in selected dates",360,650,24,T.sub,600,"center");
 const dateRange=g? [g.pts.find(a=>validDate(a.t))?.t,[...g.pts].reverse().find(a=>validDate(a.t))?.t]:[];
 ftext(c,"✳  MY TIMELINE",42,59,21,color,800);ftext(c,settings.sample?"SAMPLE":"TRAVEL RECAP",678,59,17,T.sub,650,"right");
 wrap(c,settings.title||"My journey",42,124,636,52,58,T.ink);
 if(settings.stats){
  c.fillStyle=T.grid;c.fillRect(42,1043,636,1);
  ftext(c,Number.isFinite(currentTimestamp)?dateLabel(currentTimestamp,{year:"numeric"}):"JOURNEY",42,1082,20,T.sub,650);
  ftext(c,Math.round(distance).toLocaleString("en-IN"),42,1164,68,T.ink,780);
  const str=Math.round(distance).toLocaleString("en-IN");c.font="780 68px system-ui";ftext(c," KM",42+c.measureText(str).width,1164,24,color,750);
  ftext(c,"DISTANCE TRAVELED · EST.",42,1197,15,T.sub,650);
  if(dateRange.length&&validDate(dateRange[0]))ftext(c,dateLabel(dateRange[0])+" – "+dateLabel(dateRange[1],{year:"numeric"}),678,1231,17,T.sub,500,"right");
 }else ftext(c,"MY JOURNEY",42,1162,24,T.sub,750);
 c.fillStyle=T.grid;c.fillRect(42,1252,636,5);c.fillStyle=color;c.fillRect(42,1252,636*routeP,5);c.restore();
}
function snapshot(){return {earth:$("earth").value==="satellite"?geometry?.earth:null,recap:$("mode").value==="recap",theme,color:routeColor,geometry,map:mapImage,title:$("title").value.trim(),stats:$("stats").checked,labels:$("labels").checked,sample:isSample}}
function formatSec(s){return Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0")}
function sync(){draw(canvas,progress,snapshot());$("scrub").value=Math.round(progress*1000);$("time").textContent=formatSec(progress*duration);$("length").textContent=formatSec(duration);$("play").textContent=playing?"Ⅱ":"▶";$("play").setAttribute("aria-label",playing?"Pause preview":"Play preview")}
function stopPlayback(){playing=false;cancelAnimationFrame(raf)}
function play(){if(!points.length)return;if(playing){stopPlayback();sync();return}if(progress>=1)progress=0;playing=true;const start=performance.now()-progress*duration*1000;
 function tick(now){if(!playing)return;progress=clamp((now-start)/(duration*1000),0,1);if(progress>=1){playing=false;sync();return}sync();raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick);sync();}
function recorderType(){if(typeof MediaRecorder==="undefined")return null;for(const type of ["video/mp4;codecs=avc1.4D0028","video/mp4","video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"]){if(MediaRecorder.isTypeSupported(type))return type}return ""}
$("earth").onchange=()=>{allowRemoteEarth=$("earth").value==="satellite";chooseEarth()};
$("mode").onchange=()=>{const classic=$("mode").value==="classic";$("osmControls").hidden=$("classicControls").hidden=!classic;stopPlayback();progress=0;loadMap();play()};
function updateQuality(){
 $("render").textContent="Watch 5s ad & export "+quality+"p";
 $("downloadAgain").hidden=true;
 const t=recorderType();$("formatInfo").textContent=t===null?"This browser does not support local video recording. Try Chrome or Edge.":(t.includes("mp4")?"MP4 · 30 fps":"WebM · 30 fps (Instagram may require MP4 conversion)")+" · "+duration+" seconds";
}
function openExport(){if(!points.length)return;stopPlayback();sync();$("exportStatus").textContent="";$("exportProgress").hidden=true;$("downloadAgain").hidden=true;updateQuality();$("exportDialog").showModal()}
function exportingUI(on){exporting=on;$("render").disabled=on;$("exportClose").disabled=on;$("cancelRender").hidden=!on;document.querySelectorAll(".quality").forEach(x=>x.disabled=on);$("exportProgress").hidden=!on}
let movieName, movieQuality;
function downloadMovie(){
 const link=document.createElement("a");link.download=movieName;link.href=lastDownload;document.body.append(link);link.click();link.remove()
}
function saveMovie(blob,ext,s){
 if(lastDownload)URL.revokeObjectURL(lastDownload);
 lastDownload=URL.createObjectURL(blob);movieQuality=quality;
 movieName=((s.title||"trailcut").replace(/[^a-zA-Z0-9]+/g,"-").replace(/^-|-$/g,"").toLowerCase()||"trailcut")+"."+ext;
 $("downloadAgain").hidden=false;downloadMovie();
 $("exportStatus").textContent="Your "+ext.toUpperCase()+" video is ready! "+(blob.size/1048576).toFixed(1)+" MB."
}
async function unlock(resolution){
 if(waitingReward||exporting)return false;
 waitingReward=true;$("exportStatus").textContent="";$("render").disabled=$("exportClose").disabled=$("downloadAgain").disabled=true;
 document.querySelectorAll(".quality").forEach(x=>x.disabled=true);
 let granted=false;
 try{granted=await window.directReward(resolution)}
 finally{
 waitingReward=false;$("render").disabled=$("exportClose").disabled=$("downloadAgain").disabled=false;
 document.querySelectorAll(".quality").forEach(x=>x.disabled=false);
 $("exportStatus").textContent=granted?"Download unlocked.":"Ad closed early. No download was started."
 }
 return granted
}
$("downloadAgain").onclick=async()=>{if(lastDownload&&await unlock(movieQuality))downloadMovie()};
async function exportVideo(){
 if(exporting||waitingReward||!points.length)return;
 const mime=recorderType();if(mime===null||!HTMLCanvasElement.prototype.captureStream){$("exportStatus").textContent="Video recording isn't supported in this browser. Please try desktop Chrome or Edge.";return}
 if(!await unlock(quality))return;
 await landReady;stopPlayback();const s=snapshot(), d=duration, output=document.createElement("canvas");output.width=quality;output.height=quality*16/9;let stream, recorder, chunks=[],cancelled=false,frame=0,stopped=false;
 exportingUI(true);$("downloadAgain").hidden=true;$("exportProgress").value=0;$("exportStatus").textContent="Rendering your video… Keep this tab open.";
 try{
  output.getContext("2d",{willReadFrequently:true,alpha:false});
  if(await encodeTimeline(output,s,d))return;
  draw(output,0,s);stream=output.captureStream(30);recorder=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:quality===1080?8000000:4000000});
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  function finish(cancel){if(stopped)return;stopped=true;cancelled=cancel;cancelAnimationFrame(frame);if(recorder.state!=="inactive")recorder.stop();else cleanup()}
  function cleanup(){stream?.getTracks().forEach(t=>t.stop());exportingUI(false);renderCancel=null}
  recorder.onerror=e=>{cancelled=true;finish(true);$("exportStatus").textContent="Recording failed. Try HD or another browser."};
  recorder.onstop=()=>{cleanup();if(cancelled){$("exportStatus").textContent="Export canceled.";return}if(!chunks.length){$("exportStatus").textContent="No video produced; try another browser.";return}const type=recorder.mimeType||mime||"video/webm",blob=new Blob(chunks,{type}),ext=type.includes("mp4")?"mp4":"webm";
    saveMovie(blob,ext,s)};
  recorder.start(250);const start=performance.now();renderCancel=()=>finish(true);
  function tick(now){const t=clamp((now-start)/(d*1000),0,1);draw(output,t,s);$("exportProgress").value=t;$("exportStatus").textContent="Rendering… "+Math.round(t*100)+"%";if(t>=1){finish(false);return}frame=requestAnimationFrame(tick)}frame=requestAnimationFrame(tick);
 }catch(e){stream?.getTracks().forEach(t=>t.stop());exportingUI(false);$("exportStatus").textContent="Couldn't record this video: "+e.message}
}
$("drop").onclick=()=>$("file").click();$("drop").onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();$("file").click()}};$("file").onchange=e=>{openFile(e.target.files?.[0]);e.target.value=""};
for(const e of ["dragenter","dragover"])$("drop").addEventListener(e,x=>{x.preventDefault();$("drop").classList.add("over")});
for(const e of ["dragleave","drop"])$("drop").addEventListener(e,x=>{x.preventDefault();$("drop").classList.remove("over")});
$("drop").addEventListener("drop",e=>openFile(e.dataTransfer.files?.[0]));
$("sample").onclick=()=>{currentFileRequest++;useData(sample,"Gujarat & Maharashtra",true)};
$("from").onchange=$("to").onchange=applyDates;$("resetDates").onclick=()=>{setDates();applyDates()};
$("title").oninput=$("stats").onchange=$("labels").onchange=sync;
$("basemap").onchange=loadMap;
$("play").onclick=play;$("replay").onclick=()=>{stopPlayback();progress=0;play()};$("scrub").oninput=e=>{stopPlayback();progress=Number(e.target.value)/1000;sync()};
$("duration").onchange=e=>{stopPlayback();duration=+e.target.value;sync()};
document.querySelectorAll(".theme").forEach(b=>b.onclick=()=>{theme=b.dataset.theme;routeColor=themes[theme].accent;document.querySelectorAll(".theme").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".swatch").forEach(x=>x.classList.toggle("selected",x.dataset.color===routeColor));sync()});
document.querySelectorAll(".swatch").forEach(b=>b.onclick=()=>{routeColor=b.dataset.color;document.querySelectorAll(".swatch").forEach(x=>x.classList.toggle("selected",x===b));sync()});
$("help").onclick=()=>$("helpDialog").showModal();$("privacyHelp").onclick=()=>$("privacyDialog").showModal();document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$("export").onclick=$("export2").onclick=openExport;$("exportClose").onclick=()=>{if(!exporting&&!waitingReward)$("exportDialog").close()};$("exportDialog").addEventListener("cancel",e=>{if(exporting||waitingReward)e.preventDefault()});
document.querySelectorAll(".quality").forEach(b=>b.onclick=()=>{quality=+b.dataset.quality;document.querySelectorAll(".quality").forEach(x=>x.classList.toggle("active",x===b));updateQuality()});
$("render").onclick=exportVideo;$("cancelRender").onclick=()=>renderCancel?.();
useData(sample,"Gujarat & Maharashtra",true);

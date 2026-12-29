// NASA GIBS Blue Marble, shaded relief and bathymetry, Web Mercator.
const nasaBase="https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/";
let localEarth, satelliteJob=0;
function earthImage(url){
 return new Promise((resolve,reject)=>{
  const img=new Image();img.crossOrigin="anonymous";img.referrerPolicy="no-referrer";
  const timeout=setTimeout(()=>{img.src="";reject(Error("Timeout"))},14000);
  img.onload=()=>{clearTimeout(timeout);resolve(img)};
  img.onerror=()=>{clearTimeout(timeout);reject(Error("Image unavailable"))};img.src=url;
 });
}
function bundledArea(g){
 return g && g.cx*256-365*256/g.scale>=176 && g.cx*256+365*256/g.scale<=184 &&
 g.cy*256-720*256/g.scale>=106 && g.cy*256+570*256/g.scale<=119
}
async function satelliteFor(g,job){
 if(bundledArea(g)){
  const img=await (localEarth ||= earthImage("./india-west.jpg").then(src=>{const b=surface(src.width,src.height);b.getContext("2d",{willReadFrequently:true}).drawImage(src,0,0);return b}).catch(e=>{localEarth=null;throw e}));
  return {img,left:176/256,top:106/256,world:65536};
 }
 let z=clamp(Math.ceil(Math.log2(g.scale/256)),0,8),n=2**z;
 const x0=Math.floor((g.cx-660/g.scale)*n),x1=Math.floor((g.cx+660/g.scale)*n);
 const y0=Math.max(0,Math.floor((g.cy-1040/g.scale)*n)),y1=Math.min(n-1,Math.floor((g.cy+910/g.scale)*n));
 const img=surface((x1-x0+1)*256,(y1-y0+1)*256),c=img.getContext("2d");
 const tiles=[],cache=new Map();
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)tiles.push([x,y]);
 async function worker(){
  while(tiles.length&&job===satelliteJob){
   const [x,y]=tiles.shift(),path=nasaBase+z+"/"+y+"/"+((x%n+n)%n)+".jpeg";
   if(!cache.has(path))cache.set(path,earthImage(path));
   const tile=await cache.get(path);c.drawImage(tile,(x-x0)*256,(y-y0)*256);
  }
 }
 await Promise.all(Array.from({length:6},worker));
 return {img,left:x0/n,top:y0/n,world:n*256};
}
function chooseEarth(){
 const job=++satelliteJob,g=geometry,note=$("earthNote");
 $("earthControls").hidden=$("mode").value!=="recap";
 $("export").disabled=$("export2").disabled=!g;
 if(!g||$("earthControls").hidden)return;
 if($("earth").value!=="satellite"){
  note.textContent=bundledArea(g)?"Satellite imagery for this area is included.":"Satellite mode requests regional tiles from NASA, which can reveal your approximate trip area.";
  sync();return;
 }
 const ready=()=>{note.textContent="NASA Blue Marble · "+(bundledArea(g)?"Included with Trailcut":"Satellite imagery loaded");sync()};
 if(g.earth){ready();return}
 note.textContent="Loading satellite imagery…";
 $("export").disabled=$("export2").disabled=true;
 satelliteFor(g,job).then(layer=>{
  if(job!==satelliteJob)return;
  g.earth=layer;ready();
 }).catch(()=>{
  if(job!==satelliteJob)return;
  $("earth").value="illustrated";note.textContent="Satellite imagery unavailable. Showing the illustrated map. Select Satellite to retry.";sync()
 }).finally(()=>{if(job===satelliteJob)$("export").disabled=$("export2").disabled=false});
}
function paintEarth(c,g,layer,cx,cy,zoom){
 const ratio=layer.world/g.scale,w=720*ratio/zoom,h=1280*ratio/zoom;
 const x=(g.cx-layer.left)*layer.world+(cx-360)*ratio-w/2;
 const y=(g.cy-layer.top)*layer.world+(cy-615)*ratio-h*715/1280;
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality="low";
 c.drawImage(layer.img,x,y,w,h,0,0,720,1280);
 c.fillStyle="rgba(2,13,20,.26)";c.fillRect(0,0,720,1280);
}

"use strict";
const cities=[
["Ahmedabad",23.023,72.571],["Surat",21.17,72.831],["Mumbai",19.076,72.878],["Pune",18.52,73.857],["Vadodara",22.307,73.181],["Bharuch",21.705,72.995],["Vapi",20.39,72.91],["Shirdi",19.765,74.477],["Saputara",20.58,73.75],["Lonavala",18.755,73.407],["Gandhinagar",23.216,72.636],["Nadiad",22.69,72.86],["Anand",22.565,72.928],["Sanand",22.99,72.38],["Mehsana",23.59,72.37],["Bavla",22.84,72.36],["Kalol",23.245,72.495],["Viramgam",23.12,72.05],["Vadnagar",23.785,72.64],["Kheralu",23.886,72.62],["Surendranagar",22.727,71.64],["Limbdi",22.57,71.81],["Khambhat",22.318,72.62],["Kheda",22.75,72.68],["Adalaj",23.166,72.58],["Thaltej",23.05,72.5],["Gota",23.10,72.54],["Navsari",20.95,72.93],["Nashik",20.01,73.79],["Thane",19.22,72.98],["Rajkot",22.30,70.80],["Udaipur",24.585,73.71],["Jaipur",26.91,75.79],["Delhi",28.61,77.21],["Bengaluru",12.97,77.59],["Hyderabad",17.38,78.49],["Kolkata",22.57,88.36],["Chennai",13.08,80.27],["Panaji",15.49,73.83],["Indore",22.72,75.86],["Chandigarh",30.74,76.79],["Lucknow",26.85,80.95],["Kochi",9.93,76.27],["Nagpur",21.15,79.09],["Agra",27.18,78.01],["Jodhpur",26.24,73.02],["Jaisalmer",26.916,70.908],["Bikaner",28.02,73.31],["Bhavnagar",21.76,72.15]
];
function makeSample(){
 const stops=[0,25,26,10,0,15,13,0,14,19,18,10,0,17,20,21,15,0,23,22,12,11,0,11,4,5,1,8,7,3,9,2,6,1,5,4,12,0,26,24,16,14,0,13,17,0,10,0];
 let data=[],seed=692,time=Date.UTC(2026,8,28,6),rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=1;i<stops.length;i++){
  let [name,a,b]=cities[stops[i-1]], [dest,x,y]=cities[stops[i]],n=32, bend=(rand()-.5)*.28, d=Math.hypot(a-x,b-y);
  for(let j=i===1?0:1;j<=n;j++){let u=j/n,q=Math.sin(u*Math.PI)*(bend+.021*Math.sin(12*u+i)+.018*(rand()-.5));data.push({lat:a+(x-a)*u+q*(b-y),lon:b+(y-b)*u+q*(x-a),name:j===0?name:j===n?dest:"",t:time+(i-1+u)*90*86400000/(stops.length-1),segment:i})}
 }return data
}
let coastData,texture;
const landReady=fetch("./land.bin").then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(b=>{coastData=new Float32Array(b);if(geometry){delete geometry.backdrop;sync()}}).catch(()=>{ $("dataNote").textContent="Coastlines unavailable. Using the illustrated background."});
function surface(w,h){let b=document.createElement("canvas");b.width=w;b.height=h;return b}
function terrain(){
 if(texture)return texture;
 let b=surface(1024,1024),c=b.getContext("2d"),seed=8171;
 c.fillStyle="#192922";c.fillRect(0,0,1024,1024);
 for(let n of [6,14,32,64,128,256,512,1024]){
  let a=surface(n,n),k=a.getContext("2d"),im=k.createImageData(n,n);
  for(let i=0;i<im.data.length;i+=4){let v=(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296,sub=Math.cos(i*0.12);
   im.data[i]=v*48+3+sub*6;im.data[i+1]=v*37+20;im.data[i+2]=v*18+23;im.data[i+3]=255}
  k.putImageData(im,0,0);c.globalAlpha=n<=14?.46:n<256?.27:.17;c.drawImage(a,0,0,1024,1024)
 }texture=b;return b
}
function makeBackdrop(g){
 const w=1800,h=3000,k=1.65,b=surface(w,h),c=b.getContext("2d"),path=new Path2D(),S=k*g.scale;
 const u=w/2-g.cx*S,v=h/2-g.cy*S;
 c.fillStyle="#0c242c";c.fillRect(0,0,w,h);
 if(coastData){
 const d=coastData;
 for(let i=0;i<d.length;){
  let count=d[i],x0=d[i+1],y0=d[i+2],x1=d[i+3],y1=d[i+4],end=i+5+count*2;
  if(y1*S+v>=-10&&y0*S+v<h+10){
  for(let shift=Math.ceil((-u-10)/S-x1);shift<=Math.floor((w-u+10)/S-x0);shift++){
    path.moveTo((d[i+5]+shift)*S+u,d[i+6]*S+v);
    for(let j=i+7;j<end;j+=2)path.lineTo((d[j]+shift)*S+u,d[j+1]*S+v);
    path.closePath()
  }}i=end;
 }
 c.save();c.strokeStyle="#315560";c.lineWidth=3;c.shadowBlur=21;c.shadowColor="#51a9c9";c.stroke(path);c.restore();
 c.save();c.clip(path,"evenodd")
 }
 c.fillStyle=c.createPattern(terrain(),"repeat");c.fillRect(0,0,w,h);
 if(coastData)c.restore();
 return {b,k}
}
const spectrum=["#35dffe","#ac57ff","#ff2eae","#ff547e","#ffbf32","#c6fc35","#45ff8a","#00e6c5","#5187ff"];
const smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x));
function prepareRecap(g){
 const {positions:ps,pts,cum,total}=g,n=ps.length;
 let stops=[0],leg=[],names=[],seen=new Set(),colors=[],timing=[0],first=NaN,last=NaN;
 const addName=(name,x,y)=>{if(!name||name.length>32||seen.has(name.toUpperCase()))return;seen.add(name.toUpperCase());names.push({name:name.toUpperCase(),x,y})};
 for(let i=0;i<n;i++){
  let a=pts[i],prev=pts[i-1];if(validDate(a.t)){if(!validDate(first))first=a.t;last=a.t}
  if(i){
   if((a.segment!==prev.segment&&a.segment!=null&&g.segmented)||(!g.segmented&&a.t-prev.t>1800000))stops.push(i-1);
   timing[i]=timing[i-1]+Math.pow(Math.max(0,cum[i]-cum[i-1]),.72)+.00001;
  }
  leg[i]=stops.length-1;
  colors[i]=spectrum[(leg[i]*3+Math.floor(cum[i]/Math.max(.01,total/68)))%spectrum.length];
  if(a.name)addName(a.name,ps[i].x,ps[i].y)
 }
 for(const [name,lat,lon] of cities){let p=merc({lat,lon}),x=360+(p.x-g.cx)*g.scale,y=615+(p.y-g.cy)*g.scale;
 if(x>-210&&x<930&&y>-180&&y<1500&&ps.some(q=>Math.hypot(q.x-x,q.y-y)<Math.min(92,g.scale*.0015)))addName(name,x,y)}
 const duration=timing[n-1]||1;
 function at(t){
  let z=clamp(t,0,1)*duration,lo=0,hi=n-1;while(lo<hi){let m=(lo+hi+1)>>1;if(timing[m]<=z)lo=m;else hi=m-1}
  let i=lo,j=Math.min(n-1,i+1),f=(z-timing[i])/(timing[j]-timing[i]||1),mix=(a,b)=>a+(b-a)*f;
  return {i,j,x:mix(ps[i].x,ps[j].x),y:mix(ps[i].y,ps[j].y),km:mix(cum[i],cum[j]),t:validDate(pts[i].t)&&validDate(pts[j].t)?mix(pts[i].t,pts[j].t):pts[i].t}
 }
 const frames=[];
 for(let j=0;j<=240;j++){
  let t=j/240,l=Infinity,r=-Infinity,top=Infinity,bottom=-Infinity;
  for(let z=-20;z<=12;z++){let a=at(t+z*.0037);l=Math.min(l,a.x);r=Math.max(r,a.x);top=Math.min(top,a.y);bottom=Math.max(bottom,a.y)}
  let scale=clamp(Math.min(470/(r-l||1),585/(bottom-top||1)),1,8),cur=at(t);
  frames.push({x:(l+r)*.37+cur.x*.26,y:(top+bottom)*.37+cur.y*.26,s:Math.log(scale)})
 }
 for(let iter=0;iter<3;iter++){let copy=frames.slice();for(let i=0;i<frames.length;i++){let a={x:0,y:0,s:0};for(let j=-5;j<=5;j++){let q=copy[clamp(i+j,0,240)];for(let k in a)a[k]+=q[k]/11}frames[i]=a}}
 return {at,frames,names,first,last,colors,stops,leg,overview:Math.min(1.28,608/Math.max(1,...ps.map(q=>2*Math.abs(q.x-360))))};
}
function drawRecap(target,p,s){
 const c=target.getContext("2d"),g=s.geometry,ps=g.positions;
 const R=g.recap||(g.recap=prepareRecap(g));
 const t=clamp((p-.014)/.855,0,1),a=R.at(t),end=smooth((p-.811)/.082),intro=smooth(p/.078),idx=Math.min(239,Math.floor(t*240)),frac=t*240-idx;
 const avg=key=>R.frames[idx][key]*(1-frac)+R.frames[idx+1][key]*frac;
 let zoom=Math.exp(avg("s"))*intro+7*(1-intro),cx=avg("x")*intro+ps[0].x*(1-intro),cy=avg("y")*intro+ps[0].y*(1-intro);
 zoom=Math.min(zoom,255/Math.max(.001,Math.abs(cx-a.x)),345/Math.max(.001,Math.abs(cy-a.y)));zoom=Math.max(1,zoom)*(1-end)+R.overview*end;
 cx=cx*(1-end)+360*end;cy=cy*(1-end)+615*end;
 const X=x=>360+(x-cx)*zoom,Y=y=>715+(y-cy)*zoom;
 c.save();c.scale(target.width/720,target.height/1280);c.fillStyle="#10252a";c.fillRect(0,0,720,1280);
 if(s.earth){paintEarth(c,g,s.earth,cx,cy,zoom)}else{
 const {b,k}=g.backdrop||(g.backdrop=makeBackdrop(g));
 c.drawImage(b,b.width/2+(cx-360-360/zoom)*k,b.height/2+(cy-615-715/zoom)*k,720*k/zoom,1280*k/zoom,0,0,720,1280);
 c.globalAlpha=.29;c.fillStyle=c.createPattern(terrain(),"repeat");c.fillRect(0,0,720,1280);c.globalAlpha=1;
 }
 let vignette=c.createRadialGradient(360,687,185,360,687,790);vignette.addColorStop(0,"#00000000");vignette.addColorStop(1,"#00000078");c.fillStyle=vignette;c.fillRect(0,0,720,1280);
 c.lineJoin="round";c.lineCap="round";c.lineWidth=s.earth?4.2:3.35;
 if(s.earth){c.save();c.lineWidth=7;c.strokeStyle="rgba(3,12,19,.62)";c.beginPath();c.moveTo(X(ps[0].x),Y(ps[0].y));for(let j=1;j<=a.i;j++)c.lineTo(X(ps[j].x),Y(ps[j].y));c.lineTo(X(a.x),Y(a.y));c.stroke();c.restore()}
 let color;
 for(let i=1;i<=a.j;i++){
  if(R.colors[i]!==color){if(color)c.stroke();color=R.colors[i];c.strokeStyle=color;c.beginPath();c.moveTo(X(ps[i-1].x),Y(ps[i-1].y))}
  c.lineTo(i===a.j?X(a.x):X(ps[i].x),i===a.j?Y(a.y):Y(ps[i].y))
 }if(color)c.stroke();
 const mx=X(a.x),my=Y(a.y);
 if(s.labels){
 c.save();c.font="bold 19px system-ui";c.textBaseline="middle";c.textAlign="center";c.shadowColor="#050903";c.shadowBlur=7;c.lineWidth=4;c.strokeStyle="#11170ebe";
 let filled=[];if(end<1)filled.push([mx-72,my-24,mx+72,my+79]);
 for(let q of R.names){
  let x=X(q.x),y=Y(q.y),w=c.measureText(q.name).width;
  if(x<0||x>720||y<232||y>1228||w>360)continue;
  const dx=x<360?-1:1;
  for(const [ox,oy] of [[dx*(w/2+13),-4],[0,-28],[0,27],[-dx*(w/2+13),-3]]){
   const u=x+ox,v=y+oy,box=[u-w/2-6,v-14,u+w/2+6,v+14];
   if(box[0]<8||box[2]>712||box[1]<235||box[3]>1230||filled.some(r=>r[2]>box[0]&&r[0]<box[2]&&r[3]>box[1]&&r[1]<box[3]))continue;
   filled.push(box);c.strokeText(q.name,u,v);c.fillStyle="#f4e5ca";c.fillText(q.name,u,v);break;
  }
  if(filled.length>=24)break;
 }c.restore()}
 if(p>.012&&end<1){
 c.save();c.globalAlpha=1-end;c.shadowBlur=23;c.shadowColor=R.colors[a.j];c.fillStyle=R.colors[a.j];c.beginPath();c.arc(mx,my,11,0,7);c.fill();c.fill();c.fillStyle="white";c.beginPath();c.arc(mx,my,8,0,7);c.fill();
 const gain=a.km-g.cum[R.stops[R.leg[a.j]]];c.shadowColor="#000";c.shadowBlur=7;
 if(s.stats)ftext(c,"+"+Math.max(0,gain).toFixed(1)+" km",clamp(mx,95,625),my+47,24,"white",750,"center");c.restore()}
 let shade=c.createLinearGradient(0,0,0,325);shade.addColorStop(0,"#050b09cd");shade.addColorStop(1,"#050b0900");c.fillStyle=shade;c.fillRect(0,0,720,325);
 c.shadowColor="#000";c.shadowOffsetY=3;c.shadowBlur=9;
 if(s.stats){
 ftext(c,Math.round(a.km).toLocaleString("en-US")+" km",360,111,68,"#fff",800,"center");
 let date=dateLabel(a.t,{year:"numeric"});if(end>.9){
 let count=g.trips,range=validDate(R.first)?dateLabel(R.first)+" – "+dateLabel(R.last,{year:"numeric"}):"";
 date=(count?count.toLocaleString("en-US")+(count===1?" trip":" trips")+(range?" · ":""):"")+range}
 ftext(c,date,360,151,25,"#fff",700,"center")
 }
 c.font="bold 39px Georgia,serif";c.textAlign="center";c.fillStyle="#fffdf7";c.fillText(s.title||"My Travel Timeline",360,s.stats?225:120,668);
 c.shadowBlur=0;ftext(c,s.earth?"Satellite imagery  ·  NASA Blue Marble":"Illustrated map  ·  Natural Earth",360,1255,14,"#ced4d2",500,"center");c.restore()
}

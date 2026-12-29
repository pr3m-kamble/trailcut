"use strict";
async function encodeTimeline(out,settings,seconds){
 if(!window.VideoEncoder||!window.VideoFrame||!window.Mp4Muxer)return false;
 const width=out.width,height=out.height,fps=30,total=seconds*fps;
 const config={codec:"avc1.420028",width,height,framerate:fps,bitrate:width>720?9000000:5000000,avc:{format:"avc"},latencyMode:"realtime",hardwareAcceleration:"prefer-software"};
 let encoder,aborted=false,error;
 try{
  if(!(await VideoEncoder.isConfigSupported(config)).supported){
   delete config.hardwareAcceleration;
   if(!(await VideoEncoder.isConfigSupported(config)).supported)return false;
  }
  const target=new Mp4Muxer.ArrayBufferTarget(),mux=new Mp4Muxer.Muxer({target,video:{codec:"avc",width,height,frameRate:fps},fastStart:"in-memory"});
  encoder=new VideoEncoder({output:(chunk,meta)=>{try{mux.addVideoChunk(chunk,meta)}catch(e){error=e}},error:e=>{error=e}});
  encoder.configure(config);
  renderCancel=()=>{aborted=true};
  const pause=()=>new Promise(ok=>setTimeout(ok,2));
  const ts=i=>Math.round(i*1000000/fps);
  for(let i=0;i<total;i++){
   while(!error&&!aborted&&encoder.encodeQueueSize>5)await pause();
   if(aborted)break;if(error)throw error;
   draw(out,i/(total-1),settings);
   const frame=new VideoFrame(out,{timestamp:ts(i),duration:ts(i+1)-ts(i)});
   try{encoder.encode(frame,{keyFrame:i%60===0})}finally{frame.close()}
   if(i%4===0){
    $("exportProgress").value=i/total;
    $("exportStatus").textContent="Rendering MP4… "+Math.floor(100*i/total)+"%";
    await pause()
   }
  }
  if(!aborted){await encoder.flush();if(error)throw error;mux.finalize()}
  exportingUI(false);renderCancel=null;
  if(aborted){$("exportStatus").textContent="Export canceled.";return true}
  saveMovie(new Blob([target.buffer],{type:"video/mp4"}),"mp4",settings);return true;
 }catch(e){renderCancel=null;$("exportStatus").textContent="Switching to real-time recording…";return false}
 finally{if(encoder&&encoder.state!=="closed")encoder.close()}
}

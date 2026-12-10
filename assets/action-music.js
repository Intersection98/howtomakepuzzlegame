window.TutorialAudio=(()=>{
const scriptUrl=document.currentScript?.src||new URL('assets/action-music.js',document.baseURI).href;
// These phrases and sampled instruments are shared with the first-eight-level film.
const THEMES=[
 {notes:[77,81,79,77,72,74,76,77],chord:[53,57,60,65],bass:41},
 {notes:[74,77,81,79,77,76,74,72],chord:[50,53,57,60],bass:38},
 {notes:[81,84,81,79,77,74,76,77],chord:[58,62,65,69],bass:46},
 {notes:[77,79,81,84,81,79,77,76],chord:[48,52,55,58],bass:36},
 {notes:[81,84,86,84,81,79,77,79],chord:[53,57,60,64],bass:41},
 {notes:[77,81,84,81,79,77],chord:[55,59,62,65],bass:43},
 {notes:[79,77,74,77,81,79,77,76],chord:[50,53,57,60],bass:38},
 {notes:[76,79,82,81,79,77,76,77],chord:[48,52,55,58],bass:36}
];
const SAMPLES={
 bell:[
  {pitch:72,url:new URL('./audio/music-box-c5.wav',scriptUrl)},
  {pitch:84,url:new URL('./audio/music-box-c6.wav',scriptUrl)}
 ],
 pluck:[
  {pitch:60,url:new URL('./audio/pizzicato-c4.wav',scriptUrl)},
  {pitch:72,url:new URL('./audio/pizzicato-c5.wav',scriptUrl)}
 ],
 vibes:[
  {pitch:60,url:new URL('./audio/vibes-c4.wav',scriptUrl)},
  {pitch:72,url:new URL('./audio/vibes-c5.wav',scriptUrl)}
 ],
 wood:[{pitch:76,url:new URL('./audio/woodblock.wav',scriptUrl)}],
 guitar:[{pitch:60,url:new URL('./audio/guitar-c4.wav',scriptUrl)}],
 bass:[{pitch:36,url:new URL('./audio/bass-c2.wav',scriptUrl)}]
};

function createActionMusic({enabled=true,stage=1,recording=false}={}){
 const mixLevel=1.5; // Compensate the gentler compressor's lower makeup gain.
 let context,output,master,decodeTask,resumeTask,recordingNode,theme,stepIndex=0,lastStep=-Infinity;
 const buffers=new Map(),voices=new Set(),envelopes=new WeakMap();
 // Fetch early, but create/resume the audio context only on user interaction.
 const files=new Map(Object.entries(SAMPLES).filter(([kind])=>recording||!['guitar','bass'].includes(kind)).flatMap(([,samples])=>samples).map(sample=>[
  sample.url.href,fetch(sample.url).then(response=>{
   if(!response.ok)throw new Error('Audio sample unavailable');
   return response.arrayBuffer();
  }).catch(()=>null)
 ]));
 function unlock(){
  if(!enabled)return;
  try{
   if(!context){
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Audio)return;
    context=new Audio();
    output=context.createGain();output.gain.value=recording?.92:.62;
    // Preserve the sampled attack and lift clarity without boosting the bass bed.
    const rumble=context.createBiquadFilter(),body=context.createBiquadFilter(),air=context.createBiquadFilter();
    rumble.type='highpass';rumble.frequency.value=38;rumble.Q.value=.7;
    body.type='peaking';body.frequency.value=380;body.Q.value=.75;body.gain.value=-2.2;
    air.type='highshelf';air.frequency.value=2600;air.gain.value=2.8;
    output.connect(rumble);rumble.connect(body);body.connect(air);
    const limiter=context.createDynamicsCompressor();
    limiter.threshold.value=-8;limiter.knee.value=8;limiter.ratio.value=4;
    limiter.attack.value=.012;limiter.release.value=.16;
    // A light stereo room adds bloom; filter the wet path to avoid muddy tails.
    const dry=context.createGain(),wet=context.createGain(),room=context.createConvolver();
    const roomLowCut=context.createBiquadFilter(),roomHighCut=context.createBiquadFilter();
    dry.gain.value=1;wet.gain.value=.16;
    roomLowCut.type='highpass';roomLowCut.frequency.value=300;roomLowCut.Q.value=.7;
    roomHighCut.type='lowpass';roomHighCut.frequency.value=7200;roomHighCut.Q.value=.7;
    const impulse=context.createBuffer(2,Math.round(context.sampleRate*.85),context.sampleRate);
    let seed=110607;
    for(let channel=0;channel<2;channel++){
     const samples=impulse.getChannelData(channel);
     for(let i=0;i<samples.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      samples[i]=(seed/4294967296*2-1)*Math.exp(-i/(context.sampleRate*.18))*.025;
     }
     [.019,.031,.047,.069].forEach((delay,i)=>{samples[Math.round((delay+channel*.003)*context.sampleRate)]+=.35/(i+1);});
    }
    room.buffer=impulse;
    air.connect(dry);dry.connect(limiter);
    air.connect(room);room.connect(roomLowCut);roomLowCut.connect(roomHighCut);roomHighCut.connect(wet);wet.connect(limiter);
    master=context.createGain();master.gain.value=mixLevel;limiter.connect(master);
    if(recording){recordingNode=context.createMediaStreamDestination();master.connect(recordingNode);}
    else master.connect(context.destination);
   }
   if(context.state==='suspended')resumeTask=context.resume().catch(()=>{});
   decodeTask??=Promise.all([...files].map(async([url,file])=>{
    const bytes=await file;
    if(bytes)try{buffers.set(url,await context.decodeAudioData(bytes));}catch{}
   }));
  }catch{}
 }
 async function prepare(signal){
  unlock();
  if(!context||(recording&&!recordingNode))throw new Error('此浏览器暂不支持带音乐的视频导出，可以先分享图片');
  const aborted=()=>new DOMException('Cancelled','AbortError');
  if(signal?.aborted)throw aborted();
  let cancel;
  const cancellation=new Promise((_,reject)=>{
   cancel=()=>reject(aborted());
   signal?.addEventListener('abort',cancel,{once:true});
  });
  try{
   await Promise.race([Promise.all([decodeTask,resumeTask]),cancellation]);
   if(context.state!=='running')throw new Error('音频尚未开启，请点击重试生成视频');
   if(recording){
    // "running" can precede the first audio blocks. Prime the stream before
    // MediaRecorder starts so its audio and canvas tracks share the same origin.
    const target=context.currentTime+.06,deadline=performance.now()+3000;
    let frame,finished=false;
    try{
     const primed=new Promise((resolve,reject)=>{
      const check=()=>{
       if(finished)return;
       if(signal?.aborted)return reject(aborted());
       if(context.currentTime>=target)return resolve();
       if(performance.now()>deadline)return reject(new Error('音频启动较慢，请点击重试生成视频'));
       frame=requestAnimationFrame(check);
      };
      check();
     });
     await Promise.race([primed,cancellation]);
    }finally{finished=true;if(frame!==undefined)cancelAnimationFrame(frame);}
   }
  }finally{signal?.removeEventListener('abort',cancel);}
 }
 function stopVoice(source){
  const now=context.currentTime,gain=envelopes.get(source)?.gain;
  if(gain){
   if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(now);
   else{const value=gain.value;gain.cancelScheduledValues(now);gain.setValueAtTime(value,now);}
   gain.linearRampToValueAtTime(0,now+.008);
  }
  try{source.stop(now+.009);}catch{}
 }
 function stop(){
  if(context)for(const voice of voices)stopVoice(voice);
  voices.clear();lastStep=-Infinity;
 }
 function reset(nextStage=stage){
  stop();stage=Number(nextStage)||1;
  theme=THEMES[((stage-1)%THEMES.length+THEMES.length)%THEMES.length];stepIndex=0;
 }
 function voice(kind,pitch,when,duration=.29,volume=.2){
  if(!enabled||!context||context.state==='closed')return;
  const sample=SAMPLES[kind].reduce((best,item)=>Math.abs(item.pitch-pitch)<Math.abs(best.pitch-pitch)?item:best);
  const buffer=buffers.get(sample.url.href);
  const releases={bell:.42,vibes:.5,pluck:duration<.08?.1:.26,guitar:.22,bass:.12,wood:.08};
  const envelope=context.createGain(),release=releases[kind]??.16;
  envelope.gain.setValueAtTime(0,when);
  envelope.gain.linearRampToValueAtTime(volume,when+.003);
  envelope.gain.setValueAtTime(volume,when+duration);
  envelope.gain.exponentialRampToValueAtTime(Math.max(.0001,volume*.04),when+duration+release);
  envelope.gain.linearRampToValueAtTime(0,when+duration+release+.025);
  envelope.connect(output);
  let live=0;
  const add=(source,gain=1)=>{
   const level=context.createGain();level.gain.value=gain;
   source.connect(level);level.connect(envelope);voices.add(source);envelopes.set(source,envelope);live++;
   source.onended=()=>{voices.delete(source);source.disconnect();level.disconnect();if(--live===0)envelope.disconnect();};
   source.start(when);source.stop(when+duration+release+.03);
  };
  if(buffer){
   const source=context.createBufferSource();source.buffer=buffer;
   source.playbackRate.value=kind==='wood'?1:2**((pitch-sample.pitch)/12);
   add(source);
  }else{
   // First gesture and offline fallback still produce an immediate pitched note.
   const frequency=440*2**((pitch-69)/12);
   for(const [ratio,gain] of kind==='bell'?[[1,.8],[2,.16],[3,.04]]:[[1,1]]){
    const source=context.createOscillator();
    source.type=kind==='pluck'?'triangle':'sine';
    source.frequency.value=frequency*ratio;add(source,gain);
   }
  }
  // Bound overlapping tails during a very fast continuous drag.
  while(voices.size>32){const oldest=voices.values().next().value;stopVoice(oldest);voices.delete(oldest);}
 }
 function step(kind='extend',cat=0,when){
  const index=stepIndex++,chord=theme.chord;
  let pitch=theme.notes[index%theme.notes.length]-(cat%2?12:0);
  if(kind==='retract')pitch=chord[((3-index)%4+4)%4]+12;
  if(!enabled)return;
  unlock();if(!context)return;
  const now=context.currentTime;
  // Fast drags stay a short run of distinct notes instead of collapsing to a chord.
  const at=when===undefined?Math.min(now+.12,Math.max(now,lastStep+.028)):Math.max(now,when);lastStep=at;
  voice(kind==='retract'?'pluck':'bell',pitch,at,kind==='retract'?.14:.29,kind==='push'?.16:.2);
  if(kind==='retract')voice('pluck',pitch-2,at+.12,.1,.14);
  if(kind==='push'){
   // Same high woodblock and pizzicato accent as the film; let the hit lead.
   voice('wood',76,at,.09,.28);
   voice('pluck',chord[index%4]+12,at,.14,.17);
  }
 }
 function home(delay=.08){
  unlock();if(!enabled||!context)return;
  const at=(recording?context.currentTime:Math.max(context.currentTime,lastStep))+delay;
  [theme.chord[1]+12,theme.chord[2]+12,theme.chord[0]+24].forEach((pitch,i)=>voice('vibes',pitch,at+i*.08,.22,.13));
 }
 function victory(when){
  unlock();if(!enabled||!context)return;
  const at=Math.max(context.currentTime,when??context.currentTime);
  [53,57,60,65,69].forEach((pitch,i)=>voice('vibes',pitch,at+i*.015,.65,.1));
  voice('bell',77,at,.6,.17);
  if(recording){
   voice('bass',41,at,.75,.12);
   [53,57,60,65].forEach((pitch,i)=>voice('guitar',pitch,at+i*.01,.65,.065));
  }
 }
 function intro(when){
  if(!recording||!enabled||!context)return;
  theme.chord.slice(0,3).forEach((pitch,i)=>voice('vibes',pitch+24,when+i*.075,.16,.11));
 }
 function backingBeat(index,when){
  if(!recording||!enabled||!context)return;
  voice('bass',theme.bass+(index%4===2?7:0),when,.27,.11);
  theme.chord.slice(1,3).forEach((pitch,i)=>voice('guitar',pitch,when+.25+i*.01,.18,.07));
 }
 function fadeOut(when,duration=.35){
  if(!recording||!master)return;
  master.gain.setValueAtTime(mixLevel,when);
  master.gain.linearRampToValueAtTime(0,when+duration);
 }
 function feedback(frequency=330,duration=.065){
  unlock();if(!enabled||!context)return;
  const pitch=Math.max(45,Math.min(84,Math.round(69+12*Math.log2(frequency/440))));
  voice('pluck',pitch,context.currentTime,duration,.1);
 }
 function transition(phase,nextStage=stage){
  unlock();if(!enabled||!context)return;
  const index=((Number(nextStage)||1)-1)%THEMES.length;
  const next=THEMES[(index+THEMES.length)%THEMES.length],at=context.currentTime;
  if(phase==='covering'){
   next.chord.slice(0,3).forEach((pitch,i)=>voice('vibes',pitch+24,at+i*.075,.14,.17));
  }else{
   voice('bell',next.notes[0]-12,at,.16,.13);
   voice('bell',next.notes[0],at+.1,.2,.15);
  }
 }
 function setEnabled(value){
  enabled=Boolean(value);
  if(!enabled)stop();else unlock();
  if(master){
   const now=context.currentTime;
   master.gain.cancelScheduledValues(now);
   master.gain.setValueAtTime(master.gain.value,now);
   master.gain.linearRampToValueAtTime(enabled?mixLevel:0,now+.008);
  }
 }
 function dispose(){
  stop();recordingNode?.stream.getTracks().forEach(track=>track.stop());
  if(context&&context.state!=='closed')context.close().catch(()=>{});
 }
 reset(stage);
 return {unlock,prepare,reset,step,home,victory,intro,backingBeat,fadeOut,feedback,transition,setEnabled,stop,dispose,get time(){return context?.currentTime;},get stream(){return recordingNode?.stream;}};
}

return {createActionMusic};
})();

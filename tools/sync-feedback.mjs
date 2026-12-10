// Reuse the actual game's motion, collision reactions and particles.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=path.resolve(root,'../主端/src');
const main=fs.readFileSync(path.join(source,'main.js'),'utf8');
const section=(start,end)=>{
  const a=main.indexOf(start),b=main.indexOf(end,a+start.length);
  if(a<0||b<0)throw new Error(`Original feedback section missing: ${start}`);
  return main.slice(a,b);
};
const motion=fs.readFileSync(path.join(source,'cat-motion.js'),'utf8').replace(/\bexport\s+/g,'');
const reactions=section('function clearCatEmotions()','let art=createCatArt');
const drawCat=section('function drawCat(i,t,dt){','function spawnRipple');
const resize=section('function resize(){','function drawCat(i,t,dt){')
  .replace('new ResizeObserver(resize).observe(canvas);','const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas);resize();');
const ripple=section('function spawnRipple(n,color=','function triggerHeroPurr');
const celebrate=section('function celebrate(i){','function showVictory(){')
  .split('actionMusic.home();')[0].replace('triggerHeroPurr();','')+
  'if(navigator.vibrate)navigator.vibrate(20);}\n';
const victory=section('  if(!reduced)for(let k=0;k<70;k++){','  actionMusic.victory();');
const frameHead=section('function frame(t){',"  if(mode!=='classic'){")
  .replace('function frame(t){','function frame(t){\n  if(disposed)return;');
const frameTail=section('  sparks=sparks.filter(p=>p.life>0);','function update(){')
  .replace('requestAnimationFrame(frame)','frameId=requestAnimationFrame(frame)');

const output=`/* Motion and feedback copied from 主端/src/main.js and cat-motion.js. */
window.TutorialFeedback=(()=>{
${motion}
function create({canvas,art,mechanics,layout,catStyles}){
  const cats=catStyles,mode=layout.mirror?'mirror':'push',S=500,N=5,cell=100;
  const ctx=canvas.getContext('2d'),paper=document.createElement('canvas');
  paper.width=canvas.width;paper.height=canvas.height;paper.getContext('2d').drawImage(canvas,0,0);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rules=ProjectAssets.rules({projectLayout:layout});
  const position=i=>({x:(i%N+.5)*cell,y:(Math.floor(i/N)+.5)*cell});
  const end=i=>layout.homes[i],connected=i=>paths[i].at(-1)===end(i);
  const mirrorCell=n=>Math.floor(n/5)*5+4-n%5;
  let paths=[],crates=[],active=-1,dragging=false,sound=true,visuals=[],forcedVisuals=[];
  let sparks=[],ripples=[],bump=0,bumpCat=-1,catEmotions=[],lastTime=0,frameId,disposed=false;
  ${resize}
  ${reactions}
  ${drawCat}
  ${ripple}
  ${celebrate}
  function win(){${victory}if(!reduced&&navigator.vibrate)navigator.vibrate([35,25,65]);}
  ${frameHead}
    const facts=rules.facts(paths,crates);
    const done=paths.every((p,i)=>p.at(-1)===end(i)),full=new Set([...paths.flat(),...crates]).size===layout.walkable.length;
    mechanics.render(dt,facts,layout.gates?(facts.gates||[]).map(g=>Number(g.open)):Number(facts.open),done?(full?4:5):0,reduced?0:t,paths,crates,visuals.map(v=>v?.tip));
  ${frameTail}
  function render(state,selected,context={}){
    paths=state.paths.map(p=>[...p]);crates=[...state.crates];
    dragging=Boolean(context.dragging);sound=context.sound!==false;active=dragging?selected:-1;
    if(!visuals.length)visuals=paths.map(p=>({path:[...p],tip:position(p.at(-1))}));
    if(frameId===undefined)frameId=requestAnimationFrame(frame);
  }
  function feedback(event){
    const {kind,cat,before,after,dest,direction}=event;
    if(kind==='blocked'){
      blockedCat(cat,dest,direction);
      const index=crates.indexOf(dest);if(index>=0)mechanics.resist(index);
      return;
    }
    clearCatEmotions();
    if(kind==='reset'){visuals=[];forcedVisuals=[];sparks=[];ripples=[];return;}
    if(kind==='undo'){forcedVisuals=[];return;}
    if(kind!=='move')return;
    active=cat;
    const retracting=after.paths[cat].length<before.paths[cat].length;
    const pushed=after.crates.map((to,index)=>({index,cat,from:before.crates[index],to})).filter(e=>e.from!==e.to);
    if(pushed.length){
      const current=paths;paths=before.paths;reactCat(cat,'push',pushed[0].from);paths=current;
      forcedVisuals[cat]??=[];forcedVisuals[cat].push([...paths[cat]]);
      pushed.forEach(e=>mechanics.push(e));
      if(navigator.vibrate)navigator.vibrate(18);
    }
    spawnRipple(paths[cat].at(-1),cats[cat]?.color,!retracting);
    paths.forEach((p,i)=>{if(p.at(-1)===end(i)&&before.paths[i].at(-1)!==end(i))celebrate(i);});
  }
  return {render,feedback,victory:win,release(){active=-1;dragging=false;},destroy(){disposed=true;cancelAnimationFrame(frameId);resizeObserver.disconnect();}};
}
return {create};
})();\n`;
fs.writeFileSync(path.join(root,'assets/original-feedback.js'),output);
console.log('Copied original cat motion, collision expressions, push reactions, ripples and particles.');

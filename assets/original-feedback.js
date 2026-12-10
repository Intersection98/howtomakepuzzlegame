/* Motion and feedback copied from 主端/src/main.js and cat-motion.js. */
window.TutorialFeedback=(()=>{
const catPoint=n=>({x:(n%5+.5)*100,y:(Math.floor(n/5)+.5)*100});
const sameCatPath=(a,b)=>a.length===b.length&&a.every((n,i)=>n===b[i]);
function catVisualSettled(visual,target){
  const goal=catPoint(target.at(-1));
  return sameCatPath(visual.path,target)&&Math.hypot(visual.tip.x-goal.x,visual.tip.y-goal.y)<.1;
}
function withVisualGateOccupancy(facts,visuals,layout){
  if(facts.gates){
    facts.gates.forEach(g=>{
      if(!g.occupied&&visuals.some(v=>v?.path.includes(g.door))){
        g.occupied=true;g.pinnedCats=g.boxPressed?[]:g.pressureCats;
      }
    });
    facts.occupied=facts.gates.some(g=>g.occupied);
    facts.pinnedCats=[...new Set(facts.gates.flatMap(g=>g.pinnedCats))];
  }else if(Number.isInteger(layout.door)&&!facts.occupied&&visuals.some(v=>v?.path.includes(layout.door))){
    facts.occupied=true;facts.pinnedCats=facts.boxPressed?[]:facts.pressureCats;
  }
  return facts;
}
function advanceCatVisual(visual,target,dt,{dragging=false,reduced=false}={}){
  let budget=reduced?10000:dt*(dragging?3:1.7)*(Math.abs(visual.path.length-target.length)>2?1.5:1);
  let moving=false,retracting=false,direction={x:0,y:0};
  // Retraction follows the old corners, including an interrupted partial step.
  for(let steps=0;steps<25&&budget>0;steps++){
    let common=0;
    while(common<target.length&&common<visual.path.length&&target[common]===visual.path[common])common++;
    const retract=visual.path.length>common,returning=!retract&&visual.path.length===target.length;
    if(returning&&catVisualSettled(visual,target))break;
    retracting||=retract||returning;
    const next=returning?target.at(-1):retract?visual.path.at(-2):target[visual.path.length];
    if(next===undefined){visual.path=[target[0]];visual.tip=catPoint(target[0]);break;}
    const p=catPoint(next),dx=p.x-visual.tip.x,dy=p.y-visual.tip.y,distance=Math.hypot(dx,dy);
    moving=true;direction={x:Math.sign(dx),y:Math.sign(dy)};
    if(distance<=budget){
      visual.tip=p;budget-=distance;
      if(retract)visual.path.pop();else if(!returning)visual.path.push(next);
    }else{
      visual.tip.x+=dx/distance*budget;visual.tip.y+=dy/distance*budget;budget=0;
    }
  }
  const points=visual.path.map(catPoint);
  let common=0;
  while(common<target.length&&common<visual.path.length&&target[common]===visual.path[common])common++;
  if(visual.path.length>common)points[points.length-1]={...visual.tip};
  else if(Math.hypot(visual.tip.x-points.at(-1).x,visual.tip.y-points.at(-1).y)>.1)points.push({...visual.tip});
  return {points,moving,retracting,direction};
}
function renderCatVisual(art,i,visual,target,t,dt,context={}){
  const {mode,active=-1,dragging=false,reduced=false,done=false,bump=0,bumpCat=-1,emotion={}}=context;
  const paired=mode==='mirror'&&i<2;
  const selected=active===i||(bumpCat===i&&bump>0)||(paired&&((active>=0&&active<2)||(bumpCat>=0&&bumpCat<2&&bump>0)));
  const motion=advanceCatVisual(visual,target,dt,{reduced,dragging:dragging&&(active===i||(paired&&active>=0&&active<2))});
  const breathe=reduced||motion.moving||dragging?0:Math.sin(t*.002+(paired?0:i*1.7))*.8;
  art.render(i,motion.points,{x:visual.tip.x,y:visual.tip.y+breathe},t,selected,done&&!motion.moving,selected?bump:0,{
    ...emotion,moving:motion.moving,dragging:dragging&&selected,direction:emotion.direction||motion.direction,
    state:emotion.state||(motion.moving?(motion.retracting?'retract':'stretch'):undefined)
  });
}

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
  function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*d);canvas.height=canvas.width;ctx.setTransform(canvas.width/S,0,0,canvas.height/S,0,0);}
const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas);resize();

  function clearCatEmotions(){catEmotions=[];bump=0;bumpCat=-1;}
function reactCat(cat,state,n){
  const head=position(paths[cat].at(-1)),target=n===undefined?head:position(n);
  catEmotions[cat]={state,direction:{x:Math.sign(target.x-head.x),y:Math.sign(target.y-head.y)},until:performance.now()+(state==='blocked'?850:350)};
}
function blockedCat(cat,n,direction){
  bump=1;bumpCat=cat;
  reactCat(cat,'blocked',n);
  if(mode==='mirror'&&cat<2)reactCat(1-cat,'blocked',n===undefined?undefined:mirrorCell(n));
  if(direction){
    catEmotions[cat].direction=direction;
    if(mode==='mirror'&&cat<2)catEmotions[1-cat].direction={x:-direction.x,y:direction.y};
  }
}

  function drawCat(i,t,dt){
  const target=forcedVisuals[i]?.[0]||paths[i];
  if(!visuals[i])visuals[i]={path:[...target],tip:position(target.at(-1))};
  const emotion=catEmotions[i]?.until>t?catEmotions[i]:{};
  renderCatVisual(art,i,visuals[i],target,t,dt,{mode,active,dragging,reduced,done:connected(i),bump,bumpCat,emotion});
  if(forcedVisuals[i]?.length&&catVisualSettled(visuals[i],target))forcedVisuals[i].shift();
}

  function spawnRipple(n,color='#d8a066',note=false){
  if(reduced||n===undefined||n<0)return;
  const p=position(n);
  ripples.push({x:p.x,y:p.y,life:460,maxLife:460,color});
  if(note&&sound){
    sparks.push({x:p.x+(Math.random()*16-8),y:p.y-18,vx:(Math.random()-.5)*.5,vy:-.85-Math.random()*.35,life:720,color,glyph:Math.random()>.35?'♪':'✧'});
  }
}

  function celebrate(i){const p=position(end(i));spawnRipple(end(i),cats[i].edge,true);for(let k=0;k<17;k++){const a=Math.random()*Math.PI*2;sparks.push({x:p.x,y:p.y,vx:Math.cos(a)*(1+Math.random()*2),vy:Math.sin(a)*3-1,life:650,color:[cats[i].color,'#d8b975','#fff8da'][k%3]});}if(navigator.vibrate)navigator.vibrate(20);}

  function win(){  if(!reduced)for(let k=0;k<70;k++){
    const angle=Math.random()*Math.PI*2;sparks.push({x:250,y:230,vx:Math.cos(angle)*5,vy:Math.sin(angle)*4-2,life:1000,color:[...cats.map(cat=>cat.color),'#e5c276'][k%(cats.length+1)]});
  }
if(!reduced&&navigator.vibrate)navigator.vibrate([35,25,65]);}
  function frame(t){
  if(disposed)return;
  const dt=Math.min(t-lastTime||16,50);lastTime=t;
  ctx.clearRect(0,0,S,S);ctx.drawImage(paper,0,0);
  ripples=ripples.filter(r=>r.life>0);
  for(const r of ripples){
    r.life-=dt;
    const prog=1-Math.max(0,r.life)/r.maxLife;
    ctx.save();
    ctx.globalAlpha=Math.max(0,(1-prog)*.28);
    ctx.strokeStyle=r.color;ctx.lineWidth=2.5*(1-prog*.4);
    ctx.beginPath();ctx.arc(r.x,r.y,14+prog*26,0,Math.PI*2);ctx.stroke();
    ctx.restore();
  }
  cats.forEach((_,i)=>drawCat(i,t,dt));

    const facts=rules.facts(paths,crates);
    const done=paths.every((p,i)=>p.at(-1)===end(i)),full=new Set([...paths.flat(),...crates]).size===layout.walkable.length;
    mechanics.render(dt,facts,layout.gates?(facts.gates||[]).map(g=>Number(g.open)):Number(facts.open),done?(full?4:5):0,reduced?0:t,paths,crates,visuals.map(v=>v?.tip));
    sparks=sparks.filter(p=>p.life>0);
  for(const p of sparks){
    p.life-=dt;p.x+=p.vx*dt/16;p.y+=p.vy*dt/16;
    if(p.glyph){
      ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,p.life/520));
      ctx.fillStyle=p.color;ctx.font='700 16px "PingFang SC", sans-serif';ctx.textAlign='center';
      ctx.fillText(p.glyph,p.x,p.y);ctx.restore();
    }else{
      p.vy+=.055;ctx.globalAlpha=Math.max(0,p.life/650);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.life*.006);ctx.fillStyle=p.color;ctx.beginPath();ctx.roundRect(-3,-3,6,6,2);ctx.fill();ctx.restore();
    }
  }
  ctx.globalAlpha=1;bump=Math.max(0,bump-dt/220);frameId=requestAnimationFrame(frame);
}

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
})();

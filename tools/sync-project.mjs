// Copy original vector renderers and verified campaign layouts into an offline bundle.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CAMPAIGN} from '../../主端/src/campaign.js';
const target=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=path.resolve(target,'../主端/src');
const read=name=>fs.readFileSync(path.join(source,name),'utf8');
const strip=text=>text.replace(/^import .+;\s*$/gm,'').replace(/\bexport\s+/g,'');
const wrap=(file,pre,exports)=>`(()=>{${pre}\n${strip(read(file))}\nreturn {${exports}};})()`;
const selected=['01','02','03','04','05','06','07','08','10','12','13','14','16'];
const levels=Object.fromEntries(selected.map(id=>{
  const stage=CAMPAIGN.find(s=>s.id===id),layout=stage.layout;
  return [id,{n:5,starts:layout.starts,homes:layout.homes,walkable:layout.walkable,crates:layout.crates,
    gates:layout.gates?.map(g=>({plate:g.button,door:g.door,axis:g.axis}))||(Number.isInteger(layout.door)?[{plate:layout.button,door:layout.door}]:[]),
    full:true,push:true,projectLayout:layout,sourceId:id,title:stage.title,
    solution:stage.rules.solution.map(a=>({k:a.cat,dest:a.n}))}];
}));
const body=`
const grid=${wrap('grid-puzzle.js','','createGridPuzzle,adjacent')};
const mirror=${wrap('mirror-puzzle.js','const {createGridPuzzle,adjacent}=grid;','createMirrorPuzzle')};
const catalog=${wrap('level-cat-catalog.js','','classicCats,customCats')};
const crates=${wrap('crate-appearance.js','','crateAppearance')};
const catAppearance=c=>c.appearance||{shape:'original',eyes:'original',pattern:'original',accessory:'original',whiskers:'original'};
const cats=${wrap('cat-art.js','','createCatArt,catIcon')};
const gates=${wrap('gate-art.js','const GATE_LAYOUT={};const {crateAppearance}=crates;','createGateArt')};
const paper=${wrap('board-paper.js','','createBoardPaper')};
const levels=${JSON.stringify(levels)};
const style=\`
.project-board{position:relative;background:#fffaf0;isolation:isolate;overflow:hidden;border-radius:12px}
.project-board>canvas{display:block;width:100%;height:100%;pointer-events:none}
.project-board>.gate-layer,.project-board>.nests-layer,.project-board>.cats-layer,.project-board>.cats-number-layer{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden}
.project-board>.nests-layer{z-index:0}
.project-board>.gate-layer{z-index:1}
.project-board>.cats-layer{z-index:2}
.project-board>.cats-number-layer{z-index:3}
.project-board .nests-layer,.project-board .cats-layer,.project-board .wooden-boxes,.project-board .gate-illustration,.project-board .crate-illustration{filter:url(#tutorial-pencil-edge)}
.project-board .crate-caption,.project-board .relay-caption{font-family:"PingFang SC","Microsoft YaHei",sans-serif;font-weight:600;paint-order:stroke fill;stroke:#fff9e9;stroke-width:3px;stroke-linejoin:round}
.project-board .relay-caption{font-size:15px}
\`;
function toLayout(level){
  if(level.projectLayout)return JSON.parse(JSON.stringify(level.projectLayout));
  const map=c=>Math.floor(c/level.n)*5+c%level.n;
  return {size:5,starts:level.starts.map(map),homes:level.homes.map(map),walkable:level.walkable.map(map),crates:level.crates.map(map),
    cratePushers:'all',gates:(level.gates||[]).map(g=>({button:map(g.plate),door:map(g.door),axis:g.axis||'free'}))};
}
function stage(host,level,options={}){
  host.classList.add('project-board');host.innerHTML='<canvas></canvas>';
  const layout=toLayout(level),canvas=host.querySelector('canvas'),size=level.n*100;
  canvas.width=size;canvas.height=size;canvas.getContext('2d').drawImage(paper.createBoardPaper(),0,0);
  const art=cats.createCatArt(canvas,catalog.customCats(layout)),mechanics=gates.createGateArt(canvas,layout);
  host.querySelectorAll('svg').forEach(svg=>svg.setAttribute('viewBox','0 0 '+size+' '+size));
  const defs=document.createElementNS('http://www.w3.org/2000/svg','svg');
  defs.setAttribute('width','0');defs.setAttribute('height','0');defs.style.position='absolute';
  // The project uses one small displacement for its pencil edge.
  const fid='tutorial-pencil-'+(++serial);
  defs.innerHTML='<defs><filter id="'+fid+'" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".67" numOctaves="3" seed="8" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="2.8" xChannelSelector="R" yChannelSelector="G"/></filter></defs>';
  host.append(defs);
  host.querySelectorAll('.nests-layer,.cats-layer,.wooden-boxes,.gate-illustration,.crate-illustration').forEach(n=>n.style.filter='url(#'+fid+')');
  const map=c=>level.projectLayout?c:Math.floor(c/level.n)*5+c%level.n;
  const pos=c=>({x:(c%5+.5)*100,y:(Math.floor(c/5)+.5)*100});
  const feedback=options.originalFeedback?TutorialFeedback.create({canvas,art,mechanics,layout,catStyles:catalog.customCats(layout)}):null;
  return {
    render(state,active=-1,context={}){
      if(feedback){feedback.render(state,active,context);return;}
      const paths=state.paths.map(p=>p.map(map)),boxes=state.crates.map(map);
      const facts=grid.createGridPuzzle(layout).facts(paths,boxes);
      const opening=layout.gates?(facts.gates||[]).map(g=>Number(g.open)):Number(facts.open);
      const done=paths.every((p,i)=>p.at(-1)===layout.homes[i]),full=new Set([...paths.flat(),...boxes]).size===layout.walkable.length;
      mechanics.render(1000,facts,opening,done?(full?4:5):0,0,paths,boxes,paths.map(p=>pos(p.at(-1))));
      paths.forEach((p,i)=>art.render(i,p.map(pos),pos(p.at(-1)),0,i===active,p.at(-1)===layout.homes[i],0,{moving:false,state:p.at(-1)===layout.homes[i]?'home':'idle',dragging:i===active}));
    },
    feedback:feedback?event=>feedback.feedback(event):undefined,
    victory:feedback?()=>feedback.victory():undefined,
    release:feedback?()=>feedback.release():undefined,
    destroy(){feedback?.destroy();art.destroy();mechanics.destroy();defs.remove();host.classList.remove('project-board');}
  };
}
let serial=0;
const ruleCache=new WeakMap();
function rules(level){if(!ruleCache.has(level))ruleCache.set(level,level.projectLayout.mirror?mirror.createMirrorPuzzle(level.projectLayout):grid.createGridPuzzle(level.projectLayout));return ruleCache.get(level);}
function icon(k=0){return cats.catIcon(k,catalog.classicCats[k]);}
function toolIcons(){
  const host=document.createElement('div');
  const level={n:5,starts:[0],homes:[1],walkable:Array.from({length:24},(_,i)=>i),crates:[2],gates:[{plate:3,door:4,axis:'free'}]};
  const view=stage(host,level);view.render({paths:[[0]],crates:[2]});
  const fragment=selector=>{
    const node=host.querySelector(selector).cloneNode(true);node.removeAttribute('transform');
    const defs=[...host.querySelectorAll('defs')].map(d=>d.outerHTML).join('');
    let html='<svg viewBox="-54 -54 108 112" aria-hidden="true">'+defs+node.outerHTML+'</svg>';
    const prefix='tutorial-tool-'+(++serial)+'-';
    for(const m of [...html.matchAll(/\\bid="([^"]+)"/g)]){
      const id=m[1];html=html.replaceAll('id="'+id+'"','id="'+prefix+id+'"').replaceAll('url(#'+id+')','url(#'+prefix+id+')');
    }
    return html;
  };
  const icons={start:icon(0),home:fragment('.nest'),crate:fragment('.moving-crate'),wall:fragment('.wooden-boxes>g'),plate:fragment('.relay-switch'),door:fragment('.relay-door')};
  view.destroy();return icons;
}
return {levels,style,stage,rules,icon,toolIcons,toLayout,factory:installProjectAssets};
`;
const output=`/* Original art and rules copied from 主端/src. Rebuild with tools/sync-project.mjs. */\n(function(root){\nfunction installProjectAssets(){${body}}\nroot.ProjectAssets=installProjectAssets();if(typeof module!=='undefined')module.exports=root.ProjectAssets;\n})(typeof window==='undefined'?globalThis:window);\n`;
fs.writeFileSync(path.join(target,'assets/project-art.js'),output);
console.log('Copied original cat/crate/gate/board renderers, rules and '+selected.length+' verified campaign levels.');

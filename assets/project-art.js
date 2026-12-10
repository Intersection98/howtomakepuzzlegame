/* Original art and rules copied from 主端/src. Rebuild with tools/sync-project.mjs. */
(function(root){
function installProjectAssets(){
const grid=(()=>{
// Shared grid rules. Door behavior exists only when a level defines a door.
const adjacent=(a,b)=>a>=0&&b>=0&&a<25&&b<25&&Math.abs(a%5-b%5)+Math.abs(Math.floor(a/5)-Math.floor(b/5))===1;
const copy=paths=>paths.map(p=>[...p]);
function createGridPuzzle(layout){
  const allowed=new Set(layout.walkable),hasDoor=Number.isInteger(layout.door);
  const doors=layout.gates??(hasDoor?[{door:layout.door,button:layout.button}]:[]);
  function doorFacts(gate,paths,crates){
    const pressureCats=paths.flatMap((p,i)=>p.includes(gate.button)?[i]:[]);
    const boxPressed=crates.includes(gate.button),pressed=pressureCats.length>0||boxPressed;
    const occupied=paths.some(p=>p.includes(gate.door))||crates.includes(gate.door);
    return {...gate,pressed,occupied,boxPressed,pressureCats,pinnedCats:occupied&&!boxPressed?pressureCats:[],open:pressed};
  }
  function facts(paths,crates=layout.crates){
    if(layout.gates){
      const gates=doors.map(g=>doorFacts(g,paths,crates));
      return {gates,pressed:gates.some(g=>g.pressed),occupied:gates.some(g=>g.occupied),open:gates.every(g=>g.open),boxPressed:gates.every(g=>g.boxPressed),pressureCats:[...new Set(gates.flatMap(g=>g.pressureCats))],pinnedCats:[...new Set(gates.flatMap(g=>g.pinnedCats))]};
    }
    if(!hasDoor)return {pressed:false,occupied:false,open:false};
    const pressureCats=paths.flatMap((p,i)=>p.includes(layout.button)?[i]:[]);
    const boxPressed=crates.includes(layout.button);
    const pressed=pressureCats.length>0||boxPressed;
    const occupied=paths.some(p=>p.includes(layout.door))||crates.includes(layout.door);
    const pinnedCats=occupied&&!boxPressed?pressureCats:[];
    return {pressed,occupied,boxPressed,pressureCats,pinnedCats,open:pressed};
  }
  function stateAllowed(paths,crates){
    if(layout.gates)return doors.every(g=>{const state=doorFacts(g,paths,crates);return !state.occupied||state.pressed;});
    if(!hasDoor)return true;
    const state=facts(paths,crates);
    return !state.occupied||state.pressed;
  }
  function trim(paths,cat,length,crates=layout.crates){
    const next=copy(paths);next[cat]=paths[cat].slice(0,Math.max(1,length));
    if(!stateAllowed(next,crates))return {ok:false,reason:'switch-locked'};
    return {ok:true,paths:next,crates:[...crates],kind:'retract'};
  }
  function move(paths,cat,n,crates=layout.crates){
    if(!allowed.has(n))return {ok:false,reason:'wall'};
    const path=paths[cat],last=path.at(-1);
    if(n===last)return {ok:true,paths,crates};
    if(!adjacent(last,n))return {ok:false,reason:'diagonal'};
    const frame=(a,b)=>layout.gates?doors.some(g=>(a===g.door||b===g.door)&&(g.axis==='horizontal'?a%5===b%5:g.axis==='vertical'?Math.floor(a/5)===Math.floor(b/5):false)):hasDoor&&((a===layout.door&&b===layout.button)||(b===layout.door&&a===layout.button));
    if(frame(last,n))return {ok:false,reason:'frame'};
    const previous=path.indexOf(n);
    if(previous>=0)return trim(paths,cat,previous+1,crates);
    if(last===layout.homes[cat])return {ok:false,reason:'home'};
    if(paths.some((p,i)=>i!==cat&&p.includes(n)))return {ok:false,reason:'cat'};
    if(layout.homes.some((home,i)=>i!==cat&&home===n))return {ok:false,reason:'other-home'};
    const entry=doors.find(g=>g.door===n);
    if(entry&&!doorFacts(entry,paths,crates).open)return {ok:false,reason:'door',door:n};
    const crate=crates.indexOf(n),nextCrates=[...crates];let pushed=null;
    if(crate>=0){
      const owner=layout.crateOwners?.[crate]??0;
      if(layout.cratePushers!=='all'&&owner!=='all'&&cat!==owner)return {ok:false,reason:layout.crateOwners?'wrong-crate-color':'only-orange',owner};
      const destination=n+(n-last);
      if(!adjacent(n,destination)||!allowed.has(destination))return {ok:false,reason:'crate-wall'};
      if(crates.includes(destination))return {ok:false,reason:'crate-chain'};
      if(paths.some(p=>p.includes(destination)))return {ok:false,reason:'crate-cat'};
      if(layout.homes.includes(destination))return {ok:false,reason:'crate-home'};
      if(frame(n,destination))return {ok:false,reason:'frame'};
      const boxEntry=doors.find(g=>g.door===destination);
      if(boxEntry&&!doorFacts(boxEntry,paths,crates).open)return {ok:false,reason:'door',door:destination};
      nextCrates[crate]=destination;pushed={index:crate,cat,from:n,to:destination};
    }
    const next=copy(paths);next[cat].push(n);
    if(!stateAllowed(next,nextCrates))return {ok:false,reason:'switch-locked'};
    return {ok:true,paths:next,crates:nextCrates,kind:pushed?'push':'extend',pushed};
  }
  function coverage(paths,crates=layout.crates){
    const occupied=new Set(paths.flat()),floor=layout.walkable.filter(n=>!crates.includes(n));
    const filled=floor.filter(n=>occupied.has(n)).length;
    return {filled,total:floor.length,full:filled===floor.length};
  }
  const won=(paths,crates=layout.crates)=>paths.every((p,i)=>p.at(-1)===layout.homes[i])&&coverage(paths,crates).full;
  function hint(paths,crates=layout.crates,maxStates=layout.hintBudget||60000){
    if(won(paths,crates))return [];
    const interchangeable=layout.interchangeableCrates&&(layout.cratePushers==='all'||!layout.crateOwners||layout.crateOwners.every(owner=>owner===layout.crateOwners[0]));
    const key=(ps,bs)=>`${ps.map(p=>p.join(',')).join('|')}#${(interchangeable?[...bs].sort((a,b)=>a-b):bs).join(',')}`;
    const nodes=[{paths:copy(paths),crates:[...crates],parent:-1,action:null}],seen=new Set([key(paths,crates)]);
    let goal=-1;
    for(let cursor=0;cursor<nodes.length&&nodes.length<maxStates;cursor++){
      const node=nodes[cursor];
      for(let cat=0;cat<paths.length;cat++){
        const last=node.paths[cat].at(-1);
        for(const n of [last-5,last+5,last-1,last+1]){
          const result=move(node.paths,cat,n,node.crates);if(!result.ok||result.paths===node.paths)continue;
          const k=key(result.paths,result.crates);if(seen.has(k))continue;seen.add(k);
          nodes.push({paths:result.paths,crates:result.crates,parent:cursor,action:{cat,n,kind:result.kind}});
          if(won(result.paths,result.crates)){goal=nodes.length-1;break;}
        }
        if(goal>=0)break;
      }
      if(goal>=0)break;
    }
    if(goal<0)return null;
    const actions=[];for(let i=goal;nodes[i].parent>=0;i=nodes[i].parent)actions.push(nodes[i].action);
    actions.reverse();const first=actions[0],chunk=[];
    for(const action of actions){if(action.cat!==first.cat||action.kind!==first.kind)break;chunk.push(action);}
    if(hasDoor){
      let after=copy(paths),boxes=[...crates];
      for(const action of chunk){const result=move(after,action.cat,action.n,boxes);after=result.paths;boxes=result.crates;}
      const extra=first.cat===0&&first.kind==='extend'&&chunk.at(-1).n===layout.button?layout.button+5:first.cat===1&&first.kind==='extend'&&chunk.at(-1).n===layout.door?layout.waiting:null;
      if(extra!==null){const result=move(after,first.cat,extra,boxes);if(result.ok)chunk.push({cat:first.cat,n:extra,kind:result.kind});}
    }
    return chunk;
  }
  return {move,trim,coverage,won,hint,facts,validState:stateAllowed};
}

return {createGridPuzzle,adjacent};})();
const mirror=(()=>{const {createGridPuzzle,adjacent}=grid;

const mirrorCell=n=>Math.floor(n/5)*5+4-n%5;
const MIRROR_LAYOUT=Object.freeze({
  size:5,mirror:true,starts:[0,4],homes:[20,24],crates:[6,18],cratePushers:'all',
  walkable:Array.from({length:25},(_,n)=>n).filter(n=>n%5!==2),
  hintBudget:10000
});
function createMirrorPuzzle(layout){
  const base=createGridPuzzle(layout);
  const mirrored=paths=>paths.length===layout.starts.length&&paths[0].length===paths[1].length&&paths[0].every((n,i)=>mirrorCell(n)===paths[1][i]);
  function trim(paths,cat,length,crates=layout.crates){
    if(!mirrored(paths))return {ok:false,reason:'mirror-state',blockedCats:[0,1]};
    if(cat>=2)return base.trim(paths,cat,length,crates);
    const next=paths.map((p,i)=>i<2?p.slice(0,Math.max(1,length)):[...p]);
    if(!base.validState(next,crates))return {ok:false,reason:'switch-locked',blockedCats:[0,1]};
    return {ok:true,paths:next,crates:[...crates],kind:'retract'};
  }
  function move(paths,cat,n,crates=layout.crates){
    if(!mirrored(paths))return {ok:false,reason:'mirror-state',blockedCats:[0,1]};
    if(cat>=2){
      const result=base.move(paths,cat,n,crates);
      if(!result.ok)return {ok:false,reason:'helper-blocked',cause:result.reason,blockedCats:[cat]};
      return {...result,pushedEvents:result.pushed?[result.pushed]:[]};
    }
    if(!adjacent(paths[cat].at(-1),n))return {ok:false,reason:'diagonal',blockedCats:[cat]};
    const previous=paths[cat].indexOf(n);
    if(previous>=0)return trim(paths,cat,previous+1,crates);
    const other=1-cat,target=mirrorCell(n);
    if(n===target)return {ok:false,reason:'mirror-collision',blockedCats:[0,1]};
    // Preflight both sides against the SAME state; never move the free side
    // while its partner is blocked. Both path/crate changes commit together.
    const checks=[{cat,n},{cat:other,n:target}].map(a=>({...a,result:base.move(paths,a.cat,a.n,crates)}));
    const blocked=checks.filter(a=>!a.result.ok);
    if(blocked.length)return {ok:false,reason:'mirror-blocked',blockedCats:blocked.map(a=>a.cat),cause:blocked[0].result.reason};
    const first=checks[0].result,second=base.move(first.paths,other,target,first.crates);
    if(!second.ok)return {ok:false,reason:'mirror-blocked',blockedCats:[other],cause:second.reason};
    const pushedEvents=[first.pushed,second.pushed].filter(Boolean);
    return {ok:true,paths:second.paths,crates:second.crates,kind:pushedEvents.length?'push':'extend',pushed:pushedEvents[0]||null,pushedEvents};
  }
  const won=(paths,crates=layout.crates)=>mirrored(paths)&&base.won(paths,crates);
  function hint(paths,crates=layout.crates){
    if(won(paths,crates))return [];
    const interchangeable=layout.interchangeableCrates&&(!layout.crateOwners||layout.crateOwners.every(owner=>owner===layout.crateOwners[0]));
    const key=(ps,bs)=>[ps[0],...ps.slice(2)].map(p=>p.join(',')).join('|')+'#'+(interchangeable?[...bs].sort((a,b)=>a-b):bs).join(',');
    const nodes=[{paths:paths.map(p=>[...p]),crates:[...crates],parent:-1}],seen=new Set([key(paths,crates)]);
    let goal=-1;
    for(let i=0;i<nodes.length&&nodes.length<(layout.hintBudget||10000);i++){
      const s=nodes[i];
      for(const cat of [0,...s.paths.slice(2).map((_,i)=>i+2)]){
      const last=s.paths[cat].at(-1);
      for(const n of [last-5,last+5,last-1,last+1]){
        const a=move(s.paths,cat,n,s.crates);if(!a.ok)continue;
        const k=key(a.paths,a.crates);if(seen.has(k))continue;seen.add(k);
        nodes.push({...a,parent:i,action:{cat,n,kind:a.kind}});
        if(won(a.paths,a.crates)){goal=nodes.length-1;break;}
      }
      if(goal>=0)break;
      }
      if(goal>=0)break;
    }
    if(goal<0)return null;
    const actions=[];for(let i=goal;nodes[i].parent>=0;i=nodes[i].parent)actions.push(nodes[i].action);
    actions.reverse();const chunk=[];
    for(const a of actions){if(a.cat!==actions[0].cat||a.kind!==actions[0].kind)break;chunk.push(a);}
    return chunk;
  }
  return {move,trim,won,hint,coverage:base.coverage,facts:base.facts,validState:base.validState,mirrored};
}
const MIRROR_RULES=createMirrorPuzzle(MIRROR_LAYOUT);
function mirrorPhase(paths,crates){
  if(MIRROR_RULES.won(paths,crates))return 4;
  if(paths.every((p,i)=>p.at(-1)===MIRROR_LAYOUT.homes[i]))return 5;
  if(crates[0]===21&&crates[1]===23)return 2;
  return paths[0].length>1?1:0;
}
const MIRROR_COPY=[
  '拖芝麻或雪球都可以：左右反向，上下同向',
  '先看两边的箱子，有一边推不动，两只猫都停',
  '两箱让开啦，一起绕路，把两边的空格铺满',
  '黑白猫同步铺路，一起回家',
  '一黑一白，镜像铺满，一起到家！',
  '两只猫到家还没铺满，一起回缩重新找路'
];

return {createMirrorPuzzle};})();
const catalog=(()=>{
const classicCats=[
  {name:'奶糖',personality:'圆脸小橘 · 贪吃鬼',color:'#efbd82',edge:'#c78055',light:'#fff0cf',blush:'#e6a08a',solution:[0,1,2,7,6,5,10]},
  {name:'芝麻',personality:'黄眼小黑 · 好奇宝宝',color:'#4e4848',edge:'#393333',light:'#fff5df',blush:'#b67e85',solution:[3,4,9,8,13,14,19,24]},
  {name:'桃桃',personality:'三花小猫 · 撒娇冠军',color:'#f5e6ce',edge:'#c5a48c',light:'#fff8e9',blush:'#e39ba9',solution:[11,12,17,16,15,20,21]},
  {name:'芋泥',personality:'毛绒小猫 · 困困大王',color:'#c8c9d9',edge:'#9192ab',light:'#f3edf8',blush:'#d8abc8',solution:[18,23,22]}
];
const mechanismCats=level=>classicCats.slice(0,level.starts.length).map((c,i)=>({...c,personality:!level.crates.length?c.personality:level.cratePushers==='all'?`${c.name} · 所有纸箱我都能推`:level.crateOwners?`${c.name} · ${level.crateOwners.includes(i)?'我推自己的专属箱':'我帮忙铺路'}${level.crateOwners.includes('all')?'，也能推通用箱':''}`:i===0?'橘猫奶糖 · 只有我能推纸箱':c.personality,bodyWidth:i===0?76:68,headScale:i===0?1.05:1,solution:[level.starts[i],level.homes[i]]}));
const mirrorCats=level=>[
  {...classicCats[1],artIndex:1,mirrorSide:1,personality:'黑猫芝麻 · 和雪球同步走',solution:[level.starts[0],level.homes[0]]},
  {name:'雪球',artIndex:0,coat:'white',mirrorSide:-1,personality:'白猫雪球 · 和芝麻镜像走',color:'#fff8ee',edge:'#b8a99c',light:'#fffef8',blush:'#e4b2b5',solution:[level.starts[1],level.homes[1]]},
  ...(level.starts.length>2?[{...classicCats[0],artIndex:0,bodyWidth:76,personality:'橘猫奶糖 · 独立走，帮黑白猫挪橘箱',solution:[level.starts[2],level.homes[2]]}]:[])
];
const customCats=level=>level.mirror?mirrorCats(level):mechanismCats(level);

return {classicCats,customCats};})();
const crates=(()=>{
const palettes={
  white:{body:'#fff8ee',edge:'#b8a99c',seam:'#c6b9a9',tape:'#eee5d8',shine:'#fffef8',label:'#fffef8',mark:'#b8a99c',ink:'#89786a'},
  neutral:{body:'#c8d0cc',edge:'#87958d',seam:'#99a8a0',tape:'#eef1dc',shine:'#e6eee7',label:'#fff8e9',mark:'#77978a',ink:'#626b43'},
  shared:{body:'#d7c6a6',edge:'#aa9370',seam:'#b09a7b',tape:'#dde2c1',shine:'#f1e7cf',label:'#fff5dd',mark:'#8a9769',ink:'#626b43'},
  black:{body:'#565052',edge:'#373133',seam:'#393335',tape:'#aaa0a1',shine:'#807779',label:'#eee4d4',mark:'#514749',ink:'#494146'},
  orange:{body:'#edb579',edge:'#b98151',seam:'#c18c5c',tape:'#f3d5a3',shine:'#efd1a4',label:'#f9e9cf',mark:'#d19564',ink:'#845128'},
  calico:{body:'#f2dfc0',edge:'#b59877',seam:'#c0a07d',tape:'#f9efdb',shine:'#fff6e6',label:'#fff5de',mark:'#b47c57',ink:'#8c644a'},
  lilac:{body:'#c8c9db',edge:'#9192ab',seam:'#a3a4bd',tape:'#f1edf8',shine:'#eeedf9',label:'#faf4ec',mark:'#9290ab',ink:'#75738f'}
};

function crateAppearance(layout,index){
  const owner=layout.crateOwners?.[index]??0;
  const shared=layout.cratePushers==='all'||owner==='all';
  const color=owner==='all'?'neutral':shared?'shared':layout.crateColors?.[index]||(layout.crateOwners&&owner===1?'black':'orange');
  const colors={...(palettes[color]||palettes.orange)};
  if(!layout.crateOwners&&color==='orange')colors.body='#ddb384';
  const label=layout.crateLabels?.[index]||(shared?'都能推':color==='black'?'黑猫能推':color==='calico'?'桃桃能推':color==='lilac'?'芋泥能推':'橘猫能推');
  return {owner:shared?'all':owner,color,colors,label};
}

return {crateAppearance};})();
const catAppearance=c=>c.appearance||{shape:'original',eyes:'original',pattern:'original',accessory:'original',whiskers:'original'};
const cats=(()=>{
// The same picture-book recipe as the reference: opaque shapes, a warm broad
// outline, then ONE small edge displacement. There are no separate hair strokes.

const NS = 'http://www.w3.org/2000/svg';
const heads = [
  'M-34 -7 L-34 -35 Q-34 -43 -26 -37 L-12 -24 Q0 -31 13 -25 L27 -41 Q33 -46 35 -35 L42 -7 Q50 32 10 36 Q-34 40 -34 -7Z',
  'M-35 -8 Q-43 -28 -29 -28 L-16 -22 Q0 -30 18 -22 L31 -29 Q44 -25 36 -8 Q45 34 0 37 Q-43 35 -35 -8Z',
  'M-33 -6 L-30 -34 Q-30 -42 -23 -35 L-11 -24 Q0 -30 12 -24 L26 -36 Q32 -41 33 -32 L37 -6 Q46 31 0 38 Q-43 34 -33 -6Z',
  'M-36 -6 Q-38 -23 -29 -35 Q-25 -41 -20 -34 L-10 -24 Q0 -31 12 -24 L27 -38 Q33 -44 36 -34 L40 -5 Q48 13 37 27 Q23 41 0 39 Q-45 39 -36 -6Z'
];
const esc = n => Number(n).toFixed(2);
const point = p => `${esc(p.x)} ${esc(p.y)}`;
const customHeads={
  round:'M-37-3Q-43-20-32-30Q-27-35-21-28L-13-21Q0-26 13-21L23-29Q29-35 35-27Q41-17 38-3Q49 15 35 31Q22 44 0 42Q-24 44-37 29Q-48 13-37-3Z',
  pointed:'M-32-2L-27-40Q-26-46-20-40L-7-24Q0-27 9-23L22-40Q28-46 30-38L34-1Q44 27 17 36Q0 42-20 34Q-43 25-32-2Z',
  soft:'M-36-5Q-37-19-31-33Q-29-39-24-35L-13-23Q0-28 14-23L25-35Q30-39 32-32Q38-18 38-5C42 12 33 27 19 34Q1 43-17 34C-32 27-41 12-36-5Z'
};
const headShape=(i,c)=>customHeads[catAppearance(c).shape]||heads[c.artIndex??i];
let iconSerial=0;
function eyeArt(style,i,ink){
  if(style==='original')return i===1?'<ellipse cx="-18" cy="5" rx="7.8" ry="8.4" fill="#e6d974"/><ellipse cx="22" cy="3" rx="7.8" ry="8.4" fill="#e6d974"/><ellipse cx="-17" cy="6" rx="4.6" ry="5.8" fill="#292527"/><ellipse cx="23" cy="4" rx="4.6" ry="5.8" fill="#292527"/>':`<ellipse cx="-18" cy="5" rx="4.2" ry="5.2" fill="${ink}"/><ellipse cx="22" cy="3" rx="4.2" ry="5.2" fill="${ink}"/>`;
  return [-18,22].map((x,j)=>{
    const y=5-j*2;
    if(style==='slim'){
      const leftTop=y+(j===0?-8:-2),rightTop=y+(j===0?-2:-8);
      return `<path d="M${x-10} ${leftTop}L${x+10} ${rightTop}Q${x+11} ${y+10} ${x} ${y+12}Q${x-11} ${y+10} ${x-10} ${leftTop}Z" fill="${i===1?'#e6d974':'#f3dfb6'}" stroke="${ink}" stroke-width="1.2"/>
        <path d="M${x-7.5} ${leftTop+2.5}L${x+7.5} ${rightTop+2.5}Q${x+8} ${y+7} ${x} ${y+9}Q${x-8} ${y+7} ${x-7.5} ${leftTop+2.5}Z" fill="${i===1?'#292527':'#382b24'}"/>
        <circle cx="${x-3}" cy="${y+1}" r="2.1" fill="#fff8ea"/><circle cx="${x+3}" cy="${y+6}" r=".9" fill="#fff8ea" opacity=".7"/>
        <path d="M${x-10} ${leftTop}L${x+10} ${rightTop}" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>`;
    }
    return `<ellipse cx="${x}" cy="${y}" rx="${style==='bright'?7:5.5}" ry="${style==='bright'?8:5.5}" fill="${i===1?'#e6d974':ink}"/>${style==='bright'?`<ellipse cx="${x+1}" cy="${y+1}" rx="4" ry="5.5" fill="${i===1?'#292527':ink}"/><circle cx="${x-2}" cy="${y-3}" r="2.5" fill="#fffaf0"/><circle cx="${x+2}" cy="${y+3}" r="1.3" fill="#fffaf0"/>`:i===1?`<circle cx="${x}" cy="${y+1}" r="3.5" fill="#292527"/>`:''}`;
  }).join('');
}
function accessoryArt(style,i){
  if(style==='original')return i===2?'<g transform="translate(24 -29) rotate(13)"><path d="M0 0Q-18-14-17 5Q-8 9 0 3Q9 10 17 4Q18-14 0 0" fill="#d88ba1" stroke="#bd748b" stroke-width="1.2"/><ellipse cy="2" rx="3" ry="3.5" fill="#f1bbca"/></g>':'';
  if(style==='bow')return '<g transform="translate(0 -29)" stroke="#b67888" stroke-width="1.3"><path d="M-2 0Q-20-17-19-3Q-19 11-3 5M2 0Q20-17 19-3Q19 11 3 5" fill="#e9a7b9"/><path d="M-11-3-4 2M11-3 4 2" stroke="#fff0e5" stroke-width="2"/><ellipse cy="2" rx="4" ry="5" fill="#f9d5dd"/></g>';
  if(style==='flower')return `<g transform="translate(26 -28)" stroke="#be8390" stroke-width="1">${[0,60,120,180,240,300].map(a=>`<ellipse cy="-7" rx="4.5" ry="7" transform="rotate(${a})" fill="#edb0be"/>`).join('')}<circle r="4.5" fill="#f8d783"/></g>`;
  if(style==='sprout')return '<g transform="translate(2 -28)" stroke="#68885a" stroke-width="2" stroke-linecap="round"><path d="M0 1V-11" fill="none"/><path d="M0-9Q-18-25-17-12Q-15-3 0-9M0-9Q18-25 17-12Q15-3 0-9" fill="#a8bd80"/></g>';
  return '';
}
function route(points) {
  let d = `M${point(points[0])}`;
  for (let j=1;j<points.length;j++) {
    const p=points[j],a=points[j-1],b=points[j+1];
    if(b) d+=`L${esc(p.x-(p.x-a.x)*.23)} ${esc(p.y-(p.y-a.y)*.23)}Q${point(p)} ${esc(p.x+(b.x-p.x)*.23)} ${esc(p.y+(b.y-p.y)*.23)}`;
    else d+=`L${point(p)}`;
  }
  return d;
}
function face(i,c,id) {
  i=c.artIndex??i;
  const custom=catAppearance(c);
  const ink=i===1?'#f5e6b4':'#6c4c39';
  const cheek=i===1?'#a47b7b':c.blush;
  let markings='';
  if(i===0&&c.coat!=='white')markings=`<path d="M-10-24-8-13M1-26 2-14M14-24 12-13" stroke="#d29562" stroke-width="5.5" stroke-linecap="round"/>`;
  if(i===1)markings=`<path d="M-15 22Q-9 12 0 18Q9 12 15 22Q8 29 0 25Q-8 29-15 22" fill="#fff4de"/>`;
  if(i===2)markings=`<ellipse cx="-28" cy="-21" rx="21" ry="25" fill="#e6ab70"/><ellipse cx="35" cy="-22" rx="20" ry="26" fill="#857372"/>`;
  if(i===3)markings=`<path d="M-9-25Q0-3 12-25" fill="${c.light}"/><path d="M-29 20Q-20 31-10 29M14 28Q23 31 32 22" stroke="${c.light}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  if(custom.pattern==='plain')markings='';
  if(custom.pattern==='stripes')markings=`<path d="M-34-5Q-28-4-24-1M-35 2Q-29 3-25 5M34-7Q28-6 24-3M35 0Q29 1 25 3" stroke="${i===1?c.light:c.edge}" stroke-width="3.5" opacity=".65" fill="none" stroke-linecap="round"/>`;
  if(custom.pattern==='freckles')markings=[-27,-20,-13,15,22,29].map((x,j)=>`<circle cx="${x}" cy="${j%3===1?14:10}" r="1.8" fill="${ink}" opacity=".65"/>`).join('');
  return `<g class="face-art">
    <g clip-path="url(#coat-${id})">${markings}</g>
    <path d="${i===1?'M-31-24-24-13-17-22M19-22 26-14 32-25':'M-29-31-27-15-16-23M30-34 19-24 34-18'}" fill="${i===1?'#927276':c.blush}" opacity=".8"/>
    <ellipse cx="-23" cy="16" rx="8.5" ry="4.3" fill="${cheek}" opacity=".85"/><ellipse cx="25" cy="14" rx="8.5" ry="4.3" fill="${cheek}" opacity=".85"/>
    <g class="eyes-smile" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"><path d="M-23 6Q-18-2-12 5M16 4Q22-4 28 3"/></g>
    <g class="eyes-open" display="none">${eyeArt(custom.eyes,i,ink)}${custom.eyes==='slim'?'':'<circle cx="-19" cy="2" r="1.3" fill="#fff6df"/><circle cx="21" cy="0" r="1.3" fill="#fff6df"/>'}</g>
    <path d="M-3 15H4L1 19Z" fill="${i===1?'#bc8b80':'#8f5e50'}"/>
    <g class="eyes-effort" display="none" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"><path d="M-24 1L-15 6-24 10M28-1 19 4 28 8"/></g>
    <g class="eyes-sleep" display="none" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"><path d="M-24 4Q-18 10-12 4M16 2Q22 8 28 2"/></g>
    <path class="brows" display="none" d="M-25-7-13-3M17-5 29-9" stroke="${ink}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path class="mouth" d="M1 19Q-3 27-8 21M1 19Q6 26 11 20" stroke="${i===1?'#765b57':ink}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path class="tongue" display="none" d="M-2 26Q1 23 4 26L4 28Q1 30-2 28Z" fill="#edafad"/>
    <path class="sweat" display="none" d="M31-14Q23-3 31-2Q39-3 31-14Z" fill="#9bbfc7" stroke="#6e9ca7" stroke-width="1"/>
    ${custom.whiskers==='none'?'':`<path d="${custom.whiskers==='short'?'M-30 10-36 8M-30 16-36 17M36 7 42 5M36 13 42 13':'M-32 8-43 4M-33 16-43 17M38 5 48 0M39 13 49 12'}" stroke="${i===1?'#e5d8c6':c.edge}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`}
    ${accessoryArt(custom.accessory,i)}
  </g>`;
}
function catIcon(i,c) {
  const id=`icon-${++iconSerial}`,shape=headShape(i,c);
  let features=face(i,c,id);
  if((c.artIndex??i)===1||catAppearance(c).eyes!=='original')features=features.replace('class="eyes-open" display="none"','class="eyes-open"').replace('class="eyes-smile"','class="eyes-smile" display="none"');
  return `<svg viewBox="-54 -54 112 112" aria-hidden="true"><defs><clipPath id="coat-${id}"><path d="${shape}"/></clipPath></defs><path d="${shape}" fill="${c.color}" stroke="${c.edge}" stroke-width="5"/>${features}</svg>`;
}
function createCatArt(canvas,cats) {
  const instance=`board-${++iconSerial}`;
  cats=cats.map(c=>({...c,appearance:catAppearance(c)}));
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('viewBox','0 0 500 500');svg.setAttribute('aria-hidden','true');
  svg.classList.add('cats-layer');
  svg.innerHTML=`<defs>
    ${cats.map((c,i)=>`<clipPath id="coat-${instance}-cat-${i}"><path d="${headShape(i,c)}"/></clipPath>`).join('')}
  </defs>
  <g class="all-cat-art">
    <g class="nests">${cats.map((c,i)=>{const n=c.solution.at(-1),x=(n%5+.5)*100,y=(Math.floor(n/5)+.5)*100;return `<g class="nest" data-cat="${i}" transform="translate(${x} ${y})">
      <path class="nest-cushion" d="M-32-10Q-34-28-14-27L17-25Q36-25 33-7L32 15Q32 31 12 30L-16 29Q-34 31-32 13Z" fill="${c.color}" fill-opacity=".13" stroke="${c.edge}" stroke-opacity=".55" stroke-width="1.6" stroke-dasharray="4 5"/>
      <g class="nest-cozy" display="none">
        <ellipse cy="6" rx="43" ry="37" fill="${c.color}" fill-opacity=".22"/>
        <path d="M-37-11Q-39-32-16-31L19-29Q41-29 38-8L36 17Q36 35 14 34L-18 33Q-39 35-37 15Z" fill="#fffaf0" fill-opacity=".65" stroke="${c.edge}" stroke-opacity=".48" stroke-width="2.2"/>
      </g>
      <g class="nest-preview">
        <g transform="translate(0 -5) scale(.38)" opacity=".65"><path d="${headShape(i,c)}" fill="${c.color}" stroke="${c.edge}" stroke-width="4"/>${face(i,c,`${instance}-nest-${i}`)}</g>
        <text y="24" text-anchor="middle" font-size="17" font-weight="600" fill="${c.edge}">${i+1}</text>
      </g>
    </g>`;}).join('')}</g>
    ${cats.map((c,i)=>`<g class="cat-drawing" data-cat="${i}">
      <circle class="focus-halo" r="42" fill="none" stroke="${c.edge}" stroke-opacity=".35" stroke-width="1.6" stroke-dasharray="4 6" display="none"/>
      <path class="tail-outline" fill="none" stroke="${c.edge}" stroke-width="14" stroke-linecap="round"/>
      <path class="tail-fill" fill="none" stroke="${c.color}" stroke-width="9" stroke-linecap="round"/>
      <path class="body-outline" fill="none" stroke="${c.edge}" stroke-width="${c.bodyWidth||68}" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="head-outline" d="${headShape(i,c)}" fill="${c.edge}" stroke="${c.edge}" stroke-width="5" stroke-linejoin="round"/>
      <path class="body-fill" fill="none" stroke="${c.color}" stroke-width="${(c.bodyWidth||68)-8}" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="body-coat"></g>
      <g class="head"><path d="${headShape(i,c)}" fill="${c.color}"/>${face(i,c,`${instance}-cat-${i}`)}<g class="paws" fill="${c.edge}"><ellipse cx="-16" cy="36" rx="8" ry="5"/><ellipse cx="21" cy="34" rx="8" ry="5"/></g><g class="purr-notes" display="none"><text x="31" y="-26" font-size="14" font-weight="700" fill="${c.edge}" opacity=".82">♡</text></g></g>
    </g>`).join('')}
  </g>
  <g class="number-labels">${cats.map((c,i)=>`<g data-cat="${i}"><circle r="12" fill="#fffaf0" stroke="${c.edge}" stroke-opacity=".7" stroke-width="1.2"/><text y="5" fill="${c.edge}" font-size="15" font-weight="600" text-anchor="middle">${i+1}</text></g>`).join('')}</g>`;
  // Apply precisely the hero illustration's filter at the SVG viewport scale.
  // Keep gameplay numbers in a separate clear layer.
  const labels=document.createElementNS(NS,'svg');labels.setAttribute('viewBox','0 0 500 500');labels.setAttribute('aria-hidden','true');labels.classList.add('cats-number-layer');
  labels.append(svg.querySelector('.number-labels'));
  const nests=document.createElementNS(NS,'svg');nests.setAttribute('viewBox','0 0 500 500');nests.setAttribute('aria-hidden','true');nests.classList.add('nests-layer');
  nests.innerHTML=`<defs>${cats.map((c,i)=>`<clipPath id="coat-${instance}-nest-${i}"><path d="${headShape(i,c)}"/></clipPath>`).join('')}</defs>`;
  nests.append(svg.querySelector('.nests'));
  canvas.parentElement.append(nests,svg,labels);
  const rows=cats.map((_,i)=>{const g=svg.querySelector(`.cat-drawing[data-cat="${i}"]`),nest=nests.querySelector(`.nest[data-cat="${i}"]`);return {g,outline:g.querySelector('.body-outline'),fill:g.querySelector('.body-fill'),head:g.querySelector('.head'),headOutline:g.querySelector('.head-outline'),tail:g.querySelector('.tail-outline'),tailFill:g.querySelector('.tail-fill'),halo:g.querySelector('.focus-halo'),purr:g.querySelector('.purr-notes'),coat:g.querySelector('.body-coat'),eyes:g.querySelector('.eyes-open'),smile:g.querySelector('.eyes-smile'),paws:g.querySelector('.paws'),nest,nestCushion:nest.querySelector('.nest-cushion'),nestPreview:nest.querySelector('.nest-preview'),nestCozy:nest.querySelector('.nest-cozy'),label:labels.querySelector(`.number-labels [data-cat="${i}"]`),key:''};});
  rows.forEach(r=>{
    for(const name of ['eyes-effort','eyes-sleep','brows','mouth','tongue','sweat','face-art'])r[name]=r.g.querySelector('.'+name);
    r.last=null;r.awakeAt=null;r.homeAt=null;
    r.motionTime=null;r.pose={tilt:0,squash:0,widthScale:1};r.tailPhase=0;r.tailAmplitude=2;
  });
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    destroy(){nests.remove();svg.remove();labels.remove();},
    render(i,points,hp,t,selected,done,bump,emotion={}){
      const r=rows[i],c=cats[i],dx=r.last?hp.x-r.last.x:0,dy=r.last?hp.y-r.last.y:0;
      const dt=r.motionTime===null?0:Math.max(0,Math.min(64,t-r.motionTime));
      const blend=reduced?1:1-Math.exp(-dt/75);
      r.motionTime=t;
      const moving=emotion.moving??(Math.hypot(dx,dy)>1.2);
      if(r.awakeAt===null||moving||selected)r.awakeAt=t;
      if(done&&!r.wasHome)r.homeAt=t;
      r.wasHome=done;
      const requested=emotion.state||(bump>0?'blocked':moving?'stretch':done?'home':selected?'curious':t-r.awakeAt>5500?'sleepy':'idle');
      if(requested==='stretch'||requested==='retract'){r.actionState=requested;r.actionUntil=t+220;}
      const holding=emotion.dragging&&points.length>1;
      const state=['home','blocked','push','sleepy'].includes(requested)?requested:
        moving?requested:holding?(r.actionState||'stretch'):t<r.actionUntil?r.actionState:requested;
      const direction=emotion.direction||(moving?{x:Math.sign(dx),y:Math.sign(dy)}:{x:0,y:0});
      const effort=state==='blocked'||state==='push';
      const recoil=reduced?0:state==='blocked'?Math.sin(t*.055)*bump*3:0;
      const settle=reduced||state!=='home'?0:Math.max(0,1-(t-r.homeAt)/650)*Math.sin((t-r.homeAt)*.013)*2.5;
      const held=emotion.dragging&&!done&&!effort&&!moving;
      const targetTilt=reduced?0:held?r.pose.tilt:effort?direction.x*-4:state==='curious'?Math.sin(t*.002)*3:moving?direction.x*2:0;
      const targetSquash=reduced?0:held?r.pose.squash:effort?.045:moving?-.025:0;
      r.pose.tilt+=(targetTilt-r.pose.tilt)*blend;
      r.pose.squash+=(targetSquash-r.pose.squash)*blend;
      const tilt=r.pose.tilt,squash=r.pose.squash;
      const targetWidth=reduced?1:moving&&state==='stretch'?.955:moving&&state==='retract'?1.028:state==='home'?1+Math.max(0,1-(t-r.homeAt)/520)*.03:1;
      r.pose.widthScale+=(targetWidth-r.pose.widthScale)*blend;
      const baseW=c.bodyWidth||68,dynW=baseW*r.pose.widthScale;
      r.outline.setAttribute('stroke-width',esc(dynW));
      r.fill.setAttribute('stroke-width',esc(Math.max(12,dynW-8)));
      // Integrate the tail's phase so stopping never swaps unrelated sine waves.
      r.tailPhase+=dt*(moving?.016:done?.007:.003);
      r.tailAmplitude+=((moving?4:done?2.8:2)-r.tailAmplitude)*blend;
      const headX=hp.x-direction.x*recoil,headY=hp.y-direction.y*recoil-settle;
      const head=`translate(${esc(headX)} ${esc(headY)}) rotate(${esc(tilt)}) scale(${esc((c.headScale||1)*(1+squash))} ${esc(1-squash)})`,d=points.length>1?route(points):'';
      r.outline.setAttribute('d',d);r.fill.setAttribute('d',d);r.head.setAttribute('transform',head);r.headOutline.setAttribute('transform',head);
      if(emotion.dragging&&selected&&!done){
        r.halo.setAttribute('display','');
        r.halo.setAttribute('cx',esc(headX));r.halo.setAttribute('cy',esc(headY));
        if(!reduced)r.halo.setAttribute('stroke-dashoffset',esc(-t*.018));
      }else{
        r.halo.setAttribute('display','none');
      }
      r.nestPreview.setAttribute('display',done?'none':'');
      r.nestCushion.setAttribute('display',done?'none':'');
      r.nestCozy.setAttribute('display',done?'':'none');
      if(done&&!reduced){
        const cozyPop=1+Math.max(0,1-(t-r.homeAt)/480)*Math.sin((t-r.homeAt)*.018)*.08;
        r.nestCozy.setAttribute('transform',`scale(${esc(cozyPop)})`);
      }else if(done){
        r.nestCozy.setAttribute('transform','');
      }
      if(state==='home'){
        r.purr.setAttribute('display','');
        const bob=reduced?0:Math.sin(t*.004+i)*3;
        r.purr.setAttribute('transform',`translate(0 ${esc(bob)})`);
      }else{
        r.purr.setAttribute('display','none');
      }
      r.g.dataset.expression=state;
      const open=['curious','stretch','retract','idle'].includes(state),blink=!reduced&&(t+i*930)%5300>5140;
      r.eyes.setAttribute('display',open&&!blink?'':'none');
      r.smile.setAttribute('display',state==='home'||open&&blink?'':'none');
      r['eyes-effort'].setAttribute('display',effort?'':'none');
      r['eyes-sleep'].setAttribute('display',state==='sleepy'?'':'none');
      r.brows.setAttribute('display',state==='blocked'?'':'none');
      r.sweat.setAttribute('display',effort?'':'none');
      r.eyes.setAttribute('transform',`translate(${direction.x*2} ${direction.y*1.5})`);
      r.mouth.setAttribute('d',state==='blocked'?'M-7 25Q1 18 9 25':state==='push'?'M-7 23H9':state==='stretch'?'M-4 21Q1 17 6 21Q7 29 1 29Q-5 29-4 21Z':state==='retract'?'M-7 22Q1 30 10 21':state==='sleepy'?'M-3 22Q1 19 5 22Q6 28 1 28Q-4 28-3 22Z':'M1 19Q-3 27-8 21M1 19Q6 26 11 20');
      const mouthScale=state==='stretch'?(reduced?1:1+Math.sin(t*.014)*.07):1;
      const mouthTransform=`translate(1 23) scale(1 ${esc(mouthScale)}) translate(-1 -23)`;
      r.mouth.setAttribute('transform',mouthTransform);
      r.mouth.setAttribute('fill',state==='stretch'?'#805448':'none');
      r.tongue.setAttribute('display',state==='stretch'?'':'none');
      r.tongue.setAttribute('transform',mouthTransform);
      r.paws.setAttribute('transform',reduced?'':effort?'translate(0 -2)':moving?`translate(0 ${esc(Math.sin(t*.025)*1.5)})`:'');
      r.last={x:hp.x,y:hp.y};
      r.paws.setAttribute('display',points.length===1||Math.abs(points.at(-2).y-hp.y)<10?'':'none');
      r.label.setAttribute('transform',`translate(${points[0].x-29} ${points[0].y+30})`);
      if(points.length>1){const a=points[0],b=points[1],angle=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI,tail=`translate(${a.x} ${a.y}) rotate(${angle})`;
        const swish=reduced?0:Math.sin(r.tailPhase+i)*r.tailAmplitude;
        for(const node of [r.tail,r.tailFill]){node.setAttribute('d',`M-17 10C-35 18 ${esc(-38+swish)} -20 ${esc(-20+swish)} -22`);node.setAttribute('transform',tail);}
      }else{r.tail.setAttribute('d','');r.tailFill.setAttribute('d','');}
      const key=points.map(p=>`${p.x},${p.y}`).join(';');
      if(key!==r.key){r.key=key;r.coat.innerHTML=points.slice(0,-1).map((a,j)=>{const b=points[j+1],x=(a.x+b.x)/2,y=(a.y+b.y)/2,angle=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
          const coat=c.artIndex??i;
          const mark=c.coat==='white'?'':coat===0?`<path d="M-8-21-6-8M6-21 8-10" fill="none" stroke="#d29562" stroke-width="5.5" stroke-linecap="round"/>`:coat===1?'':coat===2?`<ellipse cx="-4" cy="2" rx="18" ry="25" fill="${j%2?'#857372':'#e6ab70'}"/>`:`<path d="M-9 12Q0 23 12 12" stroke="${c.light}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
          return `<g transform="translate(${x} ${y}) rotate(${angle})">${mark}</g>`;}).join('');}
    }
  };
}

return {createCatArt,catIcon};})();
const gates=(()=>{const GATE_LAYOUT={};const {crateAppearance}=crates;


const NS='http://www.w3.org/2000/svg';
let gateSerial=0;
const position=n=>({x:(n%5+.5)*100,y:(Math.floor(n/5)+.5)*100});
const doorClip=(id,axis='horizontal')=>`<clipPath id="${id}"><rect x="-30" y="${axis==='horizontal'?-35:-34}" width="60" height="${axis==='horizontal'?75:74}" rx="4"/></clipPath>`;
function doorPanel(clipId,index,ink,fill,axis='horizontal',filtered=true){
  const frame=axis==='free'
    ?'M-34-20V-26Q-34-38-22-38H-17M17-38H22Q34-38 34-26V-20M-34 20V28Q-34 39-22 39H-17M17 39H22Q34 39 34 28V20'
    :axis==='horizontal'?'M-34-38H34M-34 39H34':'M-34-38V39M34-38V39';
  return `<g${filtered?' class="gate-illustration"':''}>
    <path class="door-frame" d="${frame}" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
    <g clip-path="url(#${clipId})"><g class="door-shutter"><g transform="translate(0 ${axis==='horizontal'?-2.5:0})">
      <rect x="-28" y="-31" width="56" height="68" rx="4" fill="${fill}" stroke="${ink}" stroke-width="2"/>
      <path d="M-24-18H24M-24-3H24M-24 12H24M-24 27H24" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
      <path d="M-5-3V-7Q0-15 5-7V-3M-7-3H7V9H-7Z" fill="${ink}" stroke="${ink}" stroke-width="2"/>
    </g></g></g></g>
    <circle cy="-36" r="11" fill="#fff9e9" stroke="${ink}" stroke-width="1.5"/>
    <text y="-31" text-anchor="middle" font-size="15" font-weight="600" fill="${ink}">${index+1}</text>
    <circle class="door-light" cx="33" cy="-28" r="3" fill="${ink}"/>`;
}
function createGateArt(canvas,layout=GATE_LAYOUT){
  const showGate=Number.isInteger(layout.door);
  const relayGates=layout.gates||[];
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 500 500');svg.setAttribute('aria-hidden','true');svg.classList.add('gate-layer');
  svg.dataset.mechanics=relayGates.length?'relay':showGate?'gate':'push';
  const walls=Array.from({length:25},(_,n)=>n).filter(n=>!layout.walkable.includes(n));
  svg.innerHTML=`${showGate?`<defs>${doorClip('little-door-cell')}</defs>`:''}
  ${relayGates.length?`<defs>${relayGates.map((gate,i)=>doorClip(`relay-door-clip-${i}`,gate.axis)).join('')}</defs>`:''}
  <g class="unfilled-cells">${layout.walkable.map(n=>{const {x,y}=position(n);return `<rect data-cell="${n}" x="${x-30}" y="${y-30}" width="60" height="60" rx="15" fill="#f4d29d" fill-opacity=".15" stroke="#cda877" stroke-width="1.8" stroke-dasharray="4 5" opacity="0"/>`;}).join('')}</g>
  <g class="wooden-boxes">${walls.map(n=>{const {x,y}=position(n);return `<g transform="translate(${x} ${y})"><path d="M-39-25Q-42-37-29-38L28-39Q40-39 39-26L38 28Q40 39 27 38L-29 39Q-41 38-39 26Z" fill="#eddfc7" stroke="#cbb693" stroke-width="1.7"/><path d="M-35-12H35M-35 12H35M-26-23Q-12-28 4-23M-3 25Q14 21 27 25" fill="none" stroke="#d3bf9e" stroke-width="1.5" stroke-linecap="round"/><path d="M-34-33H33" stroke="#fff6e5" stroke-width="2" stroke-linecap="round"/><g fill="#bba785"><circle cx="-29" cy="-27" r="1.4"/><circle cx="29" cy="-27" r="1.4"/><circle cx="-29" cy="28" r="1.4"/><circle cx="29" cy="28" r="1.4"/></g></g>`;}).join('')}</g>
  ${showGate?`<g class="gate-illustration"><path class="gate-wire" d="M389 158Q393 158 392 144V94Q392 84 382 84H355V68" fill="none" stroke="#c7b59c" stroke-width="2.6" stroke-dasharray="4 5" stroke-linecap="round"/>
  <g class="paw-switch" transform="translate(350 150)">
    <ellipse cy="8" rx="36" ry="29" fill="#d4ae86"/>
    <ellipse class="button-face" cy="2" rx="35" ry="29" fill="#f1d9ba" stroke="#c49369" stroke-width="2"/>
    <g class="button-paw" fill="#c7966c"><ellipse cx="-11" cy="-7" rx="4.3" ry="5.5"/><ellipse cy="-13" rx="4.3" ry="5.5"/><ellipse cx="11" cy="-7" rx="4.3" ry="5.5"/><path d="M-13 10Q-13-5 0-2Q13-5 13 10Q8 18 0 14Q-8 18-13 10"/></g>
    <circle class="button-halo" r="39" fill="none" stroke="#dbaa68" stroke-width="2" opacity="0"/>
  </g>
  <text class="switch-caption" x="350" y="194" font-size="10" text-anchor="middle" fill="#b29470">持续压住</text>
  <g class="waiting-spot" transform="translate(250 50)" opacity=".3"><ellipse cy="9" rx="30" ry="23" fill="none" stroke="#c5bda9" stroke-width="1.5" stroke-dasharray="3 5"/><text class="waiting-copy" y="13" font-size="11" text-anchor="middle" fill="#9f927e">通过这里</text></g>
  <g class="little-door" transform="translate(${position(layout.door).x} ${position(layout.door).y})">
    ${doorPanel('little-door-cell',0,'#b88852','#e5c393','horizontal',false)}
  </g></g>`:''}
  ${relayGates.map((gate,i)=>{
    const door=position(gate.door),button=position(gate.button),ink=i===0?'#b88852':'#809264',fill=i===0?'#e5c393':'#ced8b5',wire=gate.wire||(gate.axis==='free'?`M${button.x+34} ${button.y}L${button.x+43+i*5} ${button.y}L${door.x+43+i*5} ${door.y-43}L${door.x} ${door.y-43}`:i===0?'M392 150V8H350':'M292 350H300V300H200V250H184');
    return `<g class="relay-assembly" data-gate="${i}" data-state="closed">
      <path class="relay-wire" d="${wire}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-dasharray="4 5" opacity=".5"/>
      <g class="relay-switch" data-cell="${gate.button}" ${relayGates.findIndex(g=>g.button===gate.button)!==i?'opacity="0"':''} transform="translate(${button.x} ${button.y})">
        <g class="gate-illustration"><ellipse cy="9" rx="35" ry="27" fill="${ink}" opacity=".6"/>
        <ellipse class="button-face" cy="3" rx="34" ry="27" fill="${fill}" stroke="${ink}" stroke-width="2"/>
        <g class="button-paw" fill="${ink}"><ellipse cx="-10" cy="-6" rx="4" ry="5"/><ellipse cy="-12" rx="4" ry="5"/><ellipse cx="10" cy="-6" rx="4" ry="5"/><path d="M-12 10Q-13-3 0-1Q13-3 12 10Q8 17 0 13Q-8 17-12 10"/></g>
        <circle class="button-halo" r="38" fill="none" stroke="${ink}" stroke-width="2" opacity="0"/></g>
        <text class="relay-caption" y="48" text-anchor="middle" fill="${ink}">${relayGates.flatMap((g,j)=>g.button===gate.button?[j===0?'①':'②']:[]).join('')}开关</text>
      </g>
      <g class="relay-door" data-cell="${gate.door}" transform="translate(${door.x} ${door.y})">
        ${doorPanel(`relay-door-clip-${i}`,i,ink,fill,gate.axis)}
      </g>
    </g>`;
  }).join('')}
  <g class="movable-boxes">${layout.crates.map((n,i)=>{const {x,y}=position(n),{owner,color,colors,label}=crateAppearance(layout,i);
    return `<g class="moving-crate" data-crate="${i}" data-cell="${n}" data-owner="${owner}" data-color="${color}" transform="translate(${x} ${y})">
    <g class="crate-illustration"><ellipse cy="32" rx="37" ry="8" fill="#af835928"/>
    <g class="crate-cardboard"><path d="M-36-24Q-37-33-27-34L28-34Q37-34 37-24L36 27Q36 34 27 34H-28Q-37 34-36 25Z" fill="${colors.body}" stroke="${colors.edge}" stroke-width="2.7"/>
    ${color==='calico'?'<path d="M-32-9Q-20-21-11-15L-8 3Q-17 12-34 7Z" fill="#daae79" opacity=".7"/><path d="M13-28Q32-32 33-12L20-7Q9-11 13-28Z" fill="#6d625b" opacity=".65"/>':''}
    ${color==='lilac'?'<path d="M-29-10Q-18-15-8-9M-30 1Q-20-4-10 2" fill="none" stroke="#f2edf8" stroke-width="3.5" stroke-linecap="round" opacity=".75"/>':''}
    ${layout.crates.length>1?`<circle cx="-23" cy="-21" r="8" fill="#f9e9cf" stroke="#c49367" stroke-width="1"/><text x="-23" y="-18" font-size="9" text-anchor="middle" fill="#a7754e">${i+1}</text>`:''}
    <path d="M-34-18 0-7 34-18M0-7V31" fill="none" stroke="${colors.seam}" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M-7-33H7L9-8-8-8Z" fill="${colors.tape}" opacity=".95"/>
    <path d="M-31-29H-9M10-29H30" stroke="${colors.shine}" stroke-width="2" stroke-linecap="round"/>
    <g transform="translate(18 14) rotate(-10)"><rect x="-12" y="-12" width="24" height="23" rx="6" fill="${colors.label}" stroke="${colors.edge}" stroke-width="1"/><g fill="${colors.mark}"><ellipse cx="-5" cy="-4" rx="2" ry="2.7"/><ellipse cy="-7" rx="2" ry="2.7"/><ellipse cx="5" cy="-4" rx="2" ry="2.7"/><ellipse cy="3" rx="6" ry="4"/></g></g>
    <path d="M-25 13h9m-4-4v8" stroke="${colors.seam}" stroke-width="1.5" stroke-linecap="round"/>
    </g></g><text class="crate-caption" y="49" font-size="15" text-anchor="middle" fill="${colors.ink}">${label}</text>
  </g>`;}).join('')}</g>`;
  if(layout.mirror&&layout.showMirrorAxis!==false)svg.insertAdjacentHTML('beforeend','<path class="mirror-axis" d="M250 8V492" fill="none" stroke="#b0a9bd" stroke-width="2" stroke-dasharray="5 7"/><text x="250" y="248" text-anchor="middle" font-size="15" fill="#8b819b">镜</text><text x="250" y="268" text-anchor="middle" font-size="15" fill="#8b819b">像</text>');
  const prefix=`gate-${++gateSerial}-`;
  svg.querySelectorAll('clipPath[id]').forEach(clip=>{
    const old=clip.id;clip.id=prefix+old;
    svg.querySelectorAll('[clip-path]').forEach(node=>{if(node.getAttribute('clip-path')===`url(#${old})`)node.setAttribute('clip-path',`url(#${clip.id})`);});
  });
  canvas.parentElement.insertBefore(svg,canvas.nextSibling);
  const shutter=svg.querySelector('.door-shutter'),face=svg.querySelector('.button-face'),paw=svg.querySelector('.button-paw'),halo=svg.querySelector('.button-halo'),wire=svg.querySelector('.gate-wire'),light=svg.querySelector('.door-light'),waiting=svg.querySelector('.waiting-spot');
  let pressure=0;
  const emptyMarkers=[...svg.querySelectorAll('.unfilled-cells rect')];
  const boxNodes=[...svg.querySelectorAll('.moving-crate')],boxVisuals=layout.crates.map(n=>({position:position(n),queue:[],bump:0}));
  const relayNodes=[...svg.querySelectorAll('.relay-assembly')],relayPressure=relayGates.map(()=>0);
  return {
    push(event){boxVisuals[event.index].queue.push({...event,progress:0});},
    resist(index){if(boxVisuals[index])boxVisuals[index].bump=1;},
    render(dt,facts,openness,phase,t,paths,crates,headTips){
    relayNodes.forEach((node,i)=>{
      const gate=facts.gates[i],opening=openness[i]||0;
      relayPressure[i]+=(Number(gate.pressed)-relayPressure[i])*(1-Math.exp(-dt/45));
      node.querySelector('.button-face').setAttribute('cy',String(3+relayPressure[i]*4));
      node.querySelector('.button-paw').setAttribute('transform',`translate(0 ${relayPressure[i]*4})`);
      node.querySelector('.button-halo').setAttribute('opacity',gate.pressed?'.6':'0');
      node.querySelector('.door-shutter').setAttribute('transform',`translate(0 ${-opening*78})`);
      node.querySelector('.relay-wire').setAttribute('opacity',gate.pressed?'.85':'.4');
      node.querySelector('.relay-wire').setAttribute('stroke-dashoffset',gate.pressed?String(-t*.015):'0');
      node.querySelector('.door-light').setAttribute('fill',gate.open?'#98ac70':'#bca58a');
      node.dataset.state=gate.boxPressed?'box':gate.pinnedCats.length?'locked':gate.open?'open':'closed';
      node.dataset.opening=String(opening);node.dataset.occupied=String(gate.occupied);
      node.dataset.source=gate.boxPressed?'box':gate.pressed?'cat':'none';
      node.querySelector('.relay-caption').setAttribute('opacity',gate.boxPressed?'0':'1');
    });
    if(showGate){
    pressure+=(Number(facts.pressed)-pressure)*(1-Math.exp(-dt/45));
    face.setAttribute('cy',String(2+pressure*4));face.setAttribute('fill',facts.pressed?'#e9be83':'#f1d9ba');
    paw.setAttribute('transform',`translate(0 ${pressure*4})`);
    halo.setAttribute('opacity',facts.pressed?'.6':'0');
    halo.setAttribute('stroke',facts.pinnedCats.length?'#c08c60':'#dbaa68');
    shutter.setAttribute('transform',`translate(0 ${-openness*76})`);
    light.setAttribute('fill',facts.pinnedCats.length?'#c49b6a':facts.open?'#aab57d':'#b8a286');
    wire.setAttribute('stroke',facts.pressed?'#d6a059':'#c7b59c');
    wire.setAttribute('stroke-dashoffset',facts.pressed?String(-t*.015):'0');
    waiting.setAttribute('opacity',phase===1?'.7':'.25');
    waiting.querySelector('.waiting-copy').textContent=facts.pinnedCats.length?'先退出':'通过这里';
    svg.querySelector('.switch-caption').setAttribute('opacity',facts.boxPressed?'0':'1');
    }
    const occupied=new Set([...paths.flat(),...crates]);emptyMarkers.forEach(marker=>marker.setAttribute('opacity',phase===5&&!occupied.has(Number(marker.dataset.cell))?'.85':'0'));
    boxNodes.forEach((node,i)=>{
      const v=boxVisuals[i],target=position(crates[i]);
      if(v.queue.length&&v.queue.at(-1).to!==crates[i])v.queue=[];
      let progress=0;
      if(v.queue.length){const push=v.queue[0],a=position(push.from),b=position(push.to),tip=headTips[push.cat]||a,dx=(b.x-a.x)/100,dy=(b.y-a.y)/100;
        push.progress=Math.max(push.progress,Math.min(1,Math.max(0,((tip.x-a.x)*dx+(tip.y-a.y)*dy+76)/76)));progress=push.progress;
        v.position={x:a.x+(b.x-a.x)*progress,y:a.y+(b.y-a.y)*progress};
        if(progress>=1)v.queue.shift();
      }else{const f=1-Math.exp(-dt/45);v.position.x+=(target.x-v.position.x)*f;v.position.y+=(target.y-v.position.y)*f;}
      v.bump=Math.max(0,v.bump-dt/190);node.setAttribute('transform',`translate(${v.position.x+Math.sin(t*.07)*v.bump*2} ${v.position.y})`);
      const squeeze=Math.sin(progress*Math.PI)*.035;node.querySelector('.crate-cardboard').setAttribute('transform',`scale(${1+squeeze} ${1-squeeze})`);
      const moving=v.queue.length>0||Math.hypot(v.position.x-target.x,v.position.y-target.y)>=2;
      const pressedGate=relayGates.findIndex(g=>g.button===crates[i]);
      node.querySelector('.crate-caption').textContent=moving?'嘿咻…':pressedGate>=0?`压住${relayGates.flatMap((g,j)=>g.button===crates[i]?[j===0?'①':'②']:[]).join('')}`:showGate&&crates[i]===layout.button?'压住开关':crateAppearance(layout,i).label;
      node.dataset.cell=String(crates[i]);node.dataset.moving=String(moving);
    });
    if(showGate)svg.dataset.door=facts.boxPressed?'box':facts.pinnedCats.length?'locked':facts.pressed?'button':'closed';
  },destroy(){svg.remove();}};
}

return {createGateArt};})();
const paper=(()=>{
// Both play and edit use the same seeded paper and pencil grid.
function createBoardPaper(){
  const S=500,N=5,cell=S/N,paper=document.createElement('canvas');
  paper.width=S;paper.height=S;
  let seed=129;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const g=paper.getContext('2d');
  const wash=g.createRadialGradient(S*.5,S*.46,60,S*.5,S*.5,S*.72);
  wash.addColorStop(0,'#fffcf2');
  wash.addColorStop(1,'#fff7e5');
  g.fillStyle=wash;g.fillRect(0,0,S,S);
  for(let j=0;j<21000;j++){g.fillStyle=j%3?'#9b7b4514':'#ffffff88';g.fillRect(rnd()*S,rnd()*S,.4+rnd()*1.1,.4+rnd()*.9);}
  g.lineCap='round';for(let j=1;j<N;j++){for(let pass=0;pass<2;pass++){g.strokeStyle=pass?'#ac987829':'#c4b5986a';g.lineWidth=pass?.55:.85;const k=j*cell+pass*1.4;g.beginPath();g.moveTo(k,1);g.bezierCurveTo(k-1.5,150,k+1.8,340,k-.5,S-1);g.moveTo(1,k);g.bezierCurveTo(150,k+1.5,340,k-1.7,S-1,k+.5);g.stroke();}}
  for(let j=0;j<25;j++){g.fillStyle='#c2b18a52';g.beginPath();g.ellipse((j%5+.5)*100,(Math.floor(j/5)+.5)*100,1.7,1.2,-.3,0,Math.PI*2);g.fill();}
  return paper;
}

return {createBoardPaper};})();
const levels={"10":{"n":5,"starts":[20,8],"homes":[23,5],"walkable":[5,6,7,8,10,11,12,13,15,16,17,18,20,21,22,23],"crates":[11,16],"gates":[],"full":true,"push":true,"projectLayout":{"size":5,"starts":[20,8],"homes":[23,5],"crates":[11,16],"crateOwners":[0,1],"walkable":[5,6,7,8,10,11,12,13,15,16,17,18,20,21,22,23],"hintBudget":60000},"sourceId":"10","title":"你推你的喵","solution":[{"k":0,"dest":21},{"k":0,"dest":22},{"k":0,"dest":17},{"k":0,"dest":12},{"k":0,"dest":11},{"k":0,"dest":12},{"k":0,"dest":17},{"k":0,"dest":22},{"k":0,"dest":23},{"k":1,"dest":13},{"k":1,"dest":18},{"k":1,"dest":17},{"k":1,"dest":16},{"k":1,"dest":11},{"k":1,"dest":12},{"k":1,"dest":7},{"k":1,"dest":6},{"k":1,"dest":5}]},"12":{"n":5,"starts":[20,8],"homes":[22,5],"walkable":[5,6,7,8,20,21,22],"crates":[],"gates":[{"plate":21,"door":7,"axis":"horizontal"}],"full":true,"push":true,"projectLayout":{"size":5,"walkable":[5,6,7,8,20,21,22],"crates":[],"hintBudget":300000,"lesson":"gate-basic","starts":[20,8],"homes":[22,5],"gates":[{"door":7,"button":21,"axis":"horizontal","wire":"M150 414V250H250V194"}]},"sourceId":"12","title":"门开啦，快过去","solution":[{"k":0,"dest":21},{"k":0,"dest":22},{"k":1,"dest":7},{"k":1,"dest":6},{"k":1,"dest":5}]},"13":{"n":5,"starts":[20,4],"homes":[21,13],"walkable":[2,3,4,5,6,7,8,10,11,12,13,15,16,20,21],"crates":[6],"gates":[{"plate":8,"door":3}],"full":true,"push":true,"projectLayout":{"size":5,"button":8,"door":3,"waiting":2,"interlock":true,"starts":[20,4],"homes":[21,13],"crates":[6],"walkable":[2,3,4,5,6,7,8,10,11,12,13,15,16,20,21],"hintBudget":120000},"sourceId":"13","title":"纸箱替我站岗","solution":[{"k":0,"dest":15},{"k":0,"dest":10},{"k":0,"dest":5},{"k":0,"dest":6},{"k":0,"dest":7},{"k":0,"dest":6},{"k":0,"dest":11},{"k":0,"dest":16},{"k":0,"dest":21},{"k":1,"dest":3},{"k":1,"dest":2},{"k":1,"dest":7},{"k":1,"dest":12},{"k":1,"dest":13}]},"14":{"n":5,"starts":[20,4],"homes":[21,13],"walkable":[2,3,4,5,6,7,8,10,11,12,13,15,16,17,20,21],"crates":[6,12],"gates":[{"plate":8,"door":3,"axis":"horizontal"},{"plate":17,"door":11,"axis":"horizontal"}],"full":true,"push":true,"projectLayout":{"size":5,"starts":[20,4],"homes":[21,13],"crates":[6,12],"crateOwners":[0,1],"gates":[{"door":3,"button":8,"axis":"horizontal"},{"door":11,"button":17,"axis":"horizontal"}],"walkable":[2,3,4,5,6,7,8,10,11,12,13,15,16,17,20,21],"hintBudget":180000},"sourceId":"14","title":"门口接个班","solution":[{"k":0,"dest":15},{"k":0,"dest":10},{"k":0,"dest":5},{"k":0,"dest":6},{"k":0,"dest":7},{"k":0,"dest":6},{"k":0,"dest":5},{"k":0,"dest":10},{"k":0,"dest":15},{"k":0,"dest":16},{"k":0,"dest":21},{"k":1,"dest":3},{"k":1,"dest":2},{"k":1,"dest":7},{"k":1,"dest":12},{"k":1,"dest":7},{"k":1,"dest":6},{"k":1,"dest":5},{"k":1,"dest":10},{"k":1,"dest":11},{"k":1,"dest":12},{"k":1,"dest":13}]},"16":{"n":5,"starts":[0,4],"homes":[20,24],"walkable":[0,1,3,4,5,6,8,9,10,11,13,14,15,16,18,19,20,21,23,24],"crates":[6,18],"gates":[],"full":true,"push":true,"projectLayout":{"size":5,"mirror":true,"starts":[0,4],"homes":[20,24],"crates":[6,18],"cratePushers":"all","walkable":[0,1,3,4,5,6,8,9,10,11,13,14,15,16,18,19,20,21,23,24],"hintBudget":10000},"sourceId":"16","title":"跟着我一起伸","solution":[{"k":0,"dest":1},{"k":0,"dest":6},{"k":0,"dest":11},{"k":0,"dest":6},{"k":0,"dest":5},{"k":0,"dest":10},{"k":0,"dest":11},{"k":0,"dest":16},{"k":0,"dest":15},{"k":0,"dest":20}]},"01":{"n":5,"starts":[10],"homes":[14],"walkable":[10,11,12,13,14],"crates":[],"gates":[],"full":true,"push":true,"projectLayout":{"size":5,"walkable":[10,11,12,13,14],"crates":[],"hintBudget":300000,"starts":[10],"homes":[14]},"sourceId":"01","title":"伸一个懒腰","solution":[{"k":0,"dest":11},{"k":0,"dest":12},{"k":0,"dest":13},{"k":0,"dest":14}]},"02":{"n":5,"starts":[10],"homes":[14],"walkable":[10,11,12,13,14,7,8],"crates":[],"gates":[],"full":true,"push":true,"projectLayout":{"size":5,"walkable":[10,11,12,13,14,7,8],"crates":[],"hintBudget":300000,"starts":[10],"homes":[14]},"sourceId":"02","title":"去上面逛逛","solution":[{"k":0,"dest":11},{"k":0,"dest":12},{"k":0,"dest":7},{"k":0,"dest":8},{"k":0,"dest":13},{"k":0,"dest":14}]},"03":{"n":5,"starts":[5,9],"homes":[10,14],"walkable":[5,6,7,8,9,10,11,12,13,14],"crates":[],"gates":[],"full":true,"push":true,"projectLayout":{"size":5,"walkable":[5,6,7,8,9,10,11,12,13,14],"crates":[],"hintBudget":300000,"starts":[5,9],"homes":[10,14]},"sourceId":"03","title":"回家绕个弯","solution":[{"k":0,"dest":6},{"k":0,"dest":7},{"k":0,"dest":12},{"k":0,"dest":11},{"k":0,"dest":10},{"k":1,"dest":8},{"k":1,"dest":13},{"k":1,"dest":14}]},"04":{"n":5,"starts":[5,9,15],"homes":[10,14,19],"walkable":[5,6,7,8,9,10,11,12,13,14,15,16,17,18,19],"crates":[],"gates":[],"full":true,"push":true,"projectLayout":{"size":5,"walkable":[5,6,7,8,9,10,11,12,13,14,15,16,17,18,19],"crates":[],"hintBudget":300000,"starts":[5,9,15],"homes":[10,14,19]},"sourceId":"04","title":"借过一下喵","solution":[{"k":0,"dest":6},{"k":0,"dest":7},{"k":0,"dest":12},{"k":0,"dest":11},{"k":0,"dest":10},{"k":1,"dest":8},{"k":1,"dest":13},{"k":1,"dest":14},{"k":2,"dest":16},{"k":2,"dest":17},{"k":2,"dest":18},{"k":2,"dest":19}]},"05":{"n":5,"starts":[0,3,11,18],"homes":[10,24,21,22],"walkable":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24],"crates":[],"gates":[],"full":true,"push":true,"projectLayout":{"size":5,"walkable":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24],"crates":[],"hintBudget":300000,"starts":[0,3,11,18],"homes":[10,24,21,22]},"sourceId":"05","title":"午后挤一挤","solution":[{"k":0,"dest":1},{"k":0,"dest":2},{"k":0,"dest":7},{"k":0,"dest":6},{"k":0,"dest":5},{"k":0,"dest":10},{"k":1,"dest":4},{"k":1,"dest":9},{"k":1,"dest":8},{"k":1,"dest":13},{"k":1,"dest":14},{"k":1,"dest":19},{"k":1,"dest":24},{"k":2,"dest":12},{"k":2,"dest":17},{"k":2,"dest":16},{"k":2,"dest":15},{"k":2,"dest":20},{"k":2,"dest":21},{"k":3,"dest":23},{"k":3,"dest":22}]},"06":{"n":5,"starts":[10],"homes":[14],"walkable":[10,11,12,13,14,17,18,19],"crates":[12],"gates":[],"full":true,"push":true,"projectLayout":{"size":5,"walkable":[10,11,12,13,14,17,18,19],"crates":[12],"hintBudget":300000,"starts":[10],"homes":[14],"crateOwners":[0]},"sourceId":"06","title":"纸箱挡路啦","solution":[{"k":0,"dest":11},{"k":0,"dest":12},{"k":0,"dest":17},{"k":0,"dest":18},{"k":0,"dest":19},{"k":0,"dest":14}]},"07":{"n":5,"starts":[20,8],"homes":[18,5],"walkable":[5,6,7,8,10,11,12,13,15,16,17,18,20,21,22,23],"crates":[12],"gates":[],"full":true,"push":true,"projectLayout":{"size":5,"starts":[20,8],"homes":[18,5],"crates":[12],"walkable":[5,6,7,8,10,11,12,13,15,16,17,18,20,21,22,23],"hintBudget":150000},"sourceId":"07","title":"奶糖搭把手","solution":[{"k":0,"dest":15},{"k":0,"dest":10},{"k":0,"dest":11},{"k":0,"dest":12},{"k":0,"dest":17},{"k":0,"dest":16},{"k":0,"dest":21},{"k":0,"dest":22},{"k":0,"dest":23},{"k":0,"dest":18},{"k":1,"dest":7},{"k":1,"dest":6},{"k":1,"dest":5}]},"08":{"n":5,"starts":[20,8],"homes":[23,5],"walkable":[5,6,7,8,10,11,12,13,15,16,17,18,20,21,22,23],"crates":[11,12],"gates":[],"full":true,"push":true,"projectLayout":{"size":5,"starts":[20,8],"homes":[23,5],"crates":[11,12],"walkable":[5,6,7,8,10,11,12,13,15,16,17,18,20,21,22,23],"hintBudget":180000},"sourceId":"08","title":"给我留条缝","solution":[{"k":0,"dest":15},{"k":0,"dest":16},{"k":0,"dest":11},{"k":0,"dest":16},{"k":0,"dest":21},{"k":0,"dest":22},{"k":0,"dest":17},{"k":0,"dest":12},{"k":0,"dest":17},{"k":0,"dest":18},{"k":0,"dest":23},{"k":1,"dest":13},{"k":1,"dest":12},{"k":1,"dest":11},{"k":1,"dest":10},{"k":1,"dest":5}]}};
const style=`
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
`;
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
    for(const m of [...html.matchAll(/\bid="([^"]+)"/g)]){
      const id=m[1];html=html.replaceAll('id="'+id+'"','id="'+prefix+id+'"').replaceAll('url(#'+id+')','url(#'+prefix+id+')');
    }
    return html;
  };
  const icons={start:icon(0),home:fragment('.nest'),crate:fragment('.moving-crate'),wall:fragment('.wooden-boxes>g'),plate:fragment('.relay-switch'),door:fragment('.relay-door')};
  view.destroy();return icons;
}
return {levels,style,stage,rules,icon,toolIcons,toLayout,factory:installProjectAssets};
}
root.ProjectAssets=installProjectAssets();if(typeof module!=='undefined')module.exports=root.ProjectAssets;
})(typeof window==='undefined'?globalThis:window);

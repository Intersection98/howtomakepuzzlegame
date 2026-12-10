(function(root){
  const copy=x=>JSON.parse(JSON.stringify(x));
  const adjacent=(a,b,n)=>a>=0&&b>=0&&a<n*n&&b<n*n&&Math.abs(a%n-b%n)+Math.abs(Math.floor(a/n)-Math.floor(b/n))===1;
  const sokoLevel={n:7,floor:Array.from({length:49},(_,i)=>i).filter(i=>i%7>0&&i%7<6&&Math.floor(i/7)>0&&Math.floor(i/7)<6),goals:[10,33],player:31,boxes:[17,23]};
  const sokoInitial=()=>({player:sokoLevel.player,boxes:[...sokoLevel.boxes]});
  const sokoWon=s=>s.boxes.every(c=>sokoLevel.goals.includes(c));
  function sokoMove(state,dest){
    const n=sokoLevel.n;
    if(!adjacent(state.player,dest,n)||!sokoLevel.floor.includes(dest))return {error:'只能走到相邻的地板格。'};
    const next=copy(state),index=next.boxes.indexOf(dest);
    if(index>=0){
      const target=dest+dest-state.player;
      if(!adjacent(dest,target,n)||!sokoLevel.floor.includes(target)||next.boxes.includes(target))return {error:'箱子前方被挡住，一次只能推一只。'};
      next.boxes[index]=target;
    }
    next.player=dest;return {state:next};
  }
  async function sokoSolve(start,limit=50000){
    const hash=s=>s.player+'|'+[...s.boxes].sort((a,b)=>a-b).join(',');
    const nodes=[{state:copy(start),parent:-1}],seen=new Set([hash(start)]);
    for(let i=0;i<nodes.length;i++){
      const node=nodes[i];
      if(sokoWon(node.state)){
        const moves=[];for(let p=i;nodes[p].parent>=0;p=nodes[p].parent)moves.push(nodes[p].dest);
        return {kind:'solved',moves:moves.reverse(),visited:seen.size};
      }
      for(const d of [-7,7,-1,1]){
        const dest=node.state.player+d,result=sokoMove(node.state,dest);if(!result.state)continue;
        const k=hash(result.state);if(seen.has(k))continue;
        if(seen.size>=limit)return {kind:'unknown',visited:seen.size};
        seen.add(k);nodes.push({state:result.state,parent:i,dest});
      }
      if(i%300===299)await new Promise(r=>setTimeout(r,0));
    }
    return {kind:'unsolvable',visited:seen.size};
  }
  const mineLevel={n:4,mines:[2,3,10],start:0};
  const around=(c,n)=>Array.from({length:n*n},(_,i)=>i).filter(i=>i!==c&&Math.abs(i%n-c%n)<=1&&Math.abs(Math.floor(i/n)-Math.floor(c/n))<=1);
  const mineCount=(c,level=mineLevel)=>around(c,level.n).filter(i=>level.mines.includes(i)).length;
  function mineReveal(state,c,level=mineLevel){
    const next=copy(state);
    if(next.flags.includes(c)||Object.hasOwn(next.visible,c)||next.lost)return next;
    if(level.mines.includes(c)){next.lost=true;next.hit=c;return next;}
    const queue=[c];
    while(queue.length){
      const at=queue.pop();if(Object.hasOwn(next.visible,at)||next.flags.includes(at))continue;
      const count=mineCount(at,level);next.visible[at]=count;
      if(count===0)queue.push(...around(at,level.n).filter(i=>!level.mines.includes(i)));
    }
    return next;
  }
  const mineInitial=(level=mineLevel)=>mineReveal({visible:{},flags:[],proven:[],lost:false},level.start,level);
  const mineWon=(s,level=mineLevel)=>!s.lost&&Object.keys(s.visible).length===level.n*level.n-level.mines.length;
  // This deduction function receives visible numbers and flags, never the hidden mine layout.
  function mineDeduce(visible,flagList,n,total){
    const flags=new Set(flagList),unknown=Array.from({length:n*n},(_,i)=>i).filter(i=>!Object.hasOwn(visible,i)&&!flags.has(i));
    const label=c=>`${Math.floor(c/n)+1}行${c%n+1}列`;
    const constraints=Object.entries(visible).map(([key,value])=>{
      const c=+key,near=around(c,n);
      return {cells:near.filter(i=>!Object.hasOwn(visible,i)&&!flags.has(i)),left:value-near.filter(i=>flags.has(i)).length,source:label(c)};
    });
    constraints.push({cells:unknown,left:total-flags.size,source:'总雷数'});
    if(constraints.some(c=>c.left<0||c.left>c.cells.length))return {kind:'conflict',reason:'旗子与已知数字矛盾，请检查标记。'};
    for(const c of constraints){
      if(!c.cells.length)continue;
      if(c.left===0)return {kind:'safe',cells:c.cells,reason:`${c.source}的雷数已满足，这些格安全。`};
      if(c.left===c.cells.length)return {kind:'mine',cells:c.cells,reason:`${c.source}剩余格数等于雷数，这些格有雷。`};
    }
    for(const a of constraints)for(const b of constraints){
      if(a===b||!a.cells.length||a.cells.length>=b.cells.length||!a.cells.every(c=>b.cells.includes(c)))continue;
      const cells=b.cells.filter(c=>!a.cells.includes(c)),left=b.left-a.left;
      if(left===0)return {kind:'safe',cells,reason:`比较${a.source}与${b.source}，多出的格安全。`};
      if(left===cells.length)return {kind:'mine',cells,reason:`比较${a.source}与${b.source}，多出的格有雷。`};
    }
    return {kind:'none',reason:'当前标记没有导出下一步，请检查旗子或撤销。'};
  }
  function mineCertificate(level=mineLevel){
    let state=mineInitial(level);const steps=[];
    for(let i=0;i<level.n*level.n*2&&!mineWon(state,level);i++){
      const deduction=mineDeduce(state.visible,state.flags,level.n,level.mines.length),cell=deduction.cells?.[0];
      if(cell===undefined)return {solved:false,steps,state};
      const isMine=level.mines.includes(cell);
      if((deduction.kind==='mine')!==isMine)return {solved:false,steps,state,error:'Invalid deduction'};
      if(deduction.kind==='mine')state.flags.push(cell);else state=mineReveal(state,cell,level);
      steps.push({kind:deduction.kind,cell,reason:deduction.reason});
    }
    return {solved:mineWon(state,level),steps,state};
  }
  const api={copy,sokoLevel,sokoInitial,sokoMove,sokoWon,sokoSolve,mineLevel,around,mineCount,mineReveal,mineInitial,mineWon,mineDeduce,mineCertificate};
  root.ClassicRules=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);

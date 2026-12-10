window.Classics = (() => {
  let live = null;
  function mount(container, type) {
    live?.dispose?.(); live = null;
    const layout = (board, text) => `<div class="experiment"><div>${board}</div><div>${text}</div></div>`;
    if(type==='more'){
      container.innerHTML=`<section class="classic-more"><a class="nikoli-link" href="https://www.nikoli.co.jp/en/puzzles/" target="_blank" rel="noopener"><div><h3>Nikoli 官方题型库</h3><span>nikoli.co.jp/en/puzzles/</span></div><strong>打开网页 ↗</strong></a><a class="nikoli-overview" href="assets/nikoli-puzzles-overview.png" target="_blank" aria-label="打开题型总览大图"><img src="assets/nikoli-puzzles-overview.png" alt="逻辑解谜题型总览：数独、数回、矩形分割、数墙、照明、搭桥、数连等18种题型"></a><p class="small muted">点击截图可查看大图。</p></section>`;
      return;
    }
    if (type === 'number') {
      container.innerHTML = layout('<div id="classic-number"></div>', '<h3>数连 · 路线分配</h3><p class="small">5×5 棋盘、四对数字，连通同号并铺满 25 格。</p><p class="small muted">路线不能交叉。先考虑谁会把另一条路堵住。</p>');
      live = new Puzzles.View(container.querySelector('#classic-number'), ProjectAssets.levels['05'], { cat: false }); return;
    }
    if (type === 'soko') {
      const R=ClassicRules,level=R.sokoLevel;
      container.innerHTML=layout('<div class="classic-game"><div id="soko-board" class="sokoban-board" tabindex="0" role="application" aria-label="经典推箱子棋盘，方向键移动，Z 撤销"></div><div class="puzzle-mini-info"><span id="soko-progress"></span><span id="soko-steps"></span></div><div class="classic-controls"><div class="actions"><button class="button secondary" id="soko-undo">撤销</button><button class="button secondary" id="soko-reset">重置</button><button class="button secondary" id="soko-hint">提示一步</button></div><div class="dpad"><button data-soko-direction="up" aria-label="向上">↑</button><button data-soko-direction="left" aria-label="向左">←</button><button data-soko-direction="down" aria-label="向下">↓</button><button data-soko-direction="right" aria-label="向右">→</button></div></div><p class="status" id="soko-status" role="status"></p></div>','<h3>推箱子 · 站位与顺序</h3><p class="small">把两只箱子都推到目标圈。只能推，不能拉。</p><p class="small muted">小人走过后不占格。推到死角的箱子可能再也挪不出来。</p>');
      let state=R.sokoInitial(),history=[],version=0,disposed=false;
      const board=container.querySelector('#soko-board'),status=container.querySelector('#soko-status');
      function draw(message){
        const size=294,cell=40,start=7;let svg=`<svg viewBox="0 0 ${size} ${size}" aria-hidden="true">`;
        for(let c=0;c<49;c++){
          const x=start+c%7*cell,y=start+Math.floor(c/7)*cell,cx=x+20,cy=y+20,floor=level.floor.includes(c);
          svg+=`<rect x="${x}" y="${y}" width="40" height="40" rx="2" fill="${floor?'var(--surface)':'var(--navy)'}" stroke="${floor?'var(--line)':'var(--paper)'}" stroke-width="1"/>`;
          if(!floor)svg+=`<path d="M${x} ${y+20}h40M${x+20} ${y}v20M${x+10} ${y+20}v20" stroke="var(--paper)" stroke-opacity=".25" fill="none"/>`;
          if(level.goals.includes(c))svg+=`<circle cx="${cx}" cy="${cy}" r="11" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.5"/>`;
          if(state.boxes.includes(c))svg+=`<rect x="${x+6}" y="${y+6}" width="28" height="28" rx="3" fill="${level.goals.includes(c)?'var(--accent-soft)':'var(--wood-light)'}" stroke="${level.goals.includes(c)?'var(--accent)':'var(--wood)'}" stroke-width="2"/><path d="M${x+10} ${y+10}l20 20m0-20-20 20" fill="none" stroke="var(--wood)" stroke-width="2"/>`;
          if(c===state.player)svg+=`<circle cx="${cx}" cy="${cy-10}" r="5" fill="var(--ink)"/><path d="M${cx} ${cy-2}v11M${cx-8} ${cy+2}l8-4 8 4M${cx} ${cy+9}l-7 7m7-7 7 7" stroke="var(--ink)" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
          svg+=`<rect x="${x}" y="${y}" width="40" height="40" fill="transparent" data-soko-cell="${c}"/>`;
        }
        board.innerHTML=svg+'</svg>';board.dataset.state=JSON.stringify(state);
        container.querySelector('#soko-progress').textContent=`到位 ${state.boxes.filter(c=>level.goals.includes(c)).length} / 2 箱`;
        container.querySelector('#soko-steps').textContent=history.length+' 步';
        status.textContent=R.sokoWon(state)?'完成！所有箱子都到了目标格。':message||'点击相邻格，或用方向键移动。Z 撤销。';
      }
      function step(dest){const r=R.sokoMove(state,dest);if(!r.state){draw(r.error);return;}history.push(R.copy(state));state=r.state;version++;draw();}
      board.onclick=e=>{const c=e.target.closest('[data-soko-cell]');if(c){board.focus({preventScroll:true});step(+c.dataset.sokoCell);}};
      const onKey=e=>{
        if(disposed||!board.isConnected||e.metaKey||e.ctrlKey||e.altKey||document.body.classList.contains('menu-open')||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
        const key=e.key.toLowerCase(),d={arrowup:-7,arrowdown:7,arrowleft:-1,arrowright:1,w:-7,s:7,a:-1,d:1}[key];
        if(d||key==='z'){e.preventDefault();e.stopPropagation();if(d)step(state.player+d);else undo();}
      };
      document.addEventListener('keydown',onKey,true);
      container.querySelectorAll('[data-soko-direction]').forEach(b=>b.onclick=()=>step(state.player+{up:-7,down:7,left:-1,right:1}[b.dataset.sokoDirection]));
      function undo(){if(history.length){state=history.pop();version++;draw();}else draw('还没有可以撤销的动作。');}
      container.querySelector('#soko-undo').onclick=undo;
      container.querySelector('#soko-reset').onclick=()=>{state=R.sokoInitial();history=[];version++;draw();};
      container.querySelector('#soko-hint').onclick=async()=>{
        const button=container.querySelector('#soko-hint'),v=version;button.disabled=true;
        const result=await R.sokoSolve(state);if(disposed)return;button.disabled=false;
        if(v!==version){draw('棋盘已变化，请重新取提示。');return;}
        if(result.kind==='solved'){if(result.moves.length)step(result.moves[0]);else draw();}
        else draw(result.kind==='unsolvable'?'当前局面已无解，请撤销或重置。':'搜索达到上限，请撤销后再试。');
      };
      live={dispose(){disposed=true;document.removeEventListener('keydown',onKey,true);}};draw();
      return;
    }
    if (type === 'mines') {
      const R=ClassicRules,level=R.mineLevel,n=level.n,total=n*n,mineTotal=level.mines.length,safeTotal=total-mineTotal;
      container.innerHTML=layout('<div class="classic-game"><div class="segmented" id="mine-mode"><button class="selected" data-mode="reveal">翻开</button><button data-mode="flag">插旗 / 取消</button></div><div class="classic-grid no-guess-grid" id="mine-board"></div><div class="actions"><button class="button secondary" id="mine-undo">撤销</button><button class="button secondary" id="mine-reset">重置</button><button class="button secondary" id="mine-hint">推理一步</button></div><p class="status" id="mine-status" role="status"></p></div>',`<h3>无猜扫雷 · 线索联立</h3><p class="small">${n}×${n} 棋盘、${mineTotal} 颗雷。所有安全格都能根据数字推出来。</p><p class="small muted">数字表示八邻格雷数。比较相邻线索，逐步排除。</p><p class="small mine-reason" id="mine-reason" role="status">“推理一步”只使用已翻开的数字，不查看隐藏雷的位置。</p>`);
      let state=R.mineInitial(),history=[],mode='reveal';
      const board=container.querySelector('#mine-board'),status=container.querySelector('#mine-status'),reason=container.querySelector('#mine-reason');
      board.style.setProperty('--mine-n',n);
      function draw(){
        board.innerHTML=Array.from({length:total},(_,c)=>{
          const open=Object.hasOwn(state.visible,c),flag=state.flags.includes(c),bomb=state.lost&&level.mines.includes(c);
          return `<button data-mine="${c}" class="${open||bomb?'':'closed'}" aria-label="${Math.floor(c/n)+1}行${c%n+1}列，${bomb?'雷':open?`数字 ${state.visible[c]}`:flag?'已插旗':'未翻开'}">${bomb?'✹':open?state.visible[c]||'·':flag?'⚑':''}</button>`;
        }).join('');
        board.dataset.visible=JSON.stringify(state.visible);board.dataset.flags=JSON.stringify(state.flags);
        status.textContent=state.lost?'踩到雷了，请撤销或重置。':R.mineWon(state)?`完成！全部 ${safeTotal} 个安全格都翻开了。`:`已翻开 ${Object.keys(state.visible).length} / ${safeTotal} 格 · ${mineTotal} 雷`;
      }
      function save(){history.push(R.copy(state));}
      container.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;container.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('selected',x===b));});
      board.onclick=e=>{
        const b=e.target.closest('[data-mine]');if(!b||state.lost)return;const c=+b.dataset.mine;if(Object.hasOwn(state.visible,c))return;
        if(mode==='flag'){save();state.flags.includes(c)?state.flags=state.flags.filter(i=>i!==c):state.flags.push(c);}
        else{if(state.proven.includes(c)){reason.textContent='这个格子已经被数字证明有雷。';return;}if(state.flags.includes(c))return;save();state=R.mineReveal(state,c);}
        draw();
      };
      container.querySelector('#mine-hint').onclick=()=>{
        if(state.lost){reason.textContent='先撤销踩雷的动作，再继续推理。';return;}
        if(R.mineWon(state)){reason.textContent='已完成。';return;}
        const deduction=R.mineDeduce(state.visible,state.proven,n,mineTotal),c=deduction.cells?.[0];reason.textContent=deduction.reason;
        if(c===undefined)return;save();
        if(deduction.kind==='mine'){if(!state.flags.includes(c))state.flags.push(c);state.proven.push(c);}
        else{state.flags=state.flags.filter(i=>i!==c);state=R.mineReveal(state,c);}
        draw();
      };
      container.querySelector('#mine-undo').onclick=()=>{if(history.length){state=history.pop();reason.textContent='已撤销，可重新核对线索。';draw();}};
      container.querySelector('#mine-reset').onclick=()=>{state=R.mineInitial();history=[];reason.textContent='从已展开的左上角开始推理。';draw();};
      draw();return;
    }
    if (type === 'loop') {
      container.innerHTML=layout('<svg class="loop-board" viewBox="0 0 300 300" id="loop-board" aria-label="数回 2×2 棋盘"></svg><div class="actions"><button class="button" id="loop-check">检查闭环</button><button class="button secondary" id="loop-reset">重置</button></div><p class="status" id="loop-status" role="status"></p>',
        '<h3>数回 · 局部到全局</h3><p class="small">数字 = 方格四周的边数。连接相邻点，组成唯一闭环。</p><p class="small muted">不能分叉或断头。数字都满足，也要检查连通。</p>');
      const edges=[];for(let r=0;r<3;r++)for(let c=0;c<2;c++)edges.push([r*3+c,r*3+c+1]);for(let r=0;r<2;r++)for(let c=0;c<3;c++)edges.push([r*3+c,(r+1)*3+c]);
      const cells=[[0,2,6,7],[1,3,7,8],[2,4,9,10],[3,5,10,11]];
      let selected=new Set();
      const xy=i=>[40+i%3*110,40+Math.floor(i/3)*110], status=container.querySelector('#loop-status');
      const draw=()=>{
        let svg=edges.map(([a,b],i)=>{const [x,y]=xy(a),[xx,yy]=xy(b);return `<g tabindex="0" role="button" aria-label="边 ${i+1}，${selected.has(i)?'已选':'未选'}" aria-pressed="${selected.has(i)}" data-edge="${i}"><line x1="${x}" y1="${y}" x2="${xx}" y2="${yy}" class="loop-line ${selected.has(i)?'on':''}"/><rect x="${Math.min(x,xx)-11}" y="${Math.min(y,yy)-11}" width="${Math.abs(x-xx)+22}" height="${Math.abs(y-yy)+22}" class="loop-hit"/></g>`;}).join('');
        for(let i=0;i<9;i++){const[x,y]=xy(i);svg+=`<circle cx="${x}" cy="${y}" r="5" fill="var(--ink)"/>`;}
        for(let i=0;i<4;i++)svg+=`<text x="${95+i%2*110}" y="${105+Math.floor(i/2)*110}" fill="var(--ink)" font-size="28" text-anchor="middle">2</text>`;
        container.querySelector('#loop-board').innerHTML=svg;
      };
      const toggle=i=>{selected.has(i)?selected.delete(i):selected.add(i);draw();status.textContent='已选边数：'+selected.size+'。点“检查闭环”验证。';};
      container.querySelector('#loop-board').onclick=e=>{const g=e.target.closest('[data-edge]');if(g)toggle(+g.dataset.edge);};
      container.querySelector('#loop-board').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){const g=e.target.closest('[data-edge]');if(g){e.preventDefault();const i=+g.dataset.edge;toggle(i);container.querySelector(`[data-edge="${i}"]`).focus();}}};
      container.querySelector('#loop-reset').onclick=()=>{selected=new Set();draw();status.textContent='连接相邻点，组成一个闭环。';};
      container.querySelector('#loop-check').onclick=()=>{
        const wrong=cells.findIndex(es=>es.filter(i=>selected.has(i)).length!==2);
        if(wrong>=0){status.textContent=`第 ${Math.floor(wrong/2)+1} 行第 ${wrong%2+1} 个方格周围还不是 2 条边。`;return;}
        const adjacency=Array.from({length:9},()=>[]);
        selected.forEach(i=>{const[a,b]=edges[i];adjacency[a].push(b);adjacency[b].push(a);});
        if(adjacency.some(a=>a.length!==0&&a.length!==2)){status.textContent='数字满足了，但还有断头或分叉。每个使用的顶点都必须恰好接两条边。';return;}
        const start=adjacency.findIndex(a=>a.length),seen=new Set(),queue=[start];
        while(queue.length){const v=queue.pop();if(seen.has(v))continue;seen.add(v);queue.push(...adjacency[v]);}
        status.textContent=seen.size===adjacency.filter(a=>a.length).length?'完成！数字、顶点和唯一闭环都通过了。':'局部规则满足，但形成了多个环；需要一个连通的闭环。';
      };
      draw();status.textContent='连接相邻点，组成一个闭环。';
    }
  }
  return { mount, dispose:()=>{live?.dispose?.();live=null;} };
})();

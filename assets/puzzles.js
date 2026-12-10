/* The same rule engine is used by the lessons, solver and exported games. */
(function (root) {
  function installPuzzles(Project = globalThis.ProjectAssets) {
    const clone = x => JSON.parse(JSON.stringify(x));
    const near = (a, b, n) => Math.abs(a % n - b % n) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1;
    const neighbors = (a, n) => [a - n, a + 1, a + n, a - 1].filter(b => b >= 0 && b < n * n && near(a, b, n));
    function validate(level) {
      if (![4, 5].includes(level.n)) return '棋盘尺寸需要是 4 或 5。';
      if (!Array.isArray(level.walkable) || !level.walkable.length) return '至少要有一格地板。';
      const fields = ['starts', 'homes', 'crates'];
      if (fields.some(f => !Array.isArray(level[f]))) return '缺少猫头、猫窝或箱子数据。';
      if (!level.starts.length || level.starts.length > 4 || level.starts.length !== level.homes.length) return '猫头和猫窝需要一一对应（1–4 对）。';
      const floor = new Set(level.walkable);
      if (floor.size !== level.walkable.length || level.walkable.some(c => !Number.isInteger(c) || c < 0 || c >= level.n * level.n)) return '地板编号无效。';
      const objects = fields.flatMap(f => level[f]);
      if (objects.some(c => !floor.has(c)) || new Set(objects).size !== objects.length) return '猫头、猫窝、箱子不能重叠，也不能放在墙里。';
      if (level.gates !== undefined && !Array.isArray(level.gates)) return '机关数据格式无效。';
      const mechanisms = (level.gates || []).flatMap(g => [g.plate, g.door]);
      if (mechanisms.some(c => !floor.has(c)) || new Set(mechanisms).size !== mechanisms.length || mechanisms.some(c => objects.includes(c))) return '门和压板需要独立的地板格，不能重叠其他物件。';
      return '';
    }
    function initial(level) { return { paths: level.starts.map(s => [s]), crates: [...level.crates] }; }
    const occupied = state => state.paths.flat();
    const gateOpen = (g, state) => occupied(state).includes(g.plate) || state.crates.includes(g.plate);
    function won(level, state) {
      if (level.projectLayout) return Project.rules(level).won(state.paths,state.crates);
      if (!state.paths.every((p, k) => p[p.length - 1] === level.homes[k])) return false;
      return new Set([...occupied(state), ...state.crates]).size === level.walkable.length;
    }
    function move(level, state, k, dest) {
      if (level.projectLayout) {
        const result=Project.rules(level).move(state.paths,k,dest,state.crates);
        const errors={wall:'固定木箱挡住了。',diagonal:'只能移动到相邻格。',frame:'门框挡住了，要沿门的方向通过。',home:'先回缩，再重新出发。',cat:'猫身不能交叉。','other-home':'这是另一只猫的窝。',door:'先持续压住开关。','only-orange':'只有奶糖能推这只箱子。','wrong-crate-color':'请让同色猫推箱子。','crate-wall':'箱子前方没有空地。','crate-chain':'一次只能推一只箱子。','crate-cat':'箱子不能压到猫身。','crate-home':'箱子不能放进猫窝。','switch-locked':'门内有人，不能松开开关。'};
        return result.ok?{state:{paths:clone(result.paths),crates:[...result.crates]}}:{error:errors[result.cause||result.reason]||'另一边被挡住，两只猫都不能移动。'};
      }
      const path = state.paths[k];
      if (!path || !near(path[path.length - 1], dest, level.n)) return { error: '每次只能走到相邻的一格。' };
      if (!level.walkable.includes(dest)) return { error: '这里是墙，猫过不去。' };
      const next = clone(state);
      const back = path.indexOf(dest);
      if (back >= 0) {
        next.paths[k] = path.slice(0, back + 1);
      } else {
        if (path[path.length - 1] === level.homes[k]) return { error: '这只猫已到窝，先回缩再改路线。' };
        if (state.paths.some((p, i) => i !== k && p.includes(dest))) return { error: '不能穿过另一只猫的身体。' };
        if (level.homes.some((c, i) => i !== k && c === dest)) return { error: '这是另一只猫的窝。' };
        if ((level.gates || []).some(g => g.door === dest && !gateOpen(g, state))) return { error: '门关着，先让猫身或箱子压住压板。' };
        const box = state.crates.indexOf(dest);
        if (box >= 0) {
          if (level.push === false || (level.pushers && level.pushers[k] === false)) return { error: '这只猫不能推箱子。' };
          const target = dest + dest - path[path.length - 1];
          if (!near(dest, target, level.n) || !level.walkable.includes(target) || state.crates.includes(target) ||
            occupied(state).includes(target) || level.homes.includes(target) || level.starts.includes(target) ||
            (level.gates || []).some(g => g.door === target && !gateOpen(g, state))) return { error: '箱子前方被挡住了。只能推一只箱子，不能拉。' };
          next.crates[box] = target;
        }
        next.paths[k].push(dest);
      }
      if ((level.gates || []).some(g => !gateOpen(g, next) && (occupied(next).includes(g.door) || next.crates.includes(g.door)))) return { error: '门里还有猫或箱子，不能松开压板。' };
      return { state: next };
    }
    const key = s => JSON.stringify([s.paths, s.crates]);
    async function solve(level, start, limit = 25000) {
      const invalid = validate(level);
      if (invalid) return { kind: 'invalid', message: invalid, visited: 0 };
      const queue = [{ state: clone(start || initial(level)), parent: -1, action: null }];
      const seen = new Set([key(queue[0].state)]);
      let cursor = 0;
      while (cursor < queue.length) {
        const at = cursor++, item = queue[at];
        if (won(level, item.state)) {
          const moves = [];
          let p = at;
          while (queue[p].parent !== -1) { moves.push(queue[p].action); p = queue[p].parent; }
          return { kind: 'solved', moves: moves.reverse(), visited: seen.size };
        }
        for (let k = 0; k < item.state.paths.length; k++) {
          for (const dest of neighbors(item.state.paths[k].at(-1), level.n)) {
            const result = move(level, item.state, k, dest);
            if (!result.state) continue;
            const hash = key(result.state);
            if (seen.has(hash)) continue;
            if (seen.size >= limit) return { kind: 'unknown', visited: seen.size };
            seen.add(hash); queue.push({ state: result.state, parent: at, action: { k, dest } });
          }
        }
        if (cursor % 300 === 0) await new Promise(resolve => setTimeout(resolve, 0));
      }
      return { kind: 'unsolvable', visited: seen.size };
    }
    function renderSVG(level, state, cat = true, active = 0) {
      const n = level.n, size = n * 50 + 20;
      const xy = c => [35 + (c % n) * 50, 35 + Math.floor(c / n) * 50];
      const classOf = k => ['cat-a', 'cat-b', 'cat-c','cat-d'][k];
      let svg = `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true">`;
      for (let c = 0; c < n * n; c++) {
        const [x, y] = xy(c);
        svg += `<rect x="${x - 23}" y="${y - 23}" width="46" height="46" rx="5" class="${level.walkable.includes(c) ? 'puzzle-cell' : 'puzzle-wall'}"/>`;
      }
      for (const g of level.gates || []) {
        const [x, y] = xy(g.plate), [dx, dy] = xy(g.door);
        svg += `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="6" class="plate"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" fill="currentColor">P</text>`;
        svg += `<path d="M${dx-16} ${dy-18}v36M${dx+16} ${dy-18}v36${gateOpen(g, state) ? '' : `M${dx-12} ${dy-18}v36M${dx} ${dy-18}v36M${dx+12} ${dy-18}v36`}" class="gate"/>`;
      }
      level.homes.forEach((c, k) => {
        const [x, y] = xy(c);
        svg += cat ? `<path d="M${x-18} ${y+14}v-22l18-10 18 10v22Z" class="home ${classOf(k)}"/>` :
          `<circle cx="${x}" cy="${y}" r="17" class="${classOf(k)}"/><text x="${x}" y="${y}" class="endpoint-text">${k+1}</text>`;
      });
      state.paths.forEach((p, k) => {
        if (p.length > 1) svg += `<polyline points="${p.map(c => xy(c).join(',')).join(' ')}" style="fill:none" class="puzzle-path ${cat ? '' : 'numeric'} ${classOf(k)}"/>`;
        const [sx, sy] = xy(p[0]), [x, y] = xy(p.at(-1));
        if (!cat) {
          svg += `<circle cx="${sx}" cy="${sy}" r="17" class="${classOf(k)}"/><text x="${sx}" y="${sy}" class="endpoint-text">${k+1}</text><circle cx="${x}" cy="${y}" r="9" class="${classOf(k)}"/>`;
        } else {
          svg += `<path d="M${x-15} ${y+7}V${y-16}l9 7q6-2 12 0l9-7v23q-15 18-30 0Z" class="puzzle-head ${classOf(k)}"/><circle cx="${x-6}" cy="${y}" r="1.4" class="cat-face"/><circle cx="${x+6}" cy="${y}" r="1.4" class="cat-face"/><path d="M${x-2} ${y+6}l2 2 2-2" class="cat-face" fill="none"/>`;
        }
        if (k === active) svg += `<circle cx="${x}" cy="${y}" r="22" fill="none" stroke="currentColor" stroke-opacity=".3" stroke-width="1.5"/>`;
      });
      state.crates.forEach(c => {
        const [x, y] = xy(c);
        svg += `<rect x="${x-16}" y="${y-16}" width="32" height="32" rx="3" class="crate"/><path d="M${x-12} ${y-12}l24 24m0-24-24 24" class="crate" fill="none"/>`;
      });
      return svg + '</svg>';
    }
    class View {
      constructor(container, level, options = {}) {
        container.classList.add('puzzle-view');
        this.el = container; this.level = clone(level); this.options = options;
        this.state = options.state ? clone(options.state) : initial(level);
        this.active = 0; this.history = []; this.cat = options.cat !== false; this.version = 0; this.disposed = false;
        this.el.innerHTML = `<div class="puzzle-board" tabindex="0" role="application" aria-label="解谜棋盘。方向键移动当前猫，Tab 切换到控件；也可拖动猫头。"></div>
          <div class="puzzle-mini-info"><span class="coverage"></span><span class="mode"></span></div>
          <div class="actions cat-select"></div>
          <div class="actions puzzle-tools">${options.originalInput?'<button class="button secondary retract" aria-label="缩回当前猫，按住可连续缩回">缩回来</button>':''}<button class="button secondary undo">撤销</button><button class="button secondary reset">重置</button><button class="button secondary hint">提示一步</button>${options.toggle ? '<button class="button secondary skin">换成数字</button>' : ''}</div>
          <div class="dpad" aria-label="方向控制"><button data-dir="up" aria-label="向上">↑</button><button data-dir="left" aria-label="向左">←</button><button data-dir="down" aria-label="向下">↓</button><button data-dir="right" aria-label="向右">→</button></div>
          <p class="status" role="status" aria-live="polite"></p>`;
        this.board = this.el.querySelector('.puzzle-board'); this.status = this.el.querySelector('.status');
        const names=level.projectLayout?.mirror?['芝麻','雪球','奶糖']:['奶糖','芝麻','桃桃','芋泥'];
        this.names=names;
        this.el.querySelector('.cat-select').innerHTML = level.starts.length > 1 ? level.starts.map((_, k) => `<button class="button secondary" data-cat="${k}">${this.cat ? names[k] : `数字 ${k+1}`}</button>`).join('') : '';
        this.el.querySelectorAll('button[data-cat]').forEach(b => b.addEventListener('click', () => { this.active = +b.dataset.cat; this.render(); }));
        this.el.querySelector('.undo').addEventListener('click', () => this.undo());
        this.el.querySelector('.reset').addEventListener('click', () => this.reset());
        this.el.querySelector('.hint').addEventListener('click', () => this.hint());
        const retractButton=this.el.querySelector('.retract');
        retractButton?.addEventListener('pointerdown',e=>{
          if(e.button!==0)return;
          e.preventDefault();retractButton.setPointerCapture(e.pointerId);this.drag=null;this.stopRetract();
          if(!this.retract())return;
          if(this.state.paths[this.active].length>1)this.retractTimer=setInterval(()=>{
            if(!this.retract(false)||this.state.paths[this.active].length<=1)this.stopRetract();
          },110);
        });
        for(const type of ['pointerup','pointercancel','lostpointercapture'])retractButton?.addEventListener(type,()=>this.stopRetract());
        retractButton?.addEventListener('click',e=>{if(e.detail===0){this.stopRetract();this.retract();}});
        this.el.querySelector('.skin')?.addEventListener('click', () => { this.cat = !this.cat; this.el.querySelector('.skin').textContent = this.cat ? '换成数字' : '换成猫咪'; this.render(); });
        this.el.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('click', () => this.direction(b.dataset.dir)));
        this.board.addEventListener('keydown', e => {
          if(options.originalInput&&e.key==='Escape'){this.drag=null;this.stopRetract();this.art?.release?.();this.render();return;}
          if(options.originalInput&&e.key.toLowerCase()==='s'){e.preventDefault();this.stopRetract();this.retract();return;}
          const dir = { ArrowUp: 'up', ArrowLeft: 'left', ArrowDown: 'down', ArrowRight: 'right', w: 'up', a: 'left', s: 'down', d: 'right' }[e.key];
          if (dir) { e.preventDefault(); this.direction(dir); }
          if (e.key === 'z') { e.preventDefault(); this.undo(); }
          if (['1','2','3','4'].includes(e.key)) { this.active = Math.min(+e.key - 1, level.starts.length - 1); this.render(); }
        });
        this.board.addEventListener('pointerdown', e => {
          if (e.button !== 0) return;
          this.stopRetract();this.board.focus({ preventScroll: true });
          const c = this.cell(e.clientX, e.clientY);
          const owner = this.state.paths.findIndex(p => p.includes(c));
          if(options.originalInput&&owner<0){this.message('先摸摸猫头或猫身，再带它移动。');return;}
          this.board.setPointerCapture(e.pointerId);
          if (owner >= 0) this.active = owner;
          this.drag = { x: e.clientX, y: e.clientY }; this.lastCell = c;
          if(options.originalInput&&owner>=0){
            if(!this.trimTo(this.state.paths[owner].indexOf(c)+1)){this.drag=null;return;}
          }else if (owner < 0) this.step(c);
          this.render();
        });
        this.board.addEventListener('pointermove', e => {
          if (!this.drag) return;
          const r = this.board.getBoundingClientRect();
          if(options.originalFeedback&&this.cell(e.clientX,e.clientY)<0){
            this.action('blocked',undefined,true,{direction:{x:e.clientX<r.left?-1:e.clientX>=r.right?1:0,y:e.clientY<r.top?-1:e.clientY>=r.bottom?1:0}});
            return;
          }
          const distance = Math.hypot(e.clientX-this.drag.x, e.clientY-this.drag.y);
          const samples = Math.max(1, Math.ceil(distance / (r.width / level.n / 5)));
          for (let i = 1; i <= samples; i++) {
            const c = this.cell(this.drag.x + (e.clientX-this.drag.x)*i/samples, this.drag.y + (e.clientY-this.drag.y)*i/samples);
            if (c !== this.lastCell && c >= 0) { const ok=this.step(c, true); this.lastCell = c; if(options.originalInput&&!ok)break; }
          }
          this.drag = { x: e.clientX, y: e.clientY };
        });
        for (const event of ['pointerup','pointercancel','lostpointercapture']) this.board.addEventListener(event, () => { this.drag = null; if(options.originalFeedback){this.art?.release?.();this.render();} });
        this.render();
      }
      cell(px, py) {
        if(this.cat){
          const r=this.board.getBoundingClientRect(),x=Math.floor((px-r.left)/r.width*this.level.n),y=Math.floor((py-r.top)/r.height*this.level.n);
          return x<0||y<0||x>=this.level.n||y>=this.level.n?-1:y*this.level.n+x;
        }
        const r = this.board.getBoundingClientRect(), size = this.level.n * 50 + 20;
        const x = Math.floor(((px-r.left)/r.width*size-10)/50), y = Math.floor(((py-r.top)/r.height*size-10)/50);
        return x < 0 || y < 0 || x >= this.level.n || y >= this.level.n ? -1 : y*this.level.n+x;
      }
      direction(dir) {
        if(this.options.originalFeedback)this.stopRetract();
        const head = this.state.paths[this.active].at(-1);
        const dest=head + { up: -this.level.n, left: -1, down: this.level.n, right: 1 }[dir];
        if(this.options.originalFeedback&&(dest<0||dest>=this.level.n**2||!near(head,dest,this.level.n))){
          const direction={up:{x:0,y:-1},left:{x:-1,y:0},down:{x:0,y:1},right:{x:1,y:0}}[dir];
          this.action('blocked',undefined,true,{direction});return;
        }
        this.step(dest);
      }
      step(dest, quiet = false) {
        if(this.options.originalInput&&dest===this.state.paths[this.active].at(-1))return true;
        if(this.options.originalInput&&!near(this.state.paths[this.active].at(-1),dest,this.level.n)){
          this.message('边缘挡住了，换个方向试试。');this.action('blocked',undefined,true,{dest});return false;
        }
        const result = move(this.level, this.state, this.active, dest);
        if (!result.state) {
          if (!quiet) { this.message(result.error); if(!this.options.originalFeedback){this.board.classList.remove('feedback-shake'); void this.board.offsetWidth; this.board.classList.add('feedback-shake');} }
          this.action('blocked',undefined,false,{dest});
          return false;
        }
        this.history.push(clone(this.state)); this.state = result.state; this.version++; this.render(); this.changed(); this.action('move',this.history.at(-1)); return true;
      }
      undo() {
        this.stopRetract();
        if (!this.history.length) { this.message('还没有可以撤销的动作。'); return; }
        const before=this.state;
        this.state = this.history.pop(); this.version++; this.render(); this.changed(); this.action('undo',before);
      }
      reset() { this.stopRetract();const before=this.state; this.state = initial(this.level); this.active = 0; this.history = []; this.version++; this.render(); this.changed(); this.action('reset',before); }
      trimTo(length,remember=true) {
        const before=this.state,path=before.paths[this.active];
        if(length>=path.length)return true;
        let after;
        if(this.level.projectLayout){
          const result=Project.rules(this.level).trim(before.paths,this.active,length,before.crates);
          if(!result.ok){this.message('门内仍有猫身，不能松开对应开关。');this.action('blocked');return false;}
          after={paths:clone(result.paths),crates:[...result.crates]};
        }else{after=clone(before);after.paths[this.active]=path.slice(0,Math.max(1,length));}
        if(remember)this.history.push(clone(before));
        this.state=after;this.version++;this.render();this.changed();this.action('move',before);return true;
      }
      retract(remember=true) {
        const path=this.state.paths[this.active];
        if(path.length<=1){this.message('猫猫已经缩成小小一团啦。');return false;}
        return this.trimTo(path.length-1,remember);
      }
      stopRetract() { clearInterval(this.retractTimer);this.retractTimer=null;this.art?.release?.(); }
      action(kind,before,silent=false,details={}) {
        if(!this.options.onAction&&!this.art?.feedback)return;
        const event={kind,cat:this.active,before:before&&clone(before),after:clone(this.state),silent,...details};
        this.art?.feedback?.(event);this.options.onAction?.(event);
      }
      changed() { this.options.onChange?.(clone(this.state)); }
      message(text) { this.status.textContent = text; this.status.classList.toggle('success', won(this.level, this.state)); }
      render() {
        if(this.cat){
          if(!this.art)this.art=Project.stage(this.board,this.level,{originalFeedback:this.options.originalFeedback});
          this.art.render(this.state,this.active,{dragging:Boolean(this.drag),sound:this.options.soundEnabled?.()!==false});
        }else{
          this.art?.destroy();this.art=null;
          this.board.innerHTML=renderSVG(this.level,this.state,false,this.active);
        }
        this.board.dataset.paths=JSON.stringify(this.state.paths);this.board.dataset.crates=JSON.stringify(this.state.crates);this.board.dataset.level=this.level.sourceId||'custom';
        const used = occupied(this.state).length, available = this.level.walkable.length-this.state.crates.length;
        this.el.querySelector('.coverage').textContent = `已占 ${used} / ${available} 格`;
        this.el.querySelector('.mode').textContent = '必须铺满';
        this.el.querySelectorAll('button[data-cat]').forEach(b => { b.textContent=this.cat?this.names[+b.dataset.cat]:`数字 ${+b.dataset.cat+1}`;b.classList.toggle('selected', +b.dataset.cat === this.active); b.setAttribute('aria-pressed', +b.dataset.cat === this.active); });
        this.message(won(this.level, this.state) ? '完成！回窝并铺满了盘面。' : this.options.originalInput?'点猫身 / 按住「缩回来」 / S 回缩':'拖动头部 · 方向键移动 · Z 撤销');
      }
      async hint() {
        const v = this.version, button = this.el.querySelector('.hint');
        button.disabled = true; this.message('正在搜索当前状态……');
        let result;
        if(this.level.solution){
          let s=initial(this.level),index=key(s)===key(this.state)?0:-1;
          for(let i=0;i<this.level.solution.length;i++){const a=this.level.solution[i];s=move(this.level,s,a.k,a.dest).state;if(key(s)===key(this.state))index=i+1;}
          if(index>=0)result={kind:'solved',moves:this.level.solution.slice(index),recorded:true};
        }
        result ||= await solve(this.level,this.state);
        if (this.disposed) return result;
        button.disabled = false;
        if (v !== this.version) { this.message('棋盘已经变化，请重新获取提示。'); return result; }
        if (result.kind === 'solved') {
          const action = result.moves[0];
          if (action) { this.active = action.k; this.step(action.dest); this.message(`${won(this.level,this.state)?'完成！回窝并铺满盘面。':'提示已走一步。'}${result.recorded?'':`搜索 ${result.visited} 个状态。`}`); }
          else this.message('已经完成，无需提示。');
        } else if (result.kind === 'unknown') this.message(`已搜索 ${result.visited} 个状态，达到上限；目前无法判断。可以撤销或简化关卡。`);
        else this.message(result.message || `穷尽 ${result.visited} 个可达状态，没有解。试着撤销或重置。`);
        return result;
      }
      dispose() { this.stopRetract();this.disposed = true; this.version++;this.art?.destroy(); }
    }
    const levels = {
      number: clone(Project.levels['05']),
      cat: clone(Project.levels['05']),
      push: clone(Project.levels['06']),
      gate: clone(Project.levels['13']),
      mirror: clone(Project.levels['16']),
      editor: {n:5,starts:[10],homes:[14],walkable:[10,11,12,13,14,7,8],crates:[],gates:[],full:true,push:true,sourceId:'02'}
    };
    const portableCSS = `:root{--paper:#f7f3ea;--surface:#fffdf8;--ink:#302c26;--muted:#807768;--line:#e0d8c9;--accent:#ce512c;--accent-soft:#f7dfcd;--sand:#eee5d4;--navy:#485870;--pink:#c5777b;--white:#fffdf8;--wood:#a66f43;--wood-light:#d5ab7c;--font:system-ui,sans-serif}*{box-sizing:border-box}body{margin:30px auto;padding:0 20px;max-width:540px;background:var(--paper);color:var(--ink);font:16px/1.8 var(--font)}h1{font-size:30px}button{font:14px var(--font);cursor:pointer;color:var(--ink)}button:focus-visible,[tabindex]:focus-visible{outline:3px solid var(--accent)}.puzzle-board{width:100%;max-width:400px;aspect-ratio:1;touch-action:none;user-select:none;border:1px solid var(--line);border-radius:10px;background:var(--paper)}svg{display:block;width:100%;height:100%}.puzzle-cell{fill:var(--surface);stroke:var(--line);stroke-width:.7}.puzzle-wall{fill:var(--sand);stroke:var(--line)}.cat-a{stroke:var(--accent);fill:var(--accent)}.cat-b{stroke:var(--navy);fill:var(--navy)}.cat-c{stroke:var(--pink);fill:var(--pink)}.puzzle-path{fill:none;stroke-width:27;stroke-linejoin:round;stroke-linecap:round}.puzzle-path.numeric{stroke-width:12}.puzzle-head{stroke-width:2}.cat-face{fill:var(--ink);stroke:var(--ink);stroke-width:1.2;stroke-linecap:round}.home{fill:none;stroke-width:2;stroke-dasharray:3 3}.endpoint-text{fill:var(--white);font:bold 16px var(--font);text-anchor:middle;dominant-baseline:central}.crate{fill:var(--wood-light);stroke:var(--wood);stroke-width:2}.gate{stroke:var(--ink);stroke-width:4;fill:none}.plate{fill:var(--accent-soft);stroke:var(--accent);stroke-width:2}.actions{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.button{padding:10px 14px;border:1px solid var(--line);border-radius:5px;background:var(--surface)}.puzzle-mini-info{display:flex;gap:25px;font-size:12px;color:var(--muted);margin-top:7px}.status{min-height:52px;font-size:14px;color:var(--muted)}.success{color:var(--accent)}.dpad{display:grid;grid-template-columns:repeat(3,40px);grid-template-rows:repeat(2,36px);gap:4px}.dpad button{border:1px solid var(--line);background:var(--surface);border-radius:4px}.dpad button:nth-child(1){grid-column:2}.dpad button:nth-child(2){grid-column:1;grid-row:2}.dpad button:nth-child(3){grid-column:2;grid-row:2}.dpad button:nth-child(4){grid-column:3;grid-row:2}`;
    function exportHTML(level, title = '我的第一款逻辑解谜游戏', cat = true) {
      const safe = title.replace(/[<>&"]/g, x => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[x]));
      const data = JSON.stringify(level).replace(/</g, '\\u003c');
      return `<!-- Generated by Trae Work -->\n<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe}</title><style>${portableCSS}${Project.style}:root{--lilac:#9192ab}.cat-d{stroke:var(--lilac);fill:var(--lilac)}.puzzle-tools{margin-bottom:8px}.cat-select:empty{display:none}</style></head><body><h1>${safe}</h1><p>连到终点，并铺满地板（箱子占的格除外）。正交移动，不能交叉。</p><div id="game"></div><script>const Project=(${Project.factory.toString()})();const P=(${installPuzzles.toString()})(Project);new P.View(document.getElementById('game'),${data},{cat:${cat}});<\/script></body></html>`;
    }
    return { clone, near, neighbors, validate, initial, move, won, solve, renderSVG, View, levels, exportHTML };
  }
  const Project=root.ProjectAssets||(typeof require!=='undefined'?require('./project-art.js'):null);
  root.Puzzles = installPuzzles(Project);
  if (typeof module !== 'undefined') module.exports = root.Puzzles;
})(typeof window === 'undefined' ? globalThis : window);

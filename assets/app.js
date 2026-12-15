(() => {
  'use strict';
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const coverWall=$('#home-cover-wall');
  const storeKey = 'logic-tutorial-v1';
  const lastChapter = Lessons.titles.length;
  const pageCount = lastChapter + 1;
  const pageRoutes=['0','0-book','1','1-tech-art','2','2-cookie-clicker','2-vampire-survivors',...Array.from({length:lastChapter-2},(_,i)=>String(i+3))];
  const artStyle=document.createElement('style');artStyle.textContent=ProjectAssets.style;document.head.append(artStyle);
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storeKey) || '{}'); } catch { saved = {}; }
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) saved = {};
  if(!Number.isInteger(saved.chapterLayout)||saved.chapterLayout<2){
    if(Array.isArray(saved.done))saved.done=saved.done.map(n=>Number.isInteger(n)&&n>=4?n+2:n);
    if(Number.isInteger(saved.last)&&saved.last>=4)saved.last+=2;
    saved.chapterLayout=2;
  }
  if(saved.chapterLayout<3){
    if(Array.isArray(saved.done))saved.done=saved.done.map(n=>Number.isInteger(n)&&n>=1?n+1:n);
    if(Number.isInteger(saved.last)&&saved.last>=1)saved.last+=1;
    saved.chapterLayout=3;
  }
  if(saved.chapterLayout<4){
    if(Array.isArray(saved.done))saved.done=saved.done.map(n=>Number.isInteger(n)&&n>=14?n+1:n);
    if(Number.isInteger(saved.last)&&saved.last>=14)saved.last+=1;
    saved.chapterLayout=4;
  }
  if(saved.chapterLayout<5){
    if(Array.isArray(saved.done))saved.done=saved.done.map(n=>Number.isInteger(n)&&n>=15?n+1:n);
    if(Number.isInteger(saved.last)&&saved.last>=15)saved.last+=1;
    saved.chapterLayout=5;
  }
  if(saved.chapterLayout<6){
    if(Array.isArray(saved.done))saved.done=saved.done.map(n=>Number.isInteger(n)&&n>=1?n+1:n);
    if(Number.isInteger(saved.last)&&saved.last>=1)saved.last+=1;
    saved.chapterLayout=6;
  }
  saved.done = Array.isArray(saved.done) ? [...new Set(saved.done.filter(n=>Number.isInteger(n)&&n>=0&&n<=lastChapter))] : [];
  saved.checks ||= {}; saved.games ||= {};
  if(saved.version!==2){saved.games={};if(saved.editor?.n===4&&saved.editor.walkable?.length===16&&saved.editor.starts?.[0]===0&&saved.editor.homes?.[0]===12)delete saved.editor;saved.version=2;}
  let chapter = 0, views = [], charts = [], cleanups = [], toastTimer;
  const persist = () => { try { localStorage.setItem(storeKey, JSON.stringify(saved)); } catch {} };
  function toast(text) {
    $('#toast').textContent = text; $('#toast').classList.add('visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(()=>$('#toast').classList.remove('visible'),2200);
  }
  function download(text, name, type = 'text/plain;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([text], {type}));
    const a = document.createElement('a'); a.href=url; a.download=name; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const textarea=document.createElement('textarea');textarea.value=text;textarea.style.position='fixed';textarea.style.left='-10000px';document.body.append(textarea);textarea.select();
      const ok=document.execCommand('copy');textarea.remove();if(!ok){toast('未能复制，请在任务卡中选中文本复制。');return;}
    }
    toast('已复制');
  }
  function progress() {
    $('#progress-text').textContent=`${saved.done.length} / ${pageCount} 页已完成`;
    $('#progress-bar').style.width=`${saved.done.length/pageCount*100}%`;
    $$('.toc-link').forEach(a=>{a.classList.toggle('active',+a.dataset.chapter===chapter);a.classList.toggle('done',saved.done.includes(+a.dataset.chapter));if(+a.dataset.chapter===chapter)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    $('#complete').textContent=saved.done.includes(chapter)?'✓ 已学会':'标记完成';
    $('#complete').setAttribute('aria-pressed',saved.done.includes(chapter));
  }
  $('#toc').innerHTML=['教程总览',...Lessons.titles].map((title,i)=>`<a href="#${i}" data-chapter="${i}" class="toc-link"><span class="num">${String(i).padStart(2,'0')}</span><span>${title}</span></a>`).join('');
  $('.side-label').textContent=`${pageCount} 页 · 边看边玩`;
  $('#menu').onclick=()=>{const open=document.body.classList.toggle('menu-open');$('#menu').setAttribute('aria-expanded',open);};
  const closeMenu=()=>{document.body.classList.remove('menu-open');$('#menu').setAttribute('aria-expanded',false);};
  $('#close-menu').onclick=()=>{closeMenu();$('#menu').focus();};
  $$('.toc-link').forEach(a=>a.addEventListener('click',closeMenu));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.body.classList.remove('menu-open');$('#menu').setAttribute('aria-expanded',false);}});
  function navigatePage(direction){
    if(direction>0&&chapter===lastChapter){location.hash='13';return;}
    const route=location.hash.slice(1)||'0',index=pageRoutes.indexOf(route);
    const destination=pageRoutes[(index<0?pageRoutes.indexOf(String(chapter)):index)+direction];
    if(destination!==undefined)location.hash=destination;
  }
  $('#previous').onclick=()=>navigatePage(-1);
  $('#next').onclick=()=>navigatePage(1);
  $('#complete').onclick=()=>{
    saved.done=saved.done.includes(chapter)?saved.done.filter(n=>n!==chapter):[...saved.done,chapter];
    persist();progress();toast(saved.done.includes(chapter)?'已记录本章完成':'已取消本章完成标记');
  };
  function addView(id, level, options = {}, saveId) {
    let state = null;
    if (saveId) {
      const item = saved.games[saveId];
      if (item && item.level === JSON.stringify(level)) state = item.state;
    }
    const view=new Puzzles.View($('#'+id),level,{...options,state,onChange:s=>{
      options.onChange?.(s);
      if(saveId){saved.games[saveId]={level:JSON.stringify(level),state:s};persist();}
    }});
    views.push(view);return view;
  }
  function drawChart(id, option) {
    const desktop=matchMedia('(min-width: 901px) and (min-height: 501px)').matches;
    const chart=echarts.init($('#'+id),null,desktop?{renderer:'svg'}:undefined);
    chart.setOption(option);charts.push(chart);return chart;
  }
  const theme=()=>{const css=getComputedStyle(document.documentElement);return Object.fromEntries(['accent','ink','muted','line','accent-soft','navy','font'].map(k=>[k,css.getPropertyValue('--'+k).trim()]));};
  function show(focus = false) {
    $$('#lesson video').forEach(video=>{video.pause();video.removeAttribute('src');video.load();});
    views.forEach(v=>v.dispose());views=[];charts.forEach(c=>c.dispose());charts=[];cleanups.forEach(f=>f());cleanups=[];Classics.dispose();
    let route=location.hash.slice(1);
    const legacyRoute={'0-industry':'1','1-cookie-clicker':'2-cookie-clicker','1-vampire-survivors':'2-vampire-survivors'}[route];
    if(legacyRoute){history.replaceState(null,'','#'+legacyRoute);route=legacyRoute;}
    const n=Number(route.split('-')[0]);chapter=n>=0&&n<=lastChapter&&Number.isInteger(n)?n:0;
    const overviewBook=chapter===0&&location.hash==='#0-book';
    const genreVideo=chapter===2?Lessons.genreVideos[route]:null;
    const technicalArt=chapter===1&&route==='1-tech-art';
    document.body.classList.toggle('is-home',chapter===0);
    coverWall.hidden=chapter!==0||overviewBook;
    if(chapter===0&&!overviewBook&&!coverWall.firstElementChild&&window.ToyCovers?.length){
      const mosaic=document.createElement('div');mosaic.className='cover-mosaic';
      const tiles=document.createDocumentFragment();
      for(const cover of window.ToyCovers){
        const link=document.createElement('a');link.className='cover-tile';
        link.href=cover.url;link.target='_blank';link.rel='noopener noreferrer';
        link.setAttribute('aria-label','打开'+cover.title);link.title=cover.title;
        link.dataset.toyId=cover.id;link.dataset.toyTitle=cover.title;
        link.tabIndex=0;
        const image=document.createElement('img');
        image.src='assets/toy-covers/'+encodeURIComponent(cover.file);
        image.alt='';image.decoding='async';image.width=768;image.height=576;
        image.dataset.toyId=cover.id;image.dataset.toyTitle=cover.title;
        link.append(image);tiles.append(link);
      }
      mosaic.append(tiles);coverWall.append(mosaic);
    }
    saved.last=chapter;persist();document.body.classList.remove('menu-open');$('#menu').setAttribute('aria-expanded',false);
    $('#lesson').innerHTML=chapter===0?(overviewBook?Lessons.overviewBook():Lessons.overview()):technicalArt?Lessons.technicalArtMap():genreVideo?Lessons.genreVideo(genreVideo):Lessons.content[chapter-1]();
    if(chapter===0&&!overviewBook)$('#lesson').append(coverWall);
    $('#lesson').scrollTop=0;
    document.title=`${chapter}. ${technicalArt?'技术美术能力图':genreVideo?.title||(chapter===0?'教程总览':Lessons.titles[chapter-1])} · 从 0 开始做逻辑解谜游戏`;
    $('#previous').disabled=chapter===0&&!overviewBook;$('#next').textContent=chapter===lastChapter?'回到编辑器 →':overviewBook?'开始第 1 章 →':technicalArt?'进入第 2 章 →':route==='2-vampire-survivors'?'进入第 3 章 →':'下一页 →';
    progress();
    $$('[data-copy-prompt]').forEach(b=>b.onclick=()=>copy(Lessons.prompts[b.dataset.copyPrompt]));
    ({3:initKeys,5:initClassics,8:initAgent,9:initNumber,10:initCats,11:initPush,12:initMechanisms,13:initEditor,14:initDifficulty,15:initPolish,17:initFinish}[chapter])?.();
    if(focus){window.scrollTo({top:0,behavior:'instant'});$('#lesson').focus({preventScroll:true});}
  }
  function initKeys() {
    const puzzle=Lessons.islandPuzzle;
    const choose=id=>{
      const option=puzzle.options.find(o=>o.id===id),statements=puzzle.evaluate(option.truth);
      const mismatch=statements.findIndex((value,i)=>value!==option.truth[i]),valid=mismatch<0;
      $('#key-result').textContent=valid?'正确！只有 B 说真话，A、C 都说假话。':`假设${option.label}说真话，但${['A','B','C'][mismatch]}的话应为${statements[mismatch]?'真':'假'}，矛盾。`;
      $$('[data-island-option]').forEach(b=>{b.classList.toggle('chosen',b.dataset.islandOption===id);b.setAttribute('aria-pressed',b.dataset.islandOption===id);});
    };
    $$('[data-island-option]').forEach(b=>b.onclick=()=>choose(b.dataset.islandOption));
    $('#key-hint').onclick=()=>{$('#key-result').textContent='先假设 B 说假话，看看 A、C 的话能否同时成立。';};
    $('#key-reset').onclick=()=>{
      $$('[data-island-option]').forEach(b=>{b.classList.remove('chosen');b.setAttribute('aria-pressed','false');});
      $('#key-result').textContent='选择答案，检查三人的话是否自洽。';
    };
  }
  function initClassics() {
    const select=k=>{Classics.mount($('#classic-content'),k);$$('[data-classic]').forEach(b=>{b.classList.toggle('selected',b.dataset.classic===k);b.setAttribute('aria-pressed',b.dataset.classic===k);});};
    $$('[data-classic]').forEach(b=>b.onclick=()=>select(b.dataset.classic));select('soko');
  }
  function initAgent() {
    $$('[data-agent-panel]').forEach(button=>button.onclick=()=>{
      const intro=button.dataset.agentPanel==='intro';
      $('#agent-intro').hidden=!intro;$('#agent-workflow').hidden=intro;
      $$('[data-agent-panel]').forEach(tab=>{
        const selected=tab===button;tab.classList.toggle('selected',selected);tab.setAttribute('aria-pressed',selected);
      });
    });
    let step=0;const steps=[
      ['明确需求','做一个必须铺满的数连原型。'],
      ['规划','定义状态、动作、约束和胜利条件。'],
      ['实现','写规则与界面，运行预览。'],
      ['验证','检查碰撞、回缩、撤销，再走通正确解。'],
      ['交付','留下可玩的 HTML 与验证结果。']
    ];
    const update=()=>{$('#agent-title').textContent=steps[step][0];$('#agent-log').textContent=steps[step][1];$$('#agent-steps span').forEach((s,i)=>s.classList.toggle('active',i===step));$('#agent-next').disabled=step===4;$('#agent-next').textContent=step===4?'流程已看完':'看下一步 →';};
    $('#agent-next').onclick=()=>{step=Math.min(4,step+1);update();};$('#agent-reset').onclick=()=>{step=0;update();};update();
  }
  function initNumber() {
    const level=Puzzles.clone(Puzzles.levels.number);
    addView('number-game',level,{cat:false},'number');
  }
  function levelPicker(id,host,options={}){
    let live;
    const select=()=>{live?.dispose();const n=$('#'+id).value;live=addView(host,ProjectAssets.levels[n],options,host+':'+n);};
    $('#'+id).onchange=select;select();
  }
  function initCats() {
    let view=null;
    const select=mode=>{
      const cats=mode==='cats';
      for(const [name,id] of Object.entries({sliding:'sliding-flavor',rush:'rush-flavor',murdoku:'murdoku-flavor',cats:'cat-flavor'}))$('#'+id).hidden=name!==mode;
      const headings={
        sliding:['从 Klotski 到华容道','规则不变，为滑块加上人物与故事。'],
        rush:['Rush Hour：把滑块变成堵车','车辆的朝向，也成了解谜规则。'],
        murdoku:['Murdoku：把解题变成破案','用人物与案发现场，让逻辑推理更有代入感。'],
        cats:['让连线变成伸长猫','规则不变，用角色让玩法更有记忆点。']
      };
      $('.chapter-heading h1').textContent=headings[mode][0];
      $('.chapter-heading .lede').textContent=headings[mode][1];
      $$('[data-flavor]').forEach(tab=>{
        const selected=tab.dataset.flavor===mode;
        tab.classList.toggle('selected',selected);tab.setAttribute('aria-pressed',selected);
      });
      if(cats&&!view)view=addView('cat-game',Puzzles.levels.cat,{},'cat-game:05');
    };
    $$('[data-flavor]').forEach(tab=>tab.onclick=()=>select(tab.dataset.flavor));
    const compare=$('#compare-cat');
    compare.onclick=()=>{
      view.cat=!view.cat;view.render();
      compare.textContent=view.cat?'对比数字原型':'返回猫猫版本';
      compare.setAttribute('aria-pressed',!view.cat);
    };
    const initial=new URLSearchParams(location.search).get('flavor');
    select(['sliding','rush','murdoku','cats'].includes(initial)?initial:'sliding');
  }
  function initPush() { levelPicker('push-level','push-game'); }
  function initMechanisms() {
    levelPicker('gate-level','gate-game');
    addView('mirror-game',Puzzles.levels.mirror,{},'mirror');
    $$('[data-mechanism]').forEach(b=>b.onclick=()=>{const gate=b.dataset.mechanism==='gate';$('#gate-panel').hidden=!gate;$('#mirror-panel').hidden=gate;$$('[data-mechanism]').forEach(x=>x.classList.toggle('selected',x===b));});
  }
  function initEditor() {
    let level=Puzzles.clone(saved.editor||Puzzles.levels.editor);
    if(![4,5].includes(level.n)||!Array.isArray(level.walkable))level=Puzzles.clone(Puzzles.levels.editor);
    let tool='floor',playing=false,playView=null,editorArt=null,revision=0,solving=false,solution=null,stepIndex=0,disposed=false;
    level.full=true;
    const status=$('#editor-status');
    const icons=ProjectAssets.toolIcons();
    $$('[data-tool]').forEach(b=>{if(icons[b.dataset.tool])b.insertAdjacentHTML('afterbegin',icons[b.dataset.tool]);});
    const write=()=>{saved.editor=Puzzles.clone(level);persist();$('#editor-json').value=JSON.stringify(level,null,2);};
    const validate=()=>{
      if((level.gates||[]).some(g=>g.plate===null||g.door===null))return '压板和门要配成一组，请把另一半也放好，或擦除两者。';
      return Puzzles.validate(level);
    };
    function stopPlay() {
      playView?.dispose();playView=null;playing=false;$('#editor-board').hidden=false;$('#editor-play').hidden=true;
      $('#editor-test').textContent='试玩';$('#editor-mode').textContent='编辑模式';$('#editor-tools').inert=false;
    }
    function startPlay() {
      const invalid=validate();if(invalid){status.textContent=invalid;return false;}
      playView?.dispose();playing=true;$('#editor-board').hidden=true;$('#editor-play').hidden=false;$('#editor-tools').inert=true;
      playView=new Puzzles.View($('#editor-play'),level);$('#editor-test').textContent='编辑';$('#editor-mode').textContent='试玩模式';
      return true;
    }
    function paint(c) {
      if(playing)return;
      if(tool==='floor'){if(!level.walkable.includes(c))level.walkable.push(c);}
      else {
        level.starts=level.starts.filter(x=>x!==c);level.homes=level.homes.filter(x=>x!==c);level.crates=level.crates.filter(x=>x!==c);
        for(const g of level.gates||[]){if(g.plate===c)g.plate=null;if(g.door===c)g.door=null;}
        level.gates=(level.gates||[]).filter(g=>g.plate!==null||g.door!==null);
        if(tool==='wall')level.walkable=level.walkable.filter(x=>x!==c);
        else if(tool!=='erase'){
          if(!level.walkable.includes(c))level.walkable.push(c);
          if(tool==='start')level.starts=[c];
          if(tool==='home')level.homes=[c];
          if(tool==='crate')level.crates.push(c);
          if(tool==='plate'||tool==='door'){level.gates[0]||=( {plate:null,door:null} );level.gates[0][tool]=c;}
        }
      }
      level.walkable.sort((a,b)=>a-b);revision++;solution=null;$('#editor-solution')?.remove();draw();write();status.textContent=validate()||'地图已更新。试玩或搜索验证这一关。';
    }
    function draw() {
      const board=$('#editor-board');board.className='editor-board';
      editorArt?.destroy();
      const preview={...Puzzles.clone(level),homes:level.starts.map((c,i)=>level.homes[i]??c),gates:(level.gates||[]).filter(g=>g.plate!==null&&g.door!==null)};
      editorArt=ProjectAssets.stage(board,preview);editorArt.render(Puzzles.initial(preview));
      level.starts.forEach((_,i)=>{if(level.homes[i]===undefined)board.querySelector(`.nest[data-cat="${i}"]`).style.display='none';});
      const overlay=document.createElement('div');overlay.className='editor-hit-grid';overlay.style.gridTemplateColumns=`repeat(${level.n},1fr)`;
      overlay.innerHTML=Array.from({length:level.n*level.n},(_,c)=>{
        const wall=!level.walkable.includes(c),g=level.gates?.[0];
        const label=wall?'墙':level.starts.includes(c)?'猫头':level.homes.includes(c)?'猫窝':level.crates.includes(c)?'箱子':g?.plate===c?'压板':g?.door===c?'门':'地板';
        const symbol={'墙':'','猫头':'●','猫窝':'⌂','箱子':'▧','压板':'P','门':'▥','地板':''}[label];
        return `<button class="editor-cell" data-editor-cell="${c}" aria-label="第 ${Math.floor(c/level.n)+1} 行第 ${c%level.n+1} 列，${label}">${c}</button>`;
      }).join('');
      board.append(overlay);
      for(const g of level.gates||[]){
        if(g.plate!==null&&g.door!==null)continue;
        for(const field of ['plate','door']){
          const c=g[field];if(c===null)continue;
          const ghost=document.createElement('div');ghost.className='editor-draft-marker';ghost.innerHTML=icons[field];
          ghost.style.width=`${100/level.n}%`;ghost.style.left=`${c%level.n/level.n*100}%`;ghost.style.top=`${Math.floor(c/level.n)/level.n*100}%`;board.append(ghost);
        }
      }
      $('#editor-size').value=level.n;
    }
    $('#editor-board').onclick=e=>{const b=e.target.closest('[data-editor-cell]');if(b)paint(+b.dataset.editorCell);};
    $$('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;$$('[data-tool]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',x===b);});});
    $('#editor-size').onchange=()=>{
      stopPlay();const n=+$('#editor-size').value;
      level={n,walkable:Array.from({length:n*n},(_,i)=>i),starts:[0],homes:[n*(n-1)],crates:[],gates:[],full:true,push:true};
      revision++;solution=null;$('#editor-solution')?.remove();draw();write();status.textContent='已换成新的空棋盘。';
    };
    $('#editor-test').onclick=()=>{if(playing){stopPlay();status.textContent='已回到地图，试玩没有改变编辑数据。';}else if(startPlay())status.textContent='正在试玩。回到编辑可继续修改地图。';};
    $('#editor-reset').onclick=()=>{stopPlay();level=Puzzles.clone(Puzzles.levels.editor);revision++;solution=null;$('#editor-solution')?.remove();draw();write();status.textContent='原版 02 · 去上面逛逛';};
    $('#editor-validate').onclick=async()=>{
      const invalid=validate();if(invalid){status.textContent=invalid;return;}
      if(solving)return;solving=true;const button=$('#editor-validate'),at=revision;button.disabled=true;status.textContent='从初始状态搜索中……最多访问 25,000 个状态。';
      const result=await Puzzles.solve(Puzzles.clone(level));if(disposed)return;
      solving=false;button.disabled=false;if(at!==revision){status.textContent='地图在搜索期间改变了，请重新验证。';return;}
      $('#editor-solution')?.remove();
      if(result.kind==='solved'){
        solution=result.moves;stepIndex=0;status.textContent=`有解！找到 ${solution.length} 步解法，实际访问 ${result.visited} 个状态。`;
        const b=document.createElement('button');b.id='editor-solution';b.className='button secondary';b.textContent='解法一步';button.parentNode.append(b);
        b.onclick=()=>{if(!playing){if(!startPlay())return;stepIndex=0;}if(stepIndex>=solution.length){status.textContent='解法已经完成。';return;}const action=solution[stepIndex++];playView.active=action.k;if(!playView.step(action.dest)){status.textContent='试玩状态发生了变化，请回到编辑后重新搜索。';solution=null;b.remove();return;}status.textContent=`解法第 ${stepIndex} / ${solution.length} 步。${stepIndex===solution.length?'已到达胜利状态。':''}`;};
      }else if(result.kind==='unknown')status.textContent=`已访问 ${result.visited} 个状态，达到搜索上限。目前不能判断有无解，请缩小棋盘或简化布局。`;
      else status.textContent=result.message||`无解：已穷尽 ${result.visited} 个可达状态。尝试移动终点或减少障碍。`;
    };
    function apply(raw) {
      try {
        const data=typeof raw==='string'?JSON.parse(raw):raw;
        if(!data||typeof data!=='object')throw new Error('请输入关卡对象。');
        const normalized={n:data.n,walkable:data.walkable,starts:data.starts,homes:data.homes,crates:data.crates,gates:data.gates||[],full:true,push:data.push!==false};
        const invalid=Puzzles.validate(normalized);if(invalid)throw new Error(invalid);
        stopPlay();level=Puzzles.clone(normalized);revision++;solution=null;$('#editor-solution')?.remove();draw();write();$('#editor-dialog').close();status.textContent='导入成功，请验证有无解。';
      }catch(e){status.textContent='导入失败：'+e.message;}
    }
    $('#editor-export-html').onclick=()=>{const invalid=validate();if(invalid){status.textContent=invalid;return;}download(Puzzles.exportHTML(level),'我的解谜关卡.html','text/html;charset=utf-8');status.textContent='已导出当前地图。它从初始状态开始；有解和好玩仍请试玩确认。';};
    $('#editor-export-json').onclick=()=>{const invalid=validate();if(invalid){status.textContent=invalid;return;}download(JSON.stringify(level,null,2),'我的解谜关卡.json','application/json');};
    $('#editor-copy').onclick=()=>copy($('#editor-json').value);
    $('#editor-apply').onclick=()=>apply($('#editor-json').value);
    $('#editor-import').onclick=()=>$('#editor-file').click();
    $('#editor-file').onchange=async e=>{const file=e.target.files[0];if(file){if(file.size>100000){status.textContent='关卡文件过大，请导入小于 100KB 的 JSON。';return;}const text=await file.text();if(!disposed)apply(text);}e.target.value='';};
    $('#editor-data').onclick=()=>$('#editor-dialog').showModal();$('#editor-close').onclick=()=>$('#editor-dialog').close();
    cleanups.push(()=>{disposed=true;playView?.dispose();editorArt?.destroy();});draw();write();if(validate())status.textContent=validate();
  }
  function initDifficulty() {
    const t=theme();
    const base={textStyle:{fontFamily:t.font,color:t.ink},grid:{left:45,right:20,top:25,bottom:35},tooltip:{trigger:'axis'},xAxis:{type:'category',axisLine:{lineStyle:{color:t.line}},axisTick:{show:false},axisLabel:{color:t.muted}},yAxis:{type:'value',axisLabel:{color:t.muted},splitLine:{lineStyle:{color:t.line}}}};
    if(matchMedia('(min-width: 901px) and (min-height: 501px)').matches){
      base.grid={left:12,right:18,top:42,bottom:12,containLabel:true};
      base.tooltip.confine=true;
      base.xAxis.axisLabel={color:t.muted,fontSize:13,margin:12,hideOverlap:true};
      base.yAxis.axisLabel={color:t.muted,fontSize:13,margin:10};
      base.yAxis.nameGap=18;
      base.yAxis.nameTextStyle={color:t.muted,fontSize:13,align:'left'};
    }
    const curve=drawChart('curve-chart',base);
    const curves={gentle:{data:[1,1.3,1.8,2.3,2.1,3.1,3.5,4.1,3.5,5.1,5.8,6.8],note:'教学 → 渐进 → 组合 → 巅峰。评分为设计示意。'},spike:{data:[1,1.5,6.8,7.4,7.8,8,8.1,8.3,8.4,8.5,8.6,8.8],note:'第 3 关过早陡升，应拆开难点，先教会规则。'},flat:{data:[1,1.2,1.2,1.3,1.2,1.3,1.2,1.3,1.3,1.2,1.3,1.3],note:'重复过多，增加新的顺序或机制关系。'}};
    const change=k=>{curve.setOption({xAxis:{data:Array.from({length:12},(_,i)=>i+1)},yAxis:{min:0,max:10,name:'相对设计难度'},series:[{type:'line',data:curves[k].data,smooth:false,symbolSize:7,lineStyle:{width:3,color:t.accent},itemStyle:{color:t.accent},areaStyle:{color:t['accent-soft'],opacity:.5}}]});$('#curve-note').textContent=curves[k].note;$$('[data-curve]').forEach(b=>{b.classList.toggle('selected',b.dataset.curve===k);b.setAttribute('aria-pressed',b.dataset.curve===k);});};
    $$('[data-curve]').forEach(b=>b.onclick=()=>change(b.dataset.curve));change('gentle');
    let state=null;
    const choose=(n,k)=>{let value=1n;for(let i=1;i<=k;i++)value=value*BigInt(n-i+1)/BigInt(i);return value;};
    const count=(n,k)=>choose(n,k)*BigInt(n-k);
    const update=()=>{
      const n=+$('#state-n').value,k=+$('#state-k').value;
      $('#state-n-out').textContent=n;$('#state-k-out').textContent=k;$('#state-bound').textContent=count(n,k).toLocaleString('en-US');
      state?.setOption({xAxis:{data:[1,2,3,4,5,6].map(i=>`${i} 个`)},yAxis:{name:'位置组合上界',axisLabel:{formatter:v=>v>=10000?(v/10000).toFixed(1)+'万':v,color:t.muted}},series:[{type:'bar',data:[1,2,3,4,5,6].map(i=>({value:Number(count(n,i)),itemStyle:{color:i===k?t.accent:t['accent-soft']}})),barMaxWidth:34}]});
    };
    $('#state-n').oninput=update;$('#state-k').oninput=update;update();
    $$('[data-difficulty]').forEach(b=>b.onclick=()=>{
      const curveMode=b.dataset.difficulty==='curve';
      $('#curve-panel').hidden=!curveMode;$('#state-panel').hidden=curveMode;
      $$('[data-difficulty]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b));});
      if(curveMode)curve.resize();
      else{if(!state){state=drawChart('state-chart',base);update();}state.resize();}
    });
    let disposed=false;cleanups.push(()=>{disposed=true;});
    $('#run-search').onclick=async()=>{
      const button=$('#run-search'),name=$('#search-level').value;button.disabled=true;$('#search-result').textContent='正在搜索……';
      const result=await Puzzles.solve(Puzzles.levels[name]);if(disposed)return;button.disabled=false;
      $('#search-result').textContent=result.kind==='solved'?`有解：${result.moves.length} 步，访问 ${result.visited.toLocaleString()} 个状态。`:result.kind==='unknown'?`访问 ${result.visited} 个状态，结论未知。`:`穷尽 ${result.visited} 个状态，无解。`;
    };
  }
  function initPolish() {
    const level=ProjectAssets.levels['06'];
    let enabled=saved.soundDemo!==false,playing=false,applying=false,timer,winTimer,controller;
    const music=TutorialAudio.createActionMusic({enabled,stage:6});
    const soundButton=$('#demo-sound'),replayButton=$('#demo-replay'),status=$('#sound-demo-status');
    const labels={extend:'伸长',retract:'回缩',push:'推动',blocked:'受阻',home:'回窝',victory:'通关',undo:'撤销',reset:'重置'};
    const feedback=kind=>{
      $$('[data-sound-event]').forEach(el=>el.classList.toggle('selected',el.dataset.soundEvent===kind));
      status.textContent=`刚才：${labels[kind]}${enabled?' · 声音跟着操作发生。':' · 音效已关闭，对比一下手感。'}`;
    };
    const stopReplay=(cancelVictory=true)=>{
      playing=false;clearTimeout(timer);controller?.abort();controller=null;
      if(cancelVictory){clearTimeout(winTimer);winTimer=null;}
      view.art?.release?.();
      replayButton.textContent='演示一遍';
    };
    const view=addView('sound-game',level,{originalInput:true,originalFeedback:true,soundEnabled:()=>enabled,onAction:action=>{
      if(playing&&!applying)stopReplay();
      clearTimeout(winTimer);winTimer=null;
      if(action.kind==='blocked'){
        if(!action.silent)music.feedback(140,.04);feedback('blocked');return;
      }
      if(action.kind==='reset'){music.reset(6);feedback('reset');return;}
      if(action.kind==='undo'){music.feedback(260);feedback('undo');return;}
      const before=action.before,after=action.after;
      const kind=after.paths[action.cat].length<before.paths[action.cat].length?'retract':
        JSON.stringify(after.crates)!==JSON.stringify(before.crates)?'push':'extend';
      music.step(kind,action.cat);feedback(kind);
      const arrived=after.paths.some((path,k)=>path.at(-1)===level.homes[k]&&before.paths[k].at(-1)!==level.homes[k]);
      if(arrived){music.home();feedback('home');}
      if(Puzzles.won(level,after)&&!Puzzles.won(level,before)){
        winTimer=setTimeout(()=>{winTimer=null;if(!view.disposed&&Puzzles.won(level,view.state)){view.art?.victory?.();music.victory();feedback('victory');}},matchMedia('(prefers-reduced-motion: reduce)').matches?320:560);
      }
    }});
    const unlock=()=>{if(playing&&!applying)stopReplay();music.unlock();};
    view.el.addEventListener('pointerdown',unlock,{capture:true,passive:true});
    view.el.addEventListener('keydown',unlock,{capture:true});
    soundButton.textContent=enabled?'音效：开':'音效：关';
    soundButton.setAttribute('aria-pressed',String(enabled));
    soundButton.onclick=()=>{
      enabled=!enabled;saved.soundDemo=enabled;persist();music.setEnabled(enabled);
      view.render();
      soundButton.textContent=enabled?'音效：开':'音效：关';
      soundButton.setAttribute('aria-pressed',String(enabled));
      if(enabled)music.feedback(440,.1);
      status.textContent=enabled?'音效已开启，直接试玩或演示一遍。':'音效已关闭，再试同样的操作对比手感。';
    };
    replayButton.onclick=async()=>{
      if(playing){stopReplay();music.stop();status.textContent='演示已停止，可以继续自己试玩。';return;}
      playing=true;replayButton.textContent='停止演示';controller=new AbortController();
      const current=controller;
      applying=true;view.reset();applying=false;
      if(enabled){
        try{await music.prepare(current.signal);}
        catch{if(current.signal.aborted)return;status.textContent='暂未开启音频，可以继续观看动作演示。';}
      }
      if(current.signal.aborted)return;
      const actions=[{k:0,dest:5,blocked:true},{k:0,dest:11},{k:0,dest:10},...level.solution];
      let index=0;
      const next=()=>{
        if(!playing||current.signal.aborted)return;
        const action=actions[index++];
        if(!action){stopReplay(false);return;}
        applying=true;view.active=action.k;const ok=view.step(action.dest);applying=false;
        if(!ok&&!action.blocked){stopReplay();return;}
        timer=setTimeout(next,480);
      };
      next();
    };
    const onVisibility=()=>{if(document.hidden){stopReplay();view.stopRetract();music.stop();}};
    const onBlur=()=>{stopReplay();view.stopRetract();music.stop();};
    document.addEventListener('visibilitychange',onVisibility);
    window.addEventListener('blur',onBlur);
    cleanups.push(()=>{stopReplay();music.dispose();document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('blur',onBlur);});
  }
  function initFinish() {
    const update=()=>{const count=$$('#finish-list input:checked').length;$('#finish-result').textContent=count===5?'保留这个作品，继续做下一关。':`已完成 ${count} / 5 项`;};
    $$('[data-check]').forEach(c=>{c.checked=!!saved.checks[c.dataset.check];c.onchange=()=>{saved.checks[c.dataset.check]=c.checked;persist();update();};});update();
    $('#copy-feedback').onclick=()=>copy($('#feedback-template').textContent);
    $('#download-feedback').onclick=()=>download($('#feedback-template').textContent,'试玩反馈表.txt');
  }
  window.addEventListener('resize',()=>charts.forEach(c=>c.resize()));
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.target.closest('input,select,textarea,button,video,.puzzle-board')||$('#editor-dialog')?.open)return;
    if(['ArrowRight','PageDown'].includes(e.key)&&chapter<lastChapter){e.preventDefault();$('#next').click();}
    if(['ArrowLeft','PageUp'].includes(e.key)&&(chapter>0||location.hash==='#0-book')){e.preventDefault();$('#previous').click();}
  });
  window.addEventListener('hashchange',()=>show(true));
  show();
})();

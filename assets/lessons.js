window.Lessons=(()=>{
  const titles=['什么是逻辑解谜','为什么从逻辑解谜开始','经典逻辑解谜元题型','AI Agent 做游戏','做一个数连原型','增加趣味','加入推箱子','增加更多机制','做一个关卡编辑器','难度曲线与状态空间','更多的话'];
  titles.splice(3,0,'独立游戏案例 · 14种扫雷变体','独立游戏案例 · 沉星之序');
  titles.unshift('一些常见的游戏类别');
  titles.splice(13,0,'继续打磨细节');
  titles.splice(14,0,'部署与发布');
  titles.push('参考文献与推荐资料');
  titles.unshift('游戏行业分工');
  titles.push('课后跟练与反馈');
  const chapterHeading=(n,title,text,author='')=>`<div class="chapter-heading"><div class="eyebrow">CHAPTER ${String(n).padStart(2,'0')} / ${titles.length}</div><h1>${title}</h1>${author?`<p class="case-author">作者：${author}</p>`:''}<p class="lede">${text}</p></div>`;
  const heading=(n,title,text,renumber=true,author='')=>chapterHeading(n===11?titles.indexOf('更多的话')+1:n===0?0:(renumber&&n>=4?n+2:n)+2,title,text,author);
  const points=items=>`<div class="points">${items.map(([title,text])=>`<div><h3>${title}</h3><p>${text}</p></div>`).join('')}</div>`;
  const card=(n,title,text)=>`<article class="card"><span class="big-number">${n}</span><h3>${title}</h3><p>${text}</p></article>`;
  const agentTool=(type,name,text,image,width,height,url)=>`<article class="card agent-tool"><span class="agent-tool-type">${type}</span><h3>${name}</h3><a class="agent-screenshot" href="assets/agent-tools/${image}" target="_blank" rel="noopener" aria-label="查看${name}完整界面截图"><img src="assets/agent-tools/${image}" alt="${name}官方界面截图" width="${width}" height="${height}"></a><p>${text}</p><a href="${url}" target="_blank" rel="noopener">了解${name==='TRAE'?' TRAE':name} ↗</a></article>`;
  const pick=(id,ids)=>`<label class="level-picker">原版关卡 <select id="${id}">${ids.map(n=>`<option value="${n}">${n} · ${ProjectAssets.levels[n].title}</option>`).join('')}</select></label>`;
  const islandPuzzle={
    options:[{id:'A',label:'只有 A',truth:[true,false,false]},{id:'B',label:'只有 C',truth:[false,false,true]},{id:'C',label:'A 和 B',truth:[true,true,false]},{id:'D',label:'只有 B',truth:[false,true,false]}],
    evaluate([a,b,c]){return [!b,!c,!a&&!b];}
  };
  const prompts={
    deployTrae:'使用「一键部署」插件，部署这个小游戏，并给我访问链接。',
    installSpace:'请从以下地址下载互动空间 Skill 进行安装及创作引导：https://lf3-developer-sign.bytemastatic.com/mgplatform/uploads/interaction-space-skills/20261124-e57ee7363c0ebb37/interactive-space.zip?lk3s=280c9438&x-expires=2111118122&x-signature=8U5ejR2nQPnzJtDQmIgLc2fZsBY%3D',
    authorizeSpace:'帮我完成mcp配置和授权',
    previewSpace:'上传并获取体验二维码',
    numberLevel:`做一个 5×5 的数连游戏，按照数连的规则，相同数字相连并且需要铺满盘面，需要验证有解。使用网页实现，需要验证可以通关。需要提供撤销、重试、提示功能。需要适配网页端和移动端。`,
    agent:`做一个可离线打开的逻辑解谜小游戏。先完成数连原型：5×5 棋盘、两对数字、必须铺满所有可走格；正交连接，不能交叉或经过其他端点。支持拖动、点击、键盘、重置与撤销。
先定义 level、state、move 和 won，再实现界面。输入和求解器共用规则。实际打开网页，回放正确解，检查非法动作、撤销和快速拖动。交付 HTML 和验证结果。`,
    prototype:`以原版第05关“午后挤一挤”做一个 5×5 数连原型，四对数字，必须填满25格。
starts:[0,3,11,18]；homes:[10,24,21,22]；walkable:0到24全部格子。
同号相连、只能正交、不能交叉、不能穿过其他端点；回走会截短路径。
用路径数组保存状态；move 纯函数返回新状态或错误原因。支持拖动、键盘、撤销和重置。
正确解：第一条 0→1→2→7→6→5→10；第二条 3→4→9→8→13→14→19→24；第三条 11→12→17→16→15→20→21；第四条 18→23→22。提供离线 HTML。`,
    cats:`保留原版第05关“午后挤一挤”的数连关卡和规则，把四对数字变成奶糖、芝麻、桃桃、芋泥与各自的猫窝。身体占住走过的格子，沿身体回走会回缩，必须回窝并铺满盘面。采用本项目 cat-art.js、board-paper.js 的原版美术。增加“对比数字原型”按钮，数字 / 猫视图切换不能改变路径。`,
    boxes:`在伸长猫中加入推箱子，采用本项目真实关卡和美术。箱子一次只能推一只，不能拉、不能推到墙、猫身、箱子或猫窝。按原关卡的归属限制由同色猫推动。先整体验证，再提交动作。回缩不拉箱子，撤销恢复猫身和箱子。回窝并铺满箱子之外的地板。`,
    editor:`为游戏做离线关卡编辑器。采用项目原版美术，以第02关“去上面逛逛”为示例，支持地板、墙、猫头、猫窝、通用箱、开关和门。关卡与试玩状态分开。支持 JSON 导入导出、独立 HTML 导出、求解验证。搜索区分有解、穷尽无解、预算耗尽未知。`
  };
  const content=[
    ()=>`<div class="logic-page">${heading(1,'什么是逻辑解谜','通过已知条件、规则和线索，运用演绎、排除与归纳得出答案的解谜游戏。')}<div class="logic-page-main">${PuzzleExamples.render()}<section class="mini-lab key-logic islander-puzzle"><span class="logic-practice-label">动手推理</span><h2>三个人，谁说真话？</h2><p class="key-rule island-story"><span>A 说：「B 是说谎者。」</span><span>B 说：「C 是说谎者。」</span><span>C 说：「A 和 B 都是说谎者。」</span></p><div class="boxes">${islandPuzzle.options.map(({id,label})=>`<button class="key-box" data-island-option="${id}" aria-pressed="false"><strong class="option-letter">${id}</strong><span class="option-text">${label}</span></button>`).join('')}</div><div class="key-footer"><p id="key-result" class="check-result" role="status" aria-live="polite">选择答案，检查三人的话是否自洽。</p><button id="key-hint" class="text-button">提示</button><button id="key-reset" class="text-button">重来</button></div></section></div><div class="logic-basics">${points([['状态','棋盘现在是什么样？'],['动作','玩家可以改变什么？'],['目标','怎样才算完成？']])}</div></div>`,
()=>`${heading(2,'为什么推荐从逻辑解谜开始？','小原型，也能练完整的游戏制作过程。')}<div class="reasons-slide"><div class="grid-three vertical">${card('01','美术门槛低','使用纸笔就能画出玩法。')}${card('02','规则容易描述，也容易检查','动作是否合法，胜利是否成立。')}${card('03','小而完整','一关就能开始、试错、通关。')}</div></div>`,
    ()=>`${heading(3,'经典的逻辑解谜元题型','先理解规则骨架，再创造自己的变化。')}<div class="segmented" id="classic-tabs"><button data-classic="soko" class="selected">推箱子</button><button data-classic="mines">无猜扫雷</button><button data-classic="number">数连</button><button data-classic="loop">数回</button><button data-classic="more">更多</button></div><div id="classic-content" class="slide-lab"></div>`,
    ()=>`${heading(4,'用 AI Agent 做游戏','你决定体验，Agent 实现并验证。')}<div class="segmented" id="agent-tabs"><button data-agent-panel="intro" aria-controls="agent-intro" aria-pressed="true" class="selected">1 · AI Agent 与工具</button><button data-agent-panel="workflow" aria-controls="agent-workflow" aria-pressed="false">2 · 制作流程</button></div><div class="agent-sections"><section id="agent-intro" class="agent-intro"><div class="agent-definition"><h2>什么是 AI Agent？</h2><p>能理解目标、拆解任务、调用工具，并根据结果继续推进工作的 AI。</p></div><div class="agent-loop" aria-label="AI Agent 工作过程"><span>理解目标</span><i aria-hidden="true">→</i><span>拆解任务</span><i aria-hidden="true">→</i><span>调用工具</span><i aria-hidden="true">→</i><span>检查结果</span></div><div class="agent-tools">${agentTool('AI 开发工具','TRAE','理解项目、编写代码、运行程序，协助排查与验证。','trae.webp',2048,1280,'https://www.trae.cn/')}${agentTool('生产力 Agent','豆包工作','查资料、写方案、处理文件，也能搭建网页与应用。','doubao-work.png',1920,1080,'https://www.doubao.com/work')}</div></section><section id="agent-workflow" class="slide-columns agent-workflow" hidden><div>${points([['目标','写清玩家最终能做什么。'],['边界','一个规则、一个关卡，先做完。'],['验收','实际操作、通关、检查撤销。']])}</div><div class="card agent-card"><div class="step-flow" id="agent-steps"><span>需求</span><span>规划</span><span>实现</span><span>验证</span><span>交付</span></div><h2 id="agent-title">明确需求</h2><p id="agent-log"></p><div class="actions"><button class="button" id="agent-next">下一步 →</button><button class="button secondary" id="agent-reset">重看</button></div><span class="small muted">工作流演示，不连接 AI</span></div></section></div>`,
()=>`${heading(5,'做一个数连原型','同号连通，还要填满全部可走格。')}<div class="experiment prototype-experiment"><div><div id="number-game"></div></div><div class="prototype-notes"><article class="card mvp-card"><h2>MVP <span>最小可行性 demo</span></h2><p>用最少的功能做出可试玩的版本，先验证核心玩法是否成立。</p></article><article class="card prototype-prompt-card"><h3>创建数连关卡的提示词</h3><p class="prototype-prompt">${prompts.numberLevel}</p><div class="actions"><button class="button secondary" data-copy-prompt="numberLevel">复制提示词</button></div></article></div></div>`,
    ()=>`${heading(6,'从 Klotski 到华容道','规则不变，为滑块加上人物与故事。')}<div class="segmented" id="flavor-tabs"><button data-flavor="sliding" class="selected" aria-pressed="true" aria-controls="sliding-flavor">1 · 华容道</button><button data-flavor="rush" aria-pressed="false" aria-controls="rush-flavor">2 · Rush Hour</button><button data-flavor="murdoku" aria-pressed="false" aria-controls="murdoku-flavor">3 · 数独杀</button><button data-flavor="cats" aria-pressed="false" aria-controls="cat-flavor">4 · 伸长猫</button></div><div class="flavor-pages"><section id="sliding-flavor" class="experiment sliding-flavor"><div class="sliding-comparison"><figure><h2>Klotski</h2><div class="sliding-art">${PuzzleExamples.sliding(false)}</div><figcaption>几何滑块 · 移出目标块</figcaption></figure><span class="sliding-arrow" aria-hidden="true">→</span><figure><h2>华容道</h2><div class="sliding-art"><img class="sliding-photo" src="assets/case-studies/huarongdao.jpg" alt="真实木质华容道实物照片：经典横刀立马布局，曹操大方块居中，关羽横置，张飞、赵云、马超、黄忠分列两侧，四名卒在下方，底部为出口" width="1280" height="1707"></div><figcaption>三国人物 · 帮曹操脱身</figcaption></figure></div><div class="demo-notes">${points([['规则保留','上下左右滑动，不重叠、不旋转。'],['角色替换','大方块变成曹操，其他滑块变成武将与兵。'],['目标有了故事','“把目标块移出”变成“帮曹操脱身”。']])}<p class="callout">同一套规则，用角色与故事增加趣味。</p></div></section><section id="rush-flavor" class="experiment rush-flavor" hidden><figure class="rush-photo"><img src="assets/case-studies/rush-hour.jpg" alt="Rush Hour 实物照片：车辆棋盘、红色目标车和难度卡片" width="3522" height="2197"></figure><div class="demo-notes">${points([['滑块变成车辆','用汽车和卡车占格，把移动方块变成疏通堵车。'],['朝向决定移动','横车只能左右，竖车只能上下，车辆不能转向。'],['目标更直观','挪开挡路车辆，让红色小车驶出出口。']])}<p class="callout">让造型解释规则，让目标贴近生活。</p></div></section><section id="murdoku-flavor" class="experiment murdoku-flavor" hidden><figure class="murdoku-photo"><a href="assets/case-studies/murdoku-original.png" target="_blank" rel="noopener" aria-label="查看 Murdoku 官方完整图片"><img src="assets/case-studies/murdoku-original.png" alt="Murdoku 官网原图：人物肖像和棋子置于浴室、客房、餐厅、主卧与客厅组成的案发现场网格" width="1313" height="1280"></a><figcaption>Murdoku · Manuel Garand<br><a href="https://murdoku.com/" target="_blank" rel="noopener">原作官网 ↗</a></figcaption></figure><div class="demo-notes">${points([['保留排除推理','每行、每列各放一人，结合线索确定位置。'],['棋盘变成案发现场','人物、房间与家具，让抽象格子有了故事。'],['解题变成破案','逐条排除不可能的位置，还原案发现场。']])}<p class="callout">用人物、场景与悬念，让逻辑推理更有代入感。</p></div></section><section id="cat-flavor" class="experiment" hidden><div><div id="cat-game"></div></div><div class="demo-notes">${points([['四种颜色变成四种猫','两个点变成猫头和猫窝。'],['猫猫可以伸长','身体占格，回走会收回。'],['回窝，还要铺满','切换数字视图，状态保持一致。']])}<div class="actions"><button class="button secondary" id="compare-cat" aria-pressed="false">对比数字原型</button></div></div></section></div>`,
    ()=>`${heading(7,'加入推箱子的机制','一次推动，同时改变猫的位置与路线。')}<div class="experiment"><div>${pick('push-level',['06','07','08','10'])}<div id="push-game"></div></div><div class="demo-notes">${points([['先检查，再一起移动','猫和箱子的新位置都合法才提交。'],['只能推，不能拉','原关卡的颜色与归属限制保持。'],['回缩 ≠ 撤销','回缩不拉箱子；撤销恢复全部状态。']])}<p class="callout">目标：猫猫回窝，铺满箱子之外的地板。</p></div></div>`,
    ()=>`${heading(8,'增加更多机制','一次加一个规则，先教学，再组合。')}<div class="segmented" id="mechanism-tabs"><button data-mechanism="gate" class="selected">开关与门</button><button data-mechanism="mirror">黑白镜像</button></div><div id="gate-panel" class="experiment"><div>${pick('gate-level',['12','13','14'])}<div id="gate-game"></div></div><div class="demo-notes">${points([['持续受压，门才打开','猫身或纸箱都能压住开关。'],['穿门后不能松开','门内有猫身时，先退出或换箱接班。'],['把顺序变成谜题','谁压开关？谁先过门？']])}</div></div><div id="mirror-panel" class="experiment" hidden><div><p class="level-picker">原版 16 · 跟着我一起伸</p><div id="mirror-game"></div></div><div class="demo-notes">${points([['黑白猫共享一次输入','左右镜像，上下同向。'],['两边整体验证','一边被挡住，两只都停。'],['仍然必须铺满','箱子、猫身与回缩一起影响路线。']])}</div></div>`,
    ()=>`${heading(9,'做一个关卡编辑器','画一关 → 试玩 → 验证 → 导出。')}<div class="editor-top"><label>棋盘 <select id="editor-size"><option value="4">4×4</option><option value="5" selected>5×5</option></select></label><span class="pill">必须铺满</span><span id="editor-mode" class="pill">编辑模式</span><button class="button secondary" id="editor-data">关卡数据</button></div><div class="editor-layout"><div><div id="editor-board"></div><div id="editor-play" hidden></div></div><div class="editor-options"><h3>选画笔，点格子</h3><div class="tools" id="editor-tools"><button data-tool="floor" class="selected">地板</button><button data-tool="wall">木箱墙</button><button data-tool="start">猫头</button><button data-tool="home">猫窝</button><button data-tool="crate">通用箱</button><button data-tool="plate">开关</button><button data-tool="door">门</button><button data-tool="erase">擦除</button></div><div class="actions"><button class="button" id="editor-test">试玩</button><button class="button secondary" id="editor-validate">验证</button><button class="button secondary" id="editor-reset">恢复原关</button></div><p class="status" id="editor-status" role="status">示例：原版 02「去上面逛逛」</p></div></div><dialog id="editor-dialog"><div class="dialog-heading"><h3>关卡数据</h3><button class="text-button" id="editor-close" aria-label="关闭">×</button></div><div class="actions"><button class="button" id="editor-export-html">导出 HTML</button><button class="button secondary" id="editor-export-json">导出 JSON</button><button class="button secondary" id="editor-import">导入 JSON</button><input id="editor-file" type="file" accept=".json,application/json" hidden></div><textarea id="editor-json" aria-label="关卡 JSON"></textarea><div class="actions"><button class="button secondary" id="editor-apply">应用 JSON</button><button class="button secondary" id="editor-copy">复制</button></div></dialog>`,
    ()=>`${heading(10,'难度曲线与状态空间','可能状态多，不等于玩家觉得难。')}<div class="segmented" id="difficulty-tabs"><button data-difficulty="curve" class="selected">难度曲线</button><button data-difficulty="state">状态空间</button></div><div id="curve-panel" class="slide-columns"><div>${points([['教学','让玩家先发现一个机制。'],['渐进与组合','变布局，再让规则相互影响。'],['巅峰','考验已有理解，不突然换规则。']])}</div><div class="card chart-card"><div class="segmented" id="curve-tabs"><button data-curve="gentle" class="selected">渐进</button><button data-curve="spike">陡升</button><button data-curve="flat">重复</button></div><h3>难度曲线 · 设计示意</h3><div id="curve-chart" class="chart" role="img" aria-label="难度曲线示意"></div><p id="curve-note" class="small muted"></p></div></div><div id="state-panel" class="slide-columns" hidden><div><div class="control-row"><label>可走格 N <input id="state-n" type="range" min="8" max="36" value="16"><output id="state-n-out">16</output></label><label>箱子 k <input id="state-k" type="range" min="1" max="6" value="2"><output id="state-k-out">2</output></label></div><div id="state-bound" class="metric"></div><p class="small">普通推箱子位置上界：<br>C(N,k) × (N−k)</p><p class="small muted">不等于实际可达状态。<br>伸长猫还要保存整条身体路径。</p><div class="control-row"><select id="search-level"><option value="number">数连</option><option value="cat">伸长猫</option><option value="push">推箱子</option><option value="gate">开关门</option><option value="mirror">镜像</option></select><button class="button" id="run-search">真实搜索</button></div><p id="search-result" class="status" role="status">上限 25,000 个状态；超出只能说未知。</p></div><div class="card chart-card"><h3>箱子数量与位置组合上界</h3><div id="state-chart" class="chart" role="img" aria-label="位置组合上界"></div><div><a class="case-source" href="https://www.bilibili.com/video/BV1daKizZEa8/?spm_id_from=333.337.search-card.all.click&amp;vd_source=a37933b75a19abd6fb410eac7ddeee84" target="_blank" rel="noopener">观看状态空间相关视频 ↗</a><br><a class="case-source" href="https://www.bilibili.com/video/BV1JAnd63Ec7" target="_blank" rel="noopener">观看《挪车里的数学宇宙》 ↗</a></div></div></div>`,
    ()=>`${heading(11,'更多的话','做游戏是一项技能，会随着实践越来越强。')}<div class="finish-slide"><div class="grid-two">${card('01','先完成，再完美','先留下一个可以玩的版本。')}${card('02','打动自己','把让你想再玩一次的瞬间做好。')}${card('03','找更多的人玩','观察卡在哪里，收集真实反馈。')}${card('04','持续实践','下一次，把一件事做得更好。')}</div><div class="card finish-card"><h3>把第一款游戏做完</h3><div class="checklist" id="finish-list"><label><input type="checkbox" data-check="prototype"> 原型能操作、能通关</label><label><input type="checkbox" data-check="own-level"> 做了自己的关卡</label><label><input type="checkbox" data-check="export"> 导出后重新打开过</label><label><input type="checkbox" data-check="playtest"> 请别人试玩并记录反馈</label><label><input type="checkbox" data-check="iterate"> 挑一个问题准备改进</label></div><p id="finish-result" class="small muted"></p><div class="actions"><button class="button secondary" id="copy-feedback">复制反馈表</button><button class="button secondary" id="download-feedback">下载反馈表</button></div><pre id="feedback-template" hidden>试玩反馈
关卡 / 设备：
1. 你觉得目标是什么？
2. 在哪一步停住？想做什么？
3. 哪个瞬间有意思？
4. 只改一件事，希望改什么？</pre></div></div>`
  ];
  const caseStudy=(n,title,lede,image,alt,items,takeaway,url,author)=>`${heading(n,title,lede,false,author)}<div class="case-study"><figure class="case-visual"><img src="assets/case-studies/${image}" alt="${alt}" width="1920" height="1080"><figcaption>游戏实机截图 · Steam 官方商店</figcaption></figure><div class="case-notes">${points(items)}<p class="callout">${takeaway}</p><a class="case-source" href="${url}" target="_blank" rel="noopener">查看游戏 ↗</a></div></div>`;
  content.splice(3,0,
    ()=>caseStudy(4,'14种扫雷变体','经典扫雷，也能长出一整套新逻辑。','minesweeper-variant.jpg','14种扫雷变体官方截图：误差规则下，所有线索比真实值大 1 或小 1',[
      ['经典骨架','根据数字线索，推理哪些格子有雷。'],
      ['改编方式','例如“误差”：所有数字都比真实值大 1 或小 1。'],
      ['值得学习','14 种变体；每关都能靠逻辑完成，无需猜测。']
    ],'设计启发：改变一条规则，就可能改变整套推理。','https://store.steampowered.com/app/1865060/?l=schinese','Alith Games / Artless Games'),
    ()=>caseStudy(5,'沉星之序','从推箱子等网格解谜出发，让规则相互碰撞。','sinking-star-islands.jpg','沉星之序实机截图：水上岛屿、角色、箱子、石块与机关',[
      ['经典骨架','在网格中移动、推动，规划行动顺序。'],
      ['改编方式','不同角色拥有不同能力；四个世界的机制逐渐交汇。'],
      ['值得学习','先理解各自的规则，再探索组合后的新可能。']
    ],'设计启发：规则之间的相互作用，也能成为新谜题。','https://store.steampowered.com/app/499170/?l=schinese','Jonathan Blow（乔纳森·布洛） / Thekla, Inc.')
  );
  const genres=[
    ['动作（ACT）','连招、闪避与格挡，强调战斗手感。','《战神》','M24 5 11 22h10l-3 13 15-18H23Z'],
    ['冒险','探索世界，发现线索与故事。','《塞尔达传说》','M20 3a17 17 0 1 0 0 34 17 17 0 1 0 0-34M26 13l-4 10-9 4 4-10Z'],
    ['角色扮演','扮演角色，成长并推动剧情。','《最终幻想》','M20 4 6 10v10q0 10 14 16 14-6 14-16V10ZM20 12v15M13 20h14'],
    ['策略','规划资源与行动，做出取舍。','《文明》','M6 6h28v28H6ZM6 15h28M6 25h28M15 6v28M25 6v28'],
    ['模拟经营','建设、管理，体验系统运转。','《星露谷物语》','M5 35V18h10v17M15 35V6h12v29M27 35V14h8v21M2 35h36M19 12h4M19 19h4M19 26h4'],
    ['解谜','观察条件，理解规则并推理。','《推箱子》','M7 8h26v24H7ZM7 20h26M20 8v24M12 13h3M25 25h3'],
    ['竞速','驾驶、超越，争取更快到达。','《马力欧赛车》','M8 36V5M8 6h24v17H8M16 6v17M24 6v17M8 14h24'],
    ['音乐节奏','跟随节拍，完成对应操作。','《节奏天国》','M15 28V9l18-4v19M15 15l18-4M15 28c0-5-10-5-10 0s10 5 10 0M33 24c0-5-10-5-10 0s10 5 10 0'],
    ['Roguelike','随机地图、资源取舍与永久死亡。','《以撒的结合》','M9 10a14 14 0 1 1-3 14M3 5v10h10M17 15h6v6h-6Z'],
    ['增量','积累产出、购买升级，让收益增长。','《Cookie Clicker》','M5 34h30M7 28v-6h7v6M18 28V15h7v13M29 28V7h7v21'],
    ['文游','通过文字、对话与选择推进故事。','《生命线》','M6 6h28v23H16l-8 7v-7H6ZM12 13h16M12 20h10'],
    ['平台跳跃','跳跃、攀爬与躲避，考验移动精度。','《蔚蓝》','M3 33h11M16 24h10M28 14h9M8 26V13q0-5 5-5h7M16 4l5 4-5 4'],
    ['牌库构筑','收集卡牌、调整牌组，组合策略。','《杀戮尖塔》','M7 11h20v24H7ZM13 5h20v24M17 18l5 5-5 5-5-5Z'],
    ['塔防','布置防线与单位，抵挡敌人进攻。','《植物大战僵尸》','M9 35V15H6V6h7v5h5V6h7v5h5V6h5v9h-3v20ZM17 35V24h7v11'],
    ['沙盒生存','采集、建造与生存，自定目标。','《我的世界》','M20 4 5 12v17l15 8 15-8V12ZM5 12l15 8 15-8M20 20v17'],
    ['射击','瞄准、射击与走位，争夺战场优势。','《DOOM》','M20 7a13 13 0 1 0 0 26 13 13 0 1 0 0-26M20 1v11M20 28v11M1 20h11M28 20h11M20 17v6M17 20h6']
  ];
  const genreCard=([name,text,example,path])=>`<article class="card genre-card"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="${path}"/></svg><h3 class="genre-name">${name}<span class="genre-example">${example}</span></h3><p>${text}</p></article>`;
  const genreGroup=items=>`<section class="genre-group"><div class="genre-grid">${items.map(genreCard).join('')}</div></section>`;
  content.unshift(()=>`${chapterHeading(2,'一些常见的游戏类别','先认识不同的玩法，再选择适合自己的起点。')}<div class="genre-page">${genreGroup(genres.slice(0,8))}${genreGroup(genres.slice(8))}<p class="genre-note">类别可交叉：同一游戏能拥有多个类型与机制标签。</p></div>`);
  content.splice(13,0,()=>`${chapterHeading(15,'继续打磨细节','给每次操作一点回应，让规则变得有手感。')}
    <div class="experiment polish-experiment">
      <div class="sound-demo">
        <div class="sound-demo-controls">
          <button id="demo-sound" class="button secondary" aria-pressed="true">音效：开</button>
          <button id="demo-replay" class="button">演示一遍</button>
        </div>
        <div id="sound-game"></div>
      </div>
      <div class="demo-notes polish-notes">
        ${points([['声音跟着动作','伸长、回缩、推动、回窝，听得出不同。'],['反馈要及时','操作发生后再回应，受阻也有明确提示。'],['适度，也能关闭','短音效、轻音量；开关对比前后的手感。']])}
        <div class="sound-events" aria-label="音效反馈">
          <span data-sound-event="extend">伸长</span><span data-sound-event="retract">回缩</span>
          <span data-sound-event="push">推动</span><span data-sound-event="blocked">受阻</span>
          <span data-sound-event="home">回窝</span><span data-sound-event="victory">通关</span>
        </div>
        <p id="sound-demo-status" class="callout" aria-live="polite">点击「演示一遍」，或直接拖动猫猫试试。</p>
      </div>
    </div><a class="button polish-game-link" href="https://www.bilibili.com/toy/stretchycats/index.html" target="_blank" rel="noopener">体验完整游戏</a>`);
  content.splice(14,0,()=>`${chapterHeading(16,'部署与发布','把小游戏部署成网页，或发布到抖音互动空间。')}
    <section class="card publish-trae" aria-labelledby="publish-trae-title">
      <div class="publish-trae-copy"><div class="publish-step-heading"><h2 id="publish-trae-title">TRAE 一键部署</h2><button class="button secondary publish-copy" data-copy-prompt="deployTrae">复制部署指令</button></div><p>插件市场 → 搜索「一键部署」→ 安装后点击「使用」</p><blockquote>${prompts.deployTrae}</blockquote></div>
      <a class="publish-trae-image" href="assets/agent-tools/trae-one-click-deploy.png" target="_blank" rel="noopener" aria-label="查看 TRAE 一键部署插件截图"><img src="assets/agent-tools/trae-one-click-deploy.png" alt="TRAE 插件市场中搜索一键部署，并点击使用" width="1848" height="764"></a>
    </section>
    <h2 class="publish-section-title">抖音互动空间</h2>
    <div class="publish-steps">
      <article class="card publish-step publish-install"><span class="big-number">01</span><div><div class="publish-step-heading"><h2>安装 Skill<span class="publish-install-subtitle">，开始创作</span></h2><button class="button secondary publish-copy" data-copy-prompt="installSpace">复制安装指令</button></div><p>复制指令发给 Agent，安装后描述玩法。</p><textarea class="publish-install-command" readonly rows="3" aria-label="互动空间 Skill 完整安装指令" spellcheck="false">${prompts.installSpace.replaceAll('&','&amp;')}</textarea></div></article>
      <article class="card publish-step"><span class="big-number">02</span><div><div class="publish-step-heading"><h2>配置与授权</h2><button class="button secondary publish-copy" data-copy-prompt="authorizeSpace">复制</button></div><blockquote>帮我完成mcp配置和授权</blockquote><p>在授权页面点击确认。</p></div></article>
      <article class="card publish-step"><span class="big-number">03</span><div><div class="publish-step-heading"><h2>上传，扫码试玩</h2><button class="button secondary publish-copy" data-copy-prompt="previewSpace">复制</button></div><blockquote>上传并获取体验二维码</blockquote><p>用抖音扫码试玩，录屏反馈问题，再让 Agent 调整。</p></div></article>
      <article class="card publish-step"><span class="big-number">04</span><div><h2>提交审核，发布作品</h2><p>在作品管理中核对信息并提交审核。审核通过后，即可在抖音发布。</p></div></article>
    </div>
    <div class="publish-bottom"><p class="publish-ready"><strong>发布前准备</strong><span>离线 ZIP ≤ 8 MB · 根目录 index.html · 300 × 300 图标</span></p><div class="publish-links"><a class="button secondary" href="https://bytedance.larkoffice.com/wiki/IoDqwLUjeiLyEYkX5z3cKBAyncc" target="_blank" rel="noopener">打开创作指南 ↗</a><a class="button" href="https://creator.douyin.com/creator-micro/hamlet_world/projects?tab=interaction" target="_blank" rel="noopener">进入作品管理 ↗</a></div></div>`);
  const referenceItem=(title,author,url='')=>url?`<a class="reference-item" href="${url.replaceAll('&','&amp;')}" target="_blank" rel="noopener noreferrer"><strong class="reference-title">${title}</strong>${author?`<span class="reference-author">${author}</span>`:''}<span class="reference-arrow" aria-hidden="true">↗</span></a>`:`<div class="reference-item"><strong class="reference-title">${title}</strong><span class="reference-author">${author}</span></div>`;
  content.push(()=>`${chapterHeading(18,'参考文献与推荐资料','游戏、视频、书籍与文章，继续探索解谜与游戏设计。')}
    <div class="references-grid">
      <section class="card references-section" aria-labelledby="reference-games"><h2 id="reference-games">游戏</h2>
        ${referenceItem('猫是液体','分形噪波','https://www.bilibili.com/toy/stretchycats/index.html')}
        ${referenceItem('14种扫雷变体','Alith Games / Artless Games','https://store.steampowered.com/app/1865060/?l=schinese')}
        ${referenceItem('沉星之序','Jonathan Blow / Thekla, Inc.','https://store.steampowered.com/app/499170/?l=schinese')}
        ${referenceItem('Nikoli 经典逻辑谜题','Nikoli','https://www.nikoli.co.jp/en/puzzles/')}
      </section>
      <section class="card references-section" aria-labelledby="reference-videos"><h2 id="reference-videos">视频</h2>
        ${referenceItem('挪车里的数学宇宙【分形噪波实验室】搜索算法·状态空间·图论·群论','分形噪波','https://www.bilibili.com/video/BV1JAnd63Ec7')}
        ${referenceItem('【聊聊解谜游戏】谜题难度怎么量化？试试从状态空间入手','agoo自己做游戏','https://www.bilibili.com/video/BV1daKizZEa8/?spm_id_from=333.337.search-card.all.click&vd_source=a37933b75a19abd6fb410eac7ddeee84')}
      </section>
      <section class="card references-section" aria-labelledby="reference-books"><h2 id="reference-books">书籍与文章</h2>
        ${referenceItem('游戏设计艺术','Jesse Schell（杰西·谢尔）')}
        ${referenceItem('诗篇46的秘密','Brian Moriarty','https://www.gcores.com/articles/97444')}
      </section>
    </div>`);
  content.push(()=>`${chapterHeading(19,'课后跟练与反馈','提交课后问卷与跟练，查看证书规则和课程资料。')}
    <div class="course-followup">
      <div class="course-resources">
        <section class="card course-resource" aria-labelledby="course-feedback-title">
          <span class="course-label">课后提交</span><h2 id="course-feedback-title">课后跟练与反馈</h2>
          <a class="button" href="https://bytedance.larkoffice.com/share/base/form/shrcnMJ1FHNd8UKxYM4cYBMJsod" target="_blank" rel="noopener noreferrer">填写课后问卷 ↗</a>
        </section>
        <section class="card course-resource" aria-labelledby="course-library-title">
          <span class="course-label">继续学习</span><h2 id="course-library-title">课程资料知识库</h2>
          <a class="button secondary" href="https://bytedance.larkoffice.com/wiki/YOE3wLBAHiW74PkXRTpcKJlznQf" target="_blank" rel="noopener noreferrer">打开课程资料 ↗</a>
        </section>
      </div>
      <section class="course-certificates" aria-labelledby="course-certificates-title">
        <h2 id="course-certificates-title">打卡 / 证书规则</h2>
        <div class="course-certificate"><h3>电子结课证书</h3><p>完成六次课的问卷提交，即可获得电子结课证书。</p></div>
        <div class="course-certificate"><h3>实体证书</h3><p>在六次课问卷中的「随堂练习 / 打卡跟练」里，二选一完成提交，即可获得实体证书。</p></div>
      </section>
    </div>`);
  const overview=()=>heading(0,'从0开始做游戏','理解规则 → 做出原型 → 完成自己的解谜游戏。');
  const overviewBook=()=>`${chapterHeading(0,'游戏设计艺术','Jesse Schell（杰西·谢尔）')}<div class="book-quote-layout"><figure class="overview-book"><img src="assets/books/art-of-game-design-third-edition.jpg" alt="《游戏设计艺术》第3版真实书籍封面" width="800" height="800"><figcaption>第3版 · 电子工业出版社</figcaption></figure><blockquote class="book-quote"><p>工作和游戏，<br>等同于奴役和自由。</p></blockquote></div>`;
  const genreVideos={
    '2-cookie-clicker':{title:'Cookie Clicker',description:'增量与放置：点击饼干，购买生产设施，让产出不断增长。',file:'cookie-clicker',source:'https://store.steampowered.com/app/1454400/'},
    '2-vampire-survivors':{title:'吸血鬼幸存者',description:'Roguelite：自动攻击、拾取经验、升级搭配，形成一局中的构筑。',file:'vampire-survivors',source:'https://store.steampowered.com/app/1794680/'}
  };
  const genreVideo=video=>`${chapterHeading(2,video.title,video.description)}<figure class="genre-video-page"><video class="genre-video-player" controls playsinline preload="metadata" poster="assets/videos/${video.file}.jpg" src="assets/videos/${video.file}.mp4" aria-label="${video.title}官方预告片"></video><figcaption><span>官方预告片</span><a href="${video.source}" target="_blank" rel="noopener noreferrer">来源：Steam 商店 ↗</a></figcaption></figure>`;
  const industryMap=()=>`${chapterHeading(1,'游戏行业分工','一款游戏的诞生，需要大量的人员。')}<figure class="industry-map-page"><div class="industry-map-canvas">${GameIndustryMap.render()}</div></figure>`;
  content.unshift(industryMap);
  const technicalArtMap=()=>`${chapterHeading(1,'技术美术能力图','连接美术表达、图形技术与制作流程。')}<figure class="industry-map-page"><div class="industry-map-canvas">${TechnicalArtMap.render()}</div></figure>`;
  return {titles,content,prompts,overview,overviewBook,industryMap,technicalArtMap,genreVideos,genreVideo,islandPuzzle};
})();

window.GameIndustryMap=(()=>{
  const roles=[
    {x:20,y:20,title:'游戏策划',teams:['系统 · 关卡 · 数值 · 叙事'],result:'定义规则、目标与玩家体验'},
    {x:20,y:210,title:'程序开发',teams:['客户端 · 服务端 · 引擎 · 工具'],result:'实现玩法与技术系统'},
    {x:20,y:400,title:'美术与动画',teams:['原画 · 建模 · 动画','UI · 特效 · 技术美术'],result:'构建视觉世界与交互表现'},
    {x:840,y:20,title:'音乐与音效',teams:['音乐 · 音效 · 配音'],result:'塑造听觉反馈与氛围'},
    {x:840,y:210,title:'质量保障 / QA',teams:['功能 · 兼容 · 性能 · 体验测试'],result:'发现问题，验证游戏品质'},
    {x:840,y:400,title:'发行与运营',teams:['市场 · 渠道 · 社区 · 数据'],result:'触达玩家，持续运营与迭代'}
  ];
  const render=()=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 580" role="img" aria-labelledby="industry-map-title industry-map-description">
    <title id="industry-map-title">游戏行业分工图</title>
    <desc id="industry-map-description">制作与项目管理统筹目标、预算、进度和协作，连接游戏策划、程序开发、美术与动画、音乐与音效、质量保障、发行与运营六类职能。</desc>
    <style>
      text{font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif}
      .role-card{fill:var(--surface,#fffdf8);stroke:var(--line,#e0d8c9);stroke-width:1.5}
      .role-title{fill:var(--ink,#302c26);font-size:26px;font-weight:650;text-anchor:middle}
      .role-teams{fill:var(--muted,#807768);font-size:20px;text-anchor:middle}
      .role-result{fill:var(--ink,#302c26);font-size:20px;text-anchor:middle}
      .coordination{fill:var(--accent-soft,#f7dfcd);stroke:var(--accent,#ce512c);stroke-width:1.5}
      .coordination-title{fill:var(--ink,#302c26);font-size:25px;font-weight:650;text-anchor:middle}
      .coordination-copy{fill:var(--accent,#ce512c);font-size:20px;text-anchor:middle}
      .connection{stroke:var(--line,#e0d8c9);stroke-width:2;fill:none}
      .role-accent{fill:var(--accent,#ce512c)}
    </style>
    <g class="connection">
      <path d="M450 285 360 95M450 285H360M450 285 360 475M750 285 840 95M750 285H840M750 285 840 475"/>
    </g>
    ${roles.map(r=>`<g><rect class="role-card" x="${r.x}" y="${r.y}" width="340" height="150" rx="12"/><rect class="role-accent" x="${r.x+154}" y="${r.y+17}" width="32" height="3" rx="1.5"/><text class="role-title" x="${r.x+170}" y="${r.y+(r.teams.length>1?48:56)}">${r.title}</text>${r.teams.map((team,i)=>`<text class="role-teams" x="${r.x+170}" y="${r.y+(r.teams.length>1?80+i*30:91)}">${team}</text>`).join('')}<text class="role-result" x="${r.x+170}" y="${r.y+(r.teams.length>1?140:124)}">${r.result}</text></g>`).join('')}
    <rect class="coordination" x="450" y="215" width="300" height="140" rx="14"/>
    <text class="coordination-title" x="600" y="264">制作与项目管理</text>
    <text class="coordination-copy" x="600" y="300">目标 · 预算 · 进度 · 协作</text>
    <text class="role-teams" x="600" y="334">围绕玩家体验持续迭代</text>
  </svg>`;
  return {render};
})();

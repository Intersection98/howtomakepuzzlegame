window.TechnicalArtMap=(()=>{
  const abilities=[
    {title:'工具开发',tasks:['插件、编辑器与程序化工具','减少重复制作与返工'],partners:'协作：工具程序 · UX 设计'},
    {title:'动画与绑定',tasks:['骨骼、肌肉与形变系统','程序动画 · 群体 · 布料'],partners:'协作：动画师'},
    {title:'材质与着色器',tasks:['Shader 编写与节点材质','特殊材质 · 动态材质 · 后处理'],partners:'协作：材质师'},
    {title:'视觉特效',tasks:['破坏、河流与表面变化','程序化环境与动态表现'],partners:'协作：特效设计师'},
    {title:'工作流研发',tasks:['研究新工具与内容制作方案','验证美术风格，提升制作效率'],partners:'协作：艺术指导 · 美术 · 策划'},
    {title:'优化与调试',tasks:['分析性能，定位画面问题','提升图形性能与运行稳定性'],partners:'协作：图形工程师 · QA'},
    {title:'资产管线',tasks:['批处理、自动化与导入导出','LOD 生成 · 资产规范验证'],partners:'协作：管线工具开发者'},
    {title:'美术与工程协作',tasks:['沟通美术诉求与技术约束','对接团队，协调制作与交付'],partners:'协作：美术 · 程序 · 制作人'},
    {title:'知识传递与培训',tasks:['新工具教学 · 文档编写','引擎知识与最佳实践'],partners:'协作：美术 · 工程 · 培训人员'}
  ];
  const groups=[
    {title:'画面表现',items:[2,3,1]},
    {title:'工具与流程',items:[0,6,4]},
    {title:'协作与质量',items:[5,7,8]}
  ];
  const render=()=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 680" role="img" aria-labelledby="ta-map-title ta-map-description">
    <title id="ta-map-title">技术美术能力图</title>
    <desc id="ta-map-description">技术美术连接美术与工程，能力涵盖工具开发、动画与绑定、材质与着色器、视觉特效、工作流研发、优化与调试、资产管线、美术与工程协作、知识传递与培训。</desc>
    <style>
      text{font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif}
      .ta-card{fill:var(--surface,#fffdf8);stroke:var(--line,#e0d8c9);stroke-width:1.5}
      .ta-title{fill:var(--ink,#302c26);font-size:24px;font-weight:650}
      .ta-task{fill:var(--muted,#807768);font-size:20px}
      .ta-partners{fill:var(--muted,#807768);font-size:16px}
      .ta-group-title{fill:var(--ink,#302c26);font-size:24px;font-weight:600;text-anchor:middle}
      .ta-hub{fill:var(--accent-soft,#f7dfcd);stroke:var(--accent,#ce512c);stroke-width:1.5}
      .ta-hub-title{fill:var(--ink,#302c26);font-size:30px;font-weight:650;text-anchor:middle}
      .ta-hub-copy{fill:var(--accent,#ce512c);font-size:22px;text-anchor:middle}
      .ta-line{fill:none;stroke:var(--line,#e0d8c9);stroke-width:2}
    </style>
    <path class="ta-line" d="M600 90V114M200 114H1000M200 114V132M600 114V132M1000 114V132"/>
    ${groups.map((group,column)=>{
      const x=20+column*400;
      return `<g class="ta-group"><text class="ta-group-title" x="${x+180}" y="160">${group.title}</text>${group.items.map((index,row)=>{
        const a=abilities[index],y=180+row*164;
        return `<g class="ta-ability"><rect class="ta-card" x="${x}" y="${y}" width="360" height="150" rx="10"/><text class="ta-title" x="${x+22}" y="${y+34}">${a.title}</text><text class="ta-task" x="${x+22}" y="${y+70}">${a.tasks[0]}</text><text class="ta-task" x="${x+22}" y="${y+100}">${a.tasks[1]}</text><text class="ta-partners" x="${x+22}" y="${y+132}">${a.partners}</text></g>`;
      }).join('')}</g>`;
    }).join('')}
    <rect class="ta-hub" x="350" y="8" width="500" height="82" rx="12"/>
    <text class="ta-hub-title" x="600" y="44">技术美术 <tspan class="ta-hub-copy">Tech Art</tspan></text>
    <text class="ta-partners" x="600" y="74" text-anchor="middle">连接美术表达与技术实现</text>
  </svg>`;
  return {render};
})();

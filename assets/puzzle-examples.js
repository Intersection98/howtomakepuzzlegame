// Small, concrete puzzle diagrams for the introductory gallery.
window.PuzzleExamples=(()=>{
  const svg=(label,body,box='0 0 220 220')=>`<svg viewBox="${box}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const grid=(n,cell,start=14)=>Array.from({length:n*n},(_,i)=>`<rect x="${start+i%n*cell}" y="${start+Math.floor(i/n)*cell}" width="${cell}" height="${cell}" fill="var(--surface)" stroke="var(--line)" stroke-width="1"/>`).join('');
  function sudoku(){
    const rows=['530070000','600195000','098000060','800060003','400803001','700020006','060000280','000419005','000080079'];
    let body=grid(9,22,11);
    for(let j=0;j<=9;j+=3)body+=`<path d="M${11+j*22} 11V209M11 ${11+j*22}H209" stroke="var(--ink)" stroke-width="2" fill="none"/>`;
    rows.forEach((row,r)=>[...row].forEach((v,c)=>{if(v!=='0')body+=`<text x="${22+c*22}" y="${27+r*22}" text-anchor="middle" fill="var(--ink)" font-size="15">${v}</text>`;}));
    return svg('数独：九宫格中的数字线索',body);
  }
  function sokoban(){
    const board=['#####','#..g#','#.b.#','#p..#','#####'];
    let body='';
    board.forEach((row,r)=>[...row].forEach((tile,c)=>{
      const x=15+c*38,y=15+r*38,cx=x+19,cy=y+19;
      if(tile==='#'){
        body+=`<rect x="${x}" y="${y}" width="38" height="38" rx="2" fill="var(--navy)" stroke="var(--surface)" stroke-width="1"/><path d="M${x} ${y+19}h38M${x+19} ${y}v19M${x+9} ${y+19}v19" fill="none" stroke="var(--surface)" stroke-opacity=".25" stroke-width="1"/>`;
      }else{
        body+=`<rect x="${x}" y="${y}" width="38" height="38" fill="var(--surface)" stroke="var(--line)" stroke-width="1"/>`;
        if(tile==='g')body+=`<circle cx="${cx}" cy="${cy}" r="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="3"/>`;
        if(tile==='b')body+=`<rect x="${x+5}" y="${y+5}" width="28" height="28" rx="3" fill="var(--wood-light)" stroke="var(--wood)" stroke-width="2"/><path d="M${x+9} ${y+9}l20 20m0-20-20 20" stroke="var(--wood)" stroke-width="2" fill="none"/>`;
        if(tile==='p')body+=`<circle cx="${cx}" cy="${cy-10}" r="5" fill="var(--navy)"/><path d="M${cx} ${cy-2}v11M${cx-8} ${cy+2}l8-4 8 4M${cx} ${cy+9}l-7 7m7-7 7 7" stroke="var(--navy)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
      }
    }));
    return svg('经典推箱子：小人将纸箱推到目标圈',body);
  }
  function sliding(themed=true){
    const blocks=[
      [1,0,2,2,'曹操','var(--accent-soft)'],[0,0,1,2,'张飞','var(--sand)'],[3,0,1,2,'赵云','var(--sand)'],
      [0,2,1,2,'马超','var(--sand)'],[3,2,1,2,'黄忠','var(--sand)'],[1,2,2,1,'关羽','var(--wood-light)'],
      [1,3,1,1,'兵','var(--surface)'],[2,3,1,1,'兵','var(--surface)'],[0,4,1,1,'兵','var(--surface)'],[3,4,1,1,'兵','var(--surface)']
    ];
    let body='<rect x="10" y="6" width="200" height="248" rx="8" fill="var(--sand)" stroke="var(--line)" stroke-width="2"/>';
    for(const[c,r,w,h,name,color]of blocks){
      const x=14+c*48,y=10+r*48;
      const label=themed?name:name==='曹操'?'目标块':'';
      body+=`<rect x="${x+2}" y="${y+2}" width="${w*48-4}" height="${h*48-4}" rx="5" fill="${color}" stroke="var(--wood)" stroke-width="1.4"/>${label?`<text x="${x+w*24}" y="${y+h*24+5}" font-size="${name==='曹操'?20:14}" text-anchor="middle" fill="var(--ink)">${label}</text>`:''}`;
    }
    body+='<path d="M87 252h46" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"/>';
    return svg(themed?'华容道：滑动方块，把曹操移到出口':'Klotski：滑动方块，把目标块移到出口',body,'0 0 220 260');
  }
  function numberlink(){
    const routes=[[0,1,2,3,7,6,5,4],[8,9,10,11,15,14,13,12]];
    const xy=c=>[38+c%4*48,38+Math.floor(c/4)*48];
    let body=grid(4,48);
    routes.forEach((route,k)=>{
      const color=k===0?'var(--accent)':'var(--navy)';
      body+=`<polyline points="${route.map(c=>xy(c).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>`;
      [route[0],route.at(-1)].forEach(c=>{const[x,y]=xy(c);body+=`<circle cx="${x}" cy="${y}" r="15" fill="${color}"/><text x="${x}" y="${y+6}" text-anchor="middle" font-size="18" font-weight="600" fill="var(--white)">${k+1}</text>`;});
    });
    return svg('数连：两条正交路线连接同号端点，并铺满盘面',body);
  }
  function slitherlink(){
    let body='<path d="M30 30H190V190H30Z" stroke="var(--accent)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
    for(let r=0;r<3;r++)for(let c=0;c<3;c++)body+=`<circle cx="${30+c*80}" cy="${30+r*80}" r="4" fill="var(--ink)"/>`;
    for(let r=0;r<2;r++)for(let c=0;c<2;c++)body+=`<text x="${70+c*80}" y="${80+r*80}" text-anchor="middle" font-size="29" fill="var(--ink)">2</text>`;
    return svg('数回：四个数字 2 与唯一闭环',body);
  }
  function nonogram(){
    const picture=['01010','11111','11111','01110','00100'],rowClues=['1 1','5','5','3','1'],colClues=[2,4,4,4,2];
    let body='';
    picture.forEach((row,r)=>[...row].forEach((v,c)=>{body+=`<rect x="${40+c*32}" y="${40+r*32}" width="32" height="32" fill="${v==='1'?'var(--ink)':'var(--surface)'}" stroke="var(--line)" stroke-width="1.2"/>`;}));
    rowClues.forEach((v,r)=>{body+=`<text x="29" y="${61+r*32}" text-anchor="end" font-size="15" fill="var(--ink)">${v}</text>`;});
    colClues.forEach((v,c)=>{body+=`<text x="${56+c*32}" y="28" text-anchor="middle" font-size="16" fill="var(--ink)">${v}</text>`;});
    return svg('数织：根据行列数字，填出爱心图案',body);
  }
  const render=()=>`<section class="puzzle-gallery"><h2>常见逻辑解谜游戏</h2><div class="puzzle-gallery-grid">${[
    ['数独',sudoku()],['推箱子',sokoban()],
    ['华容道',sliding()],['数连',numberlink()],['数回',slitherlink()],['数织',nonogram()]
  ].map(([name,art])=>`<figure class="puzzle-example"><div class="puzzle-example-art">${art}</div><figcaption>${name}</figcaption></figure>`).join('')}</div></section>`;
  return {render,sliding};
})();

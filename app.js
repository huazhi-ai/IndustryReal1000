const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initialFamily=DATA.groups.findIndex(g=>g.name==='精密与总成装配');
let current=initialFamily<0?0:initialFamily,subtype=-1,expanded=false,selected=null;
const num=i=>String(i+1).padStart(2,'0');
function mediaRank(r) {
  const type=MEDIA[r.id]?.type;
  return type==='video'?0:type==='image'?1:2;
}
function rowMarkup(r) {
  const m=MEDIA[r.id],isVideo=m?.type==='video';
  const type=isVideo?'实拍视频':m?.label||'操作记录';
  return `<button class="task-row ${selected?.id===r.id?'active':''}" data-task="${esc(r.id)}" aria-pressed="${selected?.id===r.id}">
    <span>${esc(r.name)}<small class="row-id">${esc(r.id)}</small></span><small class="${isVideo?'has-video':''}">${type}</small><em>${esc(DATA.objects[r.object])}</em></button>`;
}
const classified=DATA.rows.filter(r=>r.group>=0 && r.object>=0);
const byFamily=DATA.groups.map((_,g)=>classified.filter(r=>r.group===g));
function getRows(){
  const order=EDITORIAL[current].spotlights;
  const rank=r=>order.includes(r.id)?order.indexOf(r.id):order.length;
  return byFamily[current].filter(r=>subtype<0||r.branch===subtype)
    .sort((a,b)=>mediaRank(a)-mediaRank(b)||rank(a)-rank(b)||b.sourceRow-a.sourceRow);
}
function chooseFamily(i,branch=-1,scroll=false) {
  current=i;subtype=branch;expanded=false;
  const rs=getRows(),ed=EDITORIAL[i];
  selected=rs.find(r=>r.id===ed.featured && MEDIA[r.id]?.type==='video') || rs[0] || null;
  renderFamily();
  if(scroll)$('#observatory').scrollIntoView({block:'start'});
}
function renderFamily(){
  const g=DATA.groups[current],ed=EDITORIAL[current],rs=getRows();
  $('#family-nav').innerHTML=DATA.groups.map((group,i)=>`<button data-family="${i}" class="${i===current?'active':''}" aria-pressed="${i===current}"><small>${num(i)}</small>${esc(group.name)}<span>${byFamily[i].length}</span></button>`).join('');
  $$('[data-family]').forEach(b=>b.onclick=()=>chooseFamily(+b.dataset.family));
  $('#family-en').textContent=g.en;
  $('#family-title').textContent=g.name;
  $('#family-count').textContent=rs.length;
  $('#family-desc').textContent=ed.desc;
  $('#chapter').textContent=num(current)+' / '+String(DATA.groups.length).padStart(2,'0');
  $('#subtypes').innerHTML=['全部任务',...ed.branches.map(x=>x[0])].map((s,i)=>{
    const n=byFamily[current].filter(r=>!i||r.branch===i-1).length;
    return `<button data-subtype="${i-1}" class="${subtype===i-1?'active':''}" aria-pressed="${subtype===i-1}">${esc(s)} <small>${n}</small></button>`;
  }).join('');
  $$('[data-subtype]').forEach(b=>b.onclick=()=>chooseFamily(current,+b.dataset.subtype));
  $('#search').value='';
  $('#reset').hidden=true;
  $('#task-list-title').textContent='相关任务';
  renderCase();renderTaskList(rs);
  const nav=$('#family-nav'),active=nav.querySelector('.active');
  if(active&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft+=active.getBoundingClientRect().left-nav.getBoundingClientRect().left-(nav.clientWidth-active.clientWidth)/2;
}
function renderSearch(){
  const q=$('#search').value.trim().toLowerCase();
  const matches=r=>{
    const title=films.find(f=>f[0]===r.id)?.[1]||'';
    const fields=[r.id,r.name,title,r.description,DATA.groups[r.group].name,DATA.objects[r.object],EDITORIAL[r.group].branches[r.branch][0]];
    return fields.join(' ').toLowerCase().includes(q);
  };
  const results=q?classified.filter(matches).sort((a,b)=>mediaRank(a)-mediaRank(b)||b.sourceRow-a.sourceRow):getRows();
  $('#reset').hidden=!q;
  $('#task-list-title').textContent=q?'全部任务族 · '+results.length+' 项匹配':'相关任务';
  renderTaskList(results,!!q);
}
$('#search').oninput=()=>{expanded=false;renderSearch()};
$('#reset').onclick=()=>{$('#search').value='';expanded=false;renderSearch();$('#search').focus()};
const ATOMIC_ACTIONS = [
 ['接近','手或工具靠近目标，尚未建立操作接触'],
 ['抓取','建立对物体的持握'],
 ['保持','持续握持或稳定物体'],
 ['移动','将手、工具或持有物移向目标位置'],
 ['对齐','调整位置、方向，使对象满足配合条件'],
 ['旋转','改变对象角度或绕轴转动'],
 ['推动','施力使对象沿目标方向移动'],
 ['拉动','牵引对象移动或张紧'],
 ['按压','对目标施加压力'],
 ['插入','将对象送入孔、槽或接口'],
 ['拔出','将对象从配合结构中抽离'],
 ['放置','将持有物安置到目标支撑位置'],
 ['释放','解除持握或操作接触'],
 ['撤离','操作后使手或工具离开目标区域']
];
// Candidate actions describe task semantics; they are not timestamped video labels.
const ACTION_RULES = [
 ['接近',/靠近|接近|伸向/], ['抓取',/抓|握|拿|持取|手持|取出|取件|拿取|取下|取料|取一|取线|拿起|拾|穿绕/],
 ['保持',/固定|稳定|扶|夹持|夹紧|台钳|握持/], ['移动',/移动|搬|转运|送至|送入|取出|取件|取下|拿取|放入|放置|装配|组装|走位|布线|穿绕/],
 ['对齐',/对齐|对位|对准|定位|装配|组装|插接|排线|理顺|走位|缝纫|拼接/],
 ['旋转',/旋|转动|拧|锁付|锁附|锁紧|螺丝|螺栓|螺母|翻转/],
 ['推动',/推动|推入|推车|推送/], ['拉动',/拉|张紧|张力|穿绕|牵引|绞合/],
 ['按压',/按压|按下|按钮|压入|压紧|压合|压铆|冲压|压接|铆压|下压/], ['插入',/插|穿过|穿入|穿线|穿绕|穿管|套入|嵌入|装入/],
 ['拔出',/拔|抽出|脱模|取模/], ['放置',/放|装袋|装盒|装箱|包装|摆放|堆叠/],
 ['释放',/松开|释放|放下|放置|放回/], ['撤离',/撤离|移开|退出|离开/]
];
function getAtomicActions(r){
 const ed=EDITORIAL[r.group];
 const text=r.name.replace(/^.*?车间[0-9]*-/,'')+' '+r.description+(r.id===ed.featured?' '+ed.steps.flat().join(' '):'');
 const names=new Set(ACTION_RULES.filter(([,rule])=>rule.test(text)).map(([name])=>name));
 const inferred=names.size===0;
 const familyReference=[['抓取','移动','对齐','放置'],['抓取','保持','对齐','旋转'],['抓取','保持','移动'],['保持','对齐','移动'],['抓取','保持','移动'],['抓取','移动','放置'],['抓取','移动','放置'],['抓取','移动','放置']];
 if(inferred)(familyReference[r.group]||[]).forEach(name=>names.add(name));
 return {names:[...names],inferred};
}
function atomicMarkup(r){
 const {names}=getAtomicActions(r);
 const relevant=ATOMIC_ACTIONS.filter(([name])=>names.includes(name));
 const grid=items=>`<dl class="atomic-grid">${items.map(([name,meaning])=>`<div><dt>${name}</dt><dd>${meaning}</dd></div>`).join('')}</dl>`;
 return `<section class="atomic-section" aria-label="原子动作">
   <div class="atomic-heading">
    <div><span class="section-number">ATOMIC ACTIONS</span><h5>工序中的原子动作</h5></div>
    ${relevant.length?`<span class="atomic-count">${relevant.length} 个动作</span>`:''}
   </div>
   ${relevant.length?grid(relevant):''}
   <details class="atomic-dictionary"><summary>查看全部 ${ATOMIC_ACTIONS.length} 个原子动作及含义</summary>${grid(ATOMIC_ACTIONS)}</details>
 </section>`;
}

// Count scene records once per action, using the same labels as each task card.
// Family-reference labels remain separate from text-derived candidates.
function summarizeActions(rows){
 const records=rows.filter(r=>r.group>=0&&EDITORIAL[r.group]).map(row=>({row,...getAtomicActions(row)}));
 const actions=ATOMIC_ACTIONS.map(([name,meaning],order)=>{
  const matches=records.filter(r=>r.names.includes(name));
  const reference=matches.filter(r=>r.inferred).length;
  return {name,meaning,order,total:matches.length,direct:matches.length-reference,reference,matches};
 });
 return {records,actions,tagged:records.filter(r=>r.names.length).length,
  assignments:actions.reduce((sum,a)=>sum+a.total,0),referenceScenes:records.filter(r=>r.inferred).length};
}
let actionSort='frequency',activeAction=null;
// Each leaf is one dictionary action. Colour groups only organize this view;
// the original action rules and scene taxonomy are shared with the task cards.
const actionStats = summarizeActions(DATA.rows);
const actionBands = [
 {id:'grip', name:'持握', names:['抓取','保持']},
 {id:'force',name:'施力', names:['按压','拉动','推动']},
 {id:'ends', name:'操作起止',names:['接近','释放','撤离']},
 {id:'fit',  name:'插拔', names:['插入','拔出']},
 {id:'move', name:'移动与放置',names:['移动','放置']},
 {id:'pose', name:'位姿调整', names:['对齐','旋转']}
].map(b=>{
 const members=b.names.map(name=>actionStats.actions.find(a=>a.name===name));
 return {...b,members,total:members.reduce((n,a)=>n+a.total,0)};
});
const bandOf = a=>actionBands.find(b=>b.members.includes(a));
const actionPercent = (n,d=actionStats.records.length)=>d?(100*n/d).toFixed(1)+'%':'0.0%';
const actionById = n=>actionStats.actions[Number(n)];
function actionAttrs(a){
 return `data-pick-action="${a.order}" aria-expanded="false" aria-controls="action-distribution-detail" aria-label="${esc(a.name)}，${a.total} 个场景，覆盖率 ${actionPercent(a.total)}。查看含义和工序"`;
}

function actionTableRows(){
 const entries=actionStats.actions.slice();
 if(actionSort==='frequency')entries.sort((a,b)=>b.total-a.total||a.order-b.order);
 return entries.map(a=>`<tr data-rank="${a.order}" class="${a.name===activeAction?'is-selected':''}">
   <th scope="row"><button type="button" class="action-bar" data-action-name="${esc(a.name)}" ${actionAttrs(a)}><i class="tm-dot tm-${bandOf(a).id}"></i>${esc(a.name)}</button></th>
   <td>${a.total}</td><td>${actionPercent(a.total)}</td>
 </tr>`).join('');
}

function actionDistributionMarkup(){
 const {actions,assignments,records}=actionStats;
 const covered=actions.filter(a=>a.total).length, coverage=actionPercent(covered,actions.length);
 const tiles=actionBands.map(b=>b.members.filter(a=>a.total).map(a=>
   `<button type="button" class="tm-tile tm-${b.id}" ${actionAttrs(a)} data-leaf="${a.order}">
      <strong>${esc(a.name)}</strong><span>${a.total}<small> 个场景</small></span>
    </button>`).join('')).join('');
 const empty=actions.filter(a=>!a.total).map(a=>
   `<button type="button" class="tm-zero" ${actionAttrs(a)}><i class="tm-dot"></i>${esc(a.name)} <span>0</span></button>`).join('');
 const legend=actionBands.filter(b=>b.total).map(b=>
   `<span class="tm-key tm-${b.id}"><i class="tm-dot"></i>${esc(b.name)} <span>${b.total}</span></span>`).join('');
 return `<section class="action-distribution tm-panel" aria-label="原子动作场景分布">
  <div class="tm-overview" id="action-overview">
   <div>
    <div class="tm-kicker">动作标签 <span>${records.length} 个场景</span></div>
    <div class="tm-count">${assignments}<small>条关联</small></div>
    <p>平均每个场景 ${records.length?(assignments/records.length).toFixed(2):'0'} 个标签</p>
   </div>
   <div>
    <div class="tm-kicker">动作词表覆盖率</div>
    <div class="tm-count">${coverage}</div>
    <div class="tm-track" aria-hidden="true"><span style="width:${coverage}"></span></div>
    <p>已覆盖 ${covered} / ${actions.length} 种动作</p>
   </div>
  </div>
  <div id="tm-plot" role="group" aria-label="按场景数分配面积的原子动作矩形树图">
   <div class="tm-map">${tiles}</div>
   <div class="tm-tip" id="tm-tip" role="tooltip" hidden></div>
  </div>
  <div id="tm-data" hidden>
   <div class="tm-table-tools">
    <span>原子动作明细</span>
    <label>排序<select data-action-sort aria-label="动作分布表排序"><option value="frequency">场景数降序</option><option value="dictionary">动作词表顺序</option></select></label>
   </div>
   <table class="aw-table" aria-label="原子动作的场景数与覆盖率">
    <thead><tr><th scope="col">原子动作</th><th scope="col">场景数</th><th scope="col">覆盖率</th></tr></thead>
    <tbody>${actionTableRows()}</tbody>
   </table>
  </div>
  <div class="tm-footer">
   <div class="tm-legend" aria-label="各颜色分组的场景与动作关联总数">${legend}${empty}</div>
   <div class="tm-controls">
   <button type="button" class="tm-motion" aria-controls="tm-plot" hidden>
     <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path class="tm-pause-icon" d="M4 2h2.5v12H4zm5.5 0H12v12H9.5z"/><path class="tm-play-icon" d="M4 2l10 6-10 6z"/></svg>
     <span>暂停动效</span>
   </button>
   <div class="tm-switch" role="group" aria-label="选择展示方式">
    <button type="button" aria-pressed="true" aria-label="矩形树图" title="矩形树图" aria-controls="tm-plot" data-action-view="plot">
     <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><rect x="1" y="1" width="7" height="16" rx="1.6"/><rect x="10" y="1" width="7" height="9" rx="1.6"/><rect x="10" y="12" width="7" height="5" rx="1.6"/></svg>
    </button>
    <button type="button" aria-pressed="false" aria-label="动作明细表" title="动作明细表" aria-controls="tm-data" data-action-view="data">
     <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">${Array.from({length:9},(_,i)=>`<rect x="${1+i%3*6}" y="${1+Math.floor(i/3)*6}" width="4" height="4" rx="1.2"/>`).join('')}</svg>
    </button>
   </div>
   </div>
  </div>
  <div id="action-distribution-detail" class="distribution-detail" hidden></div>
 </section>`;
}

// The long, horizontal view follows the same six visual groups as the legend.
// Preserve the exact weights wherever every two-line label fits. Only reclaim
// space from adjacent siblings when a small label would otherwise be lost.
// Reflow narrow screens into rows without scaling text or manufacturing a zero tile.
function layoutActionMap(map){
 const {width:w,height:h}=map.getBoundingClientRect();
 if(!w||!h)return;
 const minSize=29;
 const leaf=name=>({...actionStats.actions.find(a=>a.name===name),x:minSize,y:minSize});
 const cut=(axis,...children)=>{
  const items=children.map(c=>typeof c==='string'?leaf(c):c).filter(c=>c.total>0);
  const minimum=dir=>items.reduce((v,child)=>axis===dir?v+child[dir]:Math.max(v,child[dir]),0);
  return {axis,items,total:items.reduce((sum,a)=>sum+a.total,0),x:minimum('x'),y:minimum('y')};
 };
 const row=(...list)=>cut('x',...list), col=(...list)=>cut('y',...list);
 const grip=col('抓取','保持'),move=col('移动','放置'),pose=col('对齐','旋转');
 const small=row('推动','接近','撤离','拔出');
 const center=col(row(col('按压','拉动','释放'),'插入'),small);
 const tree=w/h>=1.15&&w>590 ? row(grip,center,move,pose)
  : col(row('抓取','保持'),row(col('按压',small),'拉动','释放','插入'),row('移动','放置'),row('对齐','旋转'));
 // Use bounded proportional allocation at each split. A minimum never
 // changes the counts in the labels, tooltip, legend or detailed table.
 let adjusted=false;
 function sizes({axis,items,total},space){
  const fixed=new Map();
  let remaining=space;
  for(const child of items.slice().sort((a,b)=>b[axis]/b.total-a[axis]/a.total)){
   if(remaining*child.total/total>=child[axis])break;
   fixed.set(child,child[axis]);
   remaining-=child[axis];total-=child.total;
   adjusted=true;
  }
  return items.map(child=>fixed.get(child)??remaining*child.total/total);
 }
 const place=(item,x,y,width,height)=>{
  if(item.items){
   let start=0;
   const across=item.axis==='x';
   const dimensions=sizes(item,across?width:height);
   item.items.forEach((child,k)=>{
    const length=dimensions[k];
    if(across)place(child,x+start,y,length,height);
    else place(child,x,y+start,width,length);
    start+=length;
   });
   return;
  }
  const tile=map.querySelector(`[data-leaf="${item.order}"]`);
  Object.assign(tile.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
  const form=width>=132&&height>=84?'full':width>=70&&height>=73?'narrow':
             width>=40&&height>=51?'compact':
             width>=52&&height>=24?'inline':'tiny';
  tile.dataset.form=form;
 };
 if(tree.total)place(tree,0,0,w,h);
 map.dataset.adjusted=String(adjusted);
}

function actionDetailMarkup(a){
 const tasks=a.matches.map(({row})=>`<button type="button" data-distribution-task="${esc(row.id)}" data-source-row="${row.sourceRow}"><span>${esc(row.name)}<small>${esc(row.id)} · ${esc(DATA.groups[row.group].name)}</small></span><span aria-hidden="true">↗</span></button>`).join('');
 return `<div class="distribution-detail-heading"><div><strong>${esc(a.name)}</strong><span>${esc(a.meaning)}</span></div><button type="button" data-close-action aria-label="收起动作对应工序">收起 ×</button></div>
   <p>${a.total} 个场景 · 覆盖率 ${actionPercent(a.total)}</p>
   <div class="distribution-task-list">${tasks||'<p>当前清单中暂无含此动作标签的场景。</p>'}</div>`;
}

function bindActionDistribution(){
 const panel=$('.tm-panel'),map=$('.tm-map'),plot=$('#tm-plot'),table=$('#tm-data');
 const tip=$('.tm-tip'),detail=$('#action-distribution-detail');
 const stats=actionStats;
 const refreshMap=()=>{tip.hidden=true;layoutActionMap(map)};
 refreshMap();
 new ResizeObserver(refreshMap).observe(map);
 const syncSelection=()=>{
  panel.querySelectorAll('[data-pick-action]').forEach(button=>{
    const selected=actionById(button.dataset.pickAction).name===activeAction;
    button.setAttribute('aria-expanded',String(selected));
    button.closest('tr')?.classList.toggle('is-selected',selected);
  });
 };
 const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
 const focusTarget=a=>{
  const area=table.hidden?(a.total?map:panel.querySelector('.tm-footer')):table;
  return area.querySelector(`[data-pick-action="${a.order}"]`);
 };
 function chooseAction(a){
  tip.hidden=true;
  activeAction=activeAction===a.name?null:a.name;
  syncSelection();
  detail.hidden=!activeAction;
  detail.innerHTML=activeAction?actionDetailMarkup(a):'';
  if(activeAction){
   detail.querySelector('[data-close-action]').focus({preventScroll:true});
   detail.scrollIntoView({behavior:motion(),block:'nearest'});
  }else focusTarget(a)?.focus();
 }
 panel.querySelector('[data-action-sort]').onchange=e=>{
  actionSort=e.target.value;
  panel.querySelector('.aw-table tbody').innerHTML=actionTableRows();
  syncSelection();
 };
 panel.onclick=e=>{
  const view=e.target.closest('[data-action-view]');
  if(view){
   if(view.getAttribute('aria-pressed')==='true')return;
   panel.querySelectorAll('[data-action-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===view)));
   plot.hidden=view.dataset.actionView!=='plot';
   table.hidden=!plot.hidden;
   if(!plot.hidden)refreshMap();
   const main=plot.hidden?table:plot;
   if(main.getBoundingClientRect().top<0)main.scrollIntoView({behavior:motion(),block:'start'});
   return;
  }
  const item=e.target.closest('[data-pick-action],[data-rank]');
  if(item){ chooseAction(actionById(item.dataset.pickAction??item.dataset.rank)); return; }
  if(e.target.closest('[data-close-action]')){
   chooseAction(stats.actions.find(a=>a.name===activeAction));return;
  }
  const task=e.target.closest('[data-distribution-task]');
  if(task){
   const row=DATA.rows.find(r=>r.id===task.dataset.distributionTask&&String(r.sourceRow)===task.dataset.sourceRow);
   if(!row)return;
   openFieldTask(row.id);
  }
 };
 panel.onkeydown=e=>{
  if(e.key==='Escape'){
   if(!tip.hidden){tip.hidden=true;return}
   if(activeAction)chooseAction(stats.actions.find(a=>a.name===activeAction));
  }
 };
 function explain(tile){
  const a=actionById(tile.dataset.leaf);
  tip.innerHTML=`<strong>${esc(a.name)} · ${a.total} 个场景 · ${actionPercent(a.total)}</strong><span>${esc(a.meaning)}</span>`;
  tip.hidden=false;
  tile.setAttribute('aria-describedby','tm-tip');
  const {offsetLeft:x,offsetTop:y,offsetWidth:w,offsetHeight:h}=tile;
  const maxLeft=plot.clientWidth-tip.offsetWidth;
  const maxTop=plot.clientHeight-tip.offsetHeight;
  let left=x+w/2-tip.offsetWidth/2,top=y>tip.offsetHeight?y-tip.offsetHeight:h+y;
  if(x+w<maxLeft||x>tip.offsetWidth){
   left=x+w<maxLeft?x+w:x-tip.offsetWidth;
   top=y+h/2-tip.offsetHeight/2;
  }
  tip.style.left=Math.max(0,Math.min(maxLeft,left))+'px';
  tip.style.top=Math.max(0,Math.min(maxTop,top))+'px';
 }
 map.querySelectorAll('.tm-tile').forEach(tile=>{
  tile.onpointerenter=e=>{if(e.pointerType==='mouse')explain(tile)};
  tile.onfocus=()=>{if(tile.matches(':focus-visible'))explain(tile)};
  tile.onblur=tile.onpointerleave=()=>{tip.hidden=true;tile.removeAttribute('aria-describedby')};
 });
}
function renderCase(){const r=selected,ed=EDITORIAL[current];if(!r){$('#case-study').innerHTML='<div class="empty">这一分支暂未匹配到任务，请切换其他分支。</div>';return}const media=MEDIA[r.id];
 const previous=$('#case-study video');
 if(previous)previous.pause();
 let mediaHTML='';if(media?.src)mediaHTML=`<figure class="media-frame">${media.type==='video'?`<video controls playsinline muted preload="metadata" aria-label="${esc(r.name)}实拍视频" ${media.poster?`poster="${esc(media.poster)}"`:''} src="${esc(media.src)}"></video>`:`<img src="${esc(media.src)}" alt="${esc(r.name)} · ${esc(media.label)}">`}<figcaption><span>${media.shared?'与 '+esc(media.shared)+' 共用源视频':esc(media.caption||r.name)}</span><span>${media.type==='video'?(media.excerpt?'视频节选':'实拍视频')+' · '+Number(media.seconds.toFixed(1))+' 秒':esc(media.label)}</span></figcaption></figure>`;
 const branch=ed.branches[r.branch][0];
 const peers=byFamily[r.group].filter(x=>x.id!==r.id && x.description && !x.note && MEDIA[x.id]?.type==='video');
 const contrast=peers.filter(x=>x.object!==r.object);
 const compare=contrast.find(x=>x.branch===r.branch && ed.spotlights.includes(x.id))||contrast.find(x=>x.branch===r.branch)||ed.spotlights.map(id=>peers.find(x=>x.id===id && x.branch===r.branch)).find(Boolean)||peers.find(x=>x.branch===r.branch)||contrast.find(x=>ed.spotlights.includes(x.id));
 const process=r.id===ed.featured?`<div class="process-label">操作过程 / TASK SEQUENCE</div><ol>${ed.steps.map((s,i)=>`<li><span>${i+1}</span><div><strong>${s[0]}</strong><p>${s[1]}</p></div></li>`).join('')}</ol>` : compare?`<div class="process-label">${compare.branch===r.branch?'同分支对照':'同族对照'} / ${esc(DATA.objects[compare.object])}</div><strong>${esc(compare.name)}</strong><p class="case-compare">${esc(compare.description)}</p>`:
 `<div class="process-label">操作分支 / ${esc(branch)}</div><p class="case-compare">${esc(ed.desc)}</p>`;
 $('#case-study').innerHTML=`<article class="study ${media?.portrait?'portrait':''}"><div class="study-label"><span>任务观察 / ${esc(r.id)}</span><span>${esc(DATA.groups[r.group].name)}　/　${esc(branch)}</span></div><h4>${esc(r.name)}</h4>${media?.warning?`<p class="study-note check-media">${esc(media.warning)}</p>`:''}${mediaHTML}<div class="study-grid"><div>${!r.description?'':'<p>'+esc(r.description)+'</p>'}<dl class="meta"><dt>操作分支</dt><dd>${esc(branch)}</dd><dt>操作对象</dt><dd>${DATA.objects[r.object]}</dd></dl>${r.note&&!media?.warning?`<p class="study-note">${esc(r.note)}</p>`:''}</div><div class="process">${process}</div></div>${atomicMarkup(r)}</article>`;
 const video=$('#case-study video');if(video)video.addEventListener('error',()=>{const p=document.createElement('p');p.className='study-note';p.textContent='当前视频无法播放，请检查本地素材路径或视频格式。';video.after(p)},{once:true});
}
function bindTaskButtons(container,scroll=false) {
  container.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>{
    const r=DATA.rows.find(x=>x.id===b.dataset.task);
    if(!r)return;
    if(current!==r.group||scroll){current=r.group;subtype=-1;expanded=false}
    selected=r;
    if(scroll){
      renderFamily();
    }else{
      renderCase();
      container.querySelectorAll('[data-task]').forEach(row=>{
        const active=row.dataset.task===r.id;
        row.classList.toggle('active',active);
        row.setAttribute('aria-pressed',String(active));
      });
    }
    const target=scroll?$('#observatory'):$('#case-study');
    target.scrollIntoView({block:'start'});
    const heading=$('#case-study h4');
    if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
  });
}
function renderTaskList(rs,searching=false) {
  const videoCount=rs.filter(r=>MEDIA[r.id]?.type==='video').length;
  const photoCount=rs.filter(r=>MEDIA[r.id]?.type==='image').length;
  const count=rs.length-videoCount-photoCount;
  const parts=[];
  if(videoCount)parts.push(videoCount+' 项有视频');
  if(photoCount)parts.push(photoCount+' 项有图片');
  if(count)parts.push(count+' 项文字记录');
  $('#task-media-summary').textContent=parts.join('  ·  ');
  const sorted=rs.slice();
  const active=sorted.findIndex(r=>r.id===selected?.id);
  if(active>=6)sorted.unshift(...sorted.splice(active,1));
  $('#task-list').innerHTML=(expanded?sorted:sorted.slice(0,6)).map(rowMarkup).join('');
  if(!rs.length)$('#task-list').innerHTML='<p class="empty">未找到相关工序，请更换关键词。</p>';
  bindTaskButtons($('#task-list'),searching);
  $('#expand').hidden=rs.length<=6;
  $('#expand').setAttribute('aria-expanded',String(expanded));
  $('#expand').textContent=expanded?'收起任务列表 −':`展开全部 ${rs.length} 条任务 +`;
}
// Counts are derived from the full snapshot. Equal angular intervals represent
// observed pairs. Only the radial extent encodes a count, on a linear scale.
function renderMatrix(){
  const grid=byFamily.map(rs=>DATA.objects.map((_,j)=>rs.filter(r=>r.object===j).length));
  const columns=DATA.objects.map((_,j)=>grid.reduce((sum,row)=>sum+row[j],0));
  const cells=grid.flat(),peak=Math.max(1,...cells);
  const total=classified.length,covered=cells.filter(Boolean).length;
  const palette=[
    ['#365b80','#85a6c4'],['#ac7137','#dca860'],
    ['#26766f','#70b2a6'],['#96544c','#cb8981'],
    ['#64608a','#a19ac0'],['#557744','#94b37d'],
    ['#3c748c','#82b4c6'],['#8c6e55','#bfa083']
  ];
  const radians=d=>d*Math.PI/180;
  const point=(angle,r)=>[r*Math.sin(radians(angle)),-r*Math.cos(radians(angle))].map(d=>+d.toFixed(3)).join(' ');
  const sector=(a,b,r1,r2)=>{
    const large=b-a>180?1:0;
    return `M${point(a,r1)} L${point(a,r2)} A${r2} ${r2} 0 ${large} 1 ${point(b,r2)} L${point(b,r1)} A${r1} ${r1} 0 ${large} 0 ${point(a,r1)} Z`;
  };
  const gap=3,step=(360-DATA.groups.length*gap)/Math.max(1,covered);
  const base=145,unit=166/peak;
  const scopeName=(i,j)=>[DATA.groups[i]?.name,DATA.objects[j]].filter(Boolean).join(' · ')||'全部工序';
  const control=(i,j,n)=>`data-coverage="${i}:${j}" aria-label="查看${esc(scopeName(i,j))}，共 ${n} 条工序" aria-controls="coverage-detail" aria-expanded="false"`;
  const hit=(i,j,n)=>`role="button" tabindex="0" ${control(i,j,n)}`;
  const button=(i,j,n,label=n)=>n?`<button type="button" ${control(i,j,n)}>${label}</button>`:label;
  let next=gap/2;
  const bands=grid.map((row,i)=>{
    const first=next,colors=palette[i];
    const bars=row.map((n,j)=>{
      if(!n)return '';
      const a=next+.36,b=next+step-.36,mid=(a+b)/2;
      next+=step;
      const tip=base+n*unit;
      const left=mid>180;
      const x=(left?-1:1)*(tip+7);
      const object=esc(DATA.objects[j]);
      const label=left?`<tspan class="radial-qty">${n}</tspan>  ${object}`:`${object}  <tspan class="radial-qty">${n}</tspan>`;
      return `<g data-object="${j}" data-n="${n}" ${hit(i,j,n)}>
        <path d="${sector(a,b,base,tip)}" fill="${colors[1]}"/>
        <path d="${sector(a,b,tip-Math.min(3.2,n*unit),tip)}" fill="${colors[0]}"/>
        <path d="${sector(a,b,140,tip+7+DATA.objects[j].length*19+32)}" fill="transparent"/>
        <text class="radial-label" transform="rotate(${mid+(left?90:-90)})" x="${x}" y="0" text-anchor="${left?'end':'start'}" dy=".355em">${label}</text>
      </g>`;
    }).join('');
    const last=next;
    next+=gap;
    if(first===last)return '';
    return `<g data-sector="${i}">
      <g ${hit(i,-1,byFamily[i].length)}>
        <path d="${sector(first,last,77,136)}" fill="${colors[0]}"/>
        <text transform="translate(${point((first+last)/2,107)})" class="radial-id" text-anchor="middle" dy=".35em">${num(i)}</text>
      </g>
      ${bars}
    </g>`;
  }).join('');
  const graphic=`<svg xmlns="http://www.w3.org/2000/svg" class="coverage-radial" viewBox="-335 -373 730 746" role="group" aria-labelledby="wheel-title" aria-describedby="wheel-desc">
    <title id="wheel-title">工业工序分布，按任务族和操作对象分组</title>
    <desc id="wheel-desc">${total} 条工序，${covered} 种组合。内环编号对应表中任务族，外圈按工序数量等比例绘制。详细数值见附表。</desc>
    ${bands}
    <g ${hit(-1,-1,total)}>
      <circle r="73" fill="transparent"/>
      <text text-anchor="middle" class="radial-total" y="5">${total}</text>
      <text text-anchor="middle" class="radial-unit" y="35">工序总数</text>
    </g>
  </svg>`;
  const breaks=['精密与总成|装配','锁附与紧固','绕线布线|与柔性成形','焊接与涂覆','加工与|表面修整','检测与测试','设备操控|与上下料','包装与|物料流转'];
  const family=i=>breaks[i]?.replace('|','')===DATA.groups[i].name?breaks[i].split('|').map(esc).join('<wbr>'):esc(DATA.groups[i].name);
  const head=DATA.objects.map((o,j)=>`<th scope="col">${button(-1,j,columns[j],esc(o.slice(0,2))+'<br>'+esc(o.slice(2)))}</th>`).join('');
  const body=grid.map((row,i)=>`<tr style="--family:${palette[i][0]}">
    <th scope="row">${button(i,-1,byFamily[i].length,`<span class="hm-key"><i>${num(i)}</i><span>${family(i)}</span></span>`)}</th>
    ${row.map((n,j)=>n?`<td class="hm-n">${button(i,j,n)}</td>`:'<td class="zero" aria-label="0">—</td>').join('')}
    <td class="hm-sum">${button(i,-1,byFamily[i].length)}</td>
  </tr>`).join('');
  $('#coverage-summary').textContent=`${total} 条工序，覆盖 ${covered} 种组合`;
  $('#matrix').innerHTML=`<div class="radial-plot">${graphic}</div>
   <div class="coverage-index">
    <p id="coverage-readout">选择图中的扇区或表中的数字，查看对应工序。</p>
    <table class="hm-grid" aria-label="各任务族在不同操作对象上的工序数量" aria-describedby="coverage-note">
      <thead><tr><th scope="col">操作任务族</th>${head}<th scope="col">合计</th></tr></thead>
      <tbody>${body}</tbody>
      <tfoot><tr><th scope="row">合计</th>${columns.map((n,j)=>`<td>${button(-1,j,n)}</td>`).join('')}<td>${button(-1,-1,total)}</td></tr></tfoot>
    </table>
   </div>`;
  bindCoverage(scopeName);
}
// A negative index denotes the corresponding margin (all families or all objects).
function bindCoverage(scopeName){
  const figure=$('.coverage-figure'),detail=$('#coverage-detail'),readout=$('#coverage-readout');
  const hint=readout.textContent,controls=[...figure.querySelectorAll('[data-coverage]')];
  const scopes=new Map();
  for(const el of controls){
    const key=el.dataset.coverage;
    if(scopes.has(key))continue;
    const [i,j]=key.split(':').map(Number);
    const rows=(i<0?classified:byFamily[i]).filter(r=>j<0||r.object===j);
    scopes.set(key,{i,j,rows,name:scopeName(i,j)});
  }
  const scopeOf=el=>el&&scopes.get(el.dataset.coverage);
  let active=null,origin=null,preview=null;
  function paint(){
    const target=preview||active;
    readout.textContent=target?`${target.name}　${target.rows.length} 条工序`:hint;
    for(const el of controls){
      const scope=scopeOf(el),{i,j}=scope;
      const match=target&&(target.i<0||target.i===i)&&(target.j<0||target.j===j);
      const axis=target&&target.i>=0&&target.j>=0&&
        ((i===target.i&&j<0)||(j===target.j&&i<0));
      el.classList.toggle('is-highlighted',!!match);
      el.classList.toggle('is-related',!!axis);
      el.classList.toggle('is-selected',scope===active);
      el.setAttribute('aria-expanded',String(scope===active));
    }
  }
  function collapse(){
    active=preview=null;
    detail.hidden=true;
    detail.replaceChildren();
    paint();
    origin?.focus({preventScroll:true});
    origin=null;
  }
  function select(el){
    const scope=scopeOf(el);
    if(scope===active){origin=el;collapse();return}
    active=scope;origin=el;preview=null;
    paint();
    const rows=scope.rows.slice().sort((a,b)=>mediaRank(a)-mediaRank(b));
    detail.innerHTML=`<div class="distribution-detail-heading">
      <div><strong>${esc(scope.name)}</strong><span>${rows.length} 条工序</span></div>
      <button type="button" aria-label="收起对应工序">收起 ×</button>
    </div>
    <div class="distribution-task-list">${rows.map(r=>`<button type="button" data-coverage-task="${esc(r.id)}">
      <span>${esc(r.name)}<small>${esc(r.id)} · ${esc(DATA.groups[r.group].name)} · ${esc(DATA.objects[r.object])}</small></span>
      <em>${['实拍视频','图片','文字记录'][mediaRank(r)]}</em><span aria-hidden="true">↗</span>
    </button>`).join('')}</div>`;
    detail.hidden=false;
    const close=detail.querySelector('button');
    close.onclick=collapse;
    detail.querySelectorAll('[data-coverage-task]').forEach(b=>b.onclick=()=>openFieldTask(b.dataset.coverageTask));
    if(el.matches(':focus-visible'))close.focus({preventScroll:true});
    detail.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'});
  }
  function highlight(scope){
    if(preview!==scope){preview=scope;paint()}
  }
  for(const el of controls){
    // A scroll after selection can move another bar under a stationary pointer.
    el.onpointermove=e=>{if(e.pointerType!=='touch')highlight(scopeOf(el))};
    el.onpointerleave=()=>highlight(null);
    el.onfocus=()=>{if(el.matches(':focus-visible'))highlight(scopeOf(el))};
    el.onblur=()=>highlight(null);
    el.onclick=()=>select(el);
    if(el instanceof SVGElement)el.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)select(el)}
    };
  }
  figure.onkeydown=e=>{if(e.key==='Escape'&&active){e.preventDefault();collapse()}};
}
$('#branches').innerHTML=DATA.groups.map((g,i)=>`<div class="branch"><button class="family-link" data-branch-family="${i}">${g.name}<span>${g.en}</span></button><div class="branch-items">${EDITORIAL[i].branches.map((b,j)=>`<button data-branch="${i},${j}"><strong>${b[0]} <small>${byFamily[i].filter(r=>r.branch===j).length}</small></strong>${b[1]}</button>`).join('')}</div></div>`).join('');$$('[data-branch-family]').forEach(b=>b.onclick=()=>chooseFamily(+b.dataset.branchFamily,-1,true));$$('[data-branch]').forEach(b=>b.onclick=()=>{const [i,j]=b.dataset.branch.split(',').map(Number);chooseFamily(i,j,true)});
const films=[
  ['DS2026042304','组装上滚针轴承'],
  ['DS20260915161','线束盘线收圈'],
  ['DS20261015282','前叉/车把装配'],
  ['DS2026050820','电源接口接线'],
  ['DS20260929212','螺丝锁附'],
  ['DS2026050827','电路板视检'],
  ['DS20260929214','泡棉取模'],
  ['DS20261012229','配件包装'],
  ['DS20261026337','三轮车控制器组装'],
  ['DS20261012225','喷嘴压紧'],
  ['DS20260915162','线束剥皮压接'],
  ['DS20261113372','柔性线束排线'],
  ['DS20260929213','注塑件修边'],
  ['DS20261022334','整车调试'],
  ['DS20261008217','断路器装配'],
  ['DS20261014257','车架铭牌安装']
];
$('#film-caption-count').textContent=films.length+' 项工序 · 5 秒循环';
$('#filmstrip').innerHTML=films.map(([id,title],i)=>{
  const m=MEDIA[id],caption=esc(title);
  return `<button type="button" data-task="${id}" aria-label="放大查看${caption}动图" aria-haspopup="dialog">
    <img src="${esc(m.poster)}" data-still="${esc(m.poster)}" data-animated="${esc(m.loop)}" alt="${caption}" decoding="async">
    <span class="film-label"><small>OBSERVATION ${num(i)}</small>${caption}</span>
  </button>`;
}).join('');
function openFieldTask(id){
  const r=DATA.rows.find(row=>row.id===id);
  if(!r)return;
  current=r.group;subtype=-1;expanded=false;selected=r;
  renderFamily();
  $('#case-study').scrollIntoView({block:'start'});
  const heading=$('#case-study h4');
  if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
}
$('#prev').onclick=()=>chooseFamily((current+7)%8);$('#next').onclick=()=>chooseFamily((current+1)%8);$('#expand').onclick=()=>{expanded=!expanded;renderSearch()};$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('#full').textContent='请用浏览器全屏'}};document.addEventListener('fullscreenchange',()=>$('#full').textContent=document.fullscreenElement?'退出全屏':'全屏展示');chooseFamily(current);renderMatrix();

$('#action-distribution-root').innerHTML=actionDistributionMarkup();bindActionDistribution();

const $=id=>document.getElementById(id);
const arena=$('arena'), basket=$('basket'), status=$('status');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const items=new Map(), picked=new Set();
let size=65, width=0, height=0, raf=0, lastTick=0, quietFrames=0, gesture, tilt=0, motionEnabled=false;
const stateKey='cook-lab-basket';
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}
}
function save(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));}catch{}
}
function make(tag,text,className){
  const el=document.createElement(tag);
  if(text) el.textContent=text;
  if(className) el.className=className;
  return el;
}
const emoji=name=>Object.hasOwn(DICT,name)?DICT[name]:'🥣';
function announce(message){status.textContent=message;}
function bounds(){
  width=arena.clientWidth;height=arena.clientHeight;
  size=Math.max(45,Math.min(68,Math.floor(width/6.4)));
  arena.style.setProperty('--coin',size+'px');
  if(reduced.matches) layoutStill();
  wake();
}
function layoutStill(){
  const cols=Math.max(1,Math.floor(width/(size+3)));
  [...items.values()].forEach((item,index)=>{
    item.x=5+(index%cols)*(size+3);
    item.y=Math.max(0,height-(Math.floor(index/cols)+1)*(size+4));
    draw(item);
  });
}
function draw(item){item.el.style.transform='translate('+item.x+'px,'+item.y+'px)';}
function spawn(name,drop=true){
  const el=make('button','','food');
  el.type='button';el.setAttribute('aria-label','添加'+name);
  const icon=make('b',emoji(name));icon.setAttribute('aria-hidden','true');
  el.append(icon,make('span',name));
  const item={name,el,x:Math.random()*Math.max(0,width-size),y:drop?-size-Math.random()*height*.55:0,vx:(Math.random()-.5)*3,vy:0};
  items.set(name,item);arena.append(el);draw(item);
  el.addEventListener('click',()=>{if(!item.suppressClick) collect(item);});
  el.addEventListener('pointerdown',event=>startDrag(event,item));
  if(reduced.matches) layoutStill();
  wake();
}
function constrain(item){
  const right=Math.max(0,width-size), floor=height-size-4;
  if(item.x<0){item.x=0;if(item.vx<0)item.vx*=-.48;}
  if(item.x>right){item.x=right;if(item.vx>0)item.vx*=-.48;}
  if(item.y>floor){
    item.y=floor;
    if(item.vy>0)item.vy=item.vy<1.7?0:-item.vy*.34;
    item.vx*=.85;
  }
}
function collide(a,b){
  const dx=b.x-a.x,dy=b.y-a.y;
  const squared=dx*dx+dy*dy;
  if(squared>=size*size)return;
  const distance=Math.sqrt(squared);
  const x=distance>.001?dx/distance:1;
  const y=distance>.001?dy/distance:0;
  const shift=(size-distance)*.5;
  a.x-=x*shift;a.y-=y*shift;
  b.x+=x*shift;b.y+=y*shift;
  const speed=(a.vx-b.vx)*x+(a.vy-b.vy)*y;
  if(speed>0){
    const impulse=speed*(speed>2?.63:.5);
    a.vx-=impulse*x;a.vy-=impulse*y;
    b.vx+=impulse*x;b.vy+=impulse*y;
  }
}
function tick(now){
  raf=0;
  const dt=Math.max(.1,Math.min(1.8,lastTick?(now-lastTick)/16.67:1));
  lastTick=now;
  const list=[...items.values()].filter(item=>!item.held);
  const previous=list.map(({x,y})=>[x,y]);
  const step=dt/2;
  for(let substep=0;substep<2;substep++){
    for(const item of list){
      item.vx=(item.vx+tilt*.15*step)*.994;
      item.vy=(item.vy+.72*step)*.998;
      item.x+=item.vx*step;item.y+=item.vy*step;
      constrain(item);
    }
    for(let pass=0;pass<5;pass++){
      for(let i=0;i<list.length;i++){
        for(let j=i+1;j<list.length;j++)collide(list[i],list[j]);
      }
      for(const item of list)constrain(item);
    }
  }
  let moving=false;
  for(const [index,item] of list.entries()){
    const [x,y]=previous[index];
    moving ||= Math.abs(item.x-x)+Math.abs(item.y-y)>.19 ||
      Math.abs(item.vx)+Math.abs(item.vy)>.8;
    draw(item);
  }
  quietFrames=moving||Math.abs(tilt)>.1?0:quietFrames+1;
  if(quietFrames<9&&!document.hidden)raf=requestAnimationFrame(tick);
  else lastTick=0;
}
function wake(explicit=false){
  if(!raf&&(!reduced.matches||explicit===true)&&!document.hidden){
    quietFrames=0;lastTick=0;
    raf=requestAnimationFrame(tick);
  }
}
function collect(item){
  if(!items.delete(item.name))return;
  const focused=document.activeElement===item.el;
  item.el.remove();picked.add(item.name);renderBasket();
  if(focused)(arena.querySelector('button')??$('cook')).focus({preventScroll:true});
  announce(item.name+'已放进菜篮');
}
function remove(name){picked.delete(name);spawn(name);renderBasket();announce(name+'已放回实验台');}
function renderBasket(){
  $('empty').hidden=picked.size>0;
  $('count').textContent=picked.size+' 样';
  $('available').textContent=items.size+' 样食材';
  $('cook').disabled=$('clear').disabled=!picked.size;
  const chips=$('picked');
  chips.replaceChildren();
  for(const name of picked){
    const chip=make('button',emoji(name)+' '+name+' ×');
    chip.setAttribute('aria-label','移除'+name);
    chip.onclick=()=>{remove(name);(chips.querySelector('button')??items.get(name).el).focus({preventScroll:true});};
    chips.append(chip);
  }
  save(stateKey,[...picked]);
}
function startDrag(event,item){
  if(event.button!==0||gesture)return;
  const pointer=event.pointerId,x=event.clientX,y=event.clientY;
  let ghost;
  gesture=item;
  item.suppressClick=false;
  item.el.setPointerCapture(pointer);
  function move(e){
    if(e.pointerId!==pointer)return;
    if(!ghost && Math.hypot(e.clientX-x,e.clientY-y)<7)return;
    if(!ghost){
      ghost=item.el.cloneNode(true);ghost.removeAttribute('aria-label');ghost.setAttribute('aria-hidden','true');
      ghost.tabIndex=-1;ghost.classList.add('dragging');ghost.style.setProperty('--coin',size+'px');
      item.held=true;
      item.el.style.opacity='0';document.body.append(ghost);
      wake();
    }
    ghost.style.transform='translate('+(e.clientX-size/2)+'px,'+(e.clientY-size/2)+'px)';
    if(e.clientY>innerHeight-50)window.scrollBy(0,13);
    basket.classList.toggle('hot',insideBasket(e));
  }
  function end(e){
    if(e.pointerId!==pointer)return;
    const dragged=Boolean(ghost), dropped=dragged&&e.type==='pointerup'&&insideBasket(e);
    ghost?.remove();item.el.style.opacity='';item.held=false;basket.classList.remove('hot');
    gesture=null;
    item.suppressClick=dragged;
    item.el.removeEventListener('pointermove',move);
    item.el.removeEventListener('pointerup',end);
    item.el.removeEventListener('pointercancel',end);
    if(dropped)collect(item);
    else if(dragged&&e.type==='pointerup'){
      const box=arena.getBoundingClientRect();
      item.x=Math.max(0,Math.min(width-size,e.clientX-box.left-size/2));
      const releaseY=e.clientY-box.top-size/2;
      item.y=releaseY>height-size?-size:Math.max(-size,releaseY);
      item.vx=0;item.vy=0;
      draw(item);wake(true);
    } else if(dragged)wake(true);
    setTimeout(()=>{item.suppressClick=false;},0);
  }
  item.el.addEventListener('pointermove',move);
  item.el.addEventListener('pointerup',end);
  item.el.addEventListener('pointercancel',end);
}
function insideBasket(e){
  const r=basket.getBoundingClientRect();
  return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
}
function shake(){
  for(const item of items.values()){
    if(item.held)continue;
    item.vx+=(Math.random()-.5)*19;
    item.vy-=7+Math.random()*16;
  }
  wake(true);
  announce('食材已打乱');
}
async function enableMotion(){
  if(motionEnabled||!window.DeviceMotionEvent)return;
  motionEnabled=true;
  if(typeof DeviceMotionEvent.requestPermission==='function'){
    try{if(await DeviceMotionEvent.requestPermission()!=='granted')return;}catch{return;}
  }
  let previous=0;
  addEventListener('devicemotion',event=>{
    const a=event.acceleration;
    if(a&&Math.hypot(a.x??0,a.y??0,a.z??0)>14&&Date.now()-previous>650){previous=Date.now();shake();}
  });
  addEventListener('deviceorientation',event=>{
    if(event.gamma==null)return;
    tilt=Math.max(-1,Math.min(1,event.gamma/45));wake();
  });
}
$('shake').onclick=()=>{shake();enableMotion();};
$('clear').onclick=()=>{for(const name of picked)spawn(name);picked.clear();renderBasket();$('ingredient').focus();announce('菜篮已清空');};
$('ingredient-form').onsubmit=event=>{
  event.preventDefault();
  const input=$('ingredient'),name=input.value.trim();
  if(!name)return;
  if(picked.has(name)){announce(name+'已在菜篮里');return;}
  if(!items.has(name))spawn(name);
  renderBasket(); input.value=''; items.get(name).el.focus({preventScroll:true});announce('找到'+name+'，按回车加入菜篮');
};
new ResizeObserver(bounds).observe(arena);
reduced.addEventListener('change',bounds);
document.addEventListener('visibilitychange',wake);
for(const name of read(stateKey,[]))if(typeof name==='string'&&name.trim())picked.add(name);
bounds();
for(const name of START)if(!picked.has(name))spawn(name);
renderBasket();

const preferences=$('preferences'), results=$('results'), config=$('config'), dishRegion=$('recipes');
const configKey='cook-lab-ai';
for(const button of document.querySelectorAll('[data-close]'))button.onclick=()=>button.closest('dialog').close();
$('settings').onclick=()=>{
  const values=read(configKey,{});
  for(const name of ['url','model','key'])config.elements[name].value=values[name]??'';
  config.elements.mode.value=values.mode==='custom'?'custom':'builtin';
  preferences.showModal();
};
$('reset-config').onclick=event=>{event.preventDefault();save(configKey,{});for(const name of ['url','model','key'])config.elements[name].value='';preferences.close();};
config.onsubmit=event=>{
  event.preventDefault();
  const values=Object.fromEntries(new FormData(config));
  if(values.mode==='custom'&&values.url&&!/^https:\/\//i.test(values.url)){
    config.elements.url.setCustomValidity('请输入 HTTPS 接口地址');
    config.elements.url.reportValidity();return;
  }
  save(configKey,values);preferences.close();
};
config.elements.url.oninput=()=>config.elements.url.setCustomValidity('');
function localRecipes(names){
  const ranked=DISHES.map(d=>{
    const uses=d.need.map(group=>names.find(n=>group.includes(n)));
    return {d,uses,matched:uses.filter(Boolean).length};
  }).filter(entry=>entry.matched>0).sort((a,b)=>Number(b.matched===b.uses.length)-Number(a.matched===a.uses.length)||b.matched-a.matched);
  return ranked.slice(0,3).map(({d,uses})=>({name:d.n,time:d.t,uses:uses.filter(Boolean),extra:[...d.need.filter((_,i)=>!uses[i]).map(group=>group[0]),...d.extra],steps:d.s}));
}
async function askAI(names,cfg,signal){
  const headers={'Content-Type':'application/json'};
  const gemini=new URL(cfg.url).hostname==='generativelanguage.googleapis.com';
  if(gemini&&!cfg.key?.trim())throw Error('请在 AI 设置中填写 Gemini API Key');
  if(cfg.key?.trim())headers.Authorization='Bearer '+cfg.key.trim();
  const prompt='请根据这些食材推荐1到3道可做的家常菜：'+JSON.stringify(names)+'。只输出 JSON 对象，recipes 数组里的每项包含 name、time、uses、extra、steps。uses、extra 和 steps 是字符串数组。额外食材及用量标入 extra。';
  const body={model:cfg.model.trim(),messages:[{role:'user',content:prompt}]};
  if(gemini){
    body.response_format={type:'json_object'};
    body.reasoning_effort='minimal';
  }
  const response=await fetch(cfg.url.trim(),{method:'POST',headers,signal,body:JSON.stringify(body)});
  if(!response.ok){
    const hints={400:'请求或配置有误',401:'密钥验证失败',403:'当前密钥或项目无权访问',404:'接口地址或模型不存在',429:'额度或请求频率达到上限'};
    throw Error((hints[response.status]??'服务请求失败')+'（HTTP '+response.status+'）');
  }
  const data=await response.json(),content=data.choices[0].message.content;
  let recipes;
  try{recipes=JSON.parse(content.slice(content.indexOf('{'),content.lastIndexOf('}')+1)).recipes;}
  catch{throw Error('AI 没有返回可读取的菜谱');}
  if(!Array.isArray(recipes)||!recipes.length||recipes.some(r=>typeof r.name!=='string'||!['uses','extra','steps'].every(k=>Array.isArray(r[k])&&r[k].every(v=>typeof v==='string'))))throw Error('菜谱格式无效');
  return recipes.slice(0,3);
}
async function askBuiltIn(names,signal){
  if(names.length>12)throw Error('内置 Gemini 每次最多使用 12 样食材');
  const response=await fetch('https://cook-lab-recipe-api.extraordinarycicada32.chatgpt.site/recipe',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({ingredients:names}),signal,
  });
  if(response.status===429)throw Error('共享 Gemini 暂时达到用量上限');
  if(response.status===400)throw Error('请使用简短的食材名称');
  if(!response.ok)throw Error('内置 Gemini 暂时不可用');
  const data=await response.json();
  if(!Array.isArray(data.recipes)||!data.recipes.length)throw Error('内置 Gemini 没有返回菜谱');
  return data.recipes;
}
function showRecipes(recipes,note){
  dishRegion.replaceChildren(make('p',note,'source'));
  for(const recipe of recipes){
    const card=make('article','','recipe');
    const heading=make('div','','recipe-heading');
    heading.append(make('h3',recipe.name));
    if(recipe.time)heading.append(make('p',recipe.time));
    const instructions=make('div','','recipe-instructions');
    if(recipe.uses.length)instructions.append(make('p','篮中食材 · '+recipe.uses.join('、')));
    if(recipe.extra.length)instructions.append(make('p','还需准备 · '+recipe.extra.join('、')));
    const steps=make('ol');
    for(const step of recipe.steps)steps.append(make('li',step));
    instructions.append(steps);
    card.append(heading,instructions);dishRegion.append(card);
    addDishPhoto(card,recipe.name);
  }
  if(!recipes.length)dishRegion.append(make('p','内置菜谱暂时没有匹配。试试加入番茄、鸡蛋、土豆、青椒或米饭。'));
}
let request;
results.addEventListener('close',()=>{request?.abort();request=null;});
$('cook').onclick=async()=>{
  const names=[...picked],cfg=read(configKey,{});
  dishRegion.replaceChildren(make('p','正在搭配今晚的菜单…'));
  results.showModal();
  const custom=cfg.mode==='custom'&&Boolean(cfg.url&&cfg.model);
  const active=request=new AbortController();
  const timeout=setTimeout(()=>active.abort(),40000);
  try{
    const recipes=custom ? await askAI(names,cfg,active.signal) : await askBuiltIn(names,active.signal);
    if(request===active)showRecipes(recipes,custom?'自定义 AI 菜谱':'Gemini 3.5 Flash-Lite · AI 菜谱');
  }catch(error){
    const reason=active.signal.aborted?'AI 响应超时（40 秒）':error instanceof TypeError?'浏览器未能连到 AI 服务':error.message;
    if(request===active)showRecipes(localRecipes(names),reason+'。已切换到内置菜谱。');
  }finally{clearTimeout(timeout);}
};

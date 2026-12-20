/* music.js */
/* Recorded sounds are only requested after an explicit user gesture. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
let cfg={song:'piano',bg:32,air:22,fx:30},enabled=false,ducked=false,ctx,running=0,birdTimer,nextRake=0;
let tracks=new Map(),effects=new Map();
const musicNames=['piano','oboro','shizima','minamo'];
try{let old=JSON.parse(localStorage.getItem('gy-listen'));if(old&&musicNames.includes(old.song)&&['bg','air','fx'].every(k=>typeof old[k]==='number'&&old[k]>=0&&old[k]<=100))cfg=old}catch{}
function save(){try{localStorage.setItem('gy-listen',JSON.stringify(cfg))}catch{}}
function mixer(current){
 const el=current.el;current.gain=null;
 if(ctx&&location.protocol!=='file:')try{let src=ctx.createMediaElementSource(el);current.gain=ctx.createGain();current.gain.gain.value=0;src.connect(current.gain);current.gain.connect(ctx.destination);el.volume=1}catch{}
}
function deck(n,oneshot=false){
 let pool=oneshot?effects:tracks;
 if(!pool.has(n)){
  let el=new Audio();el.loop=!oneshot;el.preload='none';el.playsInline=true;el.volume=0;
  let d={el,frame:0,gain:null};mixer(d);el.src='assets/'+n+'.mp3';pool.set(n,d)
 }
 return pool.get(n)
}
function level(d,val,ms=500){
 let to=Math.max(0,Math.min(1,val));cancelAnimationFrame(d.frame);clearTimeout(d.timer);
 if(d.gain&&ctx){
  const param=d.gain.gain,t=ctx.currentTime;param.cancelScheduledValues(t);param.setValueAtTime(param.value,t);param.linearRampToValueAtTime(to,t+ms/1000);
 }else{
  let t=performance.now(),from=d.el.volume;
  function step(now){let k=Math.min(1,(now-t)/Math.max(ms,1));d.el.volume=Math.max(0,Math.min(1,from+(to-from)*k));if(k<1)d.frame=requestAnimationFrame(step)}
  d.frame=requestAnimationFrame(step)
 }
 if(to===0)d.timer=setTimeout(()=>{d.el.pause()},ms+30)
}
function show(){
 $('audioToggle').setAttribute('aria-pressed',enabled);$('audioToggle').title=(enabled?'关闭':'开启')+'庭音';
 $('audioToggle').setAttribute('aria-label',$('audioToggle').title);$('playMix').textContent=$('audioToggle').title;
 for(let b of $('trackChoose').children)b.setAttribute('aria-pressed',b.dataset.song===cfg.song);
 for(const b of document.querySelectorAll('[data-listen]')){
  const playing=enabled&&cfg.bg>0&&cfg.song===b.dataset.listen;
  b.setAttribute('aria-pressed',playing);b.lastElementChild.textContent=playing?'暂停':'播放'
 }
}
function can(){return enabled&&!ducked&&!document.hidden}
function start(n,g){
 let d=deck(n);if(d.el.paused&&g>0)d.el.play().catch(e=>{if(can()&&n===cfg.song&&e.name!=='AbortError'){window.Garden?.notice('此处配乐未能播放，请重新开启或换一首。');enabled=false;update()}});level(d,g,740)
}
function sfx(name,tune=1){
 if(!can()||!cfg.fx&&name!=='bird')return;
 if(name==='rake'&&performance.now()<nextRake)return;
 if(name==='rake')nextRake=performance.now()+470;
 let d=deck(name,true),el=d.el;if(!el.paused)el.pause();
 el.currentTime=0;el.playbackRate=name==='bird'?1:Math.min(1.38,Math.max(.76,tune));level(d,name==='bird'?cfg.air*.0058:cfg.fx*(name==='drop'?.005:.0068),27);el.play().catch(()=>{});
}
function later(){clearTimeout(birdTimer);if(can()&&cfg.air)birdTimer=setTimeout(()=>{if(can()&&cfg.air)sfx('bird');later()},running++?49000+Math.random()*23000:8000)}
function update(){
 show();const live=can();
 if(live){if(cfg.bg)start(cfg.song,cfg.bg*.0063);if(cfg.air)start('rustle',cfg.air*.006)}
 for(let [name,d] of tracks)if(!live||!(name===cfg.song&&cfg.bg||name==='rustle'&&cfg.air))level(d,0,document.hidden?0:550);
 for(let [name,d] of effects)if(!live||(name==='bird'?!cfg.air:!cfg.fx))level(d,0,100);
 later()
}
function toggle(){
 enabled=!enabled;
 if(enabled){
   if(!ctx)try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch{}
   ctx?.resume().catch(()=>{});
   if(!cfg.bg&&!cfg.fx&&!cfg.air){cfg.bg=32;$('bgLevel').value=32;save()}
 }
 update()
}
$('playMix').onclick=$('audioToggle').onclick=toggle;
function selectSong(name){
 if(!cfg.bg){cfg.bg=32;$('bgLevel').value=32}
 cfg.song=name;save();if(!enabled)toggle();else update()
}
for(const b of $('trackChoose').children)b.onclick=()=>selectSong(b.dataset.song);
for(const b of document.querySelectorAll('[data-listen]'))b.onclick=()=>{
 if(enabled&&cfg.bg&&cfg.song===b.dataset.listen)toggle();else selectSong(b.dataset.listen)
};
for(let k of ['bg','air','fx']){let box=$(k+'Level');box.value=cfg[k];box.oninput=()=>{cfg[k]=+box.value;save();update()}}
window.GardenAudio={duck(state){ducked=!!state;update()},sfx};
document.addEventListener('visibilitychange',()=>{if(document.hidden){for(let x of [...tracks.values(),...effects.values()])x.el.pause();clearTimeout(birdTimer)}else update()});
show()
})();
;
/* home.js */
(()=>{'use strict';
const $=id=>document.getElementById(id),list=s=>Array.from(document.querySelectorAll(s));
let active=false,sky=0,index=0,dustOn=false,frame=0,introOpen=false,pos=0;
const root=document.documentElement,photos=list('.gy-photo'),lights=list('[data-sky]'),spots=list('#gySpots button'),topics=list('.gy-topic article'),captions=['近景　／　01','近景　／　02','中景　／　03','中景　／　04','远景　／　05'];
function change(kind=null){
 const far=kind==='far',near=kind==='near',macro=$('gyMacro');
 if(near&&!macro.hasAttribute('src'))macro.src=macro.dataset.src;
 $('gyFar').setAttribute('aria-pressed',far);$('gyNear').setAttribute('aria-pressed',near);
 $('gyFar').textContent=far?'展露远山':'遮住远山';$('gyNear').textContent=near?'退回廊下':'近看砂面';
 $('gyFlap').classList.toggle('shown',far);macro.classList.toggle('shown',near);
 macro.setAttribute('aria-hidden',!near);$('gySpots').classList.toggle('folded',near);$('gySpots').inert=near;
 spots[4].inert=far;spots[4].classList.toggle('dimmed',far)
}
$('gyNear').onclick=()=>{const toggled=$('gyNear').getAttribute('aria-pressed')==='true';view(0);if(!toggled)change('near')};
$('gyFar').onclick=()=>{const hidden=$('gyFar').getAttribute('aria-pressed')==='true';view(hidden?4:3);if(!hidden)change('far')};
function view(i){
 change();
 index=(i+topics.length)%topics.length;spots.forEach((x,j)=>x.setAttribute('aria-pressed',j===index));topics.forEach((n,j)=>n.hidden=index!==j);$('gyPlace').textContent=captions[index]
}
spots.forEach((n,i)=>n.onclick=()=>view(i));list('.gy-shifters button').forEach((n,i)=>n.onclick=()=>view(index+(i?1:-1)));
lights.forEach((n,i)=>n.onclick=async()=>{
 sky=i;let o=photos[i];if(!o.hasAttribute('src'))o.src=o.dataset.src;
 try{if(!o.complete)await o.decode();if(sky!==i)return;
 photos.forEach((p,k)=>{p.classList.toggle('is-lit',i===k);p.setAttribute('aria-hidden',i!==k)});lights.forEach((p,k)=>p.setAttribute('aria-pressed',i===k))
 }catch{window.Garden?.notice('当前图版未能载入，请重试。')}
});
function quiet(on){
 introOpen=on;root.classList.toggle('gy-rest',on);
 const btn=$('gyQuiet');btn.setAttribute('aria-pressed',on);btn.lastElementChild.textContent=on?'退出静观':'静观';
 for(let el of list('.gy-calligraphy,.gy-lights,.gy-down,#mast,.gy-reading,#nextPart,.gx-foot')) el.inert=on;
 if(on){pos=scrollY;scrollTo({top:0,behavior:'instant'});btn.focus({preventScroll:true})}
 else if(active)scrollTo({top:pos,behavior:'instant'})
}
$('gyQuiet').onclick=()=>quiet(!introOpen);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&introOpen)quiet(false)});
function loadFigure(n){if(n&&!n.hasAttribute('src'))n.src=n.dataset.src}
const onScreen=new IntersectionObserver(rows=>{for(const row of rows)if(row.isIntersecting){loadFigure(row.target);onScreen.unobserve(row.target)}},{rootMargin:'215px 0px'});
onScreen.observe($('gyOverview'));for(const photo of list('.gy-contents img[data-cover]'))onScreen.observe(photo);
const note=['<a href="#book/ryoan-history">《都林泉名胜图会》卷四　·　京都大学藏</a>','<a href="#book/ryoan">龙安寺　·　lumoplank 摄，CC0</a>','耙纹细部　·　数字创作','廊下空庭　·　造庭画面'];
list('.gy-contents>div>a').forEach((n,i)=>{
 function pick(){list('.gy-contents figure img').forEach((img,j)=>{if(i===j&&img.getClientRects().length)loadFigure(img);img.classList.toggle('is-on',i===j);img.setAttribute('aria-hidden',i!==j)});$('gyPhotoNote').innerHTML=note[i]}
 n.addEventListener('mouseenter',pick);n.addEventListener('focus',pick)
});
let canvas=$('gyDust'),ctx=canvas.getContext('2d'),m=matchMedia('(prefers-reduced-motion: reduce)'),last=0;
const motes=Array.from({length:55},()=>[Math.random(),Math.random(),.5+Math.random(),Math.random()*2*Math.PI]);
function resize(){if(!active||m.matches)return;let box=canvas.getBoundingClientRect();canvas.width=box.width*Math.min(devicePixelRatio,1.5);canvas.height=box.height*Math.min(devicePixelRatio,1.5)}
function animate(t){
 frame=requestAnimationFrame(animate);if(t-last<45)return;last=t;
 const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
 const sec=t*.001;
 if(sky===0){let v=.92+.06*Math.cos(.35*sec);let g=ctx.createRadialGradient(w*v,-.14*h,0,w*v,0,w*.46);g.addColorStop(0,'rgba(255,220,142,'+(.095+.048*Math.sin(.54*sec))+')');g.addColorStop(1,'rgba(255,225,160,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h*.65)}
 for(let [x,y,r,p] of motes){
  let a=.23+.2*Math.cos(.55*sec+r*7+p);let dx=x*w+w*.02*Math.sin(sec*.14*r+p),dy=h*((y+1-sec*.004*r%1)%1)*.79;
  ctx.fillStyle='rgba('+(sky===2?'211,230,245,':'255,237,161,')+(a*(sky===2?.46:1))+')';ctx.beginPath();ctx.arc(dx,dy,r*w*.00077,0,Math.PI*2);ctx.fill()
 }
}
function tick(){cancelAnimationFrame(frame);if(active&&dustOn&&!m.matches&&!document.hidden)frame=requestAnimationFrame(animate)}
new IntersectionObserver(e=>{dustOn=e[0].isIntersecting;tick()}).observe(canvas);
document.addEventListener('visibilitychange',tick);addEventListener('resize',resize);m.addEventListener?.('change',()=>{resize();tick()});
addEventListener('garden:route',e=>{
 const {page,slug,restore}=e.detail;active=page==='home';if(introOpen)quiet(false);tick();if(!active)return;resize();
 if(!restore&&slug)requestAnimationFrame(()=>{if(!active)return;const dest=$(slug==='index'?'gyIndex':'lookHere');dest.tabIndex=-1;dest.focus({preventScroll:true});dest.scrollIntoView({block:'start',behavior:m.matches?'instant':'smooth'})});
});
})();
;
/* time.js */
(() => {
  'use strict';
  const page = document.getElementById('page-time');
  const story = page?.querySelector('.tm');
  if (!story) return;
  const one = (selector, root = page) => root.querySelector(selector);
  const all = (selector, root = page) => [...root.querySelectorAll(selector)];
  const rail = one('.tm-index');
  const stops = new Map(all('[data-tm-stop]').map(n => [n.dataset.tmStop, n]));
  const sections = all('.tm-era');
  const steps = all('a', rail);
  const folios = all('[data-tm-pair]');
  const reader = one('#tm-viewer');
  const stage = one('.tm-stage', reader);
  const holder = one('.tm-viewport', reader);
  const plate = one('img', holder);
  const mark = one('.tm-locator', holder);
  const choices = one('[data-tm-choices]', reader);
  const look = one('[data-tm-look]', reader);
  const minus = one('[data-tm-minus]', reader);
  const plus = one('[data-tm-plus]', reader);
  const header = one('#tm-viewtitle');
  const caption = one('[data-tm-info]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let railPending = 0, jumpPending = 0, active = -1, navHeight = 0;
  const updateRail = () => {
    railPending = 0;
    if (page.hidden) return;
    const threshold = navHeight + rail.offsetHeight + Math.min(95, innerHeight / 5);
    let next = 0;
    for (let i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= threshold) next = i;
    }
    if (next === active) return;
    steps[active]?.removeAttribute('aria-current');
    steps[next].setAttribute('aria-current','location');
    active = next;
  };
  function onScroll() {
    if (!page.hidden && !railPending) railPending = requestAnimationFrame(updateRail);
  }
  function measure() {
    if (page.hidden) return;
    navHeight = parseFloat(getComputedStyle(rail).top) || 0;
    onScroll();
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', measure, {passive:true});
  window.addEventListener('garden:route', ({detail:{page:next,slug,restore}}) => {
    cancelAnimationFrame(jumpPending);
    if (next !== 'time') return;
    measure();
    const stop = stops.get(slug);
    if (restore) return;
    if (!stop) {
      const screen = one('.tm-screen');
      if (!reduced.matches) screen.classList.add('tm-unfold');
      return;
    }
    jumpPending = requestAnimationFrame(() => {
      if (page.hidden) return;
      stop.focus({preventScroll:true});
      stop.scrollIntoView({block:'start', behavior:'instant'});
      onScroll();
    });
  });

  // The paper, reference links and marked text remain real HTML at every size.
  function drawMark(box, numbers) {
    if (!numbers) { box.hidden = true; return }
    const [x,y,w,h] = numbers.split(' ').map(Number);
    Object.assign(box.style, {
      left: x * 100 + '%', top: y * 100 + '%',
      width: w * 100 + '%', height: h * 100 + '%'
    });
    box.hidden = false;
  }
  for (const open of all('[data-tm-box]',story)) {
    const frame = document.createElement('span');
    frame.className = 'tm-locator';
    frame.setAttribute('aria-hidden','true');
    drawMark(frame,open.dataset.tmBox);
    open.append(frame);
  }
  function showLeaf(pair, idx) {
    const leaves = all('[data-tm-leaf]',pair);
    leaves.forEach((leaf,i) => { leaf.hidden = i !== idx });
    all('[data-tm-swap]',pair).forEach((tab,i) => tab.setAttribute('aria-pressed',String(i === idx)));
    return leaves[idx];
  }
  function useArrows(event) {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const current = event.target.closest('button');
    if (!current || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    const buttons = all('button',event.currentTarget);
    const n = buttons.length;
    const pos = buttons.indexOf(current);
    const idx = event.key === 'Home' ? 0 : event.key === 'End' ? n-1 :
      (pos + (event.key === 'ArrowLeft' ? n-1 : 1)) % n;
    event.preventDefault();
    event.stopPropagation();
    buttons[idx].focus({preventScroll:true});
    buttons[idx].click();
  }
  for (const pair of folios) {
    one('.tm-tabs',pair).addEventListener('keydown', useArrows);
    for (const swap of all('[data-tm-swap]',pair)) {
      swap.addEventListener('click', () => showLeaf(pair,Number(swap.dataset.tmSwap)));
    }
  }

  // Keep one image coordinate under the pointer, even on a two-finger pinch.
  const clamp = (v, lo, hi) => Math.min(hi,Math.max(lo,v));
  let pair = null, current = null, focusMode = false;
  let sourceWidth = 0, sourceHeight = 0;
  let width = 1, height = 1, fitW = 1, fitH = 1, maxZoom = 8;
  let zoom = 1, left = 0, top = 0;
  const contacts = new Map();
  let tap = null, lastTap = null;
  function apply() {
    const w = fitW * zoom, h = fitH * zoom;
    left = w <= width ? (width - w) / 2 : clamp(left,width-w,0);
    top = h <= height ? (height - h) / 2 : clamp(top,height-h,0);
    holder.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0) scale(' + zoom + ')';
    mark.style.setProperty('--tm-outline',2/zoom + 'px');
    stage.classList.toggle('tm-big',zoom > 1.001);
    minus.disabled = zoom <= 1.001;
    plus.disabled = zoom >= maxZoom - .001;
  }
  function fit() {
    width = Math.max(1,stage.clientWidth);
    height = Math.max(1,stage.clientHeight);
    const factor = Math.min(width / sourceWidth,height / sourceHeight);
    fitW = sourceWidth * factor;
    fitH = sourceHeight * factor;
    maxZoom = clamp(3 / factor,6,16);
    holder.style.width = fitW + 'px';
    holder.style.height = fitH + 'px';
  }
  function aim(u,v,k) {
    zoom = clamp(k,1,maxZoom);
    left = width / 2 - u * fitW * zoom;
    top = height / 2 - v * fitH * zoom;
    apply();
  }
  function center(showDetail) {
    focusMode = Boolean(showDetail && current?.dataset.tmFocus);
    if (!focusMode) { aim(.5,.5,1); return }
    const [u,v,k] = current.dataset.tmFocus.split(' ').map(Number);
    aim(u,v,k);
  }
  function scale(k, fromX=width/2, fromY=height/2, toX=fromX, toY=fromY) {
    const next = clamp(k,1,maxZoom);
    left = toX - (fromX - left) * next / zoom;
    top = toY - (fromY - top) * next / zoom;
    zoom = next;
    focusMode = false;
    apply();
  }
  function resize() {
    if (!reader.open || !current || (stage.clientWidth === width && stage.clientHeight === height)) return;
    const u = (width / 2 - left) / (fitW * zoom);
    const v = (height / 2 - top) / (fitH * zoom);
    fit();
    if (focusMode) center(true);
    else aim(u,v,zoom);
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
  else window.addEventListener('resize', resize);

  function setPlate(figure, detail) {
    current = one('[data-tm-open]',figure);
    const sample = one('img',current);
    sourceWidth = Number(sample.getAttribute('width'));
    sourceHeight = Number(sample.getAttribute('height'));
    header.textContent = current.dataset.tmTitle;
    plate.alt = sample.alt;
    plate.src = sample.currentSrc || sample.src;
    caption.textContent = one('figcaption > span',figure).textContent;
    const hint = one('[data-tm-detail]',figure);
    look.hidden = !hint;
    look.textContent = hint?.textContent || '';
    drawMark(mark,current.dataset.tmBox);
    for (const b of all('[data-tm-choice]',choices)) {
      b.setAttribute('aria-pressed',String(b.dataset.tmChoice === figure.dataset.tmLeaf));
    }
    if (!reader.open) reader.showModal();
    fit();
    center(detail);
  }
  function openReader(figure, detail) {
    pair = figure.closest('[data-tm-pair]');
    choices.replaceChildren();
    choices.hidden = !pair;
    if (pair) {
      const tabs = all('[data-tm-swap]',pair);
      all('[data-tm-leaf]',pair).forEach((leaf,i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.tmChoice = leaf.dataset.tmLeaf;
        button.textContent = tabs[i].textContent;
        button.addEventListener('click',() => setPlate(leaf,focusMode));
        choices.append(button);
      });
    }
    setPlate(figure,detail);
  }
  story.addEventListener('click', event => {
    const button = event.target.closest('[data-tm-open],[data-tm-detail]');
    if (!button) return;
    const detail = button.hasAttribute('data-tm-detail') || Boolean(event.target.closest('.tm-locator'));
    openReader(button.closest('figure'),detail);
  });
  choices.addEventListener('keydown',useArrows);
  one('[data-tm-close]').onclick = () => reader.close();
  reader.addEventListener('click', e => {
    if (e.target !== reader) return;
    const r = reader.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) reader.close();
  });
  reader.addEventListener('close', () => {
    if (reader.open) return;
    contacts.clear();
    pair = current = lastTap = tap = null;
    stage.classList.remove('tm-drag');
    plate.removeAttribute('src');
    choices.replaceChildren();
  });
  minus.onclick = () => scale(zoom / 1.45);
  plus.onclick = () => scale(zoom * 1.45);
  one('[data-tm-reset]').onclick = () => center(false);
  look.onclick = () => center(true);
  reader.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const key = event.key;
    if (key === '+' || key === '=') scale(zoom * 1.45);
    else if (key === '-' || key === '_') scale(zoom / 1.45);
    else if (key === '0') center(false);
    else if (key.startsWith('Arrow') && zoom > 1) {
      const n = event.shiftKey ? 125 : 50;
      if (key === 'ArrowLeft') left += n;
      if (key === 'ArrowRight') left -= n;
      if (key === 'ArrowUp') top += n;
      if (key === 'ArrowDown') top -= n;
      focusMode = false;
      apply();
    } else return;
    event.preventDefault();
  });

  function point(event) {
    const r = stage.getBoundingClientRect();
    return { x:event.clientX-r.left, y:event.clientY-r.top };
  }
  function metrics() {
    const [a,b] = contacts.values();
    if (!b) return {...a,length:0};
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,length:Math.hypot(a.x-b.x,a.y-b.y)};
  }
  const distance = (p,q) => Math.hypot(p.x-q.x,p.y-q.y);
  function toggleAt(x,y) {
    if (zoom > 1.01) center(false);
    else scale(2.5,x,y);
  }
  stage.addEventListener('wheel',event => {
    event.preventDefault();
    const {x,y} = point(event);
    const delta = clamp(event.deltaY*(event.deltaMode === 1 ? 16 : 1),-240,240);
    scale(zoom * Math.exp(-delta * .0025),x,y);
  },{passive:false});
  stage.addEventListener('dblclick',event => {
    // Mobile double taps are recognized below because the stage owns touch gestures.
    if (event.sourceCapabilities?.firesTouchEvents) return;
    const {x,y} = point(event);
    toggleAt(x,y);
  });
  stage.addEventListener('pointerdown',event => {
    if (event.button !== 0 || contacts.size >= 2) return;
    const p = point(event);
    contacts.set(event.pointerId,p);
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('tm-drag');
    if (contacts.size > 1) tap = lastTap = null;
    else if (event.pointerType === 'touch') tap = {...p,time:event.timeStamp};
  });
  stage.addEventListener('pointermove',event => {
    if (!contacts.has(event.pointerId)) return;
    const a = metrics(), p = point(event);
    contacts.set(event.pointerId,p);
    const b = metrics();
    if (tap && distance(tap,p)>8) tap = lastTap = null;
    if (a.length>2 && b.length>2) scale(zoom * b.length/a.length,a.x,a.y,b.x,b.y);
    else if (zoom>1) {
      left += b.x-a.x;
      top += b.y-a.y;
      if (!tap) focusMode = false;
      apply();
    }
  });
  function release(event) {
    if (!contacts.delete(event.pointerId)) return;
    if (event.type === 'pointerup' && tap && event.timeStamp-tap.time < 350) {
      if (lastTap && event.timeStamp-lastTap.time<380 && distance(tap,lastTap)<30) {
        toggleAt(tap.x,tap.y);
        lastTap = null;
      } else lastTap = tap;
    }
    tap = null;
    if (!contacts.size) stage.classList.remove('tm-drag');
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(name,release);
})();

;
/* visit.js */
/* 一庭山海 · 十庭十境. Text and links live in the article markup. */
(() => {
  'use strict';
  const root = document.querySelector('#page-visit');
  if (!root) return;
  const one = (q, parent = root) => parent.querySelector(q);
  const all = (q, parent = root) => Array.from(parent.querySelectorAll(q));
  const index = one('#vg-index');
  const stories = new Map(all('[data-vg-story]').map(a => [a.dataset.vgStory, a]));
  const leaves = all('[data-vg-leaf]');
  const points = all('[data-vg-point]');
  const switches = all('[data-vg-step]');
  const filters = all('[data-vg-filter]');
  const front = one('.vg-front');
  const imageLink = one('.vg-front-image', front);
  const frontImg = one('img', imageLink);
  const initial = leaves[0].dataset.vgLeaf;
  const reset = one('#vg-reset');
  const none = one('#vg-none');
  let featured = initial;
  let active = '';
  let noticeFrame = 0;
  const shortView = matchMedia('(max-width: 920px)');
  const atlasToggle = one('#vg-map-switch');
  const atlas = one('#vg-map');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function changeAtlas(expand) {
    atlasToggle.setAttribute('aria-expanded', String(expand));
    atlasToggle.replaceChildren(expand ? '收起 ' : '展开 ');
    const mark = document.createElement('span');
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = expand ? '−' : '＋';
    atlasToggle.append(mark);
    atlas.hidden = !expand;
  }
  changeAtlas(!shortView.matches);
  shortView.addEventListener('change', e => changeAtlas(!e.matches));
  atlasToggle.addEventListener('click', () => changeAtlas(atlas.hidden));

  function showPhotograph(slug, animate = true) {
    const story = stories.get(slug);
    if (!story) return;
    const leaf = leaves.find(item => item.dataset.vgLeaf === slug);
    const current = one('.vg-first img', story);
    const caption = one('.vg-front-caption a', front);
    const credit = one('.vg-first .vg-byline', story).cloneNode(true);
    imageLink.href = caption.href = '#visit/' + slug;
    imageLink.style.setProperty('--vg-focus',leaf.style.getPropertyValue('--vg-focus'));
    frontImg.setAttribute('src', current.getAttribute('src'));
    frontImg.alt = current.alt;
    frontImg.width = +current.getAttribute('width');
    frontImg.height = +current.getAttribute('height');
    one('.vg-small-no', caption).textContent = one('.vg-small-no', leaf).textContent;
    one('b', caption).textContent = one('h1', story).textContent;
    one('.vg-front-title', caption).textContent = one('.vg-first h2', story).textContent;
    one('.vg-source', front).replaceChildren(credit);
    for (const pin of points) pin.classList.toggle('vg-lit', pin.dataset.vgPoint === slug);
    if (featured !== slug && animate && !reduced.matches && frontImg.animate) {
      frontImg.getAnimations().forEach(anim => { if (anim.id === 'vg-fade') anim.cancel(); });
      frontImg.animate([{opacity:.6},{opacity:1}],{duration:420,id:'vg-fade',easing:'ease-out'});
    }
    featured = slug;
  }
  function stepPhoto(n) {
    const visible = leaves.filter(item => !item.hidden);
    if (visible.length < 2) return;
    const next = (visible.findIndex(el => el.dataset.vgLeaf === featured) + visible.length + n) % visible.length;
    showPhotograph(visible[next].dataset.vgLeaf);
  }
  switches.forEach(button => button.addEventListener('click', () => stepPhoto(+button.dataset.vgStep)));
  front.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key) || e.altKey || e.shiftKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    stepPhoto(e.key === 'ArrowRight' ? 1 : -1);
  });
  for (const pin of points) {
    const preview = () => {
      if (!pin.classList.contains('vg-dim')) showPhotograph(pin.dataset.vgPoint);
    };
    pin.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') preview(); });
    pin.addEventListener('focus', preview);
  }

  function applyFilters() {
    const visible = [];
    for (const leaf of leaves) {
      leaf.hidden = !filters.every(f => !f.value || leaf.dataset[f.dataset.vgFilter].split(' ').includes(f.value));
      if (!leaf.hidden) {
        leaf.dataset.vgLayout = String(visible.length % 4);
        visible.push(leaf.dataset.vgLeaf);
      }
    }
    for (const pin of points) pin.classList.toggle('vg-dim', !visible.includes(pin.dataset.vgPoint));
    for (const button of switches) button.disabled = visible.length < 2;
    const count = visible.length;
    one('#vg-number').textContent = '共 ' + count + ' 庭';
    const theme = one('[data-vg-filter="themes"]');
    const clipping = theme.value === '刈込';
    one('#vg-karikomi').hidden = !clipping;
    if (clipping) theme.setAttribute('aria-describedby','vg-karikomi');
    else theme.removeAttribute('aria-describedby');
    reset.disabled = filters.every(el => !el.value);
    none.hidden = count > 0;
    front.classList.toggle('vg-no-match', count===0);
    const entry=one('.vg-enter',front);
    if (entry?.firstChild) entry.firstChild.textContent = count ? '入庭 ' : '另赏一庭 ';
    one('.vg-rights').hidden = !count;
    root.classList.toggle('vg-single', count === 1);
    if (count && !visible.includes(featured)) showPhotograph(visible[0]);
  }
  function clear() {
    for (const select of filters) select.value = '';
    applyFilters();
    showPhotograph(initial);
    filters[0].focus({preventScroll:true});
  }
  filters.forEach(el => el.addEventListener('change',applyFilters));
  reset.addEventListener('click',clear);
  one('button',none).addEventListener('click',clear);
  for (const button of all('.vg-lines')) {
    button.addEventListener('click', () => {
      const on = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(on));
      one('span',button).textContent = on ? '收起朱线' : '标出朱线';
      button.closest('.vg-plate').classList.toggle('vg-quiet',!on);
    });
  }

  // A shared, local-only photo viewer. The focal point is kept under the
  // pointer through a wheel or pinch gesture, independent of the image ratio.
  const dialog = one('#vg-view');
  const stage = one('#vg-viewport');
  const photo = one('#vg-large');
  const fitButton = one('#vg-fit');
  const plus = one('#vg-plus');
  const minus = one('#vg-minus');
  const detail = one('#vg-detail');
  const detailText = one('span',detail);
  const marker = one('#vg-target');
  let hotspot = null;
  let spotlight = false;
  let markerFx;
  const zoomLimit = 6;
  const pointers = new Map();
  let source = null, width = 0, height = 0, x = 0, y = 0, scale = 1;
  let stageWidth = 0, stageHeight = 0;
  let state = null, tap = null, hasPinched = false;
  let lastTouch = -Infinity;
  const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));
  const dist = (a,b) => Math.hypot(b.x-a.x,b.y-a.y);
  const mid = (a,b) => ({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5});

  function paint() {
    const boundX = Math.max(0,(width*scale-stage.clientWidth)*.5);
    const boundY = Math.max(0,(height*scale-stage.clientHeight)*.5);
    x = clamp(x,-boundX,boundX);
    y = clamp(y,-boundY,boundY);
    photo.style.transform = 'translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) scale('+scale+')';
    markerFx?.cancel();
    if (hotspot) {
      spotlight = Math.abs(scale - hotspot.zoom) < .001
        && Math.abs(x-clamp((.5-hotspot.x)*width*scale,-boundX,boundX)) < 1
        && Math.abs(y-clamp((.5-hotspot.y)*height*scale,-boundY,boundY)) < 1;
      const label = spotlight ? '看全图' : '细看'+hotspot.name;
      if (detailText.textContent !== label) {
        detailText.textContent = label;
        detail.setAttribute('aria-pressed',String(spotlight));
      }
    }
    const percent = Math.round(scale * 100) + '%';
    if (fitButton.textContent !== percent) fitButton.textContent = percent;
    plus.disabled = scale >= zoomLimit;
    minus.disabled = scale <= 1;
    stage.classList.toggle('vg-enlarged',scale>1);
  }
  function fit() {
    if (!source || !dialog.open) return;
    const iw = +source.getAttribute('width');
    const ih = +source.getAttribute('height');
    stageWidth=stage.clientWidth;
    stageHeight=stage.clientHeight;
    const factor = Math.min(stageWidth/iw,stageHeight/ih);
    width = iw*factor;
    height = ih*factor;
    photo.style.width = width+'px';
    photo.style.height = height+'px';
    x = y = 0; scale = 1;
    paint();
  }
  function zoomTo(k,fx=0,fy=0) {
    const target = clamp(k,1,zoomLimit);
    x = fx+(x-fx)*(target/scale);
    y = fy+(y-fy)*(target/scale);
    scale = target;
    paint();
  }
  function point(e) {
    const rect = stage.getBoundingClientRect();
    return {x:e.clientX-rect.left-rect.width/2,y:e.clientY-rect.top-rect.height/2};
  }
  function toggleZoom(p) {
    if (scale>1.03) fit();
    else zoomTo(stage.clientWidth<600?2.65:2.05,p.x,p.y);
  }
  function focusDetail() {
    if (!hotspot) return;
    if (spotlight) { fit(); return; }
    scale=hotspot.zoom;
    x=(.5-hotspot.x)*width*scale;
    y=(.5-hotspot.y)*height*scale;
    paint();
    // Briefly locate the subject, leaving the unmarked image for inspection.
    if (reduced.matches || !marker.animate) return;
    marker.style.left='calc(50% + '+(x+(hotspot.x-.5)*width*scale)+'px)';
    marker.style.top='calc(50% + '+(y+(hotspot.y-.5)*height*scale)+'px)';
    markerFx=marker.animate([{opacity:1,transform:'scale(.65)'},{opacity:.94,offset:.37},{opacity:0,transform:'scale(1.36)'}],{duration:1550,easing:'ease-out'});
  }
  detail.addEventListener('click',focusDetail);
  function view(button) {
    if (!button) return;
    const figure = button.closest('figure');
    const story = button.closest('article');
    source = one('img',button);
    const [fx,fy,z] = button.dataset.vgSpot.split(' ').map(Number);
    hotspot = {x:fx,y:fy,zoom:z,name:button.dataset.vgPart};
    detail.setAttribute('aria-label','切换全图和局部，'+hotspot.name);
    one('#vg-detail-hint').textContent=button.dataset.vgHint;
    one('#vg-view-title').textContent = one('h1',story).textContent + '　' + ('0'+button.dataset.vgPhoto) + ' / 02';
    one('#vg-view-caption').textContent = one('.vg-cap',figure).textContent;
    one('.vg-large-source').replaceChildren(one('.vg-byline',figure).cloneNode(true));
    photo.alt = source.alt;
    photo.setAttribute('src',source.getAttribute('src'));
    pointers.clear(); state = tap = null;
    if (!dialog.open) dialog.showModal();
    fit();
    stage.focus({preventScroll:true});
  }
  function swap() {
    if (!source) return;
    const old = source.closest('button');
    view(one('[data-vg-photo="'+(old.dataset.vgPhoto==='1'?2:1)+'"]',source.closest('article')));
  }
  for (const button of all('[data-vg-photo]')) button.addEventListener('click', () => view(button));
  for (const button of all('.vg-find-detail')) button.addEventListener('click', () => {
    view(one('[data-vg-photo]',button.closest('figure')));
    focusDetail();
  });
  dialog.addEventListener('close', () => {
    photo.removeAttribute('src'); photo.removeAttribute('style');
    pointers.clear(); source = state = tap = hotspot = null;
    markerFx?.cancel();
    stage.classList.remove('vg-dragging','vg-enlarged');
  });
  one('#vg-close').addEventListener('click', () => dialog.close());
  one('#vg-other').addEventListener('click',swap);
  fitButton.addEventListener('click',fit);
  plus.addEventListener('click', () => zoomTo(scale*1.45));
  minus.addEventListener('click', () => zoomTo(scale/1.45));
  new ResizeObserver(() => {
    if (stageWidth!==stage.clientWidth || stageHeight!==stage.clientHeight) fit();
  }).observe(stage);
  dialog.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k==='+' || k==='=') zoomTo(scale*1.3);
    else if (k==='-' || k==='_') zoomTo(scale/1.3);
    else if (k==='0') fit();
    else if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k)) {
      if (scale===1 && (k==='ArrowLeft'||k==='ArrowRight')) swap();
      else {
        const step = e.shiftKey ? 140 : 50;
        x += k==='ArrowLeft' ? step : k==='ArrowRight' ? -step : 0;
        y += k==='ArrowUp' ? step : k==='ArrowDown' ? -step : 0;
        paint();
      }
    } else return;
    e.preventDefault();
    e.stopPropagation();
  });
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    const p = point(e);
    zoomTo(scale*Math.exp(-e.deltaY*(e.deltaMode===1 ? .033 : .0018)),p.x,p.y);
  },{passive:false});
  stage.addEventListener('dblclick', e => {
    if (performance.now()-lastTouch>500 && !e.sourceCapabilities?.firesTouchEvents) toggleZoom(point(e));
  });
  // Drags in the full-screen picture have already been handled by pointers.
  // Prevent a native fling from consuming the first tap on the controls.
  stage.addEventListener('touchmove', e => {
    if (e.cancelable) e.preventDefault();
  },{passive:false});
  function remember() {
    const [a,b] = Array.from(pointers.values());
    state = a ? {a,b,x,y,scale,at:performance.now(),span:b?dist(a,b):0,center:b?mid(a,b):a} : null;
  }
  stage.addEventListener('pointerdown',e=>{
    if (e.button!==0 || pointers.size>=2) return;
    if (!pointers.size) hasPinched = false;
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,point(e));
    if (pointers.size===2) {hasPinched = true;tap=null;}
    stage.classList.add('vg-dragging');
    remember();
  });
  stage.addEventListener('pointermove',e=>{
    if (!pointers.has(e.pointerId) || !state) return;
    pointers.set(e.pointerId,point(e));
    const [a,b] = Array.from(pointers.values());
    if (b && state.span>0) {
      const m = mid(a,b);
      scale = clamp(state.scale*(dist(a,b)/state.span),1,zoomLimit);
      x = m.x+(state.x-state.center.x)*scale/state.scale;
      y = m.y+(state.y-state.center.y)*scale/state.scale;
    } else {
      x = state.x+a.x-state.a.x;
      y = state.y+a.y-state.a.y;
    }
    paint();
  });
  function release(e) {
    if (!pointers.has(e.pointerId)) return;
    const now = performance.now(), p = point(e);
    if (e.pointerType==='touch') lastTouch=now;
    if (e.type==='pointerup' && pointers.size===1 && !hasPinched && state && now-state.at<520) {
      const dx=p.x-state.a.x,dy=p.y-state.a.y;
      if (e.pointerType==='touch' && Math.abs(dx)<12 && Math.abs(dy)<12) {
        if (tap && now-tap.at<310 && dist(tap.p,p)<32) {toggleZoom(p);tap=null;}
        else tap={p,at:now};
      } else if (e.pointerType==='touch' && scale===1 && Math.abs(dx)>65 && Math.abs(dx)>2*Math.abs(dy)) {
        swap();
      }
    }
    pointers.delete(e.pointerId);
    if (!pointers.size) stage.classList.remove('vg-dragging');
    remember();
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(event,release);

  window.addEventListener('garden:route', ({detail:{page,slug,restore}}) => {
    if (page!=='visit') return;
    const selected = stories.has(slug) ? slug : '';
    const old = active;
    active = selected;
    index.hidden = !!selected;
    for (const [key,article] of stories) article.hidden = key!==selected;
    if (selected) {
      const story = stories.get(selected);
      if (!restore && old!==active) one('h1',story).focus({preventScroll:true});
    } else {
      applyFilters();
      if (!one('.vg-lit')) showPhotograph(featured,false);
      if (!restore && old && !leaves.find(item=>item.dataset.vgLeaf===old)?.hidden) showPhotograph(old,false);
      if (slug) {
        cancelAnimationFrame(noticeFrame);
        noticeFrame = requestAnimationFrame(()=>window.Garden?.notice('这座庭的地址已变更，已回到十庭总览。'));
      }
    }
  });
})();

;
/* elements.js */
(()=>{
'use strict';
// Relief model used for the raking table and for the generated preview thumbnails.
// Coordinates are for visual comparisons, not measured garden dimensions.
function drawElementSurface(canvas,mode,options={}){
 const {sin,cos,atan2,sqrt,abs,floor,pow,min,max,hypot,exp}=Math;
 const w=canvas.width,h=canvas.height,c=canvas.getContext('2d',{alpha:false}),n=w*h;
 const clamp=(a,b=0,d=1)=>max(b,min(d,a));
 const image=c.createImageData(w,h),p=image.data;
 let s=945821;
 const r=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
 const tau=2*Math.PI;
 const pitch=options.pitch||23,m=options.force??82,sw=900/w,sh=480/h;
 const centerX=(options.x??.48)*900,centerY=(options.y??.495)*480;
 const H=new Float32Array(n),R=new Uint8Array(n);
 let k=0;
 const grid=116,scale=(options.angle??0)*.0174533,co=cos(scale),si=sin(scale);
 const plane=(u,v)=>{
 switch(mode){
 case 'plain':return 0;
 case 'straight':return v;
 case 'swell':return v+29*sin((u+v*.23)*.0108);
 case 'surge':return v+42*sin((u+sin(v*.025)*17)*.0188)+9*sin(u*.036);
 case 'circle':return sqrt(u*u+v*v);
 case 'island':{
 const w=max(0,abs(u)-93),o=v+17*sin(u*.014);
 return sqrt(w*w+o*o)+14*sin(atan2(v,u)*3);
 }
 case 'eddy':return sqrt(u*u+v*v)+atan2(v,u)*(pitch/tau);
 case 'lattice':return ((floor(u/grid)+floor(v/grid))&1)?u:v;
 default:return v;
 }
 };
 for(let y=0;y<h;y++){
 const V=y*sh-centerY;
 for(let x=0;x<w;x++,k++){
 const U=x*sw-centerX,u=U*co+V*si,v=V*co-U*si;
 const d=plane(u,v),noise=(r()+r()+r()-1.5),f=d*tau/pitch;
 const wave=sin(f+.22*sin(f)+.09*sin(.061*u+.038*v)+noise*.16);
 const z=m*.011*wave;
 H[k]=z+noise*.132+.06*sin(u*.075+v*.013)*sin(v*.042);
 if(mode==='plain')H[k]=noise*.142+.025*sin(v*.12)
 R[k]=floor(r()*253)
 }
 }
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
 const sx=H[min(n-1,k+1)]-H[max(0,k-1)];
 const sy=H[min(n-1,k+w)]-H[max(0,k-w)];
 const slope=max(-.96,min(.96,(sx*.63+sy*.84)*.61/(sw*.54)));
 const g=(.78+.31*slope+.076*H[k]+.067*(1-y/h)+.039*sin(x*.008+y*.011));
 const tex=(R[k]/255-.47)*71+(r()-.5)*34;
 const v=(228+tex)*g;
 const i=k*4;
 p[i]=v+8;p[i+1]=v+1;p[i+2]=v-11;p[i+3]=255;
 }
 c.putImageData(image,0,0);
 if(mode==='island'){
 c.save();c.translate(w*centerX/900,h*centerY/480);c.scale(w/900,h/480);c.rotate(scale);
 c.beginPath();
 for(let i=0;i<143;i++){
 const t=i*tau/143,dx=(130+sin(t*5)*10+sin(t*13)*4+r()*9)*cos(t),dy=(61+sin(t*11)*3+r()*8)*sin(t);
 c.lineTo(dx,dy-.14*dx);
 }
 c.closePath();c.fillStyle='#5b623e';c.shadowColor='#28271f98';c.shadowBlur=11;c.shadowOffsetY=6;c.fill();c.clip();
 c.shadowColor='transparent';
 for(let i=0;i<6100;i++){
 c.fillStyle=['#788148','#4f572e','#a09652','#535332','#858943','#aaa462','#3d422b'][floor(r()*7)];
 c.beginPath();c.ellipse((r()-.5)*299,(r()-.5)*178,r()*2.5+.4,r()*2.1+.41,0,0,tau);c.fill()
 }
 for(const [x,y,w,h] of [[-53,9,51,34],[33,-9,65,47],[76,11,31,24]]){
 const g=c.createLinearGradient(x-w,y-h,x+w,y+h);g.addColorStop(0,'#ada896');g.addColorStop(.35,'#807b6a');g.addColorStop(.54,'#4c504b');g.addColorStop(1,'#2c3231');
 c.beginPath();for(let j=0;j<24;j++){
 const t=j*tau/24; c.lineTo(x+cos(t)*w*(1+r()*.28),y+sin(t)*h*(.81+r()*.31)-cos(t)*8)
 }
 c.closePath();c.fillStyle=g;c.shadowColor='#28261dab';c.shadowBlur=8;c.shadowOffsetY=4;c.fill();c.shadowColor='transparent';
 c.save();c.clip();
 for(let j=0;j<230;j++){
 const X=x+(r()-.5)*w*2.2,Y=y+(r()-.5)*h*2.3;
 c.strokeStyle=r()<.5?'#e2d4b54a':'#24242152';c.lineWidth=.4+r()*1.71;c.beginPath();c.moveTo(X,Y);c.lineTo(X+14*r(),Y-12*r());c.stroke()
 }
 c.restore()
 }
 c.restore()
 }
}

// Hash and scroll history belong to the main site. This chapter only switches the visible folio.
const book=document.getElementById('page-elements');
if(!book)return;
const $=(s,d=book)=>d.querySelector(s), $$=(s,d=book)=>[...d.querySelectorAll(s)];
const opener=$('.el-opener'), reader=$('.el-reader'), find=$('#el-find'), player=$('#el-recording');
const pages=$$('[data-entry]'), byId=new Map(pages.map(e=>[e.dataset.entry,e]));
const volumes=$$('[data-volume]'), heads=$$('[data-vol]'), thumbs=$$('[data-thumb]');
const memory=new WeakMap(), reduced=matchMedia('(prefers-reduced-motion:reduce)');
const pressed=(b,x)=>b.setAttribute('aria-pressed',String(!!x));
const current=(b,x)=>{if(x)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')};
const bounded=(v,l,h)=>Math.min(Math.max(v,l),h);
let leaf=null,volume=null,inChapter=false;
// Let the drawing appear before its six labels. The full printed index stays available.
const overview=$('.el-paint');
function mapReady(){
 if(overview.naturalWidth>0)opener.classList.add('el-painted');
 else $('.el-map figcaption').textContent='请从下方总目翻卷'
}
if(overview.complete)mapReady();
else{
 overview.addEventListener('load',mapReady,{once:true});
 overview.addEventListener('error',mapReady,{once:true})
}
const audioDuck=on=>window.GardenAudio?.duck?.(on);
let ducked=false,seekRequest=0,jumping=false,replacing=false,resumePending=false;
function duck(on){
 if(on===ducked)return;
 audioDuck(on);ducked=on;
}
function stopSound(reset=false){
 seekRequest++;jumping=false;replacing=false;resumePending=false;
 if(!player.paused)player.pause();
 if(reset&&player.readyState)player.currentTime=0;
 duck(false)
}
player.addEventListener('play',()=>{if(inChapter&&leaf?.dataset.entry==='souzu')duck(true);else stopSound()});
for(const ev of ['pause','ended','error','abort'])player.addEventListener(ev,()=>{if(!replacing)duck(false)});
window.addEventListener('pagehide',()=>stopSound());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')stopSound()});
book.addEventListener('click',e=>{if(e.target.closest('a[href^="#book/"]'))stopSound()});
// A 100-bin envelope measured from the local recording lives in the static SVG.
const playButton=$('#el-playfield'),seek=$('#el-time'),timer=$('#el-timer');
if(playButton){
 const timestamp=n=>'0:'+String(Math.floor(Math.max(0,n))).padStart(2,'0');
 function meter(update=true){
 const end=Number.isFinite(player.duration)?player.duration:16.219;
 if(update&&!jumping){seek.max=end;seek.value=player.currentTime||0}
 const t=+(seek.value||0),elapsed=timestamp(t);
 timer.textContent=elapsed+' / '+timestamp(end);
 seek.setAttribute('aria-valuetext',elapsed+' / '+timestamp(end));
 seek.parentElement.style.setProperty('--elapsed',(100*t/end).toFixed(2)+'%')
 }
 function show(){
 const playing=!player.paused&&!player.ended;
 pressed(playButton,playing);$('span',playButton).textContent=playing?'暂停':'听鹿威';
 playButton.setAttribute('aria-label',(playing?'暂停':'播放')+'京都诗仙堂鹿威录音');
 meter()
 }
 try{player.volume=.75}catch(_){/* Device volume only. */}
 for(const evt of ['play','pause','ended','loadedmetadata'])player.addEventListener(evt,show);
 player.addEventListener('timeupdate',()=>meter());
 playButton.onclick=async()=>{
 if(!player.paused){player.pause();return}
 try{
 if(player.ended||player.currentTime>=16.2)player.currentTime=0;
 await player.play()
 }catch(err){
 if(err.name!=='AbortError')window.Garden?.notice?.('录音未能播放，请稍后重试。');
 duck(false)
 }
 };
 // A local classroom server can send the entire sample without supporting byte ranges.
 // Only when seeking in that situation, use the same short recording as a seekable Blob.
 let localRecording=null;
 function ready(change=null){
 return new Promise((resolve,reject)=>{
 const clean=()=>{player.removeEventListener('loadedmetadata',ok);player.removeEventListener('error',fail)};
 const ok=()=>{clean();resolve()},fail=()=>{clean();reject(player.error)};
 player.addEventListener('loadedmetadata',ok);player.addEventListener('error',fail);
 if(change){player.src=change;player.load()}else if(player.networkState!==2)player.load()
 })
 }
 seek.oninput=async()=>{
 const target=+seek.value,serial=++seekRequest;
 jumping=true;meter(false);
 try{
 if(!player.readyState)await ready();
 if(serial!==seekRequest)return;
 const url=player.currentSrc;
 if(/^https?:/.test(url)&&(!player.seekable.length||player.seekable.end(player.seekable.length-1)<.01)){
 if(!localRecording)localRecording=fetch(url,{cache:'force-cache'}).then(r=>{
 if(!r.ok)throw new Error(String(r.status));
 return r.blob()
 }).then(blob=>URL.createObjectURL(blob));
 const playable=await localRecording;
 if(serial!==seekRequest)return;
 resumePending=resumePending||!player.paused;
 replacing=true;
 await ready(playable);
 if(serial!==seekRequest)return;
 player.currentTime=target;
 }else player.currentTime=target;
 if(resumePending&&player.paused)await player.play();
 }catch(err){
 if(serial===seekRequest){localRecording=null;window.Garden?.notice?.('这次未能移动到指定位置。')}
 }finally{
 if(serial===seekRequest){
 replacing=false;jumping=false;resumePending=false;
 if(player.paused)duck(false);
 meter()
 }
 }
 };
 meter()
}
const normalize=x=>x.normalize('NFKC').toLowerCase().replace(/[\s、·。；，「」《》・]/g,'');
// Use common reader vocabulary in addition to the catalogue's formal names.
const lookup={
 white:'沙子 砂子 白沙 白砂 白川沙',fine:'沙子 砂子 细沙',angular:'石子 砾石 碎石 碎砾',
 round:'石子 砾石 鹅卵石 河卵石 圆石',pebble:'石子 卵石 鹅卵石 河卵石 石滩',
 care:'扫叶 打理 保养 清理 补沙',comb:'耙子 砂耙 沙耙 木耙子',
 plain:'平沙',straight:'直线 平行纹 直线纹',swell:'水波 波纹',surge:'水波 海浪 大浪',circle:'圆纹 涟漪 圆圈 环纹',
 island:'环岛 岛纹',eddy:'漩涡 螺旋纹',lattice:'网格 棋盘格 棋盘纹',
 root:'剖面 石根入土 三维示意 Blender',upright:'竖石 竖立',reclining:'横石',leaning:'倾斜石',
 pair:'配石',triad:'三尊石 三尊式 三尊式石组 侍石 胁侍',waterfall:'枯滝 瀑布',dry:'干溪 溪流 河床',boat:'船石 石舟',crane:'龟鹤',
 clip:'绿篱 修枝 修剪 刈込 刈入 造型 杜鹃花',moss:'青苔 地被',fern:'羊齿 蕨草 羽片 蕨叶 孢子 孢子囊群 卷芽',lily:'沿阶草 地被',bamboo:'竹子 竹丛',
 azalea:'杜鹃花 灌木',camellia:'茶花 灌木',pine:'松树 乔木',maple:'枫树 枫叶 红枫 红叶 青枫 鸡爪枫 乔木',seasons:'养护 手入',
 basin:'洗手砵 洗手钵 净手钵 手水砵 水钵 洗手池 吾唯足知',jar:'石水缸 水缸 水罐 石缸',
 set:'低钵 茶室 露地',conduit:'竹管 筧 かけひ',souzu:'惊鹿 竹筒 鹿威 添水 僧都',
 lantern:'石灯 石灯笼 雪见式 ゆきみどうろう',standing:'石灯 石灯笼 春日灯笼 かすががたどうろう',oribe:'石灯 石灯笼 织部式 おりべどうろう',
 pagoda:'塔檐',step:'踏步石 汀步 踏脚石',closed:'止步石 禁入 拦路石 留石 禁止入内',paving:'铺装 石径',bridge:'石桥 石板',wood:'木桥',
 fence:'篱笆 围栏 竹围墙',frame:'取景 门框',interval:'留白 空白 空间 间距',asym:'不对称 均衡',sabi:'侘寂',yugen:'幽玄 含蓄'
};
const byVolume={gravel:'砂砾 砾石与养护',rake:'耙纹 沙纹',rocks:'山石 石头 景石 石组',plant:'绿植 植物 植栽',tea:'添景 茶庭 路径',space:'美学 构图'};
const hits=$$('[data-hit]').map(a=>{
 const item=byId.get(a.dataset.hit);
 const fields=['.el-notice','h1','.el-meta','.el-narrative p','.el-task','.el-note','.el-visit','.el-refs'].map(s=>$(s,item)?.textContent||'');
 fields.push(lookup[a.dataset.hit]||'',byVolume[item.closest('[data-volume]').dataset.volume]||'');
 return {a,label:normalize(fields.join(' '))}
});
function search(){
 const terms=find.value.trim().split(/\s+/).map(normalize).filter(Boolean);
 let n=0;
 for(const {a,label} of hits){const match=terms.every(term=>label.includes(term));a.hidden=!match;if(match)n++}
 for(const row of $$('.el-index-row'))row.hidden=!$('[data-hit]:not([hidden])',row);
 $('#el-empty').hidden=!!n;
 $('#el-count').textContent=(terms.length?'找到 ':'')+n+' 则'
}
find.addEventListener('input',search);
$('#el-all').onclick=()=>{find.value='';search();find.focus({preventScroll:true})};
find.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.isComposing)return;
 const found=hits.filter(h=>!h.a.hidden);
 if(found.length===1)found[0].a.click();
 else if(found.length)found[0].a.focus()
});
const labelWords=['上方的「五」与下面的方口合成「吾」。','右侧的「隹」借左边的方口，合成「唯」。','下方的笔画借上方的口合成「足」。','左侧的「矢」借右边的方口，合成「知」。'];
function annotate(card,no){
 const state=memory.get(card);
 if(!state)return;
 if(state.mark===no)no=null;
 state.mark=no;let tip=state.intro;
 for(const pin of $$('[data-spot],[data-pin],[data-word]',card)){
 const v=pin.dataset.spot||pin.dataset.pin||pin.dataset.word,active=v===no;
 pressed(pin,active);if(active)tip=pin.dataset.description||('word' in pin.dataset?labelWords[+no]:tip)
 }
 const plot=$('.el-word-plot',card);
 if(plot&&no!==null){
 $$('[data-letter]',plot).forEach(p=>p.setAttribute('stroke',p.dataset.letter===no?'#993e2b':'#665f53'));
 $('text',plot).textContent='吾唯足知'[+no];
 }
 const msg=$('[data-explain]',card);msg.textContent=tip;
 const chosen=!!no;card.classList.toggle('el-annotated',chosen)
}
function turn(card,what){
 const state=memory.get(card);
 if(!state)return;
 state.face=what;
 $('[data-compare-view]',card).hidden=what!=='art';
 $$('[data-face]',card).forEach(fig=>fig.hidden=fig.dataset.face!==what);
 $$('[data-side]',card).forEach(btn=>pressed(btn,btn.dataset.side===what));
 $('[data-view]',card).hidden=(card.dataset.layout==='chart'&&what==='art');
 if(what!=='art'&&card.dataset.entry==='souzu')stopSound()
}
function listen(card){
 if(memory.has(card))return;
 const state={mark:null,face:'art',intro:$('[data-explain]',card).textContent,dispose:null};
 memory.set(card,state);turn(card,'art');
 if(card.dataset.layout==='cut')cutStudy(card,state);
 if(card.dataset.layout==='field')grainStudy(card,state);
 if(['frame','borrow'].includes(card.dataset.layout)){
 const slide=$('[data-slider="shutter"]',card);
 const apply=()=>{
 const pct=+slide.value;
 $('output',card).textContent=pct+'%';
 card.style.setProperty('--cover',pct/100);
 slide.setAttribute('aria-valuetext',(card.dataset.layout==='frame'?'两侧收窄 ':'从上遮住 ')+pct+'%')
 };
 slide.oninput=apply;
 $('[data-reset]',card).onclick=()=>{slide.value=0;apply()}
 }
}
// 13 fixed camera Cycles renders. Warm the adjacent frames once the plate is requested.
function cutStudy(card,state){
 const slider=$('[data-slider="cut"]',card),display=$('.el-cut',card);
 const src=[ 'assets/roots-surface.webp',...Array.from({length:11},(_,j)=>'assets/root-cut-'+String(j+1).padStart(2,'0')+'.webp'),'assets/roots.webp' ];
 let timer=0,reached=12;
 const cache=new Array(13);
 function ask(k){
 if(cache[k])return cache[k];
 const im=cache[k]=new Image();
 im.onload=()=>{if(+slider.value===k&&display.getAttribute('src')!==src[k])display.src=src[k]};
 im.onerror=()=>{if(+slider.value===k){display.src=src[12];slider.value=12;setLabels(12);clearInterval(timer)}};
 im.decoding='async';im.src=src[k];return im
 }
 function setLabels(n){
 const label=n===0?'只看庭面':n===12?'完整剖面':'剖切进度 '+Math.round(n*100/12)+'%';
 slider.setAttribute('aria-valuetext',label);
 $$('[data-cut]',card).forEach(b=>pressed(b,+b.dataset.cut===n));
 }
 function show(n){
 slider.value=n;setLabels(n);
 const img=ask(n);
 if(img.complete&&img.naturalWidth)display.src=src[n]
 }
 function animate(k){
 clearInterval(timer);reached=k;ask(k);
 if(reduced.matches||+slider.value===k){show(k);return}
 timer=setInterval(()=>{
 const n=+slider.value;
 show(n+Math.sign(reached-n));
 if(+slider.value===reached)clearInterval(timer)
 },54)
 }
 slider.oninput=()=>{clearInterval(timer);show(+slider.value)};
 $$('[data-cut]',card).forEach(btn=>btn.onclick=()=>animate(+btn.dataset.cut));
 state.dispose=()=>clearInterval(timer);
 for(const i of [0,11,10,9,1,2,8,7,3,4,6,5,12])ask(i)
}
function grainStudy(card,state){
 const key=card.dataset.entry,controls=$$('[data-slider]',card),wet=$$('[data-wet]',card);
 const figure=$('[data-face="art"]',card),canvas=$('canvas',figure),photo=$('.el-grains',card);
 const opts={},isRake=controls.length>0;
 let frame=0,hiTimer=0,press=null;
 function paint(interacting=false){
 if(!inChapter||leaf!==card)return;
 const w=interacting?585:900,h=Math.round(w*480/900);
 if(canvas.width!==w){canvas.width=w;canvas.height=h}
 drawElementSurface(canvas,key,opts);
 canvas.hidden=false;photo.hidden=true
 }
 function schedule(interacting=false){
 if(frame)cancelAnimationFrame(frame);
 frame=requestAnimationFrame(()=>{frame=0;paint(interacting)});
 clearTimeout(hiTimer);
 if(interacting)hiTimer=setTimeout(()=>paint(false),170)
 }
 function refresh(interacting){
 for(const slider of controls){
 const v=+slider.value,k=slider.dataset.slider;
 opts[k]=v;
 $('output',slider.parentElement).textContent=v+({force:'%',angle:'°'}[k]||'')
 }
 schedule(interacting)
 }
 for(const el of controls){el.oninput=()=>refresh(true);el.onchange=()=>refresh(false)}
 if(!isRake){
 let rev=0,rain;
 for(const b of wet)b.onclick=async()=>{
 const request=++rev,factor=(+b.dataset.wet)/100;
 wet.forEach(e=>pressed(e,e===b));
 if(!factor){photo.hidden=false;canvas.hidden=true;figure.removeAttribute('aria-busy');return}
 figure.setAttribute('aria-busy','true');
 try{
 if(!rain){
 rain=new Image();rain.decoding='async';rain.src=canvas.dataset.rain
 }
 await Promise.all([rain.decode(),photo.decode()]);
 if(request!==rev)return;
 canvas.width=photo.naturalWidth;canvas.height=photo.naturalHeight;
 const ctx=canvas.getContext('2d',{alpha:false});
 if(factor<1)ctx.drawImage(photo,0,0);
 ctx.globalAlpha=factor;ctx.drawImage(rain,0,0);ctx.globalAlpha=1;
 canvas.setAttribute('aria-label',$('h1',card).textContent+'，'+b.textContent+'时的颗粒放大示意');
 canvas.hidden=false;photo.hidden=true;
 }catch(err){
 if(request!==rev)return;
 rain=null;wet[0].click();
 window.Garden?.notice?.('湿润示意图暂时无法打开，请稍后重试。')
 }finally{
 if(request===rev)figure.removeAttribute('aria-busy')
 }
 };
 return;
 }
 $('[data-reset]',card).onclick=()=>{
 for(const el of controls)el.value=el.defaultValue;
 delete opts.x;delete opts.y;
 refresh(false)
 };
 const pos=(x,y)=>{
 const b=canvas.getBoundingClientRect();
 opts.x=bounded((x-b.left)/b.width,.075,.925);opts.y=bounded((y-b.top)/b.height,.11,.89);
 if(key==='island'){opts.x=bounded(opts.x,.185,.815);opts.y=bounded(opts.y,.325,.675)}
 };
 canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary)return;
 press={id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'};
 if(!press.touch){canvas.setPointerCapture(e.pointerId);pos(e.clientX,e.clientY);schedule(true)}
 });
 canvas.addEventListener('pointermove',e=>{
 if(!press||press.id!==e.pointerId)return;
 if(press.touch){if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)press=null;return}
 pos(e.clientX,e.clientY);schedule(true)
 });
 canvas.addEventListener('pointerup',e=>{
 if(!press||press.id!==e.pointerId)return;
 pos(e.clientX,e.clientY);press=null;schedule(false)
 });
 canvas.addEventListener('pointercancel',()=>{press=null});
 canvas.addEventListener('keydown',e=>{
 const delta={ArrowLeft:[-.04,0],ArrowRight:[.04,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]}[e.key];
 if(!delta||e.ctrlKey||e.altKey||e.metaKey)return;
 e.preventDefault();const box=canvas.getBoundingClientRect();
 pos(box.left+box.width*((opts.x??.48)+delta[0]),box.top+box.height*((opts.y??.495)+delta[1]));
 schedule(true)
 });
 state.dispose=()=>{press=null;cancelAnimationFrame(frame);clearTimeout(hiTimer)};
 state.revive=()=>schedule(false);
 schedule(false)
}
book.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 const card=btn.closest('[data-entry]');if(!card)return;
 if(btn.dataset.side)turn(card,btn.dataset.side);
 else if(btn.hasAttribute('data-compare-view'))enlarge(card,btn);
 else if(btn.dataset.view)enlarge(card);
 else if(btn.dataset.pin||btn.dataset.spot||'word' in btn.dataset)annotate(card,btn.dataset.pin||btn.dataset.spot||btn.dataset.word)
});
// The zoom viewer uses native scrolling. It works with keyboard arrows, dragging and touch panning.
const viewer=$('.el-viewer'),viewport=$('.el-viewport'),big=$('img',viewer),sheet=$('div',viewport);
let zoom=1,drag=null,sourceFocus=null,baseWidth=0,baseHeight=0;
function scale(n,originX=null,originY=null){
 const before=zoom;
 zoom=bounded(n,1,6);
 const rect=viewport.getBoundingClientRect(),x=originX??rect.width/2,y=originY??rect.height/2;
 const ax=(viewport.scrollLeft+x-Math.max(0,(rect.width-baseWidth*before)/2))/(baseWidth*before||1);
 const ay=(viewport.scrollTop+y-Math.max(0,(rect.height-baseHeight*before)/2))/(baseHeight*before||1);
 const w=baseWidth*zoom,h=baseHeight*zoom;
 big.style.width=w+'px';big.style.height=h+'px';
 sheet.style.width=Math.max(viewport.clientWidth,w)+'px';sheet.style.height=Math.max(viewport.clientHeight,h)+'px';
 viewport.scrollLeft=ax*w-x;viewport.scrollTop=ay*h-y;
 viewport.classList.toggle('el-zoomed',zoom>1);
 $('[data-zoom="fit"]',viewer).textContent=Math.round(zoom*100)+'%';
 $('[data-zoom="out"]',viewer).disabled=zoom<=1;
 $('[data-zoom="in"]',viewer).disabled=zoom>=6;
}
function sizePhoto(){
 if(!viewer.open||!big.naturalWidth)return;
 const maxW=viewport.clientWidth-4,maxH=viewport.clientHeight-4;
 const ratio=Math.min(maxW/big.naturalWidth,maxH/big.naturalHeight);
 baseWidth=ratio*big.naturalWidth;baseHeight=ratio*big.naturalHeight;
 scale(zoom)
}
function enlarge(card,compare=null){
 const panel=$(compare?'figure[data-face="site"]':'figure:not([hidden])',card),photo=$('canvas:not([hidden]),img:not([hidden])',panel);
 if(!photo)return;
 const isCanvas=photo.tagName==='CANVAS',name=$('h1',card).textContent;
 const plot=panel.dataset.face==='art'&&card.classList.contains('el-annotated')?$('.el-word-plot',card):null;
 const url=plot?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(plot.outerHTML):isCanvas?photo.toDataURL('image/png'):photo.currentSrc||photo.src;
 sourceFocus=compare||$('[data-view]',card);$('#el-zoomtitle').textContent=name+(panel.dataset.face==='site'?' · 实景':' · 图版');
 const cap=$('#el-zoomcaption');cap.replaceChildren();
 const dec=$('figcaption',panel).cloneNode(true);dec.removeAttribute('class');
 for(const item of $$('[aria-live]',dec))item.removeAttribute('aria-live');
 cap.append(...dec.childNodes);
 big.alt=plot?'钵面俯视图，'+$('[data-explain]',panel).textContent:(photo.alt||name+'示意');big.onload=sizePhoto;zoom=1;
 viewer.showModal();
 big.src=url;if(big.complete&&big.naturalWidth)sizePhoto();
 cap.scrollTop=0
}
new ResizeObserver(sizePhoto).observe(viewport);
viewer.addEventListener('click',e=>{
 const key=e.target.closest('[data-zoom]')?.dataset.zoom;
 if(key==='close'||e.target===viewer)viewer.close();
 else if(key==='in')scale(zoom*1.5);
 else if(key==='out')scale(zoom/1.5);
 else if(key==='fit')scale(1)
});
viewer.addEventListener('close',()=>{
 drag=null;big.removeAttribute('src');if(inChapter&&sourceFocus?.isConnected)sourceFocus.focus({preventScroll:true})
});
viewer.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 switch(e.key){
 case '+':case '=':scale(zoom*1.5);break;
 case '-':scale(zoom/1.5);break;
 case '0':scale(1);break;
 case 'ArrowLeft':viewport.scrollLeft-=70;break;
 case 'ArrowRight':viewport.scrollLeft+=70;break;
 case 'ArrowDown':viewport.scrollTop+=70;break;
 case 'ArrowUp':viewport.scrollTop-=70;break;
 default:return
 }
 e.preventDefault()
});
viewport.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey)return;e.preventDefault();
 const b=viewport.getBoundingClientRect();
 scale(zoom*Math.exp(-e.deltaY*(e.deltaMode?.08:.002)),e.clientX-b.left,e.clientY-b.top)
},{passive:false});
big.draggable=false;
viewport.onpointerdown=e=>{
 if(e.button!==0||e.pointerType!=='mouse')return;
 viewport.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,sx:viewport.scrollLeft,sy:viewport.scrollTop}
};
viewport.onpointermove=e=>{
 if(!drag)return;
 viewport.scrollLeft=drag.sx+drag.x-e.clientX;viewport.scrollTop=drag.sy+drag.y-e.clientY
};
viewport.onpointerup=e=>{
 if(!drag)return;
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){
 const b=viewport.getBoundingClientRect();scale(zoom===1?2.3:1,e.clientX-b.left,e.clientY-b.top)
 }
 drag=null
};
viewport.onpointercancel=viewport.onlostpointercapture=()=>{drag=null};
window.addEventListener('garden:route',({detail})=>{
 const {page,slug,rest=[]}=detail;
 const was=leaf;inChapter=page==='elements';
 const vol=volumes.find(n=>n.dataset.volume===slug);
 let chosen=vol?byId.get(rest[0])||byId.get(vol.dataset.start):byId.get(slug);
 if(vol&&chosen&&!vol.contains(chosen))chosen=byId.get(vol.dataset.start);
 if(!inChapter||chosen!==was){
 if(was)memory.get(was)?.dispose?.();
 stopSound(true)
 }
 if(!inChapter)return;
 if(!chosen){
 opener.hidden=false;reader.hidden=true;leaf=null;volume=null;
 overview.fetchPriority='high';overview.loading='eager';
 for(const v of volumes)v.hidden=true;
 for(const item of pages)item.hidden=true;
 document.title='造园图鉴 · 一庭山海';return;
 }
 opener.hidden=true;reader.hidden=false;
 leaf=chosen;volume=chosen.closest('[data-volume]');
 for(const v of volumes)v.hidden=v!==volume;
 for(const item of pages)item.hidden=item!==leaf;
 for(const link of heads)current(link,link.dataset.vol===volume.dataset.volume);
 for(const link of thumbs)current(link,link.dataset.thumb===leaf.dataset.entry);
 document.title=$('h1',leaf).textContent+' · 造园图鉴 · 一庭山海';
 if(!detail.restore&&!document.querySelector('dialog[open]')){const dest=$('h1',leaf);dest.tabIndex=-1;dest.focus({preventScroll:true})}
 if(memory.has(leaf))memory.get(leaf).revive?.();else listen(leaf);
});

})();

;
/* materials.js */
/* 模型的尺度取自 Blender 包围盒，坐标均按庭内宽与进深分别归一化。 */
(()=>{'use strict';
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v)), rad=a=>a*Math.PI/180;
const copy=val=>JSON.parse(JSON.stringify(val)), fresh=()=>Math.random().toString(36).slice(2,11);
const map=window.Archive.plates, assets={}, samples={};
const groups={ground:'砂砾',rake:'耙纹',land:'地形',rock:'山石',plant:'草木',lamp:'灯钵',path:'桥径',wall:'庭界',sky:'光景'};
const scenes={
 dawn:['晨光','assets/empty.webp','在砂的暗面看耙沟。'],
 dusk:['夕照','assets/empty-dusk.webp','光线渐低，点一盏石灯笼。'],
 moon:['月夜','assets/empty-moon.webp','在月光下看石的外轮廓。'],
 mist:['薄阴','assets/empty.webp','光线散开，远处的树色渐浅。'],
 wet:['雨后','assets/empty.webp','看湿砂和石面颜色加深。'],
 mountain:['借山','assets/bg-mount.webp','把远山的轮廓接到墙前的树上。'],
 bamboo:['竹林','assets/bg-bamboo.webp','用墙外的竖线衬出庭里的横石。'],
 autumn:['秋深','assets/bg-fall.webp','槭叶转红，常绿树仍青。'],
 winter:['薄雪','assets/bg-snow.webp','雪落在枝头，砂面泛白。']
};
const forms={wide:['方丈庭',10,5,'横向铺陈'],court:['坪庭',5.4,4.5,'近处细看'],deep:['深庭',7.2,8,'向里走深']};
const kinds={sand:['细砂','sand','颗粒细密，适合细而浅的线。'],chip:['花岗碎砂','chip','黑白杂点让白砂有了层次。'],grit:['棱角砾','chip','碎裂石面给岸线添一道硬边。'],pearl:['圆砾','river','圆砾铺在石旁，可衔接溪滩。'],pebble:['扁卵石','river','贴地的扁石让滩边显得平缓。']};
const palettes={white:['暖白',221,214,199],gray:['浅灰',188,185,174],blue:['青灰',134,146,145],black:['炭黑',75,77,76],tea:['茶褐',163,128,93]};
const grains={fine:['细',.58],medium:['中',1],coarse:['粗',1.88],mix:['混合',1.32]};
const patterns={flat:['平砂','留一片素地，让石头自己说话。'],line:['直纹','平行纹路沿着长边铺开。'],wave:['缓波','连绵的弧线适合画浅水。'],swell:['荒波','让起伏在石前收紧，像浪推到岸边。'],rings:['涟漪','试着把圆心移到偏左的石脚。'],island:['绕岛','顺着每处石脚自动理出一圈弧线。'],eddy:['涡纹','让一圈宽、一圈窄的水纹旋转起来。'],check:['交错','相邻方格的纹路转过直角。']};
const surfaces={native:'原石',slate:'青黛',rust:'铁褐',pale:'灰白',char:'乌岩'};
const define=(cat,k,label,props={})=>{
 const name=props.model||k, meta=map[name];
 assets[k]={cat,k,label,...(meta?{...meta,src:'assets/m-'+name+'.webp',model:name}:{}),...props};
};
const arr=(cat,rows)=>rows.forEach(([k,l,v])=>define(cat,k,l,v));
const stones=['斜立石','圆肩石','方立石','折峰石','扁平石','层岩','卧石','舟石','尖峰石','长礁','宽岩','窄峰石','断崖石','浅滩石'];
stones.forEach((s,i)=>define('rock','stone'+String(i+1).padStart(2,'0'),s,{rock:true}));
arr('lamp',[['snow','雪见灯笼'],['kasuga','春日灯笼'],['oribe','织部灯笼'],['small','置灯笼'],['wild','自然石钵'],['round','圆手水钵'],['square','方口水钵'],['jar','石水缸'],['spout','竹筧'],['ladle','木柄杓'],['deer','添水'],['pagoda','石塔']]);
arr('path',[['paver','方石'],['river','飞石'],['long','长条石'],['steppers','汀步'],['nobedan','延段'],['pebbles','卵石滩'],['slab','石板桥'],['bridge','木桥'],['log','圆木桥'],['barrier','关守石']]);
arr('wall',[['earth','土塀'],['whitewall','白墙',{model:'white'}],['fence','四目垣'],['screen','竹屏'],['greenwall','树篱',{model:'hedge'}],['gate','敞式庭门'],['reedgate','竹扉庭门'],['rail','木栏'],['moonwindow','圆窗墙'],['porch','缘侧']]);
const packs={trees:['assets/trees.webp','assets/crowns.webp',2,2],flora:['assets/flora.webp','assets/lowplants.webp',3,2],plants:['assets/plants.webp','assets/plants.webp',3,2],islands:['assets/islands.webp','assets/islands.webp',3,2]};
// anchorX and anchor locate the rooted base of the cutout, not its visual centroid.
function sheet(k,label,atlas,i,w,d,h,span,anchor,anchorX=.5){
 const [src,top,cols,rows]=packs[atlas], plant=atlas!=='islands';
 define(plant?'plant':'rock',k,label,{src,top,cols,rows,index:i,atlas,w,d,h,span,anchor,anchorX,plant,rock:!plant})
}
[['pine','黑松',2.22,1.95,2.2,2.36,.979,.424],['maple','鸡爪槭',2.1,1.9,2.12,2.28,.978,.28],['autumn','红枫',2.04,1.85,2.04,2.23,.975,.33],['bamboo','竹丛',1.79,1.34,2.40,2.52,.976,.48]].forEach(([k,l,...args],i)=>sheet(k,l,'trees',i,...args));
[['fern','山蕨',.67,.55,.44,.7,.89],['mondo','麦冬',.42,.37,.28,.48,.88],['sasa','笹竹',.78,.42,.35,.8,.747],['camellia','山茶',1.1,1,.88,1.18,.812],['hedge','黄杨',1.72,.9,.76,1.78,.74],['grass','风知草',.6,.5,.37,.64,.811]].forEach(([k,l,...args],i)=>sheet(k,l,'flora',i,...args));
[['moss','苔丘',1.16,.78,.25,1.23,.675],['azalea','杜鹃',1.19,.9,.54,1.24,.702],['bloom','花杜鹃',1.18,.92,.55,1.23,.713]].forEach(([k,l,...args],i)=>sheet(k,l,'plants',i+3,...args));
[['triple','三峰',1.5,1,.98,1.7,.84],['spire','山影',1.14,.86,.97,1.45,.82],['boat','长舟',1.42,.72,.66,1.55,.75],['twins','双屿',1.32,.88,.91,1.53,.82],['boulder','磐石',1,.85,.84,1.22,.82],['shoal','礁滩',1.68,.67,.64,1.79,.685]].forEach(([k,l,...args],i)=>sheet(k,l,'islands',i,...args));

const kits={
 triad:['三尊石','rock',[['stone13',0,.02,1.42,0],['stone04',-.72,.13,.91,230],['stone12',.69,.25,.89,315]]],
 islets:['群岛','rock',[['stone05',-.86,-.2,1.05,0],['stone02',.4,.13,.94,206],['stone10',1.06,.36,.72,44],['stone14',-.46,.46,.4,24]]],
 turtle:['龟岛','rock',[['stone11',-.18,-.15,1.08,22],['stone07',.58,-.21,.62,315],['stone05',-.58,.13,.7,78],['stone04',.27,.26,.47,225]]],
 cascade:['枯瀑','rock',[['stone09',-.17,-.34,1.3,0],['stone01',.49,-.19,1.15,180],['stone06',-.09,.15,.9,70],['stone13',-.76,.16,.82,0],['stone05',.14,.56,.61,0]]],
 bank:['桥下岸石','rock',[['stone06',-1,-.14,1,0],['stone04',.95,-.08,.88,204],['slab',0,.12,1,0],['stone14',.91,.27,.78,46],['sasa',-.96,.22,.9,0]]],
 tsukubai:['蹲踞','lamp',[['oribe',-.6,-.54,1.04,0],['spout',.27,-.31,1,180],['wild',0,-.07,1.19,0],['stone03',-.61,.15,.59,0],['stone10',.6,.17,.45,41],['river',-.03,.54,1.38,8],['fern',-.83,.31,.78,0]]],
 ripples:['水钵与竹筧','lamp',[['spout',.29,-.19,.92,180],['round',0,.04,1,0],['mondo',.41,.24,.8,0],['pebbles',-.36,.16,1,0]]],
 thicket:['篱下草木','plant',[['bamboo',-.26,-.32,1,0],['camellia',.49,.01,.86,0],['sasa',-.43,.18,.92,0],['mondo',.17,.24,1,0],['moss',-.06,.39,.81,0]]],
 cascadeGreen:['剪成连山','plant',[['azalea',-.87,.01,.79,0],['azalea',-.31,-.1,1.24,0],['hedge',.66,.19,1,0]]]
};
for(const [k,[label,cat,parts]] of Object.entries(kits))define(cat,k,label,{kit:true,parts});
const baseSoil={mat:'chip',color:'white',grain:'medium',wet:0},baseRake={type:'line',angle:0,space:14,depth:62,wrap:true,x:.5,y:.5};
function item(k,u=.5,v=.5,s=1,r=0,extra={}){
 const a=assets[k];return {k,id:fresh(),u,v,s,r,lock:false,group:'',tone:'native',tilt:0,bury:a?.rock?8:0,moss:a?.rock?12:0,prune:100,spread:100,density:100,lit:true,water:100,...extra}
}
function place(s,k,u,v,m=1,r=0,extra={}){
 const result=[],[,w,h]=forms[s.form],a=assets[k];
 if(!a)return result;
 if(a.kit){
  const group=fresh();
  for(const [key,dx,dy,sz,ang] of a.parts){
   const x=u+m*(Math.cos(rad(r))*dx+Math.sin(rad(r))*dy)/w,y=v+m*(Math.cos(rad(r))*dy-Math.sin(rad(r))*dx)/h;
   result.push(item(key,clamp(x,.025,.975),clamp(y,.025,.975),sz*m,ang+r,{group,...extra}))
  }
 }else result.push(item(k,u,v,m,r,extra));
 s.items.push(...result);return result
}
const defaults={mode:'coat',geo:'pen',band:76,edge:42,lift:31,id:'',lock:false,hide:false,pts:[],soil:baseSoil,pattern:baseRake};
function stroke(mode,pts,opts={}){return copy({...defaults,id:fresh(),mode,pts,...opts})}
const blank=(form='wide')=>({version:3,form,items:[],layers:[],soil:{...baseSoil},pattern:{...baseRake},scene:'dawn',seat:0,wall:100,name:'无题',signature:'',note:'',study:'',traces:[]});
function fitMoss(s,L){
 if(!L.follow||L.lock)return;
 const members=s.items.filter(o=>L.follow.includes(o.id));
 if(!members.length)return;
 const {w,h}=dims(s);let l=1,r=0,u=1,b=0;
 for(const o of members){
  const t=assets[o.k],cs=Math.cos(rad(o.r)),sn=Math.sin(rad(o.r));
  const dx=.43*Math.hypot(t.w*cs,t.d*sn)*o.s/w,dy=.41*Math.hypot(t.d*cs,t.w*sn)*o.s/h;
  l=Math.min(l,o.u-dx);r=Math.max(r,o.u+dx);u=Math.min(u,o.v-dy);b=Math.max(b,o.v+dy)
 }
 const extend=L.band*.01*.5;
 L.pts=[[l-extend/w,u-extend/h],[r+extend/w,b+extend/h]].map(pair=>pair.map(x=>+clamp(x,-.48,1.48).toFixed(6)))
}
function feet(s,objects,width=36){
 const L=stroke('moss',[[0,0],[1,1]],{geo:'ellipse',edge:32,band:width,follow:objects.map(o=>o.id)});
 fitMoss(s,L);s.layers.push(L);return L
}
const styles={
 first:['庭前松影','把灯点亮，或给石旁多留一片白砂。','dawn'],
 tide:['潮来','画一条深色砾岸，在尽头落下长石。','dawn'],
 peaks:['山外','把石峰放得近些，让远山从峰侧显露。','mountain'],
 bambooGate:['竹扉','从门下往外铺飞石，转折处安一只手水钵。','bamboo'],
 frost:['初雪','松下安一盏雪见灯笼，笠前留一片素砂。','winter'],
 moonGarden:['候月','提灯到钵边，留一条能走近的小径。','moon'],
 blank:['空庭','从一方素砂开始。','dawn'],
 geese:['雁归','两组石略向内收，墙外远峰从石隙间露出。','mountain'],
 maples:['枫下听泉','沿飞石走到钵前，水位低些，石沿便宽些。','autumn'],
 mooring:['泊月','点亮石灯笼，近岸的一角便从暮色里浮出来。','moon'],
 ryoan:['龙安寺','改变五组石头之间的距离。','dawn'],
 nanzen:['南禅寺','把山石退到墙根，空出一片白砂。','autumn'],
 saiho:['西芳寺','把枯瀑藏进树影和苔坡。','mist'],
 daisen:['大仙院','顺着石瀑，让溪谷渐渐放宽。','dawn'],
 zuiho:['瑞峰院','从高石到海岸，把浪推回石脚。','dawn'],
 raikyu:['赖久寺','把灌木的起伏接到远山。','mountain'],
 shoden:['正传寺','从右往左，以七、五、三的节奏布置杜鹃。','mountain'],
 tofuku:['东福寺','抽走远处几块方石，让格子慢慢隐去。','mist'],
 ryogen:['龙源院','两簇石相隔，最外一道水纹环抱两石。','dusk'],
 kishiwada:['岸和田城','先在俯视图中看八方的呼应，再坐回廊下。','dawn']
};
const gardenNames=Object.keys(styles).slice(Object.keys(styles).indexOf('ryoan'));
function sample(which='first',form){
 const s=blank(which==='ryogen'?'court':which==='kishiwada'?'deep':'wide');
 const p=(...args)=>place(s,...args),put=(...objects)=>objects.forEach(row=>p(...row));
 const layer=(mode,pts,opts)=>s.layers.push(stroke(mode,pts,opts));
 const patch=(x,y,rx,ry,mode='moss',opts={})=>layer(mode,[[x-rx,y-ry],[x+rx,y+ry]],{geo:'ellipse',edge:33,...opts});
 const rake=(type,space,depth,opts)=>Object.assign(s.pattern,{type,space,depth,...opts});
 const land=(mode,x,y,rx,ry,edge=46,lift=20)=>patch(x,y,rx,ry,mode,{edge,lift});
 const hill=(x,y,rx,ry,h)=>patch(x,y,rx,ry,'height',{lift:h,edge:90});
 const sea=()=>layer('coat',[[.46,0],[.39,.28],[.56,.48],[.56,.65],[.43,.95],[.41,1.1]],{band:138,edge:36,soil:{...baseSoil,mat:'pearl',grain:'mix',color:'gray'}});
 const lawn=()=>layer('moss',[[-.05,-.05],[1.05,-.05],[1.05,1.05],[-.05,1.05]],{geo:'lasso',edge:0,lift:70});
 s.study=which;s.scene=styles[which][2];s.name=gardenNames.includes(which)?'取意'+styles[which][0]:styles[which][0];
 switch(which){
 case 'blank':rake('flat',13,54);break;
 case 'geese':
  s.note='庭里只留一线白，山从墙外一重一重走来。';
  s.wall=82;s.soil={mat:'chip',grain:'fine',color:'white',wet:10};
  Object.assign(s.pattern,{type:'wave',angle:-9,space:18,depth:81});
  land('height',.158,.307,.27,.22,82,26);land('speckled',.18,.348,.217,.219,45);
  land('thin',.816,.412,.184,.163,49);
  put(['pine',.135,.201,1.46,160,{prune:91}],['moss',.203,.377,2.02,15],['stone01',.231,.35,1.4,0,{moss:27}],['stone04',.139,.407,.91,193,{moss:32}],['stone11',.299,.429,.87,12],['stone02',.15,.5,.53,180],['fern',.21,.49,1.24],['stone10',.348,.568,.94,0,{tone:'slate'}],['sasa',.092,.493,1],['grass',.32,.521,.78],['azalea',.816,.289,1.34,180,{prune:96}],['azalea',.905,.424,.95],['moss',.757,.412,1.24,0],['stone07',.749,.412,.99,189],['stone03',.810,.463,.64,80],['stone14',.557,.721,.72,20,{tone:'char',bury:18}],['stone08',.601,.698,.38,15])
  break;
 case 'maples':
  s.note='半盏天光落进石钵，过了这道竹垣，便是秋天。';
  s.wall=95;s.soil={mat:'pearl',grain:'mix',color:'gray',wet:18};Object.assign(s.pattern,{type:'line',angle:8,space:14,depth:48});
  land('height',.75,.24,.306,.349,84,21);land('moss',.82,.31,.363,.343,74);land('thin',.055,.41,.274,.479,64);
  put(['screen',.805,.05,1.44],['screen',.58,.05,1.46],['autumn',.906,.164,1.55,180,{prune:86}],['camellia',.566,.211,.95],['azalea',.945,.311,1.14],['fern',.791,.493,1.45,188],['moss',.793,.396,1.68],['kasuga',.69,.251,1.02,42],['round',.707,.488,1.54,58,{moss:23}],['spout',.754,.411,1.44,180],['stone11',.856,.446,.84,280],['stone14',.602,.548,.65,0],['sasa',.573,.502,1.21,180],['river',.685,.677,1.73,9],['river',.578,.729,1.32,53],['river',.472,.792,1.41,102],['river',.404,.904,1.53,33],['hedge',.132,.249,1.18,180],['stone01',.119,.441,1.26,321],['stone05',.179,.513,.98,31],['grass',.246,.475,1.18],['stone08',.204,.575,.66,143],['mondo',.075,.639,1.4])
  break;
 case 'mooring':
  s.note='石舟泊在砂纹尽处，灯火只照到这一岸。';
  s.soil={mat:'chip',grain:'medium',color:'white',wet:28};Object.assign(s.pattern,{type:'island',angle:-3,space:19,depth:82})
  land('moss',.222,.291,.209,.225,53);land('height',.202,.239,.235,.205,65,24);
  put(['pine',.157,.184,1.36,180,{prune:91}],['moss',.248,.366,1.61,186],['azalea',.119,.35,1.42,180],['stone01',.192,.37,1.07,180,{tone:'slate'}],['snow',.285,.275,1.39,0,{lit:true}],['stone06',.343,.439,.98,14],['stone14',.281,.481,.69,127],['fern',.262,.401,1],['sasa',.392,.473,.98,0],['stone02',.485,.595,.41,90],['stone08',.655,.681,1.17,0,{tone:'slate',bury:11}],['stone10',.818,.368,.93,180,{moss:18}],['stone03',.878,.32,.8,180],['moss',.843,.359,1.38],['grass',.919,.365,.94])
  break;
 case 'first':
  rake('wave',16,55,{angle:-3});
  hill(.72,.34,.198,.22,16);patch(.732,.36,.178,.18,'moss',{edge:49});patch(.245,.60,.115,.147);
  put(['moss',.748,.35,2],['pine',.775,.23,1.01,0],['azalea',.862,.308,1.05],['stone01',.696,.34,1.42,0,{tone:'slate',moss:27}],['stone11',.625,.37,1.04,45],['stone05',.74,.443,1.17,10],['fern',.826,.418,.83],['sasa',.659,.457,.84],['stone14',.57,.521,.76,350],['moss',.229,.632,1.5],['stone13',.217,.598,1.13,0,{moss:24}],['stone10',.282,.66,1,192],['stone02',.167,.646,.53,180],['mondo',.267,.594,.93],['snow',.28,.495,1.05],['stone08',.437,.763,.72,5,{tone:'slate'}]);
  break;
 case 'tide':
  s.soil.color='blue';s.soil.grain='mix';rake('swell',19,77);
  layer('coat',[[-.1,-.1],[.48,-.1],[.68,.13],[.38,.32],[.55,.51],[.43,.66],[.36,1.1],[-.1,1.1]],{geo:'lasso',edge:49,soil:{...baseSoil,grain:'fine'}});
  layer('coat',[[1,.1],[.9,.24],[.83,.54],[.71,.613],[.615,.68]],{band:133,soil:{...baseSoil,color:'black',mat:'pebble',grain:'coarse'}});
  patch(.789,.49,.108,.15,'speckled');hill(.8,.4,.225,.26,32);
  put(['stone13',.835,.394,1.53,337],['stone01',.756,.46,1.38,180],['stone05',.678,.56,1.46,21,{tone:'char',moss:39}],['stone06',.89,.545,1,0],['grass',.917,.49,1.25],['pebbles',.576,.66,1.31],['stone08',.502,.691,1.06],['stone14',.244,.331,.69,45],['stone12',.288,.289,.86,135]);
  break;
 case 'frost':
  s.wall=103;s.soil={...baseSoil,color:'gray',mat:'chip',grain:'fine',wet:20};rake('line',13,35,{angle:-2});
  patch(.785,.214,.202,.15,'thin',{edge:70});hill(.805,.23,.2,.168,22);
  layer('coat',[[.656,.436],[.745,.348],[.91,.38],[1.06,.58]],{band:66,edge:94,soil:{...baseSoil,mat:'pebble',color:'blue',grain:'mix'}});
  put(['pine',.866,.184,1.21,0,{prune:84}],['snow',.678,.318,1.38,270,{moss:11}],['camellia',.763,.255,.88,0],['stone07',.821,.362,1.1,95,{moss:16,tone:'slate'}],['stone03',.913,.282,.8,180,{tone:'slate'}],['sasa',.626,.414,.8,0],['stone14',.754,.448,.77,0,{tone:'char'}],['mondo',.964,.37,.9,22],['stone01',.195,.61,.88,180,{bury:32,tone:'slate'}],['stone10',.260,.658,1.1,177,{tone:'slate'}],['stone04',.154,.631,.71,45,{bury:14,tone:'char'}]);
  break;
 case 'bambooGate':
  s.soil={...baseSoil,mat:'grit',grain:'medium',color:'gray',wet:55};rake('flat',14,37);
  layer('moss',[[-.04,-.06],[.48,-.03],[.43,.216],[.32,.35],[.215,.74],[-.1,.857]],{geo:'lasso',edge:68});
  layer('thin',[[.631,-.04],[1.08,-.04],[1.02,.943],[.869,.792],[.792,.478],[.681,.435]],{geo:'lasso',edge:85});
  hill(.181,.319,.266,.351,26);hill(.835,.325,.247,.303,20);
  put(['reedgate',.579,.04,1.1,0],['fence',.389,.064,1.12],['fence',.193,.067,1.12],['fence',.777,.054,1.2],['bamboo',.121,.152,1.34],['bamboo',.841,.151,1.16,180],['camellia',.921,.26,1.19],['azalea',.216,.269,1.2],['round',.26,.471,1.48,90,{water:100,moss:33}],['spout',.295,.421,1.26,180],['stone02',.164,.446,.82],['fern',.118,.52,1.27],['mondo',.338,.504,1.07],['sasa',.41,.191,.87,180],['kasuga',.733,.238,1.02,45,{moss:28}],['stone05',.804,.414,1.16,15],['stone09',.864,.321,.83,0],['grass',.915,.51,1.07],['fern',.737,.526,1.12],['stone11',.97,.715,.99,135],['moss',.917,.693,1.46,171],['river',.56,.178,1.06,30],['river',.534,.287,1.24,7],['river',.469,.357,1.19,78],['river',.424,.494,1.38,23],['river',.472,.627,1.44,135],['river',.555,.742,1.46,56],['river',.62,.882,1.51,12]);
  break;
 case 'peaks':
  s.wall=78;rake('island',16,60);
  patch(.231,.401,.212,.24,'speckled',{edge:64});hill(.217,.314,.22,.214,37);
  put(['stone13',.196,.292,1.65,42,{moss:32}],['stone09',.291,.399,1.15,93,{tone:'slate'}],['stone05',.337,.523,1.14,22],['stone03',.116,.477,.88,243],['pine',.124,.208,.94,180,{prune:92}],['fern',.218,.532,1.32],['moss',.241,.462,1.7,0],['stone14',.475,.635,.54,180,{tone:'char'}],['stone07',.723,.643,1.19,180,{tone:'slate'}],['stone10',.787,.679,.86,0],['fern',.842,.625,.88,180],['hedge',.848,.564,.9,15,{prune:73}] );
  break;
 case 'shoden':
  s.wall=114;rake('line',11,38);
  [[.154,.393,.094,[.69,.9,.61]],[.456,.227,.139,[.64,.74,1.13,.94,.69]],[.799,.41,.15,[.58,.71,.92,.76,1.18,1.02,.74]]].forEach(([x,y,r,row],i)=>{
   patch(x,y,r+.028,r*.73,'thin',{edge:34});
   const group=fresh();row.forEach((sz,j)=>p('azalea',x+r*(2*j/(row.length-1)-1)*.85,y+.055*Math.sin(4.96*j+i),sz,180*(j%2),{group,prune:68+Math.round(sz*22),spread:i===2?82:101}))
  });break;
 case 'moonGarden':
  s.soil={...baseSoil,mat:'pearl',color:'gray',grain:'mix'};
  rake('line',13,32,{angle:9});hill(.26,.33,.25,.3,18);
  layer('moss',[[-.04,0],[.214,.06],[.39,.29],[.47,.37],[.22,.7],[-.02,.84]],{geo:'lasso',edge:60,lift:70});
  put(['screen',.19,.065,1.42],['screen',.416,.065,1.42],['bamboo',.203,.145,1.16],['camellia',.117,.292,1.35],['fern',.205,.51,1.44],['tsukubai',.345,.415,1.48],['sasa',.487,.29,1.26],['pine',.887,.163,1.1,159],['azalea',.824,.244,1.36],['moss',.859,.334,1.9],['river',.446,.655,1.29,-45],['river',.56,.688,1.35,30],['river',.652,.814,1.23,80],['river',.757,.897,1.29,150],['barrier',.648,.8,.84]);break;
 case 'ryoan':
  rake('line',12,49);
  
  put(['stone01',.141,.515,1.18,180],['stone11',.084,.54,.7],['stone02',.19,.60,.62],['stone07',.127,.578,.45],['stone14',.224,.593,.38],['stone05',.342,.29,.89],['stone04',.287,.348,.53],['stone12',.471,.69,.78],['stone02',.511,.77,.55],['stone14',.441,.78,.4],['stone10',.645,.386,.67],['stone03',.684,.303,.66],['stone06',.84,.522,1.28,175],['stone05',.902,.57,.84],['stone07',.781,.616,.56]);
  for(const [lo,hi] of [[0,5],[5,7],[7,10],[10,12],[12,15]]){const group=fresh(),set=s.items.slice(lo,hi);set.forEach(o=>o.group=group);feet(s,set,22)}
  break;
 case 'nanzen':
  rake('line',15,56);hill(.243,.21,.248,.19,16);patch(.225,.22,.225,.16);
  put(['maple',.11,.122,1.22],['hedge',.33,.123,1.36],['camellia',.42,.19,.87],['pine',.28,.102,1.14],['stone09',.165,.263,1.19],['stone01',.214,.23,1.22,180],['stone11',.264,.295,.91],['stone10',.312,.32,.88],['sasa',.36,.261,.84],['stone03',.115,.298,.79,87],['stone02',.473,.285,.82],['stone08',.576,.325,.86]);
  break;
 case 'saiho':
  lawn();s.soil.wet=63;s.wall=108;rake('flat',12,36);
  hill(.652,.173,.467,.314,61);hill(.841,.33,.274,.243,35);
  layer('speckled',[[.378,.1],[.45,.3],[.57,.55],[.54,.893]],{edge:90,band:145});
  put(['maple',.184,.062,1.45,180],['pine',.894,.114,1.13,0],['bamboo',.646,.079,.98],['stone07',.7,.133,1.68,175,{moss:74}],['stone03',.52,.173,1.27,164,{moss:77}],['stone05',.624,.231,1.41,0,{moss:71}],['stone09',.745,.279,1.17,155,{moss:57}],['stone10',.551,.346,1.51,175,{moss:66}],['stone06',.69,.429,1.39,45,{moss:88}],['stone05',.553,.48,1.36,291,{moss:63}],['stone11',.411,.36,1.12,0,{moss:81}],['stone02',.411,.575,1.12,174,{moss:78}],['grass',.344,.511,1.43],['fern',.486,.632,1.05],['moss',.684,.534,1.64],['sasa',.82,.512,1.72],['moss',.204,.55,2.01],['fern',.162,.632,1.28],['azalea',.229,.309,1.65],['bamboo',.04,.328,1.36],['stone10',.784,.737,.83,31,{moss:61}],['mondo',.765,.748,.9],['fern',.937,.457,1.75]);
  break;
 case 'daisen':
  patch(.315,.31,.277,.29);patch(.752,.36,.255,.36);
  sea();hill(.44,.118,.32,.29,57);rake('wave',14,50,{angle:74});
  put(['maple',.21,.188,1.22,180],['bamboo',.856,.11,1.22],['cascade',.459,.232,1.27],['hedge',.698,.178,1.37],['fern',.345,.425,1.14],['stone11',.61,.453,1.41,180],['stone05',.369,.525,1.17,72],['stone07',.689,.669,1.26],['grass',.693,.484,1.26],['stone02',.804,.41,1.2],['stone13',.166,.56,1.28]);
  put(['slab',.498,.482,.97,0],['stone08',.486,.769,.98,44]);
  break;

 case 'zuiho':
  rake('swell',19,91,{x:.62,y:.38,angle:-11});hill(.793,.27,.212,.19,34);patch(.82,.228,.142,.15);
  put(['stone14',.328,.551,.5,0],['stone10',.443,.489,.97,13],['stone05',.563,.412,1.47,23],['stone11',.668,.353,1.24,49],['stone01',.744,.298,1.5,178],['stone13',.834,.207,1.52,83],['stone07',.913,.311,1.16,201],['stone02',.21,.606,.53,30],['hedge',.894,.103,1.27]);break;
 case 'raikyu':
  rake('wave',18,65);s.wall=79;
  put(['pine',.82,.139,1.18,180],['azalea',.154,.182,1.71,0,{prune:127}],['hedge',.257,.258,1.37],['hedge',.68,.173,1.91],['azalea',.801,.205,1.56],['azalea',.904,.167,1.13],['stone13',.253,.367,1.15,215],['stone12',.773,.339,.91,64],['stone08',.56,.62,1.29],['stone04',.484,.611,.92,6]);break;
 case 'tofuku':
  s.wall=87;lawn();rake('flat',12,25);put(['azalea',.795,.12,1.81],['hedge',.643,.154,1.17],['maple',.82,.145,1.36,155],['azalea',.887,.231,1.24]);
  for(let row=0;row<7;row++)for(let col=0;col<14;col++){
   if((row+col)%2===0&&col<13-row+(row%3)&&(!row||((col*5+row*3)%11>row-.6)))p('paver',.079+.064*col,.881-.128*row,1.56,0,{tone:'pale',moss:row*4})
  }break;
 case 'ryogen':
  rake('island',14,72);put(['stone13',.273,.625,.92],['stone06',.388,.667,.65],['stone01',.742,.299,.95,180],['stone03',.637,.365,.71,88],['stone14',.815,.45,.63]);
  break;
 case 'kishiwada':
  rake('rings',19,48);
  for(let j=0;j<8;j++){
   const a=Math.PI/4*j,x=.5+Math.cos(a)*.34,y=.5+Math.sin(a)*.33;
   patch(x,y,.077,.08,'moss',{edge:29});
   p(j%2?'stone01':'stone04',x,y,.75,45*j);
   p(j%2?'stone02':'stone10',x+.043,y+.044,.57,45*j+90)
  }
  p('triad',.5,.5,.92);break
 }
 if(form&&s.form!==form&&Object.hasOwn(forms,form)){
  const ratio=forms[form][1]/forms[s.form][1];
  s.form=form;
  for(const o of s.items)o.s=+clamp(ratio*o.s,.2,2.9).toFixed(4);
  for(const layer of s.layers){if(layer.mode==='height')layer.lift=+clamp(ratio*layer.lift,-54,80).toFixed(1);if(layer.geo==='pen'||layer.follow)layer.band=Math.round(clamp(layer.band*ratio,12,245));fitMoss(s,layer)}
 }
 return s
}
function dims(s){const [,w,h]=forms[s.form];return {w,h}}
window.Yard={clamp,rad,copy,fresh,feet,fitMoss,assets,kits,groups,scenes,forms,patterns,surfaces,palettes,kinds,grains,styles,gardenNames,baseSoil,baseRake,blank,item,place,stroke,sample,dims};
})();
;
/* terrain.js */
/* A height-field for the sand, independent of the object layer.
   User strokes and region boundaries stay editable as normalized coordinates. */
(()=>{'use strict';
const Y=window.Yard, {assets,clamp,rad,dims,palettes,grains}=Y;
function gardenCamera(site){
 const {w,h,seat,scene}=site;
 const left=77,end=1774,front=scene==='winter'?800:798.5,width=end-left;
 const wall=x=>scene==='moon'?553.5:scene==='dusk'?555.5:556.1-(x-left)*.0066;
 const depth=v=>v/(1.4-.4*v);
 const px=(u,q)=>left+width*(u+(.1*seat*(1-q)+.023*(2*q-1)*(2-4*u))*(u-u*u));
 const unX=(x,q)=>{
  const aimed=(x-left)/width;let u=aimed;
  for(let j=0;j<4;j++)u+=aimed-(px(u,q)-left)/width;
  return u
 };
 const scale=q=>width*(.885+.234*q)/w;
 const pos=(u,v,z=0)=>{
  const q=depth(v),x=px(u,q),b=wall(x);
  return [x,b+(front-b)*q-z*scale(q)*.958,scale(q)]
 };
 const from=(x,y,field)=>{
  const b=wall(x), q=(y-b)/(front-b);
  let v=q*1.4/(1+.4*q),u=unX(x,q);
  if(field){
   // A raised bank can have several intersections. Prefer the nearest one.
   let fallback=0,diff=1e3;
   const bound=field.extent*width/(w*(front-b))*1.6;
   for(let i=0;i<=64;i++){
    let f=Math.min(1,v+bound)-i*2*Math.max(.002,bound)/64;
    if(f<0||f>1)continue;
    const r=unX(x,depth(f)),z=field.at(r,f),yy=pos(r,f,z)[1];
    if(Math.abs(yy-y)<diff){diff=Math.abs(yy-y);fallback=f}
    if(yy<=y)break
   }
   if(diff<10){v=fallback;u=unX(x,depth(v))}
  }
  return [u,v]
 };
 return {pos,from,unX,wall,px,depth,scale,front,width,left,end}
}
function gardenMill(){
 const {PI,cos,sin,floor,round,abs,min,max,hypot,sqrt,atan2}=Math,tau=2*PI,clamp=(t,l=0,h=1)=>max(l,min(t,h));
 function hash(x,y,seed=4021){
  let t=Math.imul(x,1597334677)^Math.imul(y,3812015801)^seed;
  t=Math.imul(t^t>>>16,2246822507); t=Math.imul(t^t>>>13,3266489909);
  return ((t^t>>>16)>>>0)*2.3283064365386963e-10
 }
 function noise(x,y){
  let a=floor(x),b=floor(y),u=x-a,v=y-b;
  u*=u*(3-2*u);v*=v*(3-2*v);
  let f=hash(a,b),h=hash(a,b+1);
  return f+(hash(a+1,b)-f)*u+v*(h-f+u*(hash(a+1,b+1)-h-hash(a+1,b)+f))
 }
 const make=(w,h)=>{let c=typeof OffscreenCanvas!=='undefined'? new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return c};
 const tiles=new Map();
 // An irregular, lit, seamless mosaic of whole and chipped grains.
 function gravel(type){
  if(tiles.has(type))return tiles.get(type);
  const count=43,size=384,t=new Float32Array(size*size),smooth=type==='pearl'||type==='pebble',fine=type==='sand';
  const A=new Float32Array(count*count*4);
  for(let i=0;i<A.length;i+=4){
   A[i]=.1+.8*hash(i,29);A[i+1]=.1+.8*hash(i,33);A[i+2]=hash(i,73);A[i+3]=hash(i,68)
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const x=i/size*count,y=j/size*count,u=floor(x),v=floor(y);
   let mind=9,second=9,sh=0,l=0,n=0,dx,dy;
   for(let yy=v-1;yy<=v+1;yy++)for(let xx=u-1;xx<=u+1;xx++){
    const no=4*((xx+count)%count+count*((yy+count)%count)),mx=x-xx-A[no],my=y-yy-A[no+1];
    let d=mx*mx+my*my;
    if(d<mind){second=mind;mind=d;dx=mx;dy=my;l=A[no+2];n=A[no+3]}else if(d<second)second=d
   }
   const edge=clamp((second-mind)*9),rr=sqrt(mind),salt=hash(i,j,2991)-.5;
   if(smooth)sh=(.56*dx-.78*dy)*.7+.7*(l-.46)-.53*rr*rr-.16*clamp(rr*3-1.1)-.35*(1-edge)+.115+salt*.09;
   else sh=((l-.5)*.72+.46*(n-.5)+.7*(dx-dy)*(1-edge)+.22*dx-.19*dy-(1-edge)*.37)+salt*.42;
   t[i+j*size]=(fine?.39:1)*sh
  }
  tiles.set(type,t);return t
 }
 const makeup={sand:[.011,.97],chip:[.022,1],grit:[.037,.85],pearl:[.059,.54],pebble:[.104,.37]};
 function describe(soil,W,site){
  const [step,drag]=makeup[soil.mat],mul=site.grains[soil.grain][1],coarse=soil.grain==='coarse';
  const [,r,g,b]=site.palettes[soil.color];
  const gray=soil.color==='black',damp=1-soil.wet*.0028-(site.scene==='wet'?.14:0),snow=site.scene==='winter';
  const sz=8.93/max(1.15,step*mul*W/site.w);
  return {r:r*damp,g:g*damp,b:b*damp,sz,shape:soil.mat==='pebble'?1.58:1,amp:(gray?56:62)*(coarse?1.13:1),
   shade:gravel(soil.mat),mix:soil.grain==='mix',drag:drag*(gray?.74:1)*(coarse?.85:1)}
 }
 function pathMask(L,W,H,P,M,soft){
  const width=L.band*P/100,pts=L.pts;
  if(!pts.length)return null;
  const off=width*(L.geo==='pen'?.6:.03)+(L.edge+4)*P/220+6;
  let x0=W,y0=H,x1=0,y1=0;
  for(const p of pts){const x=p[0]*W,y=p[1]*H;x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}
  let left=max(0,floor(x0-off)),top=max(0,floor(y0-off)),right=min(W,round(x1+off)),bottom=min(H,round(y1+off));
  let w=right-left,h=bottom-top;
  if(w<1||h<1)return null;
  const out=make(w,h),c=out.getContext('2d',{willReadFrequently:true});c.save();c.translate(-left,-top);
  c.lineCap='round';c.lineJoin='round';c.lineWidth=width;
  const blur=(soft?max(P*.075,width*.23):min(width*.25,P*.095))*L.edge/100;
  if(blur>.1)c.filter='blur('+blur+'px)';
  c.fillStyle=c.strokeStyle='white';
  c.beginPath();
  if(L.geo==='ellipse'&&pts.length>1){
   const a=pts[0],b=pts[pts.length-1];
   c.ellipse((a[0]+b[0])*W/2,(a[1]+b[1])*H/2,max(2,abs(a[0]-b[0])*W/2),max(2,abs(a[1]-b[1])*H/2),0,0,tau);c.fill()
  }else{
   c.moveTo(pts[0][0]*W,pts[0][1]*H);
   for(let j=1;j<pts.length;j++)c.lineTo(pts[j][0]*W,pts[j][1]*H);
   if(L.geo==='lasso'&&pts.length>2){c.closePath();c.fill()}
   else if(pts.length<2){c.arc(pts[0][0]*W,pts[0][1]*H,width*.5,0,tau);c.fill()}
   else c.stroke()
  }
  c.restore();
  if(M===true){
   c.save();c.globalCompositeOperation='source-atop';c.fillStyle='rgb(127,127,127)';c.fillRect(0,0,w,h);
   if(L.pattern.depth&&L.pattern.type!=='flat'){
    c.translate(-left,-top);c.lineJoin=c.lineCap='round';c.globalCompositeOperation='source-atop';
    const dx=L.pattern.space*P/100*.64,n=max(1,round(width/dx/2));
    // Each tooth follows a separate offset curve. The inside teeth shorten around bends.
    let normals=pts.map((p,i)=>{
     const a=pts[max(i-2,0)],b=pts[min(pts.length-1,i+2)];
     let u=(b[0]-a[0])*W,v=(b[1]-a[1])*H,r=hypot(u,v)||1;
     return [-v/r,u/r]
    });
    if(pts.length<2)normals=[[0,1]];
    for(let z=-n;z<=n;z++)for(let sign of [-1,1]){
     const offset=z*dx+sign*dx*.19;c.beginPath();c.lineWidth=dx*.39;
     c.strokeStyle=sign===-1?'#f3f3f3':'#171717';
     for(let i=0;i<pts.length;i++){
      let p=pts[i],a=normals[i],sx=p[0]*W+a[0]*offset,sy=p[1]*H+a[1]*offset;
      if(i)c.lineTo(sx,sy);else c.moveTo(sx,sy)
     }
     if(pts.length===1){c.moveTo(pts[0][0]*W-width*.35,pts[0][1]*H+offset);c.lineTo(pts[0][0]*W+width*.35,pts[0][1]*H+offset)}
     c.stroke()
    }
   }c.restore()
  }
  return {left,top,w,h,data:c.getImageData(0,0,w,h).data}
 }

 function compute(site,W,tex){
  const Wm=site.w,Hm=site.h,H=min(round(W*Hm/Wm),round(W*.92)),N=W*H,px=W/Wm,py=H/Hm;
  const soil=site.soil,layers=site.layers,pattern=site.pattern,base=describe(soil,W,site);
  const image=new Uint8ClampedArray(N*4),height=new Float32Array(N),relief=new Float32Array(N),response=new Float32Array(N);
  const cells=tex||{},kindTex={sand:'sand',chip:'chip',grit:'chip',pearl:'river',pebble:'river'};
  const ca=cos(pattern.angle*PI/180),sa=sin(pattern.angle*PI/180),frequency=100*tau/pattern.space;
  const ox=pattern.x*Wm,oy=pattern.y*Hm;
  const mode=pattern.type;
  function grain(k,d,t,i,j,v){
   const x=i*d.sz,y=j*d.sz*d.shape;
   const field=d.shade;
   let f=field[(x|0)%384+((y|0)%384)*384];
   if(d.mix){
    const ratio=clamp(.1+noise(i*.046,j*.046)*.97);
    f=f*(1-ratio)+field[((x*.5)|0)%384+(((y*.5)|0)%384)*384]*ratio
   }
   const coarse=t?t[(i%512)+((j%512)<<9)]*.72:0;
   const z=(f*d.amp+coarse+(hash(i,j,743)-.5)*26)+(hash(i>>2,j>>2,318)-.5)*8;
   const ix=k*4;
   image[ix]+=v*(d.r+z-image[ix]);image[ix+1]+=v*(d.g+z-image[ix+1]);image[ix+2]+=v*(d.b+z-image[ix+2]);
   image[ix+3]=255;response[k]+=v*(d.drag-response[k])
  }
  const mainTex=cells[kindTex[soil.mat]];
  for(let j=0,k=0;j<H;j++){
   const v=j/py, vv=v-oy;
   for(let i=0;i<W;i++,k++){
    const u=i/px,uu=u-ox;
    grain(k,base,mainTex,i,j,1);
    const x=ca*uu+sa*vv,y=ca*vv-sa*uu;
    let phase=y;
    switch(mode){
     case 'flat':phase=0;break;
     case 'wave':phase=y+.172*sin(x*1.47+sin(y*.94))+.055*cos(x*2.04+y*1.08);break;
     case 'swell':phase=y+.234*sin(x*2.33+y*.65)+.089*cos(x*3.81-y*1.02)+.037*sin(x*5.12+y*2.03);break;
     case 'rings':phase=sqrt(x*x+y*y);break;
     case 'eddy':phase=sqrt(x*x+(y*y)*1.07)+atan2(y,x)*3/frequency+.042*sin(2*x+.22*y);break;
     case 'check':{let span=pattern.space*.06;phase=(floor(x/span)+floor(y/span))&1?x:y;break}
     case 'island':phase=y+.05*sin(x*2);break;
    }
    relief[k]=phase
   }
  }
  // Blend adjoining comb passes into the contours of rocks. Work only inside their influence radii.
  const wrap=mode!=='flat'&&(mode==='island'||pattern.wrap);
  function around(rocks){
   if(!rocks?.length)return;
   const bias=new Float32Array(N);
   for(const [x,y,w,h,angle] of rocks){
    const r=angle*PI/180,cs=cos(r),sn=sin(r);
    const buffer=(mode==='island'?.96:.48)*clamp(.68+w*.4,.58,1.6),limit=max(w,h)+buffer;
    const mx=max(0,round((x*Wm-limit)*px)),Mx=min(W,round((x*Wm+limit)*px));
    const my=max(0,round((y*Hm-limit)*py)),My=min(H,round((y*Hm+limit)*py));
    for(let j=my;j<My;j++)for(let i=mx,k=j*W+i;i<Mx;i++,k++){
     let xx=i/px-x*Wm,yy=j/py-y*Hm;
     let a=(xx*cs-yy*sn)/w,b=(xx*sn+yy*cs)/h;
     let dist=(sqrt(a*a+b*b)-1)*min(w,h),t=clamp((buffer-dist)/(buffer*.73));
     if(t<=bias[k])continue;
     bias[k]=t;t=t*t*(3-2*t);
     let signal=sin(dist*frequency+.13);
     const first=relief[k],main=sin(first*frequency);
     rim[k]=main*(1-t)+signal*t;uses[k]=1
    }
   }
  }
  const rim=new Float32Array(wrap?N:0),uses=new Uint8Array(wrap?N:0);
  if(wrap)around(site.obstacles);
  for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
   const s=uses[k]?rim[k]:mode==='flat'?0:sin(relief[k]*frequency);
   relief[k]=(s+.22*s*s-.11)*pattern.depth/100
  }
  for(let L of layers){
   if(L.hide||!L.pts.length)continue;
   const lifting=L.mode==='height',moss=['moss','thin','speckled'].includes(L.mode),rake=L.mode==='rake',coat=L.mode==='coat';
   const m=pathMask(L,W,H,px,rake,lifting);
   if(!m)continue;
   const d=coat?describe(L.soil,W,site):null,tex=coat?cells[kindTex[L.soil.mat]]:null;
   const tone=L.mode==='thin'?.61:L.mode==='speckled'?.83:1;
   for(let y=0,a=0;y<m.h;y++){
    const j=m.top+y;
    for(let x=0,k=j*W+m.left;x<m.w;x++,a+=4,k++){
     let v=m.data[a+3]/255;if(v<.001)continue;
     const i=x+m.left,idx=k*4;
     if(lifting){
      const fade=v*v*(3-2*v);
      height[k]=clamp(height[k]+L.lift*.01*fade,-.42,1.16);continue
     }
     if(rake||L.mode==='smooth'){
      const z=rake?(m.data[a]-127)/108*L.pattern.depth*.012:0;
      relief[k]+=(z-relief[k])*v;continue
     }
     const fleck=hash(i,j,98)-.5;
     if(coat||moss)v=clamp(v+fleck*v*(1-v)*1.68);
     if(coat)grain(k,d,tex,i,j,v);
     else if(moss){
      const d0=noise(i*.058+2.4,j*.076)-.5,d1=noise(i*.018,j*.018)-.5,dt=noise(i*.28,j*.31)-.5;
      const t=cells.moss?cells.moss[(i%512)+((j%512)<<9)]:0;
      if(L.mode==='speckled')v*=clamp(.74+d0*1.47+d1*1.5+dt+fleck*.73);
      v*=tone;
      let light=(fleck*51+d0*41+d1*39+dt*42+t*.47);
      const green=site.scene==='autumn'?.88:1;
      image[idx]+=v*(103+light-image[idx]);image[idx+1]+=v*((117+light)*green-image[idx+1]);image[idx+2]+=v*(52+light*.47-image[idx+2]);
      height[k]+=v*.034;response[k]*=1-v;relief[k]*=1-v
     }else if(L.mode==='erase'){
      grain(k,base,mainTex,i,j,v);height[k]*=1-v;relief[k]*=1-v
     }
    }
   }
  }
  // Borders stay flush with the wall and timber threshold.
  let extent=0;
  for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
   const t=clamp(min(j/py,(H-j-1)/py)/.34);
   height[k]*=t*t*(3-2*t);
   extent=max(extent,abs(height[k]))
  }
  for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
   let q=k*4;
   const dx=(height[i>2?k-3:k]-height[i<W-3?k+3:k])*px/6,dy=(height[j>2?k-3*W:k]-height[j<H-3?k+3*W:k])*py/6;
   const slope=clamp((dy-dx)*.21,-.29,.24);
   let z=1+slope+height[k]*.048;
   let rake=relief[k]*response[k];
   const ridge=(rake>0?36:49)*rake;
   if(site.scene==='winter'){
    const a=.24*clamp((image[q]+42)/190);image[q]+=(230-image[q])*a;image[q+1]+=(235-image[q+1])*a;image[q+2]+=(242-image[q+2])*a
   }
   image[q]=image[q]*z+ridge;image[q+1]=image[q+1]*z+ridge;image[q+2]=image[q+2]*z+ridge
  }
  const cam=gardenCamera(site),sh=Math.ceil(.29*W),top=cam.front-cam.width*sh/W;
  const front=new Uint8ClampedArray(sh*W*4),last=new Float32Array(W),prior=new Int32Array(W);
  last.fill(-1);
  // Column-wise projection leaves high ground in front of lower ground.
  for(let j=0;j<H;j++){
   const v=j/(H-1),q=cam.depth(v),sc=cam.scale(q);
   for(let i=0;i<W;i++){
    const x=cam.left+cam.width*(i+.5)/W;
    const u=clamp(cam.unX(x,q));
    const si=j*W+round(u*(W-1)),sk=si*4;
    const b=cam.wall(x),y=(b+q*(cam.front-b)-height[si]*sc*.958-top)*W/cam.width;
    if(j===0){last[i]=y-1;prior[i]=sk}
    let py=last[i],a=prior[i];
    const start=max(0,round(py)),end=min(sh,round(y));
    if(end>start)for(let r=start;r<end;r++){
     const t=clamp((r+.5-py)/(y-py)),ix=(r*W+i)*4;
     for(let c=0;c<3;c++)front[ix+c]=image[a+c]+t*(image[sk+c]-image[a+c]);
     front[ix+3]=255
    }
    prior[i]=sk;last[i]=y
   }
  }
  const rw=round(W/4),rh=round(H/4),mesh=new Float32Array(rw*rh);
  for(let j=0;j<rh;j++)for(let i=0;i<rw;i++)mesh[j*rw+i]=height[round(j*(H-1)/(rh-1))*W+round(i*(W-1)/(rw-1))];
  return {W,H,sh,top,rw,rh,mesh,extent,image,front}
 }
 return compute
}

function surface(w,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
const imgs=new Map(),loads=new Map(),files=new Map();
function load(src){
 if(loads.has(src))return loads.get(src);
 const img=new Image(),p=new Promise(resolve=>{
  let retry=0;
  img.onload=()=>{files.delete(src);imgs.set(src,img);resolve(img)};
  img.onerror=()=>{if(!retry++&&location.protocol!=='file:'){setTimeout(()=>img.src=src,470);return}files.set(src,true);loads.delete(src);console.warn('未能读取图像',src);resolve(null)}
 });
 loads.set(src,p);
 img.decoding='async';img.src=src;return p
}
function mount(pixels,width,height){
 const canvas=surface(width,height);canvas.getContext('2d').putImageData(new ImageData(pixels,width,height),0,0);return canvas
}
function describe(s){
 const obstacles=[];
 for(const ob of s.items){
  const a=assets[ob.k];
  if(!a||ob.hide||(!a.rock&&!a.water&&!a.light&&ob.k!=='moss'))continue;
  obstacles.push([ob.u,ob.v,Math.max(.05,a.w*ob.s*.474),Math.max(.05,a.d*ob.s*.444),ob.r])
 }
 return {...dims(s),seat:s.seat,scene:s.scene,soil:s.soil,layers:s.layers,pattern:s.pattern,palettes,grains,obstacles:[...s.traces,...obstacles]}
}
function field(out){
 const {W,H,rw,rh,mesh,extent,sh,top}=out;
 function at(u,v){
  const x=clamp(u)*(rw-1.001),y=clamp(v)*(rh-1.001),i=x|0,j=y|0,k=j*rw+i,fx=x-i,fy=y-j;
  return (mesh[k]*(1-fx)+mesh[k+1]*fx)*(1-fy)+(mesh[k+rw]*(1-fx)+mesh[k+rw+1]*fx)*fy
 }
 return {W,H,mesh,extent,at,plan:mount(out.image,W,H),court:mount(out.front,W,sh),top}
}
let pending,worker,running=false,textures,computeSync;
async function loadTexture(){
 const converted={};
 await Promise.all(['sand','chip','river','moss'].map(async k=>{
  const image=await load('assets/ground-'+k+'.webp');
  if(!image)return;
  try{
   const c=surface(512).getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0,512,512);
   const rgba=c.getImageData(0,0,512,512).data,arr=new Int8Array(512*512);let avg=0;
   for(let i=1;i<rgba.length;i+=4)avg+=rgba[i]/arr.length;
   for(let p=0;p<arr.length;p++)arr[p]=clamp(rgba[p*4+1]-avg,-95,95);
   converted[k]=arr
  }catch(e){if(e.name!=='SecurityError')throw e}
 }));
 return converted
}
function createWorker(){
 if(typeof Worker!=='function'||typeof OffscreenCanvas!=='function')return null;
 const code=gardenCamera.toString()+'\n'+gardenMill.toString()+'\n'+
 'const compute=gardenMill();let textures;onmessage=e=>{const {site,width,tex}=e.data;if(tex)textures=tex;const out=compute(site,width,textures);postMessage(out,[out.image.buffer,out.front.buffer,out.mesh.buffer])}';
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
 try{return new Worker(url)}catch{return null}finally{setTimeout(()=>URL.revokeObjectURL(url),2000)}
}
let current,waiting,alive=false;
async function dispatch(){
 if(running||!waiting)return;
 running=true;const work=waiting;waiting=undefined;
 let maps;
 try{maps=await (textures??=loadTexture())}catch{maps={};textures=undefined}
 if(Object.keys(maps).length<4){textures=undefined;alive=false}
 if(worker===undefined)worker=createWorker();
 function done(out){
  running=false;work.resolve(field(out));dispatch()
 }
 function fallback(){
  if(worker)worker.terminate();worker=null;
  try{computeSync??=gardenMill();done(computeSync(work.site,work.width,maps))}
  catch(e){running=false;work.reject(e);dispatch()}
 }
 if(worker){
  worker.onmessage=ev=>done(ev.data);worker.onerror=ev=>{ev.preventDefault();fallback()};
  worker.postMessage({site:work.site,width:work.width,tex:alive?null:maps});alive=!!textures
 }else fallback()
}
function request(s,width=1536){
 // Intermediate slider frames may be skipped. Always finish the most recent committed state.
 return new Promise((resolve,reject)=>{
  if(waiting)waiting.resolve(null);
  waiting={site:JSON.parse(JSON.stringify(describe(s))),width,resolve,reject};dispatch()
 })
}
Object.assign(Y,{surface,imgs,files,load,request,camera:s=>gardenCamera({...dims(s),seat:s.seat,scene:s.scene})})
})();
;
/* renderer.js */
/* The same normalized ground plane feeds the design drawing, veranda and saved prints.
   In the veranda view a Cycles turntable frame replaces the plan sprite. */
(()=>{'use strict';
const Y=window.Yard,{assets,clamp,rad,copy,dims,load,surface,imgs,scenes}=Y;
const A=1774,B=887,tau=Math.PI*2;
const cache=new Map(),shades=new Map(),baseCache=new WeakMap();
function touch(key,cache,val,n){
 if(cache.size>=n)cache.delete(cache.keys().next().value);
 cache.set(key,val);return val
}
const aFor=(o,s)=>assets[o.k==='maple'&&s.scene==='autumn'?'autumn':o.k];
async function prepare(s,extra=[]){
 const srcs=new Set([scenes[s.scene][1]]);
 for(const o of [...s.items,...extra]){
  let a=aFor(o,s);
  if(!a||o.hide||a.kit)continue;
  srcs.add(a.src);if(a.top)srcs.add(a.top)
 }
 await Promise.all([...srcs].map(load));return [...srcs].every(k=>imgs.has(k))
}
const sceneFilters={moon:'brightness(.51) saturate(.69)',dusk:'brightness(.77) sepia(.28) saturate(1.22)',mist:'brightness(.91) saturate(.74)',wet:'brightness(.79) saturate(1.11)',winter:'brightness(.89) saturate(.66)',autumn:'brightness(.92) sepia(.13)'};
const toneFilters={native:'',slate:'grayscale(.87) hue-rotate(128deg) brightness(.91)',char:'grayscale(.8) brightness(.61)',pale:'grayscale(.62) brightness(1.36)',rust:'sepia(.52) saturate(1.32)'};
function cut(a,plan,r){
 if(a.atlas){
  const pos=a.atlas==='plants'&&plan?a.index-3:a.index,im=imgs.get(plan?a.top:a.src);
  if(!im)return;
  const w=im.naturalWidth/a.cols,h=im.naturalHeight/a.rows;
  return {im,clip:[(pos%a.cols)*w+1,Math.floor(pos/a.cols)*h+1,w-2,h-2],key:pos+'-'+plan}
 }
 const im=imgs.get(a.src);if(!im)return;
 const n=plan?0:1+((Math.round(r/a.step)%a.n)+a.n)%a.n,w=im.width/3;
 return {im,clip:[n%3*w,Math.floor(n/3)*w,w,w],key:n}
}
function tint(c,col,amt){
 c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=amt;c.fillStyle=col;c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore()
}
function ellipse(c,x,y,w,h,color){
 c.beginPath();c.ellipse(x,y,Math.max(.01,w),Math.max(.01,h),0,0,tau);c.fillStyle=color;c.fill()
}
function radial(c,x,y,w,h,list){
 if(!(w>0&&h>0))return;
 c.save();c.translate(x,y);c.scale(w,h);const g=c.createRadialGradient(0,0,0,0,0,1);
 for(const [p,col] of list)g.addColorStop(p,col);
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function vignette(c,ob){
 let g=c.createLinearGradient(0,0,0,c.canvas.height);
 g.addColorStop(0,'rgba(255,242,184,.027)');g.addColorStop(.51,'rgba(86,74,47,0)');g.addColorStop(1,ob?'rgba(23,21,15,.26)':'rgba(14,25,13,.16)');
 c.save();c.globalCompositeOperation='source-atop';c.fillStyle=g;c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore()
}
function padStone(c,N,o,a,plan){
 const anchor=plan?.5:a.anchor,low=plan?.5+a.d/a.span*.45:anchor+a.d/a.span*.105;
 const cut=clamp(low-(plan?0:o.bury/100*a.h/a.span),.24,1.1);
 if(!plan&&o.bury>0){
  c.save();c.globalCompositeOperation='destination-in';
  const g=c.createLinearGradient(0,0,0,N);g.addColorStop(clamp(cut-.032),'#000');g.addColorStop(clamp(cut+.003),'transparent');c.fillStyle=g;c.fillRect(0,0,N,N);c.restore()
 }
 if(o.moss>0){
  c.save();c.globalCompositeOperation='source-atop';
  let t=89;const rand=()=>{t=(Math.imul(1664525,t)+1013904223)>>>0;return t/4294967296};
  const factor=o.moss/100,w=a.w/a.span,h=(plan?a.d:a.h)/a.span;
  const m=plan?.5:cut;
  for(let i=0;i<46+factor*168;i++){
   const r=rand()*tau,q=rand(),x=plan?.5+w*.49*Math.cos(r)*(.94-.38*q*factor):rand(),y=plan?.5+h*.49*Math.sin(r)*(.96-.36*q*factor):m-h*(.028+.74*q*q*factor);
   let green=rand();
   const col=green<.3?'rgba(74,87,29,.45)':green<.73?'rgba(55,66,24,.49)':'rgba(146,145,49,.38)';
   const sz=N*(.006+.042*rand())*(.4+factor);
   ellipse(c,x*N,y*N,sz,sz*.77,col);
   if(i%2===0)ellipse(c,x*N+sz*.09,y*N-sz*.44,sz*.33,sz*.21,'rgba(187,190,88,.24)')
  }
  c.restore()
 }
}
function water(c,N,o,a,plan){
 const f=o.water/100,ry=plan?1:.26,sz={wild:.168,round:.172,square:.145,jar:.206}[o.k]*N/a.span;
 const cx=N*.5,cy=N*(plan?.5:a.water);
 c.save();c.beginPath();
 if(o.k==='square')c.rect(cx-sz,cy-sz*ry,sz*2,sz*ry*2);
 else c.ellipse(cx,cy,sz,sz*ry*(o.k==='wild'?.8:1),0,0,tau);
 c.clip();const grad=c.createLinearGradient(cx,cy-sz*ry,cx,cy+sz*ry);
 grad.addColorStop(0,'#282a24');grad.addColorStop(.72,'#535044');grad.addColorStop(1,'#777468');
 c.fillStyle=grad;c.fillRect(0,0,N,N);
 if(f>0){
  const y=cy+sz*ry*(1-f)*1.22;
  const g=c.createLinearGradient(cx-sz,y-sz*ry,cx+sz,y+sz*ry);g.addColorStop(0,'#334538');g.addColorStop(.45,'#82938a');g.addColorStop(.75,'#b1bfab');g.addColorStop(1,'#708079');
  if(o.k==='square')c.fillStyle=g,c.fillRect(cx-sz,y-sz*ry,sz*2,sz*2*ry);
  else ellipse(c,cx,y,sz*(.86+f*.14),sz*ry,g);
  if(f>.46){
   ellipse(c,cx+.19*sz,y-.16*sz*ry,.49*sz,.027*sz,'rgba(251,243,187,.65)');
   ellipse(c,cx-.18*sz,y+.15*sz*ry,.27*sz,.015*sz,'rgba(225,241,220,.67)');
  }
 }
 c.restore()
}

function tile(o,plan,s,quality){
 const a=aFor(o,s),frame=cut(a,plan,o.r);if(!frame)return;
 const lamp=!!a.light&&o.lit&&['dusk','moon','mist','wet'].includes(s.scene);
 const name=[a.k,frame.key,plan,quality,s.scene,o.tone,o.bury,o.moss,o.density,o.water,!!lamp].join('/');
 if(cache.has(name))return cache.get(name);
 const N=a.atlas?(quality>1?560:416):(quality>1?396:312),img=surface(N),c=img.getContext('2d',{willReadFrequently:true});
 c.imageSmoothingQuality='high';
 c.filter=toneFilters[o.tone]||'none';
 if(a.plant)c.filter='saturate(.76) brightness(.89) contrast(1.12)';
 c.drawImage(frame.im,...frame.clip,0,0,N,N);c.filter='none';
 if(a.rock||a.light||a.water||a.cat==='wall'||a.cat==='path')padStone(c,N,o,a,plan);
 if(a.water!==undefined)water(c,N,o,a,plan);
 if(a.plant&&o.density<98){
  let seed=23;const noise=()=>{seed=(Math.imul(seed,16807)+1)>>>0;return seed/4294967296};
  c.save();c.globalCompositeOperation='destination-out';
  for(let j=0;j<(100-o.density)*6;j++){
   const x=noise()*N,y=noise()*N*.78;
   const r=noise()*N*.027;ellipse(c,x,y,r,.65*r,'rgba(0,0,0,.53)')
  }
  c.restore()
 }
 if(a.rock&&o.tone==='slate')tint(c,'#32515a',.17);
 if(s.scene==='moon'){tint(c,'#092744',.46);tint(c,'#050c13',.26)}
 else if(s.scene==='dusk'){tint(c,'#a45623',.20);tint(c,'#1b0e05',.31)}
 else if(s.scene==='winter'){
  tint(c,'#7c8791',.22);
  const layer=surface(N),lc=layer.getContext('2d');lc.drawImage(img,0,0);lc.globalCompositeOperation='source-in';lc.fillStyle='#eeefe8';lc.fillRect(0,0,N,N);
  lc.globalCompositeOperation='destination-out';lc.drawImage(img,0,plan?-1:N*.014);
  c.globalAlpha=.78;c.drawImage(layer,0,0);c.globalAlpha=1
 }else if(s.scene==='autumn')tint(c,'#70350b',.16);
 else if(s.scene==='mist')tint(c,'#58706a',.115);
 else if(s.scene==='wet')tint(c,'#0c201d',.27);
 vignette(c,a.plant);
 if(lamp&&!plan){
  const x=N*.5,y=a.light*N,r=N*(o.k==='snow'?.086:o.k==='kasuga'?.052:.084);
  c.save();c.globalCompositeOperation='source-atop';
  radial(c,x,y,r*1.76,r*1.45,[[0,'#fffde7'],[.36,'#f9d28d'],[.61,'rgba(255,155,57,.42)'],[1,'rgba(253,172,43,0)']]);c.restore()
 }
 let pixels,bounds=[.1,.15,.9,.89];
 try{
  let data=c.getImageData(0,0,N,N).data,p=new Uint8Array(N*N),x0=N,y0=N,x1=0,y1=0;
  for(let j=0,i=0;j<N;j++)for(let x=0;x<N;x++,i++){
   const a=data[i*4+3];p[i]=a;
   if(a>46){if(x<x0)x0=x;if(x>x1)x1=x;if(j<y0)y0=j;if(j>y1)y1=j}
  }
  pixels=p;bounds=[x0/N,y0/N,x1/N,y1/N]
 }catch{}
 const shadow=surface(148),sh=shadow.getContext('2d');
 sh.drawImage(img,0,0,148,148);sh.globalCompositeOperation='source-in';sh.fillStyle='#130f08';sh.fillRect(0,0,148,148);
 const blurred=surface(148),b=blurred.getContext('2d');
 b.filter=a.plant?'blur(3.2px)':'blur(2px)';b.drawImage(shadow,0,0);
 return touch(name,cache,{img,pixels,bounds,shadow:blurred,N,lamp},65)
}
function getUnderlay(s,f,plan,scale){
 let label=[s.scene,s.wall,plan,scale].join('|');
 let el=baseCache.get(f);
 if(el&&el[label])return el[label];
 if(!el){el={};baseCache.set(f,el)}
 const base=surface(Math.round(A*scale),Math.round(B*scale)),c=base.getContext('2d');
 c.scale(scale,scale);c.imageSmoothingQuality='high';
 const scene=s.scene,plate=imgs.get(scenes[scene][1]),cam=Y.camera(s);
 if(plan){
  const {W,H,X,Z}=planBox(s);
  c.fillStyle='#504b3d';c.fillRect(0,0,A,B);
  if(plate){
   c.filter='brightness(.54) saturate(.47) blur(3px)';c.drawImage(plate,75,805,1690,81,0,0,A,B);c.filter='none'
  }
  c.save();c.shadowColor='#0008';c.shadowBlur=21*scale;c.shadowOffsetY=6;
  c.fillStyle='#23261b';c.fillRect(X-8,Z-8,W+16,H+16);c.restore();
  c.save();c.filter=sceneFilters[scene]||'none';c.drawImage(f.plan,X,Z,W,H);c.restore();
  const g=c.createLinearGradient(X,Z,X,Z+H);
  g.addColorStop(0,'rgba(13,12,5,.31)');g.addColorStop(.07,'rgba(13,10,6,.035)');g.addColorStop(.94,'rgba(13,12,5,.015)');g.addColorStop(1,'rgba(23,15,5,.12)');
  c.fillStyle=g;c.fillRect(X,Z,W,H);
  c.strokeStyle='#dfbc8966';c.lineWidth=2;c.strokeRect(X-7,Z-7,W+14,H+14);
  c.save();c.strokeStyle='#e9dfbcaa';c.lineWidth=1.5;
  const {w,h}=dims(s);
  c.beginPath();
  for(let i=0;i<=w;i+=.25){let x=X+i*W/w;c.moveTo(x,Z-11);c.lineTo(x,Z-(i%1?14:23))}
  for(let i=0;i<=h;i+=.25){let y=Z+i*H/h;c.moveTo(X-11,y);c.lineTo(X-(i%1?14:23),y)}
  c.stroke();c.restore()
 }else if(plate){
  const wallShift=(100-s.wall)*1.32,original=406,foot=551,now=original+wallShift;
  c.save();
  if(scene==='mist')c.filter='brightness(1.03) contrast(.8) saturate(.61)';
  if(scene==='wet')c.filter='brightness(.86) contrast(1.15) saturate(.88)';
  if(!wallShift)c.drawImage(plate,0,0,A,B);
  else {
   c.drawImage(plate,0,0,A,original,0,0,A,now+1);
   c.drawImage(plate,0,original,A,foot-original,0,now,A,foot-now+1);
   c.drawImage(plate,0,foot,A,B-foot,0,foot,A,B-foot)
  }
  c.restore();
  // Draw the projected ground on transparent film. The original canopy shadows illuminate all soil types.
  const sand=surface(f.W,f.court.height),p=sand.getContext('2d');
  p.drawImage(f.court,0,0);p.globalCompositeOperation='source-atop';
  const tint=(color,opacity)=>{p.globalAlpha=opacity;p.fillStyle=color;p.fillRect(0,0,sand.width,sand.height);p.globalAlpha=1};
  if(scene==='moon')tint('#557ead',.56);
  if(scene==='dusk')tint('#db7138',.39);
  if(scene==='autumn')tint('#be773b',.19);
  if(scene==='winter')tint('#dbe5f6',.36);
  if(scene==='wet')tint('#29433f',.1);
  if(scene==='mist')tint('#b9c3bd',.12);
  if(!['mist','winter'].includes(scene)){
   const light=surface(364,55),lc=light.getContext('2d');
   lc.filter='blur(.54px) brightness('+(scene==='moon'?1.15:scene==='dusk'?1.2:1.12)+')';
   lc.drawImage(plate,cam.left,557,cam.width,cam.front-557,0,0,364,55);
   const mask=surface(sand.width,sand.height);const mc=mask.getContext('2d');
   mc.imageSmoothingQuality='high';
   const span=(cam.front-f.top),sy=(555-f.top)/span*sand.height;
   mc.drawImage(light,0,0,364,3,0,0,sand.width,sy+1);
   mc.drawImage(light,0,sy-.8,sand.width,sand.height-sy+1);
   mc.globalCompositeOperation='destination-in';mc.drawImage(sand,0,0);
   p.globalCompositeOperation='multiply';p.globalAlpha=scene==='wet'?.48:scene==='moon'?.92:scene==='dusk'?.89:.866;
   p.drawImage(mask,0,0);p.globalAlpha=1
  }
  const edge=p.createLinearGradient(0,(548-f.top)/(cam.front-f.top)*sand.height,0,sand.height);
  edge.addColorStop(0,'rgba(27,20,11,.52)');edge.addColorStop(.08,'rgba(52,45,23,.08)');edge.addColorStop(.58,'rgba(67,50,35,0)');edge.addColorStop(.95,'rgba(50,32,13,.06)');edge.addColorStop(1,'rgba(12,9,4,.25)');
  p.globalCompositeOperation='source-atop';p.fillStyle=edge;p.fillRect(0,0,sand.width,sand.height);
  c.drawImage(sand,cam.left,f.top,cam.width,cam.front-f.top+.6);
 }
 if(Object.keys(el).length>4)delete el[Object.keys(el)[0]];
 if(plate)el[label]=base;
 return base
}
function planBox(s){
 const {w,h}=dims(s),H=820,W=Math.min(1701,H*w/h),X=(A-W)/2,Z=(B-H)/2;
 return {W,H,X,Z}
}
function projection(s,f,plan){
 const camera=Y.camera(s),{W,H,X,Z}=planBox(s),{w,h}=dims(s);
 const pos=(u,v,high=f.at(u,v))=>plan?[X+u*W,Z+v*H,W/w]:camera.pos(u,v,high);
 const from=(x,y)=>plan?[(x-X)/W,(y-Z)/H]:camera.from(x,y,f);
 return {pos,from,camera,plan,X,Z,W,H,w,h}
}

function frameObject(s,f,o,box,quality){
 const a=aFor(o,s),{pos,plan}=box,tex=tile(o,plan,s,quality);
 if(!tex)return;
 const z=f.at(o.u,o.v)-(plan?0:o.bury*.0085*a.h*o.s+(a.plant&&a.atlas!=='trees'?a.h*o.s*.038:0)),[x,y,scale]=pos(o.u,o.v,z),meter=scale*o.s;
 const size=a.span*meter,sy=o.prune/100,sx=o.spread/100;
 const w=size*sx,h=size*(plan?(a.atlas==='islands'?.88:1):sy);
 const anchX=plan?.5:a.anchorX||.5,anchY=plan?.5:a.anchor;
 // At eye level the sprites are photographed at discrete azimuths. The plan remains continuous.
 const flip=!plan&&a.atlas&&Math.cos(rad(o.r))<0?-1:1;
 const angle=plan?-rad(o.r):rad(o.tilt||0),si=Math.sin(angle),co=Math.cos(angle);
 const mirror=flip===-1?-1:1;
 const l=-anchX*w,t=-anchY*h;
 function local(fx,fy){let dx=(fx*w+l)*mirror,dy=fy*h+t;return [x+co*dx-si*dy,y+si*dx+co*dy]}
 function uv(px,py){const dx=px-x,dy=py-y;return [(dx*co+dy*si)*mirror/w+anchX,(dy*co-dx*si)/h+anchY]}
 const [aa,ab,ac,ad]=tex.bounds,corners=[[aa,ab],[ac,ab],[ac,ad],[aa,ad]].map(v=>local(...v));
 const bounds=[Math.min(...corners.map(c=>c[0])),Math.min(...corners.map(c=>c[1])),Math.max(...corners.map(c=>c[0])),Math.max(...corners.map(c=>c[1]))];
 function hit(px,py){
  const [u,v]=uv(px,py);
  if(u<aa||u>ac||v<ab||v>ad)return false;
  if(!tex.pixels)return true;
  return tex.pixels[(u*tex.N|0)+(v*tex.N|0)*tex.N]>29
 }
 const groundY=plan?y:pos(o.u,o.v,f.at(o.u,o.v))[1];
 return {o,a,x,y,groundY,z,w,h,tex,local,hit,angle,mirror,l,t,meter,plan,scale,bounds}
}
function floorClip(c,b){
 c.beginPath();if(b.plan)c.rect(b.X,b.Z,b.W,b.H);
 else{const {left,end,front}=b.camera;c.rect(left,0,end-left,front+.8)}c.clip()
}
function shadow(c,r,s){
 const {meter,a,o,x,y,plan,w,h,l,t,tex,angle}=r;
 const moon=s.scene==='moon',low=s.scene==='dusk',mist=s.scene==='mist'||s.scene==='winter';
 const width=a.w*meter*o.spread/100,height=a.h*meter*o.prune/100;
 const footY=plan?y:Math.min(r.groundY,r.bounds[3]-1);
 c.save();c.translate(x,footY);
 if(a.h>.15){
  const dir=low?.92:moon?-.39:-.81;
  c.save();c.globalAlpha=mist?.087:moon?.28:low?.57:.49;
  if(plan){
   const shrink=a.atlas==='trees'?.77:1.03;
   c.translate(dir*height*.65,height*.34);c.rotate(angle);c.scale(shrink,shrink)
  }else{
   c.transform(r.mirror,0,-dir,-.258,-dir*(y-footY),-.258*(y-footY));c.rotate(angle)
  }
  c.drawImage(tex.shadow,l,t,w,h);c.restore()
 }
 if(plan)c.rotate(angle);
 const foot=a.atlas==='trees'?.18:a.k==='kasuga'?.53:a.k==='oribe'?.57:(a.k==='gate'||a.k==='reedgate')?.76:.91;
 if(s.scene==='winter')c.globalAlpha=.72;
 radial(c,0,0,width*foot*.83,Math.max(6,meter*a.d*(plan?.72:.203)),[[0,'rgba(18,16,7,.72)'],[.56,'rgba(17,12,8,.35)'],[1,'rgba(25,14,6,0)']]);
 if(!plan)radial(c,0,0,width*foot*.55,Math.max(2,meter*a.d*.12),[[0,'rgba(19,17,10,.84)'],[.6,'rgba(13,11,8,.54)'],[1,'rgba(20,16,8,0)']]);
 if(tex.lamp){
  c.globalCompositeOperation='screen';
  radial(c,0,0,meter*1.18,meter*(plan?1.14:.32),[[0,'rgba(255,174,81,.52)'],[.5,'rgba(243,96,0,.23)'],[1,'rgba(244,112,30,0)']])
 }
 c.restore()
}
function paint(c,r,s){
 const {x,y,tex,angle,mirror,l,t,w,h,plan}=r;
 c.save();c.translate(x,y);c.rotate(angle);c.scale(mirror,1);c.drawImage(tex.img,l,t,w,h);c.restore()
}
function flame(c,r,others,s){
 const {plan,meter,x,y,a}=r;
 const [u,v]=plan?[x,y]:r.local(.5,a.light),radius=meter*(a.k==='kasuga'?.55:.42);
 if(others.some(q=>q!==r&&q.o.v>r.o.v&&q.hit(u,v)))return;
 c.save();c.globalCompositeOperation='screen';
 c.globalAlpha=plan?.58:1;
 radial(c,u,v,radius,radius,[[0,'rgba(255,230,156,.69)'],[.23,'rgba(245,142,27,.32)'],[1,'rgba(254,136,23,0)']]);
 radial(c,u,v,radius*2.08,radius*1.42,[[0,'rgba(255,144,51,.18)'],[1,'rgba(246,104,23,0)']]);
 c.restore()
}
function draw(canvas,s,f,plan=false,opts={}){
 const width=opts.width||A,scale=width/A;
 if(canvas.width!==width||canvas.height!==Math.round(width/2)){canvas.width=width;canvas.height=Math.round(width/2)}
 const box=projection(s,f,plan),c=canvas.getContext('2d'),quality=opts.high?2:1;
 c.save();c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,A,B);c.imageSmoothingQuality=opts.high?'high':'medium';
 const base=getUnderlay(s,f,plan,opts.high?1.5:1);c.drawImage(base,0,0,A,B);
 const objects=[...s.items,...(opts.extra||[])].filter(o=>!o.hide&&assets[o.k]&&!assets[o.k].kit).map(o=>frameObject(s,f,o,box,quality)).filter(Boolean);
 objects.sort((left,right)=>plan?(left.a.h*left.o.s-right.a.h*right.o.s||left.o.v-right.o.v):left.o.v-right.o.v);
 c.save();floorClip(c,box);
 for(const obj of objects)shadow(c,obj,s);
 for(const obj of objects)paint(c,obj,s);
 for(const obj of objects)if(obj.tex.lamp)flame(c,obj,objects,s);
 c.restore();
 if(!plan&&s.scene==='mist'){
  c.fillStyle='rgba(208,216,205,.067)';c.fillRect(0,0,A,B)
 }
 if(!plan&&s.scene==='wet'){
  c.save();c.globalAlpha=.073;c.fillStyle='#063c35';c.fillRect(0,0,A,B);c.restore()
 }
 if(!plan&&opts.shade!==false){
  const g=c.createRadialGradient(A*.53,B*.48,B*.23,A*.52,B*.45,A*.63);
  g.addColorStop(0,'rgba(24,18,5,0)');g.addColorStop(1,'rgba(19,14,7,.27)');c.fillStyle=g;c.fillRect(0,0,A,B)
 }
 c.restore();
 function hit(x,y,pad=0){
  for(let i=objects.length-1;i>=0;i--)if(objects[i].hit(x,y))return objects[i];
  if(pad>0){
   let near=null,best=pad;
   for(const obj of objects){
    const [x0,y0,x1,y1]=obj.bounds;
    const d=Math.hypot(x-(x0+x1)/2,y-(y0+y1)/2);
    if(d<best){best=d;near=obj}
   }
   return near
  }
 }
 return {...box,objects,hit,width,height:Math.round(width/2),scale}
}
Object.assign(Y,{draw,prepare,projection,frameObject,paint,ellipse,radial,A,B})
})();
;
/* make.js */
/* 一庭山海 · 造庭 · 存放坐标、选材、笔触与图层次序，图像按需生成。 */
(()=>{'use strict';
const Y=window.Yard;
if(!Y||!document.getElementById('ykDesk'))return;
const {assets,groups,scenes,forms,patterns,surfaces,palettes,kinds,grains,styles,gardenNames,baseSoil,baseRake,clamp,rad,copy,fresh,dims,stroke,sample,place,A,B}=Y;
const $=key=>document.getElementById('yk'+key),root=document.getElementById('page-make'),find=(q,el=root)=>el.querySelector(q),all=(q,el=root)=>Array.from(el.querySelectorAll(q));
const P=$('Panel'),D=$('Dialog'),View=$('View'),stage=$('Stage'),canvas=$('Canvas'),overlay=$('Overlay'),small=()=>matchMedia('(max-width:915px) and (min-height:546px),(max-width:659px)').matches;
const notify=t=>window.Garden?.notice(t),fx=(k,r)=>window.GardenAudio?.sfx(k,r);
const esc=t=>String(t??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s]);
const storage='yi-ting-studio-3',shelfKey='yi-ting-album-3',get=(key,other)=>{try{return JSON.parse(localStorage.getItem(key))??other}catch{return other}};
let noSave=false;function set(key,val){try{localStorage.setItem(key,JSON.stringify(val));return true}catch{if(!noSave)notify('浏览器空间有限，请把庭稿文件下载到本机。');noSave=true;return false}}
const inBook=()=>location.hash.startsWith('#book/'),here=()=>!root.hidden&&!inBook(),onPaper=()=>D.open||$('Show').open;
const opts={ground:'全庭',rake:'全庭',land:'height',form:'wide',pathStep:72,zigzag:10,lineItem:'river',lift:25,edge:41,band:104,geo:'pen',teeth:12,depth:67,softTrace:false,soil:{...baseSoil,color:'blue',grain:'coarse',mat:'grit'}};
const icons={
 ground:'<path d="M3 17 9 13l5 2 1 5-5 2-6-1ZM21 16l6-2 5 3-2 4-8 1-3-2ZM15 8l3-4 6 2-1 4-5 1Z"/><path d="m6 9 4-2 2 2-2 1Zm20 15 3 1M14 25l3-2 2 2M2 25h5"/>',
 rake:'<path d="M2 9q6-6 14 0t16 0M2 14q6-6 14 0t16 0M2 19q6-6 14 0t16 0M2 24q6-6 14 0t16 0"/>',
 land:'<path d="M1 22c5-1 6-3 9-9s5-8 7-8 3 5 6 8 4 5 10 7M2 25q9-2 11-7c3-7 4-6 7-1s6 5 12 6M10 25l7-5 6 5M7 8l4-4m13 2 5 5"/>',
 rock:'<path d="m2 23 2-7 6-3 2-7 7-3 5 5 2 8 4 1 3 7zM10 13l5 3 2 7M19 3l-2 6 3 5-3 9m3-4 6-3M6 22l3-4 3-2"/>',
 plant:'<path d="M4 26h25m-17 0c-1-4 7-5 6-9l-4-4 3-6m-2 19c0-5 8-4 5-10m-3 3L9 16m10-1 8-3M7 12c-8 4-6 7 2 6l6-2-2-4H7Zm14-4c9-2 15 4 8 5l-8 1-3-2ZM10 7c-1-2 5-5 9-4 7 0 9 4 3 4H10Z"/>',
 lamp:'<path d="m10 26 2-3 3-1V17h-5v-2l3-1V9H6l6-3 4-2 1-2 2 2 4 2 6 3h-7v5l3 1v2h-5v5l3 1 2 3Zm3-17h9m-9 5h9m-7 3h5m-3-6v2"/>',
 path:'<path d="M2 17c9-10 21-10 31 0v4C23 12 10 12 2 21Zm1-6v10m7-15v9m15-9v9m6-4v10M2 11Q16-2 32 11M6 25h6m4-3h7m-3 4h9"/>',
 wall:'<path d="M4 22V10l3-3h20l3 3v12M2 23h30M6 10h23m-26 0h28M6 7l3-3h16l4 3"/><circle cx="17" cy="16.5" r="4.5"/>',
 sky:'<path d="M2 18h30m-30 4h17m4 0h6M9 18a8 8 0 0 1 16 0M17 3v4M5 7l3 3M29 7l-3 3M2 14h3m24 0h3M9 26h11"/>'
};
$('Tools').innerHTML=Object.entries(groups).map(([k,v])=>'<button data-tab="'+k+'" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 34 29">'+icons[k]+'</svg>'+v+'</button>').join('');
let s,field,frame,plan=false,inset=false,sel=[],tab='rock',page='rock',mode='select',armed='',replaceId='',region='',dirty=false,restoreHint='',snap=null;
let last='',back=[],ahead=[],routeId='',triggerCode='',lastHover,gesture,hovering,ghost=[],timer,rid=0,loading=0,overTick=0,paintTick=0,compare=null,modalCallback=null,rollStart=false;
let scale=1,panX=0,panY=0,pointers=new Map(),pinch=null,deadTouch=false;
let historyMode='instant',activeDownloads=[],drafts=get(shelfKey,[]);
if(!Array.isArray(drafts))drafts=[];
const allowSoil=['coat','height','moss','speckled','thin','rake','smooth','erase'];
const layerNames={coat:'局部铺砂',height:'地势',moss:'厚苔',speckled:'斑驳苔',thin:'薄苔',rake:'手耙',smooth:'抹平',erase:'还原地表'};
const textValue=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const range=(n,a,b,def)=>Number.isFinite(n)?clamp(n,a,b):def;
const one=(obj,v,def)=>Object.prototype.hasOwnProperty.call(obj,v)?v:def;
const cleanSoil=a=>({color:one(palettes,a?.color,'white'),mat:one(kinds,a?.mat,'chip'),grain:one(grains,a?.grain,'medium'),wet:range(a?.wet,0,100,0)});
const cleanPattern=a=>({type:one(patterns,a?.type,'line'),angle:range(a?.angle,-180,180,0),space:range(a?.space,5,54,14),depth:range(a?.depth,0,100,60),wrap:a?.wrap!==false,x:range(a?.x,0,1,.5),y:range(a?.y,0,1,.5)});
function validate(raw){
 if(!raw||raw.version!==3||!Array.isArray(raw.items)||!Array.isArray(raw.layers)||raw.items.length>2200||raw.layers.length>1200)throw Error('这份文件无法作为第三版庭稿打开。');
 const scene=Y.blank(one(forms,raw.form,'wide'));
 scene.scene=one(scenes,raw.scene,'dawn');scene.seat=range(raw.seat,-1,1,0);scene.wall=range(raw.wall,55,145,100);
 scene.name=textValue(raw.name,18)||'无题';scene.signature=textValue(raw.signature,10);scene.note=textValue(raw.note,72);
 scene.study=one(styles,raw.study,'blank');scene.soil=cleanSoil(raw.soil);scene.pattern=cleanPattern(raw.pattern);
 const cleanId=id=>typeof id==='string'&&/^[a-z0-9]{1,18}$/.test(id)?id:'',used=new Set();
 const idFor=val=>{const id=cleanId(val)||fresh(),newId=used.has(id)?fresh():id;used.add(newId);return newId};
 for(const q of raw.items){
  if(!q||!Object.hasOwn(assets,q.k)||assets[q.k].kit)throw Error('庭稿内有未收录的物件。');
  const obj=Y.item(q.k,range(q.u,0,1,.5),range(q.v,0,1,.5),range(q.s,.1,5,1),range(q.r,-72000,72000,0));
  Object.assign(obj,{id:idFor(q.id),group:cleanId(q.group),lock:q.lock===true,hide:q.hide===true,tone:one(surfaces,q.tone,'native'),tilt:range(q.tilt,-48,48,0),bury:range(q.bury,0,67,0),moss:range(q.moss,0,100,0),prune:range(q.prune,30,190,100),spread:range(q.spread,35,220,100),density:range(q.density,30,100,100),lit:q.lit!==false,water:range(q.water,0,100,100)});
  scene.items.push(obj)
 }
 for(const q of raw.layers){
  if(!q||!allowSoil.includes(q.mode)||!Array.isArray(q.pts)||q.pts.length>5000)throw Error('笔触缺失或格式有误。');
  const pts=q.pts.map(v=>[range(v[0],-.5,1.5,.5),range(v[1],-.5,1.5,.5)]);
  if(!pts.length)continue;
  const binding=q.mode==='moss'&&Array.isArray(q.follow)?q.follow.slice(0,2200).map(cleanId).filter(i=>i&&used.has(i)):[];
  scene.layers.push(stroke(q.mode,pts,{...(binding.length?{follow:binding}:{}),id:idFor(q.id),lock:!!q.lock,hide:!!q.hide,geo:['pen','lasso','ellipse'].includes(q.geo)?q.geo:'pen',band:range(q.band,5,380,80),edge:range(q.edge,0,100,30),lift:range(q.lift,-72,90,17),soil:cleanSoil(q.soil),pattern:cleanPattern(q.pattern)}))
 }
 if(Array.isArray(raw.traces))scene.traces=raw.traces.slice(-200).filter(t=>Array.isArray(t)&&t.length===5&&t.every(Number.isFinite)).map(t=>[clamp(t[0]),clamp(t[1]),clamp(t[2],.05,3),clamp(t[3],.05,3),t[4]%360]);
 return scene
}
function stash(){
 if(!s)return;
 const ok=set(storage,{scene:s,plan,dirty,triggerCode});
 $('Saved').textContent=ok?'已自动暂存':'请下载庭稿';
 $('Saved').title=ok?'保存在这台设备的浏览器里':'浏览器没有足够的空间'
}
function thumb(){
 try{let c=Y.surface(370,185);c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);return c.toDataURL('image/webp',.77)}catch{return ''}
}
function archive(auto=false){
 if(!s)return;
 const title=s.name||'无题';
 if(auto&&(!dirty||drafts.some(d=>JSON.stringify(d.scene)===JSON.stringify(s))))return;
 let draft={t:Date.now(),id:fresh(),title,scene:copy(s),plan,preview:thumb(),auto};
 drafts.unshift(draft);
 let retained=0;drafts=drafts.filter(a=>!a?.auto||retained++<9);
 if(!set(shelfKey,drafts)){
  drafts=drafts.map(d=>({...d,preview:''}));
  if(!set(shelfKey,drafts)){drafts.shift();return false}
 }
 dirty=false;stash();return true
}
function loadState(){
 const x=get(storage,null);try{s=validate(x.scene);plan=!!x.plan;dirty=!!x.dirty;triggerCode=x.triggerCode||''}catch{s=sample();dirty=false}
 last=JSON.stringify(s)
}
const things=()=>s.items.filter(o=>sel.includes(o.id)),solo=()=>things()[0],layer=()=>s.layers.find(l=>l.id===region);
const frozen=()=>things().some(o=>o.lock);
function track(){
 if(s.layers.some(l=>l.follow)){
  const exists=new Set(s.items.map(o=>o.id));
  s.layers=s.layers.filter(l=>{if(!l.follow)return true;l.follow=l.follow.filter(key=>exists.has(key));if(!l.follow.length){if(l.lock){delete l.follow;return true}return false}Y.fitMoss(s,l);return true})
 }
 const next=JSON.stringify(s);if(next===last)return false;
 if(last)back.push(last);if(back.length>70)back.shift();ahead=[];last=next;dirty=true;stash();return true
}
function unarm(){
 armed='';mode='select';replaceId='';hovering=null;ghost=[];gesture=null;region=''
}
function recover(reverse){
 let src=reverse?ahead:back,dst=reverse?back:ahead;
 if(!src.length)return;
 dst.push(last);last=src.pop();s=JSON.parse(last);dirty=true;sel=[];unarm();page=tab;
 syncOptions();stash();resetZoom();refresh(true,true);say(reverse?'已重做上一步。':'已撤销上一步。')
}
function say(msg){
 $('Hint').textContent=msg;$('Hint').title=msg
}
function syncOptions(){
 opts.form=s.form;opts.ground='全庭';opts.rake='全庭';opts.teeth=s.pattern.space;opts.depth=s.pattern.depth;opts.soil={...s.soil,color:s.soil.color==='white'?'blue':'white'}
}
function newScene(value,top=false,automatic=false){
 if(s)archive(true);
 s=value;sel=[];unarm();compare=null;find('[data-do=compare]').textContent='对照';plan=top;tab=page='rock';
 field=frame=null;back=[];ahead=[];last=JSON.stringify(s);dirty=false;syncOptions();resetZoom();
 if(!automatic){triggerCode=location.hash;stash();refresh(true,true);fold(false)}
}
function stateInfo(){
 $('Title').textContent=s.name||'无题';
 $('Exercise').textContent=(styles[s.study]?.[1]||'从一片素地慢慢开始。');
 const is=gardenNames.includes(s.study);
 $('Refer').href=is?'#visit/'+s.study:'#elements';
 $('Refer').innerHTML=(is?'再看'+styles[s.study][0]:'翻开造园图鉴')+' <svg class="glyph"><use href="#g-arrow"/></svg>';
 const pressed={court:!plan,plan,select:mode==='select',multi:mode==='multi',inset};
 for(let [key,v] of Object.entries(pressed)){const btn=find('[data-do="'+key+'"]');if(btn)btn.setAttribute('aria-pressed',String(v))}
 find('[data-do=undo]').disabled=!back.length;find('[data-do=redo]').disabled=!ahead.length;
 $('Done').hidden=!sel.length&&mode==='select'&&page!=='area'&&page!=='layers';$('Done').textContent=mode==='place'?'取消':'完成';
 View.dataset.mode=mode;
 $('Canvas').setAttribute('aria-label',(s.name||'无题')+'，'+(plan?'俯视':'廊下')+'，'+scenes[s.scene][0]+'，'+s.items.filter(x=>!x.hide).length+' 件景物');
 all('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
 $('Inset').hidden=!inset;$('Inset').lastElementChild.textContent=plan?'廊下':'俯视'
}
function guidance(){
 if(page==='search')return '可以搜景物、质地或工具。选好材料后，再点庭中落位。';
 if(page==='land'&&mode==='select')return '已收笔。点选地表材料或调整笔宽可继续画。';
 if(mode==='place')return '已取「'+assets[armed].label+'」，点庭中一处落位。';
 if(mode==='line')return '在庭中拖出一段路径，沿线铺下'+assets[opts.lineItem].label+'。';
 if(mode==='multi')return '拖出方框，或逐一点选景物。选定后可成组。';
 if(mode==='center')return '在砂面点一下，把涟漪或涡纹移到那里。';
 if(mode==='paint')return (opts.geo==='lasso'&&tab!=='rake'?'沿边缘画一圈，松开闭合。':opts.geo==='ellipse'&&tab!=='rake'?'从一角拖向对角，画出一片椭圆。':'在庭面轻拖，画下'+(tab==='rake'?(opts.rake==='抹平'?'平砂':'耙纹'):tab==='land'?layerNames[opts.land]:'局部铺砂')+'。')+' 每一笔都能独立调整。';
 if(page==='area'&&layer())return layer().lock?'这片地表已经锁定。':'这片地表仍可单独修改，调整参数就能看见变化。';
 if(sel.length&&solo())return (sel.length>1?'已选 '+sel.length+' 件':assets[solo().k].label)+(frozen()?'已锁定。':small()?' · 拖动摆位，可在下方细调。':' · 拖动摆位，方向键微调。');
 if(tab==='sky')return '同一座庭，换个时辰看。月夜和夕照时灯笼会亮起。';
 if(tab==='ground')return '换砂会保留耙痕。用「局部铺」沿岸铺出一片浅滩。';
 if(tab==='rake')return '先选纹样，也可以切到「用手耙」，自己定水流的方向。';
 return plan?'俯视便于安排远近。点选物件，或从材料盘取一件。':'点选景物可拖动。切到「俯视」更容易安排远近。'
}

function fold(hide){
 $('Shelf').classList.toggle('fold',hide&&small());$('Roll').textContent=hide&&small()?'展开':'收起';$('Roll').setAttribute('aria-expanded',String(!hide||!small()));
 $('Roll').setAttribute('aria-label',hide&&small()?'展开材料盘':'收起材料盘')
}
function updateZoom(){
 const r=stage.getBoundingClientRect();panX=clamp(panX,r.width*(1-scale),0);panY=clamp(panY,r.height*(1-scale),0);
 View.style.transform='translate('+panX+'px,'+panY+'px) scale('+scale+')';
 find('[data-do=zoombase]').textContent=Math.round(scale*100)+'%';positionFloat();markSoon()
}
function zoom(k,pos){
 const r=stage.getBoundingClientRect(),x=pos?.x??r.width/2,y=pos?.y??r.height/2;
 const target=clamp(k,1,4);panX=x-(x-panX)*target/scale;panY=y-(y-panY)*target/scale;scale=target;updateZoom()
}
function resetZoom(){scale=1;panX=panY=0;updateZoom()}
function coords(e){
 const r=View.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*A,y=(e.clientY-r.top)/r.height*B;
 const [u,v]=frame?frame.from(x,y):[.5,.5];
 return {x,y,u,v,p:[+clamp(u).toFixed(5),+clamp(v).toFixed(5)],inside:u>=-.003&&v>=-.003&&u<=1.003&&v<=1.003,board:x>=0&&x<=A&&y>=0&&y<=B}
}
function selectedBounds(){
 const obs=frame?.objects.filter(t=>sel.includes(t.o.id));
 if(!obs?.length)return;
 return [Math.min(...obs.map(q=>q.bounds[0])),Math.min(...obs.map(q=>q.bounds[1])),Math.max(...obs.map(q=>q.bounds[2])),Math.max(...obs.map(q=>q.bounds[3]))]
}
function floatBar(){
 const bar=$('Float');
 if(!sel.length||!solo()||mode==='multi'){bar.hidden=true;return}
 bar.innerHTML=frozen()?btn('lock','解锁')+btn('finish','完成'):btn('rotate',sel.length===1&&!plan&&assets[solo().k].atlas?'翻转':'旋转')+btn('shrink','缩小')+btn('enlarge','放大')+btn('dup','复制')+btn('delete','移除');bar.hidden=false;positionFloat()
}
function positionFloat(){
 const bar=$('Float');if(bar.hidden)return;
 if(small()){if(stage.contains(bar))stage.after(bar);bar.style.visibility='visible';return}
 if(!stage.contains(bar))stage.append(bar);
 const rect=selectedBounds();if(!rect||!here()||gesture?.moved){bar.style.visibility='hidden';return}
 const [left,top,right,bottom]=rect,r=stage.getBoundingClientRect(),v=View.getBoundingClientRect();
 const size=v.width/A,mid=(left+right)/2*size+v.left-r.left,before=top*size+v.top-r.top-bar.offsetHeight-14;
 const after=bottom*size+v.top-r.top+10;
 if(mid<-20||mid>r.width+20||after<4||before>r.height){bar.style.visibility='hidden';return}
 bar.style.left=clamp(mid-bar.offsetWidth/2,5,r.width-bar.offsetWidth-5)+'px';
 bar.style.top=clamp(before>5?before:after,4,r.height-bar.offsetHeight-5)+'px';
 bar.style.visibility='visible'
}
function markSoon(){if(!overTick)overTick=requestAnimationFrame(()=>{overTick=0;mark()})}
function indicator(c,x,y,size,color='#fff9df'){
 c.save();c.strokeStyle=color;c.lineWidth=size*.16;
 c.beginPath();c.moveTo(x-size,y);c.lineTo(x+size,y);c.moveTo(x,y-size);c.lineTo(x,y+size);c.stroke();c.restore()
}
function mark(){
 const c=overlay.getContext('2d');c.clearRect(0,0,A,B);
 if(!frame||!s)return;
 const f=A/Math.max(1,View.getBoundingClientRect().width);
 c.save();c.lineJoin='round';c.lineCap='round';c.lineWidth=1.55*f;c.strokeStyle='#fff8da';c.shadowColor='#251704b5';c.shadowBlur=3*f;
 const rect=selectedBounds();
 if(rect&&!gesture?.moved){
  const [l,t,r,b]=rect;xmarks(l-6*f,t-6*f,r+6*f,b+6*f);
  if(solo()&&assets[solo().k].plant&&!plan&&!frozen()&&sel.length===1){
   const y=t-5*f;Y.ellipse(c,(l+r)/2,y,5*f,5*f,'#eee7cc');Y.ellipse(c,(l+r)/2,y,2.7*f,2.7*f,'#98412e')
  }
  for(const q of frame.objects)if(sel.includes(q.o.id)){
   const x=q.x,y=q.y;
   Y.ellipse(c,x,y,3.1*f,3.1*f,'#faf1ce');Y.ellipse(c,x,y,1.5*f,1.5*f,'#ae533d')
  }
 }
 function xmarks(x,y,x2,y2){
  const d=Math.min(15*f,(x2-x)*.36,(y2-y)*.36);c.beginPath();
  for(let [w,h,i,j] of [[x,y,1,1],[x2,y,-1,1],[x2,y2,-1,-1],[x,y2,1,-1]]){
   c.moveTo(w+i*d,h);c.lineTo(w,h);c.lineTo(w,h+j*d)
  }c.stroke()
 }
 if(gesture?.kind==='multi'&&gesture.moved){
  const r=gesture.start,q=gesture.now;
  c.fillStyle='#f4eac341';c.fillRect(r.x,r.y,q.x-r.x,q.y-r.y);c.strokeRect(r.x,r.y,q.x-r.x,q.y-r.y)
 }
 if(hovering&&hovering.inside&&!gesture?.moved){
  const {x,y,p}=hovering;
  if(mode==='place'){
   c.globalAlpha=.67;c.shadowBlur=0;
   for(const ob of ghost){
    const q=Y.frameObject(s,field,ob,frame,1);if(q)Y.paint(c,q,s)
   }
   c.globalAlpha=1;indicator(c,x,y,8*f)
  }else if(mode==='paint'){
   const [px,py,m]=frame.pos(...p),rx=(tab==='rake'||opts.geo==='pen'?opts.band:16)*m/200;
   c.setLineDash([4*f,3*f]);c.beginPath();c.ellipse(px,py,rx,rx*(plan?1:.279),0,0,Math.PI*2);c.stroke();indicator(c,px,py,6*f)
  }else if(mode==='line'||mode==='center')indicator(c,x,y,9*f)
 }
 const active=gesture?.kind==='paint'||gesture?.kind==='line'?gesture.stroke:page==='area'?layer():null;
 if(active?.pts?.length){
  const q=active.pts,area=active.geo!=='pen'&&q.length>1;
  c.save();c.shadowBlur=f*1.5;c.strokeStyle='#fff7d8';c.fillStyle='#ffc78548';c.lineWidth=1.4*f;
  c.beginPath();const start=frame.pos(...q[0]);c.moveTo(start[0],start[1]);
  if(active.geo==='ellipse'&&area){
   c.beginPath();const a=q[0],b=q[q.length-1];
   for(let i=0;i<=64;i++){const angle=Math.PI/32*i,u=(b[0]+a[0]+Math.cos(angle)*(b[0]-a[0]))/2,v=(b[1]+a[1]+Math.sin(angle)*(b[1]-a[1]))/2;c.lineTo(...frame.pos(u,v).slice(0,2))}
  }else for(let p of q)c.lineTo(...frame.pos(...p).slice(0,2));
  if(area){c.closePath();c.fill()}else if(gesture){
   c.save();c.strokeStyle=active.mode==='height'?'#edbb7d75':active.mode==='moss'||active.mode==='thin'||active.mode==='speckled'?'#455829a0':'#fff3cf9c';
   c.lineWidth=active.band*start[2]/100*(plan?1:.43);c.stroke();c.restore()
  }
  c.setLineDash([6*f,4*f]);c.stroke();c.restore()
 }
 c.restore()
}
function draw(){
 if(!s||!field||!here())return;
 frame=Y.draw(canvas,s,field,plan,{width:A});
 if(inset&&!gesture?.moved)Y.draw($('Mini'),s,field,!plan,{width:530});
 mark();positionFloat();
}
function drawSoon(){if(!paintTick)paintTick=requestAnimationFrame(()=>{paintTick=0;draw()})}
let job=Promise.resolve(),softTimer=0,stale=false;
function render(ground=true,quick=false){
 if(!s||!here())return Promise.resolve();
 if(ground)stale=true;
 clearTimeout(softTimer);
 const id=++rid,first=!field;
 if(first){$('Preload').hidden=false;stage.style.backgroundImage='url("'+scenes[s.scene][1]+'")';canvas.style.opacity='0';overlay.style.opacity='0'}
 clearTimeout(timer);timer=setTimeout(()=>{if(rid===id&&!first)$('Busy').hidden=false},195);
 const high=small()?1240:Math.min(2072,Math.max(1456,Math.round(stage.clientWidth*1.58)));
 const target=quick?808:high,redraw=stale||first;
 job=Promise.all([redraw?Y.request(s,target):field,Y.prepare(s)]).then(([f,ready])=>{
  if(id!==rid||!f||!here())return;
  field=f;stale=false;draw();canvas.style.opacity='';overlay.style.opacity='';
  if(!ready)say('有一件素材尚未载入，切换视角可重试。');
  if(quick)softTimer=setTimeout(()=>render(true),305)
 }).catch(e=>{console.error('造庭画面',e);say('无法绘出庭面，请尝试重新载入。')}).finally(()=>{
  if(rid===id){clearTimeout(timer);$('Busy').hidden=true;$('Preload').hidden=true}
 });
 return job
}
function refresh(soil=true,rebuild=false,keep=false){
 stateInfo();if(rebuild)panel(keep);
 floatBar();say(guidance());render(soil)
}
function commit(soil=true,rebuild=true,keep=false){track();refresh(soil,rebuild,keep)}
function syncTabs(){stateInfo();say(guidance());markSoon();floatBar()}
function select(ids,open=true){
 unarm();sel=[...new Set(ids)].filter(id=>s.items.some(o=>o.id===id));const o=solo();
 if(o){tab=assets[o.k].cat;page='edit'}else page=tab;
 if(open)fold(false);panel();syncTabs()
}
function whole(o){
 if(!o)return [];
 return o.group?s.items.filter(q=>q.group===o.group).map(q=>q.id):[o.id]
}
function toggleSelection(o,add){
 let ids=whole(o);
 if(add&&o){const yes=sel.includes(o.id);select(yes?sel.filter(id=>!ids.includes(id)):[...sel,...ids]);mode='multi';syncTabs()}
 else select(ids)
}
function tabGo(to){
 sel=[];unarm();page=tab=to;fold(false);
 if(to==='land'){mode='paint';opts.geo='pen'}
 else if(to==='rake'&&opts.rake!=='全庭'||to==='ground'&&opts.ground!=='全庭')mode='paint';
 panel();syncTabs()
}
function jumpPlan(on=true){
 if(plan===on)return;
 plan=on;resetZoom();hovering=null;syncTabs();if(page==='edit')panel(true);stash();render(false)
}
function arm(key){
 const a=assets[key];if(!a)return;
 if(replaceId&&!a.kit){
  const obj=s.items.find(o=>o.id===replaceId);
  if(!obj||obj.lock)return;
  obj.k=key;obj.lit=true;obj.water=100;
  if(!a.rock){obj.bury=0;obj.moss=0;obj.tone='native'}
  if(!a.plant){obj.spread=100;obj.prune=100;obj.density=100}
  select([obj.id]);commit(true,true);fx('drop');return
 }
 const fromSearch=page==='search';sel=[];unarm();armed=key;mode='place';tab=page=a.cat;
 if(fromSearch)panel();
 all('[data-material]',P).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.material===key)));
 const placeUi=find('[data-y-prompt]',P);if(placeUi){placeUi.hidden=false;placeUi.innerHTML=armNote()}
 syncTabs();fold(true);
 const temp={form:s.form,items:[]};place(temp,key,.5,.5);
 Y.prepare(s,temp.items).then(markSoon);
}
function hover(q){
 hovering=q;
 if(mode==='place'&&armed&&q?.inside){
  const temp={form:s.form,items:[]};ghost=place(temp,armed,...q.p)
 }else ghost=[];
 markSoon()
}
function drop(key,u,v){
 const objects=place(s,key,u,v);if(!objects.length)return;
 select(objects.map(o=>o.id));commit(true,true);fx('drop',.88+Math.random()*.22);
}

function center(objects){
 const c=objects.reduce((p,o)=>[p[0]+o.u,p[1]+o.v],[0,0]);return c.map(n=>n/Math.max(1,objects.length))
}
function relocate(objects,dx,dy){
 if(!objects.length)return;
 let mx=-1,Mx=1,my=-1,My=1;
 for(let o of objects){mx=Math.max(mx,-o.u);Mx=Math.min(Mx,1-o.u);my=Math.max(my,-o.v);My=Math.min(My,1-o.v)}
 dx=clamp(dx,mx,Mx);dy=clamp(dy,my,My);
 for(let orig of objects){let q=s.items.find(o=>o.id===orig.id);if(q){q.u=+(orig.u+dx).toFixed(5);q.v=+(orig.v+dy).toFixed(5)}}
}
function transform(objects,ratio=1,degrees=0){
 const [u,v]=center(objects),{w,h}=dims(s),sn=Math.sin(rad(degrees)),cs=Math.cos(rad(degrees));
 for(const a of objects){
  const o=s.items.find(q=>q.id===a.id);if(!o)continue;
  o.s=+clamp(a.s*ratio,.15,3.5).toFixed(4);o.r=(a.r+degrees+3600)%360;
  const x=(a.u-u)*w*ratio,y=(a.v-v)*h*ratio;
  o.u=clamp(u+(x*cs+y*sn)/w);o.v=clamp(v+(y*cs-x*sn)/h)
 }
}
function trace(objects){
 if(!opts.softTrace)return;
 for(let o of objects){const a=assets[o.k];if(a.rock||a.light||a.water)s.traces.push([o.u,o.v,Math.max(.05,a.w*o.s*.47),Math.max(.05,a.d*o.s*.45),o.r])}
 s.traces=s.traces.slice(-200)
}
function modify(action){
 const objects=things();if(!objects.length)return;
 if(action!=='lock'&&frozen()){notify('物件已锁定，解锁后才能调整。');return}
 switch(action){
 case 'enlarge':case 'shrink':transform(copy(objects),action==='enlarge'?1.13:.885);break;
 case 'rotate':{
  const o=objects[0];if(objects.length===1&&!plan&&assets[o.k].atlas)o.r=Math.cos(rad(o.r))<0?0:180;
  else transform(copy(objects),1,assets[o.k].step||45);break
 }
 case 'footMoss':{
  const chosen=objects.filter(o=>assets[o.k].rock);
  if(!chosen.length)return;
  const idset=new Set(chosen.map(o=>o.id)),linked=s.layers.find(l=>l.follow&&[...idset].every(id=>l.follow.includes(id)));
  if(linked){unarm();sel=[];page='area';region=linked.id;panel();syncTabs();fold(false);return}
  Y.feet(s,chosen);commit();say('苔地会随山石移动。可以调整苔边宽度，或将它留在原处。');return
 }
 case 'delete':trace(objects);s.items=s.items.filter(o=>!sel.includes(o.id));unarm();sel=[];page=tab;break;
 case 'group':{const id=fresh();objects.forEach(o=>o.group=id);break}
 case 'ungroup':{const ids=objects.map(o=>o.group).filter(Boolean);s.items.forEach(o=>{if(ids.includes(o.group))o.group=''});break}
 case 'lock':{const next=!frozen();objects.forEach(o=>o.lock=next);break}
 case 'dup':{
  const newIds={},duplicates=copy(objects);
  for(let o of duplicates){o.id=fresh();if(o.group)o.group=newIds[o.group]??=fresh()}
  const pairs=new Map(objects.map((o,i)=>[o.id,duplicates[i].id]));
  s.layers.push(...s.layers.filter(l=>l.follow?.length&&l.follow.every(id=>pairs.has(id))).map(l=>({...copy(l),id:fresh(),follow:l.follow.map(id=>pairs.get(id))})));
  s.items.push(...duplicates);const [u,v]=center(duplicates);relocate(copy(duplicates),u>.68?-.08:.08,v>.7?-.105:.105);sel=duplicates.map(o=>o.id);fx('drop');break
 }
 case 'replace':replaceId=solo().id;sel=[];page=tab;mode='select';panel();syncTabs();fold(false);return;
 case 'repeat':{const k=solo().k;sel=[];page=tab;panel();arm(k);return}
 default:return
 }
 commit(!['group','ungroup','lock'].includes(action))
}
function brush(q){
 let m=tab==='rake'?(opts.rake==='抹平'?'smooth':'rake'):tab==='land'?opts.land:'coat';
 let geo=tab==='rake'?'pen':opts.geo;
 return stroke(m,[q.p],{band:opts.band,edge:opts.edge,geo,lift:opts.lift,soil:opts.soil,pattern:{...baseRake,space:opts.teeth,depth:opts.depth}})
}
function linePath(points){
 const {w,h}=dims(s);let last=points[0],acc=0,step=opts.pathStep/100,group=fresh(),ids=[],to=last;
 const add=(u,v,dx,dy)=>{
  const angle=-Math.atan2(dy,dx),off=(ids.length%2?1:-1)*opts.zigzag/100;
  const [o]=place(s,opts.lineItem,clamp(u+Math.sin(angle)*off/w),clamp(v+Math.cos(angle)*off/h),1,angle*180/Math.PI,{group});ids.push(o.id)
 };
 for(let p of points.slice(1)){
  let dx=(p[0]-last[0])*w,dy=(p[1]-last[1])*h,dist=Math.hypot(dx,dy);
  if(!dist)continue;
  if(!ids.length)add(...last,dx,dy);
  for(let j=step-acc;j<=dist&&ids.length<100;j+=step){
   const t=j/dist;add(last[0]+dx*t/w,last[1]+dy*t/h,dx,dy)
  }
  acc=(acc+dist)%step;last=p
 }
 if(!ids.length)add(...last,1,0);if(ids.length===1)s.items.at(-1).group='';return ids
}
const pointerDist=()=>{let [a,b]=[...pointers.values()];return {d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
let spaceHeld=false;
function cancelDrag(){
 if(gesture?.original)for(let obj of gesture.original){const other=s.items.find(o=>o.id===obj.id);if(other)Object.assign(other,obj)}
 gesture=null;ghost=[];hovering=null;drawSoon()
}
function pointerDown(e){
 if(!frame||!field||e.button>1)return;
 const rect=stage.getBoundingClientRect(),relative={x:e.clientX-rect.left,y:e.clientY-rect.top};
 pointers.set(e.pointerId,relative);View.setPointerCapture(e.pointerId);
 if(pointers.size>1){
  cancelDrag();const p=pointerDist();pinch={...p,scale,panX,panY};deadTouch=true;return
 }
 const q=coords(e),hit=frame.hit(q.x,q.y,e.pointerType==='touch'?A/View.getBoundingClientRect().width*14:0);
 const start={start:q,now:q,x:e.clientX,y:e.clientY,moved:false,pointer:e.pointerId};
 const pan=()=>{gesture={...start,kind:'pan',sx:panX,sy:panY}};
 if(spaceHeld||e.button===1||e.altKey){pan();return}
 if(mode==='multi'||e.shiftKey){gesture={...start,kind:'multi',hit:hit?.o,prev:sel.slice()};return}
 if(mode==='place'||mode==='center'){
  gesture={...start,kind:mode};hover(q);return
 }
 if(mode==='paint'||mode==='line'){
  if(!q.inside){if(scale>1)pan();else say('请从砂面起笔。切到「俯视」可用整片画面铺地。');return}
  gesture={...start,kind:mode,stroke:mode==='paint'?brush(q):stroke('coat',[q.p],{band:26})};hovering=null;markSoon();return
 }
 const recto=selectedBounds(),a=solo();
 if(a&&sel.length===1&&assets[a.k].plant&&!plan&&!a.lock&&recto){
  const gap=A/View.getBoundingClientRect().width;
  if(Math.hypot(q.x-(recto[0]+recto[2])/2,q.y-recto[1]+gap*5)<gap*12){
   gesture={...start,kind:'trim',original:copy([a]),height:Math.max(2,recto[3]-recto[1])};return
  }
 }
 if(hit){
  if(!sel.includes(hit.o.id)||sel.length===1&&hit.o.group)select(whole(hit.o));
  if(!frozen())gesture={...start,kind:'move',original:copy(things()),anchor:[hit.x,hit.y],target:hit.o};
  return
 }
 if(scale>1){pan();return}
 select([],false)
}
function pointerMove(e){
 if(!frame)return;
 if(pointers.has(e.pointerId)){const r=stage.getBoundingClientRect();pointers.set(e.pointerId,{x:e.clientX-r.left,y:e.clientY-r.top})}
 if(pinch&&pointers.size>=2){
  const p=pointerDist();scale=clamp(pinch.scale*p.d/Math.max(5,pinch.d),1,4);panX=p.x-(pinch.x-pinch.panX)*scale/pinch.scale;panY=p.y-(pinch.y-pinch.panY)*scale/pinch.scale;updateZoom();return
 }
 const g=gesture,q=coords(e);
 if(!g){if(e.pointerType!=='touch'&&mode!=='select')hover(q);return}
 if(g.pointer!==e.pointerId||deadTouch)return;
 g.now=q;const dx=e.clientX-g.x,dy=e.clientY-g.y;
 if(!g.moved&&Math.hypot(dx,dy)<3)return;
 g.moved=true;const p=g.start;
 if(g.kind==='pan'){panX=g.sx+dx;panY=g.sy+dy;updateZoom();return}
 if(g.kind==='move'){
  const [origU,origV]=frame.from(...g.anchor),[toU,toV]=frame.from(g.anchor[0]+q.x-p.x,g.anchor[1]+q.y-p.y);
  relocate(g.original,toU-origU,toV-origV);drawSoon();return
 }
 if(g.kind==='trim'){
  solo().prune=Math.round(clamp(g.original[0].prune*(1+(p.y-q.y)/g.height),30,190));
  drawSoon();return
 }
 if(g.kind==='paint'||g.kind==='line'){
  const l=g.stroke,prev=l.pts[l.pts.length-1];
  if(l.geo==='ellipse')l.pts[1]=q.p;
  else if(Math.hypot(prev[0]-q.p[0],prev[1]-q.p[1])>.002&&l.pts.length<4000)l.pts.push(q.p);
  markSoon();return
 }
 if(g.kind==='place'||g.kind==='center')hover(q);else markSoon()
}
function pointerEnd(e){
 pointers.delete(e.pointerId);
 if(pointers.size<2)pinch=null;
 if(deadTouch){if(!pointers.size)deadTouch=false;return}
 const g=gesture;if(!g||g.pointer!==e.pointerId)return;
 const q=coords(e);gesture=null;hovering=null;ghost=[];
 if(e.type==='pointercancel'){
  gesture=g;cancelDrag();return
 }
 if(g.kind==='move'||g.kind==='trim'){
  if(g.moved){if(g.kind==='move')trace(g.original);commit(true);fx('drop',1.14)}else if(small())fold(false)
 }else if(g.kind==='multi'){
  if(!g.moved&&g.hit){toggleSelection(g.hit,true);return}
  let [x0,x1]=[q.x,g.start.x].sort((a,b)=>a-b),[y0,y1]=[q.y,g.start.y].sort((a,b)=>a-b);
  let found=frame.objects.filter(o=>o.bounds[2]>=x0&&o.bounds[0]<=x1&&o.bounds[3]>=y0&&o.bounds[1]<=y1).flatMap(t=>whole(t.o));
  select(e.shiftKey?[...g.prev,...found]:found);if(!found.length){mode='multi';syncTabs()}
 }else if(g.kind==='place'&&armed){
  if(q.inside)drop(armed,...q.p);else say('请点在墙与木廊之间的砂面上，也可以切到俯视。')
 }else if(g.kind==='center'){
  if(q.inside){[s.pattern.x,s.pattern.y]=q.p;mode='select';commit(true)}
 }else if(g.kind==='paint'||g.kind==='line'){
  const L=g.stroke;
  if(L.geo==='ellipse')L.pts[1]=q.p;
  else if(q.p[0]!==L.pts.at(-1)[0]||q.p[1]!==L.pts.at(-1)[1])L.pts.push(q.p);
  if(g.kind==='line'){let ids=linePath(L.pts);select(ids);commit(true);fx('drop');return}
  if(L.geo==='lasso'&&L.pts.length<3||L.geo==='ellipse'&&!g.moved){say('请在庭中拖动，圈出想铺的地面。');markSoon();return}
  s.layers.push(L);fx('rake',.89+Math.random()*.27);commit(true,false);
  say('已加一笔「'+layerNames[L.mode]+'」。还可继续画，或到「庭中物」单独修改。')
 }else if(g.kind==='pan'&&!g.moved&&sel.length)select([],false);
 markSoon();positionFloat()
}
View.addEventListener('pointerdown',pointerDown);
View.addEventListener('pointermove',pointerMove);
View.addEventListener('pointerup',pointerEnd);View.addEventListener('pointercancel',pointerEnd);
View.addEventListener('pointerleave',()=>{if(!gesture)hover(null)});
View.oncontextmenu=e=>e.preventDefault();
stage.addEventListener('wheel',e=>{
 if(!e.ctrlKey&&!e.metaKey)return;
 e.preventDefault();const r=stage.getBoundingClientRect();zoom(scale*Math.exp(-e.deltaY*.003),{x:e.clientX-r.left,y:e.clientY-r.top})
},{passive:false});

const btn=(id,label,cls='',attr='')=>'<button data-do="'+id+'" class="'+cls+'" '+attr+'>'+label+'</button>';
const linebtn=(id,label,attr='')=>btn(id,label,'yk-line',attr);
const choices=(id,values,active,n=Object.keys(values).length)=>'<div class="yk-choices" style="--n:'+n+'">'+Object.entries(values).map(([k,text])=>'<button data-opt="'+id+'" data-value="'+k+'" aria-pressed="'+(String(k)===String(active))+'">'+(Array.isArray(text)?text[0]:text)+'</button>').join('')+'</div>';
const group=(title,body)=>'<fieldset><legend>'+title+'</legend>'+body+'</fieldset>';
function rangeRow(id,label,val,min=0,max=100,unit='%',step=1){
 const text=Math.round(val*100)/100;
 return '<label class="yk-row"><span>'+label+'</span><input type="range" data-set="'+id+'" aria-label="'+label+'" data-unit="'+unit+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+text+'"><output>'+text+unit+'</output></label>'
}
const check=(key,label,on)=>'<label class="yk-check"><input type="checkbox" data-check="'+key+'" '+(on?'checked':'')+'>'+label+'</label>';
const split=(title,body,open=false)=>'<details'+(open?' open':'')+'><summary>'+title+'</summary>'+body+'</details>';
const list=(cat,accept=a=>true)=>Object.values(assets).filter(a=>a.cat===cat&&accept(a));
function sprite(a){
 const cols=a.atlas?a.cols:8,rows=a.atlas?a.rows:Math.ceil(Object.keys(window.Archive.plates).length/cols);
 const src=a.atlas?a.src:'assets/make-index.webp';
 const x=a.index%cols*100/(cols-1),y=Math.floor(a.index/cols)*100/(rows-1);
 return '<span data-sprite style="--img:url(\''+src+'\');--bsize:'+cols*100+'% '+rows*100+'%;--bgp:'+x+'% '+y+'%"></span>'
}
const thumbOf=a=>'<i class="'+(a.kit?'yk-wide':'')+'">'+(a.kit?a.parts.slice(0,4).map(t=>sprite(assets[t[0]])).join(''):sprite(a))+'</i>';
const mats=(arr,n=3,kit=false)=>'<div class="yk-matlist'+(kit?' yk-group':'')+'" style="--n:'+n+'">'+arr.map(a=>'<button data-material="'+a.k+'" aria-pressed="'+(armed===a.k)+'" title="'+(replaceId?'换作':a.kit?'取一组':'取一件')+a.label+'">'+thumbOf(a)+a.label+'</button>').join('')+'</div>';
function armNote(){
 return armed?'<p>已取「'+assets[armed].label+'」，'+(assets[armed].kit?'落位后可拆组。':'轻点庭中，或放在中央。')+'</p><div class="yk-actions">'+linebtn('centerAdd','放在中央')+linebtn('finish','放回')+'</div>':''
}
const cue=(key,title,txt)=>'<div class="yk-tip"><p>'+txt+' <a href="'+key+'">'+title+' ↗</a></p></div>';
function materialPanel(){
 const all=list(tab,a=>!a.kit),kits=list(tab,a=>a.kit);
 let guide=replaceId?'<div class="yk-tip"><p>原位换作另一件，保留位置、大小与朝向。</p>'+btn('unreplace','取消替换','yk-back')+'</div>':'<div class="yk-tip" data-y-prompt '+(armed?'':'hidden')+'>'+armNote()+'</div>';
 let out='';
 if(!replaceId&&tab==='path'){
  out+=choices('howPath',{single:'逐件摆放',line:'沿线铺路'},mode==='line'?'line':'single');
  if(mode==='line'){
   return out+group('选择铺地',choices('lineItem',{river:'飞石',paver:'方石',long:'条石',pebbles:'卵石'},opts.lineItem,4))+rangeRow('pathStep','步距',opts.pathStep,23,145,' cm')+rangeRow('zigzag','错落',opts.zigzag,0,45,' cm')+'<p>在画面上拖出一路。每块石头随路径转向，松手后可拆开再摆。</p>'
  }
 }
 if(tab==='rock'){
  out+=mats(all.slice(0,14))+(!replaceId?'<h3>成组置石</h3>'+mats(kits,2,true):'')+'<h3>带苔的石组</h3>'+mats(all.slice(14))+'<div class="yk-split"><p>单石可以换质地、调朝向，把根脚埋进砂里。成组置石可拆开安排。 <a href="#elements/rocks">石组图解 ↗</a></p></div>'
 }else if(tab==='lamp'){
  out+=mats(all.slice(0,4),2)+(replaceId?'':'<h3>手水与竹器</h3>')+mats(all.slice(4))+(!replaceId?'<h3>成组添景</h3>'+mats(kits,2,true):'')+'<div class="yk-split"><p>灯和净手器常见于庭缘、露地。试把灯放在净手钵侧后方，到月夜看一次。 <a href="#elements/tea">看蹲踞 ↗</a></p></div>'
 }else if(tab==='plant'){
  out+=mats(all.filter(a=>['moss','azalea','bloom'].includes(a.k)))+'<h3>乔木与竹</h3>'+mats(all.filter(a=>a.atlas==='trees'),2)+'<h3>低处的草木</h3>'+mats(all.filter(a=>a.atlas==='flora'))+(!replaceId?'<h3>成组栽植</h3>'+mats(kits,2,true)+split('沿岸刷苔',choices('launchMoss',{thin:'薄苔',moss:'厚苔',speckled:'斑驳苔'},'')):'')
 }else if(tab==='wall'){
  out+=rangeRow('wall','远墙高度',s.wall,55,145)+mats(all)+'<div class="yk-split"><p>远墙控制庭景的边界。庭门、竹垣和木栏是可移动的近景。 </p></div>'
 }else out+=mats(all);
 return guide+out
}
function toolsBrush(allow=true){
 let text=rangeRow('band',tab==='rake'?'耙宽':'笔宽',opts.band,15,245,' cm');
 if(allow)text=choices('geo',{pen:'笔刷',lasso:'套索',ellipse:'椭圆'},mode==='paint'?opts.geo:'')+(opts.geo==='pen'?text:'')+rangeRow('edge','柔边',opts.edge);
 return text;
}
function soilControls(a,prefix){
 return '<div class="yk-colors">'+Object.entries(palettes).map(([k,v])=>'<button aria-pressed="'+(k===a.color)+'" data-opt="'+prefix+'color" data-value="'+k+'"><i style="--color:rgb('+v.slice(1).join(',')+')"></i>'+v[0]+'</button>').join('')+'</div>'+
 group('颗粒',choices(prefix+'mat',kinds,a.mat,3))+
 '<canvas width="630" height="190" class="yk-closeup" id="ykSoilView" aria-label="砂砾的相对粒径与颜色示意"></canvas><p>颗粒近观　·　'+kinds[a.mat][2]+'</p>'+
 group('粒级',choices(prefix+'grain',grains,a.grain,4))+rangeRow(prefix+'wet','湿润',a.wet)
}
function groundPanel(){
 const local=opts.ground==='局部铺';
 return choices('ground',{'全庭':'整庭换砂','局部铺':'局部铺'},opts.ground)+group(local?'选一份砂砾':'砂色',soilControls(local?opts.soil:s.soil,local?'next.':'soil.'))+
 (local?group('圈出范围',toolsBrush())+'<p>每一笔都另存一层，可到「庭中物」改色和调整次序。</p>':split('分区铺地',btn('local','在局部铺上另一种砂砾','yk-line')+'<p class="yk-helptext">整庭换砂只改变底面，已经局部铺过的区域仍可单独调整。</p>'))
}
function rakePanel(){
 const types=Object.entries(patterns).map(([k,v])=>'<button data-opt="pattern.type" data-value="'+k+'" aria-pressed="'+(s.pattern.type===k)+'"><canvas width="162" height="96" data-wave="'+k+'"></canvas>'+v[0]+'</button>').join('');
 const isZero=s.pattern.type==='flat';
 return choices('pass',{'全庭':'整庭理纹','用手耙':'用手耙','抹平':'局部抹平'},opts.rake)+
 (opts.rake==='全庭'?'<div class="yk-matlist" style="--n:3">'+types+'</div><p>'+patterns[s.pattern.type][1]+'</p>'+
 (isZero?'':rangeRow('pattern.angle','方向',s.pattern.angle,-180,180,'°')+rangeRow('pattern.space','纹距',s.pattern.space,7,34,' cm')+rangeRow('pattern.depth','深浅',s.pattern.depth)+
 (['rings','eddy'].includes(s.pattern.type)?linebtn('circle',mode==='center'?'请点庭面':'另定圆心'):'')+(s.pattern.type!=='island'?check('wrap','遇石绕开',s.pattern.wrap):''))+
 split('移石后的砂纹',check('trace','保留原位的纹路',opts.softTrace)+'<p class="yk-helptext">关闭时，石头移开后会自动补纹。</p><div class="yk-actions">'+linebtn('fill','抹去旧石痕')+'</div>'):
 toolsBrush(false)+(opts.rake!=='抹平'?rangeRow('teeth','齿距',opts.teeth,6,26,' cm')+rangeRow('depth','深浅',opts.depth)+'<p>顺着手势耙出一道道并行的沟。减小齿距，可以沿石脚环行。</p>':'<p>只抹去经过之处的水纹，保留铺砂和起伏。</p>'))+
 '<div class="yk-actions">'+linebtn('plain','抹平全庭')+linebtn('clearRake','仅清手耙')+'</div>'
}
function landPanel(){
 return (mode==='paint'?'':linebtn('resumeBrush','继续落笔'))+'<h3>理山与地被</h3>'+choices('land',{height:'塑地',moss:'厚苔',thin:'薄苔',speckled:'斑驳苔',erase:'还原'},mode==='paint'?opts.land:'',3)+
 (opts.land==='height'?rangeRow('lift','起伏',opts.lift,-45,68,' cm')+
 '<p>数值为负时向下压。小笔叠加能立起一道山脊，宽笔更适合缓坡。</p>':opts.land==='erase'?'<p>局部盖回原来的砂砾。要找回原始铺装，移除这一笔即可。</p>':'<p>先用宽笔铺一片，再用细笔沿着石根收边。</p>')+
 group('落笔',toolsBrush())+group('取一处地势',choices('terrain',{bank:'低洲',hill:'浅丘',channel:'干溪'},''))+
 '<div class="yk-actions">'+linebtn('level','移去所有起伏')+'</div>'
}
function skyPanel(){
 return '<div class="yk-scene"><div class="yk-matlist">'+Object.entries(scenes).map(([k,[name,src]])=>'<button data-opt="sun" data-value="'+k+'" aria-pressed="'+(s.scene===k)+'"><i style="background-image:url(\''+src+'\');filter:'+({mist:'grayscale(.6) contrast(.65)',wet:'brightness(.65) saturate(1.4)'}[k]||'none')+'"></i>'+name+'</button>').join('')+'</div></div><p>'+scenes[s.scene][2]+'</p>'+
 rangeRow('wall','远墙高度',s.wall,55,145)+group('廊下坐处',choices('seat',{'-1':'左侧',0:'中央',1:'右侧'},s.seat))+
 group('庭面',choices('form',forms,s.form))+'<p>改变庭面会调整景物间的相对距离。可随时撤销。</p><div class="yk-actions">'+linebtn('compare','同处对照')+linebtn('view','退到廊下')+'</div>'
}
function areaPanel(){
 const L=layer();if(!L)return layersPanel();
 const i=s.layers.indexOf(L);
 return btn('layers','← 全部地表','yk-back')+'<div class="yk-actions">'+linebtn('layerLock',L.lock?'解锁':'锁定')+linebtn('layerHide',L.hide?'显示':'暂隐')+linebtn('layerDelete','移除',L.lock?'disabled':'')+'</div>'+
 '<fieldset '+(L.lock?'disabled':'')+'><legend>第 '+(i+1)+' 层 · '+layerNames[L.mode]+'</legend>'+
 (L.mode==='coat'?soilControls(L.soil,'layer.soil.'):'')+(L.mode==='height'?rangeRow('layer.lift','高低',L.lift,-54,80,' cm'):'')+
 (L.mode==='rake'?rangeRow('layer.pattern.space','齿距',L.pattern.space,6,26,' cm')+rangeRow('layer.pattern.depth','深浅',L.pattern.depth):'')+
 (L.follow?'<p>苔地随石组的位置和大小变化。固定后可单独保留。</p>'+rangeRow('layer.band','苔边',L.band,4,170,' cm')+linebtn('layerUnbind','固定在这里'):'')+
 (L.geo==='pen'?rangeRow('layer.band','宽幅',L.band,15,265,' cm'):'')+(L.mode!=='rake'?rangeRow('layer.edge','柔边',L.edge):'')+
 '<div class="yk-actions">'+linebtn('layerDown','下移一层',i===0?'disabled':'')+linebtn('layerUp','上移一层',i===s.layers.length-1?'disabled':'')+'</div></fieldset>'
}
function editPanel(){
 const o=solo();if(!o)return materialPanel();
 const a=assets[o.k],multi=sel.length>1,lock=frozen(),bound=things().some(q=>q.group),ids=things().map(q=>q.group),canSplit=!!ids[0]&&ids.every(t=>t===ids[0]);
 const back=btn('finish','← 回到'+groups[tab],'yk-back');
 const chosen=things().filter(q=>assets[q.k].rock);
 const binding=chosen.length&&s.layers.find(l=>l.follow&&chosen.every(o=>l.follow.includes(o.id)));
 const feet=chosen.length&&!lock?linebtn('footMoss',binding?'细调石脚苔地':'石脚铺苔'):'';
 const common=(feet?'<div class="yk-actions">'+feet+'</div>':'')+'<div class="yk-actions">'+linebtn('lock',lock?'解锁':'锁定')+linebtn('dup','复制',lock?'disabled':'')+linebtn('delete','移除',lock?'disabled':'')+'</div>';
 if(lock)return back+'<p>物件已锁定，保持位置和当前形态。解锁后可继续修改。</p>'+common;
 if(multi)return back+'<p>已选 '+sel.length+' 件景物，可以一起移动、缩放、旋转。</p>'+
 '<div class="yk-actions">'+linebtn('rotate','转向')+linebtn('shrink','缩小')+linebtn('enlarge','放大')+'</div>'+
 '<div class="yk-actions">'+(canSplit?'':linebtn('group','合成一组'))+(bound?linebtn('ungroup','拆组'):'')+linebtn('multi','继续框选')+'</div>'+common+
 '<h3>选中其中一件</h3><div class="yk-rows">'+things().map(q=>'<div><button data-focus="'+q.id+'"><span class="yk-thumb">'+sprite(assets[q.k])+'</span>'+assets[q.k].label+'</button></div>').join('')+'</div>';
 let specific='';
 if(['gate','reedgate'].includes(o.k))specific+=group('门扉',choices('gateLeaf',{gate:'敞开',reedgate:'合上'},o.k,2));
 if(a.plant)specific+=rangeRow('obj.prune','修剪高低',o.prune,30,190)+rangeRow('obj.spread','冠幅',o.spread,35,220)+rangeRow('obj.density','疏密',o.density,30,100)+
 (['maple','autumn','bloom','azalea'].includes(o.k)?choices('plantSeason',o.k==='bloom'||o.k==='azalea'?{azalea:'绿叶',bloom:'花期'}:{maple:'青枫',autumn:'红枫'},o.k,2):'')+
 '<p>在廊下点选，拖动树冠上方的朱点也能修剪高低。</p>';
 if(a.light)specific+=check('lit','点灯',o.lit)+'<div class="yk-actions">'+linebtn('lightTest',s.scene==='moon'?'看晨光':'看月夜')+'</div>';
 if(a.water!==undefined)specific+=group('钵内蓄水',choices('water',{0:'空器',45:'浅水',100:'满水'},o.water,3));
 if(a.rock)specific+=rangeRow('obj.tilt','倾角',o.tilt,-35,35,'°')+rangeRow('obj.bury','埋深',o.bury,0,55);
 if(a.rock||a.light||a.water!==undefined||['paver','long','river','pagoda','slab','barrier','steppers'].includes(o.k))specific+=rangeRow('obj.moss','苔迹',o.moss)+group('石色',choices('tone',surfaces,o.tone,3));
 if(a.cat==='wall')specific+=rangeRow('obj.prune','高度',o.prune,35,180)+rangeRow('obj.spread','宽度',o.spread,50,195);
 const ch=o.r<0?o.r+360:o.r;
 return back+'<div class="yk-choices" style="--n:2">'+btn('replace','原位替换')+btn('repeat','再放一件')+'</div>'+
 rangeRow('obj.s','大小',Math.round(o.s*100),20,290)+
 (a.atlas&&!plan?choices('facing',{0:'原向',180:'左右翻转'},Math.cos(rad(o.r))<0?180:0,2):rangeRow('obj.r','朝向',ch%360,0,360,'°',plan?1:a.step||1))+
 specific+common+(o.group?'<div class="yk-actions">'+linebtn('ungroup','解散此组')+'</div>':'')
}
function layersPanel(){
 let objectList=s.items.slice().reverse().map(o=>'<li class="'+(o.hide?'is-off':'')+'"><button data-focus="'+o.id+'"><span class="yk-thumb">'+sprite(assets[o.k])+'</span>'+assets[o.k].label+(o.group?' · 组':'')+'</button><button data-pin="'+o.id+'">'+(o.lock?'解锁':'锁定')+'</button><button data-hide="'+o.id+'">'+(o.hide?'显示':'暂隐')+'</button></li>').join('');
 let landList=s.layers.map((l,i)=>'<li><button data-area="'+l.id+'">'+(i+1)+'　'+(l.follow?'石脚苔地':layerNames[l.mode])+' '+(l.mode==='coat'?palettes[l.soil.color][0]:l.mode==='height'?l.lift+' cm':'')+'</button><small>'+(l.lock?'已锁 ':'')+(l.hide?'暂隐':'')+'</small><button data-area="'+l.id+'">修改 →</button></li>').reverse().join('');
 return btn('finish','← 回到'+groups[tab],'yk-back')+'<h3>地表 · '+s.layers.length+'</h3>'+(landList?'<ol class="yk-rows">'+landList+'</ol>':'<p>局部铺装和笔触会保留在此。</p>')+'<h3>景物 · '+s.items.length+'</h3>'+(objectList?'<ul class="yk-rows">'+objectList+'</ul>':'<p>庭中尚无摆件。</p>')+
 '<div class="yk-actions">'+linebtn('allshow','全部显示')+linebtn('clear','另起空庭')+'</div>'
}

const profiles={
 ground:'换砂 白砂 白沙 砂石 沙石 粒级 沙子 沙粒 砂砾 石子 砾石 河滩 卵石 圆砾 扁卵石 细砂 白川砂 颜色 大小 色彩 砂色 干湿 湿润 石粒 细沙 铺地 铺砂',
 rake:'砂纹 绘砂 沙纹 耙砂 耙沙 理纹 画水 抹平 水纹 沙耙 纹样 波浪 '+Object.values(patterns).map(v=>v[0]).join(' '),
 land:'地势 沙丘 山丘 草坪 山坡 抬高 下压 干溪 石堆 苔藓 绿苔 植被 苔岛 薄苔 厚苔 画苔 地被 斑驳苔',
 rock:'石头 石块 石组 置石 景石 石材 岩石 假山 岩块',
 plant:'植物 绿植 绿化 花草 草木 植栽 树木',lamp:'添景 石器',path:'步道 铺路 小路 石径',wall:'墙垣 围栏 围墙 边界',sky:'借景 光照 天气 月光 取景 远山 远墙 视点 季节 '+Object.values(scenes).map(v=>v[0]).join(' ')
};
const dictionary={snow:'雪见灯笼',wild:'自然石水钵',round:'圆钵 圆石钵',square:'方钵 方石钵',jar:'水瓮 缸 大缸 石缸 水缸 石水缸 储水罐 水罐',spout:'竹管 引水 竹水口 竹筒',ladle:'水勺 木勺 竹勺',deer:'惊鹿 鹿威 竹筒 水声 僧都',tsukubai:'净手组合 洗手池',fern:'蕨类',moss:'苔藓 苔石 青苔 地被 苔岛',pine:'松树 日本松',autumn:'红叶 枫树 秋枫 槭树',maple:'青枫 枫树 绿枫 槭树',camellia:'茶花',grass:'草丛',sasa:'竹叶',bamboo:'竹林 竹子',shrub:'灌木',hedge:'灌木 修剪 绿篱 刈込',bloom:'灌木 开花',azalea:'灌木 绿篱',barrier:'止步石 留石 结界石',slab:'石桥',fence:'竹篱 竹墙 竹垣 篱笆',screen:'竹垣 竹篱',greenwall:'绿篱 树墙',gate:'木门 庭门 开门 门楼',reedgate:'木门 庭门 竹门 关门 合门',earth:'土墙',moonwindow:'月窗 圆门',porch:'长廊 木廊 屋檐',pebbles:'小石子 碎石 河石',river:'踏步石 跳石',paver:'石板',steppers:'飞石 步石',log:'木桥',cascade:'瀑布 枯泷',bank:'枯流 枯溪 过桥'};
const norm=t=>String(t).trim().toLowerCase().replaceAll('砵','钵').replaceAll('籠','笼').replaceAll('燈','灯').replaceAll('沙','砂').replace(/\s+/g,'');
function matches(q){
 const term=norm(q),out=$('Found');
 const parts=Object.values(assets),matches=(t)=>norm(t).includes(term);
 const pool=parts.filter(a=>matches([a.label,profiles[a.cat],groups[a.cat],dictionary[a.k]||'',
    ['snow','kasuga','oribe','small'].includes(a.k)?'石灯笼 石灯 灯具 石灯台 夜灯 石笼灯':'',
    ['wild','round','square','tsukubai','ripples'].includes(a.k)?'洗手钵 净手钵 手水钵 洗手池 石钵 水钵 净手器 洗手盆 石水钵 蹲踞':'',
    a.kit?'套装 组合 成组':''].join(' ')));
 const tools=Object.keys(groups).filter(k=>!term||matches(groups[k]+profiles[k]));
 const single=pool.filter(a=>!a.kit),sets=pool.filter(a=>a.kit);
 const picks=term?single:['stone01','pine','snow','jar','round','moss','bridge','fence','deer'].map(k=>assets[k]);
 const note=term?'共找到 '+single.length+' 件景物、'+sets.length+' 组搭配、'+tools.length+' 种工具。':'可搜索「石子」「灯笼」或「洗手钵」。';
 out.innerHTML='<p aria-live="polite">'+note+'</p>'+
   (tools.length?'<div class="yk-methods">'+tools.map(k=>'<button data-tab="'+k+'">'+(k==='ground'?'砂砾 · 颜色和大小':k==='land'?'地形 · 刷苔':groups[k])+' ↗</button>').join('')+'</div>':'')+
   (picks.length?'<h3>'+(term?'景物':'常用景物')+'</h3>'+mats(picks):'')+
   (sets.length?'<h3>组合 · 可拆分</h3>'+mats(sets,2,true):'')+
   (!tools.length&&!pool.length?'<p>没有相近的材料。可以缩短词语，例如输入「石」「苔」「水」试一试。</p>':'')
}
function searchPanel(){
 return '<label for="ykQuery" class="yk-finder"><svg class="glyph"><use href="#g-search"/></svg><input id="ykQuery" type="search" placeholder="输入材料、别名或工具" maxlength="28" aria-label="查找材料或工具" autocomplete="off" enterkeyhint="search"></label><div id="ykFound"></div>'
}
function drawSoil(a){
 const out=$('SoilView');if(!out)return;
 const c=out.getContext('2d',{willReadFrequently:true}),[,r,g,b]=palettes[a.color],damp=1-a.wet*.0028;
 let next=4591;const rnd=()=>{next=(Math.imul(1664525,next)+1013904223)>>>0;return next/4294967296};
 const rgb=(f=1)=>'rgb('+[r,g,b].map(v=>Math.round(clamp(v*damp*f,0,255))).join(',')+')';
 const [sz,slim]=({sand:[3.3,1],chip:[7.4,1],grit:[11,.98],pearl:[17,.9],pebble:[26,.7]})[a.mat];
 const step=sz*grains[a.grain][1],round=['pearl','pebble'].includes(a.mat);
 c.fillStyle=rgb(.59);c.fillRect(0,0,630,190);
 for(let j=-1;j<190/(step*slim)+1;j++)for(let i=-1;i<630/step+1;i++){
  const x=(i+.54*(j%2)+.36*rnd())*step,y=(j+.45*rnd())*step*slim,w=step*(.52+.34*rnd())*(a.grain==='mix'?.41+rnd():1),h=w*slim*(.59+rnd()*.51);
  const level=.82+.32*rnd(),q=c.createLinearGradient(x-w,y+h,x+w,y-h);
  q.addColorStop(0,rgb(level*.51));q.addColorStop(.47,rgb(level));q.addColorStop(.83,rgb(level*1.14));q.addColorStop(1,rgb(level*1.26));
  c.beginPath();if(round)c.ellipse(x,y,w,h,(rnd()-.5)*1.1,0,Math.PI*2);
  else for(let z=0;z<6;z++){const angle=z*Math.PI/3+.35*rnd();c.lineTo(x+Math.cos(angle)*w*(.8+.4*rnd()),y+Math.sin(angle)*h)}
  c.closePath();c.fillStyle=q;c.fill()
 }
 const data=c.getImageData(0,0,630,190);for(let i=0;i<data.data.length;i+=4){let h=(rnd()-.5)*31;for(let k=0;k<3;k++)data.data[i+k]+=h}c.putImageData(data,0,0)
}
function wavePreview(c){
 const k=c.dataset.wave,ctx=c.getContext('2d'),px=ctx.createImageData(162,96);
 for(let j=0,i=0;j<96;j++)for(let x=0;x<162;x++,i+=4){
  const u=x-81,v=j-49,d=Math.hypot(u,v);
  let t=k==='flat'?0:k==='line'?v:k==='wave'?v+6*Math.cos(u*.046+v*.012):k==='swell'?v+9*Math.sin(u*.082+v*.019)+2*Math.sin(u*.149):k==='rings'?d:k==='island'?Math.min(Math.hypot(u-32,v-12),Math.hypot(u+32,v+14)):k==='eddy'?d+Math.atan2(v,u)*4.3:(Math.floor(j/32)+Math.floor(x/32))%2?x:v;
  const h=Math.sin(t*.7);let z=204+(Math.sin(i*31.5)+Math.sin(i*.713))*11+h*24-11*h*h;
  px.data.set([z+8,z+2,z-15,255],i)
 }ctx.putImageData(px,0,0)
}
function panel(keep=false){
 const y=keep?P.scrollTop:0,current=keep?all('details[open]',P).map(d=>d.firstElementChild.textContent):[];
 const a=solo();if(page==='edit'&&!a)page=tab;
 $('Search').setAttribute('aria-expanded',String(page==='search'));
 const title=page==='search'?'查找材料':page==='layers'?'庭中物':page==='edit'?(sel.length>1?'选中 '+sel.length+' 件':assets[a.k].label):page==='area'?'地表细调':groups[tab];
 $('Category').textContent=title;
 $('List').textContent=page==='layers'?'回材料盘':'庭中物 '+s.items.length;
 P.innerHTML=({search:searchPanel,ground:groundPanel,rake:rakePanel,land:landPanel,sky:skyPanel,edit:editPanel,layers:layersPanel,area:areaPanel}[page]||materialPanel)();
 if(page==='search'){matches('');$('Query').focus({preventScroll:!small()})}
 if($('SoilView'))drawSoil(page==='area'?layer().soil:opts.ground==='全庭'?s.soil:opts.soil);
 for(let c of all('[data-wave]',P))wavePreview(c);
 for(let d of all('details',P))if(current.includes(d.firstElementChild.textContent))d.open=true;
 P.scrollTop=y
}
function opt(key,val){
 const n=Number(val);let soil=true;
 switch(key){
 case 'ground':opts.ground=val;mode=val==='全庭'?'select':'paint';if(mode==='paint')jumpPlan();break;
 case 'pass':opts.rake=val;mode=val==='全庭'?'select':'paint';if(mode==='paint')jumpPlan();break;
 case 'land':opts.land=val;mode='paint';jumpPlan();break;
 case 'geo':opts.geo=val;mode='paint';break;
 case 'launchMoss':opts.land=val;tabGo('land');jumpPlan();return;
 case 'howPath':unarm();mode=val==='line'?'line':'select';if(mode==='line')jumpPlan();break;
 case 'lineItem':opts.lineItem=val;break;
 case 'sun':s.scene=val;if(plan)jumpPlan(false);break;
 case 'seat':s.seat=n;if(plan)jumpPlan(false);break;
 case 'form':s.form=val;opts.form=val;break;
 case 'newForm':opts.form=val;all('[data-opt=newForm]',D).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===val)));return;
 case 'terrain':{
  if(val==='channel')s.layers.push(stroke('height',[[.32,.015],[.39,.26],[.58,.54],[.565,.77],[.44,1]],{lift:-21,band:154,edge:95}));
  else s.layers.push(stroke('height',val==='bank'?[[.17,.31],[.72,.72]]:[[.55,.08],[.897,.59]],{geo:'ellipse',edge:100,band:172,lift:val==='bank'?18:41}));
  break
 }
 case 'gateLeaf':case 'plantSeason':solo().k=val;soil=false;break;
 case 'water':solo().water=n;soil=false;break;
 case 'tone':solo().tone=val;soil=false;break;
 case 'facing':solo().r=n;soil=false;break;
 default:{
   let [obj,prop,id]=key.split('.');
   if(obj==='next')opts.soil[prop]=val;
   else if(obj==='soil')s.soil[prop]=val;
   else if(obj==='pattern')s.pattern[prop]=val;
   else if(obj==='layer'&&!layer().lock)layer()[prop][id]=val
  }
 }
 if(track())refresh(soil,true,true);else{panel(true);syncTabs()}
}
function adjust(input,done){
 if(!s)return;
 let [k,t,f]=input.dataset.set.split('.'),n=+input.value;
 const output=input.parentElement.querySelector('output');if(output)output.textContent=n+input.dataset.unit;
 let ground=true,edit=true;
 if(k==='obj'){
  if(frozen()||!solo())return;
  solo()[t]=t==='s'?n/100:n;ground=['r','s'].includes(t);
  if(!ground||!done)drawSoon()
 }else if(k==='layer'){
  const l=layer();if(!l||l.lock)return;
  if(f)l[t][f]=n;else l[t]=n
 }else if(k==='soil'||k==='pattern')s[k][t]=n;
 else if(k==='wall'){s.wall=n;ground=false;drawSoon()}
 else{if(k==='next')opts.soil[t]=n;else opts[k]=n;edit=false}
 if($('SoilView'))drawSoil(page==='area'?layer().soil:opts.ground==='全庭'?s.soil:opts.soil);
 if(['lift','band','edge','depth','teeth'].includes(k)&&['ground','rake','land'].includes(page)&&mode!=='paint'){
  mode='paint';syncTabs();for(const b of all('[data-opt=geo],[data-opt=land]',P))b.setAttribute('aria-pressed',String(b.dataset.value===opts[b.dataset.opt]));const resume=find('[data-do=resumeBrush]',P);if(resume)resume.hidden=true
 }
 if(done&&edit){track();stateInfo();render(ground);return}
 if(edit&&ground&&k!=='obj'){clearTimeout(softTimer);softTimer=setTimeout(()=>render(true,true),80)}
}
P.oninput=e=>{if(e.target.dataset.set)adjust(e.target,false);else if(e.target.id==='ykQuery')matches(e.target.value)};
P.addEventListener('keydown',e=>{if(e.target.id==='ykQuery'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();e.target.blur()}});
P.onchange=e=>{
 const t=e.target;if(t.dataset.set){adjust(t,true);return}
 const k=t.dataset.check;if(!k)return;
 if(k==='wrap')s.pattern.wrap=t.checked;
 if(k==='trace')opts.softTrace=t.checked;
 if(k==='lit'&&solo())solo().lit=t.checked;
 commit(k==='wrap',false)
};
function changeLayer(action){
 const l=layer();if(!l)return;
 const i=s.layers.indexOf(l);if(l.lock&&!['layerHide','layerLock'].includes(action))return;
 if(action==='layerLock')l.lock=!l.lock;
 else if(action==='layerHide')l.hide=!l.hide;
 else if(action==='layerUnbind'){delete l.follow}
 else if(action==='layerDelete'){s.layers.splice(i,1);page='layers';region=''}
 else{
   const target=clamp(i+(action==='layerUp'?1:-1),0,s.layers.length-1);s.layers.splice(i,1);s.layers.splice(target,0,l)
 }
 commit(true,true,true)
}
function launch(source,html,title){
 D.dataset.cue=source;$('DialogTitle').textContent=title;$('Pane').innerHTML=html;
 if(!D.open)D.showModal();D.scrollTop=0
}
function ask(title,msg,callback,label='确定'){
 modalCallback=callback;launch('confirm','<p class="yk-lead">'+esc(msg)+'</p><div class="yk-actions">'+linebtn('cancel','返回')+btn('confirm',label,'yk-primary')+'</div>',title)
}
function start(){
 opts.form=s.form;
 const plans=names=>'<div class="yk-plans">'+names.map(k=>'<button data-design="'+k+'"><picture><img src="assets/sketch-'+k+'.webp" alt="" loading="lazy"></picture><b>'+styles[k][0]+'</b><small>'+styles[k][1]+'</small></button>').join('')+'</div>';
 launch('start','<div class="yk-focus">'+choices('newForm',forms,opts.form)+linebtn('empty','从空庭开始')+'</div><p class="yk-sidenote">上方可选庭院比例。新起一稿时，修改过的庭会另存于「我的庭稿」。</p>'+plans(['first','tide','peaks','moonGarden','bambooGate','frost','geese','maples','mooring'])+
 '<h3>从十座名庭取意</h3><p class="yk-lead">取各庭的一处手法做练习。构图按这里的庭面重新安排，实景与史料可在鉴赏章查看。</p>'+plans(gardenNames),'新起一庭');
}
function chooseDesign(k,form){
 if(!Object.hasOwn(styles,k))return;
 if(D.open)D.close();newScene(sample(k,form),k==='kishiwada'||k==='tofuku');
 say(styles[k][1])
}
function library(){
 launch('library','<div class="yk-focus"><p class="yk-lead">暂存与另存均在本机浏览器中。</p><div class="yk-actions">'+linebtn('import','读入庭稿')+linebtn('download','下载当前庭稿')+btn('copySave','另存一份','yk-primary')+'</div></div>'+
 (drafts.length?drafts.map(d=>'<div class="yk-filings">'+(typeof d.preview==='string'&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(d.preview)?'<img src="'+d.preview+'" alt="">':'')+'<div><b>'+esc(d.title)+'</b><small>'+esc(new Date(d.t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))+'　'+(d.auto?'自动备份':'另存')+'</small></div><div class="yk-actions">'+linebtn('loadDraft','接着造','data-id="'+esc(d.id)+'"')+btn('removeDraft','删除','yk-warn','data-id="'+esc(d.id)+'"')+'</div></div>').join(''):'<p class="yk-empty">还没有另存的庭稿。</p>')+
 '<p class="yk-helptext">可下载 JSON 庭稿，换浏览器后再读入。系统保留最近 9 份自动备份。手动另存的稿件由你决定何时删除。</p>','我的庭稿')
}
function help(){
 const text=[['取景','廊下看正面，俯视看远近。双指或按住 Ctrl 滚轮缩放。放大后拖空白处平移，也可按住空格拖动。点倍率恢复。'],['置景','点选材料，再点庭内落位。也可用鼠标从材料盘直接拖入庭中。点中后可复制、换材或上锁，方向键微调位置。'],['分组','选「框选」拖过多件景物，或按住 Shift 逐件点选。合组后可以一起移动、转向，也能随时拆开。'],['铺砂','在「砂砾」中切到「局部铺」，用笔刷、套索或椭圆画出一片浅滩。每一笔都能到「庭中物」找回、改材或调整层次。'],['理山','在「地形」里调高低，负值压低地面。选薄苔或斑驳苔沿坡收边。选中山石可在石脚铺苔，苔地会随石移动。'],['添景','从「灯钵」取一盏灯，换到月夜。灯移至净手钵的侧前方，灯窗朝向来路。'],['留稿','按 Ctrl Z 撤销，Ctrl Shift Z 重做。按 R 转向，Delete 删除，Esc 结束当前操作。按「对照」留下同视点快照。按「题名出图」写下庭名和手记，保存带款画笺、无字图或可编辑庭稿。']];
 launch('help','<dl class="yk-pophelp">'+text.map(([t,x])=>'<div><dt>'+t+'</dt><dd>'+x+'</dd></div>').join('')+'</dl>'+linebtn('cancel','回去造庭'),'造庭用法')
}

function filename(){return (s.name||'一庭山海').replace(/[<>:"/\\|?*\x00-\x1F]/g,'').slice(0,24)||'一庭山海'}
function download(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;(D.open?$('Pane'):$('Desk')).appendChild(a);
 a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function downloadPlan(){
 const details={...s,题名:s.name,署名:s.signature,手记:s.note,取意:styles[s.study]?.[0]||'',景物:[...new Set(s.items.map(o=>assets[o.k].label))],相关鉴赏:gardenNames.includes(s.study)?'#visit/'+s.study:'#elements',图志:'一庭山海 · 造庭',view:plan?'plan':'court'};
 download(new Blob([JSON.stringify(details,null,2)],{type:'application/json;charset=utf-8'}),filename()+'.庭稿.json')
}
$('Upload').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
  if(file.size>9500000)throw Error('庭稿文件过大。');
  const json=JSON.parse((await file.text()).replace(/^\uFEFF/,'')),value=validate(json);
  newScene(value,json.view==='plan');if(D.open)D.close();say('庭稿已读入。')
 }catch{find('.yk-lead',$('Pane')).textContent='文件无法识别。请使用本站下载的 .庭稿.json 文件。'}
};
function toSheet(img,w){
 const h=Math.round(w*.668),el=Y.surface(w,h),c=el.getContext('2d'),k=w/2600;
 c.scale(k,k);
 c.fillStyle='#f5f1e6';c.fillRect(0,0,2600,1740);
 c.fillStyle='#b9b29a';c.fillRect(74,1589,2452,1);
 c.drawImage(img,74,72,2452,1226);
 c.fillStyle='#263029';c.textBaseline='alphabetic';
 const title=Array.from(s.name||'无题').join(' ');
 c.font='570 84px GardenSerif,STSong,SimSun,serif';c.fillText(title,95,1437,1660);
 c.fillStyle='#525b4b';c.font='400 36px GardenSerif,STSong,SimSun,serif';
 c.fillText(s.note||forms[s.form][0]+'　'+scenes[s.scene][0]+'　'+(plan?'俯视':'廊下'),98,1532,2100);
 c.fillStyle='#5b6253';c.font='420 31px GardenSerif,STSong,SimSun,serif';
 c.fillText('一 庭 山 海　 /　枯山水庭园图志',84,1667);
 c.textAlign='right';
 let materials=[...new Set(s.items.filter(o=>!o.hide).map(o=>assets[o.k].label))];
 const detail=[palettes[s.soil.color][0]+kinds[s.soil.mat][0],patterns[s.pattern.type][0],...materials.slice(0,6)];
 c.fillText(detail.join('　·　')+(materials.length>6?'　等':''),2516,1667,1540);
 let seal=Array.from(s.signature||'作庭');
 if(seal.length>4){c.font='420 41px GardenSerif,STSong,SimSun,serif';c.fillText(seal.join(''),2285,1460,490);seal=['庭','记']}
 const n=seal.length;const x=2372,y=1379,side=125;
 c.fillStyle='#9d3a2a';c.strokeStyle='#9d3a2a';c.lineWidth=3;c.strokeRect(x-5,y-5,side+10,side+10);c.fillRect(x,y,side,side);
 c.fillStyle='#fff4d9';c.textAlign='center';c.textBaseline='middle';c.font='650 '+(n===1?87:52)+'px GardenSerif,STSong,SimSun,serif';
 seal.forEach((ch,i)=>{const dx=n<=2?.5:i<2?.75:.25,dy=n===1||n===3&&i===2?.47:i%2?.72:.25;c.fillText(ch,x+side*dx,y+side*dy,side*(n===1?.9:.46))});
 return el
}
function readTitle(){
 if(!$('Name'))return;
 const limit=(v,n)=>Array.from(v.trim()).slice(0,n).join('');
 s.name=limit($('Name').value,18)||'无题';
 s.signature=limit($('Stamp').value,10);s.note=limit($('Note').value,72);
 track();stateInfo()
}
function redrawPaper(){
 const preview=$('Paper');if(!preview)return;
 const orig=[s.name,s.signature,s.note];s.name=$('Name').value.trim();s.signature=$('Stamp').value.trim();s.note=$('Note').value.trim();
 const sheet=toSheet(canvas,1240);preview.getContext('2d').drawImage(sheet,0,0,preview.width,preview.height);[s.name,s.signature,s.note]=orig
}
function writeTitle(save=false){
 const fields='<div class="yk-fields"><label>庭名<input id="ykName" type="text" value="'+esc(s.name)+'" maxlength="18"></label><label>署名或小印<input id="ykStamp" maxlength="10" placeholder="一至四字作印" value="'+esc(s.signature)+'"></label><label>手记<input id="ykNote" type="text" maxlength="54" placeholder="题一句庭记，如「雨过庭前，松影入砂。」" value="'+esc(s.note)+'"></label></div>';
 launch(save?'print':'title',(save?'<canvas id="ykPaper" width="1240" height="828" aria-label="画笺预览"></canvas>':'')+fields+
 '<div class="yk-actions">'+(save?btn('print','下载画笺','yk-primary')+linebtn('picture','无字风景图')+linebtn('json','可编辑庭稿')+linebtn('inscribe','只存题名'):btn('inscribe','落款','yk-primary')+linebtn('cancel','取消'))+'</div><p id="ykMessage" class="yk-helptext" role="status">'+(save?'画笺与无字图均导出当前视角。要继续调整，请另存庭稿文件。':'署名与手记只记在本机庭稿里。')+'</p>',save?'题名出图':'题写庭名');
 for(let key of ['Name','Stamp','Note'])$(key).addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();readTitle();D.close()}});
 if(save){for(let key of ['Name','Stamp','Note'])$(key).oninput=redrawPaper;redrawPaper();job.then(redrawPaper)}
 else $('Name').select()
}
async function highRes(){
 await job;
 const [f,ready]=await Promise.all([Y.request(s,2432),Y.prepare(s)]);
 if(!f||!ready)throw Error('素材尚未完整载入，请再试一次。');
 const raw=Y.surface(2600,1300);Y.draw(raw,s,f,plan,{width:2600,high:true});return raw
}
async function exportImage(poster){
 readTitle();const msg=$('Message'),buttons=all('button[data-do]',$('Pane'));
 for(let t of buttons)t.disabled=true;
 msg.textContent='正在细绘砂砾和石面…';
 try{
  await document.fonts.ready;
  const raw=await highRes();
  const result=poster?toSheet(raw,2600):raw;
  const blob=await new Promise((resolve,reject)=>result.toBlob(v=>v?resolve(v):reject(Error('此浏览器无法存图。')),'image/png'));
  download(blob,filename()+(poster?'·画笺':plan?'·俯视':'·廊下')+'.png');
  msg.textContent='已生成 PNG 图像，'+result.width+' × '+result.height+' 像素。';
 }catch(e){
  msg.textContent=e.name==='SecurityError'?'本地文件的图片读取受限。请使用本站网址或离线单页版保存图片。':e.message
 }finally{buttons.forEach(b=>b.disabled=false)}
}
function reveal(){
 const p=$('Reveal').value+'%';$('Other').style.clipPath='inset(0 calc(100% - '+p+') 0 0)';$('Divider').style.left=p
}
$('Reveal').oninput=reveal;
let stillTimer=0;
function awake(){
 $('Show').classList.remove('idle');clearTimeout(stillTimer);stillTimer=setTimeout(()=>{if($('Show').open)$('Show').classList.add('idle')},2900)
}
$('Show').addEventListener('pointermove',awake);$('Show').addEventListener('pointerdown',awake);
function show(against=false){
 if(!field)return;
 const box=$('Show');box.classList.toggle('against',against);if(!box.open){zoomShot(false)}
 $('Other').hidden=$('Reveal').hidden=$('Divider').hidden=!against;
 $('Reveal').value=50;
 if(against&&compare){
  $('Other').replaceChildren(compare.image);reveal();
 }
 $('ShowName').textContent=against?'左 · 留样　右 · 现庭':s.name;
 if(!box.open)box.showModal();awake();
 $('Hours').innerHTML=against?btn('again','更新留样')+btn('forget','移去留样'):['dawn','dusk','moon','mist','wet','winter'].map(sky=>'<button data-hour="'+sky+'" aria-pressed="'+(sky===s.scene)+'">'+scenes[sky][0]+'</button>').join('');
 const out=$('Finished');out.width=canvas.width;out.height=canvas.height;out.getContext('2d').drawImage(canvas,0,0);
 if(!against)job.then(()=>{if(box.open&&$('Other').hidden)$('Finished').getContext('2d').drawImage(canvas,0,0,out.width,out.height)})
}
function zoomShot(on){
 $('Glass').classList.toggle('yk-near',on);
 const b=find('[data-do=magnify]');b.textContent=on?'全景':'近观';b.setAttribute('aria-pressed',String(on));
 $('ShowHint').firstElementChild.textContent=on?($('Other').hidden?'左右滑动看细部':'在画面边缘横滑可移动取景'):'可横屏看全景';
 requestAnimationFrame(centerView)
}
function centerView(){const g=$('Glass');if($('Show').open)g.scrollTo({left:g.classList.contains('yk-near')?(g.scrollWidth-g.clientWidth)/2:0,behavior:'instant'})}
new ResizeObserver(centerView).observe($('Frame'));
function keep(){
 if(!frame)return;
 const image=Y.surface(canvas.width,canvas.height);image.getContext('2d').drawImage(canvas,0,0);
 compare={image,plan};say('这幅庭景已留下。调整后再点「对照」，拖动中线看前后。');
 find('[data-do=compare]').textContent='看对照'
}
function inspect(){
 if(!field)return;
 job.then(()=>{
  if(!compare){keep();return}
  if(compare.plan!==plan){jumpPlan(compare.plan);job.then(()=>show(true))}
  else show(true)
 })
}
function showExample(id,turn=''){
 const plates=all('.yk-plates button[data-id]'),i=plates.findIndex(b=>b.dataset.id===id);
 if(i<0)return;
 const img=find('img',plates[i]),name=styles[id][0];
 const nav=(dir,step,label)=>'<button data-do="example" data-pager="'+dir+'" data-id="'+plates[(i+step+plates.length)%plates.length].dataset.id+'">'+label+'</button>';
 launch('album','<img width="1620" height="1082" class="yk-master" src="'+esc(img.src)+'" alt="'+esc(img.alt)+'">'+
 '<div class="yk-turner">'+nav('prev',-1,'上一幅')+nav('next',1,'下一幅')+
 '<a aria-label="以《'+esc(name)+'》起稿" href="#make/'+id+'">以此起稿</a></div>','廊下三景 · '+name);
 if(turn)find('[data-pager="'+turn+'"]',D)?.focus({preventScroll:true})
}
D.addEventListener('keydown',e=>{
 if(D.dataset.cue!=='album'||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();find(e.key==='ArrowLeft'?'[data-pager="prev"]':'[data-pager="next"]',D)?.click()
});
function anAction(k,b){
 const id=b.dataset.id;
 if(['dup','rotate','shrink','enlarge','delete','group','ungroup','lock','replace','repeat','footMoss'].includes(k)){modify(k);return}
 if(k.startsWith('layer')&&k!=='layers'){changeLayer(k);return}
 switch(k){
 case 'example':showExample(id,b.dataset.pager);break;
 case 'undo':recover(false);break;
 case 'redo':recover(true);break;
 case 'cancel':D.close();break;
 case 'confirm':{const fn=modalCallback;modalCallback=null;D.close();fn?.();break}
 case 'start':start();break;
 case 'search':{if(page==='search'){tabGo(tab);$('Search').focus();break}unarm();sel=[];page='search';fold(false);panel();syncTabs();break}
 case 'resumeBrush':mode='paint';panel();syncTabs();break;
 case 'empty':chooseDesign('blank',opts.form);break;
 case 'library':library();break;
 case 'help':help();break;
 case 'title':writeTitle();break;
 case 'inscribe':readTitle();D.close();break;
 case 'copySave':if(archive()){library();find('.yk-lead',$('Pane')).textContent='已另存「'+s.name+'」。'}else{find('.yk-lead',$('Pane')).textContent='浏览器可用空间不足，请下载庭稿。'}break;
 case 'loadDraft':{
  const draft=drafts.find(q=>q.id===id);if(!draft)return;
  try{const value=validate(draft.scene);D.close();newScene(value,draft.plan)}catch{find('.yk-lead',$('Pane')).textContent='此庭稿无法读入。'}break
 }
 case 'removeDraft':ask('删除这份庭稿','只删除所选的本机存稿，正在编辑的庭保持原样。',()=>{drafts=drafts.filter(d=>d.id!==id);set(shelfKey,drafts);library()},'删除庭稿');break;
 case 'import':$('Upload').click();break;
 case 'json':readTitle();downloadPlan();break;
 case 'download':downloadPlan();break;
 case 'showSave':$('Show').close();writeTitle(true);break;
 case 'publish':writeTitle(true);break;
 case 'picture':case 'print':exportImage(k==='print');break;
 case 'centerAdd':if(armed)drop(armed,.5,.5);break;
 case 'court':case 'plan':case 'switch':jumpPlan(k==='switch'?!plan:k==='plan');break;
 case 'select':case 'finish':unarm();sel=[];page=tab;if(tab==='rake')opts.rake='全庭';if(tab==='ground')opts.ground='全庭';panel();syncTabs();fold(false);break;
 case 'multi':mode=mode==='multi'?'select':'multi';armed='';replaceId='';syncTabs();break;
 case 'layers':unarm();sel=[];page=page==='layers'?tab:'layers';panel();syncTabs();fold(false);break;
 case 'fold':fold(!$('Shelf').classList.contains('fold'));break;
 case 'inset':inset=!inset;syncTabs();draw();break;
 case 'out':zoom(scale/1.32);break;
 case 'in':zoom(scale*1.32);break;
 case 'zoombase':resetZoom();break;
 case 'view':if(plan)jumpPlan(false);job.then(()=>show());break;
 case 'leave':$('Show').close();break;
 case 'magnify':zoomShot(!$('Glass').classList.contains('yk-near'));break;
 case 'compare':inspect();break;
 case 'forget':compare=null;find('[data-do=compare]').textContent='对照';$('Show').close();say('已移去留样。');break;
 case 'again':$('Show').close();keep();break;
 case 'lightTest':s.scene=s.scene==='moon'?'dawn':'moon';plan=false;commit(true,true,true);break;
 case 'local':opt('ground','局部铺');break;
 case 'circle':mode='center';syncTabs();break;
 case 'unreplace':select([replaceId]);break;
 case 'clear':ask('另起空庭','已修改的庭稿会备份到「我的庭稿」。',()=>chooseDesign('blank',s.form),'另起空庭');break;
 case 'allshow':s.items.forEach(o=>o.hide=false);s.layers.forEach(o=>o.hide=false);commit();break;
 case 'fill':s.traces=[];opts.softTrace=false;commit();break;
 case 'level':s.layers=s.layers.filter(q=>q.lock||q.mode!=='height');commit();break;
 case 'plain':s.pattern.type='flat';s.traces=[];
 case 'clearRake':s.layers=s.layers.filter(q=>q.lock||!['rake','smooth'].includes(q.mode));commit();break
 }
}

root.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 let d=b.dataset;
 if(d.do){anAction(d.do,b);return}
 if(d.tab){tabGo(d.tab);return}
 if(d.design){chooseDesign(d.design,opts.form);return}
 if(d.opt){opt(d.opt,d.value);return}
 if(d.material){if(!suppressClick)arm(d.material);return}
 if(d.area){unarm();region=d.area;page='area';panel();syncTabs();return}
 if(d.focus){
  let o=s.items.find(x=>x.id===d.focus);if(!o)return;
  if(o.hide){o.hide=false;track();render(true)}
  select([d.focus]);return
 }
 if(d.pin||d.hide){
  let o=s.items.find(x=>x.id===(d.pin||d.hide));if(!o)return;
  if(d.pin)o.lock=!o.lock;else o.hide=!o.hide;commit(!!d.hide,true,true);return
 }
 if(d.hour){s.scene=d.hour;track();syncTabs();panel(true);render(true).then(()=>{if($('Show').open)show()})}
});
D.addEventListener('close',()=>{if(!D.open&&D.dataset.cue==='print')readTitle()});
$('Show').onclose=()=>{clearTimeout(stillTimer);$('Show').classList.remove('idle')};
D.onclick=e=>{const rect=D.getBoundingClientRect();if(e.target===D&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))D.close()};
let suppressClick=false,dragChoice;
P.addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-material]');
 if(e.pointerType!=='mouse'||!b||e.button!==0||replaceId||!frame)return;
 dragChoice={key:b.dataset.material,x:e.clientX,y:e.clientY,id:e.pointerId}
});
window.addEventListener('pointermove',e=>{
 if(!dragChoice||e.pointerId!==dragChoice.id)return;
 if(!dragChoice.moved&&Math.hypot(e.clientX-dragChoice.x,e.clientY-dragChoice.y)>8){
  dragChoice.moved=true;suppressClick=true;arm(dragChoice.key)
 }
 if(dragChoice.moved)hover(coords(e))
});
window.addEventListener('pointerup',e=>{
 if(!dragChoice)return;
 const d=dragChoice;dragChoice=null;
 if(d.moved){const q=coords(e);if(q.inside&&q.board)drop(d.key,...q.p);hover(null);setTimeout(()=>suppressClick=false,0)}
});
window.addEventListener('pointercancel',()=>{dragChoice=null;suppressClick=false});
window.addEventListener('keydown',e=>{
 if(!here()||!s||onPaper()||e.altKey||e.defaultPrevented||document.querySelector('dialog[open]')||e.target.closest('input,select,textarea,form,dialog,summary,#mixer,.gx-menu'))return;
 const k=e.key.toLowerCase();
 if(e.key==='Escape'){if(gesture){cancelDrag();return}select([]);fold(false);return}
 if(e.key==='?'||e.key==='？'){e.preventDefault();help();return}
 if(k===' '&&!e.target.closest('button,a')){spaceHeld=true;e.preventDefault();return}
 if(e.ctrlKey||e.metaKey){
  if(k==='z'||k==='y'){e.preventDefault();recover(k==='y'||e.shiftKey)}
  else if(k==='s'){e.preventDefault();writeTitle(true)}
  else if(k==='d'&&sel.length){e.preventDefault();modify('dup')}
  return
 }
 if(e.target===View&&e.key==='Enter'&&armed){drop(armed,.5,.5);return}
 if(!sel.length)return;
 if(k==='delete'||k==='backspace'){e.preventDefault();modify('delete')}
 if(k==='r'){e.preventDefault();modify('rotate')}
 if(['+','=','-'].includes(k)){e.preventDefault();modify(k==='-'?'shrink':'enlarge')}
 if(k.startsWith('arrow')&&!frozen()){
  e.preventDefault();const {w,h}=dims(s),step=e.shiftKey?.15:.035;
  relocate(copy(things()),(k==='arrowleft'?-step:k==='arrowright'?step:0)/w,(k==='arrowup'?-step:k==='arrowdown'?step:0)/h);
  drawSoon();track();stateInfo();clearTimeout(softTimer);softTimer=setTimeout(()=>render(true),160)
 }
});
window.addEventListener('keyup',e=>{if(e.key===' ')spaceHeld=false});
window.addEventListener('blur',()=>{spaceHeld=false;dragChoice=null;deadTouch=false;pointers.clear();pinch=null;if(gesture)cancelDrag()});
window.addEventListener('resize',()=>{if(here()&&s){updateZoom();if(!small())fold(false)}});
function transfer(slug,key){
 if(!slug)return;
 const tag=slug==='rake'?'rake':slug==='gravel'?'ground':slug==='borrow'?'sky':slug==='plant'||slug==='grove'?'plant':slug==='path'?'path':slug==='moss'||slug==='shore'?'land':slug==='rocks'?'rock':'lamp';
 if(Object.hasOwn(styles,slug)){newScene(sample(slug),slug==='tofuku'||slug==='kishiwada',true);return}
 if(slug==='modern'||slug==='stream'){
  newScene(sample(slug==='modern'?'tofuku':'daisen'),true,true);return
 }
 tab=page=tag;
 if(slug==='gravel'&&key){
  if(Object.hasOwn(palettes,key))s.soil.color=key;
  else if(key==='mix')Object.assign(s.soil,{mat:'grit',grain:'mix'});
  else if(Object.hasOwn(kinds,key)){
   const [color,grain]=({chip:['white','medium'],sand:['gray','fine'],pearl:['blue','medium'],grit:['tea','mix'],pebble:['gray','coarse']})[key];
   Object.assign(s.soil,{mat:key,grain,color})
  }
  restoreHint='已把这种砂砾铺在底面。原有的局部铺装和石组都保留，可撤销。'
 }else if(slug==='rake'&&Object.hasOwn(patterns,key)){
  s.pattern.type=key;restoreHint=patterns[key][1]+' 已带入庭中，可撤销。'
 }else if(slug==='borrow'){s.scene='mountain';plan=false;restoreHint='调低远墙，让山脊从树梢间露出。'}
 else if(slug==='moss'||slug==='shore'){mode='paint';opts.land=slug==='moss'?'moss':'height';plan=true}
 else {
  const prop=key||({lantern:'snow',basin:'wild',grove:'pine'}[slug]);
  if(Object.hasOwn(assets,prop)){
   armed=prop;tab=page=assets[prop].cat;mode='place';const tmp={form:s.form,items:[]};place(tmp,armed,.5,.5);Y.prepare(s,tmp.items)
  }
 }
 track()
}
window.addEventListener('garden:route',({detail})=>{
 if(detail.page!=='make'){
  if(s){if(gesture)cancelDrag();track();stash()}
  rid++;clearTimeout(softTimer);clearTimeout(timer);return
 }
 const first=!s;
 if(!s)loadState();
 const origin=history.state?.entry||'',route=location.hash;
 if(first||routeId!==origin){
  unarm();sel=[];tab=page='rock';syncOptions();restoreHint='';resetZoom();
  if(detail.slug&&!detail.restore&&(!first||triggerCode!==route))transfer(detail.slug,detail.rest?.[0]);
  if(detail.slug&&!armed&&first&&triggerCode===route&&!gardenNames.includes(detail.slug)&&!styles[detail.slug]){
   if(Object.hasOwn(assets,detail.rest?.[0]))tab=page=assets[detail.rest[0]].cat;
   else if(['moss','shore'].includes(detail.slug))tab=page='land';
   else if(detail.slug==='borrow')tab=page='sky';
   else if(['gravel','rake'].includes(detail.slug))tab=page=detail.slug==='gravel'?'ground':'rake'
  }
  triggerCode=route;stash();routeId=origin
 }
 clearTimeout(timer);$('Busy').hidden=true;refresh(true,true);fold(false);
 if(restoreHint)say(restoreHint)
});
})();
;
/* books.js */
(()=>{'use strict';
const $=id=>document.getElementById(id),N=(type,txt)=>{let n=document.createElement(type);if(txt)n.textContent=txt;return n}, ext=(txt,url)=>{const a=N('a',txt);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const {cards,credits}=window.Archive,modal=$('bookSheet'),zoom=$('lib-zoom'),frame=$('lib-frame'),holder=$('lib-holder'),big=$('lib-large'),picture=$('lib-picture'),ls='gy-library-bookmarks';
document.body.append(modal,zoom);
const groups=['全部','书目导读','庭史图录','名庭资料','造园手法'];
function type(c){if(c.id.startsWith('visit-'))return groups[3];if(c.id.startsWith('time-'))return groups[2];if(c.id.startsWith('elements-'))return groups[4];return groups.includes(c.tags?.[0])?c.tags[0]:groups[4]}
let query='',category=0,saved=new Set(),onlySaved=false,images=false,now=0,showingText=false,currentPage='home',fullIndex=cards.map((c,i)=>i),groupSet=fullIndex,prevTitle='',opener=null;
try{saved=new Set(JSON.parse(localStorage.getItem(ls)||'[]'))}catch{}
function tabs(){
 $('lib-chips').replaceChildren(...groups.map((g,i)=>{const b=N('button',g);b.setAttribute('aria-pressed',i===category);b.onclick=()=>{category=i;tabs();display();$('lib-chips').children[i].focus({preventScroll:true})};return b}))
}
const searchKey=s=>s.toLowerCase().replace(/[\s·、。－《》]/g,'');
function display(){
 const word=searchKey(query),list=$('lib-list');
 let visible=fullIndex.filter(i=>{
  const c=cards[i];return (!category||type(c)===groups[category])&&(!onlySaved||saved.has(c.id))&&(!word||searchKey([c.title,c.intro,c.reading,c.credit,...(c.tags||[])].join(' ')).includes(word))
 });
 groupSet=visible;
 list.replaceChildren(...visible.map(i=>{
  const c=cards[i],item=N('li'),a=N('a'),box=N('div'),fig=N('img'),b=N('h3',c.title),k=N('small',type(c)),about=N('p',c.credit),arrow=N('span',saved.has(c.id)?'已藏':'↗');
  a.href='#book/'+c.id;a.setAttribute('aria-haspopup','dialog');fig.loading='lazy';fig.decoding='async';fig.alt='';
  if(c.image){fig.src=c.thumb||c.image;a.append(fig)}else a.append(N('i','卷'));
  box.append(k,b,about);a.append(box,arrow);item.append(a);return item
 }));
 $('lib-count').textContent=(word||onlySaved||category?'找到 ':'共 ')+visible.length+' 篇中文导读'+(word||onlySaved||category?'':'　·　图版可放大，资料可收藏');
 $('lib-nothing').hidden=!!visible.length;
 const showTips=onlySaved&&!saved.size&&!word&&!category;
 $('lib-revisit').hidden=!showTips;
 $('lib-chips').hidden=showTips;
 $('lib-count').hidden=showTips;
 $('lib-query').parentElement.hidden=showTips;
 $('lib-nothing').classList.toggle('lib-new-reader',showTips);
 $('lib-nothing').firstElementChild.textContent=showTips?'初来藏书阁，可以从这三篇读起。在导读右上角点「收藏」，便能在这里重读。':onlySaved&&!saved.size?'还没有收藏。点开导读，右上角可以留下一枚书签。':'没有找到匹配的资料。可搜索「苔」「龙安寺」或「白砂」。';
}
function showIndex(){
 $('lib-query').value=query;
 tabs();display()
}
function addCredit(p,cr){
 if(!cr)return;
 p.append(document.createElement('br'),ext(cr.author,cr.source),' · ',cr.licenseURL?ext(cr.license,cr.licenseURL):cr.license)
}
function refs(){
 if(images)return;images=true;
 const gallery=$('lib-photo');
 for(const cr of credits){
  const li=N('figure'),img=N('img'),f=N('figcaption');img.loading='lazy';img.src=cr.thumb||cr.image;img.alt=cr.title;f.append(N('strong',cr.title));addCredit(f,cr);if(cr.note)f.append(N('p',cr.note));li.append(img,f);gallery.append(li)
 }
 for(const [id,label] of Object.entries({rock_moss_set_01:'Rock Moss Set 01',rock_moss_set_02:'Rock Moss Set 02',rock_09:'Rock 09',dark_rock_02:'Dark Rock 02',lichen_rock:'Lichen Rock',rock_boulder_cracked:'Rock Boulder Cracked',mossy_rock:'Mossy Rock',gravel_stones:'Gravel Stones',gravelly_sand:'Gravelly Sand',river_small_rocks:'River Small Rocks'}))$('lib-poly').append(ext(label,'https://polyhaven.com/a/'+id))
}
$('lib-query').oninput=e=>{query=e.target.value;display()};
$('lib-nothing').lastElementChild.onclick=()=>{category=0;query='';window.Garden.go('#books')};
function saveMark(){const cs=cards[now],active=saved.has(cs.id);$('lib-save').setAttribute('aria-pressed',active);$('lib-save').lastElementChild.textContent=active?'已收藏':'收藏'}
$('lib-save').onclick=()=>{
 let c=cards[now];if(saved.has(c.id))saved.delete(c.id);else saved.add(c.id);
 try{localStorage.setItem(ls,JSON.stringify([...saved]))}catch{$('lib-save').title='当前浏览器仅能在此页暂存'}
 saveMark()
};
function plate(original){
 const item=cards[now],isOld=item.id==='ryoan-history';
 showingText=!!original&&isOld;
 $('lib-switch').hidden=!isOld;[...$('lib-switch').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===Number(showingText)));
 const path=showingText?'assets/ryoan-text.jpg':item.image;
 $('lib-image').parentElement.hidden=!path;if(!path)return;
 picture.src=path;picture.alt=showingText?'《都林泉名勝図会》卷四，右页中间的「虎の子渡し」':item.alt||item.title;
 const cap=$('lib-cap');cap.textContent=picture.alt;
 $('lib-image').classList.toggle('lib-marked',showingText);
 if(showingText)cap.append('。朱框为本站标注，点击可定位原文。');
 addCredit(cap,credits.find(c=>c.image===path))
}
$('lib-switch').children[0].onclick=()=>plate(false);$('lib-switch').children[1].onclick=()=>plate(true);
// Keep the reading cue in the existing footer so it never covers a source.
const reader=$('lib-reading'),more=$('lib-more'),prose=reader.querySelector('.lib-prose');
function readingCue(){
 if(!modal.open)return;
 const bottom=reader.getBoundingClientRect().bottom;
 const end=Math.max(prose.getBoundingClientRect().bottom,reader.querySelector('figure').getBoundingClientRect().bottom);
 more.hidden=end<=bottom+1 || reader.scrollHeight-reader.clientHeight-reader.scrollTop<2;
}
reader.addEventListener('scroll',readingCue,{passive:true});
if ('ResizeObserver' in window){
 const watch=new ResizeObserver(readingCue);
 for(const el of [reader,reader.querySelector('figure'),prose])watch.observe(el)
}
picture.addEventListener('load',readingCue);
window.addEventListener('resize',readingCue);
more.onclick=()=>{
 reader.focus({preventScroll:true});
 reader.scrollBy({top:Math.max(80,reader.clientHeight-55),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
};
let readingOrder=fullIndex;
function openBook(id){
 let index=cards.findIndex(c=>c.id===id);
 if(index<0){window.Garden.go('#books',{replace:true});return}
 now=index;const c=cards[index];
 if(!modal.open){readingOrder=(currentPage==='books'&&groupSet.includes(now))?[...groupSet]:fullIndex;opener=document.activeElement;prevTitle=document.title}
 if(!readingOrder.includes(now))readingOrder=fullIndex;
 document.title=c.title+' · 藏书阁 · 一庭山海';
 $('lib-section').textContent='／　'+type(c);$('lib-name').textContent=c.title;$('lib-author').textContent=c.credit;$('lib-intro').textContent=c.intro;$('lib-look').textContent=c.reading;
 $('lib-source-count').textContent='共 '+c.links.length+' 条';
 const url=$('lib-urls');url.replaceChildren(...c.links.map(pair=>ext(pair[0]+' ↗',pair[1])));
 const go=$('lib-jump');go.href=c.route||'#books';go.textContent=({'#time':'回到庭史','#visit':'去鉴赏里细看','#elements':'翻开元素图鉴','#make':'亲手造庭'})[go.getAttribute('href').split('/')[0]]||'浏览资料索引';go.append('　→');
 $('lib-no').textContent=(readingOrder.indexOf(index)+1)+'　/　'+readingOrder.length;for(let n of ['lib-prev','lib-next'])$(n).disabled=readingOrder.length<2;
 saveMark();plate(false);
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;reader.scrollTop=0;readingCue();
 $('lib-copy').textContent='复制链接'
}
function dismiss(){
 if(zoom.open)zoom.close();if(modal.open)modal.close();
 if(currentPage==='books'&&!$('lib-main').hidden){if(onlySaved){const old=opener?.closest('a'),links=[...$('lib-list').querySelectorAll('li a')];const pos=links.indexOf(old);display();
   if(pos<0&&old?.closest('#lib-revisit')&&$('lib-revisit').hidden)opener=$('lib-list').querySelector('li a')||$('lib-query');
   if(pos>=0){const rest=[...$('lib-list').querySelectorAll('li a')];opener=rest.find(a=>a.getAttribute('href')===old.getAttribute('href'))||rest[Math.min(pos,rest.length-1)]||($('lib-revisit').hidden?$('lib-query'):$('lib-revisit').querySelector('a'))}
  }else $('lib-list').querySelectorAll('li a').forEach(a=>a.lastChild.textContent=saved.has(a.getAttribute('href').slice(6))?'已藏':'↗')}
 if(opener&&opener.isConnected)opener.focus({preventScroll:true});
}
function back(){if(history.state?.fromShelf&&location.hash.startsWith('#book/'))history.back();else{dismiss();window.Garden.go('#books',{replace:true})}}
$('lib-close').onclick=back;
modal.addEventListener('cancel',e=>{e.preventDefault();back()});
modal.addEventListener('click',e=>{const r=modal.getBoundingClientRect();if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))back()});
function turn(n){const target=readingOrder[(readingOrder.indexOf(now)+n+readingOrder.length)%readingOrder.length];window.Garden.go('#book/'+cards[target].id)}
$('lib-prev').onclick=()=>turn(-1);$('lib-next').onclick=()=>turn(1);
$('lib-copy').onclick=async()=>{let url=location.protocol==='file:'?'https://carbonw06.github.io/yiting-shanhai/'+location.hash:location.href;try{await navigator.clipboard.writeText(url);$('lib-copy').textContent='链接已复制'}catch{const a=document.createElement('input');a.value=url;modal.append(a);a.select();const ok=document.execCommand('copy');if(ok)a.remove();$('lib-copy').textContent=ok?'链接已复制':'选取链接'}}
modal.onkeydown=e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.stopPropagation();e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}};
let z=1,dx=0,dy=0,w=0,h=0,pt=new Map(),prev=null;
function move(){
 const rx=Math.max(0,(w*z-frame.clientWidth)/2),ry=Math.max(0,(h*z-frame.clientHeight)/2);
 dx=Math.min(rx,Math.max(-rx,dx));dy=Math.min(ry,Math.max(-ry,dy));holder.style.cssText='width:'+w+'px;height:'+h+'px;transform:translate('+dx+'px,'+dy+'px) scale('+z+')';
 $('lib-out').disabled=z<=1;$('lib-in').disabled=z>=7
}
function fit(mark=false){const W=frame.clientWidth,H=frame.clientHeight;let f=Math.min((W-12)/big.naturalWidth,(H-12)/big.naturalHeight);w=f*big.naturalWidth;h=f*big.naturalHeight;z=mark?Math.min(6,Math.max(3.5,H/(h*.27))):1;dx=mark?-.15*w*z:0;dy=mark?-.245*h*z:0;move()}
function magnify(n,x=0,y=0){let s=Math.max(1,Math.min(7,z*n));dx=x-(x-dx)*s/z;dy=y-(y-dy)*s/z;z=s;move()}
$('lib-image').onclick=async()=>{big.src=picture.src;big.alt=picture.alt;await big.decode().catch(()=>{});if(!modal.open||!big.naturalWidth)return;zoom.showModal();holder.classList.toggle('lib-marked',showingText);$('lib-target').hidden=!showingText;fit(showingText);frame.focus({preventScroll:true})};
$('lib-fix').onclick=()=>fit();$('lib-in').onclick=()=>magnify(1.5);$('lib-out').onclick=()=>magnify(1/1.5);$('lib-target').onclick=()=>fit(true);$('lib-finish').onclick=()=>zoom.close();
frame.addEventListener('wheel',e=>{e.preventDefault();const r=frame.getBoundingClientRect();magnify(e.deltaY<0?1.24:.806,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)},{passive:false});
frame.ondblclick=e=>{const r=frame.getBoundingClientRect();if(z>1.1)fit();else magnify(3,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)};
function readTouch(){let [[x,y],[a,b]=[x,y]]=[...pt.values()],r=frame.getBoundingClientRect();return [(x+a)/2-r.left-r.width/2,(y+b)/2-r.top-r.height/2,Math.hypot(a-x,b-y)]}
frame.onpointerdown=e=>{frame.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);prev=readTouch()};
frame.onpointermove=e=>{if(!pt.has(e.pointerId))return;pt.set(e.pointerId,[e.clientX,e.clientY]);let p=readTouch();if(p[2]&&prev[2])magnify(p[2]/prev[2],prev[0],prev[1]);dx+=p[0]-prev[0];dy+=p[1]-prev[1];prev=p;move()};
frame.onpointercancel=frame.onpointerup=e=>{pt.delete(e.pointerId);prev=pt.size?readTouch():null};
zoom.onclose=()=>pt.clear();
zoom.onkeydown=e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;let d={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]}[e.key];if(d){e.preventDefault();dx+=d[0];dy+=d[1];move()}else if(e.key==='+'||e.key==='-')magnify(e.key==='+'?1.4:1/1.4)};
addEventListener('resize',()=>{if(zoom.open)fit()});
window.Shelf={open:openBook,dismiss,snapshot:()=>currentPage==='books'?{query,category}:null,get previousTitle(){return prevTitle}};
addEventListener('garden:route',({detail:{page,slug,restore}})=>{
 currentPage=page;if(page!=='books')return;
 let credit=slug==='sources',sound=slug==='sound';onlySaved=slug==='saved';
 $('lib-title').textContent=onlySaved?'我的书签':'图文索引';$('lib-main').hidden=credit||sound;$('lib-sound').hidden=!sound;$('lib-credits').hidden=!credit;
 for(const a of $('lib-nav').children)if(a.getAttribute('href')==='#books'+(slug?'/'+slug:''))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 if(credit)refs();else if(!sound){const entry=restore&&history.state?.reading;category=entry&&Number.isInteger(entry.category)&&groups[entry.category]?entry.category:0;query=entry&&typeof entry.query==='string'?entry.query:'';showIndex()}
 if(slug&&!restore)requestAnimationFrame(()=>{if(currentPage==='books'&&!modal.open){$('lib-nav').querySelector('[aria-current]')?.focus({preventScroll:true});$('lib-nav').scrollIntoView()}})
})
})();
;
/* site.js */
(()=>{'use strict';
const $=s=>document.getElementById(s), $$=s=>Array.from(document.querySelectorAll(s));
const routeNames={home:'序章',time:'庭史',visit:'鉴赏',elements:'元素',make:'造庭',books:'藏书阁'};
const chapters=Object.keys(routeNames), aliases={read:'home/guide',sand:'elements/rake',care:'elements/gravel',stoneLab:'elements/rocks',roots:'elements/rocks/root',libraryIndex:'books','age-edo':'time/edo','age-heian':'time/heian','age-muromachi':'time/zen','age-showa':'time/modern','make/stone':'make/rocks/triad'};
const slugTitle={ryoan:'龙安寺',daisen:'大仙院',saiho:'西芳寺',nanzen:'南禅寺',ryogen:'龙源院',zuiho:'瑞峰院',shoden:'正传寺',tofuku:'东福寺',raikyu:'赖久寺',kishiwada:'岸和田城'};
// A transient network interruption should not leave a permanent hole in a plate.
if(location.protocol==='https:'||location.protocol==='http:'){
 const retried=new WeakMap();
 const retryPlate=img=>{
  if(!(img instanceof HTMLImageElement)||!img.isConnected||!img.hasAttribute('src'))return;
  const path=img.src;
  if(!path||!path.startsWith(location.origin+'/')||retried.get(img)===path)return;
  retried.set(img,path);
  setTimeout(()=>{
   if(img.isConnected&&img.src===path&&img.complete&&!img.naturalWidth){
    const src=img.getAttribute('src');if(src){img.removeAttribute('src');img.setAttribute('src',src)}
   }
  },550)
 };
 document.addEventListener('error',event=>retryPlate(event.target),true);
 for(const img of document.images)if(img.complete&&!img.naturalWidth)retryPlate(img)
}
let active='',oldKey='',positions=new Map(),noticeTimer,changing=false;
function pop(text){clearTimeout(noticeTimer);$('gxToast').textContent=text;$('gxToast').hidden=false;noticeTimer=setTimeout(()=>$('gxToast').hidden=true,2900)}
function ico(el,n){el.querySelector('use').setAttribute('href','#g-'+n)}
function head(){document.documentElement.classList.toggle('cover',active==='home'&&scrollY<45)}
function menu(on){$('menuList').hidden=!on;$('navMenu').setAttribute('aria-expanded',on);$('navMenu').setAttribute('aria-label',on?'收起全站目录':'打开全站目录');ico($('navMenu'),on?'x':'hamb');if(on)mix(false)}
function mix(on){$('mixer').hidden=!on;$('audioEdit').setAttribute('aria-expanded',on);if(on)menu(false)}
$('navMenu').onclick=()=>menu($('menuList').hidden);
$('audioEdit').onclick=()=>{const on=$('mixer').hidden;mix(on);if(on)$('mixClose').focus({preventScroll:true})};
$('mixClose').onclick=()=>{mix(false);$('audioEdit').focus()};
$('navFull').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{pop('此浏览器暂不支持页面全屏。')}};
if(!document.fullscreenEnabled)$('navFull').hidden=true;
document.addEventListener('fullscreenchange',()=>{const on=!!document.fullscreenElement;ico($('navFull'),on?'exit':'full');$('navFull').title=on?'退出全屏':'全屏浏览';$('navFull').setAttribute('aria-label',$('navFull').title)});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;if(!$('mixer').hidden){mix(false);$('audioEdit').focus()}if(!$('menuList').hidden){menu(false);$('navMenu').focus()}});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#menuList,#navMenu'))menu(false);if(!e.target.closest('#mixer,.gx-audio'))mix(false)},{capture:true});
document.addEventListener('focusin',e=>{if(!e.target.closest('#menuList,#navMenu'))menu(false);if(!e.target.closest('#mixer,.gx-audio'))mix(false)});
window.addEventListener('resize',()=>{if(window.innerWidth>760)menu(false)});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
$('goTop').onclick=()=>scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
$('siteInfo').onclick=()=>{$('siteCopy').textContent='复制网站地址';$('infoBox').showModal();$('infoBox').scrollTop=0};
$('siteCopy').onclick=async()=>{
 const url=$('officialURL'),done='已复制网站地址';
 try{await navigator.clipboard.writeText(url.textContent);$('siteCopy').textContent=done}
 catch{const range=document.createRange();range.selectNodeContents(url);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
  try{if(document.execCommand('copy')){$('siteCopy').textContent=done;sel.removeAllRanges();return}}catch{}
  $('siteCopy').textContent='请复制选中的地址'
 }
};
$('infoBox').onclick=e=>{if(e.target===$('infoBox')&&(e.clientX<e.target.getBoundingClientRect().left||e.clientX>e.target.getBoundingClientRect().right||e.clientY<e.target.getBoundingClientRect().top||e.clientY>e.target.getBoundingClientRect().bottom))e.target.close()};
const key=()=>Math.random().toString(36).slice(2);
function clean(hash){const route=(hash||'#home').replace(/^#/,'');return aliases[route]||route||'home'}
function closeDialogs(){for(const modal of $$('dialog[open]'))modal.close()}
const nextNames=['咫尺山河','山水入庭','十庭十境','造园图鉴','造一座庭','藏书阁'];
function render(refresh=false){
 let path=clean(location.hash),[page,slug='',...rest]=path.split('/');
 if(page==='book'&&(!active||history.state?.entry!==oldKey)){
  let base=history.state?.base||'#books';
  if(base.startsWith('#book/'))base='#books';
  [page,slug='',...rest]=clean(base).split('/');
 }
 if(page==='book'&&active){window.Shelf?.open(slug);return}
 if(!chapters.includes(page)){page='home';slug='';pop('页面已更新，已回到序章。')}
 changing=true;closeDialogs();menu(false);mix(false);
 if(!history.state?.entry)history.replaceState({entry:key()},'',location.href);
 oldKey=history.state.entry;
 let y=positions.get(oldKey)??history.state?.returnY;let restore=!refresh&&Number.isFinite(y)&&y>=0;
 active=page;document.body.dataset.route=page;
 $$('.page').forEach(el=>{el.hidden=el.dataset.page!==page});
 $$('.primary a,.to-books,.gx-menu a').forEach(a=>{if(a.getAttribute('href')==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 document.title=(page==='home'?'一庭山海 · 枯山水庭园图志':(page==='visit'&&slugTitle[slug]?slugTitle[slug]+' · ':'')+routeNames[page]+' · 一庭山海');
 let j=chapters.indexOf(page)+1;
 $('nextPart').hidden=j>=5||page==='home';
 if(j<5){const a=$('nextPart').firstElementChild;a.href='#'+chapters[j];a.querySelector('b').textContent=routeNames[chapters[j]]+' · '+nextNames[j];$('nextNum').textContent='下一章'}
 scrollTo({top:0,left:0,behavior:'instant'});head();
 if(refresh&&document.activeElement!==document.body&&!document.activeElement.closest('#page-'+page)){
  let target=$('page-'+page);target.tabIndex=-1;target.focus({preventScroll:true});target.style.outline='none'
 }
 window.dispatchEvent(new CustomEvent('garden:route',{detail:{page,slug,rest,restore}}));
 if(restore){
  scrollTo(0,y);head();
  const entryAtRender=oldKey;requestAnimationFrame(()=>{if(history.state?.entry===entryAtRender&&active===page){scrollTo({top:y,left:0,behavior:'instant'});head()}})
 }
 if(path.startsWith('book/'))window.Shelf?.open(path.slice(5));
 changing=false;
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
let loc='',storedEntry='',sameBook=false;
function sync(force=false){
 if(!force&&loc===location.href&&storedEntry===history.state?.entry)return;
 if(history.state?.entry===oldKey&&loc.includes('#book/')&&!location.hash.startsWith('#book/')){
  window.Shelf?.dismiss();loc=location.href;storedEntry=oldKey;document.title=window.Shelf?.previousTitle||routeNames[active]+' · 一庭山海';return;
 }
 render(force);loc=location.href;storedEntry=history.state?.entry;
}
function remember(){
 if(!oldKey||history.state?.entry!==oldKey)return;
 const state=history.state||{},reading=window.Shelf?.snapshot();
 const y=location.hash.startsWith('#book/')?(state.returnY??positions.get(oldKey)??scrollY):scrollY;
 positions.set(oldKey,y);
 try{history.replaceState({...state,returnY:y,reading},'',location.href)}catch{}
}
addEventListener('pagehide',remember);
function go(hash,{replace=false}={}){
 let h='#'+clean(hash);menu(false);mix(false);remember();
 if(h.startsWith('#book/')){
  let open=location.hash.startsWith('#book/');let origin=open?history.state?.base:location.hash||'#home';
  if(!open){positions.set(oldKey,scrollY);closeDialogs()}
  history[open?'replaceState':'pushState']({entry:oldKey,base:origin||'#books',returnY:history.state?.returnY??scrollY,reading:history.state?.reading,fromShelf:open?history.state?.fromShelf:true},'',h);
  loc=location.href;storedEntry=oldKey;window.Shelf?.open(h.slice(6));return;
 }
 history[(replace||h===location.hash)?'replaceState':'pushState']({entry:key()},'',h);sync(true);
}
window.Garden={go,notice:pop,mix,reduce:reduced};
addEventListener('scroll',()=>{head();if(oldKey&&!changing&&!document.querySelector('dialog[open]'))positions.set(oldKey,scrollY)},{passive:true});
addEventListener('hashchange',()=>sync());addEventListener('popstate',()=>sync());
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');
 if(!a||e.defaultPrevented||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||a.target==='_blank')return;
 const h=a.getAttribute('href');
 if(h==='#exhibit'){e.preventDefault();const t=$('page-'+active);t.tabIndex=-1;t.focus();t.scrollIntoView();return}
 if(h==='#'||!['book',...chapters,...Object.keys(aliases)].includes(h.slice(1).split('/')[0]))return;
 e.preventDefault();go(h);
});
// Keep a small matching underprint until the full-size chapter image has decoded.
const leadImages={home:$('firstGaze'),time:document.querySelector('.tm-screen .tm-image>img'),visit:document.querySelector('.vg-front-image>img'),elements:document.querySelector('.el-map .el-paint'),books:document.querySelector('.lib-lead img'),listening:document.querySelector('#lib-listen img')};
for(const img of Object.values(leadImages)){
 if(!img)continue;
 const reveal=()=>{const src=img.currentSrc||img.src;
  const done=()=>{if(img.naturalWidth&&(img.currentSrc||img.src)===src)img.setAttribute('data-developed','')};
  if(img.decode)img.decode().then(done,done);else done()
 };
 if(img.complete&&img.naturalWidth)reveal();else img.addEventListener('load',reveal,{once:true})
}
function preparePage(page,priority='auto'){
 const img=leadImages[page];
 if(!(img instanceof HTMLImageElement)||img.complete)return;
 img.fetchPriority=priority;
 if(img.loading==='lazy')img.loading='eager'
}
const connection=navigator.connection,limitData=connection?.saveData||/2g/.test(connection?.effectiveType||'');
if(!limitData&&location.protocol!=='file:'){
 const hint=e=>{const link=e.target.closest?.('a[href^="#"]');if(link)preparePage(link.getAttribute('href').slice(1).split('/')[0])};
 document.addEventListener('pointerover',hint,{passive:true});document.addEventListener('focusin',hint);
 window.addEventListener('load',()=>setTimeout(()=>{if(active==='home'&&!document.hidden)preparePage('time','low')},1250),{once:true})
}
window.addEventListener('garden:route',e=>{
 const {page,slug}=e.detail;
 if(!slug)preparePage(page,'high')
});
sync();
})();
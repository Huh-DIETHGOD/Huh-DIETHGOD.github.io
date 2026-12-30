'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = n => Math.min(1, Math.max(n, 0));
const lerp = (a,b,t) => a + (b-a)*t;
const smooth = n => { const t = clamp(n); return t*t*(3-2*t); };
const two = n => String(n).padStart(2,'0');

$$('[data-text]').forEach(el => el.textContent = profile[el.dataset.text]);
document.title = profile.name+' · Ultimate Tech';
$('#year').textContent = new Date().getFullYear();
$('#email').href = 'mailto:' + profile.email;
document.querySelector(".mail").hidden = !profile.email;
if (profile.github) {
  $('#github').hidden = false;
  $('#github').href = 'https://github.com/' + encodeURIComponent(profile.github);
}
let noticeTimer;
function notify(message) {
  clearTimeout(noticeTimer);
  $('#notice').textContent = message;
  $('#notice').classList.add('visible');
  noticeTimer = setTimeout(()=>$('#notice').classList.remove('visible'),1850);
}
$('#copy-email').onclick = async () => {
  let ok = false;
  try { await navigator.clipboard.writeText(profile.email); ok = true; }
  catch {
    const range = document.createRange();
    range.selectNodeContents($('#email span'));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { ok = document.execCommand('copy'); } catch {}
    if (ok) selection.removeAllRanges();
  }
  notify(ok ? '邮箱已复制' : '已选中邮箱，请手动复制');
};

// 月轮刻度只绘制一次，位置根据封面图片的实际裁剪计算。
const dial = $('#astrolabe');
let marks = '';
for(let i=0; i<180; i++) {
  const size = i % 15 === 0 ? 13 : i % 5 === 0 ? 7 : 3;
  marks += '<path transform="rotate('+i*2+' 250 250)" d="M250 12 v'+size+'"/>';
}
dial.innerHTML = '<g stroke="currentColor" stroke-width=".6"><circle cx="250" cy="250" r="206" opacity=".7"/><circle cx="250" cy="250" r="240" opacity=".55"/><g class="dial">'+marks+'<path stroke="#00ffff" stroke-width="1.6" d="M250 10A240 240 0 0 1 461 136M250 490A240 240 0 0 1 39 364"/><circle cx="39" cy="364" r="4" fill="#00ffff"/><circle cx="461" cy="136" r="4" fill="#00ffff"/></g></g>';

const world = $('.world'), head = $('.head'), sky = $('.sky'), tail = $('.body-art');
const header = $('header'), sections = $$('main section'), nav = $$('nav a');
const leftShade = $('.shade-left'), rightShade = $('.shade-right'), endShade = $('.shade-end');
const fill = $('.track span'), current = $('#current');
let W, H, portrait, tailW, tailH, stops = [], frame = 0, active = -1;
let paused = reduce.matches;
const swimmer = createDragon($('#swimmer'), $('#dragon-head'));
const logoList = $('#logo-list'), choose = $('#choose'), freeze = $('#freeze');
const brandMarks = ["assets/01-horizontal.svg","assets/02-horizontal.svg","assets/03-horizontal.svg","assets/04-horizontal.svg","assets/05-horizontal.svg"];
function selectMark(index){
  const btn = logoList.children[index];
  $('.brand img').src = brandMarks[index];
  $('link[rel=icon]').href = btn.querySelector('img').src;
  Array.from(logoList.children).forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  choose.title = '当前标志 '+btn.textContent;
}
function menu(open){
  logoList.hidden = !open;
  choose.setAttribute('aria-expanded',String(open));
}
choose.hidden = !profile.previewLogos;
choose.onclick = ()=>menu(logoList.hidden);
Array.from(logoList.children).forEach((btn,i)=>btn.onclick=()=>{
  selectMark(i); menu(false); choose.focus({preventScroll:true});
  notify(btn.textContent);
  const url=new URL(location.href);
  url.searchParams.set('logo',i+1);
  try { history.replaceState(null,'',url); } catch {}
});
document.addEventListener('pointerdown',e=>{ if(!e.target.closest('.tools'))menu(false); });
document.addEventListener('focusin',e=>{ if(!e.target.closest('.tools'))menu(false); });
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!logoList.hidden){menu(false);choose.focus({preventScroll:true});}
});
const picked = Number(new URLSearchParams(location.search).get('logo')) || profile.logo;
selectMark((Number.isInteger(picked)&&picked>0&&picked<=5 ? picked : 2)-1);
function measure() {
  W = world.clientWidth;
  H = world.clientHeight;
  portrait = W <= 760;
  stops = sections.map(s=>s.offsetTop);
  stops[3] = Math.max(stops[2]+1, root.scrollHeight - innerHeight);
  // 长卷高度对应后面三个章节。窄屏将画面横向移动，跟随龙身的弯曲。
  tailH = Math.max(H*(portrait ? 2.74 : 3.04), W*1.33);
  tailW = Math.max(W, tailH*.51);
  tail.style.width = tailW + 'px';
  tail.style.height = tailH + 'px';
  {
    const box = $('.panorama');
    const k = Math.max(box.clientWidth/1672,box.clientHeight/941);
    const [ox,oy] = getComputedStyle(head).objectPosition.split(' ').map(x=>parseFloat(x)/100);
    dial.style.width = 500*k+'px';
    dial.style.left = ((box.clientWidth-1672*k)*ox + (503-250)*k)+'px';
    dial.style.top = ((box.clientHeight-941*k)*oy + (209-250)*k)+'px';
  }
  swimmer.resize(W,H,portrait);
  resizeDust();
  renderScroll();
}
function position() {
  const y = Math.max(0,scrollY);
  let i=0;
  while (i<2 && y>=stops[i+1]) i++;
  return i + clamp((y-stops[i]) / (stops[i+1]-stops[i]));
}
function renderScroll() {
  frame = 0;
  const p = position(), index = Math.round(p);
  if(index !== active) {
    active = index;
    current.textContent = two(index+1);
    nav.forEach((a,i)=>i===index ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
  }
  header.classList.toggle('away',scrollY>44);
  fill.style.transform = 'scaleX('+((1+p)*.25)+')';
  const a = clamp(p), b = clamp(p-1), c = clamp(p-2);
  const fadeIn = smooth((a-.05)/.79);
  sky.style.opacity = 1-smooth((a-.08)/.85);
  sky.style.maskImage = a===0 ? 'none' : 'linear-gradient(black 79%, rgba(0,0,0,'+(1-smooth(a/.12))+'))';
  const shift = reduce.matches ? a : a*.59;
  sky.style.transform = 'translate3d(0,'+(-shift*H)+'px,0)';
  const sideA = smooth((a-.23)/.67)*(1-smooth((b-.07)/.79));
  const sideB = smooth((b-.07)/.79)*(1-smooth((c-.1)/.84));
  leftShade.style.opacity = sideB;
  rightShade.style.opacity = sideA;
  endShade.style.opacity = smooth((c-.1)/.84);
  tail.style.opacity = fadeIn;
  const y1 = Math.min(0,H*.48-tailH*.165), y2 = H*.5-tailH*.498;
  const y = lerp(lerp(lerp(H*.70,y1,a),y2,b),H-tailH,c);
  const focus = [.19,.80,.51];
  let x = lerp(lerp(focus[0],focus[1],smooth(b)),focus[2],smooth(c));
  if (reduce.matches) x = .5;
  tail.style.transform = 'translate3d('+((W-tailW)*x)+'px,'+y+'px,0)';
  dustOffset = p;
  swimmer.move(p);
  if (paused) drawDust(0);
}
function queueScroll() { if(!frame) frame=requestAnimationFrame(renderScroll); }

// 轻微浮动的墨尘，不拦截点击或滑动。
const dust = $('#embers'), ctx = dust.getContext('2d');
let dustOffset = 0, dustFrame = 0, dustTime = 0, cursorX = 0, cursorY = 0;
const seeds = Array.from({length:125},(_,i)=>({
  x: ((i*317)%127)/127, y: ((i*71)%131)/131,
  r: .32+(i*73%17)/17, phase:i*1.71
}));
function resizeDust(){
  const scale = Math.min(devicePixelRatio || 1,2);
  dust.width = Math.floor(W*scale); dust.height = Math.floor(H*scale);
  ctx.setTransform(scale,0,0,scale,0,0);
}
function drawDust(t) {
  ctx.clearRect(0,0,W,H);
  for(let i=0;i<(portrait ? 48 : seeds.length);i++){
    const dot = seeds[i];
    const x = dot.x*W + Math.cos(t*.00023+dot.phase)*16 + cursorX*dot.r*14;
    const y = ((dot.y*H - ((t*.008+dustOffset*100)*dot.r)%(H+40) + H+40)%(H+40)) - 20 + cursorY*dot.r*10;
    ctx.globalAlpha = (.45+.27*Math.sin(dot.phase+t*.0009))*dot.r*.87;
    ctx.fillStyle = i%3===0 ? '#00ffff' : '#f1f7ff';
    ctx.beginPath(); ctx.arc(x,y,dot.r,0,Math.PI*2); ctx.fill();
  }
  ctx.globalAlpha=1;
}
function animateDust(t) {
  if(t-dustTime > 40) { drawDust(t); dustTime=t; }
  dustFrame = requestAnimationFrame(animateDust);
}
function motion(){
  cancelAnimationFrame(dustFrame);
  swimmer.pause(paused || document.hidden || modal.open);
  root.classList.toggle('paused',paused);
  freeze.title = paused ? '继续游动' : '暂停游动';
  freeze.setAttribute('aria-label',freeze.title);
  freeze.setAttribute('aria-pressed',String(paused));
  freeze.querySelector('path').setAttribute('d',paused?'M5 2l12 8-12 8z':'M5 3h3v14H5zM12 3h3v14h-3z');
  if (!paused && !document.hidden) dustFrame = requestAnimationFrame(animateDust);
  else drawDust(0);
}
freeze.onclick = ()=>{ paused=!paused; motion(); };
addEventListener('pointermove',e=>{
  if(!reduce.matches && e.pointerType==='mouse'){
    cursorX=e.clientX/W-.5; cursorY=e.clientY/H-.5;
  }
},{passive:true});
addEventListener('scroll',queueScroll,{passive:true});
addEventListener('resize',measure);
addEventListener('pageshow',measure);
reduce.addEventListener('change',()=>{ paused=reduce.matches;motion();queueScroll(); });
document.addEventListener('visibilitychange',motion);



const modal=$('dialog');
function cover(canvas,i){
  const g=canvas.getContext('2d');
  g.fillStyle='#08191f';g.fillRect(0,0,900,360);
  g.strokeStyle='#1c343b';g.lineWidth=1;
  for(let x=0;x<900;x+=36){g.beginPath();g.moveTo(x,0);g.lineTo(x,360);g.stroke()}
  for(let y=0;y<360;y+=36){g.beginPath();g.moveTo(0,y);g.lineTo(900,y);g.stroke()}
  if(i===0){
    g.strokeStyle='#619291';g.lineWidth=1.4;
    for(let j=0;j<38;j++){
      g.beginPath();
      for(let k=0;k<=200;k++){
        const a=k*Math.PI/100,r=(15+j*12)*(1+.19*Math.sin(3*a)+.07*Math.sin(7*a+j*.11));
        g.lineTo(400+r*Math.cos(a)*1.7,140+r*Math.sin(a));
      }g.stroke()
    }
    g.strokeStyle='#00ffff';g.lineWidth=6;g.setLineDash([13,10]);g.beginPath();g.moveTo(210,255);g.lineTo(357,155);g.lineTo(512,205);g.lineTo(676,82);g.stroke();g.setLineDash([]);
    for(const [x,y] of [[210,255],[676,82]]){g.beginPath();g.arc(x,y,18,0,Math.PI*2);g.fill();g.stroke()}
  }else{
    g.translate(450,156);g.strokeStyle='#4f8388';g.lineWidth=2;
    for(const r of [80,123]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
    g.fillStyle='#e3f7fa';g.fill(new Path2D('M0 -115 Q12 -108 13 -31 L130 46 130 63 13 28 9 76 48 101 48 111 0 98 -48 111 -48 101 -9 76 -13 28 -130 63 -130 46 -13 -31 Q-12 -108 0 -115'));
    for(let k=0;k<24;k++){g.fillStyle=k<16?'#00ffff':'#405963';g.fillRect(-240+k*20,151,15,10)}
  }
}
profile.projects.forEach((p,i)=>{
  const btn=document.createElement('button');
  btn.className='work';btn.type='button';btn.setAttribute('aria-haspopup','dialog');
  btn.innerHTML='<canvas width="900" height="360" aria-hidden="true"></canvas><span><strong></strong><small></small></span><svg class="icon"><use href="#diagonal"/></svg>';
  btn.querySelector('strong').textContent=p.title;
  btn.querySelector('small').textContent=p.type;
  cover(btn.querySelector('canvas'),i);
  btn.onclick=()=>{
    $('.piece-index').textContent=two(i+1);
    $('#piece-title').textContent=p.title;
    $('#piece-info').textContent=p.note;
    const art=$('#piece');art.width=900;art.height=360;cover(art,i);
    modal.showModal();motion();
  };
  $('.works').append(btn);
});
$('.dismiss').onclick=()=>modal.close();
modal.addEventListener('click',e=>{
  const b=modal.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close();
});
modal.addEventListener('close',motion);
measure();
motion();



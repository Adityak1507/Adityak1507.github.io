/* Memory lane: renders the dated stops and draws the road as you scroll. Needs data.js. */
{
const {MON,esc,fd,days,P,STOPS}=window.AK,$=s=>document.querySelector(s);
const WID={1:'66%',2:'52%',3:'47%',6:'35%'};
const ROT=[-3,2.4,-1.6,3,-2.2,1.4];
const pol=(id,i)=>{const p=P[id];return `<button class="pol" type="button" data-id="${id}" style="--r:${ROT[i%ROT.length]}deg;--ar:${p.w}/${p.h}" aria-label="${esc(p.place)}${p.date?', '+fd(p.date):''}. Open postcard"><span class="ph"><img src="img/${id}-s.webp" alt="${esc(p.alt)}" loading="lazy" width="${p.w*100}" height="${p.h*100}"></span><span class="cap">${esc(p.place)}${p.date?`<small>${fd(p.date)}${p.time?', '+esc(p.time):''}</small>`:''}</span></button>`;};
const stopsEl=$('#stops');
stopsEl.innerHTML=STOPS.map((s,i)=>`<article class="stop ${i%2?'r':'l'}"><div class="cl" style="--w:${WID[s.ids.length]||'40%'}">${s.ids.map((id,k)=>pol(id,i+k)).join('')}</div><div class="txt"><p class="when">${s.date?fd(s.date):'Undated'}</p><h3>${esc(s.title)}</h3>${s.where?`<p class="where">${esc(s.where)}</p>`:''}<p class="about">${esc(s.about)}</p></div></article>`).join('');

/* The road */
const lane=$('#lanebox'),svg=$('#road'),base=$('#rbase'),done=$('#rdone'),dash=$('#rdash'),pinsG=$('#pins'),me=$('#me'),here=$('#here');
const stopEls=[...stopsEl.children];
let pins=[],len=0,H=0,mobile=false,gaps=[];
const gapText=(a,b)=>{if(!a||!b)return 'Undated';const d=days(a,b);if(d<14)return `${d} days later`;if(d<63)return `${Math.round(d/7)} weeks later`;if(d<365)return `${Math.floor(d/30.44)} months later`;const y=Math.floor(d/365.25),m=Math.floor((d-y*365.25)/30.44);return `${y} year${y>1?'s':''}${m?`, ${m} month${m>1?'s':''}`:''} later`;};
function build(){
  const W=lane.clientWidth;H=lane.clientHeight;mobile=W<800;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const lt=lane.getBoundingClientRect().top;
  pins=stopEls.map((el,i)=>{const w=el.querySelector('.when').getBoundingClientRect();return {x:mobile?(i%2?24:16):W/2+(i%2?-58:58),y:w.top-lt+w.height/2};});
  const pts=[{x:pins[0].x,y:0},...pins,{x:pins[pins.length-1].x,y:H}];
  let d=`M${pts[0].x},0`;
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],m=(b.y-a.y)/2;d+=` C${a.x},${a.y+m} ${b.x},${b.y-m} ${b.x},${b.y}`;}
  [base,done,dash].forEach(p=>p.setAttribute('d',d));
  len=done.getTotalLength();done.style.strokeDasharray=len;
  pinsG.innerHTML=pins.map(p=>`<circle class="pin" r="11" cx="${p.x}" cy="${p.y}"/>`).join('');
  gaps.forEach(g=>g.remove());
  gaps=pins.slice(1).map((p,i)=>{const a=pins[i],g=document.createElement('span');g.className='gap';g.textContent=gapText(STOPS[i].date,STOPS[i+1].date);g.style.left=(mobile?(a.x+p.x)/2:W/2)+'px';g.style.top=((a.y+p.y)/2)+'px';lane.appendChild(g);return g;});
  update();
}
function update(){
  if(!len)return;
  const r=lane.getBoundingClientRect();
  const y=Math.min(Math.max(innerHeight*0.55-r.top,0),H);
  let lo=0,hi=len;
  for(let k=0;k<22;k++){const m=(lo+hi)/2;if(done.getPointAtLength(m).y<y)lo=m;else hi=m;}
  const pt=done.getPointAtLength(lo),a=done.getPointAtLength(Math.max(0,lo-3)),b=done.getPointAtLength(Math.min(len,lo+3));
  const ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI-90;
  done.style.strokeDashoffset=len-lo;
  me.setAttribute('transform',`translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
  let cur=-1;const pinEls=pinsG.children;
  pins.forEach((p,i)=>{const on=p.y<=y+4;stopEls[i].classList.toggle('on',on);if(pinEls[i])pinEls[i].classList.toggle('on',on);if(on)cur=i;});
  const s=STOPS[cur];
  here.textContent=cur<0?'Start':(s.date?`${MON[+s.date.split('-')[1]-1]} ${s.date.slice(0,4)}`:'Undated');
  const right=pt.x<lane.clientWidth/2;here.style.transform=right?'translate(0,-50%)':'translate(-100%,-50%)';here.style.left=(right?pt.x+20:pt.x-20)+'px';here.style.top=pt.y+'px';
}
let ticking=false;
addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{ticking=false;update();});}},{passive:true});
const laneRO=new ResizeObserver(()=>build());laneRO.observe(lane);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(build);
lane.classList.add('live');
build();

}

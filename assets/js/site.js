/* Shared behaviour for every page: typed titles, the postcard lightbox,
   photo save guard and the copy-email button. Needs data.js first. */
{
const AK=window.AK,$=s=>document.querySelector(s);
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Phones: scroll the page menu so the current page is in view */
{const nv=document.querySelector('.nav nav'),a=nv&&nv.querySelector('[aria-current]');if(a&&nv.scrollWidth>nv.clientWidth)nv.scrollLeft=a.offsetLeft-(nv.clientWidth-a.offsetWidth)/2;}

/* Page titles type themselves out */
document.querySelectorAll('h1[data-type]').forEach(h=>{
  if(reduce)return;
  const text=h.textContent.trim();
  h.style.minHeight=h.offsetHeight+'px';
  h.setAttribute('aria-label',text);
  const out=document.createElement('span');out.setAttribute('aria-hidden','true');
  const caret=document.createElement('i');caret.className='caret';caret.setAttribute('aria-hidden','true');
  h.replaceChildren(out,caret);
  let i=0;
  const step=()=>{out.textContent=text.slice(0,++i);if(i<text.length)setTimeout(step,34+Math.random()*44);else setTimeout(()=>{caret.remove();h.style.minHeight='';},1100);};
  setTimeout(step,260);
});

/* Postcard lightbox: any .pol[data-id] opens it */
document.body.insertAdjacentHTML('beforeend',"<div class=\"lb\" id=\"lb\" role=\"dialog\" aria-modal=\"true\" aria-label=\"Postcard\" hidden>\n  <div class=\"lbin\">\n    <div class=\"card\" id=\"card\" tabindex=\"0\" role=\"button\" aria-label=\"Turn the postcard over\">\n      <div class=\"face front\"><img id=\"limg\" alt=\"\"><span class=\"ft\" id=\"ft\"></span></div>\n      <div class=\"face back\"><div class=\"bin\">\n        <p class=\"pc\">Postcard</p>\n        <div class=\"msg\"><p id=\"note\"></p><p class=\"sig\">Aditya</p></div>\n        <div class=\"dest\">\n          <div class=\"stamp\"><img id=\"simg\" alt=\"\"></div>\n          <svg class=\"pm\" viewBox=\"0 0 120 120\" aria-hidden=\"true\"><defs><path id=\"ring\" d=\"M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0\"/></defs><circle cx=\"60\" cy=\"60\" r=\"56\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\"/><circle cx=\"60\" cy=\"60\" r=\"33\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"/><text><textPath href=\"#ring\" id=\"pmt\" textLength=\"268\" lengthAdjust=\"spacing\"></textPath></text><text x=\"60\" y=\"57\" text-anchor=\"middle\" id=\"pmd1\" style=\"font-size:13px\"></text><text x=\"60\" y=\"73\" text-anchor=\"middle\" id=\"pmd2\" style=\"font-size:13px\"></text></svg>\n          <p class=\"ln\" id=\"lplace\"><span>Place</span><b id=\"bplace\"></b></p>\n          <p class=\"ln\" id=\"ldate\"><span>Date</span><b id=\"bdate\"></b></p>\n          <p class=\"ln\" id=\"ltime\"><span>Time</span><b id=\"btime\"></b></p>\n        </div>\n      </div></div>\n    </div>\n    <div class=\"lbbar\">\n      <button class=\"btn\" id=\"prev\" type=\"button\">Previous</button>\n      <button class=\"btn solid\" id=\"flip\" type=\"button\">Turn over</button>\n      <button class=\"btn\" id=\"next\" type=\"button\">Next</button>\n      <span class=\"n\" id=\"count\"></span>\n      <button class=\"btn\" id=\"close\" type=\"button\">Close</button>\n    </div>\n  </div>\n</div>");
const {MON,P,ORDER,fd}=AK;
const lb=$('#lb'),card=$('#card');
let cur=0,opener=null;
function show(i){
  cur=(i+ORDER.length)%ORDER.length;const id=ORDER[cur],p=P[id];
  card.classList.remove('flipped');card.classList.toggle('tall',p.h>p.w);card.style.setProperty('--k',(p.w/p.h).toFixed(4));
  $('#limg').src=`img/${id}-l.webp`;$('#limg').alt=p.alt;$('#ft').textContent=p.place;
  $('#simg').src=`img/${id}-s.webp`;$('#note').textContent=p.note;
  $('#bplace').textContent=p.place;
  $('#bdate').textContent=fd(p.date);$('#ldate').hidden=!p.date;
  $('#btime').textContent=p.time||'';$('#ltime').hidden=!p.time;
  const unit=`${p.pm} \u2605 `;$('#pmt').textContent=unit.repeat(Math.max(1,Math.floor(36/unit.length)));
  if(p.date){const [y,m,d]=p.date.split('-');$('#pmd1').textContent=`${d} ${MON[+m-1].toUpperCase()}`;$('#pmd2').textContent=y;}else{$('#pmd1').textContent='\u2605';$('#pmd2').textContent='';}
  $('#count').textContent=`${cur+1} of ${ORDER.length}`;
  $('#flip').textContent='Turn over';
}
function openBox(id,from){opener=from;show(ORDER.indexOf(id));lb.hidden=false;document.body.style.overflow='hidden';card.focus();}
function closeBox(){lb.hidden=true;document.body.style.overflow='';if(opener)opener.focus();}
function flip(){const f=card.classList.toggle('flipped');$('#flip').textContent=f?'Show the photo':'Turn over';}
document.addEventListener('click',e=>{const b=e.target.closest('.pol[data-id]');if(b)openBox(b.dataset.id,b);});
card.addEventListener('click',flip);
$('#flip').addEventListener('click',flip);
$('#prev').addEventListener('click',()=>show(cur-1));
$('#next').addEventListener('click',()=>show(cur+1));
$('#close').addEventListener('click',closeBox);
lb.addEventListener('click',e=>{if(e.target===lb)closeBox();});
document.addEventListener('keydown',e=>{
  if(lb.hidden)return;
  if(e.key==='Escape')closeBox();
  else if(e.key==='ArrowLeft')show(cur-1);
  else if(e.key==='ArrowRight')show(cur+1);
  else if((e.key==='Enter'||e.key===' ')&&document.activeElement===card){e.preventDefault();flip();}
  else if(e.key==='Tab'){const f=[card,...lb.querySelectorAll('button')];const a=f.indexOf(document.activeElement);if(e.shiftKey&&a<=0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&a===f.length-1){e.preventDefault();f[0].focus();}}
});

/* Photos: no right-click save or drag-out */
document.addEventListener('contextmenu',e=>{if(e.target.closest('img'))e.preventDefault();});
document.addEventListener('dragstart',e=>{if(e.target.closest('img'))e.preventDefault();});

/* Copy email (contact page) */
const copy=$('#copy');
if(copy)copy.addEventListener('click',async()=>{const out=$('#copied');try{await navigator.clipboard.writeText('adityaakakade@gmail.com');out.textContent='Copied to your clipboard.';}catch(err){out.textContent='Copying is blocked here. Select the address above instead.';}});
}

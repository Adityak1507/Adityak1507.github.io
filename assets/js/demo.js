/* Inference gateway walk-through on the projects page. */
{
const $=s=>document.querySelector(s);
/* Gateway demo */
const demo=$('#demo'),log=$('#log'),down=$('#down');
const NEW=['req','on','','A new prompt arrives.'];
const SC={
  repeat:()=>[['req','on','','A prompt arrives that was sent before.'],['exact','end','hit','Its SHA-256 key is already in Redis, so the stored answer goes straight back. No model runs.']],
  para:()=>[['req','on','','A prompt arrives that asks the same thing as an earlier one, in different words.'],['exact','miss','miss','No exact key match in Redis.'],['sem','end','hit','Its BGE-small embedding sits close to a cached answer and the calibrated hit probability clears the bar, so the semantic cache answers.']],
  easy:()=>[NEW,['exact','miss','miss','No exact match in Redis.'],['sem','miss','miss','Nothing close enough in the semantic cache.'],['router','on','','The LinUCB router scores each replica on expected cost, quality and latency for this kind of prompt.'],['small','end','picked','A small model is good enough here, so it gets the request and GPU time stays low.']],
  hard:()=>{const s=[NEW,['exact','miss','miss','No exact match in Redis.'],['sem','miss','miss','Nothing close enough in the semantic cache.'],['router','on','','The router expects a small model to fail this one and favours quality.']];
    if(down.checked)s.push(['large','x','breaker open','The large replica keeps failing, so its circuit breaker is open and it is skipped.'],['med','end','picked','The router falls back to the medium replica.']);
    else s.push(['large','end','picked','The large replica gets the request.']);return s;}
};
let timers=[];
function run(name,anim){
  timers.forEach(clearTimeout);timers=[];
  demo.querySelectorAll('[data-sc]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sc===name)));
  const steps=SC[name]();const els=demo.querySelectorAll('[data-s]');
  els.forEach(el=>{el.dataset.st='';el.querySelector('em').textContent='';});log.innerHTML='';
  const apply=k=>{const [s,st,badge,msg]=steps[k];const el=demo.querySelector(`[data-s="${s}"]`);el.dataset.st=st;el.querySelector('em').textContent=badge;const p=document.createElement('p');p.textContent=msg;log.appendChild(p);
    if(k===steps.length-1)els.forEach(x=>{if(!x.dataset.st)x.dataset.st='off';});};
  const still=!anim||matchMedia('(prefers-reduced-motion:reduce)').matches;
  steps.forEach((_,k)=>{if(still)apply(k);else timers.push(setTimeout(()=>apply(k),k*650));});
}
demo.querySelector('.ctl').addEventListener('click',e=>{const b=e.target.closest('[data-sc]');if(b)run(b.dataset.sc,true);});
down.addEventListener('change',()=>run('hard',true));
run('para',false);

}

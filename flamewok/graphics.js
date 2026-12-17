'use strict';
const $=sel=>document.querySelector(sel);
const num=n=>n.toLocaleString('en-US');
const sign=n=>n>0?'+'+n:String(n).replace('-','−');
const asset=path=>window.packedAssets?.[path]||path;
const art=(id,cls='',ext='png')=>`<img class="${cls}" alt="" draggable="false" src="${asset('art/'+id+'.'+ext)}">`;
const toolArt=(id,cls='')=>art('app_'+G.gear[id].file,cls);
const foodArt=(id,cls='')=>art('ing_'+(G.food[id].file||id),cls);
const dishArt=r=>art('dish'+r,'dish','webp');
const face=(s,happy=false)=>art('cust_'+G.person(s)[0]+(happy?'_happy':'_idle'),'face');
const icons={
  coin:'<circle cx="16" cy="16" r="14" fill="#ffb31b" stroke="#753807" stroke-width="2"/><circle cx="16" cy="15" r="11" fill="#ffde4e" stroke="#fff3a2"/><circle cx="16" cy="15.5" r="8" fill="#ffad13" stroke="#dd7210"/><path fill="#ffef8c" d="m16 8 6 7-6 8-6-8Z"/>',
  star:'<path fill="#ffc024" stroke="#a44b17" stroke-width="1.5" d="m16 1 5 9 10 2-7 8 1 10-9-4-9 4 1-10-7-8 10-2Z"/><path fill="#ffe781" d="M16 5v12L6 14l7-2Z"/>',
  bowl:'<path fill="#fff7db" stroke="#693520" stroke-width="1.4" d="M4 15Q4 10 8 10Q10 6 13 7Q17 3 21 8Q27 8 28 15Z"/><path d="M2 15h28Q28 25 20 26v2h-8v-2Q4 25 2 15" fill="#d94027" stroke="#672719" stroke-width="1.6"/><path d="M5 18h22" stroke="#ffbf43" stroke-width="2"/>',
  heart:'<path fill="#ed5544" stroke="#9f3225" stroke-width="1.5" d="M16 29C-15 9 10-4 16 9 22-4 47 9 16 29Z"/><path d="M6 13q0-4 4-4" stroke="white" stroke-width="2.5" stroke-linecap="round"/>',
  menu:'<path stroke="currentColor" stroke-width="4" stroke-linecap="round" d="M5 8H27M5 16H27M5 24H27"/>',
  close:'<path stroke="currentColor" stroke-width="4" stroke-linecap="round" d="m7 7 18 18M7 25 25 7"/>',
  refresh:'<g stroke="currentColor" fill="none" stroke-width="3" stroke-linecap="round"><path d="M27 13A11 11 0 0 0 6 10m-1-6v8h8M5 19a11 11 0 0 0 21 3m1 6v-8h-8"/></g>',
  book:'<g fill="#ffcc71" stroke="#542916" stroke-width="1.6" stroke-linejoin="round"><path d="M16 7Q7 3 1 7v21q6-3 15 0 9-3 15 0V7q-6-4-15 0"/><path fill="#fff3c4" d="M16 6Q9 2 3 4v20q7-1 13 3 6-4 13-3V4q-7-2-13 2Z"/><path d="M16 6v21m-10-16 7 1m-7 3 7 1m6-4 7-1m-7 5 7-1"/></g>',
  flame:'<path d="M14 1C18 10 4 11 5 21 6 33 24 34 28 22 30 16 26 11 24 10 25 15 22 16 22 16 23 7 16 2 14 1Z" stroke="#9c280a" stroke-width="1.8" fill="#ffb116"/><path d="M14 29C5 24 15 18 16 13 22 18 25 25 18 29Z" fill="#fff8ae"/>',
  dish:'<g fill="#fff9dd" stroke="#185751" stroke-width="1.2"><circle cx="16" cy="6" r="3"/><path d="M3 22a13 13 0 0 1 26 0Z"/><path d="M1 23h30l-4 5H5Z"/></g><path d="M7 19Q9 13 14 13" stroke="#e4b869" stroke-width="2.5" fill="none"/>',
  arrow:'<path d="m11 6 10 10-10 10" stroke-width="4" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" fill="none"/>',
  info:'<circle cx="16" cy="16" r="13" fill="none" stroke-width="2" stroke="currentColor"/><path d="M16 14v9m0-15v1" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>',
  cards:'<g stroke="#693622" fill="#ffc465" stroke-width="1.5"><rect x="3" y="5" width="17" height="23" rx="3" transform="rotate(-12 12 16)"/><rect x="11" y="4" width="17" height="23" rx="3" fill="#ffedc1" transform="rotate(10 20 15)"/></g><path fill="#bc4730" d="m20 9 4 6-5 6-4-6Z"/>',
  spark:'<path fill="#ffdf73" d="M14 1q2 14 13 16Q16 19 14 31 12 19 1 17 12 15 14 1M26 0q0 5 6 6-5 1-6 6-1-5-6-6 6-1 6-6Z"/>'
};
const icon=id=>`<svg class="ico ${id}" viewBox="0 0 32 32" aria-hidden="true">${icons[id]}</svg>`;
const cash=n=>`<span class="cash">${icon('coin')}${n}</span>`;
const badge=n=>`<span class="cash">${icon('star')}${n}</span>`;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function resize() {
  const screen=$('#screen');
  const scale=Math.min(screen.clientWidth/390,screen.clientHeight/704,1.65);
  document.documentElement.style.fontSize=scale+'px';
  $('#game').style.height=Math.min(895,screen.clientHeight/scale)+'rem';
  $('#game').classList.toggle('short',screen.clientHeight/scale<770);
}
resize(); window.addEventListener('resize',resize);
// Finite bursts use game-space coordinates. No canvas work while idle.
const effects=(()=>{
  const canvas=$('#fx'),ctx=canvas.getContext('2d');
  let particles=[],running=false,prev=0;
  function frame(t) {
    const dt=Math.min(32,t-prev)/1000;prev=t;
    ctx.clearRect(0,0,390,900);
    for(const p of particles) {
      p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=p.g*dt;p.age+=dt;
      const f=Math.max(0,1-p.age/p.life);
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a+p.age*p.spin);
      ctx.globalAlpha=Math.min(1,f*2.5); ctx.fillStyle=p.color;
      if(p.fire) {
        ctx.globalCompositeOperation='lighter';
        ctx.beginPath();ctx.ellipse(0,0,p.size*f,p.size*1.9*f,0,0,2*Math.PI);ctx.fill();
      } else ctx.fillRect(-p.size/2,-p.size,p.size,p.size*1.7);
      ctx.restore();
    }
    particles=particles.filter(p=>p.age<p.life);
    if(particles.length) requestAnimationFrame(frame);
    else {ctx.clearRect(0,0,390,900);running=false;}
  }
  function burst(el,mode='spark') {
    if(!el||profile.calm)return;
    const b=el.getBoundingClientRect(),r=$('#game').getBoundingClientRect(),k=390/r.width;
    const party=mode==='party', fire=mode==='fire',n=party?98:fire?62:20;
    for(let i=0;i<n;i++) {
      const range=()=>Math.random()-0.5;
      const x=(b.x+b.width/2-r.x)*k,y=(b.y+b.height/2-r.y)*k;
      particles.push({x:party?195+range()*400:x+(fire?(i%2?1:-1)*83+range()*64:0),
        y:party?-10+range()*125:y+(fire?47:0),fire,
        dx:range()*(fire?80:220),dy:party?Math.random()*160:-(fire?150:50)-Math.random()*260,
        size:fire?2+Math.random()*7:2+Math.random()*4,age:0,spin:range()*(fire?1:20),a:range(),
        life:party?2:fire?.23+Math.random()*.43:.64,g:party?520:fire?190:650,
        color:(party?['#ffe875','#ff7956','#7aebcf','#fff7a4']:['#ffd45d','#ff6722','#ffa42a'])[i%(party?4:3)]});
    }
    if(!running) {
      canvas.width=780;canvas.height=Math.round(r.height*k*2);ctx.scale(2,2);
      running=true;prev=performance.now();requestAnimationFrame(frame);
    }
  }
  return burst;
})();

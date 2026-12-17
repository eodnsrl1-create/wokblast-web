'use strict';
const saveKey='flamewok.v1';
const defaults={high:[0,0,0],clear:[false,false,false],unlocked:0,stars:0,skins:[0],skin:0,album:[],
  sound:true,music:false,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,vibrate:true};
let saveOK=true, prior=null;
try {prior=JSON.parse(localStorage.getItem(saveKey));} catch {saveOK=false;}
let profile={...defaults,...prior?.profile},state=prior?.state||G.start(0);
let busy=false,opened='',toastTimer;
const emptyShop=()=>({tab:'tools',from:-1,offer:-1,draft:-1});
let storeChoice=emptyShop();
function save() {
  try {localStorage.setItem(saveKey,JSON.stringify({profile,state}));saveOK=true;}
  catch {saveOK=false;}
}
function settings() {
  SFX.set(profile.sound,profile.music);
  $('#game').classList.toggle('calm',profile.calm);
  $('#game').dataset.skin=profile.skin;
}
function feedback(ms=12) {
  if(profile.vibrate && navigator.vibrate) navigator.vibrate(ms);
}
function toast(str,ms=1600) {
  clearTimeout(toastTimer);
  $('#toast').textContent=str;$('#toast').classList.add('up');
  toastTimer=setTimeout(()=>$('#toast').classList.remove('up'),ms);
}
function hide() {
  opened='';$('#modal').replaceChildren();$('#stage').inert=false;
}
function open(key,i) {
  if(key==='restart') i=state.stage;
  const [title,body]=panel(state,key,i);
  opened=key;
  $('#stage').inert=true;
  $('#modal').innerHTML=`<div class="panel" role="dialog" aria-modal="true" aria-label="${title}">
    <div class="between">${title}${action('close',icon('close'),'round','aria-label="닫기"')}</div>
    <div class="inside">${body}</div></div>`;
}
function render() {
  const s=state,c=storeChoice;
  document.documentElement.style.setProperty('--street',`url("${asset('art/market'+s.stage+'.webp')}")`);
  $('#stage').innerHTML=s.phase==='play'?kitchen(s):s.phase==='shop'?shop(s):ending(s);
  if(s.phase==='play') updateKitchen(s);
  else if(s.phase==='shop') {
    document.querySelectorAll('.cell').forEach((el,i)=>{
      el.classList.toggle('mark',c.from===i);
      el.classList.toggle('free',c.offer>=0&&!s.grid[i]);
      el.classList.toggle('best',c.offer>=0&&s.offer[c.offer]==='chop'&&el.classList.contains('echo')&&!s.grid[i]);
    });
  }
}
function settle(d) {
  const s=state;
  if(!d.burnt&&!profile.album.includes(d.r)) profile.album.push(d.r);
  if(d.show) profile.stars++;
  if(s.phase==='shop'||s.phase==='win') profile.stars+=s.guest===4?4:1;
  if(s.phase==='win') {
    profile.clear[s.stage]=true;
    profile.unlocked=Math.min(2,Math.max(profile.unlocked,s.stage+1));
  }
  if(s.phase==='win'||s.phase==='lose')
    profile.high[s.stage]=Math.max(profile.high[s.stage],s.total);
  save();
}
async function animateServing(d) {
  busy=true;
  settle(d);
  const scene=$('.showcase'),happy=state.phase==='win'||state.phase==='shop';
  $('.scene .wok').style.visibility='hidden';
  if(!d.burnt) {
    const steps=[['기본점',d.base],[G.recipes[d.r][0],Math.round(d.base*G.recipes[d.r][3])],
      [d.show?'불쇼 ×1.8':'화력 ×'+d.hot,d.before]];
    for(const [label,points] of steps) {
      scene.innerHTML=`<span><small>${label}</small>${num(points)}</span>`;
      await wait(145);
    }
    for(const [k,step] of d.chain.entries()) {
      const el=$(`.cell[data-i="${step.i}"]`);
      el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');
      effects(el);SFX.play('chain',k);
      scene.innerHTML=`<span><small>${step.again?'한 번 더! ':''}${step.text}</small>${num(step.points)}</span>`;
      await wait(120);
    }
    if(happy) $('.clientpic').innerHTML=face(state,true);
    effects(scene);SFX.play('serve');feedback([15,25,30]);
  } else {
    SFX.play('burn');feedback(72);scene.classList.add('charred');
  }
  const call=d.burnt?'탄 요리 · 기본점 절반':d.show?'불쇼 성공!':d.heat>=90?'극한의 불맛!':happy?'손님 만족!':'서빙 완료';
  scene.innerHTML=`<span>${dishArt(d.r)}<small>${call}</small>+${num(d.points)}</span>`;
  $('.target').classList.toggle('compact',state.score>=1000);
  $('.target').innerHTML=`${num(state.score)} <i>/ ${num(G.target(state))}</i>`;
  $('.track i').style.width=Math.min(100,state.score/G.target(state)*100)+'%';
  $('.calc').innerHTML=`<span>${d.burnt?'불을 낮추고 다시 도전!':G.recipes[d.r][0]+' · '+d.chain.length+'연쇄'}</span>
    ${d.reward?cash('+'+d.reward):'남은 목표 '+num(Math.max(0,G.target(state)-state.score))+'점'}`;
  await wait(d.burnt?980:760);
  storeChoice=emptyShop();render();
  if(state.phase==='win') {
    SFX.play(state.stage===2?'grand':'win');effects($('.finalArt'),'party');
  } else if(state.phase==='lose') SFX.play('lose');
  else if(happy) SFX.play('coins');
  else if(state.turn===3) toast('마지막 그릇이에요',1100);
}
async function fire() {
  const s=state;
  busy=true;
  const result=G.toss(s);
  if(typeof result==='object') return animateServing(result);
  save();updateKitchen(s);
  SFX.play(result==='shield'?'shield':s.heat>=70?'blaze':'toss');
  feedback(18);
  effects($('.scene .wok'),'fire');
  document.querySelectorAll('.slot.loaded').forEach(el=>el.classList.add('flip'));
  if(result==='shield') toast('찜기 방어! 화력 95%로 복구');
  await wait(295);
}
function choose(i) {
  const s=state;
  if(s.tosses) return toast('볶기 시작한 재료는 바꿀 수 없어요.');
  if(s.pick.includes(i)) {s.pick.splice(s.pick.indexOf(i),1);SFX.play('deselect');}
  else if(s.pick.length<3) {s.pick.push(i);SFX.play('select',s.pick.length);}
  else return toast('최대 3장! 고른 재료를 눌러 빼세요.');
  updateKitchen(s);save();
}
function shopAction(act,i) {
  const c=storeChoice,s=state;
  switch(act) {
    case 'tools':case 'produce':storeChoice={...emptyShop(),tab:act};break;
    case 'roll':
      if(!G.reroll(s)) return;
      SFX.play('reroll');storeChoice={...emptyShop(),tab:c.tab};break;
    case 'offer':
      c.from=-1;c.offer=c.offer===i?-1:i;
      if(s.coins<G.gear[s.offer[i]].cost) toast('코인이 부족해요.');
      break;
    case 'cancel': c.from=c.offer=-1;break;
    case 'cell':
      if(c.offer>=0) {
        if(s.grid[i]) return toast('빈칸에 놓아 주세요.');
        if(!G.buy(s,c.offer,i)) return toast('코인이 부족해요.');
        c.offer=-1;SFX.play('buy');feedback(15);
      } else if(c.from>=0) {
        G.swap(s,c.from,i);c.from=-1;SFX.play('place');
      } else if(s.grid[i]) c.from=i;
      else return toast('상점에서 놓을 기구를 먼저 고르세요.');
      break;
    case 'draft':c.draft=c.draft===i?-1:i;break;
    case 'exchange':
      if(G.trade(s,c.draft,i)) {SFX.play('buy');toast('재료 교환 완료!');c.draft=-1;}
      break;
    case 'next':
      if(s.guest===0&&!s.grid.includes('chop')&&s.offer.includes('chop')&&s.coins>=6) {
        opened='skip';$('#stage').inert=true;
        $('#modal').innerHTML=`<div class="panel"><div class="between">상점 나가기${action('close',icon('close'),'round')}</div>
          <div class="inside"><p>지금 마늘 다지기를 사서 웍 오른쪽에 놓으면 큰 점수를 낼 수 있어요.</p>
          ${action('close','상점으로 돌아가기','big teal')}${action('skip','그냥 다음 손님 받기','mini')}</div></div>`;return;
      }
    case 'skip':
      hide();G.next(s);SFX.play('open');
      break;
  }
  save();render();
}
function fresh(stage) {
  if(stage>profile.unlocked||!G.markets[stage]) return;
  state=G.start(stage);storeChoice=emptyShop();hide();save();render();SFX.play('open');
  if(stage) toast(G.markets[stage].desc,2300);
}
async function handle(btn) {
  const s=state,a=btn.dataset.act,i=Number(btn.dataset.i),k=btn.dataset.key;
  $('#toast').classList.remove('up');
  switch(a) {
    case 'slot':case 'pick':
      if(a==='slot'&&s.pick[i]===undefined) return toast('아래 재료 카드를 눌러 웍에 올리세요.');
      return choose(a==='slot'?s.pick[i]:i);
    case 'toss':case 'serve':
      if(!s.pick.length) return toast('먼저 아래에서 재료를 골라요!');
      return a==='toss'?fire():animateServing(G.serve(s));
    case 'hint':
      if(!s.tosses) {s.pick=suggest(s);updateKitchen(s);save();SFX.play('select');}
      return;
    case 'refresh':
      if(G.refresh(s)) {save();render();SFX.play('reroll');}
      return;
    case 'cell':
      if(s.phase==='play') {
        if(!s.grid[i]) return toast('손님을 만족시키면 기구를 살 수 있어요.');
        return open(a,i);
      }
      return shopAction(a,i);
    case 'setting':
      profile[k]=!profile[k];settings();save();if(k==='vibrate')feedback(30);
      SFX.play('tap');return open('menu');
    case 'close':SFX.play('back');return hide();
    case 'again':return fresh(s.phase==='win'?Math.min(2,s.stage+1):s.stage);
    case 'start':return fresh(i);
    case 'market':if(['win','lose'].includes(s.phase))return fresh(i);return open(a,i);
    case 'skin':
      if(!profile.skins.includes(i)) {
        if(profile.stars<8*i) return toast('단골 별이 부족해요.');
        profile.stars-=8*i;profile.skins.push(i);SFX.play('buy');
      }
      profile.skin=i;settings();save();return open('style');
    case 'food': {
      const f=G.food[s.deck[i]];
      $('#ingredient').textContent=`${f.name} · ${f.tags.map(t=>G.tastes[t]).join(' / ')} · 화력 ${sign(f.heat)}%`;
      return;
    }
    case 'tools':case 'produce':case 'draft':case 'exchange':case 'roll':
    case 'offer':case 'cancel':case 'next':case 'skip':
      SFX.play('tap');return shopAction(a,i);
    default:SFX.play('open');return open(a,i);
  }
}
$('#game').addEventListener('click',async e=>{
  if(busy)return;
  SFX.unlock();
  if(e.target===$('#modal'))return hide();
  const btn=e.target.closest('button[data-act]');
  if(!btn||btn.disabled)return;
  try {await handle(btn);}
  finally {busy=false;}
});
window.gameBack=()=>{
  if(busy)return true;
  if(opened){hide();return true;}
  return false;
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!window.gameBack()) open('menu');
});
settings();render();save();
if(!saveOK)toast('자동 저장을 사용할 수 없어요. 메뉴를 확인하세요.',3600);

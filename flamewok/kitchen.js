'use strict';
function header(s) {
  return `<header>
    <button data-act="map" class="location">${toolArt('lamp')}${G.markets[s.stage].name}${icon('arrow')}</button>
    <span class="client">손님 <b>${s.guest+1}/5</b></span>
    ${cash(s.coins)}
    <button data-act="book" aria-label="요리 수첩">${icon('book')}</button>
    <button data-act="menu" aria-label="메뉴">${icon('menu')}</button>
  </header>`;
}
function customer(s) {
  const like=G.like(s), pct=Math.min(100,s.score/G.target(s)*100);
  return `<div class="scene">
    <div class="clientpic">${face(s)}</div>
    <button class="speech" data-act="goal">
      <span>${icon('heart')} ${['달달하게 부탁해요!','짭짤하게 해주세요!','매콤한 게 당겨요!','시원한 맛이 좋아요!'][like]}</span>
      <span class="between"><span class="target ${s.score>=1000?'compact':''}">${num(s.score)} <i>/ ${num(G.target(s))}</i></span>
        <span class="bowls" aria-label="${4-s.turn}그릇 남음">${Array.from({length:3},(_,i)=>`<i class="${i>3-s.turn?'spent':''}">${icon('bowl')}</i>`).join('')}</span>
      </span>
      <span class="track"><i style="width:${pct}%"></i></span>
    </button>
    ${s.guest===4?`<span class="bossline">미식가 · 매 턴 화력 +${G.passive(s)}%</span>`:''}
    <div class="glow"></div>
    <div class="jets" aria-hidden="true">
      <svg viewBox="0 0 390 150" preserveAspectRatio="none">
        <defs>
          <linearGradient id="tongue" x2="0" y2="1">
            <stop stop-color="#ff5130" stop-opacity=".12"/><stop offset=".44" stop-color="#ff7c08" stop-opacity=".78"/>
            <stop offset=".8" stop-color="#ffe345"/><stop offset="1" stop-color="#fff279" stop-opacity=".16"/>
          </linearGradient>
          <path id="lick" fill="url(#tongue)" d="M39 147 C68 114 14 100 21 63 Q25 79 40 83 C18 49 59 33 37 0 C83 34 39 66 76 87 Q64 62 86 43 C79 100 129 86 122 145 Q101 124 82 121 C92 106 64 96 61 84 C54 108 77 118 39 147"/>
        </defs>
        <g class="jet"><use href="#lick"/></g>
        <g transform="translate(390 0) scale(-1 1)"><g class="jet right"><use href="#lick"/></g></g>
      </svg>
    </div>
    <div class="wok"></div>
    <div class="showcase"></div>
  </div>`;
}
function rack(s,shop=false) {
  return `<div class="rack ${shop?'edit':''}">
    ${s.grid.map((id,i)=>{
      const target=i%3!==0&&s.grid[i-1]==='wok';
      return `<button aria-label="${i+1}번 ${id?G.gear[id].name:'빈칸'}" data-act="cell" data-i="${i}" class="cell ${id?'filled '+id:''} ${target?'echo':''}">
        ${id?toolArt(id):'<i></i>'}${id==='steam'&&s.steamUsed?'<small>사용함</small>':''}
        ${target?'<span class="link">'+icon('arrow')+'</span>':''}</button>`;
    }).join('')}
  </div>`;
}
function card(s,id,i) {
  const f=G.food[id], fav=f.tags.includes(G.like(s));
  return `<button data-act="pick" data-i="${i}" aria-label="${f.name} ${f.tags.map(t=>G.tastes[t]).join(' ')} 화력 ${sign(f.heat)}"
      class="card taste${f.tags[0]} ${fav?'fav':''}" style="--r:${(i-2)*3}deg;--y:${(i-2)**2*1.8}rem">
      <span class="cardtop"><i>${f.tags.length===2?'단짠':['단','짠','매운','시원'][f.tags[0]]}</i>
      <b class="${f.heat<0?'icy':f.heat===0?'even':''}">${sign(f.heat)}</b></span>
      ${foodArt(id)}<span>${f.name}</span>
      ${fav?icon('heart'):''}<em>✓</em></button>`;
}
function kitchen(s) {
  return `<div class="view kitchen">
    ${header(s)}${customer(s)}
    <button class="calc" data-act="calc"></button>
    <section class="station">
      <div class="tools">
        <button class="sect" data-act="gear"><i></i>주방 기구 ${icon('info')}<i></i></button>
        ${rack(s)}
      </div>
      <button class="thermo" data-act="heat"></button>
    </section>
    <div class="between supplies">
      <button data-act="deck">${icon('cards')} 재료 <b></b></button>
      <button class="mini" data-act="hint">${icon('spark')} 추천</button>
      <button class="mini" data-act="refresh">${icon('refresh')} ${s.refreshed?'교체 완료':'손패 교체 1회'}</button>
    </div>
    <div class="hand">${s.hand.map((id,i)=>card(s,id,i)).join('')}</div>
    <div class="actions">
      <button data-act="toss" class="big toss">${icon('flame')}<span>센불 볶기<small></small></span></button>
      <button data-act="serve" class="big teal serve">${icon('dish')}<span>서빙하기<small></small></span></button>
    </div>
  </div>`;
}
function updateKitchen(s) {
  const picked=G.selected(s), count=picked.length, h=s.heat, f=G.forecast(s);
  const d=G.calc(s), safe=G.shield(s), lock=s.tosses>0;
  const turn=4-s.turn;
  $('.supplies b').textContent=count+'/3';
  $('.wok').innerHTML=[0,1,2].map(i=>`<button class="slot ${picked[i]?'loaded':''}" data-act="slot" data-i="${i}" aria-label="${picked[i]?G.food[picked[i]].name+' 빼기':'재료 자리'}">${picked[i]?foodArt(picked[i]):'+'}</button>`).join('');
  $('.scene').dataset.temp=h>=90?'extreme':h>=70?'hot':h>=40?'warm':'';
  $('.rack').classList.toggle('active',h>=70);
  $('.thermo').innerHTML=`<span class="firetitle">${icon('flame')} 화력 <b>${h}%</b></span>
    <span class="meter">
      <span class="mercury"><span style="height:${h}%"></span>${count?`<i style="bottom:${Math.min(f.lo,100)}%;height:${Math.max(1,Math.min(100,f.hi)-f.lo)}%"></i>`:''}</span>
      <span class="ticks">${[[90,6],[70,3],[40,1.5],[0,1]].map(([x,m])=>`<i class="${d.hot===m?'lit':''}" style="bottom:${x*.92}%">${x}<b>×${m}</b></i>`).join('')}</span>
    </span>`;
  let guide=!count?'재료 1~3장을 골라요':G.recipes[d.r][0];
  const bestHeat=Math.min(100,f.hi);
  const peak=f.risk===100?G.calc({...s,tosses:s.tosses+1,heat:95}).points:G.calc(s,bestHeat,s.tosses+1).points;
  const detail=!count?`${turn}그릇 안에 ${num(G.target(s)-s.score)}점 더!`:
    d.show?'불쇼 성공!  ×1.8  ·  단골 별 +1':d.points+s.score>=G.target(s)?'목표 달성! 지금 서빙해요':
    f.risk===100&&!safe?'더 볶으면 타요!':f.risk===100?'찜기 방어 시 '+num(peak)+'점':
    f.risk?'불쇼 성공 시 최대 '+num(peak)+'점':lock?'한 번 더 볶으면 최대 '+num(peak)+'점':
    `첫 볶기 후 ${num(peak)}점`;
  $('.calc').innerHTML=`<span class="calcLeft">${count?dishArt(d.r):icon('dish')}<span>${guide}<small>${detail}</small></span></span>
    <span class="preview ${d.points+s.score>=G.target(s)?'ready':''}"><i>예상</i> ${num(d.points)}<i>점</i></span>`;
  document.querySelectorAll('.card').forEach((el,i)=>{
    el.classList.toggle('chosen',s.pick.includes(i));
    el.setAttribute('aria-pressed',String(s.pick.includes(i)));
  });
  $('[data-act=refresh]').disabled=lock||s.refreshed;
  $('[data-act=hint]').disabled=lock;
  $('.toss').classList.toggle('danger',!!(count&&f.risk&&!safe));
  $('.toss small').textContent=!count?'화력 올리기':!lock&&f.risk===0?`화력 ${h}% → ${f.lo}%`:
    f.risk===100?(safe?'찜기 방어 · 95%':'탈 확률 100%'):f.risk?(safe?`${f.lo}~${f.hi}% · 방어`:`${f.lo}~${f.hi}% · 탈 확률 ${f.risk}%`):`${f.lo}~${f.hi}% · 안전`;
  $('.serve small').textContent=count?`+${num(d.points)}점${d.tip?' · 팁 +'+d.tip:''}`:`남은 기회 ${turn}회`;
  $('.serve').classList.toggle('canWin',s.score+d.points>=G.target(s));
}
function suggest(s) {
  let best=-1,choice=[];
  for(let a=0;a<3;a++) for(let b=a+1;b<4;b++) for(let c=b+1;c<5;c++) {
    const t={...s,pick:[a,b,c]};
    const first=G.forecast(t).lo;
    if(first>100) continue;
    t.heat=first;t.tosses=1;
    const {lo,hi}=G.forecast(t);
    let mean=0;
    for(let h=lo;h<=hi;h++) if(h<=100) mean+=G.calc(t,h,2).points;
    const value=Math.max(G.calc(t).points,mean/(hi-lo+1));
    if(value>best) {best=value;choice=t.pick;}
  }
  return choice.length?choice:[0,1,2];
}

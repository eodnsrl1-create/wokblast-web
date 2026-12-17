'use strict';
const action=(id,label,cls='big',extra='')=>`<button data-act="${id}" class="${cls}" ${extra}>${label}</button>`;
const tabs=(pairs,key)=>`<div class="tabs">${pairs.map(([id,label])=>action(id,label,key===id?'current':'')).join('')}</div>`;
const foodTile=(id,i,act,active=false,disabled=false)=>{
  const f=G.food[id];
  return action(act,`${foodArt(id)}<span>${f.name}<small>${sign(f.heat)}</small></span>`,
    'tile'+(active?' active':''),`data-i="${i}" ${disabled?'disabled':''}`);
};
const listDeck=(s,trade=false)=>`<div class="decklist">${s.deck.map((id,i)=>foodTile(id,i,trade?'exchange':'food',false,
  trade&&(s.traded||storeChoice.draft<0||s.draft[storeChoice.draft]===id))).join('')}</div>`;
const profit=s=>`${num(s.score)}점 · 매상 +${s.last.reward}${icon('coin')}`;
function shop(s) {
  const c=storeChoice, isGear=c.tab==='tools', doing=c.offer>=0||c.from>=0;
  const item=c.offer>=0?s.offer[c.offer]:s.grid[c.from];
  const advice=item?G.gear[item].desc:!s.grid.includes('chop')?'마늘 다지기를 사서 무쇠 웍 오른쪽에 놓아 보세요.':
    s.grid[s.grid.indexOf('wok')+1]==='chop'?'웍과 다지기 연결 완료! 고추기름 옆에 기구를 더 놓아 보세요.':'무쇠 웍 오른쪽에 놓인 기구는 화력 70%부터 두 번 발동해요.';
  const tools=`<div class="stock">${s.offer.map((id,i)=>id?
    action('offer',`${toolArt(id)}<span>${G.gear[id].name}</span>${cash(G.gear[id].cost)}`,
      `tile ${c.offer===i?'active':''} ${s.coins<G.gear[id].cost?'expensive':''}`,`data-i="${i}"`):'<div class="gone">품절</div>').join('')}</div>
    <div class="advice">${advice}</div>
    <div class="arrange">
    ${rack(s,true)}
    <div><b>${c.from>=0?'자리 바꾸기':c.offer>=0?'기구 놓기':'기구 배치'}</b>
      <p>${c.from>=0?'옮길 칸을 선택하세요. 기구끼리 바꿀 수도 있어요.':c.offer>=0?'빈칸을 누르면 구매와 동시에 설치해요.':'기구를 눌러 효과를 보고 위치를 옮길 수 있어요.'}</p>
      ${doing?action('cancel','취소','mini'):action('gear','기구 도감','mini')}</div></div>`;
  const produce=`<div class="stock">${s.draft.map((id,i)=>foodTile(id,i,'draft',i===c.draft,s.traded)).join('')}</div>
    <div class="advice">${s.traded?'교환 완료! 다음 손님부터 새 덱을 사용해요.':c.draft>=0?
      G.food[s.draft[c.draft]].name+' · '+G.food[s.draft[c.draft]].tags.map(t=>G.tastes[t]).join(' / ')+' · 아래에서 뺄 카드를 골라요.':
      '위에서 들여올 재료를 고르세요. 상점마다 한 장씩 무료로 교환해요.'}</div>${listDeck(s,true)}`;
  const price=G.fee(s), available=s.coins>=price&&(!s.traded||G.stock(s).length>3);
  const upcoming={...s,guest:s.guest+1};
  return `<div class="view shop">
    <div class="shopTop between"><h1>야시장 상점</h1>${cash(s.coins)}${action('menu',icon('menu'),'round','aria-label="메뉴"')}</div>
    <div class="receipt">${face(s,true)}<div><strong>${profit(s)}</strong><p>“${G.person(s)[2]}”</p></div></div>
    ${tabs([['tools','주방 기구'],['produce',s.traded?'재료 교환 ✓':'재료 교환 · 무료']],c.tab)}
    <div class="merch">${isGear?tools:produce}</div>
    <div class="shopRoll between"><span>${s.guest===3?'미식가 등장!':'다음 목표'} <b>${num(G.target(upcoming))}점</b></span>
    ${action('roll',icon('refresh')+' 새로고침 '+(price?cash(price):'무료 '+(2-s.rolls)+'회'),'mini',available?'':'disabled')}</div>
    ${action('next','다음 손님 받기 '+icon('arrow'),'big teal')}
  </div>`;
}
function ending(s) {
  const won=s.phase==='win', final=won&&s.stage===2;
  const grade=final?'야시장의 전설':won?'영업 대성공!':'오늘은 여기까지';
  const message=final?'세 야시장의 불이 하나로 모였어요.<br>이제 당신이 야시장 최고의 웍 장인입니다.':
    won?`${G.markets[s.stage+1].name}에서 초대장이 왔어요!`:
    `${G.person(s)[1]}의 목표까지 ${num(G.target(s)-s.score)}점 부족했어요.`;
  return `<div class="view ending ${won?'success':''}">
    <div class="medal">${G.markets[s.stage].name} · ${won?5:s.guest}/5명 만족</div>
    <h1>${grade}</h1>
    <div class="finalArt">${won?dishArt(s.album.includes(5)?5:s.album.at(-1)??0):face(s)}</div>
    <div class="ledger">
      <p>${message}</p>
      <div class="sum">총점 <b>${num(s.total)}</b>점</div>
      <div class="between">최고의 한 그릇 <b>${num(s.best)}점</b></div>
      <div class="between">불쇼 ${s.shows}회 · 탄 요리 ${s.burns}회 <b>${s.dishes}그릇 서빙</b></div>
      <div class="between">오늘 얻은 단골 별 ${badge('+'+s.stars)}</div>
      <div class="between">이 시장 최고 기록 <b>${num(profile.high[s.stage])}점</b></div>
    </div>
    <p>${won?final?'세 시장을 모두 정복했습니다. 새로운 최고점에 도전하세요!':G.markets[s.stage+1].desc:
      '다른 맛 세 장과 화력 80%로 야시장 전설을 노려 보세요.'}</p>
    ${action('again',won&&!final?'다음 야시장으로 '+icon('arrow'):'다시 도전하기')}
    <div class="row">${action('map','야시장 지도','mini')}${action('book','요리 수첩','mini')}${action('style','노점 꾸미기','mini')}</div>
  </div>`;
}
function row(label,value) {return `<div class="between"><span>${label}</span><b>${value}</b></div>`;}
const gearInfo=id=>`<div class="itemrow">${toolArt(id)}<div><b>${G.gear[id].name}</b><p>${G.gear[id].desc}</p></div></div>`;
const tabBook=(key)=>tabs([['book','맛 조합'],['gear','기구'],['deck','내 덱'],['heat','화력']],key);
function instructions(s,key) {
  let html='';
  if(key==='gear') html=Object.keys(G.gear).map(gearInfo).join('');
  if(key==='book') html=`<p>완성한 요리 ${profile.album.length}/6 · 재료 한 장은 한 가지 맛으로 계산해요. 아래쪽 조합이 우선이에요.</p>`+
    G.recipes.map(([title,desc,base,mult],i)=>`<div class="itemrow">${dishArt(i)}<div><b>${title} ${profile.album.includes(i)?'✓':''}</b><small>+${base}점 ×${mult}</small><p>${desc}</p></div></div>`).join('');
  if(key==='deck') html=`<p>재료를 누르면 맛과 화력 변화를 확인할 수 있어요. 새 손님마다 12장을 다시 섞어요.</p>${listDeck(s)}
    <div id="ingredient">기본 10점 · 손님 선호 재료는 장당 +8점</div>`;
  if(key==='heat') html=`<p>첫 볶기는 표시된 화력까지 올라요. 그 뒤에는 매번 재료에 따라 범위 안에서 달라져요. 볶기 횟수만큼 카드를 더 쓰지는 않아요.</p>
    ${row('0~39%','×1')}${row('40~69%','×1.5')}${row('70~89%','×3 · 웍 발동')}${row('90~100%','×6 · 팁 +2')}
    <p><b>연속 볶기</b>　두 번 이상 볶으면 ×1.3. 탈 가능성이 있는 볶기에 성공하면 불쇼 ×1.8, 단골 별 1개와 팁 ${s.stage===2?6:3}코인을 추가로 받아요.</p>
    <p><b>101% 이상</b>　타면 기본점의 절반으로 즉시 서빙하고 화력을 0으로 낮춰요. 찜기는 하루에 한 번 95%로 구해 줘요.</p>
    <p>서빙 뒤 화력 −${G.markets[s.stage].cool}%. 미식가는 매 턴 화력 +10%가 추가돼요.</p>`;
  return tabBook(key)+html;
}
function panel(s,key,i) {
  const end=['win','lose'].includes(s.phase);
  switch(key) {
    case 'menu': return ['불꽃웍 야시장',`<div class="menuGrid">
      ${action('goal','게임 방법','mini')}${action('book','요리 수첩','mini')}
      ${action('map','야시장 지도','mini')}${action('style','노점 꾸미기','mini')}
      ${[['sound','효과음'],['music','배경 음악'],['vibrate','진동'],['calm','동작 줄이기']].map(([id,name])=>
        action('setting',name+' '+(profile[id]?'켜짐':'꺼짐'),'mini '+(profile[id]?'on':''),`data-key="${id}"`)).join('')}
    </div><p>${saveOK?'진행 상황은 이 기기에 자동 저장돼요.':'저장 공간에 접근할 수 없어 종료하면 진행이 사라져요.'}</p>
      ${action('restart','오늘 영업 다시 시작','mini')}`];
    case 'goal': return ['오늘의 영업',`<p><b>${G.markets[s.stage].name}</b>　${G.markets[s.stage].desc}</p>
      <p>손님 한 명당 최대 세 그릇의 점수를 합쳐 목표를 채우세요. 다섯 번째 미식가까지 만족시키면 다음 야시장이 열려요.</p>
      <p><b>1　재료 고르기</b><br>1~3장을 골라요. 하트는 손님이 좋아하는 재료예요. 헷갈리면 추천을 누르세요.</p>
      <p><b>2　센불 볶기</b><br>볶기 시작하면 재료가 고정돼요. 두 번 이상 볶아 화력을 80% 이상으로 올리면 서로 다른 맛 세 장이 야시장 전설이 돼요.</p>
      <p><b>3　서빙하기</b><br>101%가 되기 전에 서빙하세요. 70% 이상일 때 웍 오른쪽 기구가 한 번 더 발동해요. 상점에서는 기구를 배치하고 재료 덱을 바꿔요.</p>
      ${action('heat','화력과 불쇼 알아보기','mini')}`];
    case 'map': return ['야시장 지도',G.markets.map((m,j)=>`<button data-act="market" data-i="${j}" class="place" ${profile.unlocked<j?'disabled':''}>
      ${art('market'+j,'','webp')}<span><b>${m.name} ${profile.clear[j]?'✓':''}</b><small>${j>profile.unlocked?'이전 야시장 완료 후 개방':profile.high[j]?'최고 '+num(profile.high[j])+'점':s.stage===j&&!end?'영업 중':'도전 가능'}</small>${m.desc}</span></button>`).join('')];
    case 'style':return ['노점 꾸미기',`<p>단골 별 ${profile.stars}개 · 장식은 영구 소장해요. 점수에는 영향을 주지 않아요.</p>`+
      ['홍등 목공','청옥 파도','자개 매화'].map((name,j)=>action('skin',`<i></i><span>${name}</span>${profile.skin===j?'사용 중':profile.skins.includes(j)?'꾸미기':badge(j*8)}`,'skin skin'+j,`data-i="${j}"`)).join('')];
    case 'restart':case 'market':return ['새 영업 시작',`<p>${G.markets[i].name}에서 처음부터 시작할까요? ${!end?'현재 영업의 점수와 코인, 기구는 초기화돼요.':''} 단골 별과 도감은 유지돼요.</p>${action('start','영업 시작','big',`data-i="${i}"`)}`];
    case 'cell':return ['주방 기구',gearInfo(s.grid[i])+`<p>기구는 왼쪽 위부터 차례로 발동해요. 손님을 만족시키면 상점에서 위치를 바꿀 수 있어요.</p>${action('gear','모든 기구 보기','mini')}`];
    case 'calc':{
      if(!s.pick.length) return panel(s,'goal');
      const d=G.calc(s);
      return [G.recipes[d.r][0],`${dishArt(d.r)}${row('기본점 · 선호 재료 '+d.fave+'장 포함',d.base+'점')}
        ${row('조합과 고추기름','×'+d.mult)}${row('마늘 다지기','×'+d.boost)}
        ${row('화력','×'+d.hot)}${row('연속 볶기와 불쇼','×'+Number(d.fire.toFixed(2)))}
        ${row('야시장 등불','×'+d.bonus.toFixed(1))}${row('예상 점수',num(d.points)+'점')}
        <p>지금 서빙하면 매상 외에 팁 ${d.tip}코인을 받아요.</p>${action('book','조합 확인하기','mini')}`];
    }
    default:return ['요리 수첩',instructions(s,key)];
  }
}

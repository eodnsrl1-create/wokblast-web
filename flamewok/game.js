'use strict';
// Portable, deterministic rules. All random draws and state transitions live here.
const G = (() => {
  const tastes = ['단맛', '짠맛', '매운맛', '시원한 맛'];
  const food = {
    noodle: {name:'면', tags:[0], heat:0},
    egg: {name:'달걀', tags:[0], heat:0},
    shrimp: {name:'새우', tags:[0,1], heat:0},
    soy: {name:'간장', tags:[1], heat:5, file:'soy_sauce'},
    pork: {name:'삼겹살', tags:[1], heat:10, file:'pork_belly'},
    garlic: {name:'마늘', tags:[2], heat:5},
    chili: {name:'건고추', tags:[2], heat:10},
    bokchoy: {name:'청경채', tags:[3], heat:-5},
    broth: {name:'육수', tags:[3], heat:-10}
  };
  const recipes = [
    ['기본 볶음','다른 조합이 없을 때',10,1],
    ['단짠 볶음','단맛과 짠맛을 한 장씩',25,1.5],
    ['화끈 불맛','매운맛 2장 · 첫 화력 +10',30,2],
    ['맑은 탕','시원한 맛 2장 · 첫 화력 −10',30,2],
    ['한맛 삼중주','같은 맛 3장',55,3],
    ['야시장 전설','서로 다른 맛 3장과 화력 80% 이상',65,3.5]
  ];
  const gear = {
    wok: {name:'무쇠 웍',file:'cast_iron_wok',cost:0,desc:'화력 70% 이상이면 오른쪽 기구를 한 번 더 발동해요.'},
    oil: {name:'고추기름',file:'chili_oil',cost:6,desc:'상하좌우에 놓인 기구 하나마다 조합 배수 +0.5.'},
    chop: {name:'마늘 다지기',file:'garlic_chopper',cost:6,desc:'재료가 3장이면 기본점 ×1.5. 웍 오른쪽에 두면 최대 ×2.25!'},
    steam: {name:'대나무 찜기',file:'bamboo_steamer',cost:10,desc:'하루 한 번, 요리가 탈 때 화력을 95%로 되돌려요.'},
    ladle: {name:'황금 국자',file:'golden_ladle',cost:7,desc:'목표를 채운 그릇의 화력 20%당 1코인, 발동마다 최대 4코인을 받아요.'},
    lamp: {name:'야시장 등불',file:'night_lantern',cost:15,desc:'오늘 이미 만족시킨 손님마다 최종 배수가 0.2씩 올라요.'}
  };
  const markets = [
    {name:'홍등 골목',desc:'첫 노점에 불을 켜요. 첫 손님은 단맛을 좋아해요.',targets:[280,1500,4600,9500,15500],cool:45,flux:25,order:[0,1,2,3,4],like:[0,2,1,3,2]},
    {name:'달빛 포구',desc:'바닷바람으로 서빙 뒤 화력 −55%. 새우 한 장당 +10점.',targets:[660,2100,5200,9700,15800],cool:55,flux:32,order:[2,0,3,1,4],like:[1,3,2,0,3]},
    {name:'천등 축제',desc:'매 턴 화력 +10%. 센불 요동이 커지고 불쇼 팁이 두 배예요.',targets:[950,2800,6200,11000,17200],cool:45,flux:38,order:[3,2,1,0,4],like:[2,0,3,1,0]}
  ];
  const people = [
    ['traveler','여행가 준','이 맛을 찍어 가고 싶어요!'],
    ['music','버스커 린','이 골목에서 한 곡 더 해야겠어요.'],
    ['office','야근왕 강 대리','오늘 야근도 거뜬하겠는데요?'],
    ['aunt','만두집 이모','이 솜씨라면 내일 또 올게.'],
    ['boss','미식가 백 선생','빈 그릇이면 충분한 대답이겠지.']
  ];
  const target = s => markets[s.stage].targets[s.guest];
  const like = s => markets[s.stage].like[s.guest];
  const person = s => people[markets[s.stage].order[s.guest]];
  const passive = s => (s.stage === 2 ? 10 : 0) + (s.guest === 4 ? 10 : 0);
  const int = (s,n) => {
    let a = s.seed = (s.seed + 0x6D2B79F5) >>> 0;
    a = Math.imul(a ^ a >>> 15, a | 1);
    a ^= a + Math.imul(a ^ a >>> 7, a | 61);
    return Math.floor(((a ^ a >>> 14) >>> 0) / 4294967296 * n);
  };
  function shuffle(s,arr) {
    for(let i=arr.length-1;i>0;i--) {
      const j=int(s,i+1);
      [arr[i],arr[j]]=[arr[j],arr[i]];
    }
    return arr;
  }
  function start(stage=0,seed=Date.now()) {
    const grid=Array(9).fill(null);
    grid[4]='wok'; grid[3]='oil';
    const s={stage,seed:seed>>>0,grid,deck:[...Object.keys(food),'shrimp','noodle','garlic'],
      guest:0,coins:0,total:0,best:0,stars:0,burns:0,shows:0,dishes:0,rolls:0,steamUsed:false,album:[]};
    begin(s);
    return s;
  }
  function begin(s) {
    Object.assign(s,{phase:'play',turn:1,score:0,heat:passive(s),refreshed:false,hand:[],pile:[...s.deck],discard:[]});
    if(!s.stage && !s.guest) {
      s.hand=['noodle','shrimp','chili','bokchoy','egg'];
      for(const id of s.hand) s.pile.splice(s.pile.indexOf(id),1);
    }
    shuffle(s,s.pile);
    refill(s);
  }
  function refill(s) {
    while(s.hand.length<5) {
      if(!s.pile.length) s.pile=shuffle(s,s.discard.splice(0));
      s.hand.push(s.pile.pop());
    }
    s.pick=[]; s.tosses=0; s.show=false; s.flux=!s.stage&&!s.guest&&s.turn===1?5:int(s,11);
  }
  function refresh(s) {
    if(s.phase!=='play'||s.tosses||s.refreshed) return false;
    const held=s.hand.splice(0);
    const flux=s.flux;
    refill(s); s.flux=flux; s.discard.push(...held);
    s.refreshed=true; return true;
  }
  const selected = s => s.pick.map(i=>s.hand[i]);
  function recipe(ids,heat) {
    const tags=ids.map(id=>food[id].tags);
    const n=tastes.map((_,i)=>tags.filter(a=>a.includes(i)).length);
    if(ids.length===3 && heat>=80 && tags[0].some(x=>tags[1].some(y=>x!==y&&tags[2].some(z=>z!==x&&z!==y)))) return 5;
    if(n.includes(3)) return 4;
    if(n[2]>=2) return 2;
    if(n[3]>=2) return 3;
    return tags.some((a,i)=>a.includes(0)&&tags.some((b,j)=>i!==j&&b.includes(1)))?1:0;
  }
  function forecast(s) {
    const ids=selected(s), r=recipe(ids,0);
    const base=25+ids.reduce((n,id)=>n+food[id].heat,0);
    const first=Math.max(5,base+s.flux+(r===2?10:r===3?-10:0));
    const lo=s.heat+(s.tosses?Math.max(5,base+5):first);
    const hi=s.heat+(s.tosses?base+markets[s.stage].flux:first);
    return {lo,hi,risk:Math.min(100,Math.max(0,Math.round((hi-100)*100/(hi-lo+1))))};
  }
  const heatFactor = h => h>=90?6:h>=70?3:h>=40?1.5:1;
  const shield = s => s.grid.includes('steam')&&!s.steamUsed;
  function calc(s,heat=s.heat,tosses=s.tosses) {
    const ids=selected(s), r=recipe(ids,heat), burnt=heat>100;
    const fave=ids.filter(id=>food[id].tags.includes(like(s))).length;
    const base=ids.length ? ids.length*10+recipes[r][2]+fave*8+
      (s.stage===1?ids.filter(id=>id==='shrimp').length*10:0) : 0;
    if(burnt) return {base,r,burnt,heat,points:Math.floor(base/2),chain:[],tip:0,show:false};
    const hot=heatFactor(heat), chain=[];
    const show=s.show || (tosses>s.tosses && forecast(s).risk>0 && heat<=100);
    const fire=(tosses>=2?1.3:1)*(show?1.8:1);
    let mult=recipes[r][3], boost=1, bonus=1, ladles=0;
    const score=()=>Math.round(base*mult*boost*hot*bonus*fire);
    function activate(id,i,again=false) {
      if(!id) return;
      let text=gear[id].name;
      const echo=id==='wok' && heat>=70 && i%3<2 && s.grid[i+1];
      if(id==='oil') {
        const add=s.grid.reduce((n,x,k)=>n+(x&&(Math.abs(k-i)===3 || Math.abs(k-i)===1&&Math.floor(k/3)===Math.floor(i/3))?0.5:0),0);
        mult+=add; text='고추기름 +'+add;
      } else if(id==='chop' && ids.length===3) {boost*=1.5; text='다지기 ×1.5';}
      else if(id==='lamp') {bonus*=1+s.guest*0.2; text='등불 ×'+(1+s.guest*0.2).toFixed(1);}
      else if(id==='ladle') ladles++;
      else if(echo) text='무쇠 웍 · 한 번 더!';
      chain.push({i,id,text,again,points:score()});
      if(echo&&!again) activate(echo,i+1,true);
    }
    const before=score();
    s.grid.forEach((id,i)=>activate(id,i));
    const points=score(), done=points+s.score>=target(s);
    const tip=(show?(s.stage===2?6:3):0)+(heat>=90?2:0)+(done?ladles*Math.min(4,Math.floor(heat/20)):0);
    return {base,r,fave,hot,mult,boost,bonus,fire,show,heat,before,chain,points,tip,burnt};
  }
  function toss(s) {
    if(s.phase!=='play'||!s.pick.length) return false;
    const {lo,hi,risk}=forecast(s);
    s.heat=lo+(hi>lo?int(s,hi-lo+1):0); s.tosses++;
    if(s.heat>100) {
      if(!shield(s)) return serve(s);
      s.heat=95; s.steamUsed=true; return 'shield';
    }
    if(risk>0) s.show=true;
    return true;
  }
  function serve(s) {
    if(s.phase!=='play'||!s.pick.length) return false;
    const d=calc(s);
    s.dishes++; s.total+=d.points; s.score+=d.points; s.best=Math.max(s.best,d.points);
    if(d.burnt) s.burns++;
    else if(!s.album.includes(d.r)) s.album.push(d.r);
    if(d.show) {s.shows++; s.stars++;}
    const done=s.score>=target(s);
    if(done) s.stars+=1+(s.guest===4?3:0);
    d.reward=(done?[6,7,8,10,15][s.guest]:0)+d.tip;
    s.coins+=d.reward; s.last=d;
    if(done && s.guest===4) s.phase='win';
    else if(done) {
      s.phase='shop'; s.traded=false; s.draft=shuffle(s,Object.keys(food)).slice(0,3);
      offers(s);
    } else if(s.turn>=3) s.phase='lose';
    else {
      s.turn++; s.heat=(d.burnt?0:Math.max(0,s.heat-markets[s.stage].cool))+passive(s);
      s.discard.push(...selected(s));
      s.hand=s.hand.filter((_,i)=>!s.pick.includes(i)); refill(s);
    }
    return d;
  }
  function stock(s) {
    const pool=['chop','steam','ladle','lamp'].filter(id=>!s.grid.includes(id));
    if(s.grid.filter(x=>x==='oil').length<2) pool.push('oil');
    return pool;
  }
  function offers(s) {
    const pool=shuffle(s,stock(s));
    if(s.guest===0) pool.sort((a,b)=>Number(b==='chop')-Number(a==='chop'));
    s.offer=[...pool,null,null,null].slice(0,3);
  }
  const fee=s=>s.rolls<2?0:s.rolls<4?1:3;
  function reroll(s) {
    if(s.phase!=='shop'||s.coins<fee(s)||(s.traded&&stock(s).length<=3)) return false;
    const old=s.offer.join();
    s.coins-=fee(s);s.rolls++;
    for(let i=0;i<8 && s.offer.join()===old;i++) offers(s);
    if(!s.traded) s.draft=shuffle(s,Object.keys(food)).slice(0,3);
    return true;
  }
  const index=(arr,i)=>Number.isInteger(i)&&i>=0&&i<arr.length;
  function buy(s,offer,cell) {
    if(s.phase!=='shop'||!index(s.offer,offer)||!index(s.grid,cell)||s.grid[cell]) return false;
    const id=s.offer[offer];
    if(!id||s.coins<gear[id].cost) return false;
    s.grid[cell]=id;s.offer[offer]=null;s.coins-=gear[id].cost;return true;
  }
  function swap(s,a,b) {
    if(s.phase!=='shop'||!index(s.grid,a)||!index(s.grid,b)||!s.grid[a]) return false;
    [s.grid[a],s.grid[b]]=[s.grid[b],s.grid[a]];return true;
  }
  function trade(s,a,b) {
    if(s.phase!=='shop'||s.traded||!index(s.draft,a)||!index(s.deck,b)||s.deck[b]===s.draft[a]) return false;
    s.deck[b]=s.draft[a];s.traded=true;return true;
  }
  function next(s) {
    if(s.phase!=='shop') return false;
    s.guest++;begin(s);return true;
  }
  return {tastes,food,recipes,gear,markets,people,like,person,passive,target,start,refresh,selected,recipe,forecast,
    heatFactor,shield,calc,toss,serve,fee,stock,reroll,buy,swap,trade,next};
})();
if(typeof module!=='undefined') module.exports=G;

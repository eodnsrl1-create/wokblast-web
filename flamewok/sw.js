'use strict';
const files=["app.js","art/app_bamboo_steamer.png","art/app_cast_iron_wok.png","art/app_chili_oil.png","art/app_garlic_chopper.png","art/app_golden_ladle.png","art/app_night_lantern.png","art/cust_aunt_happy.png","art/cust_aunt_idle.png","art/cust_boss_happy.png","art/cust_boss_idle.png","art/cust_music_happy.png","art/cust_music_idle.png","art/cust_office_happy.png","art/cust_office_idle.png","art/cust_traveler_happy.png","art/cust_traveler_idle.png","art/dish0.webp","art/dish1.webp","art/dish2.webp","art/dish3.webp","art/dish4.webp","art/dish5.webp","art/ing_bokchoy.png","art/ing_broth.png","art/ing_chili.png","art/ing_egg.png","art/ing_garlic.png","art/ing_noodle.png","art/ing_pork_belly.png","art/ing_shrimp.png","art/ing_soy_sauce.png","art/market0.webp","art/market1.webp","art/market2.webp","art/wood.webp","base.css","fonts/LICENSE-jua.txt","fonts/LICENSE-lilita.txt","fonts/jua.woff2","fonts/lilita.woff2","game.js","graphics.js","icon.png","index.html","kitchen.css","kitchen.js","panels.css","panels.js","sound.js","touch.png","app.webmanifest"];
const prefix='flamewok-'+self.registration.scope+'-';
const name=prefix+'d239ca94f4aeb671';
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith(prefix)&&k!==name) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const request=e.request,root=self.registration.scope;
  if(request.method!=='GET'||!request.url.startsWith(root))return;
  const key=request.mode==='navigate' ? root+'index.html' : request.url;
  e.respondWith(caches.open(name).then(async c=>await c.match(key,{ignoreSearch:true})||fetch(request)));
});
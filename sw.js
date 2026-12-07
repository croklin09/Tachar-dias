const CACHE = 'tachar-dias-v55';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'assets/fonts/fonts.css', 'assets/fonts/display.css', 'assets/fonts/cinzel-latin-600-normal.woff2', 'assets/fonts/cinzel-latin-700-normal.woff2', 'assets/fonts/geist-latin-400-normal.woff2', 'assets/fonts/geist-latin-500-normal.woff2', 'assets/fonts/geist-latin-600-normal.woff2', 'assets/fonts/geist-latin-700-normal.woff2', 'assets/fonts/geist-mono-latin-400-normal.woff2', 'assets/fonts/geist-mono-latin-500-normal.woff2', 'assets/fonts/geist-mono-latin-600-normal.woff2', 'assets/icons/style.css', 'assets/icons/Phosphor.woff2', 'assets/mountains.png', 'icon-192.png', 'apple-touch-icon.png', 'icon-512.png', 'icon-192-maskable.png', 'icon-512-maskable.png', 'assets/world/world_ground.webp', 'assets/world/world_sprites.webp', 'assets/hero/lobby/back_gourd.webp', 'assets/hero/lobby/base.webp', 'assets/hero/lobby/body_armor.webp', 'assets/hero/lobby/hands_gloves.webp', 'assets/hero/lobby/head_band.webp', 'assets/hero/lobby/head_hat.webp', 'assets/hero/lobby/head_helm.webp', 'assets/hero/lobby/wpn_fan.webp', 'assets/hero/lobby/wpn_guandao.webp', 'assets/hero/lobby/wpn_sword.webp', 'assets/hero/map/back_gourd.webp', 'assets/hero/map/base.webp', 'assets/hero/map/body_armor.webp', 'assets/hero/map/hands_gloves.webp', 'assets/hero/map/head_band.webp', 'assets/hero/map/head_hat.webp', 'assets/hero/map/head_helm.webp', 'assets/hero/map/wpn_fan.webp', 'assets/hero/map/wpn_guandao.webp', 'assets/hero/map/wpn_sword.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'tachar-status').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // App: red primero (para recibir actualizaciones), caché si no hay conexión
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(CACHE).then(ca => ca.put(req, c)); return r; })
        .catch(() => caches.match(req).then(r => r || caches.match('index.html')))
    );
    return;
  }
  // Fuentes de Google: caché primero
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com') || url.hostname === 'unpkg.com') {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const c = res.clone(); caches.open(CACHE).then(ca => ca.put(req, c)); return res; })));
  }
});

// ===== Avisos (periodic background sync) =====
const TIPS = {
  night: ['二十一点了。手机放厨房。', 'Son más de las 21. El celular a la cocina.'],
  wall: ['第{n}天：这是你的墙。今晚出门，或和人在一起。', 'Día {n}: es tu pared. Esta noche, afuera o con gente.'],
  after: ['绊一下不算摔倒。摔倒了，就站起来。', 'Tropezón no es caída. Y si caés, levantate.'],
  weekend: ['周末风险高。中午前出门，约一个人。', 'Fin de semana, día de riesgo. Salí antes del mediodía y vé a alguien.'],
  home: ['到家了：洗澡，吃饭，床上不看屏幕。', 'Llegaste a casa: ducha, comida y nada de pantalla en la cama.']
};
function kday(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
async function tipNotify(){
  const c = await caches.open('tachar-status');
  const r = await c.match('status.json'); if (!r) return;
  const st = await r.json(); const now = new Date(); const today = kday(now);
  const fresh = st.day === today;
  const h = now.getHours(), dw = now.getDay(); let tp = null;
  if (fresh && st.todayBad) return;
  if (h >= 21) tp = {id:'night', t:TIPS.night};
  else if (dw >= 1 && dw <= 5 && h >= 18) tp = {id:'home', t:TIPS.home};
  else if (fresh && (st.dayN === 3 || st.dayN === 4)) tp = {id:'wall', t:TIPS.wall.map(x => x.replace('{n}', st.dayN))};
  else if (fresh && st.yBad && !st.todayMarked) tp = {id:'after', t:TIPS.after};
  else if ((dw === 5 && h >= 12) || dw === 6 || dw === 0) tp = {id:'weekend', t:TIPS.weekend};
  if (!tp) return;
  const sentKey = today + '|' + tp.id; const sent = await c.match('sent.txt');
  if (sent && (await sent.text()) === sentKey) return;
  await c.put('sent.txt', new Response(sentKey));
  await self.registration.showNotification('一天一天', {body: tp.t[0] + '\n' + tp.t[1], icon: 'icon-192.png', badge: 'icon-192.png', tag: 'tips', renotify: true});
}
self.addEventListener('periodicsync', e => { if (e.tag === 'tips') e.waitUntil(tipNotify()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window'}).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./')));
});

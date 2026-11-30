/* MotoXpress · Service Worker para notificaciones Push */
self.addEventListener('install',event=>{self.skipWaiting()});
self.addEventListener('activate',event=>{event.waitUntil(self.clients.claim())});
self.addEventListener('push',event=>{
  let data={};
  try{data=event.data?event.data.json():{}}catch(_){data={body:event.data?event.data.text():'Tenés una nueva solicitud.'}}
  const title=data.title||'MotoXpress · Nueva solicitud';
  const options={
    body:data.body||'Tenés una nueva solicitud. Abrí el panel para ver los detalles.',
    icon:data.icon||undefined,
    badge:data.badge||undefined,
    tag:data.tag||'motoxpress-new-ride',
    renotify:true,
    requireInteraction:true,
    vibrate:[250,120,250,120,400],
    data:{url:data.url||self.registration.scope}
  };
  event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=event.notification.data?.url||self.registration.scope;
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const client of windows){
      if('focus' in client){
        try{await client.navigate(target)}catch(_){}
        return await client.focus();
      }
    }
    if(self.clients.openWindow)return await self.clients.openWindow(target);
  })());
});
self.addEventListener('pushsubscriptionchange',event=>{
  // Android/Chrome puede renovar una suscripción. El usuario puede reactivar Push desde el panel.
  event.waitUntil(Promise.resolve());
});
// Cache mínimo de la aplicación instalada. Solo intercepta navegación GET del mismo origen.
const MX_DRIVER_CACHE = 'motoxpress-conductor-shell-v1';
const MX_DRIVER_SHELL = ['./index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil((async()=>{ const cache=await caches.open(MX_DRIVER_CACHE); await cache.addAll(MX_DRIVER_SHELL); await self.skipWaiting(); })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{ const keys=await caches.keys(); await Promise.all(keys.filter(k=>k.startsWith('motoxpress-conductor-')&&k!==MX_DRIVER_CACHE).map(k=>caches.delete(k))); await self.clients.claim(); })());
});
self.addEventListener('fetch', event => {
  const req=event.request; if(req.method!=='GET'||req.mode!=='navigate') return;
  const url=new URL(req.url); if(url.origin!==self.location.origin) return;
  event.respondWith((async()=>{ const cache=await caches.open(MX_DRIVER_CACHE); try { const fresh=await fetch(req); if(fresh&&fresh.ok) await cache.put('./index.html',fresh.clone()); return fresh; } catch(_) { return (await cache.match(req)) || (await cache.match('./index.html')); } })());
});

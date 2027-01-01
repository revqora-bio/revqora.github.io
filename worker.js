const prefix='revqora-bio-public-',cacheName=prefix+'v10';
const files=['verification.html','index.html','privacy-policy.html','terms.html','about.html','career-resources.html','opportunities.html','daily-brief.html','logo.webp','banner.webp','assets/brand/nav.webp','assets/brand/biomedical-small.webp','assets/brand/master.webp','assets/brand/mark.webp','assets/brand/biomedical.webp','assets/brand/network-small.webp','manifest.webmanifest',
 'assets/entries.json','assets/socials.json','assets/site.css','assets/site.js','assets/i18n/languages.json',
 ...['app.js','preferences.js','science.js','opening.js','scene.js','motion.js','auth.js','access.js','library.js','common.js','config.js','explorer.js','reviews.json','glossary.js','intelligence.js','paths.js','platform.css','privacy.txt','catalog.json','locales/en.json','icon192.png','icon512.png'].map(f=>'assets/platform/'+f)];
const urls=new Set(files.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files.map(file=>new Request(new URL(file,self.registration.scope),{cache:"reload"}))))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const r=event.request;
 const url=new URL(r.url);
 url.hash=""; // Navigation fragments identify views within the same cached document.
 if(r.method!=='GET'||url.origin!==location.origin||url.search||r.headers.has('authorization'))return;
 const relative=url.href.slice(self.registration.scope.length);
 if(!url.href.startsWith(self.registration.scope)||(!urls.has(url.href)&&relative!==''&&!/^assets\/(i18n|i18n\/legal|platform\/locales)\/[a-zA-Z-]+\.json$/.test(relative)))return;
 const key=relative||'index.html';
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  try{
   const response=await fetch(r,{cache:'no-cache'});
   if(response.ok&&!response.redirected)await cache.put(key,response.clone()).catch(()=>{});
   return response;
  }catch{return await cache.match(key)||Response.error()}
 })());
});

// Resolve before first paint, including static pages and the standalone intro.
(()=>{
 document.documentElement.dataset.navPending='';
 setTimeout(()=>delete document.documentElement.dataset.navPending,3000);
 // Reserve the destination before the static homepage can paint on deep links.
 if(location.hash.startsWith('#bio/')){
  document.documentElement.dataset.workspacePending='';
  setTimeout(()=>delete document.documentElement.dataset.workspacePending,4000);
 }
 const system=matchMedia('(prefers-reduced-motion: reduce)');
 const key='revqora-motion';
 const motion=new EventTarget();
 // Opt out of the native snapshot lifecycle too, not just its keyframes.
 const navigation=document.createElement('style');
 navigation.textContent='@view-transition { navigation: auto; }';
 function apply(choice){
  motion.choice=['full','reduce'].includes(choice)?choice:'auto';
  motion.matches=motion.choice==='reduce'||(motion.choice==='auto'&&system.matches);
  document.documentElement.dataset.motion=motion.matches?'reduce':'full';
  if(motion.matches)navigation.remove();
  else if(!navigation.isConnected)document.head.append(navigation);
  motion.dispatchEvent(new Event('change'));
 }
 function restore(){
  try{apply(localStorage.getItem(key))}catch{apply('auto')}
 }
 motion.select=value=>{
  apply(value);
  try{localStorage.setItem(key,motion.choice)}catch{/* Keep the tab preference. */}
 };
 window.bioMotion=motion;
 restore();
 system.addEventListener('change',()=>{if(motion.choice==='auto')apply('auto')});
 addEventListener('storage',e=>{if(e.key===key||!e.key)restore()});
 addEventListener('pageshow',e=>{if(e.persisted)restore()});
})();

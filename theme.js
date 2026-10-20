(() => {
 const root=document.documentElement,key='ier-v2-theme';
 const system=window.matchMedia('(prefers-color-scheme: dark)');
 const valid=value=>value==='dark'||value==='light';
 let choice;try{const saved=localStorage.getItem(key);if(valid(saved))choice=saved;}catch{}
 const moon='<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>';
 const sun='<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>';
 function apply(){
  const theme=choice||(system.matches?'dark':'light'),dark=theme==='dark';
  root.dataset.theme=theme;root.style.colorScheme=theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#0e1713':'#183e34');
  const button=document.getElementById('theme-toggle');if(!button)return;
  button.setAttribute('aria-pressed',String(dark));button.title=dark?'Açık temaya geç':'Koyu temaya geç';
  button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(dark?sun:moon)+'</svg>';
 }
 apply();
 document.addEventListener('DOMContentLoaded',()=>{apply();document.getElementById('theme-toggle')?.addEventListener('click',()=>{choice=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem(key,choice);}catch{}apply();});});
 system.addEventListener('change',()=>{if(!choice)apply();});
 window.addEventListener('storage',event=>{if(event.key===key){choice=valid(event.newValue)?event.newValue:undefined;apply();}});
})();

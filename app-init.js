
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}},remove(k){try{localStorage.removeItem(k)}catch{}}};
document.getElementById('reportBtn').onclick=()=>{let reason=prompt('سبب البلاغ عن المحتوى المولّد:');if(!reason)return;let reports=[];try{reports=JSON.parse(store.get('fariqak_reports')||'[]');}catch(e){reports=[];}reports.push({reason:reason,at:new Date().toISOString()});store.set('fariqak_reports',JSON.stringify(reports));if(confirm('تم حفظ البلاغ محلياً. إرساله بالبريد إلى المطوّر؟'))location.href='mailto:jilalielattari@gmail.com?subject='+encodeURIComponent('بلاغ محتوى — فريقك Fariqak')+'&body='+encodeURIComponent('سبب البلاغ: '+reason);};
if('serviceWorker' in navigator){const hadController=!!navigator.serviceWorker.controller;let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController&&!reloaded){reloaded=true;document.getElementById('planState').textContent='تحديث متاح. أعد تحميل الصفحة بعد حفظ عملك.';}});navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{});}

let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;document.getElementById('installBtn').hidden=false;});
document.getElementById('installBtn').onclick=async()=>{if(!installPrompt)return;await installPrompt.prompt();installPrompt=null;document.getElementById('installBtn').hidden=true;};
window.addEventListener('appinstalled',()=>{installPrompt=null;document.getElementById('installBtn').hidden=true;});

if(matchMedia('(max-width:760px)').matches)document.getElementById('howDetails').open=false;

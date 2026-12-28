(() => {
'use strict';
const $ = id => document.getElementById(id);
const providers = {
  chatgpt: ['ChatGPT','◉','الكتابة، التحليل والبرمجة','https://chatgpt.com/'],
  gemini: ['Google Gemini','✦','كتابة وتحليل اختياري بمفتاحك','https://gemini.google.com/'],
  perplexity: ['Perplexity','⌕','البحث والتحقق من المصادر','https://www.perplexity.ai/'],
  pollinations: ['Pollinations','▧','صورة تجريبية مجانية محدودة','https://pollinations.ai/'],
  midjourney: ['Midjourney','▧','توليد الصور المتخصصة','https://www.midjourney.com/'],
  canva: ['Canva','◈','التصميم والعروض','https://www.canva.com/'],
  elevenlabs: ['ElevenLabs','♫','التعليق الصوتي','https://elevenlabs.io/'],
  runway: ['Runway','▣','تحريك الصور وإنشاء الفيديو','https://app.runwayml.com/'],
  capcut: ['CapCut','▷','المونتاج والتحرير','https://www.capcut.com/'],
  make: ['Make','⤳','الأتمتة وربط التطبيقات','https://www.make.com/'],
  zapier: ['Zapier','⚡','الأتمتة وربط التطبيقات','https://zapier.com/']
};
const templates = {
  research:['بحث وتحقق','perplexity','اجمع معلومات حديثة، وروابط المصادر وقارن بينها.'],
  writing:['كتابة النص','chatgpt','اكتب النص النهائي القابل للاستخدام، وليس خطة فقط. حافظ على لغة الطلب والجمهور المستهدف.'],
  coding:['برمجة','chatgpt','أنشئ الكود والملفات مع تعليمات التشغيل والاختبار.'],
  image:['إنشاء صورة','midjourney','أنشئ الصورة وفق الموجز البصري والمخرجات السابقة.'],
  audio:['تعليق صوتي','elevenlabs','حوّل النص النهائي إلى ملف تعليق صوتي.'],
  video:['تركيب فيديو','runway','أنشئ فيديو حسب السيناريو والصور والتعليق المتاح.'],
  editing:['تحرير الفيديو','capcut','ركّب المشاهد والصوت والترجمة وصدّر النسخة النهائية.'],
  presentation:['عرض وتصميم','canva','أنشئ تصميماً أو عرضاً متناسقاً ومناسباً للجمهور.'],
  automation:['أتمتة ونشر','make','جهّز سير العمل وخطوات المراجعة والنشر؛ لا تنشر دون موافقة.']
};
const words = {
  research:/بحث|مصادر|منافس|سوق|research|source|market|recherche/i,
  writing:/اكتب|كتابة|مقال|سكريبت|سيناريو|محتوى|نص|write|script|content|texte|rédig/i,
  coding:/برمج|تطبيق|كود|coding|code|programming|application/i,
  image:/صورة|صور|شعار|غلاف|بوستر|image|logo|thumbnail|illustration/i,
  audio:/صوت|تعليق|فويس|نطق|بودكاست|voice|audio|tts|narration|voix/i,
  video:/فيديو|ريل|تحريك|انيميشن|video|reel|animation|vidéo/i,
  editing:/مونتاج|تحرير|ترجمة|subtitles|editing|montage/i,
  presentation:/عرض|شرائح|تصميم|presentation|slides|design|présentation/i,
  automation:/جدول|نشر|ربط|أتمتة|automation|schedule|workflow|publication/i
};
const modes={writing:'يدوي / Gemini اختياري',image:'صورة تجريبية / يدوي',audio:'قراءة محلية / ملف خارجي',video:'تركيب محلي / يدوي'};
const KEY='fariqak_projects_v11';
let projects=[], project=null, busy=false, activeAbort=null, apiKey='', model='', media=new Map();
const makeId=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
function btn(text,action,cls='ghost'){const b=el('button',text,cls);b.type='button';b.onclick=action;return b;}
function status(text){$('runnerStatus').hidden=!text;$('runnerStatus').textContent=text;}
function classify(task){
  const keys=Object.keys(templates).filter(k=>words[k].test(task));
  if(keys.includes('video')||keys.includes('audio')){if(!keys.includes('writing'))keys.push('writing');}
  return Object.keys(templates).filter(k=>keys.includes(k)||(!keys.length&&k==='writing'));
}
function persist(){
  try { localStorage.setItem(KEY,JSON.stringify(projects)); return true; }
  catch { status('تعذر الحفظ على الجهاز (قد يكون التخزين ممتلئاً). نزّل JSON للاحتفاظ بمشروعك.');return false; }
}
function load(){
  try{const data=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(data))projects=data.filter(p=>p&&typeof p.task==='string'&&Array.isArray(p.steps)&&p.steps.every(s=>s&&Object.hasOwn(templates,s.kind)&&Object.hasOwn(providers,s.provider)&&typeof s.result==='string'));}
  catch{projects=[];}
  try{localStorage.removeItem('fariqak_gemini_key');}catch{}
}
function save(){if(project){project.updatedAt=new Date().toISOString();persist();}refreshProjects();}
function refreshProjects(){
  const select=$('projectSelect');select.replaceChildren(new Option('المشاريع المحفوظة',''));
  projects.forEach(p=>select.append(new Option(p.task.slice(0,70),p.id)));
  select.value=project?.id||'';$('deleteProject').disabled=!project||busy;
}
function clearMedia(){media.forEach(m=>URL.revokeObjectURL(m.url));media.clear();}
function rememberMedia(kind,file){const old=media.get(kind);if(old)URL.revokeObjectURL(old.url);media.set(kind,{file,url:URL.createObjectURL(file)});}
function newPlan(){
  if(busy)return;
  const task=$('task').value.trim();
  if(!task){$('task').focus();return;}
  if(task.length>8000){status('اختصر المهمة إلى 8000 حرف.');return;}
  if(project?.task===task){render();status('هذه خطة المشروع الحالية. يمكنك إكمال خطواتها.');return;}
  clearMedia();project={id:makeId(),task,createdAt:new Date().toISOString(),steps:classify(task).map(kind=>({kind,provider:templates[kind][1],result:'',done:false}))};
  projects.unshift(project);save();render();status('تم بناء خطة محلية. أكمل الخطوات بالترتيب.');$('workflowMeta').scrollIntoView({block:'start',behavior:'auto'});
}
function promptFor(index){
  const s=project.steps[index],previous=project.steps.slice(0,index).filter(t=>t.result.trim()).map(t=>templates[t.kind][0]+': '+t.result).join('\n\n');
  return 'المهمة الأصلية:\n'+project.task+'\n\nالمرحلة الحالية: '+templates[s.kind][2]+(previous?'\n\nالمخرجات السابقة (راجعها واستعمل المناسب منها):\n'+previous.slice(0,14000):'')+'\n\nلا تدّع تنفيذ خطوات أخرى. أعطني المخرج المطلوب واذكر أي قيود.';
}
async function copyText(text){
  try{await navigator.clipboard.writeText(text);status('تم نسخ التعليمات.');}
  catch{window.prompt('انسخ التعليمات:',text);}
}
function download(blob,name){const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function filePicker(type,label,cb){const wrap=el('label',label),i=el('input');i.type='file';i.accept=type;i.disabled=busy;i.onchange=()=>{const f=i.files?.[0];if(f)cb(f);};wrap.append(i);return wrap;}
function mediaPreview(kind,host){
  const m=media.get(kind);if(!m)return;
  const tag=kind==='image'?'img':kind==='audio'?'audio':'video',n=el(tag);n.src=m.url;if(tag==='img')n.alt='الصورة المختارة';else{n.controls=true;n.playsInline=true;}
  host.append(n,btn('تنزيل الملف',()=>download(m.file,m.file.name||('fariqak-'+kind+'.webm'))));
}
function precedingText(index){
  const prior=project.steps.slice(0,index).filter(s=>s.result.trim()).reverse();return prior.find(s=>s.kind==='writing')?.result||prior.find(s=>['research','coding'].includes(s.kind))?.result||project.task;
}
function render(){
  refreshProjects();const host=$('workflow');host.replaceChildren();$('exportBtn').disabled=!project;$('planBtn').disabled=busy;$('newProject').disabled=busy;$('projectSelect').disabled=busy;$('exampleBtn').disabled=busy;
  if(!project){host.className='empty';host.textContent='اكتب مهمتك لإنشاء خطة موزعة على الأدوات.';$('workflowMeta').textContent='بانتظار المهمة';progress(0);return;}
  host.className='workflow';const count=project.steps.filter(s=>s.done).length;$('workflowMeta').textContent=count+' / '+project.steps.length+' مكتملة';progress(Math.round(100*count/project.steps.length));
  project.steps.forEach((s,i)=>{
    const [title,,instruction]=templates[s.kind],card=el('article',null,'step'),body=el('div'),method=el('span',s.done?'مكتملة':modes[s.kind]||'توجيه يدوي','method '+(s.done?'done':'waiting'));
    body.append(el('h4',title+' — '+providers[s.provider][0]),el('p',instruction));
    const summary=el('div',promptFor(i),'prompt');summary.id='prompt-'+i;body.append(summary);
    const row=el('div',null,'row');
    row.append(btn('نسخ البرومبت',()=>copyText(promptFor(i))),btn('فتح الأداة ↗',()=>window.open(providers[s.provider][3],'_blank','noopener,noreferrer')));
    if(s.kind==='writing') row.append(btn('توليد بـ Gemini',()=>generateText(i),''));
    if(s.kind==='image')row.append(btn('تجربة صورة مجانية',()=>generateImage(i),''));
    if(s.kind==='audio')row.append(btn('قراءة النص',()=>readText(i),''),btn('إيقاف القراءة',()=>window.speechSynthesis?.cancel()));
    if(s.kind==='video')row.append(btn('تركيب فيديو محلي',()=>generateVideo(i),''));
    [...row.children].forEach(x=>x.disabled=busy);body.append(row);
    if(s.kind==='image')body.append(filePicker('image/*','أو ارفع صورة من جهازك (محلياً)',file=>attachFile(i,'image',file)));
    if(s.kind==='audio')body.append(filePicker('audio/*','أو ارفع ملف تعليق صوتي (محلياً)',file=>attachFile(i,'audio',file)));
    if(s.kind==='video')body.append(el('p','الفيديو المحلي يستخدم نص الخطوات السابقة والصورة والصوت المرفوعين إن توفرا. بدون ملف صوتي يكون صامتاً.'));
    if(['image','audio','video'].includes(s.kind)){mediaPreview(s.kind,body);if(s.mediaName&&!media.has(s.kind))body.append(el('p','الملف السابق غير محفوظ بعد إعادة التحميل. أعد رفعه عند الحاجة.'));}
    const choices={research:['perplexity','chatgpt','gemini'],writing:['chatgpt','gemini'],coding:['chatgpt','gemini'],image:['midjourney','pollinations','canva'],audio:['elevenlabs'],video:['runway','capcut'],editing:['capcut','runway'],presentation:['canva'],automation:['make','zapier']}[s.kind];
    if(choices.length>1){const choice=el('select');choice.setAttribute('aria-label','اختيار أداة '+title);choice.disabled=busy;choices.forEach(id=>choice.append(new Option(providers[id][0],id)));choice.value=s.provider;choice.onchange=()=>{s.provider=choice.value;save();render();};body.append(choice);}
    const label=el('label','مخرج الأداة / ملاحظاتك (تنتقل إلى الخطوات التالية)');const result=el('textarea');result.value=s.result;result.maxLength=16000;result.disabled=busy;result.setAttribute('aria-label','مخرج '+title);
    result.oninput=()=>{s.result=result.value;s.done=false;project.steps.slice(i+1).forEach(t=>{if(t.done)t.done=false;});save();method.textContent=modes[s.kind]||'توجيه يدوي';method.className='method waiting';project.steps.slice(i+1).forEach((_,j)=>{const node=$('prompt-'+(i+j+1));if(node)node.textContent=promptFor(i+j+1);const nextCard=node?.closest('.step');const tag=nextCard?.querySelector('.method');if(tag){const next=project.steps[i+j+1];tag.textContent=modes[next.kind]||'توجيه يدوي';tag.className='method waiting';}});complete.textContent='حفظ المخرج وإكمال الخطوة';const c=project.steps.filter(t=>t.done).length;progress(Math.round(c/project.steps.length*100));$('workflowMeta').textContent=c+' / '+project.steps.length+' مكتملة';};label.append(result);body.append(label);
    const complete=btn(s.done?'إعادة فتح الخطوة':'حفظ المخرج وإكمال الخطوة',()=>{if(!s.done&&!s.result.trim()&&!media.has(s.kind)){status('ألصق المخرج أو أرفق الملف قبل إكمال الخطوة.');return;}s.done=!s.done;save();render();});
    complete.disabled=busy;body.append(complete);card.append(el('div',String(i+1),'stepnum'),body,method);host.append(card);
  });
  if(busy){const stop=btn('إيقاف العملية',()=>activeAbort?.abort(),'');host.prepend(stop);}
}
function progress(n){$('progressFill').style.width=n+'%';$('progressFill').parentElement.setAttribute('aria-valuenow',String(n));}
function attachFile(i,kind,file){
  if(!file.type.startsWith(kind+'/')||file.size>40*1024*1024){status('اختر ملف '+kind+' صالحاً وأصغر من 40 MB.');return;}
  rememberMedia(kind,file);const s=project.steps[i];s.mediaName=file.name;s.done=true;save();render();status('تم إرفاق الملف على جهازك. نزّله إذا أردت الاحتفاظ به.');
}
async function run(action){
  if(busy||!project)return;busy=true;activeAbort=new AbortController();render();
  try{await action(activeAbort.signal);if(activeAbort.signal.aborted)status('تم إلغاء العملية.');}
  catch(e){status(activeAbort.signal.aborted?'تم إلغاء العملية.':(e.message||'تعذر التنفيذ.')+' يمكنك استعمال التوجيه اليدوي.');}
  finally{activeAbort=null;busy=false;render();}
}
async function fetchTimed(url,opts,signal,timeout=45000){
  const ctl=new AbortController(),abort=()=>ctl.abort();signal.addEventListener('abort',abort,{once:true});
  if(signal.aborted)ctl.abort();
  const timer=setTimeout(abort,timeout);
  try{return await fetch(url,{...opts,signal:ctl.signal});}
  finally{clearTimeout(timer);signal.removeEventListener('abort',abort);}
}
function generateText(i){
  if(!apiKey){status('لا يوجد مفتاح Gemini. انسخ البرومبت وافتح الأداة أو فعّل مفتاحك الاختياري في الإعدادات.');return;}
  return run(async signal=>{
    status('جارٍ توليد النص عبر Gemini…');
    const root='https://generativelanguage.googleapis.com/v1beta/';
    if(!model){
      const list=await fetchTimed(root+'models?pageSize=100',{headers:{'x-goog-api-key':apiKey}},signal);
      if(!list.ok)throw Error('تعذر التحقق من نماذج Gemini (HTTP '+list.status+').');
      const available=(await list.json()).models||[];
      const supported=available.filter(x=>x.supportedGenerationMethods?.includes('generateContent')&&/flash/i.test(x.name)&&!/image|tts|audio|preview|experimental/i.test(x.name));
      model=supported.find(x=>x.name==='models/gemini-2.5-flash')?.name||supported[0]?.name;
      if(!model)throw Error('لا يوجد نموذج Flash متاح لهذا المفتاح.');
    }
    const r=await fetchTimed(root+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':apiKey},body:JSON.stringify({contents:[{parts:[{text:promptFor(i)}]}]})},signal);
    if(!r.ok){model='';throw Error('Gemini لم يكمل الطلب (HTTP '+r.status+').');}
    const result=(await r.json()).candidates?.[0]?.content?.parts?.map(x=>x.text||'').join('').trim();
    if(!result)throw Error('لم يصل نص من Gemini.');
    project.steps[i].result=result.slice(0,16000);project.steps[i].done=true;save();status('تم توليد النص. راجعه قبل استخدامه.');
  });
}
function generateImage(i){
  if(!confirm('سيُرسل وصف المهمة إلى Pollinations. قد تكون الصورة بحجم محدود وعلامة مائية وحصة مجانية محدودة. متابعة؟'))return;
  return run(async signal=>{
    status('جارٍ تجربة خدمة الصور المجانية…');
    const prompt=promptFor(i).slice(0,700),url='https://image.pollinations.ai/prompt/'+encodeURIComponent(prompt)+'?width=768&height=768&seed='+Math.floor(Math.random()*9999999);
    const r=await fetchTimed(url,{},signal,60000);
    if(!r.ok){const delay=r.headers.get('retry-after');throw Error(r.status===402?'بلغت الحصة المجانية الحد'+(delay?'، أعد المحاولة بعد '+delay+' ثانية':'')+'.':'خدمة الصور غير متاحة (HTTP '+r.status+').');}
    const blob=await r.blob();if(!blob.type.startsWith('image/'))throw Error('لم تصل صورة صالحة.');
    const ext=blob.type.includes('png')?'png':blob.type.includes('webp')?'webp':'jpg';
    attachFile(i,'image',new File([blob],'fariqak-image.'+ext,{type:blob.type}));
  });
}
function readText(i){
  if(!('speechSynthesis'in window)){status('هذا المتصفح لا يدعم قراءة النص. افتح الأداة الخارجية.');return;}
  const text=precedingText(i),u=new SpeechSynthesisUtterance(text.slice(0,4500));u.lang=/[\u0600-\u06ff]/.test(text)?'ar':/[éèçà]/i.test(text)?'fr-FR':'en-US';u.onerror=()=>status('تعذرت القراءة الصوتية من الجهاز.');u.onend=()=>status('انتهت القراءة. لا يتم حفظ ملف صوتي.');
  speechSynthesis.cancel();speechSynthesis.speak(u);status('قراءة على جهازك فقط، بدون ملف صوتي.');
}
function generateVideo(i){
  return run(async signal=>{
    status('جارٍ تركيب فيديو محلي… اترك الصفحة مفتوحة.');
    if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw Error('تركيب الفيديو غير مدعوم في هذا المتصفح.');
    let stream, ctx, source, recorder, frame;
    await document.fonts?.ready;
    const canvas=el('canvas');canvas.width=720;canvas.height=1280;const x=canvas.getContext('2d');if(!x)throw Error('تعذر تشغيل لوحة الفيديو.');
    const text=precedingText(i).trim().replace(/\s+/g,' ');if(text.length>3500)throw Error('اختصر نص الفيديو إلى 3500 حرف قبل التركيب.');const slides=[];let part='';for(const word of text.split(' ')){if(part&&part.length+word.length>90){slides.push(part);part='';}part+=(part?' ':'')+word;}if(part)slides.push(part);if(!slides.length)slides.push('Fariqak');
    let image=null,audio=null;
    try{
      if(media.has('image')){image=new Image();image.src=media.get('image').url;await image.decode();}
      stream=canvas.captureStream(24);
      if(media.has('audio')){
        ctx=new AudioContext();await ctx.resume();audio=await ctx.decodeAudioData(await media.get('audio').file.arrayBuffer());
        if(audio.duration>120)throw Error('اختر صوتاً لا يتجاوز دقيقتين.');
        const dest=ctx.createMediaStreamDestination();source=ctx.createBufferSource();source.buffer=audio;source.connect(dest);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
      }
      if(signal.aborted)throw Error('أُلغي.');
      const mime=['video/webm;codecs=vp8,opus','video/webm;codecs=vp8','video/webm','video/mp4'].find(m=>MediaRecorder.isTypeSupported(m));if(!mime)throw Error('لا توجد صيغة تسجيل مدعومة.');
      recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1800000});
      const chunks=[],done=new Promise((resolve,reject)=>{recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType}));recorder.onerror=()=>reject(Error('فشل تسجيل الفيديو.'));});
      const duration=audio?audio.duration:Math.max(3,slides.length*2.7),start=performance.now();
      const draw=()=>{const elapsed=(performance.now()-start)/1000;
        x.fillStyle='#11192e';x.fillRect(0,0,720,1280);
        if(image){const scale=Math.max(720/image.width,1280/image.height),w=image.width*scale,h=image.height*scale;x.drawImage(image,(720-w)/2,(1280-h)/2,w,h);}
        const gradient=x.createLinearGradient(0,650,0,1280);gradient.addColorStop(0,'#0000');gradient.addColorStop(1,'#080c1bf2');x.fillStyle=gradient;x.fillRect(0,650,720,630);
        x.font='bold 44px FariqakArabic, FariqakLatin, system-ui';x.textAlign='center';x.direction=/[\u0600-\u06ff]/.test(slides[Math.min(slides.length-1,Math.floor(elapsed/duration*slides.length))])?'rtl':'ltr';x.fillStyle='white';
        const slide=slides[Math.min(slides.length-1,Math.floor(elapsed/duration*slides.length))]||'',words=slide.trim().split(/\s+/),rows=[];let line='';
        for(const word of words){const t=line?line+' '+word:word;if(x.measureText(t).width>590&&line){rows.push(line);line=word;}else line=t;}if(line)rows.push(line);
        rows.slice(0,4).forEach((r,j)=>x.fillText(r,360,875+j*57,590));x.font='22px FariqakLatin, system-ui';x.fillStyle='#a5b4fc';x.fillText('Fariqak',360,1210);
        if(!signal.aborted&&elapsed<duration)frame=requestAnimationFrame(draw);else if(recorder.state==='recording')recorder.stop();
      };
      const cancel=()=>{if(recorder.state==='recording')recorder.stop();};signal.addEventListener('abort',cancel,{once:true});
      recorder.start();source?.start();draw();const blob=await done;signal.removeEventListener('abort',cancel);
      if(signal.aborted)return;if(!blob.size)throw Error('لم ينتج ملف فيديو صالح.');
      attachFile(i,'video',new File([blob],'fariqak-video.'+(mime.includes('mp4')?'mp4':'webm'),{type:blob.type}));
      status(audio?'تم تركيب الفيديو وإضافة ملف الصوت المرفوع.':'تم تركيب فيديو صامت محلياً. يمكنك إضافة صوت عبر خطوة التعليق.');
    }finally{cancelAnimationFrame(frame);try{source?.stop();}catch{}stream?.getTracks().forEach(t=>t.stop());if(ctx)await ctx.close().catch(()=>{});}
  });
}
function openProject(id){if(busy)return;clearMedia();project=projects.find(p=>p.id===id)||null;if(project){project.steps.forEach(s=>{if(s.mediaName&&!s.result.trim())s.done=false;});save();}$('task').value=project?.task||'';render();status(project?'تم استرجاع المشروع النصي، أعد إرفاق ملفات الوسائط عند الحاجة.':'');}
$('planBtn').onclick=newPlan;
$('exampleBtn').onclick=()=>{$('task').value='أريد بحث المنافسين وكتابة سيناريو لفيديو عن منتج جديد، صورة غلاف وتعليق صوتي ثم خطة نشر.';newPlan();};
$('projectSelect').onchange=e=>openProject(e.target.value);
$('newProject').onclick=()=>openProject('');
$('deleteProject').onclick=()=>{if(project&&confirm('حذف هذا المشروع من الجهاز؟')){projects=projects.filter(p=>p.id!==project.id);persist();openProject('');}};
$('settingsBtn').onclick=()=>{$('settings').classList.toggle('show');$('geminiKey').value=apiKey;};
$('saveKey').onclick=()=>{if(busy)return;apiKey=$('geminiKey').value.trim();model='';$('planState').textContent=apiKey?'تم تفعيل Gemini لهذه الجلسة فقط.':'المفتاح غير مفعّل.';};
$('clearKey').onclick=()=>{if(busy)return;apiKey='';model='';$('geminiKey').value='';$('planState').textContent='تم إلغاء تفعيل المفتاح.';};
$('exportBtn').onclick=()=>{if(project)download(new Blob([JSON.stringify({product:'Fariqak',version:'1.1',...project},null,2)],{type:'application/json'}),'fariqak-workflow.json');};
Object.values(providers).forEach(([name,icon,description,url])=>{const card=el('article',null,'tool'),top=el('div',null,'tooltop'),a=el('a','فتح الموقع ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';top.append(el('span',icon,'toolicon'));card.append(top,el('h4',name),el('p',description),a);$('tools').append(card);});
$('toolCount').textContent=Object.keys(providers).length+' أداة في الدليل';load();openProject(projects[0]?.id||'');
})();

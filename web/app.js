/* Kenzo & Qaf — daily report and incident log. Plain script, no build step. */
(()=>{
'use strict';

/* The page and this code must be the same version. A phone can still hold the page of an older version:
   then get the new page and open again (at most twice), instead of stopping half-way. */
{
  const V='41',box=document.getElementById('v-loading');
  let n=0;try{n=+(sessionStorage.getItem('kq-fresh')||0)}catch(err){n=2}
  if(!box||box.dataset.v!==V){
    const again=()=>Promise.all(['./','index.html','app.js','app.js?v='+V].map(u=>fetch(u,{cache:'reload'}))).then(()=>location.reload());
    if(n<2){try{sessionStorage.setItem('kq-fresh',String(n+1))}catch(err){}again().catch(()=>setTimeout(()=>location.reload(),4000))}
    else if(box){box.innerHTML='<div class="sec"><h2>يوجد تحديث جديد <span class="en">There is a new update</span></h2><button class="btn" type="button">افتح التحديث · Open the update</button></div>';box.querySelector('button').onclick=()=>again().catch(()=>location.reload())}
    return;
  }
  try{sessionStorage.removeItem('kq-fresh')}catch(err){}
}

/* ---------- helpers ---------- */
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
/* the company's clock is Saudi time (UTC+3, no summer time), wherever the phone is; the working day ends at 5 in the morning */
const ksa=ms=>new Date(ms+3*36e5);
const ksaDay=ms=>ksa(ms).toISOString().slice(0,10);
/* Each branch has its own working hours (config/hours, set by the main user). What is sent after midnight belongs to the day
   that is closing: a branch's new day starts 6 hours after it closes, or half an hour before it opens, whichever is first.
   Only the date a new form starts with depends on this; nothing already sent ever changes. Without a branch: 5 in the morning. */
let HOURS={};
const HOURS0={taif:['12:00','03:00'],makkah:['12:00','03:00'],jeddah:['12:00','03:00'],qaf:['06:00','04:00']};
const hoursOf=b=>{const h=HOURS[b];return h&&/^\d\d:\d\d$/.test(h.open||'')&&/^\d\d:\d\d$/.test(h.close||'')?[h.open,h.close]:HOURS0[b]};
function dayStart(b){const h=b&&hoursOf(b);if(!h)return 5;const [o,c]=h.map(t=>+t.slice(0,2)+t.slice(3)/60);return c<o?Math.max(5,Math.min(c+6,o-.5)):5}
const bizDate=b=>ksaDay(Date.now()-dayStart(b)*36e5);
const parseD=s=>{const p=s.split('-').map(Number);return new Date(p[0],p[1]-1,p[2])};
const addDays=(s,n)=>{const d=parseD(s);d.setDate(d.getDate()+n);return ymd(d)};
const daysBetween=(a,b)=>{const p=s=>{const x=s.split('-').map(Number);return Date.UTC(x[0],x[1]-1,x[2])};return Math.round((p(b)-p(a))/864e5)+1};
const num=v=>{if(v===''||v==null)return null;const n=parseFloat(v);return isFinite(n)?n:null};
const sar=n=>n==null?'—':(Math.round(n*100)/100).toLocaleString('en-US',{maximumFractionDigits:2});
const pctf=(a,b)=>b?a/b*100:null;
const pfmt=p=>p==null?'—':(Math.round(p*10)/10)+'%';
const fmtTime=ms=>ms?ksa(ms).toISOString().slice(11,16):'';
/* a shortage and extra money are two different mistakes: they are never added together */
const shortOf=x=>x._sh!=null?x._sh:Math.min(0,num(x.diff)||0),overOf=x=>x._ov!=null?x._ov:Math.max(0,num(x.diff)||0),r2=v=>Math.round(v*100)/100;
const osHTML=(s,o)=>{s=r2(s);o=r2(o);return s||o?`<span class="os">${s?`<span class="neg">${esc(L('عجز','Short'))} <span dir="ltr">${esc(sgn(s))}</span></span>`:''}${o?`<span class="over">${esc(L('زيادة','Extra'))} <span dir="ltr">${esc(sgn(o))}</span></span>`:''}</span>`:'0'};
const sum=(a,f)=>a.reduce((t,x)=>t+(num(f(x))||0),0);
const val=id=>$(id).value.trim();
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

/* ---------- lists ---------- */
const MENU=[["Katsu Level Up", "كاتسو ليفل اب", 55], ["Omakase Meal", "اوماكاسي ميل", 129], ["Shrimp and Roll", "شريمب اند رول", 99], ["Oshi Meal", "اوشي ميل", 99], ["Chicken and Roll", "تشيكن اند رول", 115], ["Salted Edamame", "إدمامي مملح", 18], ["Spicy Edamame", "سبايسي إدمامي", 22], ["Beef Gyoza", "قيوزا لحم", 36], ["Shrimp Gyoza", "قيوزا روبيان", 33], ["Shrimp Tacos", "تاكو شرمب", 26], ["Chicken Tacos", "تاكو دجاج", 25], ["Beef Tacos", "لحم تاكو", 27], ["Salmon Tacos", "تاكو سالمون", 30], ["Shrimp Shitake", "روبيان شيتاكي", 36], ["Croquette", "كروكيت", 23], ["Tom Yum Soup", "شوربة توم يوم", 20], ["Miso Soup", "شوربة ميسو اليابانية", 17], ["Rock Shrimp Tempura", "روك شرمب تمبورا", 33], ["Salmon Tataki", "تتاكي سالمون", 51], ["Tuna Tataki", "تتاكي تونه", 55], ["Kani Salad", "كاني سالد", 43], ["Four Seasons Salad", "فور سيزون سلد", 34], ["Tori Salad", "توري سلد", 32], ["Special Wakame Salad", "كينزو قومو واكامي", 48], ["Korean Beef", "كوري بيف", 49], ["Katsu Curry", "كاتسو كاري", 38], ["Beef Udon Noodles", "أودن نودلز لحم", 39], ["Shrimp Udon Noodles", "أودن نودلز روبيان", 37], ["Chicken Udon Noodles", "أودن نودلز دجاج", 35], ["Beef Noodles", "نودلز لحم", 37], ["Shrimp Noodles", "نودلز روبيان", 33], ["Chicken Noodles", "نودلز دجاج", 29], ["Vegetable Noodles", "نودلز خضار", 26], ["Beef Fried Rice", "أرز مقلي لحم", 37], ["Shrimp Fried Rice", "أرز مقلي روبيان", 33], ["Chicken Fried Rice", "أرز مقلي دجاج", 29], ["Vegetable Fried Rice", "أرز مقلي خضار", 27], ["Miso Glazed Salmon", "ميزو قليز سالمون", 69], ["Miso Salmon Vegetable", "ميزو سالمون بالخضار", 59], ["Beef Ramen", "رامن اللحم", 49], ["Chicken Ramen", "رامن الدجاج", 45], ["Shrimp Ramen", "رامن الروبيان", 45], ["Nigiri Salmon", "نيجيري سالمون", 27], ["Nigiri Ebi Shrimp", "نيجيري روبيان", 29], ["Nigiri Unagi", "نيجيري أوناغي", 33], ["Nigiri Tuna", "نيجيري تونا", 29], ["Aburi Nigiri Tuna", "ابوري التونه", 31], ["Aburi Nigiri Salmon", "ابوري سالمون", 29], ["Sashimi Salmon", "ساشيمي سالمون", 49], ["Sashimi Tuna", "ساشيمي تونه", 54], ["Tuna Maki", "ماكي تونه", 20], ["Salmon Maki", "ماكي سالمون", 19], ["Ebi Maki", "ايبي ماكي", 20], ["Crab Maki", "ماكي كراب", 15], ["Vege Maki", "فيجي ماكي", 15], ["Aromaki Shrimp", "ارو ماكي شرمب", 36], ["Aromaki Salmon", "اروماكي سالمون", 34], ["Kenzo Special California", "كينزو سبيشل كاليفورنيا", 59], ["King Crab 4 pcs", "كنق كراب 4 قطع", 34], ["King Crab 8 pcs", "كنق كراب 8 قطع", 62], ["Classic California 4 pcs", "كاليفورنيا كلاسيك 4 قطع", 29], ["Classic California 8 pcs", "كاليفورنيا كلاسيك 8 قطع", 53], ["Spicy Shrimp California 4 pcs", "سبايسي شرمب 4 قطع", 33], ["Spicy Shrimp California 8 pcs", "سبايسي شرمب 8 قطع", 61], ["Smoky Salmon 4 pcs", "سموكي سالمون 4 قطع", 29], ["Smoky Salmon 8 pcs", "سموكي سالمون 8 قطع", 49], ["Salmon California 4 pcs", "سالمون كالفورنيا 4 قطع", 32], ["Salmon California 8 pcs", "سالمون كالفورنيا 8 قطع", 58], ["Kenzo Explosion 4 pcs", "كينزو اكسبلوجن 4 قطع", 29], ["Kenzo Explosion 8 pcs", "كينزو اكسبلوجن 8 قطع", 49], ["Crazy California 4 pcs", "كريزي كاليفورنيا 4 قطع", 29], ["Crazy California 8 pcs", "كريزي كاليفورنيا 8 قطع", 46], ["Chicken California 4 pcs", "دجاج كالفورنيا 4 قطع", 29], ["Chicken California 8 pcs", "دجاج كالفورنيا 8 قطع", 52], ["Crispy Chicken Roll 4 pcs", "كرسبي تشكن رول 4 قطع", 27], ["Crispy Chicken Roll 8 pcs", "كرسبي تشكن رول 8 قطع", 47], ["Crispy Crab Roll 4 pcs", "كرسبي كراب رول 4 قطع", 29], ["Crispy Crab Roll 8 pcs", "كرسبي كراب رول 8 قطع", 49], ["Creamy Cheese California 4 pcs", "كريمي تشييز 4 قطع", 34], ["Creamy Cheese California 8 pcs", "كريمي تشييز 8 قطع", 62], ["Red Roll California 4 pcs", "ريد رول 4 قطع", 33], ["Red Roll California 8 pcs", "ريد رول 8 قطع", 60], ["Ebi Fry California 4 pcs", "فراي ايبي كالفورنيا 4 قطع", 33], ["Ebi Fry California 8 pcs", "فراي ايبي كالفورنيا 8 قطع", 60], ["Pink Chicken Roll 4 pcs", "بنك تشكن 4 قطع", 26], ["Pink Chicken Roll 8 pcs", "بنك تشكن 8 قطع", 46], ["Pink Fotomaki", "بينك فوتو ماكي", 36], ["Volcano Roll", "فولكانو رول", 39], ["Dragon Eye Fry", "دراغون اي", 35], ["Fry Ebi Fry", "فراي ايبي فراي", 36], ["Ebi Volcano", "ايبي فولكانو", 38], ["Kazan Roll", "كازان رول", 38], ["Ocean Crunchy", "أوشن كرانشي", 35], ["Tokyo", "طوكيو", 35], ["Rainbow", "رينبو", 34], ["Tiger Roll", "تايغر", 38], ["Dragon", "دراغون", 38], ["Samurai", "ساموراي", 36], ["Delight Crunchy", "ديلايت كرانشي", 33], ["New Year Box", "بوكس نيو يير", 115], ["Solo Box", "سولو بوكس", 49], ["Crunchy Box", "كرانشي بوكس", 129], ["Party Box", "بارتي بوكس", 129], ["Special Salmon Poke Bowl", "سبيشال سالمون بوكي بول", 59], ["Chicken Poke Bowl", "تشكن بوكي بول", 45], ["Shrimp Kani Poke Bowl", "شرمب اند كاني بوكي بول", 49], ["Soft Drink", "مشروب غازي", 5], ["Cola Can", "كوكا كولا علبة", 5], ["Cola Zero Can", "كوكا كولا زيرو علبة", 5], ["Cola Light Can", "كوكا كولا لايت علبة", 5], ["Sprite Can", "سبرايت علبة", 5], ["Fanta Orange Can", "فانتا برتقال علبة", 5], ["Fanta Strawberry Can", "فانتا فراولة علبة", 5], ["Glass Cola", "كوكا كولا زجاج", 5], ["Glass Cola Light", "كوكا كولا لايت زجاج", 5], ["Glass Sprite", "سبرايت زجاج", 5], ["Glass Fanta Orange", "فانتا برتقال زجاج", 5], ["Glass Fanta Strawberry", "فانتا فراولة زجاج", 5], ["Fiji Water", "ماء فيجي", 5], ["Mojito Classic", "موهيتو كلاسيك", 16], ["Mojito Strawberry", "موهيتو فراولة", 17], ["Mojito Raspberry", "موهيتو توت", 18], ["Mojito Passion Fruit", "موهيتو باشن فروت", 18], ["Ice Tea Peach", "ايس تي خوخ", 15], ["Orange Juice", "برتقال طبيعي", 16], ["Mango Juice", "مانجو طبيعي", 15], ["Asahi Beer", "بيرة يابانية", 20], ["Ramune Strawberry", "صودا راموني نكهة الفراولة ياباني", 22], ["Ramune Orange", "صودا راموني نكهة البرتقال ياباني", 22], ["Ramune Blueberry", "صودا راموني بنكهة بلو بيري ياباني", 22], ["Ramune Melon", "صودا راموني نكهة البطيخ ياباني", 22], ["Green Kenzo", "قرين كنزو", 19], ["Pinacolada", "بيناكولادا", 25], ["Passion Fruit Panacotta", "باشن فروت باناكوتا", 29], ["Mango Sticky Rice", "مانجو ستيكي رايس", 37], ["White Rice", "أرز أبيض", 12], ["Wasabi", "واسابي", 3], ["Ginger Pickles", "زنجبيل مخلل", 3]];
/* ---------- the company: branches and departments ---------- */
const BRANCHES=[
  {id:'taif',ar:'كنزو الطائف',en:'Kenzo Taif',brand:'KENZO'},
  {id:'makkah',ar:'كنزو مكة',en:'Kenzo Makkah',brand:'KENZO'},
  {id:'jeddah',ar:'كنزو جدة',en:'Kenzo Jeddah',brand:'KENZO'},
  {id:'qaf',ar:'قاف الطائف',en:'Qaf Taif',brand:'QAF'},
  {id:'ck',ar:'المطبخ المركزي',en:'Main kitchen',brand:'KENZO'},
  {id:'wh',ar:'المستودع',en:'Warehouse',brand:'KENZO'}
];
/* branches and places the main user added or closed (config/places). Kept on the device so the app starts with the right list;
   when the list changes the app loads again (see subPlaces). The ones written here never change, and nothing is ever deleted. */
const PL_CAT={kitchen:['مطبخ','Kitchen'],housing:['سكن','Accommodation'],warehouse:['مستودع','Warehouse'],other:['مكان آخر','Other place']};
function cleanPlaces(v){
  v=v||{};const S=(x,n)=>String(x||'').trim().slice(0,n||40),A=x=>Array.isArray(x)?x:[];
  return {branches:A(v.branches).filter(b=>b&&/^x[a-z0-9]{3,12}$/.test(b.id)&&b.ar).map(b=>({id:b.id,ar:S(b.ar),en:S(b.en)||S(b.ar),brand:b.brand==='QAF'?'QAF':'KENZO',type:['rest','cafe','store'].includes(b.type)?b.type:'rest'})),
    depts:A(v.depts).filter(d=>d&&/^x[a-z0-9]{3,12}-\d{1,3}$/.test(d.id)&&d.b&&d.ar).map(d=>({id:d.id,b:S(d.b),cat:['service','cafe'].includes(d.cat)||PL_CAT[d.cat]?d.cat:'other',ar:S(d.ar),en:S(d.en)||S(d.ar)})),
    hideB:A(v.hideB).map(x=>S(x)).sort(),hideD:v.hideD?A(v.hideD).map(x=>S(x)).sort():['qaf-a']};
}
const plKey=v=>JSON.stringify(cleanPlaces(v));
let PLACES;try{PLACES=cleanPlaces(JSON.parse(localStorage.getItem('kq-places')||'null'))}catch(err){PLACES=cleanPlaces(null)}
const PL_CLOSED=[' (مغلق)',' (closed)'];
PLACES.branches.forEach(b=>BRANCHES.push(Object.assign({},b)));
BRANCHES.forEach(b=>{b.off=PLACES.hideB.includes(b.id)});
/* closed ones last, with the word beside them */
BRANCHES.sort((a,b)=>(a.off?1:0)-(b.off?1:0));
const BR=BRANCHES.map(b=>b.off?[b.id,b.ar+PL_CLOSED[0],b.en+PL_CLOSED[1]]:[b.id,b.ar,b.en]);
const dpt=(id,b,cat,ar,en,sh,x)=>Object.assign({id,b,cat,ar,en,sh},x||{});
const DEPTS=[
  dpt('kt-k','taif','kitchen','كنزو الطائف — المطبخ','Kenzo Taif · Kitchen',['مطبخ الطائف','Taif kitchen']),
  dpt('kt-s','taif','service','كنزو الطائف — الصالة','Kenzo Taif · Service',['صالة الطائف','Taif service'],{sales:true}),
  dpt('kt-a','taif','housing','كنزو الطائف — السكن','Kenzo Taif · Accommodation',['سكن الطائف','Taif accommodation']),
  dpt('km-k','makkah','kitchen','كنزو مكة — المطبخ','Kenzo Makkah · Kitchen',['مطبخ مكة','Makkah kitchen']),
  dpt('km-s','makkah','service','كنزو مكة — الصالة','Kenzo Makkah · Service',['صالة مكة','Makkah service'],{sales:true}),
  dpt('km-a','makkah','housing','كنزو مكة — السكن','Kenzo Makkah · Accommodation',['سكن مكة','Makkah accommodation']),
  dpt('kj-k','jeddah','kitchen','كنزو جدة — المطبخ','Kenzo Jeddah · Kitchen',['مطبخ جدة','Jeddah kitchen']),
  dpt('kj-s','jeddah','service','كنزو جدة — الصالة','Kenzo Jeddah · Service',['صالة جدة','Jeddah service'],{sales:true}),
  dpt('kj-a','jeddah','housing','كنزو جدة — السكن','Kenzo Jeddah · Accommodation',['سكن جدة','Jeddah accommodation']),
  dpt('qaf','qaf','cafe','قاف الطائف — المقهى','Qaf Taif · Café',['قاف','Qaf'],{sales:true,drinks:true}),
  dpt('qaf-w','qaf','warehouse','قاف الطائف — المستودع','Qaf Taif · Warehouse',['مستودع قاف','Qaf warehouse']),
  dpt('qaf-a','qaf','housing','قاف — السكن','Qaf · Accommodation',['سكن قاف','Qaf accommodation']),
  dpt('ck','ck','kitchen','المطبخ المركزي','Main kitchen',['المطبخ المركزي','Main kitchen']),
  dpt('wh','wh','warehouse','المستودع','Warehouse',['المستودع','Warehouse'])
];
PLACES.depts.forEach(d=>{const b=BRANCHES.find(x=>x.id===d.b);if(b)DEPTS.push(dpt(d.id,d.b,d.cat,b.ar+' — '+d.ar,b.en+' · '+d.en,[d.ar+' ('+b.ar+')',d.en+' ('+b.en+')'],['service','cafe'].includes(d.cat)?{sales:true}:{}))});
DEPTS.forEach(d=>{d.off=PLACES.hideD.includes(d.id)||!!(BRANCHES.find(b=>b.id===d.b)||{}).off});
DEPTS.sort((a,b)=>(a.off?1:0)-(b.off?1:0));
PLACES.branches.forEach(b=>{if(b.type!=='store')HOURS0[b.id]=b.type==='cafe'?['06:00','04:00']:['12:00','03:00']});
const DEPT_O=DEPTS.map(d=>d.off?[d.id,d.ar+PL_CLOSED[0],d.en+PL_CLOSED[1]]:[d.id,d.ar,d.en]);
const SALES_DEPTS=DEPTS.filter(d=>d.sales).map(d=>d.id);
const CATS=[['kitchen','مطبخ','Kitchen'],['service','صالة','Service'],['cafe','مقهى','Café'],['housing','سكن','Accommodation'],['warehouse','مستودع','Warehouse'],['other','مكان آخر','Other place']];
const KINDS=[
  ['wrong','طبق خطأ','Wrong plate','err'],
  ['serve','خطأ في التقديم من الويتر','Serving mistake by the waiter','err'],
  ['broken','كسر صحن','Broken plate','loss'],
  ['damaged','تلف المنتج','Damaged product','loss'],
  ['mod','طلب خاص لم يُنفّذ','Request not followed','err'],
  ['missing','صنف ناقص من الطلب','Item missing from the order','err'],
  ['quality','مشكلة في جودة الطبق','Quality problem','err'],
  ['foreign','جسم غريب في الطبق','Foreign object','err'],
  ['late','تأخير الطلب','Late order','svc'],
  ['wasted','طلب تم إتلافه','Order wasted','loss'],
  ['comp','طلب مجاني للضيف','Free order','loss'],
  ['void','إلغاء بعد التحضير','Cancelled after cooking','loss'],
  ['complaint','شكوى ضيف','Guest complaint','svc'],
  ['money','مشكلة مالية','Money problem','money'],
  ['equipment','صيانة أو عطل','Maintenance or repair','svc'],
  ['out','صنف غير متوفر (86)','Item ran out (86)','svc'],
  ['train','نقص تدريب','Lack of training','svc'],
  ['clean','نظافة','Cleanliness','svc'],
  ['safety','سلامة أو إصابة','Safety or injury','svc'],
  ['staff','مشكلة موظف','Staff issue','svc'],
  ['other','أخرى','Other','svc'],
  /* a note says only its category now; the types above are on the notes from before */
  ['g_orders','طلبات','Orders','err'],
  ['g_guest','شكوى ضيف','Guest complaint','svc'],
  ['g_loss','المخزون والتوريد','Stock and supply','loss'],
  ['g_safe','النظافة والسلامة','Cleaning and safety','svc'],
  ['g_visit','زيارة رسمية','Official visit','svc']
];
/* accommodation and the warehouse have no orders and no guests */
const ORDER_CATS=new Set(['kitchen','service','cafe']);
const kgFor=dep=>{const c=deptOf(dep).cat;return KG.filter(g=>ORDER_CATS.has(c)||!c||!['orders','guest'].includes(g[0]))};
/* the categories of notes: the writer picks one and nothing else. The last item is what a new note is saved as; the types before it are on older notes */
const KG=[
  ['guest','شكوى ضيف','Guest complaint',['complaint','comp','g_guest'],'#4f74c8','<path d="M4 20l1.400-4A8 8 0 1 1 8.500 19z"/><path d="M12 8.500v4M12 15.300v.1"/>'],
  ['orders','طلبات','Orders',['wrong','serve','mod','missing','late','quality','foreign','g_orders'],'#1d928a','<rect x="5" y="4.500" width="14" height="16.500" rx="2"/><path d="M9 4.500V3h6v1.500M9 10h6M9 13.500h6M9 17h4"/>'],
  ['loss','المخزون والتوريد','Stock and supply',['broken','damaged','wasted','void','out','g_loss'],'#c98419','<path d="M12 3l8 4.300v9.400L12 21l-8-4.300V7.300zM4 7.300l8 4.300 8-4.300M12 11.600V21"/>'],
  ['care','الصيانة','Maintenance',['equipment'],'#6d7f93','<path d="M20 7.500a5 5 0 0 1-6.600 5.300L7.200 19a2.100 2.100 0 0 1-3-3l6.200-6.200A5 5 0 0 1 16.500 4L13.700 6.800l.6 2.900 2.900.6z"/>'],
  ['safe','النظافة والسلامة','Cleaning and safety',['clean','safety','g_safe'],'#8a6bb0','<path d="M12 3l7.500 2.800v5.700c0 4.500-3.100 7.800-7.500 9.500-4.400-1.700-7.500-5-7.500-9.500V5.800z"/><path d="M8.800 12l2.300 2.300 4.200-4.500"/>'],
  ['visit','زيارة رسمية','Official visit',['g_visit'],'#a4553f','<path d="M4 20.500h16M5.500 20.500V10M10 20.500V10M14 20.500V10M18.500 20.500V10M3.500 9.500L12 4l8.500 5.500z"/>'],
  ['other','أخرى','Other',['money','staff','train','other'],'#7a746a','<path d="M5.500 12h.1M12 12h.1M18.500 12h.1" stroke-width="3.200"/>']
];
const kgOf=k=>(KG.find(g=>g[3].includes(k))||KG[KG.length-1])[0];
const kgIcon=(g,s)=>`<svg viewBox="0 0 24 24" width="${s||26}" height="${s||26}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${g[5]}</svg>`;
const kgNew=g=>g[3][g[3].length-1];
const kgTag=k=>{const g=KG.find(x=>x[0]===kgOf(k));return k==='other'||String(k).startsWith('g_')?'':`<span class="tag kgt" style="--kc:${g[4]}">${kgIcon(g,17)}${esc(L(g[1],g[2]))}</span>`};
/* a guest complaint is a note in "Guest complaint"; on older notes, that type or the tick "The guest complained" */
const isCompl=i=>!!i.gc||i.kind==='complaint'||i.kind==='g_guest';
const WASTED=['wasted','void','damaged','broken','g_loss'];
const ERR=new Set(['wrong','serve','mod','missing','quality','foreign','g_orders']);
const G={
  mt:['equipment'],
  order:['serve','damaged','wrong','mod','missing','quality','foreign','late','wasted','comp','void','complaint','g_orders','g_guest','g_loss'],
  ask:['wrong','mod','missing','g_orders'],
  comp:['comp'],
  appr:['comp','void','wasted'],
  value:['serve','broken','damaged','wrong','mod','missing','quality','foreign','wasted','comp','void','money','complaint','equipment','g_orders','g_guest','g_loss']
};
const SOURCES=[['kitchen','المطبخ','Kitchen'],['service','الصالة أو الكابتن','Service or captain'],['cashier','الكاشير','Cashier'],['expo','الإكسبو','Expo'],['packing','التغليف أو التوصيل','Packing or delivery'],['ck','المطبخ المركزي','Main kitchen'],['cafe','المقهى','Café'],['supplier','المورد','Supplier'],['guest','الضيف','Guest'],['unknown','غير معروف','Unknown']];
const CHANNELS=[['dine','محلي','Dine-in'],['take','سفري','Takeaway'],['kapp','تطبيق كنزو','Kenzo App'],['hunger','هنقرستيشن','HungerStation'],['jahez','جاهز','Jahez'],['toyou','تويو','ToYou'],['keeta','كيتا','Keeta'],['chefz','ذا شفز','The Chefz']];
const PAY=[['cash','الكاش','Cash'],['mada','مدى','Mada'],['visa','فيزا','Visa'],['mc','ماستركارد','Mastercard'],['kapp','تطبيق كنزو','Kenzo App'],['hunger','هنقرستيشن','HungerStation'],['jahez','جاهز','Jahez'],['toyou','تويو','ToYou'],['keeta','كيتا','Keeta'],['chefz','ذا شفز','The Chefz']];
const ACTIONS=[['remade','أُعيد تحضيره','Remade'],['free','قُدّم مجاناً','Made free'],['discount','خصم','Discount'],['refund','استرجاع المبلغ','Refund'],['sorry','اعتذار فقط','Apology only'],['none','لا شيء','Nothing']];
const COMP_R=[['complaint','شكوى ضيف','Guest complaint'],['late','تأخير','Delay'],['error','خطأ منّا','Our mistake'],['vip','ضيف مهم','VIP guest'],['owner','الإدارة أو الملاك','Management or owners'],['staff','وجبة موظف','Staff meal'],['promo','تسويق أو مؤثر','Marketing or influencer'],['other','أخرى','Other']];
const URG=[['med','متوسط','Medium'],['high','عاجل','Urgent'],['low','عادي','Low']];
const WASTE_R=[['expired','منتهي الصلاحية','Expired'],['spoiled','تالف','Spoiled'],['prep','خطأ تحضير','Prep error'],['over','تحضير زائد','Made too much'],['dropped','سقط أو انسكب','Dropped or spilled'],['returned','مرتجع من ضيف','Returned by guest'],['other','أخرى','Other']];
const OPS=[['wait','قائمة الانتظار','Waiting list'],['waitmin','متوسط الانتظار (دقيقة)','Avg. wait (min)'],['peak','ساعة الذروة','Peak hour'],['cancel','طلبات ملغاة','Cancelled orders'],['ret','طلبات مرتجعة','Returned orders'],['errors','أخطاء الطلبات','Order errors'],['delays','تأخير المطبخ','Kitchen delays'],['compl','شكاوى الضيوف','Guest complaints'],['praise','إشادات الضيوف','Guest compliments'],['l86','قائمة 86','86 list'],['reasons','أسباب الإلغاء والإرجاع','Cancel and return reasons'],['maint','الصيانة','Maintenance'],['acc','حوادث وإصابات','Accidents and incidents'],['lost','المفقودات','Lost and found'],['star','نجم اليوم','Star of the Day']];
/* the fields on the end-of-day report form (old reports can also hold reasons and star) */
const OPS_ID={wait:'r_wait',waitmin:'r_waitmin',peak:'r_peak',cancel:'r_cancel',ret:'r_return',errors:'r_errors',delays:'r_delays',compl:'r_compl',praise:'r_praise',l86:'r_86',maint:'r_maint',acc:'r_acc',lost:'r_lost'};
const OPS_NUM=new Set(['wait','waitmin','cancel','ret','errors','delays','compl','praise']);
const ROLES=[['pending','بانتظار الموافقة','Waiting'],['ceo','المدير التنفيذي','CEO'],['opsmgr','مدير التشغيل','Operations manager'],
  ['brmgr','مدير الفرع','Branch manager'],['brhead','مسؤول الفرع','Branch officer'],['brsup','مشرف الفرع','Branch supervisor'],['headchef','هيد شيف','Head chef'],['execchef','الشيف العمومي','Executive chef'],
  ['cashier','كاشير','Cashier'],['captain','كابتن أوردر','Order captain'],['waiter','ويتر','Waiter'],['runner','رانر','Runner'],['hbarista','هيد باريستا','Head barista'],['barista','باريستا','Barista'],['chef','شيف','Chef'],['worker','عامل','Worker'],['accountant','المحاسب','Accountant'],
  ['whead','مسؤول المستودع','Warehouse officer'],['procurement','مسؤول المشتريات','Procurement officer'],['maint','مسؤول الصيانة','Maintenance officer'],['hr','الموارد البشرية','HR'],['off','موقوف','Access off']];
/* roles tied to a branch; cashiers and order captains work in its sales department */
const BR_ROLES=['brmgr','brhead','brsup'],CREW_ROLES=['waiter','runner','hbarista','barista','chef','worker'],STAFF_ROLES=['cashier','captain',...CREW_ROLES];
/* jobs that belong to one branch */
const CHEFS=['headchef','execchef'];
const needBr=r=>BR_ROLES.includes(r)||STAFF_ROLES.includes(r)||['whead','headchef'].includes(r);
/* jobs that can be limited to some branches; without any, all of them */
const optBr=r=>['maint','execchef'].includes(r);
/* roles of the earlier version, tied to one department: they keep working until the main user picks a new role */
const LEGACY_ROLES=['supervisor','head'];
const ACTIVE_ROLES=['owner','ceo','opsmgr',...BR_ROLES,...CHEFS,...STAFF_ROLES,'accountant','whead','procurement','maint','hr',...LEGACY_ROLES];
const UNITS=['kg','g','portions','pcs','L'];
const CHOOSE='— اختر · Choose —';

/* ---------- language: Arabic, English, or both ---------- */
/* light, dark, or the same as the phone */
let THEME=(()=>{try{return localStorage.getItem('kq-theme')||'auto'}catch(err){return 'auto'}})();
const drawTheme=()=>{document.documentElement.style.colorScheme=THEME==='light'||THEME==='dark'?THEME:'';document.querySelectorAll('#themeSeg [data-th]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.th===THEME?'true':'false'))};
drawTheme();
let LANG=(()=>{try{return localStorage.getItem('kq-lang')||''}catch(err){return ''}})();
if(!['ar','en','both'].includes(LANG))LANG=/^ar/i.test(navigator.language||'')?'ar':'en';
const AR_RE=/[\u0600-\u06FF]/;
/* "Arabic · English" → [Arabic, English]; anything else → null */
function splitBi(t){const i=t.indexOf(' · ');if(i<1)return null;const a=t.slice(0,i),b=t.slice(i+3);return AR_RE.test(a)&&!AR_RE.test(b)&&/[A-Za-z]/.test(b)?[a,b]:null}
const pickLang=t=>{const s=splitBi(t);return !s||LANG==='both'?t:LANG==='ar'?s[0]:s[1]};
const L=(ar,en)=>LANG==='ar'?ar:LANG==='en'?en:ar+' · '+en;
const lab=(arr,k)=>{const a=arr.find(x=>x[0]===k);return a?L(a[1],a[2]):(k||'')};
const opts=(arr,sel,blank)=>(blank?`<option value="">${esc(blank)}</option>`:'')+arr.map(a=>`<option value="${esc(a[0])}"${a[0]===sel?' selected':''}>${esc(a[1])} · ${esc(a[2])}</option>`).join('');
const deptOf=id=>DEPTS.find(d=>d.id===id)||{id,ar:id||'—',en:'',b:'',sales:false};
const dname=id=>{const d=deptOf(id);return d.ar+(d.en?' · '+d.en:'')};
const deptL=id=>{const d=deptOf(id);return d.en?L(d.ar,d.en):d.ar};
const deptS=id=>{const d=deptOf(id);return d.sh?L(d.sh[0],d.sh[1]):deptL(id)};
const isUrgent=i=>!!i.allergy||i.urg==='high';
const menuName=m=>m[0]+' · '+m[1];
const menuFind=v=>{v=String(v||'').trim().toLowerCase();return v?MENU.find(m=>menuName(m).toLowerCase()===v||m[0].toLowerCase()===v||m[1]===v):null};

/* ---------- Firebase ---------- */
const CFG=window.FIREBASE_CONFIG||{};
const CONFIGURED=!!(window.firebase&&CFG.apiKey&&CFG.projectId&&!/PASTE|YOUR_/i.test(CFG.apiKey+CFG.projectId));
let auth=null,fs=null,DB=null,FV=null,messaging=null;
/* includeMetadataChanges: a list that is still empty on the server must stop showing Loading… */
const META={includeMetadataChanges:true};
if(CONFIGURED){
  firebase.initializeApp(CFG);
  auth=firebase.auth();fs=firebase.firestore();DB=fs;FV=firebase.firestore.FieldValue;
  try{fs.enablePersistence({synchronizeTabs:true}).catch(()=>{})}catch(err){}
}

/* ---------- state ---------- */
let fbUser=null,me=null,role=null,current='',dataKey='',userUnsub=null,triedOwner=false,pendingName='';
let users={},sums=[],sumReady=false,dataSubs=[];
let aFinal=false,nFilter='open',authMode='in';
let rDraft={waste:[]};
const photoCache={},voiceCache={};
let editing=null;
const isMgmt=()=>role==='owner'||role==='ceo'||role==='opsmgr';
const myDept=()=>me&&me.dept||'';
const myBranch=()=>role==='whead'?(me&&me.branch)||'wh':(me&&me.branch)||(myDept()?deptOf(myDept()).b:'');
/* the main branch first, then any others the main user added */
const myBranches=()=>me?userBranches(Object.assign({},me,{role})):[];
const myDepts=()=>uniq([myDept(),...((me&&me.depts)||[])]).filter(d=>ALL_DEPTS.includes(d));
/* ---------- who sends and who reads what (the database rules say the same) ----------
   Notes and reports are private: the person who sent them, the CEO, the operations manager and the main user.
   The accountant also reads closings and bills, HR penalties, procurement bills. Anyone else only with the
   "notes and reports" permission the main user gives in Team. */
const ALL_DEPTS=DEPTS.map(d=>d.id);
const uniq=a=>[...new Set(a)];
/* closed places: kept for reading, never offered for sending */
const openDepts=l=>l.filter(d=>!deptOf(d).off);
const brDepts=b=>DEPTS.filter(d=>d.b===b).map(d=>d.id);
const salesDeptsOf=b=>DEPTS.filter(d=>d.b===b&&d.sales&&!(d.off&&!(BRANCHES.find(x=>x.id===b)||{}).off)).map(d=>d.id);
/* the department someone works in: a chef in the branch's kitchen, the others where the guests are */
const crewDept=(r,b)=>{const l=DEPTS.filter(d=>d.b===b&&d.cat!=='housing'&&!d.off),k=l.find(d=>d.cat==='kitchen'),s=l.find(d=>d.sales);return ((r==='chef'?k||s:s||l[0])||{}).id||''};
const isCrew=()=>CREW_ROLES.includes(role);
const kitchensOf=b=>DEPTS.filter(d=>d.b===b&&d.cat==='kitchen'&&!d.off).map(d=>d.id);
const brandIs=b=>(BRANCHES.find(x=>x.id===b)||{}).brand||'';
/* every branch of a person. For maintenance and the executive chef an empty list means all */
function userBranches(u){const l=(u.branches||[]).filter(b=>BRANCHES.some(x=>x.id===b));
  return optBr(u.role)?l:uniq([u.branch||(u.dept?deptOf(u.dept).b:'')||(u.role==='whead'?'wh':''),...l]).filter(Boolean)}
/* what follows from the job and the branches: the departments someone works in, and what a chef reads.
   Written in the person's record by the main user's app, because the database rules read it there */
function derive(u){
  const bs=userBranches(u),r=u.role,open=b=>!(BRANCHES.find(x=>x.id===b)||{}).off;
  let depts=CREW_ROLES.includes(r)?bs.map(b=>crewDept(r,b)):STAFF_ROLES.includes(r)?bs.map(b=>salesDeptsOf(b)[0]):r==='whead'?bs.map(whOf):[];
  const area=r==='execchef'?(bs.length?bs:BRANCHES.filter(b=>b.brand!=='QAF'&&open(b.id)).map(b=>b.id)):bs;
  if(CHEFS.includes(r))depts=area.flatMap(kitchensOf);
  depts=uniq(depts.filter(Boolean));
  const all=area.flatMap(brDepts),brands=uniq(bs.map(brandIs).filter(Boolean));
  return {dept:STAFF_ROLES.includes(r)||r==='whead'||r==='headchef'?depts[0]||'':'',depts:CHEFS.includes(r)||depts.length>1?depts:[],
    branches:optBr(r)||bs.length>1?bs:[],brands:brands.length>1?brands:[],
    seeN:CHEFS.includes(r)?uniq([...depts,...(r==='execchef'&&u.xn===true?all:[])]):[],seeF:r==='execchef'&&u.xf===true?all:[]};
}
/* extra permissions the main user gives in Team, whatever the job */
const can=k=>!!me&&me[k]===true&&ACTIVE_ROLES.includes(role);
/* who may take something out of the app: management everything, the accountant the money, HR the penalties;
   the others only when the main user ticks it in Team, and only what they can already read. Penalties: management and HR only */
const canDown=c=>isMgmt()||(c==='staff'?role==='hr':can('dl')||(role==='accountant'&&['money','buys','stock','deps','hand','fin','drinks'].includes(c))||(role==='hr'&&c==='drinks'));
const anyDown=()=>isMgmt()||can('dl')||['accountant','hr'].includes(role);
const isMaintP=()=>role==='maint'||can('mnt');
const maintDepts=()=>role==='maint'&&myBranches().length?myBranches().flatMap(brDepts):ALL_DEPTS;
/* the branch manager and officer: notes of the branch's staff, and its maintenance requests */
const leadBranch=()=>['brmgr','brhead'].includes(role)?myBranches().flatMap(brDepts):[];
/* where this person writes notes */
function sendDepts(){
  if(isMgmt())return ALL_DEPTS;
  if(BR_ROLES.includes(role))return myBranches().flatMap(brDepts);
  if(CREW_ROLES.includes(role)||CHEFS.includes(role))return myDepts();
  if(STAFF_ROLES.includes(role)){const l=myDepts().filter(d=>deptOf(d).sales);return l.length?l:salesDeptsOf(myBranch()).slice(0,1)}
  if(role==='whead')return myDepts().length?myDepts():['wh'];
  if(['head','supervisor'].includes(role)&&myDept())return [myDept()];
  return [];
}
/* the accountant, HR, procurement and maintenance write notes about any department, and read only their own (maintenance also the maintenance requests) */
const OFFICE_ROLES=['accountant','hr','procurement','maint'];
const leadDepts=sendDepts,noteDepts=()=>role==='maint'?maintDepts():OFFICE_ROLES.includes(role)?ALL_DEPTS:sendDepts();
const extraSee=()=>isMgmt()||!me||!Array.isArray(me.see)?[]:me.see.filter(d=>ALL_DEPTS.includes(d));
/* a chef reads notes apart from closings and bills */
const listSee=k=>isMgmt()||!me||!Array.isArray(me[k])?[]:me[k].filter(d=>ALL_DEPTS.includes(d));
const noteSee=()=>uniq([...extraSee(),...listSee('seeN')]),moneySee=()=>uniq([...extraSee(),...listSee('seeF')]);
const readsNotes=()=>isMgmt()||noteSee().length>0,readsMoney=()=>isMgmt()||moneySee().some(d=>deptOf(d).sales);
const DRINK_DEPTS=DEPTS.filter(d=>d.cat!=='housing').map(d=>d.id);
const cashSendDepts=()=>role==='owner'?SALES_DEPTS:BR_ROLES.includes(role)?myBranches().flatMap(salesDeptsOf):role==='cashier'||((role==='captain'||isCrew())&&can('cls'))?sendDepts().filter(d=>deptOf(d).sales):['head','supervisor'].includes(role)&&deptOf(myDept()).sales?[myDept()]:[];
const buySendDepts=()=>role==='procurement'||role==='owner'?ALL_DEPTS:isCrew()||['ceo','opsmgr','accountant','hr','captain'].includes(role)?[]:sendDepts();
/* penalties: HR, the main user, the CEO, the operations manager and branch managers; the others when allowed in Team */
const PEN_AUTO=['ceo','opsmgr','brmgr'],PEN_ROLES=['brhead','brsup','whead',...CHEFS,...LEGACY_ROLES];
const penSendDepts=()=>role==='hr'||role==='owner'?ALL_DEPTS:PEN_AUTO.includes(role)?sendDepts():can('pen')&&PEN_ROLES.includes(role)?sendDepts():[];
/* staff log their own; the branch manager, officer and supervisor log anyone's */
const drinkTeam=()=>role==='owner'||BR_ROLES.includes(role)||['head','supervisor'].includes(role);
const drinkSendDepts=()=>drinkTeam()||STAFF_ROLES.includes(role)||CHEFS.includes(role)?DRINK_DEPTS.filter(d=>sendDepts().includes(d)):[];
/* the warehouse and the main kitchen: purchases, returns to the supplier, waste and expiry; no sales */
/* a branch without sales (a warehouse, the main kitchen) is followed by its bills, returns and waste */
const isStock=b=>BRANCHES.some(x=>x.id===b)&&!DEPTS.some(d=>d.b===b&&d.sales);
const STOCK_DEPTS=DEPTS.filter(d=>d.cat==='warehouse'||(isStock(d.b)&&d.cat!=='housing')).map(d=>d.id);
const whOf=b=>(DEPTS.find(d=>d.b===b&&d.cat==='warehouse'&&!d.off)||{}).id||'';
const stockSendDepts=()=>buySendDepts().filter(d=>STOCK_DEPTS.includes(d));
/* bank deposits: whoever the main user allowed in Team */
const depSendDepts=()=>role==='owner'?SALES_DEPTS:me&&me.dep===true&&ACTIVE_ROLES.includes(role)?depMine():[];
/* cash handed over: whoever sends closings gives it, whoever may deposit receives it */
const handSendDepts=()=>cashSendDepts();
/* end-of-day reports: departments without a cashier (sales departments send the closing) */
const repAll=()=>openDepts(isCrew()||['ceo','opsmgr','cashier','captain','execchef'].includes(role)?[]:sendDepts().filter(d=>!deptOf(d).sales));
/* a housing has its own weekly check instead of the end-of-day report */
const repDepts=()=>repAll().filter(d=>deptOf(d).cat!=='housing'),houseDepts=()=>repAll().filter(d=>deptOf(d).cat==='housing');
/* departments where this person reads everything of a kind */
function fullDepts(c){
  const see=moneySee();
  if(c==='notes')return isMgmt()?ALL_DEPTS:noteSee();
  if(c==='money')return isMgmt()||role==='accountant'?SALES_DEPTS:see.filter(d=>deptOf(d).sales);
  if(c==='buys')return isMgmt()||['accountant','procurement'].includes(role)?ALL_DEPTS:see;
  if(c==='staff')return isMgmt()||role==='hr'?ALL_DEPTS:[];
  if(c==='stock')return isMgmt()||['accountant','procurement'].includes(role)?STOCK_DEPTS:STOCK_DEPTS.filter(d=>see.includes(d)||(CHEFS.includes(role)&&myDepts().includes(d)));
  if(c==='deps')return isMgmt()||role==='accountant'?SALES_DEPTS:[];
  if(c==='hand')return isMgmt()||role==='accountant'?SALES_DEPTS:[];
  if(c==='drinks')return isMgmt()||['accountant','hr'].includes(role)?DRINK_DEPTS:drinkTeam()?DRINK_DEPTS.filter(d=>sendDepts().includes(d)):[];
  if(c==='fin')return isMgmt()||role==='accountant'?['_']:[];
  return [];
}
/* … and where they read only what they sent themselves */
function ownDepts(c){
  const send=c==='notes'?uniq([...noteDepts(),...repAll()]):c==='money'?cashSendDepts():c==='buys'?buySendDepts():c==='staff'?penSendDepts():c==='stock'?stockSendDepts():c==='deps'?depSendDepts():c==='hand'?handSendDepts():[];
  const full=fullDepts(c);return send.filter(d=>!full.includes(d));
}
const readDepts=c=>uniq([...fullDepts(c),...ownDepts(c)]);
const readNoteDepts=()=>readDepts('notes'),cashDepts=()=>readDepts('money'),buyDepts=()=>readDepts('buys'),staffDepts=()=>readDepts('staff');
const drinkDepts=()=>fullDepts('drinks');
/* reads everything of a department, so can ask, star and forward */
const seesAll=(c,d)=>fullDepts(c).includes(d)||(c==='fin'&&readsFin());
const readsFin=()=>isMgmt()||role==='accountant';
const PLAN=document.documentElement.dataset.plan||'a';
const HOME={signedout:'auth',pending:'pending',off:'pending',config:'config',...(PLAN==='b'?{owner:'today',ceo:'today',opsmgr:'today',accountant:'finance',procurement:'buy',hr:'penalties',maint:'maint'}:{})};
const myName=()=>(me&&me.name)||(fbUser&&fbUser.email)||'';

/* ---------- fill lists ---------- */
/* "staff issue" moved to staff penalties; old notes of that kind still show */
let kStep='',kGrp='',kLast='';
const kindVal=()=>{const c=document.querySelector('input[name=i_kind]:checked');return c?c.value:''};
function drawKinds(dep){
  const cur=kindVal(),list=kgFor(dep),bi2=(a,e)=>`<span class="ar">${esc(a)}</span><span class="en">${esc(e)}</span>`;
  /* each category answers one question, and no example fits two of them */
  const EX={guest:[['من الأكل','About the food'],['من الخدمة','the service'],['من الانتظار','the wait']],orders:[['طبق غلط','Wrong plate'],['نسينا صنف','forgotten item'],['تأخير','delay'],['جودة الطبق','plate quality']],
    loss:[['صنف خلص','Item ran out'],['توريد تأخر','late supply'],['كراسي أو صحون ما تكفي','not enough chairs or plates'],['شيء انكسر أو خرب','something broken or spoiled']],care:[['جهاز عطلان','Broken equipment'],['تسريب','leak'],['كهرباء','electricity'],['النت أو نظام الكاشير','internet or the cashier system']],
    safe:[['مكان غير نظيف','Unclean area'],['حشرات','insects'],['إصابة','injury'],['أرضية زلقة','slippery floor']],visit:[['البلدية','Municipality'],['الدفاع المدني','civil defense'],['الغذاء والدواء','food authority']],other:[['مشكلة مالية','Money problem'],['نقص تدريب','lack of training'],['غرض ضائع','lost item'],['أي شيء ثاني','anything else']]};
  $('i_groups').innerHTML=list.map(g=>{const l=EX[g[0]];return `<button type="button" class="kg" data-kg="${g[0]}" style="--kc:${g[4]}"><span class="kgi">${kgIcon(g)}</span><span class="kgn"><b>${bi2(g[1],g[2])}</b><small>${bi2(l.map(k=>k[0]).join('، '),l.map(k=>k[1]).join(', '))}</small></span></button>`}).join('');
  $('i_kinds').innerHTML=list.map(g=>`<label><input type="radio" name="i_kind" id="ik_${kgNew(g)}" value="${kgNew(g)}"${kgNew(g)===cur?' checked':''}></label>`).join('');
  markTiles('i_kinds');showGroups();
}
drawKinds('');
$('i_dept').innerHTML=opts(DEPT_O);$('r_dept').innerHTML=opts(DEPT_O);
$('i_ch').innerHTML=opts(CHANNELS,'',CHOOSE);
$('i_action').innerHTML=opts(ACTIONS,'',CHOOSE);
$('i_reason').innerHTML=opts(COMP_R,'',CHOOSE);
$('i_urg').innerHTML=opts(URG,'med');
$('aBranch').innerHTML=opts(BR,'','كل الفروع · All');
{const t=bizDate();$('tDate').value=t;$('nFrom').value=addDays(t,-29);$('nTo').value=t;$('aFrom').value=addDays(t,-6);$('aTo').value=t;}

/* ---------- see the app as someone else (main user only) ----------
   Nothing about sign-in or permissions changes: it is still the main user's account, which reads all of this anyway.
   While it is on, the app only holds a copy of the database that can read. Every way of writing is refused here. */
let viewAs=null,viewStarting=false;
const PREVIEW_MSG='أنت تشاهد فقط، الإرسال متوقف. ارجع إلى حسابك للإرسال · You are only viewing; sending is off. Go back to your account to send.';
const VIEW_KEY='kq-view';
const refuse=()=>Promise.reject(Object.assign(new Error('preview'),{code:'preview'}));
function readOnlyDb(db){
  const D=r=>({id:r.id,path:r.path,get:(...a)=>r.get(...a),onSnapshot:(...a)=>r.onSnapshot(...a),set:refuse,update:refuse,delete:refuse,collection:p=>C(r.collection(p))});
  const C=c=>({path:c.path,get:(...a)=>c.get(...a),onSnapshot:(...a)=>c.onSnapshot(...a),where:(...a)=>c.where(...a),orderBy:(...a)=>c.orderBy(...a),limit:(...a)=>c.limit(...a),doc:id=>D(id?c.doc(id):c.doc()),add:refuse});
  return {doc:p=>D(db.doc(p)),collection:p=>C(db.collection(p)),runTransaction:refuse,batch:()=>{const b={set:()=>b,update:()=>b,delete:()=>b,commit:refuse};return b}};
}
const viewWant=()=>{try{return JSON.parse(sessionStorage.getItem(VIEW_KEY)||'null')}catch(err){return null}};
/* entering and leaving load the app again, so nothing typed or loaded moves from one person to the other */
function openAs(w){
  clearTimeout(sdT);
  try{if(w){localStorage.setItem('kq-draft',JSON.stringify(snap()));sessionStorage.setItem(VIEW_KEY,JSON.stringify(w))}else sessionStorage.removeItem(VIEW_KEY)}catch(err){note('المتصفح يمنع هذه الميزة هنا · The browser blocks this here');return}
  history.replaceState(null,'',location.pathname+location.search+(w?'':'#viewas'));location.reload();
}
/* only called for a confirmed main user; returns true when the app now shows someone else */
async function startViewAs(){
  const w=viewWant();if(!w)return false;
  let u=null;
  if(w.uid){try{const s=await DB.doc('users/'+w.uid).get();if(s.exists)u=s.data()}catch(err){}}
  else if(w.role&&ACTIVE_ROLES.includes(w.role)&&w.role!=='owner')u={name:ROLE_L[w.role]?L(...ROLE_L[w.role]):w.role,role:w.role,branch:w.branch||'',dept:'',see:[],dep:false};
  if(u&&!w.uid)Object.assign(u,derive(u));
  if(!u||u.role==='owner'||!ACTIVE_ROLES.includes(u.role)){try{sessionStorage.removeItem(VIEW_KEY)}catch(err){}note('لا يمكن مشاهدة هذا الحساب · This account cannot be viewed');return false}
  if(userUnsub){userUnsub();userUnsub=null}
  fs=readOnlyDb(DB);viewAs={uid:w.uid||'',real:fbUser};
  fbUser={uid:w.uid||'view-only',email:u.email||'',emailVerified:false};
  me=Object.assign({},u,{tokens:[]});
  document.body.classList.add('viewing');
  $('viewBar').hidden=false;drawViewBar();
  return true;
}
function drawViewBar(){if(!viewAs)return;$('viewHow').textContent=L('للمشاهدة فقط، الإرسال متوقف','Viewing only, sending is off');$('viewWho').textContent=L('تشاهد التطبيق مثل: ','Viewing the app as: ')+myName()+(ROLE_L[me.role]&&L(...ROLE_L[me.role])!==myName()?' — '+L(...ROLE_L[me.role]):'')+(myBranches().length&&!['whead'].includes(me.role)?' · '+myBranches().map(brL).join(L('، ',', ')):'')}
/* forms are stopped before they do anything */
document.addEventListener('submit',e=>{if(!viewAs)return;e.preventDefault();e.stopImmediatePropagation();note(PREVIEW_MSG);scrollTo({top:0})},true);

/* ---------- messages ---------- */
function say(id,msg,bad){const el=$(id);el.textContent=msg;el.style.color=bad?'var(--redt)':'var(--ok)';el.dataset.tone=!msg?'':bad?'bad':/…/.test(msg)?'wait':'ok'}
/* a new entry starts: the last "sent" message goes away */
['input','change'].forEach(t=>document.addEventListener(t,e=>{const f=e.target.closest&&e.target.closest('form'),m=f&&f.querySelector('.send .msg[data-tone=ok],.send2 .msg[data-tone=ok]');if(m){m.textContent='';m.dataset.tone=''}}));
let noteT=0;
function note(msg,ok){const n=$('note');clearTimeout(noteT);if(ok&&msg)noteT=setTimeout(()=>note(''),7000);n.textContent=msg||'';n.classList.toggle('on',!!msg);n.classList.toggle('ok',!!ok)}
const errText=err=>{
  const c=err&&err.code||'';
  if(c==='preview')return PREVIEW_MSG;
  if(c==='permission-denied')return 'ليس لديك صلاحية لهذا · You don\'t have permission for this';
  if(c==='resource-exhausted')return 'تجاوزنا الحد اليومي، حاول لاحقاً · Daily limit reached, try later';
  if(c==='unavailable')return 'لا يوجد اتصال، حاول مرة أخرى · No connection, try again';
  return 'لم يتم الحفظ، حاول مرة أخرى · Not saved, try again';
};
/* write, but don't hang when offline: Firestore keeps the write and sends it later */
function save(ref,data,opts){
  const p=opts?ref.set(data,opts):ref.set(data);
  p.catch(err=>{if(err&&err.code==='permission-denied')note(errText(err))});
  return Promise.race([p.then(()=>'ok'),new Promise(r=>setTimeout(()=>r('queued'),6000))]);
}
const QUEUED='حُفظ على جوالك وسيُرسل عند عودة الإنترنت · Saved on this phone; it will send when you are back online';

/* ---------- note form ---------- */
function markTiles(box){$(box).querySelectorAll('label').forEach(l=>l.classList.toggle('on',l.querySelector('input').checked))}
/* the note form opens in two steps: the category, then the rest of the form */
function showGroups(){
  const k=kindVal();
  if(k!==kLast||!kStep){kLast=k;if(k){kStep='done';kGrp=kgOf(k)}else kStep='group'}
  const g=KG.find(x=>x[0]===kGrp);
  $('i_groups').hidden=kStep!=='group';$('i_gback').hidden=kStep==='group';$('i_body').hidden=kStep!=='done';$('iBtn').style.display=kStep==='done'?'':'none';
  if(kStep!=='group'){$('i_gback').style.setProperty('--kc',g[4]);$('i_gback').innerHTML=`<span class="kgi">${kgIcon(g,22)}</span><b><span class="ar">${esc(g[1])}</span><span class="en">${esc(g[2])}</span></b><small>${esc(L('تغيير التصنيف','Change category'))}</small>`}
  $('i_nowT').innerHTML=k==='g_safe'?'<span class="ar">عاجل أو فيه إصابة: ينبّه الإدارة</span><span class="en">Urgent, or someone is hurt: alerts management</span>':'<span class="ar">عاجل: يحتاج تصرف الآن</span><span class="en">Urgent: needs action now</span>';
  {const w=[['مدير الفرع ومسؤوله','the branch manager and officer'],...(k&&chefsFor(k,$('i_dept').value).length?[['الشيف','the chef']]:[]),...(k&&buyersFor(k).length?[['مسؤول المشتريات','procurement']]:[]),...(k==='equipment'?[['مسؤول الصيانة','maintenance']]:[]),['الإدارة','management']];
    $('i_crew').innerHTML=`<span class="ar">تصل ملاحظتك إلى ${w.map(x=>x[0]).join(' و')}</span><span class="en">Your note goes to ${w.map(x=>x[1]).join(', ')}.</span>`}
  $('i_now').closest('label').hidden=k==='g_visit';$('i_visit').hidden=k!=='g_visit';$('i_penBox').hidden=kStep!=='group'||!penSendDepts().length;
  document.querySelectorAll('#fi [data-g]').forEach(el=>{el.hidden=!k||!G[el.dataset.g].includes(k)});
  priceHint();
}
function priceHint(){
  const m=menuFind($('i_item').value);
  $('i_price').textContent=m?`سعر المنيو · Menu price: ${m[2]} SAR`:'';
}
$('i_item').addEventListener('change',priceHint);
$('i_groups').addEventListener('click',e=>{const b=e.target.closest('[data-kg]');if(!b)return;const g=KG.find(x=>x[0]===b.dataset.kg),r=$('ik_'+kgNew(g));if(!r)return;r.checked=true;kStep='';showGroups();saveDraft();$('i_gback').focus({preventScroll:true})});
$('i_gback').onclick=()=>{kStep='group';showGroups();const b=document.querySelector(`#i_groups [data-kg="${kGrp}"]`);if(b)b.focus({preventScroll:true})};
$('i_kinds').addEventListener('change',()=>{kStep='';showGroups();saveDraft()});
/* one tick in plain sight, the same as "Urgent" under More details */
const drawNow=()=>{$('i_now').checked=$('i_urg').value==='high'};
$('i_allergy').addEventListener('change',()=>{if($('i_allergy').checked)$('i_urg').value='high';drawNow()});
$('i_now').addEventListener('change',()=>{$('i_urg').value=$('i_now').checked?'high':'med';saveDraft()});$('i_urg').addEventListener('change',drawNow);

/* ---------- report form ---------- */
const wasteRow=(w,i)=>`<div class="row" data-l="waste" data-i="${i}">
  <div class="rowhead">هدر ${i+1} · Waste ${i+1}<button type="button" class="x" data-del>حذف · Remove</button></div>
  <div class="grid sm">
    <div><label for="rw_i${i}">الصنف · Item</label><input id="rw_i${i}" data-k="item" value="${esc(w.item)}"></div>
    <div><label for="rw_q${i}">الكمية · Quantity</label><input id="rw_q${i}" data-k="qty" type="number" inputmode="decimal" min="0" step="0.01" value="${esc(w.qty)}"></div>
    <div><label for="rw_u${i}">الوحدة · Unit</label><select id="rw_u${i}" data-k="unit">${UNITS.map(u=>`<option${u===w.unit?' selected':''}>${u}</option>`).join('')}</select></div>
    <div><label for="rw_r${i}">السبب · Reason</label><select id="rw_r${i}" data-k="reason">${opts(WASTE_R,w.reason)}</select></div>
    <div><label for="rw_v${i}">القيمة التقريبية · Approx. value (SAR)</label><input id="rw_v${i}" data-k="value" type="number" inputmode="decimal" min="0" step="0.01" value="${esc(w.value)}"></div>
  </div></div>`;
function drawRows(){$('r_waste').innerHTML=rDraft.waste.map(wasteRow).join('')}
$('addWaste').onclick=()=>{rDraft.waste.push({item:'',qty:'',unit:'kg',reason:'expired',value:''});drawRows();saveDraft();$('rw_i'+(rDraft.waste.length-1)).focus()};
$('fr').addEventListener('click',e=>{
  if(!e.target.matches('[data-del]'))return;
  const row=e.target.closest('.row');rDraft[row.dataset.l].splice(+row.dataset.i,1);drawRows();saveDraft();
});
$('fr').addEventListener('input',e=>{
  const t=e.target,row=t.closest('.row');
  if(row&&t.dataset.k)rDraft[row.dataset.l][+row.dataset.i][t.dataset.k]=t.value;
});
$('fr').addEventListener('change',e=>{const t=e.target,row=t.closest('.row');if(row&&t.dataset.k)rDraft[row.dataset.l][+row.dataset.i][t.dataset.k]=t.value;if(t.id==='r_dept')toggleSales();saveDraft()});
function toggleSales(){
  const dp=deptOf($('r_dept').value),s=dp.sales;
  document.querySelectorAll('#fr [data-svc]').forEach(el=>el.hidden=!s);
  drawRepX();
  document.querySelectorAll('#fr [data-ord]').forEach(el=>el.hidden=!ORDER_CATS.has(dp.cat)||STOCK_DEPTS.includes(dp.id));
  document.querySelectorAll('#fr [data-nostock]').forEach(el=>el.hidden=STOCK_DEPTS.includes(dp.id));$('r_stockLink').hidden=!STOCK_DEPTS.includes(dp.id);
}
/* food-safety checks were part of the kitchen's report until 27 December 2026: only for showing those reports */
const FS_CHECKS=[['temp','درجات حرارة الثلاجات والفريزرات مسجّلة','Fridge and freezer temperatures logged'],['clean','جدول التنظيف منفّذ','Cleaning schedule done'],
  ['label','الأكل ملصّق ومؤرّخ (الأقدم أولاً)','Food labelled and dated (first in, first out)'],['recv','الطلبيات فُحصت عند الاستلام','Deliveries checked on arrival'],['hand','مغاسل الأيدي مجهزة','Hand-wash stations stocked']];
/* the payment fields of the cash report */
const SALES_IDS=['cash','mada','visa','mc','kapp','hunger','jahez','toyou','keeta','chefz'];
function prefillOps(){
  const d=$('r_date').value,dep=$('r_dept').value;
  const list=rows('notes').filter(x=>x.dept===dep&&x.t==='inc'&&x.date===d);
  const c={errors:list.filter(i=>ERR.has(i.kind)).length,delays:list.filter(i=>i.kind==='late').length,compl:list.filter(isCompl).length,cancel:list.filter(i=>i.kind==='void').length};
  let used=false;
  for(const k in c){const el=$(OPS_ID[k]);if(c[k]&&!el.value&&!el.closest('[hidden]')){el.value=c[k];used=true}}
  $('r_prefill').textContent=used?'بعض الأعداد مأخوذة من ملاحظات قسمك اليوم، عدّلها إذا لزم · Some counts come from your department\'s notes today; change them if needed.':'';
  const qn=rows('notes').filter(x=>x.dept===dep&&x.t==='quick'&&x.status!=='done').length;
  if(qn)$('r_prefill').textContent+=($('r_prefill').textContent?' ':'')+`ملاحظات سريعة لم تكتمل: ${qn}، أكملها قبل إرسال التقرير · ${qn===1?'1 quick note':qn+' quick notes'} to finish before you send the report.`;
}

/* ---------- photos ---------- */
function loadImg(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);res(im)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('image'))};im.src=u})}
async function toDataURL(file){
  let src;try{src=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(err){src=await loadImg(file)}
  const w=src.width||src.naturalWidth,h=src.height||src.naturalHeight;
  for(const [max,q] of [[1280,.72],[1024,.62],[800,.55],[640,.5]]){
    const s=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');
    c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext('2d').drawImage(src,0,0,c.width,c.height);
    const url=c.toDataURL('image/jpeg',q);
    if(url.length<850000)return url;
  }
  throw new Error('too big');
}
function hydratePhotos(){
  if(!fs)return;
  document.querySelectorAll('img[data-pid]:not([src])').forEach(img=>{
    const key=img.dataset.dept+'/'+img.dataset.pid;
    const put=u=>{if(typeof u==='string'&&u.startsWith('data:image/'))img.src=u};
    if(photoCache[key]){put(photoCache[key]);return}
    photoCache[key]='';
    fs.doc(`depts/${img.dataset.dept}/photos/${img.dataset.pid}`).get().then(s=>{if(s.exists){photoCache[key]=s.data().data;put(photoCache[key])}}).catch(()=>{delete photoCache[key]});
  });
  document.querySelectorAll('audio[data-vid]:not([src])').forEach(a=>{
    const key=a.dataset.dept+'/'+a.dataset.vid;
    const put=u=>{if(typeof u==='string'&&u.startsWith('data:audio/'))a.src=u};
    if(!a.dataset.w){a.dataset.w='1';a.addEventListener('error',()=>{if(a.getAttribute('src')&&!a.parentNode.querySelector('.cant'))a.insertAdjacentHTML('afterend','<small class="cant">لا يعمل على هذا الجهاز · Can\'t play on this phone</small>')})}
    if(voiceCache[key]){put(voiceCache[key]);return}
    if(voiceCache[key]==='')return;
    voiceCache[key]='';
    fs.doc(`depts/${a.dataset.dept}/voice/${a.dataset.vid}`).get().then(s=>{if(s.exists){voiceCache[key]=s.data().data;document.querySelectorAll(`audio[data-dept="${a.dataset.dept}"][data-vid="${a.dataset.vid}"]`).forEach(x=>{if(!x.getAttribute('src'))x.src=voiceCache[key]})}else delete voiceCache[key]}).catch(()=>{delete voiceCache[key]});
  });
}

/* ---------- voice recordings ---------- */
const VOICE_MAX=60;
const fmtSecs=n=>n==null?'':Math.floor(n/60)+':'+pad(n%60);
const blobToDataURL=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(b)});
const NO_MIC=err=>window.KQ_DEMO?'التسجيل الصوتي لا يعمل داخل تطبيق Claude. افتح رابط التجربة في Safari أو Chrome، أو اختر تسجيلاً من جوالك · Voice recording doesn\'t work inside the Claude app. Open the demo link in Safari or Chrome, or choose a recording from your phone.'
  :err&&err.name==='NotAllowedError'?'اسمح للتطبيق باستخدام الميكروفون من إعدادات الجوال، أو اختر تسجيلاً · Allow the microphone in your phone settings, or choose a recording.'
  :'الميكروفون غير متاح هنا، اختر تسجيلاً من جوالك · The microphone isn\'t available here; choose a recording from your phone.';
function makeRecorder(p){
  const clips=[],btn=$(p+'_rec'),lbl=$(p+'_recT'),msg=p+'_recMsg',alt=$(p+'_recAlt'),list=$(p+'_voices'),IDLE=lbl.textContent;
  let rec=null,stream=null,timer=0,t0=0;
  const draw=()=>{list.innerHTML=clips.map((c,i)=>`<div class="voice"><audio controls preload="metadata" src="${c.url}" aria-label="تسجيل ${i+1} · Recording ${i+1}"></audio><small>${fmtSecs(c.secs)}</small><button type="button" data-rmv="${i}">حذف · Remove</button></div>`).join('')};
  list.addEventListener('click',e=>{const b=e.target.closest('[data-rmv]');if(!b)return;const c=clips.splice(+b.dataset.rmv,1)[0];if(c)URL.revokeObjectURL(c.url);draw()});
  async function add(blob,secs){
    if(clips.length>=3){say(msg,'3 تسجيلات كحد أقصى · 3 recordings at most',1);return}
    let data;try{data=await blobToDataURL(blob)}catch(err){say(msg,'تعذر قراءة التسجيل · Couldn\'t read the recording',1);return}
    if(!/^data:audio\//.test(data)){data=data.replace(/^data:[^;,]*/,'data:audio/mp4')}
    if(data.length>850000){say(msg,'التسجيل طويل جداً، سجّل رسالة أقصر · Too long, record a shorter one',1);return}
    clips.push({url:URL.createObjectURL(blob),data,secs});draw();say(msg,'');
  }
  const stop=()=>{if(rec&&rec.state!=='inactive')rec.stop()};
  btn.onclick=async()=>{
    if(rec){stop();return}
    if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder)){alt.hidden=false;say(msg,NO_MIC(),1);return}
    try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(err){alt.hidden=false;say(msg,NO_MIC(err),1);return}
    const type=['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'].find(t=>{try{return MediaRecorder.isTypeSupported(t)}catch(err){return false}})||'';
    try{rec=new MediaRecorder(stream,Object.assign({audioBitsPerSecond:32000},type?{mimeType:type}:{}))}
    catch(err){try{rec=new MediaRecorder(stream)}catch(err2){stream.getTracks().forEach(t=>t.stop());alt.hidden=false;say(msg,NO_MIC(),1);return}}
    const chunks=[],r=rec;
    r.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
    r.onstop=async()=>{
      clearInterval(timer);stream.getTracks().forEach(t=>t.stop());btn.classList.remove('on');lbl.textContent=IDLE;rec=null;
      const secs=Math.max(1,Math.round((Date.now()-t0)/1000)),blob=new Blob(chunks,{type:r.mimeType||type||'audio/webm'});
      if(blob.size)await add(blob,secs);
    };
    r.start(1000);t0=Date.now();btn.classList.add('on');say(msg,'');
    const tick=()=>{const n=Math.round((Date.now()-t0)/1000);lbl.textContent=`إيقاف ${fmtSecs(n)} · Stop`;if(n>=VOICE_MAX)stop()};
    tick();timer=setInterval(tick,500);
  };
  $(p+'_audio').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(f)await add(f,null)});
  return {clips,busy:()=>!!rec,clear(){if(rec){rec.onstop=null;try{rec.stop()}catch(err){}clearInterval(timer);if(stream)stream.getTracks().forEach(t=>t.stop());rec=null;btn.classList.remove('on');lbl.textContent=IDLE}
    clips.splice(0).forEach(c=>URL.revokeObjectURL(c.url));draw();alt.hidden=true;say(msg,'')}};
}
const qRec=makeRecorder('q'),iRec=makeRecorder('i');

/* ---------- speak to write: the phone turns what you say into words in the box (Arabic or English) ----------
   It uses the phone's own speech recognition, free. It doesn't run during a voice recording:
   on many phones both can't use the microphone at once, and the recording would come out silent. */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let vLang=(()=>{try{return localStorage.getItem('kq-vlang')||''}catch(err){return ''}})();
if(!['ar-SA','en-US'].includes(vLang))vLang=LANG==='en'?'en-US':'ar-SA';
let dict=null,dictBtnEl=null;
/* small drawn icons for the buttons that have no words; each button says its name to screen readers */
const ICONS={mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',cam:'<path d="M4 8h3.2l1.6-2.5h6.4L16.800 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.200" r="3.500"/>',
  clip:'<path d="M20 11.500l-8 8a5 5 0 0 1-7-7l8.500-8.500a3.300 3.300 0 0 1 4.700 4.700L9.800 17a1.700 1.700 0 0 1-2.400-2.400l7.600-7.600"/>',down:'<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>',chat:'<path d="M4 20l1.400-4A8 8 0 1 1 8.500 19z"/><path d="M12 15V9M9.500 11.200L12 8.700l2.500 2.500"/>',
  star:'<path d="M12 3.500l2.600 5.400 5.900.800-4.300 4.100 1 5.900L12 16.900 6.800 19.700l1-5.900L3.500 9.700l5.900-.800z"/>',fwd:'<path d="M13.500 5.500L20.500 11.500l-7 6v-3.700C9 13.800 6 15.200 3.500 18.500 4.200 12.800 7.800 9.600 13.500 9.200z"/>',stop:'<rect x="6.500" y="6.500" width="11" height="11" rx="2" fill="currentColor"/>'};
const icon=(n,fill)=>`<svg viewBox="0 0 24 24" width="23" height="23" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
const DICT_SAY=()=>L('اكتب بصوتك','Speak to write');
function dictRow(id){return SR?`<div class="dictrow"><button type="button" class="dict icb" data-dict="${esc(id)}" aria-label="${esc(DICT_SAY())}" title="${esc(DICT_SAY())}">${icon('mic')}</button><button type="button" class="dlang" data-dlang aria-label="${esc(L('لغة الكلام','Speech language'))}">${vLang==='ar-SA'?'عربي':'English'}</button></div>`:''}
document.querySelectorAll('[data-dictate]').forEach(el=>el.insertAdjacentHTML('afterend',dictRow(el.id)));
function stopDict(){if(dict){try{dict.stop()}catch(err){}}}
document.addEventListener('click',e=>{
  const l=e.target.closest('[data-dlang]');
  if(l){vLang=vLang==='ar-SA'?'en-US':'ar-SA';try{localStorage.setItem('kq-vlang',vLang)}catch(err){}document.querySelectorAll('[data-dlang]').forEach(b=>b.textContent=vLang==='ar-SA'?'عربي':'English');const on=dictBtnEl;stopDict();if(on)setTimeout(()=>{if(on.isConnected&&!dict)on.click()},350);return}
  const b=e.target.closest('[data-dict]');if(!b)return;
  if(dict){const same=dictBtnEl===b;stopDict();if(same)return}
  if(document.querySelector('.qbtn.rec.on')){note(L('أوقف التسجيل الصوتي أولاً','Stop the voice recording first'));return}
  const el=$(b.dataset.dict);if(!el)return;
  const r=new SR();r.lang=vLang;r.continuous=true;r.interimResults=true;
  const base=el.value.trim()?el.value.trim()+' ':'';let fin='';
  r.onresult=ev=>{let mid='';for(let i=ev.resultIndex;i<ev.results.length;i++){const t=ev.results[i][0].transcript;if(ev.results[i].isFinal)fin+=t+' ';else mid+=t}
    el.value=(base+fin+mid).replace(/\s+/g,' ').trim();el.dispatchEvent(new Event('input',{bubbles:true}))};
  r.onerror=ev=>{const c=ev.error;if(c==='aborted')return;
    note(c==='not-allowed'||c==='service-not-allowed'?L('اسمح بالميكروفون والتعرف على الكلام في إعدادات الجوال (في الآيفون: Siri والإملاء)','Allow the microphone and speech recognition in the phone settings (on iPhone: Siri & Dictation)')
      :c==='no-speech'?L('لم أسمع كلاماً، حاول مرة أخرى','No speech heard, try again'):c==='network'?L('يحتاج إنترنت لتحويل الصوت إلى كلام','Turning voice into words needs the internet'):L('تعذّر تحويل الصوت إلى كلام على هذا الجوال','This phone couldn\'t turn the voice into words'))};
  r.onend=()=>{if(dict===r){dict=null;dictBtnEl=null}b.classList.remove('on');b.innerHTML=icon('mic');b.setAttribute('aria-label',DICT_SAY());el.dispatchEvent(new Event('change',{bubbles:true}))};
  try{r.start();dict=r;dictBtnEl=b;b.classList.add('on');b.innerHTML=icon('stop');b.setAttribute('aria-label',L('إيقاف','Stop'));note(L('تكلّم الآن…','Speak now…'),1)}catch(err){note(L('تعذّر تشغيل التحويل','Couldn\'t start'))}
});
addEventListener('hashchange',stopDict);
function thumbsHTML(ids,dept){return (ids||[]).length?`<div class="thumbs">${ids.map((p,n)=>`<img data-dept="${esc(dept)}" data-pid="${esc(p)}" alt="صورة ${n+1} · Photo ${n+1}">`).join('')}</div>`:''}
/* each voice note, with its words underneath when the phone could write them */
function voicesHTML(ids,dept,texts){return (ids||[]).length?`<div class="voices">${ids.map((v,n)=>`<div class="voice"><audio controls preload="none" data-dept="${esc(dept)}" data-vid="${esc(v)}" aria-label="تسجيل صوتي ${n+1} · Voice note ${n+1}"></audio>${texts&&texts[n]?`<p class="vtext" data-raw>“${esc(texts[n])}”</p>`:''}</div>`).join('')}</div>`:''}

/* ---------- quick notes: photo and voice now, details after the rush ---------- */
/* voice notes */
async function saveVoice(dept,items,extra){
  const kind='voice';
  const ids=[];let queued=false,lost=0;
  for(const x of items){
    try{const data=x.data,ref=fs.collection(`depts/${dept}/${kind}`).doc();
      if(await save(ref,Object.assign({data,uid:fbUser.uid,at:Date.now()},extra||{},x.secs!=null?{secs:x.secs}:{}))==='queued')queued=true;
      ids.push(ref.id);voiceCache[dept+'/'+ref.id]=data}catch(err){lost++}
  }
  return {ids,queued,lost};
}
/* keeps it with its writer: nobody else can read it until it is sent */
$('qBtn').onclick=async()=>{
  if(qRec.busy()){say('qMsg','أوقف التسجيل أولاً · Stop the recording first',1);return}
  if(!qPick.items.length&&!qRec.clips.length&&!val('q_memo')){say('qMsg','أضف صورة أو تسجيلاً أو كلمتين · Add a photo, a recording or a few words',1);return}
  if(!fs||!fbUser||!noteDepts().length)return;
  const dept=$('q_dept').value||noteDepts()[0],btn=$('qBtn');
  if(!noteDepts().includes(dept)){say('qMsg','اختر القسم · Choose the department',1);return}btn.disabled=true;say('qMsg','جاري الحفظ… · Saving…');
  try{
    const base=draftBase(),ref=fs.collection(`users/${fbUser.uid}/drafts`).doc(),fr=await saveFiles(base,qPick.items,{ref:ref.id});let lost=fr.lost+fr.big;
    for(const c of qRec.clips)try{const v=fs.collection(base).doc();await save(v,Object.assign({data:c.data,kind:'audio',parts:1,ref:ref.id,uid:fbUser.uid,at:Date.now()},c.secs!=null?{secs:c.secs}:{}));fileCache[base+'/'+v.id]=c.data;fr.files.push(Object.assign({id:v.id,kind:'audio'},c.secs!=null?{secs:c.secs}:{}))}catch(err){lost++}
    const r=await save(ref,{uid:fbUser.uid,at:Date.now(),date:bizDate(deptOf(dept).b),dept,memo:val('q_memo'),files:fr.files});
    qPick.clear();qRec.clear();$('q_memo').value='';
    say('qMsg',r==='queued'||fr.queued?QUEUED:lost?'حُفظت بدون بعض المرفقات · Saved without some attachments':'محفوظة عندك فقط ✓ نذكّرك بعد ساعتين ثم كل يوم · Saved, only you can see it ✓ We remind you in 2 hours, then every day',!!lost);
  }catch(err){say('qMsg',errText(err),1)}finally{btn.disabled=false}
};
$('qNow').onclick=async()=>{
  if(qRec.busy()){say('qMsg','أوقف التسجيل أولاً · Stop the recording first',1);return}
  if(!qPick.items.length&&!qRec.clips.length&&!val('q_memo')){say('qMsg','أضف صورة أو تسجيلاً صوتياً · Add a photo or a voice recording',1);return}
  if(!fs||!fbUser||!noteDepts().length)return;
  const dept=$('q_dept').value||noteDepts()[0],btn=$('qNow');
  if(!noteDepts().includes(dept)){say('qMsg','اختر القسم · Choose the department',1);return}btn.disabled=true;say('qMsg','جاري الإرسال… · Sending…');
  try{
    const lv=staffNote(),fx=lv.br?{b:true}:{},ph=await saveFiles(`depts/${dept}/photos`,qPick.items,fx),vo=await saveVoice(dept,qRec.clips,fx);
    const no=await takeNo(dept),r=await save(fs.collection(`depts/${dept}/notes`).doc(),{t:'quick',no,now:true,date:bizDate(deptOf(dept).b),at:Date.now(),dept,uid:fbUser.uid,byName:myName(),byRole:role,memo:val('q_memo'),photos:[],files:ph.files,voice:vo.ids,status:'open',...lv});
    qPick.clear();qRec.clear();$('q_memo').value='';
    const lost=ph.lost+ph.big+vo.lost;
    say('qMsg',r==='queued'||ph.queued||vo.queued?QUEUED:lost?'أُرسلت بدون بعض المرفقات · Sent without some attachments':lv.br?'وصلت مدير الفرع والإدارة ✓ أكمل تفاصيلها بعد الزحمة · The branch manager and management have it ✓ Add the details after the rush':'وصلت الإدارة ✓ أكمل تفاصيلها بعد الزحمة · Management has it ✓ Add the details after the rush',!!lost);
  }catch(err){say('qMsg',errText(err),1)}finally{btn.disabled=false}
};
function quickCard(q,mode){
  const dept=q._dept||q.dept;
  return `<article class="iss quick" data-dept="${esc(dept)}" data-id="${esc(q.id||'')}">
    ${noteTop(q,L('ملاحظة سريعة','Quick note'),q.status==='done'?'<span class="tag lg ok">✓ تمت المراجعة · Reviewed</span>':'<span class="tag lg a">بانتظار التفاصيل · Details to come</span>',q.now?'<span class="tag r">عاجلة · Urgent</span>':'')}
    ${noteSecH('ماذا حدث','What happened',(q.memo?`<p class="txt">${esc(q.memo)}</p>`:'')+voicesHTML(q.voice,dept,q.vtext))}
    ${noteSecH('الصور والملفات','Photos and files',thumbsHTML(q.photos,dept)+filesHTML(q.files,`depts/${dept}/photos`))}
    ${fbUser&&q.uid===fbUser.uid&&q.status!=='done'?'<div class="chips"><button class="btn small" type="button" data-finish>اكتب التفاصيل · Write the details</button><button class="btn ghost small" type="button" data-discard>حذف · Delete</button></div>':''}
    ${closeHTML({...q,mst:'',kind:''})}
  ${xfoot(q,mode)}</article>`;
}
function startFinish(q){
  editing={id:q.id,draft:!!q.draft,no:q.no||'',dept:q.dept,at:q.at,date:q.date,photos:q.photos||[],files:q.files||[],voice:q.voice||[]};
  $('i_date').value=q.date;
  if(q.memo&&!val('i_detail'))$('i_detail').value=q.memo;
  $('i_dept').value=q.dept;
  showEditing();saveDraft();
  if(location.hash==='#incident')route();else location.hash='#incident';
  scrollTo({top:0});
}
function showEditing(){
  const box=$('i_editing');
  if(!editing){box.hidden=true;box.innerHTML='';return}
  const t=fmtTime(editing.at);
  box.hidden=false;
  box.innerHTML=`<b class="ar">تكمل ملاحظة سريعة من الساعة ${esc(t)}</b><span class="en" dir="ltr">Finishing a quick note from ${esc(t)}. Choose what happened and write the details.</span>
    ${thumbsHTML(editing.photos,editing.dept)}${filesHTML(editing.files,editing.draft?draftBase():`depts/${editing.dept}/photos`)}${voicesHTML(editing.voice,editing.dept)}
    <button type="button" class="link" id="i_unedit">إلغاء الإكمال · Stop finishing</button>`;
  $('i_unedit').onclick=()=>{editing=null;showEditing()};
  hydratePhotos();hydrateFiles();
}
document.addEventListener('click',e=>{const im=e.target.closest('.thumbs img[data-pid]');if(im&&im.src)openLight(im)});
$('lbClose').onclick=()=>{$('lightbox').hidden=true};
$('lightbox').addEventListener('click',e=>{if(e.target.id==='lightbox')$('lightbox').hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('lightbox').hidden=true});

/* ======================================================================
   Branches and roles, the cashier daily report, purchases, the accountant's reports,
   penalties and HR decisions, Qaf staff drinks, messages, the side menu and the language switch.
   ====================================================================== */

/* ---------- lists ---------- */
const SHIFTS=[['morning','صباحي','Morning'],['evening','مسائي','Evening'],['night','ليلي','Night'],['day','يوم كامل','Full day']];
const PAID=[['till','كاش من الدرج','Cash from the till'],['petty','العهدة','Petty cash'],['own','من حسابي الشخصي','My own money'],['card','بطاقة الشركة','Company card'],['transfer','تحويل بنكي','Bank transfer'],['credit','آجل على المورد','On credit with the supplier']];
const BUY_FOR=[['kitchen','المطبخ','Kitchen'],['service','الصالة','Service'],['cafe','المقهى','Café'],['maint','الصيانة','Maintenance'],['clean','النظافة','Cleaning'],['housing','السكن','Accommodation'],['warehouse','مخزون المستودع','Warehouse stock'],['office','المكتب','Office'],['other','أخرى','Other']];
const PEN=[['verbal','تنبيه شفهي','Verbal warning'],['written','إنذار كتابي','Written warning'],['deduct','خصم من الراتب','Salary deduction'],['suspend','إيقاف عن العمل','Suspension'],['termination','إنهاء الخدمة','Termination'],['other','قرار آخر','Other decision'],['note','ملاحظة فقط','Note only']];
const APPS=[['kapp','تطبيق كنزو','Kenzo App'],['hunger','هنقرستيشن','HungerStation'],['jahez','جاهز','Jahez'],['toyou','تويو','ToYou'],['keeta','كيتا','Keeta'],['chefz','ذا شفز','The Chefz']];
const XTYPES=[['day','مطابقة يومية لفرع','Daily check of a branch'],['apps','مطابقة تطبيق توصيل','Delivery app check'],['other','تقرير آخر','Other report']];
const XT_ALL=[...XTYPES,['final','النسخة النهائية بعد المراجعة','Final copy after review']];
const XSTATUS=[['ok','مطابق','Matches'],['diff','يوجد فرق','Difference found'],['wait','بانتظار مستندات','Waiting for documents']];
const DRINK_NAMES=['لاتيه · Latte','أمريكانو · Americano','كابتشينو · Cappuccino','سبانش لاتيه · Spanish latte','آيس لاتيه · Iced latte','V60','ماتشا لاتيه · Matcha latte','شاي · Tea','ماء · Water'];
const ROLE_L={owner:['المستخدم الرئيسي','Main user'],ceo:['المدير التنفيذي','CEO'],opsmgr:['مدير التشغيل','Operations manager'],brmgr:['مدير الفرع','Branch manager'],
  brhead:['مسؤول الفرع','Branch officer'],brsup:['مشرف الفرع','Branch supervisor'],cashier:['كاشير','Cashier'],captain:['كابتن أوردر','Order captain'],waiter:['ويتر','Waiter'],runner:['رانر','Runner'],hbarista:['هيد باريستا','Head barista'],barista:['باريستا','Barista'],chef:['شيف','Chef'],worker:['عامل','Worker'],
  accountant:['المحاسب','Accountant'],whead:['مسؤول المستودع','Warehouse officer'],procurement:['مسؤول المشتريات','Procurement officer'],hr:['الموارد البشرية','HR'],maint:['مسؤول الصيانة','Maintenance officer'],
  execchef:['الشيف العمومي','Executive chef'],headchef:['هيد شيف','Head chef'],supervisor:['المشرف (قديم)','Supervisor (old)'],head:['رئيس قسم (قديم)','Head of department (old)'],
  pending:['بانتظار الموافقة','Waiting'],off:['موقوف','Access off']};
const isAcc=()=>role==='accountant',isHR=()=>role==='hr';
const fmtDay=ms=>ms?ksaDay(ms)+' '+fmtTime(ms):'';
const sgn=n=>(n>0?'+':'')+sar(n);
const brL=id=>{const b=BRANCHES.find(x=>x.id===id);return b?L(b.ar,b.en):id||''};
const deptsOfBranch=b=>DEPTS.filter(d=>d.b===b).map(d=>d.id);
const norm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');

/* ---------- language: Arabic, English or both ---------- */
/* set only when it changes: setting text is itself a change the observer sees */
function biOpt(o){const t=pickLang(o.dataset.bt);if(o.textContent!==t)o.textContent=t}
function biAttr(el){if(el.dataset.bph)el.setAttribute('placeholder',pickLang(el.dataset.bph));if(el.dataset.bal)el.setAttribute('aria-label',pickLang(el.dataset.bal))}
/* Interface text only. Names, notes and other things people type are never split. */
const CHROME='label,button,a.btn,option,h1,h2,h3,h4,p:not(.txt),.hint,.msg,.tag,.empty,.bigbtn b,.bigbtn span,.fig span,.fig small,.st,.wait,summary,th,.lbl,#note,.chip,.kv span,.calc,.totals div,.rowhead,.sub,.ng,.nl,.state,.reply,.alert,.lead,.br>span:first-child,.msgbar,.pill,.dep small';
const mkSpan=(c,t)=>{const s=document.createElement('span');s.className=c;s.textContent=t;if(c!=='sep')s.dir='auto';return s};
function langify(root){
  if(!root||root.nodeType!==1||root.closest('[data-raw]'))return;
  const els=root.matches(CHROME)?[root,...root.querySelectorAll(CHROME)]:[...root.querySelectorAll(CHROME)];
  for(const el of els){
    if(el.closest('[data-raw]'))continue;
    if(el.tagName==='OPTION'){if(!el.dataset.bt&&splitBi(el.textContent))el.dataset.bt=el.textContent;if(el.dataset.bt)biOpt(el);continue}
    el.querySelectorAll('.en').forEach(e=>{const f=e.firstChild;if(f&&f.nodeType===3&&/^\s*·\s/.test(f.nodeValue)){const m=f.nodeValue.match(/^\s*·\s+/)[0];f.nodeValue=f.nodeValue.slice(m.length);e.before(mkSpan('sep',' · '))}});
    const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('.ar,.en,.sep,[data-raw],textarea,select,option,output,.txt,.meta')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
    const todo=[];while(tw.nextNode())todo.push(tw.currentNode);
    for(const n of todo){
      const t=n.nodeValue,tt=t.trim();if(!tt)continue;
      const s=splitBi(tt);
      if(s){const lead=t.slice(0,t.indexOf(tt)),trail=t.slice(lead.length+tt.length);n.replaceWith(mkSpan('ar',lead+s[0]),mkSpan('sep',' · '),mkSpan('en',s[1]+trail));continue}
      if(AR_RE.test(t)&&[...n.parentElement.children].some(c=>c.classList.contains('en')))n.replaceWith(mkSpan('ar',t));
    }
  }
  const at=root.matches('[placeholder],[aria-label]')?[root,...root.querySelectorAll('[placeholder],[aria-label]')]:[...root.querySelectorAll('[placeholder],[aria-label]')];
  for(const el of at){
    if(el.closest('[data-raw]'))continue;
    const ph=el.getAttribute('placeholder'),al=el.getAttribute('aria-label');
    if(!el.dataset.bph&&ph&&splitBi(ph))el.dataset.bph=ph;
    if(!el.dataset.bal&&al&&splitBi(al))el.dataset.bal=al;
    if(el.dataset.bph||el.dataset.bal)biAttr(el);
  }
}
function setLang(l){
  LANG=l;try{localStorage.setItem('kq-lang',l)}catch(err){}
  const h=document.documentElement;h.dataset.lang=l;h.lang=l==='en'?'en':'ar';h.dir=l==='en'?'ltr':'rtl';
  document.querySelectorAll('option[data-bt]').forEach(biOpt);
  document.querySelectorAll('[data-bph],[data-bal]').forEach(biAttr);
  if(typeof drawSelects==='function'){drawSelects();arrBars()}
  $('langBtn').textContent=l==='en'?'عربي':'English';
  document.querySelectorAll('#langSeg [data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===l?'true':'false'));
  if(role&&role!=='config')route();else drawWho();drawViewBar();
}
new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(n=>{if(n.nodeType===1)langify(n);else if(n.nodeType===3&&n.parentElement)langify(n.parentElement.closest(CHROME)||n.parentElement)})}).observe(document.body,{childList:true,subtree:true});
$('langBtn').onclick=()=>setLang(LANG==='en'?'ar':'en');
$('themeSeg').addEventListener('click',e=>{const b=e.target.closest('[data-th]');if(!b)return;THEME=b.dataset.th;try{localStorage.setItem('kq-theme',THEME)}catch(err){}drawTheme()});
$('langSeg').addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(b)setLang(b.dataset.lang)});

/* ---------- side menu: what each person can open ---------- */
const noteWriter=()=>noteDepts().length>0;
const NAV=[
  {id:'home',ar:'الرئيسية',en:'Home',ok:()=>PLAN==='b'?!isMgmt()&&sendDepts().length>0:ACTIVE_ROLES.includes(role)},
  {id:'today',ttl:['التقرير اليومي','Daily report'],lab:()=>isMgmt()||readsMoney()?['التقرير اليومي والأسبوعي','Daily and weekly report']:['التقرير اليومي','Daily report'],ok:()=>readsNotes()||readsMoney()},
  {id:'notes',ar:'الملاحظات والمشاكل',en:'Notes and problems',ok:readsNotes,b:'crew'},
  {id:'crew',ar:'ملاحظات الموظفين',en:'Staff notes',ok:()=>leadBranch().length>0&&!leadBranch().every(d=>noteSee().includes(d)),b:'crew'},
  {id:'tasks',ar:'المهام',en:'Tasks',ok:()=>ACTIVE_ROLES.includes(role),b:'tk'},
  {id:'maint',ar:'طلبات الصيانة',en:'Maintenance requests',ok:()=>isMgmt()||isMaintP()||leadBranch().length>0,b:'mt'},
  {id:'devices',ar:'الأجهزة',en:'Devices',ok:()=>devPage()},
  {id:'search',hide:true,ar:'بحث',en:'Search',ok:()=>ACTIVE_ROLES.includes(role)},
  /* every section has its own Important on top; this page only gathers them */
  {id:'star',hide:true,ar:'المهم ★',en:'Important ★',ok:()=>readsNotes()||['accountant','procurement','hr'].includes(role)},
  {id:'finance',ar:'المبيعات والتقفيل',en:'Sales and closings',ok:()=>isAcc()||readsMoney(),b:'chk'},
  {id:'labour',ar:'الرواتب والمشتريات %',en:'Salaries and purchases %',ok:()=>readsFin()},
  {id:'buys',ar:'المشتريات',en:'Purchases',ok:()=>fullDepts('buys').length>0,b:'chkb'},
  {id:'drinks',ar:'مشروبات ووجبات الموظفين',en:'Staff drinks and meals',ok:()=>drinkDepts().length>0},
  {id:'penalties',ar:'الجزاءات والقرارات',en:'Penalties and decisions',ok:()=>isMgmt()||isHR()},
  {id:'mine',ar:'ما أرسلته',en:'What I sent',ok:()=>!isMgmt()&&(noteDepts().length>0||buySendDepts().length>0||penSendDepts().length>0||depSendDepts().length>0)},
  {id:'messages',ar:'الرسائل',en:'Messages',ok:()=>ACTIVE_ROLES.includes(role),b:'unread'},
  {id:'analysis',ar:'التحليل',en:'Analysis',ok:()=>isMgmt()},
  {id:'week',ar:'التقرير الأسبوعي',en:'Weekly report',ok:()=>isMgmt()},
  {id:'export',ar:'تنزيل التقارير',en:'Download reports',ok:()=>anyDown()},
  {id:'shares',ar:'سجل المشاركة والتنزيل',en:'Sharing record',ok:()=>isMgmt()},
  {id:'people',ar:'حسابات الموظفين',en:'Staff accounts',ok:()=>['ceo','opsmgr'].includes(role)},
  {id:'team',ar:'الفريق',en:'Team',ok:()=>role==='owner',b:'pend'},
  {id:'places',ar:'الفروع',en:'Branches',ok:()=>isMgmt()},
  {id:'repset',ar:'بنود تقرير نهاية اليوم',en:'End-of-day report items',ok:()=>isMgmt()},
  {id:'viewas',ar:'مشاهدة كموظف',en:'View as an employee',ok:()=>role==='owner'},
  {id:'quick',ar:'ملاحظة سريعة',en:'Quick note',ok:noteWriter,b:'dr'},
  {id:'incident',ar:'ملاحظة أو مشكلة',en:'Log a note',ok:noteWriter},
  {id:'cash',ar:'تقفيل اليوم',en:'Day closing',ok:()=>cashSendDepts().length>0},
  {id:'report',ar:'تقرير نهاية اليوم',en:'End-of-day report',ok:()=>repDepts().length>0},
  {id:'house',ar:'تفقد السكن الأسبوعي',en:'Weekly housing check',ok:()=>isMgmt()||houseDepts().length>0},
  {id:'buy',ar:'مشتريات',en:'Purchase',ok:()=>buySendDepts().length>0},
  {id:'stock',ar:'إرجاع، هدر، انتهاء صلاحية',en:'Return, waste, expiry',ok:()=>stockSendDepts().length>0},
  {id:'hand',ar:'تسليم كاش للإيداع',en:'Hand over cash',ok:()=>handSendDepts().length>0},
  {id:'dep',ar:'استلام وإيداع في البنك',en:'Receive and deposit',ok:()=>depSendDepts().length>0,b:'hand'},
  {id:'drink',ar:'مشروب أو وجبة موظف',en:'Staff drink or meal',ok:()=>drinkSendDepts().length>0},
  {id:'pen',lab:()=>isHR()?['قرار الموارد البشرية','HR decision']:['جزاء موظف','Staff penalty'],ok:()=>penSendDepts().length>0},
  {id:'review',ar:'المراجعة النهائية',en:'Final review',ok:()=>isAcc()||role==='owner',b:'rev'},
  {id:'accrep',ar:'تقرير المحاسب',en:'Accountant report',ok:()=>isAcc()||role==='owner'}
];
const navLab=n=>n.lab?n.lab():[n.ar,n.en];
function allowedView(v){
  if(v==='auth')return role==='signedout';
  if(v==='pending')return role==='pending'||role==='off';
  if(v==='config')return role==='config';
  if(v==='item')return !!openRef&&ACTIVE_ROLES.includes(role);
  if(v==='device')return !!openDev&&devPage();
  if(v==='drill')return !!drill&&ACTIVE_ROLES.includes(role);
  return NAV.some(n=>n.id===v&&n.ok());
}
/* ---------- the menu: by subject ----------
   Pages about one thing share one row. PLUS: the form that adds to a page is the + beside it.
   FAMS: pages that belong together open with tabs on top, the open one marked. */
const PLUS={notes:'incident',crew:'incident',maint:'incident',finance:'cash',buys:'buy',drinks:'drink',penalties:'pen',today:'report'};
const FAMS=[{ids:['today','week'],lab:['التقرير اليومي والأسبوعي','Daily and weekly report'],tabs:[['يومي','Daily'],['أسبوعي','Weekly']]},
  {ids:['incident','quick'],lab:['سجّل ملاحظة','Log a note'],tabs:[['ملاحظة كاملة','Full note'],['ملاحظة سريعة','Quick note']]},
  {ids:['buy','stock'],lab:['تسجيل مشتريات','Log a purchase'],tabs:[['مشتريات','Purchase'],['إرجاع، هدر، انتهاء صلاحية','Return, waste, expiry']]},
  {ids:['hand','dep'],lab:['الكاش والبنك','Cash and bank'],tabs:[['تسليم كاش','Hand over cash'],['استلام وإيداع','Receive and deposit']]},
  {ids:['review','accrep'],lab:['مراجعة المحاسب','Accountant review'],tabs:[['المراجعة النهائية','Final review'],['تقرير المحاسب','Accountant report']]}];
const I_={home:'<path d="M4 11l8-7 8 7v9h-5v-6h-6v6H4z"/>',tasks:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12.300l2.700 2.700L16 9.500"/>',messages:'<rect x="3.500" y="5.500" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',mine:'<path d="M4 12l16-7-6 16-3-6z"/>',
  notes:'<path d="M6 3.500h9l3.500 3.500v13.500H6z"/><path d="M9 10h6M9 13.500h6M9 17h3"/>',maint:'<path d="M20 7.500a5 5 0 0 1-6.600 5.300L7.200 19a2.100 2.100 0 0 1-3-3l6.200-6.200A5 5 0 0 1 16.500 4L13.700 6.800l.6 2.900 2.900.6z"/>',
  money:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.800"/><path d="M6 9.500v5M18 9.500v5"/>',buy:'<path d="M3 4.500h2.500l2.300 10.500h9.700L20 8H6.500"/><circle cx="9.500" cy="19" r="1.300"/><circle cx="16.500" cy="19" r="1.300"/>',
  staff:'<circle cx="9" cy="8" r="3.300"/><path d="M3 20c0-3.600 2.600-6 6-6s6 2.400 6 6M15.500 5a3.300 3.300 0 0 1 0 6M17.500 14.500c2.200.7 3.500 2.700 3.500 5.500"/>',rep:'<path d="M4 20V4M4 20h16"/><path d="M8.500 16.500v-4M12.500 16.500v-8M16.500 16.500v-6"/>',
  set:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'};
const MENU_G=[['','','',['home','tasks','messages','mine']],['notes','الملاحظات','Notes',['notes','crew','incident','quick']],['maint','الصيانة','Maintenance',['maint','devices']],
  ['money','المالية','Money',['finance','cash','hand','dep','review','accrep','labour']],['buy','المشتريات','Purchases',['buys','buy','stock']],
  ['staff','الموظفون','Staff',['drinks','drink','penalties','pen','team','people']],['rep','التقارير','Reports',['today','week','report','house','analysis','export']],['set','الإعدادات','Settings',['places','repset','shares','viewas']]];
const famOf=id=>FAMS.find(f=>f.ids.includes(id)),famOn=f=>f?f.ids.filter(allowedView):[];
/* the rows of one group for this person: {id, ids (all the pages it stands for), plus, lab} */
function menuRows(ids){
  const on=ids.filter(id=>NAV.some(n=>n.id===id&&!n.hide&&n.ok())),out=[],used=new Set();
  on.forEach(id=>{if(used.has(id))return;
    const f=famOn(famOf(id)),pl=PLUS[id],n=NAV.find(x=>x.id===id),r={id,ids:[id,...f.filter(x=>x!==id)],plus:pl&&allowedView(pl)?pl:'',lab:f.length>1&&famOf(id).lab||navLab(n)};
    /* a repair request is a note too, but the notes row stands for the note form */
    if(r.plus&&id!=='maint')famOn(famOf(pl)).concat(pl).forEach(x=>{if(!r.ids.includes(x))r.ids.push(x)});
    r.ids.forEach(x=>used.add(x));out.push(r)});
  return out;
}
let navOpen='',navFor='';
function buildNav(v){
  const G=MENU_G.map(([k,ar,en,ids])=>({k,ar,en,rows:menuRows(ids)})).filter(g=>g.rows.length),total=G.reduce((t,g)=>t+g.rows.length,0),fold=total>12;
  const at=G.find(g=>g.rows.some(r=>r.ids.includes(v)));if(navFor!==v+role){navFor=v+role;navOpen=at?at.k:''}
  const bi2=l=>`<span class="ar">${esc(l[0])}</span><span class="en">${esc(l[1])}</span>`,ic=k=>I_[k]?`<svg class="nic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I_[k]}</svg>`:'<i class="nic"></i>';
  const B=ids=>{const bs=uniq(ids.map(id=>(NAV.find(n=>n.id===id)||{}).b).filter(b=>b&&b!=='dr'));return ids.filter(id=>NEW_IN[id]).map(id=>`<b class="badge new" data-nw="${id}" hidden></b>`).join('')+bs.map(b=>`<b class="badge" data-b="${b}" hidden></b>`).join('')};
  const row=(r,k)=>{const add=r.plus?NAV.find(n=>n.id===r.plus):null,al=add&&(r.id==='maint'?['طلب صيانة','Maintenance request']:navLab(add));
    return `<div class="nr"><a class="ni" href="#${r.id}"${r.ids.includes(v)?' aria-current="page"':''}>${k?ic(k):''}<span class="nl">${bi2(r.lab)}</span><span class="navn">${B(r.ids)}</span></a>${add?`<a class="npl" href="#${r.plus}"${r.id==='maint'?' data-newmt':''} aria-label="${esc(L('أضف: ','Add: ')+L(al[0],al[1]))}">+${r.ids.includes('quick')?'<b class="badge" data-b="dr" hidden></b>':''}</a>`:''}</div>`};
  $('nav').innerHTML=G.map(g=>{
    if(!g.k)return g.rows.map(r=>row(r,r.id)).join('')+'<hr class="nhr">';
    if(g.rows.length===1)return row(g.rows[0],g.k);
    if(!fold)return `<div class="ng">${bi2([g.ar,g.en])}</div>`+g.rows.map(r=>row(r)).join('');
    const o=navOpen===g.k,all=g.rows.flatMap(r=>r.ids);
    return `<button type="button" class="ni ngb${at===g?' here':''}" data-ng="${g.k}" aria-expanded="${o}" aria-controls="ng_${g.k}">${ic(g.k)}<span class="nl">${bi2([g.ar,g.en])}</span><span class="navn">${o?'':B(all)}<i class="nar" aria-hidden="true"></i></span></button><div class="ngp" id="ng_${g.k}"${o?'':' hidden'}>${g.rows.map(r=>row(r)).join('')}</div>`}).join('');
  const cur=NAV.find(n=>n.id===v),cl=cur&&(cur.ttl||navLab(cur));
  $('pageTitle').textContent=cl?cl[0]+' · '+cl[1]:v==='item'||v==='drill'?'التفاصيل · Details':v==='device'?'بطاقة الجهاز · Device card':'';
  /* the tabs of pages that belong together */
  {const f=famOf(v),on=famOn(f);$('famTabs').hidden=on.length<2;if(on.length>1)$('famTabs').innerHTML=on.map(id=>{const t=f.tabs[f.ids.indexOf(id)],b=(NAV.find(n=>n.id===id)||{}).b;return `<a class="ntab" href="#${id}"${id===v?' aria-current="page"':''}>${bi2(t)}${b?`<b data-b="${b}" hidden></b>`:''}</a>`}).join('')}
  document.body.classList.toggle('nonav',!total);
  if(!total)setMenu(false);
  drawWho();updateBadges();
}
$('nav').addEventListener('click',e=>{const b=e.target.closest('[data-ng]');if(!b)return;navOpen=navOpen===b.dataset.ng?'':b.dataset.ng;buildNav(current);const n=document.querySelector(`#nav [data-ng="${b.dataset.ng}"]`);if(n){n.focus({preventScroll:true});n.scrollIntoView({block:'nearest'})}});
/* old links and alerts still open the right page */
const goneTo=v=>{if(v==='summary'&&isMgmt()){tMode='day';tBranch='';sumOpen=true;tPick=(sums[0]&&(sums[0].date||sums[0].id))||addDays(bizDate(),-1);return 'today'}if(v==='crew'&&!allowedView('crew')&&allowedView('notes'))return 'notes';return v};
function drawWho(){
  const r=ROLE_L[role],show=fbUser&&r&&!['pending','off'].includes(role);
  const where=(needBr(role)||optBr(role))&&role!=='whead'&&myBranches().length?' — '+myBranches().map(brL).join(L('، ',', ')):LEGACY_ROLES.includes(role)&&myDept()?' — '+deptL(myDept()):'';
  $('who').innerHTML=fbUser?`<b>${esc(myName())}</b>${show?esc(L(r[0],r[1])+where):''}`:'';
}
function updateBadges(){
  const live=c=>{const o=[];for(const d in (LIVE[c]||{}))if(!/^(mt|mo|to|br):/.test(d))LIVE[c][d].forEach(x=>o.push(x));return o};
  const c={crew:leadBranch().length&&!viewAs?crewNotes().filter(x=>x.status!=='done'&&!(x.seen||{})[fbUser.uid]).length:0,unread:unreadCount()+sharedNew(),dr:DRAFTS.length,tk:myTasks().length,mt:isMaintP()?rows('notes').filter(x=>isMt(x)&&['new','doing','parts'].includes(stageOf(x))).length:0,
    pend:role==='owner'?Object.values(users).filter(u=>u.role==='pending').length:0,
    hand:depSendDepts().length?rows('hand').filter(x=>x.st==='sent'&&forMe(x)).length:0,rev:isAcc()?reviewDays().length:0,
    chk:isAcc()?[...live('money').filter(x=>x.t!=='buy'),...live('deps')].filter(x=>!x.void&&!x.chk).length:0,
    chkb:isAcc()?[...live('money').filter(x=>x.t==='buy'),...live('buys'),...live('stock')].filter(x=>!x.void&&(!x.chk||(owedBack(x)&&canPayB(x)))).length:0};
  drawUrgBar();drawCashBar();
  for(const [i,c] of [['fClosePdf','money'],['fCsv','money'],['bPdf','buys'],['bCsv','buys'],['dCsv','drinks'],['pCsv','staff'],['tPdf','notes'],['tPrint','notes']])$(i).classList.toggle('nodl',!!viewAs||!canDown(c));
  document.querySelectorAll('[data-b]').forEach(b=>{const n=c[b.dataset.b]||0;b.hidden=!n;b.textContent=n});
  const nw=newCounts();document.querySelectorAll('[data-nw]').forEach(b=>{const n=nw[b.dataset.nw]||0;b.hidden=!n;b.textContent=n>99?'99+':n;b.setAttribute('aria-label',L(`جديد: ${n}`,`New: ${n}`))});
  $('menuBtn').classList.toggle('dot',!!(c.unread||c.pend||c.hand));
  drawTabs();
}
/* new urgent notes nobody here has opened yet: a bar on every page, for whoever receives them */
function drawUrgBar(){
  const pg=isMgmt()?'notes':!leadBranch().length?'':allowedView('crew')?'crew':'notes',el=$('urgBar');
  const n=!pg||viewAs||!fbUser||[PLAN==='a'?'home':pg,pg,'item'].includes(current)?0:(pg==='notes'?allItems():crewNotes()).filter(x=>x.t==='inc'&&urgOpen(x)&&x.uid!==fbUser.uid&&!(x.seen||{})[fbUser.uid]&&x.at>Date.now()-2*864e5).length;
  el.hidden=!n;if(n){el.href='#'+pg;el.textContent=L(`🚨 ملاحظات عاجلة لم تفتحها: ${n}`,n===1?'🚨 1 urgent note you have not opened':`🚨 ${n} urgent notes you have not opened`)}
}
function drawCashBar(){
  const l=fbUser&&!viewAs&&depSendDepts().length?rows('hand').filter(x=>x.st==='sent'&&forMe(x)):[],el=$('cashBar'),t=sar(sum(l,x=>x.gave));
  el.hidden=!l.length||[PLAN==='a'?'home':'dep','dep','hand'].includes(current);
  if(l.length)el.textContent='💵 '+(l.length===1?L(`عندك ${t} ريال للاستلام من ${l[0].byName||''}`,`${t} SAR waiting for you from ${l[0].byName||''}`):L(`عندك ${l.length} مبالغ للاستلام، المجموع ${t} ريال`,`${l.length} amounts waiting for you, ${t} SAR in total`));
}
/* what came to each section since this person last opened it on this phone (the first time: in the last day).
   Red numbers in the menu are things to do; these grey ones are only new */
const NEW_IN={
  notes:()=>allItems().filter(x=>x.t==='inc'||x.t==='quick'),
  maint:()=>isMaintP()?[]:rows('notes').filter(isMt),
  today:()=>allItems().filter(x=>x.t==='rep'),
  finance:()=>isAcc()?[]:[...rows('money').filter(x=>x.t==='cash'),...rows('deps'),...rows('fin')],
  buys:()=>isAcc()?[]:[...rows('buys'),...rows('stock')],
  penalties:()=>rows('staff')
};
let NV=null,nvUid='';
function newCounts(){
  const out={};if(!fbUser||viewAs)return out;
  const key='kq-nv-'+fbUser.uid,now=Date.now();
  if(nvUid!==fbUser.uid){nvUid=fbUser.uid;try{NV=JSON.parse(localStorage.getItem(key)||'null')}catch(err){NV=null}NV=NV||{first:now-864e5}}
  if(NEW_IN[current]&&!document.hidden){const old=NV[current]||0;NV[current]=now;if(now-old>3000)try{localStorage.setItem(key,JSON.stringify(NV))}catch(err){}}
  for(const v in NEW_IN)if(v!==current&&allowedView(v)){const from=NV[v]||NV.first;out[v]=NEW_IN[v]().filter(x=>(x.at||0)>from&&x.uid!==fbUser.uid&&!x.void).length}
  return out;
}
function setMenu(open){document.body.classList.toggle('menu',open);$('menuBtn').setAttribute('aria-expanded',open?'true':'false')}
$('menuBtn').onclick=()=>setMenu(!document.body.classList.contains('menu'));
$('scrim').onclick=()=>setMenu(false);
$('nav').addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});

/* a list redraws when anything changes: keep what is being typed, chosen or open in it */
function keepTyping(box,html){
  const el=$(box),kept={},opened=new Set();let focus=null,sel=null;
  const card=n=>{const c=n.closest('[data-id]');return c&&el.contains(c)?c.dataset.id:''};
  const key=n=>card(n)+'|'+(n.dataset.keep||n.id),fields=()=>[...el.querySelectorAll('input,textarea,select')].filter(n=>n.type!=='file'&&(n.dataset.keep||n.id));
  const dkey=d=>card(d)+'|'+(d.querySelector('summary')||d).textContent;
  fields().forEach(n=>{const tick=n.type==='checkbox';if(tick||n.value)kept[key(n)]=tick?n.checked:n.value;if(document.activeElement===n){focus=key(n);try{sel=[n.selectionStart,n.selectionEnd]}catch(err){}}});
  el.querySelectorAll('details[open]').forEach(d=>opened.add(dkey(d)));
  el.innerHTML=html;langify(el);
  el.querySelectorAll('details').forEach(d=>{if(opened.has(dkey(d)))d.open=true});
  fields().forEach(n=>{const k=key(n);if(k in kept){if(n.type==='checkbox')n.checked=kept[k];else n.value=kept[k]}
    if(k===focus){n.focus({preventScroll:true});if(sel&&sel[0]!=null)try{n.setSelectionRange(sel[0],sel[1])}catch(err){}}});
}
document.addEventListener('click',e=>{if(e.target.closest('[data-signout]'))signOutNow()});

/* ---------- data: the last week stays live; older days are read once, when a screen needs them ----------
   Live listeners on a short window keep the free Firebase plan's daily reads low. */
const LIVE_DAYS=7,MAX_DAYS=100;
const COLS=['notes','money','buys','staff','drinks','fin','stock','deps','hand'];
let LIVE={},OLD={},RDY={},oldFrom={},oldBusyN=0,msgs=[],msgReady=false,ownInbox=[],inReady=false;
const liveFrom=()=>addDays(bizDate(),-LIVE_DAYS);
/* each listener: [key, department, 'all' (everything) or 'me' (only what this person sent)] */
function colSubs(c){
  if(c==='fin')return readsFin()?[['_','_','all']]:[];
  /* branch staff allowed to read reports see closings and bills for 15 days; whoever sends a closing sees it for 3 (a branch manager 15).
     Nothing is deleted: "h3" and "h15" are turned on by the scheduled job, and the database rules check them */
  const lim=(c==='money'&&!isMgmt()&&role!=='accountant')||(c==='buys'&&!isMgmt()&&!['accountant','procurement'].includes(role)),full=fullDepts(c);
  const out=[...full.map(d=>[(lim?'h15:':'')+d,d,lim?'h15':'all']),...ownDepts(c).map(d=>c==='money'&&lim?['ow:'+d,d,role==='brmgr'?'o15':'o3']:['me:'+d,d,'me'])];
  if(c==='buys'&&lim)buySendDepts().filter(d=>full.includes(d)).forEach(d=>out.push(['me:'+d,d,'me']));
  /* a closing someone else sent in my name */
  if(c==='money'&&lim&&myBranches().length)myBranches().flatMap(salesDeptsOf).forEach(d=>out.push(['cu:'+d,d,'cu']));
  /* my own meals and drinks, whoever logged them */
  if(c==='drinks'&&!full.length)drinkSendDepts().forEach(d=>out.push(['de:'+d,d,'de']));
  /* cash handed to me by name; and older handovers without a name */
  if(c==='hand'&&!isMgmt()&&role!=='accountant'&&depSendDepts().length)SALES_DEPTS.forEach(d=>out.push(['h1:'+d,d,'h1'],['h2:'+d,d,'h2'],['h0:'+d,d,'h0']));
  /* notes: maintenance reads every maintenance request; a sender keeps their open requests however old; and what someone chose to show them */
  if(c==='notes'&&!isMgmt()){
    if(isMaintP())maintDepts().forEach(d=>out.push(['mt:'+d,d,'mt']));
    else leadBranch().forEach(d=>out.push(['mt:'+d,d,'mt']));
    leadBranch().forEach(d=>out.push(['br:'+d,d,'br'],['bo:'+d,d,'bo']));
    if(!isMaintP())noteDepts().forEach(d=>out.push(['mo:'+d,d,'mo']));
    toDepts().forEach(d=>out.push(['to:'+d,d,'to']));
  }
  return out;
}
/* people of a branch are shown notes of their branch; office roles of any department */
const toDepts=()=>OFFICE_ROLES.includes(role)||['whead','execchef'].includes(role)?ALL_DEPTS:myBranches().flatMap(brDepts);
const colDepts=c=>uniq(colSubs(c).map(x=>x[1]));
const lastDays=(n,to)=>{const a=[];for(let i=0;i<=n;i++)a.push(addDays(to||bizDate(),-i));return a};
/* only what I sent: two equality filters need no extra index in Firebase; if one is asked for anyway, read all I sent */
const ownAll={};
const colPath=(c,d)=>c==='fin'?'fin':`depts/${d}/${c}`;
const docOf=(c,d)=>x=>({id:x.id,_c:c,_dept:d==='_'?'':d,...x.data()});
function resetData(){mTab='in';mSel.clear();msgOpen.clear();ownInbox=[];PAYL=[];payOn=payRdy=payOpen=false;payM=payKey='';PMON={};$('lyForm').open=false;say('lyMsg','');DEVL={};DEVRDY={};devOn=false;for(const k in DEVC)delete DEVC[k];LIVE={};OLD={};RDY={};oldFrom={};oldBusyN=0;msgs=[];msgReady=false;ownInbox=[];inReady=false;DRAFTS=[];draftsReady=false;DIR={};mtOn=false;STAT=null;TASKS={};tkReady={};SHARES=[];shOn=shReady=false}
function startLive(){
  const from=liveFrom(),days=lastDays(LIVE_DAYS);
  COLS.forEach(c=>{LIVE[c]={};OLD[c]={};RDY[c]={};colSubs(c).forEach(([k,d,m])=>{
    const ref=fs.collection(colPath(c,d)),onS=s=>{LIVE[c][k]=s.docs.map(docOf(c,d));if(!s.metadata.fromCache)RDY[c][k]=true;renderSoon()};
    if(m==='all'){dataSubs.push(ref.where('date','>=',from).orderBy('date','desc').limit(1500).onSnapshot(META,onS,fail));return}
    const lq={h15:()=>ref.where('h15','==',false),o3:()=>ref.where('uid','==',fbUser.uid).where('h3','==',false),o15:()=>ref.where('uid','==',fbUser.uid).where('h15','==',false),cu:()=>ref.where('cashierUid','==',fbUser.uid).where('h3','==',false),
      h1:()=>ref.where('toUid','==',fbUser.uid).where('st','in',['sent','recv']),h2:()=>ref.where('toUid','==',fbUser.uid).where('date','in',days),h0:()=>ref.where('toUid','==','').where('st','in',['sent','recv'])}[m];
    if(lq){dataSubs.push(lq().limit(600).onSnapshot(META,onS,fail));return}
    const sub=(q,again)=>dataSubs.push(q.onSnapshot(META,onS,e=>{if(again&&e&&e.code==='failed-precondition'){ownAll[c+k]=true;again()}else fail(e)}));
    /* notes of the branch: the last 30 days, and the open ones however old */
    if(m==='br'||m==='bo'){const q=ref.where('br','==',true);sub((m==='br'?q.where('date','in',lastDays(29)):q.where('status','==','open')).limit(500),()=>sub(q.limit(500)));return}
    if(m==='to'){const q=ref.where('to','array-contains',fbUser.uid);sub(q.where('date','in',lastDays(29)).limit(300),()=>sub(q.limit(300)));return}
    if(m==='de'){dataSubs.push(ref.where('empUid','==',fbUser.uid).limit(400).onSnapshot(META,onS,fail));return}
    if(m==='mt'){dataSubs.push(ref.where('kind','==','equipment').limit(400).onSnapshot(META,onS,fail));return}
    if(m==='mo'){dataSubs.push(ref.where('uid','==',fbUser.uid).where('kind','==','equipment').where('status','==','open').limit(100).onSnapshot(META,onS,fail));return}
    sub(ref.where('uid','==',fbUser.uid).where('date','in',days),()=>sub(ref.where('uid','==',fbUser.uid).limit(400)));
  })});
  if(fbUser){if(viewAs)msgReady=inReady=draftsReady=true;else{subMsgs();subDrafts();subOldSent()}subLogos();subDir();subTasks()}
}
function rows(c){
  const out=[],seen=new Set();
  /* one record can come from more than one listener */
  for(const from of [LIVE[c]||{},OLD[c]||{}])for(const d in from)from[d].forEach(x=>{const k=x._dept+'/'+x.id;if(!seen.has(k)){seen.add(k);out.push(x)}});
  return out.sort((a,b)=>(b.at||0)-(a.at||0));
}
const ready=c=>colSubs(c).every(x=>RDY[c]&&RDY[c][x[0]]);
const olderBusy=()=>oldBusyN>0;
function needFrom(from){
  if(!fs||!from||!dataKey)return;
  const lf=liveFrom();if(from>=lf)return;
  const min=addDays(bizDate(),-MAX_DAYS);if(from<min)from=min;
  COLS.forEach(c=>{
    const have=oldFrom[c]||lf;if(from>=have)return;
    oldFrom[c]=from;
    const n=daysBetween(from,addDays(have,-1)),dates=lastDays(n-1,addDays(have,-1));
    colSubs(c).forEach(([k,d,m])=>{
      const add=s=>{OLD[c]=OLD[c]||{};OLD[c][k]=(OLD[c][k]||[]).concat(s.docs.map(docOf(c,d)))};
      if(!['all','me'].includes(m))return;
      const ref=fs.collection(colPath(c,d)),qs=[];
      if(m==='all')qs.push(ref.where('date','>=',from).where('date','<',have));
      else if(!ownAll[c+k])for(let i=0;i<dates.length;i+=30)qs.push(ref.where('uid','==',fbUser.uid).where('date','in',dates.slice(i,i+30)));
      qs.forEach(q=>{oldBusyN++;q.get().then(add).catch(()=>{if(oldFrom[c]===from)oldFrom[c]=have}).finally(()=>{oldBusyN--;renderSoon()})});
    });
  });
}
/* ---------- notes kept to oneself: only their writer can read them, not even the main user ---------- */
let DRAFTS=[],draftsReady=false,STAT=null,mtOn=false,DIR={};
const DRAFT_DAYS=60;
const draftBase=()=>`users/${fbUser.uid}/dfiles`;
/* closings no longer shown to whoever sent them: only the day and the shift stay, written by the scheduled job */
let OLDSENT=[];
function subOldSent(){OLDSENT=[];if(cashSendDepts().length&&!isMgmt())dataSubs.push(fs.collection(`users/${fbUser.uid}/old`).limit(200).onSnapshot(META,s=>{OLDSENT=s.docs.map(x=>({id:x.id,...x.data()})).sort((a,b)=>a.date<b.date?1:-1);if(current==='mine')renderSoon()},()=>{}))}
function subDrafts(){dataSubs.push(fs.collection(`users/${fbUser.uid}/drafts`).onSnapshot(META,s=>{DRAFTS=s.docs.map(x=>({id:x.id,...x.data()})).sort(sortInc);if(!s.metadata.fromCache)draftsReady=true;renderSoon()},fail))}
/* names and jobs of colleagues a note can be shown to: the same branch, and the office */
let DEPB={};
function subDir(){DEPB={};if(isMgmt())return;const l=role==='hr'?['office','mgmt']:OFFICE_ROLES.includes(role)||['whead','execchef'].includes(role)?['office']:uniq(['office',...myBranches()]);l.forEach(b=>dataSubs.push(fs.doc('dir/'+b).onSnapshot(s=>{DIR[b]=s.exists?s.data().list||[]:[];DEPB[b]=s.exists?s.data().dep||[]:[];{const m=new Map();Object.values(DEPB).flat().forEach(p=>m.set(p.id,p));DEPL=[...m.values()]}drawTo()},()=>{})))}
const DIR_OFFICE=['procurement','maint','whead','execchef'];
/* maintenance and the executive chef: the branches chosen for them, none = every branch. A warehouse officer: their warehouse */
const officeBr=u=>u.role==='whead'?(u.branches&&u.branches.length?u.branches:[u.branch||'wh']):['maint','execchef'].includes(u.role)?u.branches||[]:[];
function dirLists(us){
  /* "mgmt" is read by HR alone: only they, the CEO and operations may write to management */
  const out={office:[],mgmt:[]};BRANCHES.forEach(b=>{if(b.id!=='wh')out[b.id]=[]});
  Object.entries(us).sort((a,b)=>a[0]<b[0]?-1:1).forEach(([id,u])=>{const p={id,name:u.name||'',role:u.role};
    if(['owner','ceo','opsmgr'].includes(u.role))out.mgmt.push(p);
    else if(DIR_OFFICE.includes(u.role)){const bs=officeBr(u);out.office.push(bs.length?{...p,bs}:p)}
    else if([...BR_ROLES,'headchef',...STAFF_ROLES,...LEGACY_ROLES].includes(u.role))userBranches(u).forEach(b=>{if(out[b])out[b].push(p)})});
  return out;
}
/* the main user's app keeps these lists right when the team changes (the scheduled job does too) */
let dirKey='';
async function syncDir(){
  if(role!=='owner'||viewAs||!fs)return;const l=dirLists(users),dep=depPeople(users),k=JSON.stringify([l,dep]);if(k===dirKey)return;dirKey=k;
  for(const b in l)try{const s=await fs.doc('dir/'+b).get(),want={list:l[b],dep:depFor(b,dep)};if(!s.exists||JSON.stringify(s.data().list)!==JSON.stringify(want.list)||JSON.stringify(s.data().dep)!==JSON.stringify(want.dep))await fs.doc('dir/'+b).set(want)}catch(err){dirKey='';return}
}
/* the people of one branch: its own staff, and maintenance and the executive chef when they work in it. Nobody from another branch */
const peopleOf=b=>{const D=isMgmt()?dirLists(users):DIR,m=new Map();
  [...(D[b]||[]),...(D.office||[]).filter(p=>p.role==='whead'?(p.bs||['wh']).includes(b):['maint','execchef'].includes(p.role)&&(!p.bs||p.bs.includes(b)))].forEach(p=>m.set(p.id,p));return b?[...m.values()]:[]};
/* only who works in that branch: maintenance, the executive chef and the warehouse officer when it is one of theirs */
const ownPeople=b=>peopleOf(b).filter(p=>!DIR_OFFICE.includes(p.role)||(p.bs||(p.role==='whead'?['wh']:[])).includes(b));
const toPeople=i=>{const b=deptOf($(i==='r_to'?'r_dept':'i_dept').value).b;
  return ownPeople(b).filter(p=>!fbUser||p.id!==fbUser.uid).sort((a,b)=>String(a.name).localeCompare(String(b.name)))};
function drawTo(){
  $('i_crew').hidden=!staffNote().br||leadBranch().length>0;
  if(fbUser&&$('c_dept').options.length)drawCashier();if(fbUser&&$('h_dept').options.length)drawDepTo();
  ['i_to','r_to'].forEach(i=>{const l=toPeople(i),h=`<option value="">${esc(L('لا أحد غير الإدارة','Nobody besides management'))}</option>`+l.map(p=>`<option value="${esc(p.id)}">${esc(p.name+(ROLE_L[p.role]?' — '+L(...ROLE_L[p.role]):''))}</option>`).join('');
  const el=$(i),v=el.value;$(i+'Box').hidden=!l.length;if(el.dataset.h===h)return;el.dataset.h=h;el.innerHTML=h;if(v&&l.some(p=>p.id===v))el.value=v});
}
const toVal=i=>{const id=$(i).value,p=id&&toPeople(i).find(x=>x.id===id);return p?{to:[p.id],toNames:[p.name],toPush:true}:{}};
const toMe=x=>!!fbUser&&(x.to||[]).includes(fbUser.uid);
const sharedList=()=>isMgmt()||!fbUser?[]:rows('notes').filter(x=>toMe(x)&&!(x.toC||[]).includes(fbUser.uid)&&x.uid!==fbUser.uid);
const sharedNew=()=>viewAs?0:sharedList().filter(x=>!(x.seen||{})[fbUser.uid]).length;
/* who opened it: written once, when it is really opened */
const seenDone=new Set();
function markSeen(x){
  if(viewAs||!fbUser||document.hidden||itemCol(x)!=='notes'||x.uid===fbUser.uid||!(isMgmt()||toMe(x)||isLead(x))||(x.seen||{})[fbUser.uid]||seenDone.has(fbUser.uid+x.id))return;
  seenDone.add(fbUser.uid+x.id);fs.doc(`depts/${itemDept(x)}/notes/${x.id}`).update({['seen.'+fbUser.uid]:{at:Date.now(),name:myName()}}).catch(()=>{});
}
/* ✓ it reached this person, ✓✓ they opened it */
const ticks=v=>`<span class="rcv${v?' rd':''}" role="img" aria-label="${esc(v?L('فتحها','Opened'):L('وصلته','Received'))}"><span class="sr">${v?'✓✓':'✓'}</span><svg viewBox="0 0 26 16" width="26" height="16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8.500l4.500 4.500L15.500 3"/>${v?'<path d="M11 11.500l1.500 1.500L21.500 3"/>':''}</svg></span>`;
function seenHTML(x){
  if(!isMgmt()||itemCol(x)!=='notes')return '';
  const s=x.seen||{},nm=u=>(s[u]&&s[u].name)||(x.toNames||[])[(x.to||[]).indexOf(u)]||(users[u]&&users[u].name)||'—';
  /* it reached: whoever the writer chose, the branch's manager and officer for a staff note, and management unless it is still with the branch */
  const got=Object.entries(users).filter(([,u])=>['owner','ceo','opsmgr'].includes(u.role)||(x.br===true&&['brmgr','brhead'].includes(u.role)&&userBranches(u).includes(deptOf(itemDept(x)).b))).map(([id])=>id);
  const l=uniq([...(x.to||[]),...Object.keys(s),...got]).filter(u=>u!==x.uid).sort((a,b)=>((s[a]||{}).at||9e15)-((s[b]||{}).at||9e15));if(!l.length)return '';
  return `<ul class="sec seenl" data-raw>${l.map(u=>{const v=s[u];return `<li>${ticks(v)}<b>${esc(nm(u))}</b>${v?`<span class="muted">${esc(fmtDay(v.at))}</span>`:''}</li>`}).join('')}</ul>`;
}
/* copies attachments to where a note keeps them (from a private note, or to let one more person open them) */
async function copyFiles(files,src,dst,extra){
  const out=[];
  for(const f of files||[]){
    const s=await fs.doc(`${src}/${f.id}`).get();if(!s.exists)throw Object.assign(new Error('files'),{code:'files'});
    const v=s.data(),ref=fs.collection(dst).doc(),parts=v.parts||1,m=Object.assign({uid:fbUser.uid,at:Date.now()},extra||{});
    for(let n=1;n<parts;n++){const p=await fs.doc(`${src}/${f.id}~${n}`).get();if(!p.exists)throw Object.assign(new Error('files'),{code:'files'});await save(fs.doc(`${dst}/${ref.id}~${n}`),Object.assign({data:p.data().data,kind:'part'},m))}
    await save(ref,Object.assign({data:v.data,kind:v.kind||f.kind||'audio',name:v.name||f.name||'',parts},v.secs!=null?{secs:v.secs}:{},m));
    out.push(Object.assign({},f,{id:ref.id}));
  }
  return out;
}
async function dropDraft(q){
  const s=await fs.collection(draftBase()).where('ref','==',q.id).get();
  await fs.doc(`users/${fbUser.uid}/drafts/${q.id}`).delete();
  s.docs.forEach(d=>fs.doc(`${draftBase()}/${d.id}`).delete().catch(()=>{}));
}
function draftCard(q){
  const left=DRAFT_DAYS-Math.floor((Date.now()-(q.at||0))/864e5);
  return `<article class="iss quick mineonly" data-raw data-id="${esc(q.id)}" data-draft="${esc(q.id)}"><div class="nct"><h3>${esc(q.memo?q.memo.slice(0,80):L('ملاحظة سريعة','Quick note'))}</h3><span class="tag lg">🔒 ${esc(L('عندك فقط','Only you'))}</span></div>
    <div class="meta">${esc(deptL(q.dept))} · ${esc(fmtDay(q.at))} · <span class="${left<=7?'neg':''}">${esc(L(`تُحذف بعد ${Math.max(0,left)} يوم إذا لم تُرسل`,`Deleted in ${Math.max(0,left)} days if not sent`))}</span></div>
    ${q.memo&&q.memo.length>80?`<p class="txt">${esc(q.memo)}</p>`:''}${filesHTML(q.files,draftBase())}
    <div class="stackb"><button class="btn" type="button" data-dfin>${esc(L('اكتب التفاصيل وأرسل','Write the details and send'))}</button><button class="btn ghost" type="button" data-dnow>${esc(L('إرسال الآن، عاجل','Send now, urgent'))}</button><button class="btn ghost small" type="button" data-ddel>${esc(L('حذف','Delete'))}</button><p class="msg near" data-dmsg></p></div></article>`;
}
const draftsHTML=()=>viewAs?`<div class="empty">${esc(L('ملاحظات هذا الشخص المحفوظة خاصة ولا تظهر هنا','This person\'s saved notes are private and are not shown here'))}</div>`
  :DRAFTS.length?`<h3 class="grp todo">${esc(L('ملاحظات محفوظة عندك','Notes saved with you'))} <span class="cnt">${DRAFTS.length}</span></h3>`+DRAFTS.map(draftCard).join(''):'';
function renderQuick(){keepTyping('qMine',draftsHTML())}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-dfin],[data-dnow],[data-ddel]');if(!b||!fs||!fbUser)return;
  const card=b.closest('[data-draft]'),q=DRAFTS.find(x=>x.id===card.dataset.draft),m=card.querySelector('[data-dmsg]'),bad=t=>{m.textContent=t;m.dataset.tone='bad'};if(!q)return;
  if(b.matches('[data-dfin]')){startFinish(Object.assign({draft:true},q));return}
  if(b.matches('[data-ddel]')){if(b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent=L('اضغط مرة ثانية للحذف','Tap again to delete');setTimeout(()=>{if(b.isConnected){b.dataset.armed='';b.textContent=L('حذف','Delete')}},4000);return}
    b.disabled=true;try{await dropDraft(q);if(editing&&editing.id===q.id){editing=null;showEditing()}}catch(err){b.disabled=false;bad(errText(err))}return}
  b.disabled=true;m.textContent=L('جاري الإرسال…','Sending…');m.dataset.tone='wait';
  try{
    if(!noteDepts().includes(q.dept))throw Object.assign(new Error('dept'),{code:'permission-denied'});
    const lv=staffNote(),files=await copyFiles(q.files,draftBase(),`depts/${q.dept}/photos`,lv.br?{b:true}:{});
    await save(fs.collection(`depts/${q.dept}/notes`).doc(),{t:'quick',now:true,date:q.date,at:Date.now(),wroteAt:q.at,no:await takeNo(q.dept),dept:q.dept,uid:fbUser.uid,byName:myName(),byRole:role,memo:q.memo||'',photos:[],files,voice:[],status:'open',...lv});
    await dropDraft(q);note(L('وصلت الإدارة ✓ أكمل تفاصيلها لاحقاً','Management has it ✓ Add the details later'),1);
  }catch(err){b.disabled=false;bad(err&&err.code==='files'?L('تعذّر إرسال المرفقات، حاول مرة ثانية. ملاحظتك ما زالت محفوظة.','The attachments could not be sent; try again. Your note is still saved.'):errText(err))}
});

/* ---------- who a note reaches ----------
   Every note from the branch, whoever wrote it, reaches the branch manager and officer ("br") and management.
   The branch is told of each one ("bp"); management is told only of the urgent ones ("uPush").
   What the accountant, HR and procurement write is for management only. Notes from before may carry lv "br": it no longer hides them. */
const staffNote=()=>isMgmt()||['accountant','hr','procurement'].includes(role)?{}:{br:true,bp:true};
/* food notes written in the hall (orders, guests, damage) also reach the chefs of that branch: its head chef, and the executive chef.
   They are added to the people the note is shown to, so the database rules already let them open it and nothing else.
   "toC" says which of them are there as chefs: they are told only of urgent ones. Kitchen notes they read anyway */
const COOK=['orders','guest','loss'];
function chefsFor(k,dept){
  const d=deptOf(dept);if(!staffNote().br||!COOK.includes(kgOf(k))||!['service','cafe'].includes(d.cat))return [];
  return peopleOf(d.b).filter(p=>(p.role==='headchef'||(p.role==='execchef'&&((p.bs||[]).length||brandIs(d.b)!=='QAF')))&&(!fbUser||p.id!==fbUser.uid));
}
/* stock and supply: procurement is shown each one and told of it, from every branch */
const buyersFor=k=>!staffNote().br||kgOf(k)!=='loss'?[]:((isMgmt()?dirLists(users):DIR).office||[]).filter(p=>p.role==='procurement');
/* the rules let a note be shown to three people: whoever the writer chose comes first, then procurement, then the chefs */
function withReaders(s,k,dept){
  let to=[...(s.to||[])],toNames=[...(s.toNames||[])],push=!!s.toPush;const toC=[],add=(p,c)=>{if(to.includes(p.id)||to.length>=3)return;to.push(p.id);toNames.push(p.name);if(c)toC.push(p.id);else push=true};
  buyersFor(k).forEach(p=>add(p,false));chefsFor(k,dept).forEach(p=>add(p,true));
  return to.length?{...s,to,toNames,...(push?{toPush:true}:{}),...(toC.length?{toC}:{})}:s;
}
const isLead=x=>itemCol(x)==='notes'&&leadBranch().includes(itemDept(x))&&(x.br===true||x.kind==='equipment');
let crTab='open';
/* what the others of my branch wrote */
const crewNotes=()=>rows('notes').filter(x=>x.br===true&&leadBranch().includes(itemDept(x))&&(!fbUser||x.uid!==fbUser.uid));
function renderCrew(){
  const all=crewNotes(),op=x=>x.status!=='done';
  $('crInfo').textContent=L('ملاحظات فرعك من كل الموظفين. الإدارة تشوفها أيضاً.','Every note from your branch\'s staff. Management sees them too.');
  $('crTabs').innerHTML=[['open',L('بانتظار المراجعة','To review'),all.filter(op).length],['done',L('تمت مراجعتها','Reviewed'),all.filter(x=>!op(x)).length]].map(t=>`<button type="button" class="ntab" data-crt="${t[0]}" aria-pressed="${t[0]===crTab}">${esc(t[1])}<b>${t[2]}</b></button>`).join('');
  const l=all.filter(x=>op(x)===(crTab==='open')).sort(sortInc),ur=crTab==='open'?l.filter(urgOpen):[],rest=l.filter(x=>!ur.includes(x));
  keepTyping('crList',urgBox('crew',ur)+(rest.length||!ur.length?waiting(ready('notes'),rest.map(noteMini).join(''),'لا توجد ملاحظات هنا ✓ · No notes here'):''));
}
$('crTabs').addEventListener('click',e=>{const b=e.target.closest('[data-crt]');if(b){crTab=b.dataset.crt;renderCrew()}});

/* ---------- accounts: the CEO and the operations manager can stop one at once; only the main user deletes ---------- */
const canStop=u=>['ceo','opsmgr'].includes(role)&&!viewAs&&!['owner','ceo','opsmgr','pending'].includes(u.role);
function renderPeople(){
  const l=Object.entries(users).filter(([,u])=>canStop(u)).sort((a,b)=>(a[1].role==='off'?1:0)-(b[1].role==='off'?1:0)||String(a[1].name||'').localeCompare(String(b[1].name||'')));
  keepTyping('ppList',waiting(Object.keys(users).length>0,l.map(([id,u])=>{const off=u.role==='off',back=off&&!!u.offRole;
    return `<div class="person" data-raw data-ppl="${esc(id)}"><div><b>${esc(u.name||u.email||'')}</b>${off?` <span class="tag r">${esc(L('موقوف','Stopped'))}</span>`:''}<div class="muted">${esc(off?(u.offRole?L('كان: ','Was: ')+lab(ROLES,u.offRole)+(u.offBy?' · '+L('أوقفه ','Stopped by ')+u.offBy:''):L('أوقفه المستخدم الرئيسي','Stopped by the main user')):roleText(u))}</div></div>
      ${!off||back?`<div><button class="btn ghost small" type="button" data-stop="${off?'on':'off'}">${esc(off?L('إعادة تشغيل الحساب','Turn the account back on'):L('إيقاف الحساب','Stop the account'))}</button> <span class="msg" data-pmsg role="status"></span></div>`:''}</div>`}).join(''),'لا يوجد أحد · Nobody'));
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-stop]');if(!b||!fs)return;
  const box=b.closest('[data-ppl]'),id=box.dataset.ppl,u=users[id],off=b.dataset.stop==='off';if(!u||!canStop(u))return;
  if(off&&b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent=L('اضغط مرة ثانية للإيقاف','Tap again to stop it');setTimeout(()=>{if(b.isConnected){b.dataset.armed='';b.textContent=L('إيقاف الحساب','Stop the account')}},4000);return}
  b.disabled=true;
  try{await fs.doc('users/'+id).update(off?{role:'off',offRole:u.role,offBy:myName(),offAt:Date.now()}:{role:u.offRole,offRole:'',offBy:'',offAt:0});note(off?L('توقف الحساب ✓ لا يستطيع فتح شيء الآن','Account stopped ✓ They can open nothing now'):L('رجع الحساب ✓','The account is back on ✓'),1)}
  catch(err){b.disabled=false;note(errText(err))}
});

/* ---------- tasks: from managers to staff, never the other way ----------
   One record per person, so each has their own state: open, done, void (cancelled). "g" ties the people of one task together. */
let TASKS={},tkReady={},tkTab='open';
const wSel=new Set();
const TASK_DOWN={brmgr:['brhead','brsup','headchef','cashier','captain',...CREW_ROLES],brhead:['brsup','headchef','cashier','captain',...CREW_ROLES]};
const taskSender=()=>isMgmt()||!!TASK_DOWN[role];
const allTasks=()=>{const m=new Map();Object.values(TASKS).forEach(l=>l.forEach(x=>m.set(x.id,x)));return [...m.values()].sort(sortInc)};
const taskLate=x=>x.st==='open'&&!!x.due&&x.due<bizDate();
const sortTask=(a,b)=>(b.urg?1:0)-(a.urg?1:0)||String(a.due).localeCompare(String(b.due))||sortInc(a,b);
const myTasks=()=>fbUser?allTasks().filter(x=>x.to===fbUser.uid&&x.st==='open').sort(sortTask):[];
function subTasks(){
  const days=lastDays(LIVE_DAYS),c=fs.collection('tasks'),me1=fbUser.uid;
  const on=(k,q)=>dataSubs.push(q.limit(500).onSnapshot(META,s=>{TASKS[k]=s.docs.map(d=>({id:d.id,...d.data()}));if(!s.metadata.fromCache)tkReady[k]=true;renderSoon()},fail));
  if(isMgmt()){on('open',c.where('st','==','open'));on('days',c.where('date','in',days));return}
  on('to',c.where('to','==',me1).where('st','==','open'));on('toD',c.where('to','==',me1).where('date','in',days));
  if(taskSender()){on('by',c.where('by','==',me1).where('st','==','open'));on('byD',c.where('by','==',me1).where('date','in',days))}
}
/* one place at a time in every list of people for management: the person's branches, or the office */
const placesOf=u=>{const l=userBranches(u);return l.length?l:['maint','execchef'].includes(u.role)&&!(u.branches||[]).length?[...BRANCHES.filter(b=>!b.off).map(b=>b.id),'office']:['office']};
const placeOpts=(all,places)=>[...BRANCHES.map(b=>[b.id,brL(b.id)]),['office',L('المكتب','Office')]].filter(b=>all.some(p=>places(p).includes(b[0]))).map(b=>`<option value="${esc(b[0])}">${esc(b[1])}</option>`).join('')+`<option value="">${esc(L('كل الأماكن','All places'))}</option>`;
function fillPlace(id,h){const s=$(id);if(s.dataset.h===h)return;const v=s.value;s.innerHTML=h;s.dataset.h=h;if(!s.dataset.u||![...s.options].some(o=>o.value===v))s.selectedIndex=0;else s.value=v}
['w_br','m_br'].forEach(i=>$(i).addEventListener('change',e=>{e.target.dataset.u='1'}));
/* who this person may give a task to */
function taskPeople(){
  if(isMgmt())return Object.entries(users).filter(([,u])=>ACTIVE_ROLES.includes(u.role)&&!['owner','ceo','opsmgr'].includes(u.role)).map(([id,u])=>({id,name:u.name||u.email||'',role:u.role,b:u.branch||(u.dept?deptOf(u.dept).b:'')||'office',in:placesOf(u)}));
  const down=TASK_DOWN[role]||[],got=new Set();return myBranches().flatMap(b=>(DIR[b]||[]).filter(p=>down.includes(p.role)&&p.id!==(fbUser&&fbUser.uid)&&!got.has(p.id)&&got.add(p.id)).map(p=>Object.assign({b},p)));
}
const dueTag=x=>x.st==='done'?`<span class="tag k">✓ ${esc(L('تمت','Done'))}</span>`:x.st==='void'?`<span class="tag x">${esc(L('ملغاة','Cancelled'))}</span>`:taskLate(x)?`<span class="tag r">${esc(L('متأخرة','Late'))}</span>`:x.due===bizDate()?`<span class="tag a">${esc(L('اليوم','Today'))}</span>`:'';
const urgTag=x=>x.urg?`<span class="tag r">${esc(L('عاجل','Urgent'))}</span>`:'';
function taskMineCard(x){
  return `<article class="tkc" data-raw data-id="${esc(x.id)}"><div class="chips">${urgTag(x)}${dueTag(x)}</div><h3>${esc(x.title)}</h3>
    <div class="muted">${esc(L('من ','From '))}${esc(x.byName||'')} · ${esc(L('آخر موعد ','Finish by '))}${esc(x.due)}</div>
    ${x.back?`<p class="txt"><b>${esc(L('رجعت لك: ','Sent back to you: '))}</b>${esc(x.back)}</p>`:''}
    ${viewAs?'':`<input type="text" id="tn_${esc(x.id)}" data-keep="tn" maxlength="500" placeholder="${esc(L('ملاحظة (اختياري)','Note (optional)'))}" aria-label="${esc(L('ملاحظة','Note'))}"><button class="btn" type="button" data-tkdone>${esc(L('تمت ✓','Done ✓'))}</button>`}</article>`;
}
function taskSentCard(l){
  const x=l[0],mine=fbUser&&x.by===fbUser.uid&&!viewAs,act=l.filter(t=>t.st!=='void'),done=act.filter(t=>t.st==='done').length,open=act.some(t=>t.st==='open');
  return `<article class="tkc" data-raw data-id="${esc(x.g||x.id)}"><div class="chips">${open?urgTag(x):''}${act.length?`<span class="tag ${done===act.length?'k':''}">${esc(L(`تمت ${done} من ${act.length}`,`${done} of ${act.length} done`))}</span>`:dueTag(x)}</div><h3>${esc(x.title)}</h3>
    <div class="muted">${esc(L('من ','From '))}${esc(x.byName||'')} · ${esc(x.date)} · ${esc(L('آخر موعد ','Finish by '))}${esc(x.due)}</div>
    ${l.map(t=>`<div class="tkp" data-tk="${esc(t.id)}"><span><b>${esc(t.toName)}</b> <span class="muted">${esc(roleText({role:t.toRole,branch:t.b==='office'?'':t.b}))}</span>${t.st==='done'?`<br><span class="muted">${esc(fmtDay(t.doneAt))}${t.note?' · ':''}</span>${esc(t.note||'')}`:''}</span><span>${dueTag(t)||`<span class="tag">${esc(L('لم تتم بعد','Not done yet'))}</span>`}${mine&&t.st==='done'?` <button class="linkbtn" type="button" data-tkback>${esc(L('رجّعها','Send back'))}</button>`:''}</span></div>`).join('')}
    ${mine&&open?`<div><button class="linkbtn" type="button" data-tkvoid>${esc(L('إلغاء المهمة','Cancel the task'))}</button></div>`:''}</article>`;
}
/* people ticked before in another place stay chosen, and are said by name */
const drawPicked=(id,names)=>{$(id).hidden=!names.length;$(id).textContent=names.length?L('مختارون من مكان آخر: ','Also chosen, from another place: ')+names.join(L('، ',', ')):''};
function drawTaskForm(){
  const all=taskPeople(),mg=isMgmt(),t=bizDate();
  $('w_due').min=t;if(!$('w_due').value||$('w_due').value<t)$('w_due').value=t;
  $('w_brBox').hidden=!mg;
  if(mg)fillPlace('w_br',placeOpts(all,p=>p.in));
  const b=mg?$('w_br').value:'',l=all.filter(p=>!b||p.in.includes(b)).sort((p,q)=>ROLE_ORDER.indexOf(p.role)-ROLE_ORDER.indexOf(q.role)||String(p.name).localeCompare(String(q.name)));
  [...wSel].forEach(id=>{if(!all.some(p=>p.id===id))wSel.delete(id)});
  const h=l.length?l.map(p=>`<label class="check"><input type="checkbox" data-who="${esc(p.id)}"${wSel.has(p.id)?' checked':''}><span><b>${esc(p.name)}</b> <span class="muted">${esc(roleText({role:p.role,branch:mg&&p.b!=='office'?p.b:''}))}</span></span></label>`).join(''):`<p class="muted">${esc(L('لا يوجد أحد هنا','Nobody here'))}</p>`;
  if($('w_who').dataset.h!==h){$('w_who').dataset.h=h;$('w_who').innerHTML=h}
  drawPicked('w_picked',[...wSel].filter(id=>!l.some(p=>p.id===id)).map(id=>(all.find(p=>p.id===id)||{}).name));
}
function renderTasks(){
  const snd=taskSender()&&!viewAs,mg=isMgmt(),mine=myTasks();
  $('tkNew').hidden=!snd;if(snd)drawTaskForm();
  if(mg)$('tkMine').innerHTML='';
  else{const dn=allTasks().filter(x=>x.to===fbUser.uid&&x.st==='done');
    keepTyping('tkMine',`<h3 class="h" data-raw>${esc(L('مطلوب منك','For you'))}</h3>`+waiting(tkReady.to,mine.map(taskMineCard).join(''),'لا توجد مهام عليك ✓ · No tasks for you')
      +(dn.length?`<details class="more" data-raw><summary>${esc(L(`أنجزتها: ${dn.length}`,`Done: ${dn.length}`))}</summary>${dn.map(x=>`<div class="tkp"><span>${esc(x.title)}</span><span class="muted">${esc(fmtDay(x.doneAt))}</span></div>`).join('')}</details>`:''))}
  $('tkSentBox').hidden=!taskSender();if(!taskSender())return;
  const G=new Map();allTasks().filter(x=>mg||x.by===fbUser.uid).forEach(x=>{const k=x.g||x.id;if(!G.has(k))G.set(k,[]);G.get(k).push(x)});
  const L1=[...G.values()],op=l=>l.some(x=>x.st==='open'),lt=l=>l.some(taskLate);
  $('tkSentH').textContent=mg?L('كل المهام','All tasks'):L('مهام أرسلتها','Tasks you sent');
  const T=[['open',L('مفتوحة','Open'),op],['late',L('متأخرة','Late'),lt],['done',L('انتهت','Finished'),l=>!op(l)]];
  $('tkTabs').innerHTML=T.map(t=>`<button type="button" class="ntab" data-tkt="${t[0]}" aria-pressed="${t[0]===tkTab}">${esc(t[1])}<b>${L1.filter(t[2]).length}</b></button>`).join('');
  keepTyping('tkSent',waiting(tkReady[mg?'open':'by'],L1.filter(T.find(t=>t[0]===tkTab)[2]).sort((a,b)=>tkTab==='done'?sortInc(a[0],b[0]):sortTask(a[0],b[0])).map(taskSentCard).join(''),'لا يوجد شيء هنا · Nothing here'));
}
$('tkTabs').addEventListener('click',e=>{const b=e.target.closest('[data-tkt]');if(b){tkTab=b.dataset.tkt;renderTasks()}});
$('w_br').addEventListener('change',drawTaskForm);
$('w_who').addEventListener('change',e=>{const b=e.target.closest('[data-who]');if(b){if(b.checked)wSel.add(b.dataset.who);else wSel.delete(b.dataset.who)}});
$('w_all').onclick=()=>{const l=[...$('w_who').querySelectorAll('[data-who]')],on=l.some(b=>!b.checked);l.forEach(b=>{b.checked=on;if(on)wSel.add(b.dataset.who);else wSel.delete(b.dataset.who)})};
$('fw').addEventListener('submit',async e=>{
  e.preventDefault();if(!fs||!fbUser||!taskSender())return;
  const title=val('w_title'),due=$('w_due').value,ppl=taskPeople().filter(p=>wSel.has(p.id));
  if(!title){say('wMsg','اكتب المطلوب · Write what needs to be done',1);$('w_title').focus();return}
  if(!due||due<bizDate()){say('wMsg','اختر اليوم أو يوماً بعده · Choose today or a later day',1);return}
  if(!ppl.length){say('wMsg','اختر شخصاً واحداً على الأقل · Choose at least one person',1);return}
  const btn=$('wBtn'),g=fs.collection('tasks').doc().id,at=Date.now();btn.disabled=true;say('wMsg','جاري الإرسال… · Sending…');
  const res=await Promise.all(ppl.map(p=>save(fs.collection('tasks').doc(),{g,title,due,urg:$('w_urg').checked,date:bizDate(),at,by:fbUser.uid,byName:myName(),byRole:role,to:p.id,toName:p.name,toRole:p.role,b:p.b,st:'open'}).catch(()=>'bad')));
  const bad=ppl.filter((p,i)=>res[i]==='bad');btn.disabled=false;
  wSel.clear();bad.forEach(p=>wSel.add(p.id));
  if(bad.length)say('wMsg',L('لم تصل إلى: ','Not sent to: ')+bad.map(p=>p.name).join(L('، ',', ')),1);
  else{$('w_title').value='';$('w_urg').checked=false;say('wMsg',res.includes('queued')?QUEUED:'أُرسلت المهمة ✓ · Task sent ✓')}
  drawTaskForm();$('w_who').querySelectorAll('[data-who]').forEach(b=>b.checked=wSel.has(b.dataset.who));
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-tkdone],[data-tkback],[data-tkvoid]');if(!b||!fs||viewAs)return;
  const card=b.closest('.tkc'),id=card.dataset.id;
  try{
    if(b.matches('[data-tkdone]')){b.disabled=true;await fs.doc('tasks/'+id).update({st:'done',doneAt:Date.now(),note:val('tn_'+id)});note(L('تمت ✓ وصل الخبر لمن أرسلها','Done ✓ The sender can see it'),1);return}
    if(b.matches('[data-tkback]')){const row=b.closest('[data-tk]');
      if(!row.querySelector('input')){b.insertAdjacentHTML('beforebegin',`<input type="text" id="tb_${esc(row.dataset.tk)}" maxlength="500" placeholder="${esc(L('ماذا ينقص؟','What is missing?'))}" aria-label="${esc(L('ماذا ينقص؟','What is missing?'))}"> `);row.querySelector('input').focus();return}
      const why=row.querySelector('input').value.trim();if(!why){row.querySelector('input').focus();return}
      b.disabled=true;await fs.doc('tasks/'+row.dataset.tk).update({st:'open',back:why,backAt:Date.now()});note(L('رجعت له ✓','Sent back ✓'),1);return}
    if(b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent=L('اضغط مرة ثانية للإلغاء','Tap again to cancel it');setTimeout(()=>{if(b.isConnected){b.dataset.armed='';b.textContent=L('إلغاء المهمة','Cancel the task')}},4000);return}
    b.disabled=true;for(const x of allTasks().filter(x=>(x.g||x.id)===id&&x.st==='open'&&x.by===fbUser.uid))await fs.doc('tasks/'+x.id).update({st:'void',voidAt:Date.now()});
    note(L('أُلغيت المهمة ✓','Task cancelled ✓'),1);
  }catch(err){b.disabled=false;note(errText(err))}
});

/* ---------- maintenance requests: reported → being repaired → repaired → the sender confirms ---------- */
const STAGES=[['new','جديدة','New'],['doing','قيد الإصلاح','Being repaired'],['parts','بانتظار قطعة','Waiting for a part'],['fixed','تم الإصلاح، بانتظار تأكيد المرسل','Repaired, waiting for the sender to confirm'],['done','انحلت','Solved']];
const isMt=x=>x.t==='inc'&&x.kind==='equipment';
const stageOf=x=>x.status==='done'?'done':x.mst||'new';
const canMaint=x=>isMt(x)&&x.status!=='done'&&(isMgmt()||(isMaintP()&&maintDepts().includes(itemDept(x))));
const stageTag=x=>{const s=stageOf(x);return `<span class="tag ${s==='done'||s==='fixed'?'ok':s==='new'?'n':'a'}">${esc(lab(STAGES,s))}${s==='parts'&&x.mdue?` · <span dir="ltr">${esc(x.mdue)}</span>`:''}</span>`};
function maintHTML(x){
  if(!isMt(x))return '';
  const log=x.mlog||[],late=stageOf(x)==='parts'&&x.mdue&&x.mdue<bizDate();
  let h=`<div class="sec" data-raw><h3>${esc(L('متابعة الصيانة','Maintenance follow-up'))}</h3><div class="top">${stageTag(x)}${late?`<span class="tag r">${esc(L('تأخرت القطعة','The part is late'))}</span>`:''}</div>
    ${x.dev&&devPage()?`<button class="irow" type="button" data-devopen="${esc(x.dev)}"><b class="t">🔧 ${esc(x.devName||L('جهاز','Device'))}</b><span class="v" dir="ltr">${esc(x.dev)}</span><small>${esc(L('افتح بطاقة الجهاز','Open the device card'))}</small></button>`:''}
    ${x.mcost!=null||x.mbill?`<p class="txt">${esc(L('التكلفة','Cost'))}: <b>${x.mcost!=null?riyal(x.mcost):'—'}</b>${x.mbill?` · ${esc(L('فاتورة رقم','Bill no.'))} <b>${esc(x.mbill)}</b>`:''}</p>`:''}
    ${log.length?`<div class="talk">${log.map(m=>`<div class="tk"><span class="tkh">${esc(lab(STAGES,m.st))} · ${esc(m.byName||'')} · ${esc(fmtDay(m.at))}</span>${m.text?`<span class="tkb">${esc(m.text)}</span>`:''}${m.part?`<span class="tkb">${esc(L('رقم القطعة','Part number'))}: <bdi>${esc(m.part)}</bdi></span>`:''}${filesHTML(m.files,`depts/${itemDept(x)}/tfiles`)}</div>`).join('')}</div>`:`<p class="muted">${esc(L('لم يبدأ أحد بعد','Nobody has started yet'))}</p>`}</div>`;
  if(canMaint(x)){
    const cur=stageOf(x);
    h+=`<div class="sec" data-raw><h3>${esc(L('حدّث الصيانة','Update the repair'))}</h3><div class="mtst" role="radiogroup" aria-label="${esc(L('المرحلة','Stage'))}">${STAGES.slice(1,4).map(s=>`<label class="check"><input type="radio" name="mt_st" id="mt_${s[0]}" value="${s[0]}"${s[0]===cur?' checked':''}><span>${esc(L(s[0]==='fixed'?'تم الإصلاح':s[1],s[0]==='fixed'?'Repaired':s[2]))}</span></label>`).join('')}</div>
      <div id="mt_dueBox"${cur==='parts'?'':' hidden'}><label for="mt_due">${esc(L('متى تصل القطعة؟','When does the part arrive?'))}</label><input id="mt_due" type="date" min="${bizDate()}" value="${esc(x.mdue||'')}"><p class="hint">${esc(L('يتوقف التذكير اليومي حتى هذا اليوم.','The daily reminder pauses until this day.'))}</p></div>
      <label for="mt_text">${esc(L('ماذا عملت؟','What was done?'))}</label><textarea id="mt_text" rows="2"></textarea>${dictRow('mt_text')}
      <div style="margin-top:10px"><label for="mt_dev">${esc(L('رقم الجهاز (اختياري)','Device number (optional)'))}</label>${devInput('mt_dev',x.dev)}</div>
      <div class="grid sm" style="margin-top:10px"><div><label for="mt_part">${esc(L('رقم القطعة (اختياري)','Part number (optional)'))}</label><input id="mt_part" autocomplete="off" dir="ltr" maxlength="60"></div><div><label for="mt_cost">${esc(L('مجموع التكلفة (ريال، اختياري)','Total cost (SAR, optional)'))}</label><input id="mt_cost" type="number" inputmode="decimal" min="0" step="0.01" value="${x.mcost??''}"></div><div><label for="mt_bill">${esc(L('رقم الفاتورة (اختياري)','Bill number (optional)'))}</label><input id="mt_bill" autocomplete="off" value="${esc(x.mbill||'')}"></div></div>
      <p class="hint">${esc(L('التكلفة هنا للمتابعة فقط ولا تُضاف للمشتريات، حتى لا تُحسب مرتين.','The cost here is only for follow-up. It is not added to purchases, so it is never counted twice.'))}</p>${attHTML('tMt')}
      <button class="btn" type="button" data-itdo="mt">${esc(L('حفظ التحديث','Save the update'))}</button>${itMsgHTML('mt')}</div>`;
  }
  return h;
}
document.addEventListener('change',e=>{if(e.target.name==='mt_st')$('mt_dueBox').hidden=e.target.value!=='parts'});
let mtTab='open';
/* management: every request however old, read when the page is first opened */
function subMaint(){if(mtOn||!isMgmt()||!fs)return;mtOn=true;ALL_DEPTS.forEach(d=>dataSubs.push(fs.collection(`depts/${d}/notes`).where('kind','==','equipment').limit(400).onSnapshot(META,s=>{LIVE.notes['mt:'+d]=s.docs.map(docOf('notes',d));renderSoon()},fail)))}
function renderMaint(){
  subMaint();
  const all=rows('notes').filter(isMt),n=s=>all.filter(x=>stageOf(x)===s).length,m=bizDate().slice(0,7),cost=sum(all.filter(x=>x.mcost!=null&&ksaDay(x.mAt||x.at).slice(0,7)===m),x=>x.mcost);
  const T=[['open',L('كل المفتوحة','All open'),all.filter(x=>x.status!=='done').length],...STAGES.map(s=>[s[0],s[0]==='fixed'?L('بانتظار التأكيد','To confirm'):L(s[1],s[2]),n(s[0])])];
  $('mtTabs').innerHTML=T.map(t=>`<button type="button" class="ntab" data-mtt="${t[0]}" aria-pressed="${t[0]===mtTab}">${esc(t[1])}<b>${t[2]}</b></button>`).join('');
  $('mtCost').innerHTML=`${esc(L('تكلفة الصيانة هذا الشهر','Maintenance cost this month'))}: <b>${riyal(cost)}</b>`;
  const rank={high:0,med:1,low:2},l=all.filter(x=>mtTab==='open'?x.status!=='done':stageOf(x)===mtTab).sort((a,b)=>(mtTab==='open'?(rank[a.urg]??1)-(rank[b.urg]??1):0)||sortInc(a,b));
  keepTyping('mtList',waiting(ready('notes'),l.map(x=>{const days=Math.floor((Date.now()-x.at)/864e5);return itemRow(x,stageTag(x)+(x.status!=='done'&&days>0?` <span class="tag">${esc(L(`منذ ${days} يوم`,days===1?'1 day':`${days} days`))}</span>`:'')+(x.urg==='high'?` <span class="tag r">${esc(lab(URG,'high'))}</span>`:''))}).join(''),'لا توجد طلبات هنا ✓ · No requests here'));
}
$('mtTabs').addEventListener('click',e=>{const b=e.target.closest('[data-mtt]');if(b){mtTab=b.dataset.mtt;renderMaint()}});
/* opens the note form on the maintenance choice, for one device when it is known */
function newMaint(no){location.hash='#incident';
  setTimeout(()=>{const q=document.querySelector('input[name=i_kind][value=equipment]');if(q&&!editing){q.checked=true;kStep='';markTiles('i_kinds');showGroups();if(no){$('i_dev').value=no;devShow('i_dev')}$('i_detail').focus()}},80)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-newmt]');if(b){e.preventDefault();newMaint()}});

/* ---------- devices: each one has a number that never changes and a QR sticker with only that number on it.
   A repair request carries the number ("dev"), so the card counts its repairs by itself ---------- */
let DEVL={},DEVRDY={},devOn=false,openDev='',dvTab='all',dvEdit='';
const DEVC={};
const devPage=()=>isMgmt()||isMaintP()||leadBranch().length>0;
/* only the main user and the maintenance officer add devices or change them */
const canDev=d=>!viewAs&&(role==='owner'||(role==='maint'&&(!d||maintDepts().includes(d))));
const allDevs=()=>{const m=new Map();Object.values(DEVL).forEach(l=>l.forEach(x=>m.set(x.no,x)));return [...m.values()]};
const devDepts=()=>(role==='maint'?maintDepts():isMgmt()||isMaintP()?ALL_DEPTS:sendDepts()).filter(d=>!deptOf(d).off);
function subDevs(){
  if(devOn||!fs||!fbUser||!devPage())return;devOn=true;
  const all=isMgmt()||(isMaintP()&&!(role==='maint'&&myBranches().length)),c=fs.collection('devices');
  (all?[['*',c]]:myBranches().map(b=>[b,c.where('b','==',b)])).forEach(([k,q])=>{DEVRDY[k]=false;dataSubs.push(q.onSnapshot(META,s=>{DEVL[k]=s.docs.map(d=>d.data());DEVL[k].forEach(x=>{DEVC[x.no]=x});if(!s.metadata.fromCache)DEVRDY[k]=true;renderSoon()},fail))});
}
const devsReady=()=>devOn&&Object.values(DEVRDY).every(Boolean);
const latinD=t=>String(t||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
const devNoOf=n=>'T-'+String(n).padStart(3,'0');
/* "12", "t12", "T-012" and Arabic digits are all the same device */
function devNo(t){const m=/^\s*(?:t\s*[-–_ ]?\s*)?(\d{1,5})\s*$/i.exec(latinD(t));return m&&+m[1]>0?devNoOf(+m[1]):''}
/* the device, null when there is none with this number, undefined when it could not be checked (no internet) */
async function getDev(no){if(DEVC[no])return DEVC[no];try{const s=await fs.doc('devices/'+no).get();if(!s.exists)return s.metadata&&s.metadata.fromCache?undefined:null;return DEVC[no]=s.data()}catch(err){return undefined}}
const devPlace=x=>deptL(x.d);
/* the number in a form: checked against the branch the request is for */
async function devCheck(id,dept){
  const t=val(id);if(!t)return {no:'',name:''};
  const no=devNo(t);if(!no)return {bad:L('رقم الجهاز غير صحيح. مثال: T-012','That is not a device number. Example: T-012')};
  const x=await getDev(no);
  if(x===null)return {bad:L(`لا يوجد جهاز برقم ${no}`,`There is no device ${no}`)};
  if(x===undefined)return {no,name:'',unsure:true};
  if(deptOf(x.d).b!==deptOf(dept).b)return {bad:L(`${x.name} (${no}) في ${devPlace(x)}، وليس في هذا الفرع`,`${x.name} (${no}) is in ${devPlace(x)}, not in this branch`)};
  return {no,name:x.name,x};
}
const devOpenReq=no=>rows('notes').filter(x=>isMt(x)&&x.dev===no&&x.status!=='done');
async function devShow(id){
  const p=$(id+'_n');if(!p)return;const t=val(id);if(!t){p.textContent='';return}
  const no=devNo(t);
  if(id==='i_dev'&&no&&!editing){const x=await getDev(no);if(val(id)!==t)return;if(x&&noteDepts().includes(x.d)&&$('i_dept').value!==x.d){$('i_dept').value=x.d;drawKinds(x.d);drawTo();freshDate('i_date')}}
  const r=await devCheck(id,id==='i_dev'?$('i_dept').value:openRef&&openRef.d);if(!$(id)||val(id)!==t)return;const q=$(id+'_n');if(!q)return;
  const op=r.no&&id==='i_dev'?devOpenReq(r.no)[0]:null;
  q.style.color=r.bad?'var(--redt)':'';
  q.textContent=r.bad||(r.unsure?L('لا يوجد إنترنت، سنرسل الرقم كما كتبته','No internet: the number is sent as you wrote it'):'✓ '+r.name+' · '+devPlace(r.x)+(op?L(' — له طلب مفتوح من '+op.date,' — it already has an open request from '+op.date):''));
}
let dvT=0;
document.addEventListener('input',e=>{if(['i_dev','mt_dev'].includes(e.target.id)){const id=e.target.id;if(id==='i_dev'&&$('iMsg').dataset.tone==='bad')say('iMsg','');clearTimeout(dvT);dvT=setTimeout(()=>devShow(id),450)}});
const devInput=(id,v)=>`<div class="devin"><input id="${id}" autocomplete="off" dir="ltr" placeholder="T-012" value="${esc(v||'')}"><button class="btn ghost" type="button" data-scan="${id}">📷 ${esc(L('امسح الملصق','Scan the sticker'))}</button></div><p class="dayline" id="${id}_n" role="status"></p>`;

/* what a device has been through, from its repair requests */
function devStats(){
  const m={},now=Date.now();
  rows('notes').forEach(x=>{if(!isMt(x)||!x.dev)return;const s=m[x.dev]=m[x.dev]||{l:[],n:0,open:0,cost:0,last:0,n90:0,n365:0};
    s.l.push(x);const f=(x.mlog||[]).filter(g=>g.st==='fixed').pop(),t=stageOf(x)==='fixed'||stageOf(x)==='done'?(f&&f.at)||x.doneAt||0:0;
    if(stageOf(x)==='done'||stageOf(x)==='fixed')s.n++;if(x.status!=='done')s.open++;s.cost+=num(x.mcost)||0;s.last=Math.max(s.last,t);
    const age=now-(x.at||0);if(age<90*864e5)s.n90++;if(age<365*864e5)s.n365++});
  return no=>m[no]||{l:[],n:0,open:0,cost:0,last:0,n90:0,n365:0};
}
const DEV_HOT=3,devHot=s=>s.n90>=DEV_HOT;
const devTimes=n=>!n?L('بدون تصليح','No repairs yet'):L(n===1?'تصليح واحد':n===2?'تصليحان':n>2&&n<11?n+' تصليحات':n+' تصليح',n===1?'1 repair':n+' repairs');
const devTags=(x,s)=>(x.off?`<span class="tag x">${esc(L('خارج الخدمة','Out of service'))}</span> `:'')+(s.open?`<span class="tag a">${esc(L('عليه طلب مفتوح','Open request'))}</span> `:'')+(devHot(s)&&!x.off?`<span class="tag r">${esc(L('يتعطل كثيراً','Breaks down often'))}</span>`:'');
const devView=st=>{
  const b=$('dv_b').value,q=norm(latinD($('dv_q').value)),no=devNo(q);
  const one=no&&allDevs().some(x=>x.no===no);
  return allDevs().filter(x=>(!b||x.b===b)&&(!q||x.no===no||!one&&norm([x.no,x.name,x.maker,x.serial].join(' ')).includes(q))
    &&(dvTab==='off'?x.off===true:x.off!==true&&(dvTab==='all'||(dvTab==='open'?st(x.no).open>0:devHot(st(x.no))))));
};
function renderDevs(){
  subMaint();subDevs();
  const st=devStats(),l0=allDevs(),on=l0.filter(x=>x.off!==true),bs=BR.filter(b=>l0.some(x=>x.b===b[0])),bh=`<option value="">${esc(L('كل الفروع','All branches'))}</option>`+bs.map(v=>`<option value="${esc(v[0])}">${esc(L(v[1],v[2]))}</option>`).join(''),sb=$('dv_b');
  if(sb.dataset.h!==bh){const v=sb.value;sb.dataset.h=bh;sb.innerHTML=bh;sb.value=bs.some(b=>b[0]===v)?v:''}$('dv_bBox').hidden=bs.length<2;
  $('dvNew').hidden=!canDev();devHead();
  const ds=devDepts(),dh=`<option value="">${esc(pickLang(CHOOSE))}</option>`+DEPT_O.filter(d=>ds.includes(d[0])).map(d=>`<option value="${esc(d[0])}">${esc(L(d[1],d[2]))}</option>`).join('');if($('dv_d').dataset.h!==dh){const v=$('dv_d').value;$('dv_d').dataset.h=dh;$('dv_d').innerHTML=dh;$('dv_d').value=ds.includes(v)?v:ds.length===1?ds[0]:''}
  $('dvTabs').innerHTML=[['all',L('كل الأجهزة','All devices'),on.length],['open',L('عليها طلب مفتوح','Open request'),on.filter(x=>st(x.no).open).length],['hot',L('تتعطل كثيراً','Break down often'),on.filter(x=>devHot(st(x.no))).length],['off',L('خارج الخدمة','Out of service'),l0.length-on.length]]
    .map(t=>`<button type="button" class="ntab" data-dvt="${t[0]}" aria-pressed="${t[0]===dvTab}">${esc(t[1])}<b>${t[2]}</b></button>`).join('');
  const l=devView(st).sort((a,b)=>dvTab==='hot'?st(b.no).n90-st(a.no).n90||a.no.localeCompare(b.no,'en',{numeric:true}):a.no.localeCompare(b.no,'en',{numeric:true}));
  $('dvPrint').hidden=viewAs||!(isMgmt()||canDev())||!l.length||dvTab==='off';$('dvPrint').textContent=L(`⬇ ملصقات QR (${l.length})`,`⬇ QR stickers (${l.length})`);
  $('dvList').innerHTML=waiting(devsReady(),l.map(x=>{const s=st(x.no),tg=devTags(x,s);return `<button class="irow" type="button" data-raw data-devopen="${esc(x.no)}"><b class="t">${esc(x.name)}</b><span class="v" dir="ltr">${esc(x.no)}</span><small>${esc(devPlace(x))} · ${esc(devTimes(s.n))}${s.cost?' · '+esc(L('التكلفة','Cost'))+' '+riyal(s.cost):''}</small>${tg?`<small>${tg}</small>`:''}</button>`}).join(''),l0.length?'لا توجد أجهزة هنا · No devices here':'لم تُضف أجهزة بعد · No devices added yet');
}
function renderDev(){
  subMaint();subDevs();
  const x=allDevs().find(d=>d.no===openDev),box=$('dvCard'),back=`<div class="itbar"><a class="linkbtn" href="javascript:history.back()">‹ ${esc(L('رجوع','Back'))}</a></div>`;
  if(!x){box.innerHTML=back+`<div class="empty">${esc(devsReady()?L('هذا الجهاز ليس في فروعك','This device is not in your branches'):L('جاري التحميل…','Loading…'))}</div>`;return}
  const s=devStats()(x.no),F=(a,e,v)=>v?`<div><span>${esc(L(a,e))}</span>${v}</div>`:'',N=(v,a,e,t)=>`<div class="fig ${t||''}"><b>${v}</b><span>${esc(L(a,e))}</span></div>`;
  box.innerHTML=back+`<div class="sec"><div class="nct"><h3>${esc(x.name)}</h3><b class="devno" dir="ltr">${esc(x.no)}</b></div><div class="top">${devTags(x,s)}</div>
    <div class="kv">${F('المكان','Place',esc(devPlace(x)))}${F('الشركة والموديل','Make and model',esc(x.maker||''))}${F('الرقم التسلسلي','Serial number',x.serial?`<bdi>${esc(x.serial)}</bdi>`:'')}</div></div>
    ${devHot(s)&&!x.off?`<div class="oldday"><b>${esc(L(`تعطّل ${s.n90} مرات في آخر 90 يوماً`,`${s.n90} breakdowns in the last 90 days`))}</b><span>${esc(L('فكّر في تغييره، أو اطلب فحصاً كاملاً بدل تصليح جديد.','Think about replacing it, or ask for a full check instead of one more repair.'))}</span></div>`:''}
    <div class="figs">${N(s.n,'مرات التصليح','Repairs')}${N(s.n365,'أعطال آخر سنة','Breakdowns in the last year',devHot(s)?'bad':'')}${N(sar(s.cost),'مجموع التكلفة (ريال)','Total cost (SAR)')}${N(s.last?`<span class="dvdt">${esc(ksaDay(s.last))}</span>`:'—','آخر تصليح','Last repair')}</div>
    <div class="chips devb">${!viewAs&&!x.off&&noteDepts().some(d=>deptOf(d).b===x.b)?`<button class="btn" type="button" data-devask>🔧 ${esc(L('طلب صيانة لهذا الجهاز','Ask for a repair'))}</button>`:''}${!viewAs&&(isMgmt()||canDev())?`<button class="btn ghost" type="button" data-devst>⬇ ${esc(L('ملصق QR','QR sticker'))}</button>`:''}
    ${canDev(x.d)?`<button class="btn ghost" type="button" data-devedit>${esc(L('تعديل','Edit'))}</button><button class="btn ghost" type="button" data-devoff>${esc(x.off?L('رجّعه للخدمة','Back in service'):L('خارج الخدمة','Out of service'))}</button>`:''}</div>
    <h3 class="h">${esc(L('طلبات صيانته','Its repair requests'))} (${s.l.length})</h3>${s.l.length?s.l.map(i=>itemRow(i,(i.status==='done'?'':stageTag(i))+(i.mcost!=null?` <span class="tag">${riyal(i.mcost)}</span>`:''))).join(''):`<div class="empty">${esc(!isMgmt()||ready('notes')?L('لا توجد طلبات لهذا الجهاز','No requests for this device'):L('جاري التحميل…','Loading…'))}</div>`}`;
}
$('dvTabs').addEventListener('click',e=>{const b=e.target.closest('[data-dvt]');if(b){dvTab=b.dataset.dvt;renderDevs()}});
$('dv_q').addEventListener('input',()=>renderDevs());$('dv_b').addEventListener('change',()=>renderDevs());
function devForm(x){
  dvEdit=x?x.no:'';$('dv_name').value=x?x.name:'';$('dv_maker').value=x?x.maker||'':'';$('dv_serial').value=x?x.serial||'':'';if(x)$('dv_d').value=x.d;
  devHead();
}
function devHead(){$('dvH').textContent=dvEdit?L('تعديل ','Edit ')+dvEdit:L('جهاز جديد','New device');$('dvSave').textContent=dvEdit?L('حفظ','Save'):L('أضف الجهاز','Add the device');$('dvCancel').hidden=!dvEdit}
$('dvCancel').onclick=()=>{devForm(null);$('dvNew').open=false;say('dvMsg','')};
/* numbers run on without a gap and are never used twice: the first free one after the last this person can see */
async function devNext(){
  const has=async n=>(await fs.doc('devices/'+devNoOf(n)).get()).exists;
  let lo=Math.max(0,...allDevs().map(x=>+x.no.slice(2))),step=1;while(await has(lo+step)){lo+=step;step*=2}
  let hi=lo+step;while(hi-lo>1){const m=(lo+hi)>>1;if(await has(m))lo=m;else hi=m}return hi;
}
$('fdv').addEventListener('submit',async e=>{
  e.preventDefault();if(!fs||!fbUser||!canDev())return;
  const name=val('dv_name').slice(0,80),d=$('dv_d').value,maker=val('dv_maker').slice(0,80),serial=val('dv_serial').slice(0,60);
  if(!name){say('dvMsg','اكتب اسم الجهاز · Write the device\'s name',1);$('dv_name').focus();return}
  if(!canDev(d)||!d){say('dvMsg','اختر المكان · Choose the place',1);return}
  const btn=$('dvSave'),b=deptOf(d).b,now=Date.now();btn.disabled=true;say('dvMsg','جاري الحفظ… · Saving…');
  try{
    if(dvEdit){const no=dvEdit;await fs.doc('devices/'+no).update({name,d,b,maker,serial,upAt:now,upBy:myName()});devForm(null);$('dvNew').open=false;say('dvMsg','');note(L('تم الحفظ ✓','Saved ✓'),1);return}
    let n=await devNext(),no='';
    for(let i=0;i<20&&!no;i++,n++){const id=devNoOf(n),ref=fs.doc('devices/'+id);
      await fs.runTransaction(async t=>{if((await t.get(ref)).exists)return;t.set(ref,{no:id,name,d,b,maker,serial,off:false,uid:fbUser.uid,byName:myName(),at:now});no=id})}
    if(!no)throw new Error('number');
    devForm(null);say('dvMsg',`أُضيف برقم ${no} ✓ · Added as ${no}`);$('dv_name').focus();
  }catch(err){say('dvMsg',errText(err),1)}finally{btn.disabled=false}
});
document.addEventListener('click',async e=>{
  const o=e.target.closest('[data-devopen]');if(o){openDev=o.dataset.devopen;if(location.hash==='#device')route();else location.hash='#device';return}
  const b=e.target.closest('[data-devask],[data-devst],[data-devedit],[data-devoff]');if(!b)return;
  const x=allDevs().find(d=>d.no===openDev);if(!x)return;
  if(b.matches('[data-devask]'))newMaint(x.no);
  else if(b.matches('[data-devst]'))devStickers([x],b);
  else if(b.matches('[data-devedit]')){location.hash='#devices';setTimeout(()=>{devForm(x);$('dvNew').open=true;say('dvMsg','');$('dv_name').focus();scrollTo({top:0})},80)}
  else{b.disabled=true;try{await fs.doc('devices/'+x.no).update({off:!x.off,upAt:Date.now(),upBy:myName()})}catch(err){b.disabled=false;note(errText(err))}}
});
$('dvPrint').onclick=e=>devStickers(devView(devStats()).sort((a,b)=>a.no.localeCompare(b.no,'en',{numeric:true})),e.currentTarget);

/* ---------- the QR code: the smallest size (21 squares), with the strongest correction, so a scratched or greasy sticker still reads ---------- */
function qrMatrix(text){
  const A='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:',bits=[],put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push(v>>i&1)};
  put(2,4);put(text.length,9);for(let i=0;i<text.length;i+=2)i+1<text.length?put(A.indexOf(text[i])*45+A.indexOf(text[i+1]),11):put(A.indexOf(text[i]),6);
  if(bits.length>72)throw new Error('qr');put(0,Math.min(4,72-bits.length));while(bits.length%8)bits.push(0);
  const w=[];for(let i=0;i<bits.length;i+=8)w.push(parseInt(bits.slice(i,i+8).join(''),2));for(let p=0;w.length<9;p++)w.push(p%2?17:236);
  const ex=[],lg=[];for(let i=0,v=1;i<255;i++){ex[i]=v;lg[v]=i;v<<=1;if(v&256)v^=285}
  const mul=(a,b)=>a&&b?ex[(lg[a]+lg[b])%255]:0;let g=[1];for(let i=0;i<17;i++){const n=[...g,0];g.forEach((c,k)=>{n[k+1]^=mul(c,ex[i])});g=n}
  const r=[...w,...Array(17).fill(0)];for(let i=0;i<9;i++){const c=r[i];if(c)g.forEach((v,k)=>{r[i+k]^=mul(v,c)})}
  const data=[...w,...r.slice(9)].flatMap(v=>[7,6,5,4,3,2,1,0].map(i=>v>>i&1));
  const make=m=>{
    const N=21,M=Array.from({length:N},()=>Array(N).fill(null));
    [[0,0],[0,14],[14,0]].forEach(([y,x])=>{for(let i=-1;i<8;i++)for(let j=-1;j<8;j++){const a=y+i,b=x+j;if(a<0||b<0||a>=N||b>=N)continue;const k=Math.max(Math.abs(i-3),Math.abs(j-3));M[a][b]=k!==2&&k<4?1:0}});
    for(let i=8;i<13;i++)M[6][i]=M[i][6]=i%2?0:1;M[13][8]=1;
    let f=(2<<3|m)<<10;for(let i=14;i>=10;i--)if(f>>i&1)f^=0x537<<(i-10);f=((2<<3|m)<<10|f)^0x5412;const F=i=>f>>i&1;
    for(let i=0;i<6;i++)M[i][8]=F(i);M[7][8]=F(6);M[8][8]=F(7);M[8][7]=F(8);for(let i=9;i<15;i++)M[8][14-i]=F(i);
    for(let i=0;i<8;i++)M[8][20-i]=F(i);for(let i=8;i<15;i++)M[6+i][8]=F(i);
    const K=[(y,x)=>(y+x)%2,y=>y%2,(y,x)=>x%3,(y,x)=>(y+x)%3,(y,x)=>((y>>1)+Math.floor(x/3))%2,(y,x)=>y*x%2+y*x%3,(y,x)=>(y*x%2+y*x%3)%2,(y,x)=>((y+x)%2+y*x%3)%2][m];
    let i=0;for(let x=20,up=true;x>0;x-=2,up=!up){if(x===6)x=5;for(let t=0;t<N;t++){const y=up?20-t:t;for(const c of [x,x-1])if(M[y][c]===null)M[y][c]=(data[i++]||0)^(K(y,c)?0:1)}}
    /* the pattern with the fewest long runs and solid blocks is the easiest to read */
    let p=0;const run=l=>{let c=1;for(let k=1;k<=N;k++){if(l[k]===l[k-1])c++;else{if(c>4)p+=c-2;c=1}}const t=l.join('');for(let k=0;k<N-6;k++)if(t.substr(k,7)==='1011101'&&(/^0*$/.test(t.slice(Math.max(0,k-4),k))||/^0*$/.test(t.slice(k+7,k+11))))p+=40};
    for(let k=0;k<N;k++){run(M[k]);run(M.map(z=>z[k]))}for(let y=0;y<20;y++)for(let x=0;x<20;x++)if(M[y][x]===M[y][x+1]&&M[y][x]===M[y+1][x]&&M[y][x]===M[y+1][x+1])p+=3;
    p+=10*Math.floor(Math.abs(M.flat().reduce((t,v)=>t+v,0)/(N*N)*100-50)/5);
    return [p,M]};
  return [0,1,2,3,4,5,6,7].map(make).sort((a,b)=>a[0]-b[0])[0][1];
}
function qrPNG(text){const M=qrMatrix(text),z=8,n=(21+8)*z,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,n,n);g.fillStyle='#000';M.forEach((r,y)=>r.forEach((v,x)=>{if(v)g.fillRect((x+4)*z,(y+4)*z,z,z)}));return c.toDataURL('image/png')}
function devStickers(l,btn){
  if(!l.length)return;const R=[];for(let i=0;i<l.length;i+=3)R.push(l.slice(i,i+3));
  makePDF(R.map(r=>`<div class="blk stkr">${r.map(x=>`<div class="stk"><img src="${qrPNG(x.no)}" width="116" height="116" alt=""><div><b dir="ltr">${esc(x.no)}</b><span>${esc(x.name)}</span><small>${esc(devPlace(x))}</small></div></div>`).join('')}</div>`).join(''),
    pdfName('qr-stickers',l.length===1?l[0].no:l[0].no+'_'+l[l.length-1].no),btn,{sticker:true,title:L('ملصقات الأجهزة','Device stickers')+' '+(l.length===1?l[0].no:l[0].no+' → '+l[l.length-1].no)});
}

/* ---------- reading a sticker: live camera, or one photo when the browser gives no camera ---------- */
const QR_LIB='https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
let scS=null,scT=0,scTo='',scDet;
async function qrRead(src,w,h){
  if(scDet===undefined){scDet=null;try{if(window.BarcodeDetector&&(await BarcodeDetector.getSupportedFormats()).includes('qr_code'))scDet=new BarcodeDetector({formats:['qr_code']})}catch(err){}}
  const k=Math.min(1,900/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,c.width,c.height);
  if(scDet)try{const r=await scDet.detect(c);if(r.length)return r[0].rawValue}catch(err){scDet=null}
  if(!window.jsQR)await loadScript(QR_LIB);
  const d=g.getImageData(0,0,c.width,c.height),r=window.jsQR(d.data,c.width,c.height);return r?r.data:'';
}
function scSay(t){$('scMsg').textContent=t}
function scStop(){clearTimeout(scT);scT=0;if(scS)scS.getTracks().forEach(t=>t.stop());scS=null;$('scV').srcObject=null;$('scanBox').hidden=true}
function scGot(t){
  const no=/^T-\d{3,5}$/.test(t)?t:'';if(!no){scSay(L('هذا ليس ملصق جهاز من التطبيق','This is not a device sticker from the app'));return false}
  const to=scTo;scStop();try{navigator.vibrate&&navigator.vibrate(60)}catch(err){}
  if(to==='page'){openScanned(no);return true}
  const i=$(to);if(i){i.value=no;i.dispatchEvent(new Event('input',{bubbles:true}));devShow(to)}return true;
}
async function openScanned(no){
  if(!allDevs().some(x=>x.no===no)){const x=await getDev(no);note(x===null?L(`لا يوجد جهاز برقم ${no}`,`There is no device ${no}`):L(`الجهاز ${no} ليس في فروعك`,`Device ${no} is not in your branches`));return}
  openDev=no;location.hash='#device';
}
async function scan(to){
  scTo=to;$('scanBox').hidden=false;$('scV').hidden=true;scSay(L('جاري فتح الكاميرا…','Opening the camera…'));$('scX').focus();
  try{
    const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});
    if($('scanBox').hidden){s.getTracks().forEach(t=>t.stop());return}
    scS=s;const v=$('scV');v.srcObject=s;v.hidden=false;await v.play();scSay(L('وجّه الكاميرا على الملصق','Point the camera at the sticker'));
    const tick=async()=>{if(!scS||scS!==s)return;if(v.videoWidth)try{const t=await qrRead(v,v.videoWidth,v.videoHeight);if(scS!==s)return;if(t&&scGot(t))return}catch(err){scSay(L('تعذّر قراءة الملصق. تأكد من الإنترنت أو اكتب الرقم','The sticker could not be read. Check the internet, or type the number'))}scT=setTimeout(tick,250)};tick();
  }catch(err){if(!$('scanBox').hidden)scSay(L('الكاميرا غير متاحة هنا. صوّر الملصق من الزر، أو أغلق واكتب الرقم','The camera is not available here. Take a photo with the button, or close and type the number'))}
}
$('scX').onclick=scStop;
$('sc_f').addEventListener('change',async()=>{const f=$('sc_f').files[0];$('sc_f').value='';if(!f)return;scSay(L('جاري القراءة…','Reading…'));
  try{const im=await loadImg(f),t=await qrRead(im,im.naturalWidth,im.naturalHeight);if(!t)scSay(L('لم أجد الملصق في الصورة. قرّب أكثر، أو اكتب الرقم','No sticker found in the photo. Get closer, or type the number'));else scGot(t)}
  catch(err){scSay(L('تعذّر قراءة الملصق. تأكد من الإنترنت أو اكتب الرقم','The sticker could not be read. Check the internet, or type the number'))}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-scan]');if(b)scan(b.dataset.scan)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('scanBox').hidden)scStop()});
addEventListener('hashchange',()=>{if(!$('scanBox').hidden)scStop()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&scS)scStop()});

const allMoney=()=>rows('money');
const allCash=()=>rows('money').filter(x=>x.t==='cash');
const allBuys=()=>rows('buys').concat(rows('money').filter(x=>x.t==='buy'));
const allStaff=()=>rows('staff');
const allStock=()=>rows('stock');
const allDeps=()=>rows('deps');
/* cash waiting for this person: given to them by name. Older handovers have only a typed name, so they wait for the person
   whose name it is and nobody else, the main user included */
const typedMe=t=>{const w=norm(t).split(/\s+/).filter(Boolean),me=norm(myName()).split(/\s+/);return w.length>0&&w.every(k=>me.includes(k))};
const forMe=x=>!x.void&&!!fbUser&&x.uid!==fbUser.uid&&(x.toUid?x.toUid===fbUser.uid:typedMe(x.toName));
const noReceiver=()=>role==='owner'&&!viewAs?allHand().filter(x=>x.st==='sent'&&!x.toUid&&!forMe(x)).sort(sortInc):[];
const allHand=()=>rows('hand').filter(x=>!x.void);
const toCheck=()=>[...allCash(),...allBuys(),...allStock(),...allDeps()];
/* everyone's inbox: messages from the main user, questions about what they sent, answers, forwarded items.
   Whoever may send also sees what they sent, and nobody else's. */
const myInbox=()=>ownInbox;
const unreadCount=()=>!fbUser?0:myInbox().filter(m=>!m.read).length;
const MSG_SENDERS=['owner','ceo','opsmgr','hr','brmgr','brhead'],canSend=()=>!viewAs&&MSG_SENDERS.includes(role);
const SENT={};
function subMsgs(){
  const got=(k,s)=>{SENT[k]=s.docs.map(x=>({id:x.id,...x.data()}));const m=new Map();Object.values(SENT).forEach(l=>l.forEach(x=>{if(x.from===fbUser.uid)m.set(x.id,x)}));msgs=[...m.values()].sort((a,b)=>b.at-a.at);if(!s.metadata.fromCache)msgReady=true;renderSoon()};
  for(const k in SENT)delete SENT[k];
  if(canSend()){
    /* what I sent in the last four months; messages from before had no month and all came from the main user */
    const mine=fs.collection('messages').where('from','==',fbUser.uid),mo=[0,1,2,3].map(n=>{const d=new Date(bizDate().slice(0,7)+'-15T12:00:00Z');d.setUTCMonth(d.getUTCMonth()-n);return d.toISOString().slice(0,7)});
    dataSubs.push(mine.where('mo','in',mo).limit(300).onSnapshot(META,s=>got('new',s),fail));
    if(role==='owner')dataSubs.push(mine.limit(100).onSnapshot(META,s=>got('old',s),fail));
  }else msgReady=true;
  dataSubs.push(fs.collection(`users/${fbUser.uid}/inbox`).orderBy('at','desc').limit(150).onSnapshot(META,s=>{ownInbox=s.docs.map(x=>({id:x.id,...x.data()}));if(!s.metadata.fromCache)inReady=true;renderSoon()},fail));
}
const fileCache={},pdfUrl={};

/* ---------- attachments: photos and PDFs ---------- */
const PDF_MAX_BYTES=3000000,PART=850000;
const PICKERS=new Map();
const fileKind=f=>/pdf$/i.test(f.type||'')||/\.pdf$/i.test(f.name||'')?'pdf':/^image\//.test(f.type||'')?'img':'';
/* photos and PDFs waiting to be sent from one form. The form can be drawn again meanwhile: draw() puts them back */
function makePicker(p,max){
  if(PICKERS.has(p))return PICKERS.get(p);
  const items=[],msg=t=>{const m=$(p+'_fMsg');if(m){m.textContent=t||'';m.style.color=t?'var(--redt)':''}};
  const pick={items,draw(){const box=$(p+'_flist');if(!box)return;const h=items.map((x,i)=>x.kind==='img'
    ?`<div class="ph"><img src="${x.url}" alt="صورة ${i+1} · Photo ${i+1}"><button type="button" data-frm="${i}" data-fp0="${esc(p)}" aria-label="حذف · Remove">×</button></div>`
    :`<div class="fchip" data-raw><b>PDF</b><span>${esc(x.file.name)}</span><button type="button" data-frm="${i}" data-fp0="${esc(p)}" aria-label="Remove">×</button></div>`).join('');
      if(box.dataset.h!==h){box.innerHTML=h;box.dataset.h=h}},
    add(list){let bad=0,full=false;[...list].forEach(f=>{const k=fileKind(f);if(!k){bad=1;return}if(items.length>=(max||6)){full=true;return}
        if(k==='pdf'&&f.size>PDF_MAX_BYTES){bad=2;return}items.push({file:f,kind:k,url:k==='img'?URL.createObjectURL(f):''})});
      msg(bad===2?L('ملف PDF أكبر من 3 ميجابايت، صوّره بدلاً من ذلك','A PDF is over 3 MB; take a photo of it instead'):bad?L('الصور وملفات PDF فقط','Photos and PDFs only'):full?L(`${max||6} مرفقات كحد أقصى`,`${max||6} attachments at most`):'');pick.draw()},
    remove(i){const x=items.splice(i,1)[0];if(x&&x.url)URL.revokeObjectURL(x.url);pick.draw()},
    clear(){items.splice(0).forEach(x=>{if(x.url)URL.revokeObjectURL(x.url)});pick.draw();msg('')}};
  PICKERS.set(p,pick);return pick;
}
document.addEventListener('change',e=>{const m=e.target.type==='file'&&/^(.+)_(files|cam)$/.exec(e.target.id),pk=m&&PICKERS.get(m[1]);if(!pk)return;pk.add(e.target.files);e.target.value=''});
document.addEventListener('click',e=>{const b=e.target.closest('[data-frm]');if(b&&PICKERS.has(b.dataset.fp0))PICKERS.get(b.dataset.fp0).remove(+b.dataset.frm)});
/* the attachments box for forms drawn by the app (questions and answers) */
/* the two attachment buttons of the forms on the page */
document.querySelectorAll('[data-ic]').forEach(l=>{l.innerHTML=icon(l.dataset.ic);const i=$(l.htmlFor);if(i)i.setAttribute('aria-label',l.title)});
/* one row under a text box: microphone, camera, file */
const toolsHTML=(id,p)=>`<div class="att" data-raw><div class="tools">${dictRow(id)}<label class="icb" for="${p}_cam" title="${esc(L('التقاط صورة','Take a photo'))}">${icon('cam')}</label><input id="${p}_cam" class="vh" type="file" accept="image/*" capture="environment" aria-label="${esc(L('التقاط صورة','Take a photo'))}">
  <label class="icb" for="${p}_files" title="${esc(L('صورة أو PDF','Photo or PDF'))}">${icon('clip')}</label><input id="${p}_files" class="vh" type="file" accept="image/*,application/pdf,.pdf" multiple aria-label="${esc(L('صورة أو PDF','Photo or PDF'))}"></div>
  <p class="msg" id="${p}_fMsg" role="status"></p><div class="thumbs" id="${p}_flist"></div></div>`;
const attHTML=p=>`<div class="att" data-raw><span class="lbl">${esc(L('المرفقات (اختياري)','Attachments (optional)'))}</span><div class="twobtn">
  <label class="icb" for="${p}_cam" title="${esc(L('التقاط صورة','Take a photo'))}">${icon('cam')}</label><input id="${p}_cam" class="vh" type="file" accept="image/*" capture="environment">
  <label class="icb" for="${p}_files" title="${esc(L('صورة أو PDF','Photo or PDF'))}">${icon('clip')}</label><input id="${p}_files" class="vh" type="file" accept="image/*,application/pdf,.pdf" multiple></div>
  <p class="msg" id="${p}_fMsg" role="status"></p><div class="thumbs" id="${p}_flist"></div></div>`;
async function fileData(x){
  if(x.kind==='img')return await toDataURL(x.file);
  const d=await blobToDataURL(x.file);
  if(d.length>PART*6)throw Object.assign(new Error('big'),{big:true});
  return 'data:application/pdf'+d.slice(d.indexOf(';'));
}
/* a file bigger than one database record is saved in parts: id, id~1, id~2… */
async function saveFiles(base,items,extra){
  const files=[];let lost=0,queued=false,big=0;
  for(const x of items){
    try{const data=await fileData(x),ref=fs.collection(base).doc(),name=(x.file.name||'file').slice(0,80);
      const parts=Math.ceil(data.length/PART)||1,m=Object.assign({uid:fbUser.uid,at:Date.now()},extra||{});
      for(let n=1;n<parts;n++)if(await save(fs.doc(`${base}/${ref.id}~${n}`),Object.assign({data:data.slice(n*PART,(n+1)*PART),kind:'part'},m))==='queued')queued=true;
      if(await save(ref,Object.assign({data:data.slice(0,PART),kind:x.kind,name,parts},m))==='queued')queued=true;
      files.push({id:ref.id,kind:x.kind,name});fileCache[base+'/'+ref.id]=data}
    catch(err){if(err&&err.big)big++;else lost++}
  }
  return {files,lost,queued,big};
}
const FCOL={photos:'notes',voice:'notes',mfiles:'money',bfiles:'buys',sfiles:'stock',dfiles:'deps',pfiles:'staff',hfiles:'hand'};
/* an attachment follows the record it belongs to; what is still private, or came in a message, is the person's own */
function canDownFile(p){const q=String(p||'').split('/');if(q[0]==='users'||q[0]==='messages')return true;if(q[0]==='fin')return canDown('fin');return canDown(q[2]==='tfiles'?(openRef&&openRef.c)||'notes':FCOL[q[2]]||'notes')}
function filesHTML(files,base){
  files=files||[];if(!files.length)return '';
  const img=files.filter(f=>f.kind==='img'),rest=files.filter(f=>f.kind!=='img');
  return (img.length?`<div class="thumbs">${img.map((f,n)=>`<img data-fp="${esc(base+'/'+f.id)}" alt="صورة ${n+1} · Photo ${n+1}">`).join('')}</div>`:'')
    +(rest.length?`<div class="files">${rest.map(f=>f.kind==='audio'
      ?`<div class="voice"><audio controls preload="none" data-fp="${esc(base+'/'+f.id)}" aria-label="رسالة صوتية · Voice note"></audio>${f.secs?`<small>${fmtSecs(f.secs)}</small>`:''}</div>`
      :`<a class="fchip" data-raw data-pdf="${esc(base+'/'+f.id)}" target="_blank" rel="noopener"><b>PDF</b><span>${esc(f.name||'file.pdf')}</span></a>${!canDownFile(base+'/'+f.id)?'':`<a class="fdl" data-raw data-fdl data-pdf="${esc(base+'/'+f.id)}" download="${esc(f.name||'file.pdf')}" aria-label="${esc(L('تنزيل','Download'))}">⬇</a>`}`).join('')}</div>`:'');
}
function fillFile(el,p){
  const d=fileCache[p];if(typeof d!=='string'||!d)return;
  if(el.tagName==='A'){
    if(el.getAttribute('href')||!/^data:application\/pdf/.test(d))return;
    if(!pdfUrl[p]){try{const bin=atob(d.slice(d.indexOf(',')+1)),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);pdfUrl[p]=URL.createObjectURL(new Blob([u8],{type:'application/pdf'}))}catch(err){return}}
    el.href=pdfUrl[p];return;
  }
  if(el.getAttribute('src'))return;
  if((el.tagName==='IMG'&&/^data:image\//.test(d))||(el.tagName==='AUDIO'&&/^data:audio\//.test(d)))el.src=d;
}
function hydrateFiles(){
  if(!fs)return;
  document.querySelectorAll('img[data-fp]:not([src]),audio[data-fp]:not([src]),a[data-pdf]:not([href])').forEach(el=>{
    const p=el.dataset.fp||el.dataset.pdf;
    if(fileCache[p]){fillFile(el,p);return}
    if(fileCache[p]==='')return;
    fileCache[p]='';
    fs.doc(p).get().then(async s=>{if(s.exists&&s.data().data){let d=s.data().data;for(let n=1;n<(s.data().parts||1);n++)d+=(await fs.doc(p+'~'+n).get()).data().data;fileCache[p]=d;document.querySelectorAll('[data-fp],[data-pdf]').forEach(x=>{if((x.dataset.fp||x.dataset.pdf)===p)fillFile(x,p)})}else delete fileCache[p]}).catch(()=>{delete fileCache[p]});
  });
}
document.addEventListener('click',e=>{const im=e.target.closest('.thumbs img[data-fp]');if(im&&im.src)openLight(im)});
document.addEventListener('click',e=>{const a=e.target.closest('a[data-pdf]');if(a&&!a.getAttribute('href')){e.preventDefault();note('الملف يتحمّل، حاول بعد لحظة · The file is still loading, try again in a moment',true)}});

/* ---------- forms: lists and defaults ---------- */
$('c_shift').innerHTML=opts(SHIFTS,'',CHOOSE);
$('b_paid').innerHTML=opts(PAID,'',CHOOSE);
/* ---------- every list shows only what the branch is made of ----------
   One source for all of them: the open places of the branch (Branches page). A place added or closed there changes every list */
const brPlaces=b=>DEPTS.filter(d=>d.b===b&&!d.off);
/* the branches this person works with; management and the offices: all */
const visBr=()=>isMgmt()?BRANCHES.map(b=>b.id):uniq([...COLS.flatMap(readDepts),...sendDepts(),...depSendDepts()].map(d=>deptOf(d).b).filter(Boolean)).filter(b=>BRANCHES.some(x=>x.id===b&&!x.off));
const brOpts=()=>{const v=visBr();return BR.filter(b=>v.includes(b[0]))};
/* fills a filter and hides it when there is nothing to choose between */
function drawPick(id,list,blank){const s=$(id),k=JSON.stringify([list,LANG]);if(s.dataset.h!==k){const v=s.value;s.dataset.h=k;s.innerHTML=opts(list,'',blank);langify(s);s.value=list.some(x=>x[0]===v)?v:''}s.closest('div').hidden=list.length<2}
/* what a bill can be for: the places of the branch it is bought for */
function forOf(b){
  const qaf=brandIs(b)==='QAF',m=new Map();
  brPlaces(b).forEach(d=>{if(m.has(d.cat))return;const f=BUY_FOR.find(x=>x[0]===d.cat);m.set(d.cat,qaf&&d.sales?[d.cat,'الفرع','Branch']:d.cat==='warehouse'?[d.cat,'المستودع','Warehouse']:d.cat==='other'||!f?[d.cat,...d.sh]:f)});
  return [...m.values()];
}
/* whoever can choose every place of the branch above has already said what the bill is for: it is not asked twice */
const forAsked=()=>{const s=$('b_dept'),l=[...s.options].map(o=>o.value).filter(Boolean),b=deptOf(s.value||l[0]).b;return forOf(b).length>1&&!(l.length>1&&brPlaces(b).every(d=>l.includes(d.id)))};
function drawBuyFor(){
  const s=$('b_for'),d=deptOf($('b_dept').value),l=forOf(d.b),ask=forAsked(),k=d.b+l.map(f=>f[0]).join()+LANG;
  document.querySelector('label[for=b_dept]').textContent=ask?L('القسم','Department'):L('اشتريت من أجل','Bought for');
  if(s.dataset.k!==k){const v=s.value;s.dataset.k=k;s.innerHTML=opts(l,'',CHOOSE);langify(s);s.value=l.some(f=>f[0]===v)?v:''}
  s.closest('div').hidden=!ask;
  if(!ask)s.value=l.some(f=>f[0]===d.cat)?d.cat:l.length===1?l[0][0]:'';
  else if(!s.value&&brandIs(d.b)==='QAF'&&l.some(f=>f[0]===d.cat))s.value=d.cat;
}
$('b_dept').addEventListener('change',()=>{$('b_for').value='';drawBuyFor()});
/* where a mistake came from: the places and jobs of that branch */
function drawSrc(){
  const b=deptOf($('i_dept').value).b,c=brPlaces(b).map(d=>d.cat),sells=brPlaces(b).some(d=>d.sales),need={kitchen:c.includes('kitchen'),service:c.includes('service'),cafe:c.includes('cafe'),ck:b==='ck',cashier:sells,expo:sells&&c.includes('kitchen'),packing:sells,guest:sells};
  const l=SOURCES.filter(x=>need[x[0]]!==false),s=$('i_src'),k=l.map(x=>x[0]).join()+LANG;if(s.dataset.k!==k){const v=s.value;s.dataset.k=k;s.innerHTML=opts(l,'',CHOOSE);langify(s);s.value=l.some(x=>x[0]===v)?v:''}
  const m=brandIs(b)==='QAF'?DRINK_NAMES:MENU.map(menuName),mk=brandIs(b)==='QAF'?'q':'k';if($('menuList').dataset.k!==mk){$('menuList').dataset.k=mk;$('menuList').innerHTML=m.map(n=>`<option value="${esc(n)}"></option>`).join('')}
}
$('i_dept').addEventListener('change',drawSrc);
$('p_type').innerHTML=opts(PEN,'',CHOOSE);
$('x_type').innerHTML=opts(XTYPES,'day');$('x_app').innerHTML=opts(APPS,'',CHOOSE);$('x_status').innerHTML=opts(XSTATUS,'',CHOOSE);
$('x_branch').innerHTML=opts(BR.filter(b=>b[0]!=='hq'));
$('pDeptF').innerHTML=opts(DEPT_O,'','كل الأقسام · All');$('pTypeF').innerHTML=opts(PEN,'','كل الأنواع · All types');

/* ---------- items the CEO and the operations manager add to the end-of-day report ----------
   Kept in config/report. An answer keeps the item's name with it, so a report still reads right after an item is renamed or removed */
let REPX=[];
const XQ_K=[['yn','نعم أو لا','Yes or no'],['num','رقم','A number'],['txt','كتابة','Text']],XQ_C=[['kitchen','المطابخ','Kitchens'],['warehouse','المستودعات','Warehouses'],['housing','السكن','Accommodation']];
const cleanRepX=d=>((d&&Array.isArray(d.items)&&d.items)||[]).filter(q=>q&&q.id&&q.ar&&XQ_K.some(k=>k[0]===q.k)).slice(0,30);
const subRepX=()=>dataSubs.push(fs.doc('config/report').onSnapshot(META,s=>{REPX=cleanRepX(s.exists?s.data():null);drawRepX();renderSoon()},()=>{}));
const repXFor=dept=>REPX.filter(q=>!(q.c||[]).length||q.c.includes(deptOf(dept).cat));
const xqRows=r=>r.hc?hcRows(r):(r.xq||[]).map(q=>[L(q.ar,q.en||q.ar),q.k==='yn'?(q.v?L('نعم','Yes'):L('لا','No')):String(q.v)]);
/* what is being written, kept through a reload like the rest of the form, and only for the same person */
let rxVal={},rxUid='';try{const d=JSON.parse(localStorage.getItem('kq-draft')||'null');if(d&&d.f){rxUid=d.uid||'';Object.keys(d.f).forEach(k=>{if(k.startsWith('r_x_'))rxVal[k]=d.f[k]})}}catch(err){}
$('r_x').addEventListener('input',e=>{if(e.target.dataset.xq){if(fbUser)rxUid=fbUser.uid;rxVal[e.target.id]=e.target.value}});
function drawRepX(){
  const l=repXFor($('r_dept').value),box=$('r_x'),k=JSON.stringify(l)+LANG+(fbUser?fbUser.uid:'');$('r_xSec').hidden=!l.length;if(box.dataset.k===k)return;box.dataset.k=k;
  if(fbUser&&rxUid&&rxUid!==fbUser.uid)rxVal={};
  box.innerHTML=l.map(q=>{const id='r_x_'+q.id,a=`id="${esc(id)}" data-xq="${esc(q.id)}"`;return `<div><label for="${esc(id)}">${esc(L(q.ar,q.en||q.ar))}</label>${q.k==='yn'?`<select ${a}><option value=""></option><option value="1">${esc(L('نعم','Yes'))}</option><option value="0">${esc(L('لا','No'))}</option></select>`:q.k==='num'?`<input ${a} type="number" inputmode="decimal" step="any">`:`<textarea ${a} maxlength="1000"></textarea>`}</div>`}).join('');
  box.querySelectorAll('[data-xq]').forEach(n=>{const v=rxVal[n.id];if(v)n.value=v});
}
const readRepX=dept=>repXFor(dept).map(q=>{const n=$('r_x_'+q.id),v=n?n.value.trim():'';return v===''?null:{id:q.id,ar:q.ar,en:q.en||'',k:q.k,v:q.k==='yn'?v==='1':q.k==='num'?num(v):v}}).filter(q=>q&&q.v!==null);
const clearRepX=()=>{rxVal={};document.querySelectorAll('#r_x [data-xq]').forEach(n=>n.value='')};
/* the page where the items are added, renamed and removed */
let rsEdit='';
function renderRepSet(){
  const C=q=>(q.c||[]).length?XQ_C.filter(c=>q.c.includes(c[0])).map(c=>L(c[1],c[2])).join('، '):L('كل الأقسام','Every department');
  $('rsList').innerHTML=REPX.map(q=>`<div class="rsrow" data-rs="${esc(q.id)}"><div><b>${esc(L(q.ar,q.en||q.ar))}</b><small>${esc(lab(XQ_K,q.k))} · ${esc(C(q))}</small></div><button class="linkbtn" type="button" data-rsed>${esc(L('تعديل','Edit'))}</button><button class="x" type="button" data-rsdel>${esc(L('حذف','Remove'))}</button></div>`).join('')||`<div class="empty">${esc(L('ما أضفتم أي بند بعد','No items added yet'))}</div>`;
  $('rsT').textContent=rsEdit?L('تعديل البند','Edit the item'):L('بند جديد','New item');$('rsBtn').textContent=rsEdit?L('حفظ التعديل','Save the change'):L('أضف البند','Add the item');$('rsX').hidden=!rsEdit;
}
function rsFill(q){rsEdit=q?q.id:'';$('rs_ar').value=q?q.ar:'';$('rs_en').value=q?q.en||'':'';$('rs_k').value=q?q.k:'yn';$('rs_k').disabled=!!q;document.querySelectorAll('#rs_c input').forEach(i=>i.checked=!!q&&(q.c||[]).includes(i.value));renderRepSet()}
$('rs_k').innerHTML=opts(XQ_K,'yn');
$('rs_c').innerHTML=XQ_C.map(c=>`<label><input type="checkbox" value="${c[0]}"><span>${esc(c[1])} · ${esc(c[2])}</span></label>`).join('');
const saveRepX=l=>fs.doc('config/report').set({items:l,at:Date.now(),by:myName()});
$('rsX').onclick=()=>{rsFill(null);say('rsMsg','')};
$('frs').addEventListener('submit',async e=>{
  e.preventDefault();if(!fs||!fbUser||viewAs||!isMgmt())return;
  const ar=val('rs_ar').slice(0,80),en=val('rs_en').slice(0,80),c=[...document.querySelectorAll('#rs_c input:checked')].map(i=>i.value);
  if(!ar){say('rsMsg','اكتب اسم البند · Write the item\'s name',1);$('rs_ar').focus();return}
  if(REPX.some(q=>q.id!==rsEdit&&norm(q.ar)===norm(ar))){say('rsMsg','هذا البند موجود · This item is already there',1);return}
  if(!rsEdit&&REPX.length>=30){say('rsMsg','30 بنداً كحد أقصى · 30 items at most',1);return}
  const was=rsEdit,l=was?REPX.map(q=>q.id===was?{...q,ar,en,c}:q):[...REPX,{id:'q'+Date.now().toString(36),ar,en,k:$('rs_k').value,c}];
  $('rsBtn').disabled=true;try{await saveRepX(l);REPX=l;rsFill(null);say('rsMsg',was?'تم الحفظ ✓ · Saved ✓':'أُضيف ✓ يظهر الآن في تقرير نهاية اليوم · Added ✓ It now shows in the end-of-day report')}catch(err){say('rsMsg',errText(err),1)}finally{$('rsBtn').disabled=false}
});
$('rsList').addEventListener('click',async e=>{
  const r=e.target.closest('[data-rs]');if(!r||viewAs)return;const q=REPX.find(v=>v.id===r.dataset.rs),d=e.target.closest('[data-rsdel]');if(!q)return;
  if(e.target.closest('[data-rsed]')){rsFill(q);$('rs_ar').focus();return}
  if(!d)return;if(!sureTwice(d)){d.textContent=L('اضغط مرة ثانية للحذف','Tap again to remove');return}
  try{const l=REPX.filter(v=>v.id!==q.id);await saveRepX(l);REPX=l;if(rsEdit===q.id)rsFill(null);renderRepSet();say('rsMsg','حُذف ✓ التقارير القديمة تبقى كما هي · Removed ✓ Older reports stay as they are')}catch(err){say('rsMsg',errText(err),1)}
});

/* ---------- the number of a note: "T15", the same in Arabic and English ----------
   No dash: "T-015" is how a device is numbered.
   Each branch has its own count in counters/{branch}. With no internet the note goes without a number, and the server gives it one */
const NO_L={taif:'T',makkah:'M',jeddah:'J',qaf:'Q',ck:'MK',wh:'W'};
function noLetter(b){
  const used=new Set(Object.values(NO_L));if(NO_L[b])return NO_L[b];let out='';
  for(const v of BRANCHES.filter(x=>!NO_L[x.id])){const n=String(v.en||'').replace(/^(kenzo|qaf)\s+/i,'').toUpperCase().replace(/[^A-Z]/g,'')||'X',w=v.brand==='QAF'?'Q'+n:n;let l=[1,2,3].map(k=>w.slice(0,k)).find(c=>!used.has(c))||w.slice(0,2)+used.size;used.add(l);if(v.id===b)out=l}
  return out||'X';
}
async function takeNo(dept){
  const b=deptOf(dept).b;if(!b||!fs||navigator.onLine===false)return '';
  const ref=fs.doc('counters/'+b);
  const p=fs.runTransaction(async t=>{const s=await t.get(ref),o=s.exists?s.data():null,n=o?o.n+1:1,l=o?o.l:noLetter(b);t.set(ref,{n,l,at:Date.now()});return l+n}).catch(()=>'');
  return Promise.race([p,new Promise(r=>setTimeout(()=>r(''),5000))]);
}
const cPick=makePicker('c'),bPick=makePicker('b'),mPick=makePicker('m'),xPick=makePicker('x'),iPick=makePicker('i'),qPick=makePicker('q'),rPick=makePicker('r'),pPick=makePicker('p'),yPick=makePicker('y'),kPick=makePicker('k'),hPick=makePicker('h'),oPick=makePicker('ho');
[ 'tAsk','tAns','tAdd','tFwd' ].forEach(p=>makePicker(p));
const mRec=makeRecorder('m');
/* a cashier closes in their own name. Anyone else picks the cashier from the branch's registered staff */
const branchPeople=b=>{const l=isMgmt()?dirLists(users)[b]||[]:DIR[b]||[];return fbUser&&!l.some(p=>p.id===fbUser.uid)&&!isMgmt()?[{id:fbUser.uid,name:myName(),role},...l]:l};
function drawCashier(){
  const own=role==='cashier';$('c_nameBox').hidden=true;$('c_date').hidden=!canLate();document.querySelector('label[for=c_date]').hidden=!canLate();$('c_whoBox').hidden=own;$('c_name').value=myName();
  const el=$('c_who'),v=el.value,l=branchPeople(deptOf($('c_dept').value).b).slice().sort((a,b)=>(a.role==='cashier'?0:1)-(b.role==='cashier'?0:1)||String(a.name).localeCompare(String(b.name)));
  const h=`<option value="">${esc(CHOOSE)}</option>`+l.map(p=>`<option value="${esc(p.id)}">${esc(p.name+(ROLE_L[p.role]?' — '+L(...ROLE_L[p.role]):''))}</option>`).join('');
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;langify(el);if(l.some(p=>p.id===v))el.value=v}
  /* the day cannot be changed; a branch manager can send a missed day, marked late */
  const free=canLate(),d=bizDate(deptOf($('c_dept').value).b),c=$('c_date');
  if(!free&&c.value!==d){c.value=d;dayLine('c_date')}c.disabled=!free;c.min=free?addDays(d,-7):'';
  const late=free&&c.value&&c.value<d;$('c_late').hidden=free&&!late;$('c_late').textContent=late?L('يوم سابق: سيُسجّل التقفيل «متأخر».','An earlier day: this closing will be marked "late".'):L('التقفيل ليوم العمل نفسه فقط. إذا فاتكم يوم، مدير الفرع يرسله.','Only for today\'s working day. If a day was missed, the branch manager sends it.');
}
const canLate=()=>role==='brmgr'||role==='owner';
['c_dept','c_date'].forEach(i=>$(i).addEventListener('change',drawCashier));
/* cash goes only to a registered person who may deposit it */
let DEPL=[];
const depPeople=us=>Object.entries(us).filter(([,u])=>u.dep===true&&ACTIVE_ROLES.includes(u.role)).sort((a,b)=>a[0]<b[0]?-1:1).map(([id,u])=>({id,name:u.name||'',role:u.role,b:u.branch||(u.dept?deptOf(u.dept).b:'')||'',...((u.branches||[]).length?{bs:u.branches}:{})}));
/* cash goes to someone of the same branch, or to management and the office people the main user allowed.
   The main warehouse serves every branch; a warehouse officer of one branch belongs to it */
const OFFICE_CASH=['owner','ceo','opsmgr','accountant','hr','procurement'],officeCash=p=>OFFICE_CASH.includes(p.role)||(p.role==='whead'&&['','wh'].includes(p.b||''));
const inPlace=(p,b)=>(!!p.b&&p.b===b)||(p.bs||[]).includes(b);
const receiversOf=b=>(isMgmt()?depPeople(users):DEPL).filter(p=>officeCash(p)||inPlace(p,b));
/* what each branch's record holds: its own people only, so no branch reads another's */
const depFor=(b,dep)=>b==='office'?dep.filter(officeCash):dep.filter(p=>!officeCash(p)&&inPlace(p,b));
function drawDepTo(){
  const b=deptOf($('h_dept').value).b,l=receiversOf(b).filter(p=>!fbUser||p.id!==fbUser.uid).sort((x,y)=>(x.b===b?0:1)-(y.b===b?0:1)||String(x.name).localeCompare(String(y.name))),el=$('h_to'),v=el.value;
  const h=`<option value="">${esc(CHOOSE)}</option>`+l.map(p=>`<option value="${esc(p.id)}">${esc([p.name,ROLE_L[p.role]?L(...ROLE_L[p.role]):'',p.b?brL(p.b):''].filter(Boolean).join(' — '))}</option>`).join('');
  $('h_none').hidden=l.length>0;if(el.dataset.h===h)return;el.dataset.h=h;el.innerHTML=h;langify(el);if(l.some(p=>p.id===v))el.value=v;
}
$('h_dept').addEventListener('change',drawDepTo);
/* late, or sent for someone else: said on the closing itself */
const closeTags=x=>x.t!=='cash'?'':`${x.late?`<span class="tag a">${esc(L('متأخر','Late'))}</span>`:''}${x.cashierUid&&x.cashierUid!==x.uid?`<span class="tag k">${esc(L(`أرسلها ${x.byName||''} عن ${x.cashier||''}`,`Sent by ${x.byName||''} for ${x.cashier||''}`))}</span>`:''}${mgrNotes(x).length?`<span class="tag a">📝 ${esc(L('عليها ملاحظة','Has a note'))}</span>`:''}`;
function extraDefaults(){
  scopeSelect('y_dept',depSendDepts());scopeSelect('k_dept',stockSendDepts());stockBoxes();calcDep();
  scopeSelect('c_dept',cashSendDepts());{const s=$('b_dept'),had=s.options[0]&&!s.options[0].value&&s.value;scopeSelect('b_dept',buySendDepts());
    /* the place answers "bought for": it is chosen, never filled in by itself */
    if(s.options.length>1&&!forAsked()){if(s.options[0].value){s.insertAdjacentHTML('afterbegin',`<option value="">${esc(CHOOSE)}</option>`);langify(s)}if(!had)s.value=''}}scopeSelect('p_dept',penSendDepts());scopeSelect('d_dept',drinkSendDepts());
  drawApps();
  /* procurement and the warehouse mostly buy stock for the warehouse */
  if(['procurement','whead','owner'].includes(role)&&!$('b_dept').dataset.set&&buySendDepts().includes('wh')){$('b_dept').value='wh';$('b_dept').dataset.set='1'}
  drawBuyFor();
  const shops=uniq(allBuys().map(b=>String(b.shop||'').trim()).filter(Boolean)).sort();
  if($('b_shops').dataset.n!==String(shops.length)){$('b_shops').innerHTML=shops.map(x=>`<option value="${esc(x)}"></option>`).join('');$('b_shops').dataset.n=String(shops.length)}
  {const l=allBuys().filter(b=>b.no&&!b.void).slice(0,200),h=l.map(b=>`<option value="${esc(b.no)}">${esc((b.shop||'')+' · '+b.date)}</option>`).join('');if($('k_bills').dataset.h!==h){$('k_bills').innerHTML=h;$('k_bills').dataset.h=h}}
  drawCashier();drawDepTo();
  scopeSelect('h_dept',handSendDepts());
  ['c_date','b_date','p_date','d_date','x_date','y_date','k_date','h_date'].forEach(freshDate);
  penBoxes();calcCash();
  const ph=$('v-pen').querySelector('h2'),pp=$('v-pen').querySelector('p');
  ph.innerHTML=isHR()?'قرار الموارد البشرية <span class="en">HR decision</span>':'جزاء موظف <span class="en">Staff penalty</span>';
  pp.textContent=isHR()?'سجّل كل جزاء أو قرار تتخذينه، ليبقى في ملف الموظف · Record every penalty or decision you take, so it stays on the employee\'s record.'
    :'لا يراه إلا أنت والموارد البشرية والإدارة · Only you, HR and management see it.';
  drawEmp();
  const dk=rows('drinks');
  $('empList2').innerHTML=[...new Set([...branchPeople(deptOf($('d_dept').value).b).map(p=>p.name),...dk.filter(x=>deptOf(itemDept(x)).b===deptOf($('d_dept').value).b).map(x=>String(x.emp||'').trim())].filter(Boolean))].map(n=>`<option value="${esc(n)}"></option>`).join('');
  $('drinkList').innerHTML=[...new Set([...dk.filter(x=>deptOf(itemDept(x)).b===deptOf($('d_dept').value).b).map(x=>String(x.drink||'').trim()).filter(Boolean),...(brPlaces(deptOf($('d_dept').value).b).some(d=>d.cat==='cafe')?DRINK_NAMES:[])])].map(n=>`<option value="${esc(n)}"></option>`).join('');
}

/* ---------- the cashier daily report: the paper Daily Report, one per shift ---------- */
const C_OPS={l86:'c_86',cancel:'c_cancel',ret:'c_return',lost:'c_lost',maint:'c_maint',wait:'c_wait',waitmin:'c_waitmin',peak:'c_peak',compl:'c_compl',praise:'c_praise',errors:'c_errors',delays:'c_delays',acc:'c_acc'};
/* the same thing sent twice needs a second tap */
function sureTwice(btn){if(btn.dataset.armed==='1'){btn.dataset.armed='';return true}btn.dataset.armed='1';setTimeout(()=>{btn.dataset.armed=''},8000);return false}
function calcCash(){
  const v={};SALES_IDS.forEach(k=>v[k]=num($('c_'+k).value));
  const any=SALES_IDS.some(k=>v[k]!=null);
  const B=(v.mada||0)+(v.visa||0)+(v.mc||0),C=(v.kapp||0)+(v.hunger||0)+(v.jahez||0)+(v.toyou||0)+(v.keeta||0)+(v.chefz||0);
  const actual=Math.round(((v.cash||0)+B+C)*100)/100,foodics=num($('c_foodics').value);
  const diff=any&&foodics!=null?Math.round((actual-foodics)*100)/100:null;
  $('c_B').textContent=any?sar(B):'—';$('c_C').textContent=any?sar(C):'—';$('c_actual').textContent=any?sar(actual):'—';
  const o=$('c_var');o.textContent=diff==null?'—':sgn(diff)+' SAR';o.className=diff==null?'':diff<0?'neg':diff>0?'pos':'zero';
  $('c_reasonBox').classList.toggle('need',!!(diff&&Math.abs(diff)>=0.01));
  return {v,any,B,C,actual,foodics,diff};
}
$('fc').addEventListener('input',e=>{if(/^c_(cash|mada|visa|mc|kapp|hunger|jahez|toyou|keeta|chefz|foodics)$/.test(e.target.id))calcCash()});
$('fc').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  if(!$('cBtn').offsetParent){cNextGo();return}
  const T=calcCash(),dept=$('c_dept').value;
  if(!cashSendDepts().includes(dept)){say('cMsg','اختر الفرع · Choose the branch',1);return}
  if(!$('c_shift').value){say('cMsg','اختر الوردية · Choose the shift',1);cFocus('c_shift');return}
  if(!T.any){say('cMsg','أدخل مبالغ المبيعات · Enter the sales amounts',1);cFocus('c_cash');return}
  if(T.foodics==null){say('cMsg','أدخل صافي المبيعات في فودكس · Enter the net sales per Foodics',1);cFocus('c_foodics');return}
  if(T.diff&&Math.abs(T.diff)>=0.01&&!val('c_mnote')){say('cMsg','اكتب سبب الفرق · Explain the difference',1);cFocus('c_mnote');return}
  if(!dateOk('c_date','cMsg')){cFocus('c_date');return}
  const who=role==='cashier'?{id:fbUser.uid,name:myName()}:branchPeople(deptOf(dept).b).find(p=>p.id===$('c_who').value);
  if(!who){say('cMsg','اختر اسم الكاشير · Choose the cashier',1);cFocus('c_who');return}
  const workDay=bizDate(deptOf(dept).b),day=canLate()?$('c_date').value||workDay:workDay,late=day<workDay;
  if(late&&day<addDays(workDay,-7)){say('cMsg','آخر 7 أيام فقط · Only the last 7 days',1);return}
  const btn=$('cBtn');
  if(allCash().some(c=>!c.void&&c.uid===fbUser.uid&&c.dept===dept&&c.date===day&&c.shift===$('c_shift').value)&&!sureTwice(btn)){say('cMsg','أرسلت تقفيل هذه الوردية من قبل. اضغط مرة ثانية إذا كان تقريراً إضافياً · You already sent this shift\'s closing. Tap again if this is an extra one.',1);return}
  btn.disabled=true;say('cMsg','جاري الإرسال… · Sending…');
  try{
    const fr=await saveFiles(`depts/${dept}/mfiles`,cPick.items);
    const ops={};for(const k in C_OPS){const el=$(C_OPS[k]),v=OPS_NUM.has(k)?num(el.value):el.value.trim();if(v!==null&&v!=='')ops[k]=v}
    const doc=Object.assign({t:'cash',date:day,at:Date.now(),dept,uid:fbUser.uid,byName:myName(),byRole:role,cashier:who.name,cashierUid:who.id,h3:false,h15:false,...(late?{late:true}:{}),shift:$('c_shift').value},T.v,
      {card:T.B,apps:T.C,total:T.actual,foodics:T.foodics,diff:T.diff,note:val('c_mnote'),orders:num($('c_orders').value),ops,opnotes:val('c_opnotes'),notes:val('c_notes'),files:fr.files,void:false});
    const r=await save(fs.collection(`depts/${dept}/money`).doc(),doc);
    [...SALES_IDS,'foodics','orders','mnote','notes','opnotes'].forEach(k=>$('c_'+k).value='');Object.values(C_OPS).forEach(id=>$(id).value='');$('c_shift').value='';
    $('c_who').value='';$('c_date').value=workDay;drawCashier();$('c_opsBox').open=false;cPick.clear();calcCash();saveDraft();cGo(1,1);
    say('cMsg',r==='queued'||fr.queued?QUEUED:fr.big?'أُرسل التقرير، لكن ملف PDF كان كبيراً جداً · Report sent, but a PDF was too large':fr.lost?'أُرسل التقرير بدون بعض المرفقات · Report sent without some attachments':'تم إرسال التقرير ✓ · Report sent',!!(fr.big||fr.lost));
  }catch(err){say('cMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- purchases: one bill, one or more items ---------- */
let bItems=[{n:'',q:'',a:''}];
function drawItems(){
  $('b_items').innerHTML=bItems.map((it,i)=>`<div class="itemrow" data-i="${i}">
    <div><label for="bi_n${i}">الصنف · Item</label><input id="bi_n${i}" data-f="n" data-k="1" value="${esc(it.n)}"></div>
    <div><label for="bi_q${i}">الكمية · Qty</label><input id="bi_q${i}" data-f="q" data-k="1" value="${esc(it.q)}"></div>
    <div><label for="bi_a${i}">المبلغ · Amount</label><input id="bi_a${i}" data-f="a" data-k="1" value="${esc(it.a)}" type="number" inputmode="decimal" min="0" step="0.01"></div>
    <button type="button" class="btn ghost small" data-rmi aria-label="حذف الصنف · Remove item">×</button></div>`).join('');
}
$('b_items').addEventListener('input',e=>{const r=e.target.closest('.itemrow');if(!r||!e.target.dataset.f)return;bItems[+r.dataset.i][e.target.dataset.f]=e.target.value;
  const t=bItems.reduce((s,x)=>s+(num(x.a)||0),0);if(t&&!$('b_amount').dataset.typed)$('b_amount').value=Math.round(t*100)/100});
$('b_amount').addEventListener('input',()=>{$('b_amount').dataset.typed=$('b_amount').value?'1':''});
$('b_items').addEventListener('click',e=>{const b=e.target.closest('[data-rmi]');if(!b)return;bItems.splice(+b.closest('.itemrow').dataset.i,1);if(!bItems.length)bItems.push({n:'',q:'',a:''});drawItems()});
$('b_add').onclick=()=>{bItems.push({n:'',q:'',a:''});drawItems();$('bi_n'+(bItems.length-1)).focus()};
drawItems();
$('fb').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  const amount=num($('b_amount').value),dept=$('b_dept').value;
  if(!buySendDepts().includes(dept)){say('bMsg',$('b_for').closest('div').hidden?'اختر من أجل ماذا اشتريت · Choose what it was bought for':'اختر القسم · Choose the department',1);$('b_dept').focus();return}
  if(!$('b_for').value){say('bMsg','اختر من أجل ماذا اشتريت · Choose what it was bought for',1);$('b_for').focus();return}
  if(!val('b_shop')){say('bMsg','اكتب اسم المورد · Write the supplier\'s name',1);$('b_shop').focus();return}
  if(!bPick.items.length){say('bMsg','صورة الفاتورة أو PDF مطلوب · The bill photo or PDF is required',1);return}
  /* the items are optional: the bill itself lists them */
  const items=bItems.filter(x=>String(x.n).trim()).map(x=>({n:String(x.n).trim(),q:String(x.q||'').trim(),a:num(x.a)}));
  if(!(amount>0)){say('bMsg','أدخل المجموع بالضبط · Enter the exact total',1);$('b_amount').focus();return}
  if(!$('b_paid').value){say('bMsg','اختر طريقة الدفع · Choose how it was paid',1);$('b_paid').focus();return}
  if(!dateOk('b_date','bMsg'))return;
  const btn=$('bBtn');
  if(allBuys().some(b=>!b.void&&b.date===$('b_date').value&&num(b.amount)===amount&&norm(b.shop)===norm(val('b_shop')))&&!sureTwice(btn)){say('bMsg','فاتورة بنفس المورد والمبلغ والتاريخ موجودة. اضغط مرة ثانية إذا كانت فاتورة أخرى · A bill with the same supplier, amount and date is already in. Tap again if this is another bill.',1);return}
  btn.disabled=true;say('bMsg','جاري الإرسال… · Sending…');
  try{
    const fr=await saveFiles(`depts/${dept}/bfiles`,bPick.items);
    if(!fr.files.length){say('bMsg','لم نتمكن من حفظ صورة الفاتورة، حاول مرة ثانية · The bill photo couldn\'t be saved, try again',1);return}
    const r=await save(fs.collection(`depts/${dept}/buys`).doc(),{t:'buy',h15:false,date:$('b_date').value||bizDate(),at:Date.now(),dept,uid:fbUser.uid,byName:myName(),byRole:role,
      for:$('b_for').value,items,what:items.map(x=>x.n).join('، '),shop:val('b_shop'),no:val('b_no'),amount,paid:$('b_paid').value,note:val('b_note'),files:fr.files,void:false});
    bItems=[{n:'',q:'',a:''}];drawItems();['b_shop','b_no','b_amount','b_note'].forEach(id=>$(id).value='');$('b_amount').dataset.typed='';$('b_paid').value='';$('b_for').value='';if($('b_dept').options.length>1&&!forAsked()&&!$('b_dept').options[0].value&&!buySendDepts().includes('wh'))$('b_dept').value='';drawBuyFor();bPick.clear();saveDraft();
    say('bMsg',r==='queued'||fr.queued?QUEUED:'تم إرسال المشتريات ✓ · Purchase sent');
  }catch(err){say('bMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- staff penalties and HR decisions ---------- */
function penBoxes(){const t=$('p_type').value;$('p_amountBox').hidden=t!=='deduct';$('p_daysBox').hidden=t!=='suspend'}
$('p_type').addEventListener('change',penBoxes);
$('fp').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  const t=$('p_type').value,dept=$('p_dept').value;
  if(!penSendDepts().includes(dept)){say('pMsg','اختر القسم · Choose the department',1);return}
  if(!dateOk('p_date','pMsg'))return;
  if(!val('p_emp')){say('pMsg','اكتب اسم الموظف · Write the employee\'s name',1);$('p_emp').focus();return}
  if(!t){say('pMsg','اختر نوع الجزاء أو القرار · Choose the penalty or decision',1);$('p_type').focus();return}
  if(!val('p_what')){say('pMsg','اكتب ماذا حدث · Write what happened',1);$('p_what').focus();return}
  if(t==='deduct'&&!(num($('p_amount').value)>0)){say('pMsg','أدخل مبلغ الخصم · Enter the deduction amount',1);$('p_amount').focus();return}
  const btn=$('pBtn');btn.disabled=true;say('pMsg','جاري الإرسال… · Sending…');
  try{
    const fr=await saveFiles(`depts/${dept}/pfiles`,pPick.items);
    const now=Date.now(),doc={files:fr.files,t:isHR()?'hr':'pen',date:$('p_date').value||bizDate(),at:now,dept,uid:fbUser.uid,byName:myName(),byRole:role,
      emp:val('p_emp'),type:t,what:val('p_what'),amount:t==='deduct'?num($('p_amount').value):null,days:t==='suspend'?num($('p_days').value):null};
    if(isHR())Object.assign(doc,{hr:true,hrAt:now,hrBy:myName(),hrNote:''});
    const r=await save(fs.collection(`depts/${dept}/staff`).doc(),doc);
    ['p_emp','p_what','p_amount','p_days'].forEach(id=>$(id).value='');$('p_type').value='';pPick.clear();penBoxes();saveDraft();
    say('pMsg',r==='queued'?QUEUED:'تم الإرسال ✓ · Sent');
  }catch(err){say('pMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- Qaf staff drinks: one a day per employee ---------- */
function drinkWarn(){
  const emp=norm(val('d_emp')),d=$('d_date').value,dep=$('d_dept').value;
  const had=emp?rows('drinks').filter(x=>x.dept===dep&&x.date===d&&norm(x.emp)===emp&&(x.k||'drink')===$('d_kind').value):[];
  $('d_warn').textContent=had.length?L(`⚠ ${val('d_emp')} أخذ حصته اليوم: ${had.map(x=>x.drink).join('، ')}`,`⚠ ${val('d_emp')} already had today's: ${had.map(x=>x.drink).join(', ')}`):'';
  $('d_warn').style.color=had.length?'var(--redt)':'';
  return had.length;
}
$('d_emp').addEventListener('input',drinkWarn);$('d_date').addEventListener('change',()=>{drinkWarn();renderDrinkForm()});$('d_dept').addEventListener('change',renderDrinkForm);$('d_kind').addEventListener('change',drinkWarn);
$('d_drink').addEventListener('change',()=>{const last=rows('drinks').find(x=>norm(x.drink)===norm(val('d_drink'))&&num(x.price)!=null);if(last&&!val('d_price'))$('d_price').value=last.price});
$('fd').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  const dept=$('d_dept').value,price=num($('d_price').value);
  if(!drinkSendDepts().includes(dept)){say('dMsg','اختر القسم · Choose the department',1);return}
  if(!dateOk('d_date','dMsg'))return;
  if(!val('d_emp')){say('dMsg','اكتب اسم الموظف · Write the employee\'s name',1);$('d_emp').focus();return}
  if(!val('d_drink')){say('dMsg','اكتب اسم المشروب أو الوجبة · Write the drink or meal',1);$('d_drink').focus();return}
  if(price==null&&!drinkSelf()){say('dMsg','أدخل السعر · Enter the price',1);$('d_price').focus();return}
  const btn=$('dBtn'),extra=drinkWarn()>0;
  if(extra&&btn.dataset.armed!=='1'){btn.dataset.armed='1';say('dMsg','هذا الثاني اليوم. اضغط حفظ مرة ثانية لتسجيله · This is the second one today. Tap Save again to record it.',1);setTimeout(()=>{btn.dataset.armed=''},6000);return}
  btn.dataset.armed='';btn.disabled=true;say('dMsg','جاري الحفظ… · Saving…');
  try{
    const r=await save(fs.collection(`depts/${dept}/drinks`).doc(),{date:$('d_date').value||bizDate(),at:Date.now(),dept,uid:fbUser.uid,byName:myName(),byRole:role,emp:drinkSelf()?myName():val('d_emp'),empUid:drinkSelf()?fbUser.uid:(branchPeople(deptOf(dept).b).find(p=>norm(p.name)===norm(val('d_emp')))||{}).id||'',k:$('d_kind').value,drink:val('d_drink'),price,extra});
    ['d_emp','d_drink','d_price'].forEach(id=>$(id).value='');$('d_warn').textContent='';if(drinkSelf())$('d_emp').value=myName();else $('d_emp').focus();
    say('dMsg',r==='queued'?QUEUED:'تم الحفظ ✓ · Saved');
  }catch(err){say('dMsg',errText(err),1)}finally{btn.disabled=false}
});
/* one line per drink: easy to read on a phone */
function drinkRow(x,del){
  return `<div class="rl" data-col="drinks" data-dept="${esc(x.dept)}" data-id="${esc(x.id)}"><div class="rlh"><span data-raw><b>${esc(x.emp)}</b>${x.extra?` <span class="tag r">⚠ ${esc(x.k==='meal'?L('وجبة ثانية','2nd meal'):L('مشروب ثانٍ','2nd drink'))}</span>`:''}</span><b class="amt">${num(x.price)==null?'—':esc(sar(num(x.price)))}</b></div>
    <div class="rlb">${x.k==='meal'?'🍽 '+esc(L('وجبة','Meal')):'☕ '+esc(L('مشروب','Drink'))}: <span data-raw>${esc(x.drink)}</span> <span class="muted">· ${esc(x.date)} ${esc(fmtTime(x.at))} · ${esc(L('سجّله','by'))} <span data-raw>${esc(x.byName||'')}</span></span>${del&&fbUser&&x.uid===fbUser.uid?' <button class="x" type="button" data-deldrink>حذف · Delete</button>':''}</div></div>`;
}
const drinkList=(list,del)=>`<div class="rlist">${list.map(x=>drinkRow(x,del)).join('')}</div>`;
/* waiters, baristas, cashiers and the others log only their own, for today */
const drinkSelf=()=>!drinkTeam();
function renderDrinkForm(){
  {const s=drinkSelf(),e=$('d_emp'),t=bizDate(deptOf($('d_dept').value).b);e.readOnly=s;$('d_self').hidden=!s;if(s)e.value=myName();$('d_date').disabled=s;if(s&&$('d_date').value!==t){$('d_date').value=t;dayLine('d_date')}
    const pl=s?'السعر (ريال، اختياري) · Price (SAR, optional)':'السعر (ريال) · Price (SAR)';if($('d_priceL').dataset.t!==pl+LANG){$('d_priceL').dataset.t=pl+LANG;$('d_priceL').innerHTML=esc(pl);langify($('d_priceL'))}}
  const d=$('d_date').value||bizDate(),dep=$('d_dept').value,list=rows('drinks').filter(x=>x.dept===dep&&x.date===d);
  $('dTodayH').innerHTML=`مشروبات ووجبات ${esc(d)} <span class="en">Drinks and meals on ${esc(d)}</span>`;
  $('dToday').innerHTML=list.length?`<p class="muted">${esc(L(`العدد: ${list.length} · المجموع: ${sar(sum(list,x=>x.price))} ريال`,`${list.length} records · ${sar(sum(list,x=>x.price))} SAR`))}</p>${drinkList(list,1)}`
    :waiting(ready('drinks'),'','لا توجد مشروبات مسجلة لهذا اليوم · No drinks logged for this day');
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-deldrink]');if(!b||!fs)return;
  if(b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent='اضغط مرة ثانية · Tap again';setTimeout(()=>{if(b.isConnected){b.dataset.armed='';b.textContent='حذف · Delete'}},4000);return}
  const r=b.closest('[data-col=drinks]');b.disabled=true;
  try{await fs.doc(`depts/${r.dataset.dept}/drinks/${r.dataset.id}`).delete()}catch(err){b.disabled=false;note(errText(err))}
});

/* ---------- the accountant's reports: daily check of a branch, delivery-app check, other ---------- */
const X_NUM=['foodics','orders','cash','card','apps','bills','ford','aord','fsales','asales','comm','paid','mn','mv'];
function xBoxes(){const t=$('x_type').value,s=t==='day'&&isStock($('x_branch').value);document.querySelectorAll('#fa2 [data-x]').forEach(el=>el.hidden=!el.dataset.x.split(' ').includes(t));document.querySelectorAll('#fa2 [data-nostock]').forEach(el=>{if(s)el.hidden=true;else if(!el.dataset.x)el.hidden=false});xAuto()}
function calcX(){
  const f=num($('x_foodics').value),t=['x_cash','x_card','x_apps'].map(i=>num($(i).value)),any=t.some(v=>v!=null);
  const diff=f!=null&&any?Math.round((t.reduce((a,v)=>a+(v||0),0)-f)*100)/100:null;
  $('x_diff').textContent=diff==null?'—':sgn(diff)+' SAR';$('x_diff').className=diff==null?'':diff<0?'neg':diff>0?'pos':'zero';
  return diff;
}
/* what the app already knows for that branch and day: the cashiers' reports and the bills */
function xAuto(){
  if($('x_type').value!=='day'){$('x_auto').textContent='';return}
  const b=$('x_branch').value,d=$('x_date').value;needFrom(d);
  const cash=allCash().filter(c=>!c.void&&c.date===d&&deptOf(c.dept).b===b),bills=allBuys().filter(x=>!x.void&&x.date===d&&deptOf(x.dept).b===b);
  const tot=sum(cash,c=>c.total),fo=sum(cash,c=>cashSales(c)),ord=sum(cash,c=>c.orders),bt=sum(bills,x=>x.amount);
  if(isStock(b)){$('x_auto').textContent=L(`الفواتير المرسلة: ${bills.length} بمجموع ${sar(bt)} ريال.`,`Bills sent: ${bills.length}, total ${sar(bt)} SAR.`);return}
  $('x_auto').textContent=L(`من تقارير الكاشير (${cash.length}): الفعلي ${sar(tot)}، فودكس ${sar(fo)}، الطلبات ${ord}. الفواتير المرسلة: ${bills.length} بمجموع ${sar(bt)} ريال.`,
    `From the cashier reports (${cash.length}): actual ${sar(tot)}, Foodics ${sar(fo)}, ${ord} orders. Bills sent: ${bills.length}, total ${sar(bt)} SAR.`);
  calcX();
}
function renderAccForm(){xBoxes()}
$('x_type').addEventListener('change',xBranches);
/* the daily check of a sales branch is the final review; here it is for the warehouse and the main kitchen */
function xBranches(){const day=$('x_type').value==='day',l=BR.filter(b=>!day||isStock(b[0])),el=$('x_branch'),cur=el.value,k=day?'1':'0';if(el.dataset.day===k)return;el.dataset.day=k;el.innerHTML=opts(l,l.some(b=>b[0]===cur)?cur:l[0][0]);if(day)xBoxes()}
xBranches();
['x_type','x_branch','x_date'].forEach(i=>$(i).addEventListener('change',xBoxes));
$('fa2').addEventListener('input',e=>{if(/^x_(foodics|cash|card|apps)$/.test(e.target.id))calcX()});
$('fa2').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  const t=$('x_type').value;
  if(t==='apps'&&(!$('x_app').value||!$('x_from').value||!$('x_to').value)){say('xMsg','اختر التطبيق والفترة · Choose the app and the period',1);return}
  if(t==='other'&&!val('x_title')){say('xMsg','اكتب عنواناً · Write a title',1);$('x_title').focus();return}
  if(t!=='apps'&&!dateOk('x_date','xMsg'))return;
  if(!$('x_status').value){say('xMsg','اختر النتيجة · Choose the result',1);$('x_status').focus();return}
  const btn=$('xBtn');btn.disabled=true;say('xMsg','جاري الإرسال… · Sending…');
  try{
    const ref=fs.collection('fin').doc(),fr=await saveFiles(`fin/${ref.id}/files`,xPick.items);
    const doc={t,branch:$('x_branch').value,date:t==='apps'?$('x_to').value:$('x_date').value||bizDate(),at:Date.now(),uid:fbUser.uid,byName:myName(),byRole:role,status:$('x_status').value,note:val('x_note'),files:fr.files};
    if(t==='apps')Object.assign(doc,{app:$('x_app').value,from:$('x_from').value,to:$('x_to').value});
    if(t==='other')doc.title=val('x_title');
    X_NUM.forEach(k=>{const el=$('x_'+k);if(el&&!el.closest('[hidden]')){const v=num(el.value);if(v!=null)doc[k]=v}});
    if(t==='day'&&!isStock(doc.branch))doc.diff=calcX();
    const r=await save(ref,doc);
    X_NUM.forEach(k=>{const el=$('x_'+k);if(el)el.value=''});['x_note','x_title'].forEach(i=>$(i).value='');$('x_status').value='';xPick.clear();calcX();
    say('xMsg',r==='queued'||fr.queued?QUEUED:'تم إرسال التقرير ✓ · Report sent');
  }catch(err){say('xMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- cards ---------- */
/* who may check (accountant), confirm (the manager's signature on a cashier report) and cancel (whoever sent it, until it is checked) */
/* only the accountant (or management) checks, and never what they sent themselves */
const canCheck=x=>(isMgmt()||isAcc())&&!(fbUser&&x.uid===fbUser.uid);
/* a manager's note under a closing: a line of its "talk" (k: mnote); what the cashier sent never changes.
   Before 26 December 2026 a manager confirmed each closing (mgr, mgrNote): only the note of those is still shown */
const mgrNotes=x=>[...(x.mgrNote?[{text:x.mgrNote,byName:x.mgrBy,at:x.mgrAt}]:[]),...(x.talk||[]).filter(m=>m.k==='mnote')];
/* reviewed: one clear mark everywhere */
const chkTag=x=>x&&x.chk?`<span class="tag chk">✅ ${esc(L('تمت المراجعة','Reviewed'))}</span>`:'';
const canReview=x=>itemCol(x)==='notes'&&x.t==='rep'&&isMgmt()&&!viewAs&&!isMineX(x);
/* a bill staff paid with their own money is owed to them until the accountant (or the main user) says it was paid back, once it is reviewed */
const PAY_DAYS=60,owedBack=x=>x.t==='buy'&&x.paid==='own'&&!x.void&&!x.pb,canPayB=x=>(isAcc()||role==='owner')&&!viewAs&&!!fbUser&&x.uid!==fbUser.uid;
const payBtn=x=>owedBack(x)&&x.chk&&canPayB(x)?`<button class="btn small" type="button" data-pay>💵 ${esc(L('تم التعويض','Paid back'))}</button>`:'';
const billsN=n=>L(n===1?'فاتورة واحدة':n===2?'فاتورتان':n<=10?n+' فواتير':n+' فاتورة',n===1?'1 bill':n+' bills');
function moneyActions(x){
  const mine=fbUser&&x.uid===fbUser.uid;let h='';
  if(x.void)return '';
  if(x.t==='cash'){
    if(x.mgrNote)h+=`<div class="reply">📝 ${esc(L('ملاحظة المدير','Manager\'s note'))}<span data-raw>${x.mgrBy?' — '+esc(x.mgrBy):''}<br>${esc(x.mgrNote)}</span></div>`;
  }
  if(x.chk)h+=`<div class="reply">✅ ${esc(L('تمت المراجعة','Reviewed'))}<span data-raw>${x.chkBy?' — '+esc(x.chkBy):''}${x.chkNote?'<br>'+esc(x.chkNote):''}</span></div>`;
  else if(canCheck(x))h+=`<div class="resolve"><input data-chknote data-keep="chk" aria-label="${esc(L('ملاحظة المراجعة','Check note'))}" placeholder="${esc(L('ملاحظة (اختياري)','Note (optional)'))}"><button class="btn small" type="button" data-chk>${esc(L('سجّلها كمُراجعة','Mark as reviewed'))}</button></div>`;
  if(x.t==='buy'&&x.paid==='own'){
    const n=esc(x.byName||'');
    if(x.pb)h+=`<div class="reply">💵 ${esc(L('تم التعويض','Paid back'))}<span data-raw>${x.pbBy?' — '+esc(x.pbBy):''}${x.pbAt?' · '+esc(fmtDay(x.pbAt)):''}</span></div>${canPayB(x)?`<div><button class="btn ghost small" type="button" data-unpay>${esc(L('تراجع عن التعويض','Undo paid back'))}</button></div>`:''}`;
    else if(payBtn(x))h+=`<div class="wait">${L('بعد ما تسلّم المبلغ إلى '+n+'، اضغط:','Once you have given the money to '+n+':')}</div><div>${payBtn(x)}</div>`;
    else h+=`<div class="wait">${esc(!x.chk&&canPayB(x)?L('راجع الفاتورة أولاً، ثم يظهر زر «تم التعويض»','Review the bill first, then "Paid back" appears'):mine?L('لم يُعاد لك المبلغ بعد','You have not been paid back yet'):L('لم يُعاد المبلغ للموظف بعد','Not paid back to the employee yet'))}</div>`;
  }
  if(canCheck(x)&&x.chk&&!x.pb)h+=`<div><button class="btn ghost small" type="button" data-unchk>${esc(L('إلغاء المراجعة','Undo the review'))}</button></div>`;
  if(mine&&!x.chk)h+=`<div><button class="x" type="button" data-void>${esc(L('إلغاء هذا','Cancel this'))}</button></div>`;
  return h;
}
const opsLine=o=>{if(!o)return '';const p=[];
  [['compl','شكاوى','complaints'],['praise','إشادات','compliments'],['cancel','ملغاة','cancelled'],['ret','مرتجعة','returned'],['errors','أخطاء','errors'],['delays','تأخير','delays']].forEach(([k,a,e])=>{if(num(o[k]))p.push(L(`${a}: ${o[k]}`,`${o[k]} ${e}`))});
  return p.join(' · ')};
/* a shortage is red, extra money is amber: said in words, not only by colour */
const diffTag=v=>num(v)?`<span class="tag ${v<0?'r':'a'}">${esc(v<0?L('عجز','Short'):L('زيادة','Over'))} <span dir="ltr">${esc(sgn(v))}</span></span>`:'';
function cashCard(c,mode){
  const d=c._dept||c.dept,base=`depts/${d}/mfiles`,tags=['<span class="tag">تقرير الكاشير · Cashier report</span>'];
  if(c.shift)tags.push(`<span class="tag">${esc(lab(SHIFTS,c.shift))}</span>`);
  if(num(c.diff))tags.push(`${diffTag(c.diff)}`);
  if(c.chk)tags.unshift(chkTag(c));
  if(c.void)tags.push('<span class="tag x">ملغي · Cancelled</span>');
  tags.push(closeTags(c),shortTag(c));
  const net=cashSales(c),M=(ar,en,v)=>v==null||v===''?'':`<span class="nw">${esc(L(ar,en))} <b>${esc(sar(num(v)))}</b></span>`;
  const line=[M('كاش','Cash',c.cash),M('شبكة','Card',c.card),M('تطبيقات','Apps',c.apps),c.orders!=null?`<span class="nw">${esc(L(`${c.orders} طلب`,`${c.orders} orders`))}</span>`:''].filter(Boolean).join(' · ');
  const det=[['الكاش · Cash (A)',c.cash],...PAY.filter(p=>p[0]!=='cash'&&num(c[p[0]])).map(p=>[p[1]+' · '+p[2],c[p[0]]]),['الفعلي · Actual (A+B+C)',c.total],['فودكس · Foodics',c.foodics]].filter(r=>num(r[1])!=null);
  const o=c.ops||{},oText=OPS.filter(x=>!OPS_NUM.has(x[0])&&o[x[0]]).map(x=>[x[1]+' · '+x[2],o[x[0]]]);
  return `<article class="iss money${c.void?' done void':num(c.diff)<0?' short':''}" data-col="money" data-dept="${esc(d)}" data-id="${esc(c.id||'')}">
    <div class="top">${tags.join('')}${net!=null?`<b class="amt">${riyal(net)}</b>`:''}</div>
    <div class="meta">${esc(deptS(d))} · ${esc(c.date)} ${esc(fmtTime(c.at))} · ${esc(c.cashier||c.byName||'')}</div>
    ${line?`<div class="mline" data-raw>${line}</div>`:''}
    ${opsLine(o)?`<div class="mline" data-raw>${esc(opsLine(o))}</div>`:''}
    ${c.note?`<div class="kv1"><span class="lbl">سبب الفرق · Reason for the difference</span><p class="txt">${esc(c.note)}</p></div>`:''}
    ${c.opnotes?`<div class="kv1"><span class="lbl">ملاحظات التشغيل · Operational notes</span><p class="txt">${esc(c.opnotes)}</p></div>`:''}
    ${c.notes?`<p class="txt">${esc(c.notes)}</p>`:''}
    ${filesHTML(c.files,base)}
    <details class="more"><summary>كل المبالغ والعمليات · All amounts and operations</summary><div class="kv">${det.map(r=>`<div><span>${esc(r[0])}</span>${esc(sar(num(r[1])))}</div>`).join('')}${oText.map(r=>`<div><span>${esc(r[0])}</span>${esc(r[1])}</div>`).join('')}</div></details>
    <div class="xopen">${closingBtn(c)}</div>${moneyActions(c)}${xfoot(c,mode)}</article>`;
}
function buyCard(b,mode){
  const d=b._dept||b.dept,col=b._c||'buys',base=`depts/${d}/${col==='money'?'mfiles':'bfiles'}`,tags=['<span class="tag">مشتريات · Purchase</span>'];
  if(b.for)tags.push(`<span class="tag">${esc(lab(BUY_FOR,b.for))}</span>`);
  if(b.paid)tags.push(`<span class="tag${b.paid==='own'?' a':''}">${esc(lab(PAID,b.paid))}</span>`);
  if(b.chk)tags.unshift(chkTag(b));
  if(b.void)tags.push('<span class="tag x">ملغي · Cancelled</span>');
  const items=(b.items||[]).length?`<ul class="items">${b.items.map(i=>`<li data-raw>${esc(i.n)}${i.q?' × '+esc(i.q):''}${i.a!=null?' — '+esc(sar(i.a)):''}</li>`).join('')}</ul>`:b.what?`<p class="txt"><b>${esc(b.what)}</b></p>`:'';
  return `<article class="iss money buy${b.void?' done void':''}" data-col="${esc(col)}" data-dept="${esc(d)}" data-id="${esc(b.id||'')}">
    <div class="top">${tags.join('')}<b class="amt">${riyal(b.amount)}</b></div>
    <div class="meta">${esc(deptS(d))} · ${esc(b.date)} ${esc(fmtTime(b.at))} · ${esc(b.byName||'')}${b.shop?' · '+esc(b.shop):''}</div>
    ${items}${b.note?`<p class="txt">${esc(b.note)}</p>`:''}
    ${filesHTML(b.files,base)}${moneyActions(b)}${xfoot(b,mode)}</article>`;
}
function penAct(p){const can=(isHR()||isMgmt())&&p.t!=='hr';let act='';
  if(p.hr&&p.t!=='hr')act+=`<div class="reply">✓ ${esc(L('قرار الموارد البشرية','HR decision'))}<span data-raw>${p.hrBy?' — '+esc(p.hrBy):''}${p.hrNote?'<br>'+esc(p.hrNote):''}</span></div>${can?`<div><button class="btn ghost small" type="button" data-hrundo>${esc(L('تعديل القرار','Change the decision'))}</button></div>`:''}`;
  else if(can)act+=`<div class="resolve"><input data-hrnote data-keep="hr" aria-label="${esc(L('قرار الموارد البشرية','HR decision'))}" placeholder="${esc(L('القرار: موافقة، تعديل، رفض…','Decision: approved, changed, refused…'))}"><button class="btn small" type="button" data-hrok>${esc(L('حفظ القرار','Save decision'))}</button></div>`;
  else if(!p.hr)act+=`<div class="wait">${esc(L('بانتظار قرار الموارد البشرية','Waiting for HR\'s decision'))}</div>`;
  return act}
function penCard(p,mode){
  const d=p._dept||p.dept,cls={deduct:'r',suspend:'r',termination:'r',written:'a'}[p.type]||'';
  const tags=[p.t==='hr'?'<span class="tag">قرار الموارد البشرية · HR decision</span>':'',`<span class="tag ${cls}">${esc(lab(PEN,p.type))}</span>`];
  if(p.type==='deduct'&&num(p.amount))tags.push(`<span class="tag r">${esc(sar(num(p.amount)))} SAR</span>`);
  if(p.type==='suspend'&&num(p.days))tags.push(`<span class="tag r">${esc(String(p.days))} أيام · ${esc(String(p.days))} days</span>`);
  if(p.hr&&p.t!=='hr')tags.push('<span class="tag ok">✓ قررت الموارد البشرية · HR decided</span>');
  const act=penAct(p);

  return `<article class="iss pen" data-col="staff" data-dept="${esc(d)}" data-id="${esc(p.id||'')}">
    <div class="top">${tags.join('')}</div>
    <div class="meta">${esc(deptS(d))} · ${esc(p.date)} · ${esc(p.byName||'')}</div>
    <h4 class="emp" data-raw>${esc(p.emp||'')}</h4>
    ${p.what?`<p class="txt">${esc(p.what)}</p>`:''}${filesHTML(p.files,`depts/${d}/pfiles`)}${act}${xfoot(p,mode)}</article>`;
}
function finCard(f){
  if(f.t==='final'){
    const K=(k,a,e)=>{const s=(f.sent||{})[k],v=(f.v||{})[k];return v==null&&s==null?'':`<tr${(s||0)!==(v||0)?' class="fixed1"':''}><td>${esc(L(a,e))}</td><td class="n">${esc(k==='orders'?String(s??'—'):sar(s))}</td><td class="n"><b>${esc(k==='orders'?String(v??'—'):sar(v))}</b></td></tr>`};
    return `<article class="iss fin" data-raw><div class="deth"><h4 class="emp">${esc(brL(f.branch))} · ${esc(f.date)}</h4><b class="amt">${riyal(cashSales(f))}</b></div>
      <div class="top"><span class="tag ok">✓ ${esc(L('النسخة النهائية','Final copy'))}</span>${f.status==='diff'?`<span class="tag a">${esc(L('فيها تعديل','Corrected'))}</span>`:''}${finalOk(f)?'':`<span class="tag r">${esc(L('وصل تقفيل بعد الاعتماد، تحتاج مراجعة','A closing arrived later; review again'))}</span>`}${num(f.diff)?`<span class="tag ${f.diff<0?'r':'a'}">${esc(L('الفرق','Difference'))} <span dir="ltr">${esc(sgn(f.diff))}</span></span>`:''}</div>
      <div class="meta">${esc(L('اعتمدها','Approved by'))} ${esc(f.lastBy||f.byName||'')} · ${esc(fmtDay(f.at))}</div>
      <p class="txt">${esc(L('الشبكة المستلمة في البنك: ','Card money received in the bank: '))}<b>${f.bank==null?esc(L('لم تُراجع بعد','not checked yet')):riyal(f.bank)+(f.bank-(num(f.card)||0)?` <span dir="ltr" class="neg">(${esc(sgn(Math.round((f.bank-f.card)*100)/100))})</span>`:' ✓')}</b></p>${f.note?`<p class="txt">${esc(f.note)}</p>`:''}
      <details class="more"><summary>${esc(L('المرسل والنهائي','Sent and final'))}</summary><div class="tablewrap"><table class="tbl sm"><thead><tr>${TH('البند','Item')}${TH('المرسل','Sent')}${TH('النهائي','Final')}</tr></thead><tbody>${REV.map(k=>K(...k)).join('')}</tbody></table></div>${(f.hist||[]).length?`<p class="hint" style="padding:0 12px 12px">${esc(L('نسخ سابقة: ','Earlier versions: '))}${f.hist.map(h=>esc(fmtDay(h.at)+' ('+sar(h.total)+')')).join('، ')}</p>`:''}</details></article>`}
  const tags=[`<span class="tag">${esc(lab(XTYPES,f.t))}</span>`,`<span class="tag ${f.status==='ok'?'ok':f.status==='diff'?'r':'a'}">${esc(lab(XSTATUS,f.status))}</span>`];
  const K=(ar,en,v,money)=>v==null?null:[ar+' · '+en,money?sar(v):String(v)];
  const kv=[K('فودكس','Foodics',f.foodics,1),K('الطلبات','Orders',f.orders),K('كاش مودع','Cash deposited',f.cash,1),K('شبكة مستلمة','Card received',f.card,1),K('التطبيقات','Apps',f.apps,1),K('الفواتير','Bills',f.bills,1),K('الفرق','Difference',f.diff,1),
    K('طلبات فودكس','Foodics orders',f.ford),K('طلبات التطبيق','App orders',f.aord),K('مبيعات فودكس','Foodics sales',f.fsales,1),K('مبيعات التطبيق','App sales',f.asales,1),K('العمولة','Commission',f.comm,1),K('المستلم','Received',f.paid,1),
    K('طلبات خاطئة','Mistaken orders',f.mn),K('قيمتها','Their value',f.mv,1)].filter(Boolean);
  return `<article class="iss fin">
    <div class="top">${tags.join('')}</div>
    <div class="meta">${esc(brL(f.branch))}${f.app?' · '+esc(lab(APPS,f.app)):''} · ${esc(f.from?f.from+' → '+f.to:f.date)} · ${esc(f.byName||'')}</div>
    ${f.title?`<h4 data-raw>${esc(f.title)}</h4>`:''}
    ${kv.length?`<div class="kv">${kv.map(x=>`<div><span>${esc(x[0])}</span>${esc(x[1])}</div>`).join('')}</div>`:''}
    ${f.note?`<p class="txt">${esc(f.note)}</p>`:''}${filesHTML(f.files,`fin/${f.id}/files`)}</article>`;
}
function anyCard(x,mode){return x.t==='inc'?incCard(x,mode||'head'):x.t==='quick'?quickCard(x,mode||'head'):x.t==='rep'?repCard(x,mode):x.t==='cash'?cashCard(x,mode):x.t==='buy'?buyCard(x,mode):x.t==='pen'||x.t==='hr'?penCard(x,mode):['ret','waste','exp','dep'].includes(x.t)?checkCard(x):''}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-chk],[data-unchk],[data-void],[data-hrok],[data-hrundo],[data-pay],[data-unpay]');
  if(!b||!fs)return;
  const card=b.closest('[data-col]');if(!card)return;
  if(b.matches('[data-void]')&&b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent=L('اضغط مرة ثانية للتأكيد','Tap again to confirm');setTimeout(()=>{if(b.isConnected){b.dataset.armed='';b.textContent=L('إلغاء هذا','Cancel this')}},4000);return}
  if(b.matches('[data-unpay]')&&!sureTwice(b)){b.textContent=L('اضغط مرة ثانية للتأكيد','Tap again to confirm');return}
  const ref=fs.doc(`depts/${card.dataset.dept}/${card.dataset.col}/${card.dataset.id}`),v=sel=>{const i=card.querySelector(sel);return i?i.value.trim():''};
  b.disabled=true;
  try{
    if(b.matches('[data-chk]'))await ref.update({chk:true,chkAt:Date.now(),chkBy:myName(),chkNote:v('[data-chknote]')});
    else if(b.matches('[data-unchk]'))await ref.update({chk:false,chkAt:null,chkBy:'',chkNote:''});
    else if(b.matches('[data-void]'))await ref.update({void:true,voidAt:Date.now()});
    else if(b.matches('[data-pay]')){await ref.update({pb:true,pbAt:Date.now(),pbBy:myName()});note(L('سُجّل التعويض ✓','Marked as paid back ✓'),1)}
    else if(b.matches('[data-unpay]'))await ref.update({pb:false,pbAt:null,pbBy:''});
    else if(b.matches('[data-hrok]')){if(!v('[data-hrnote]')){b.disabled=false;card.querySelector('[data-hrnote]').focus();return}await ref.update({hr:true,hrAt:Date.now(),hrBy:myName(),hrNote:v('[data-hrnote]')})}
    else await ref.update({hr:false,hrAt:null,hrBy:'',hrNote:''});
  }catch(err){b.disabled=false;note(errText(err))}
});

/* ---------- my department, sorted by category ---------- */
let mineCat='all';
const MINE_CATS=[['all','الكل','All'],['notes','الملاحظات والمشاكل','Notes and problems'],['reports','التقارير','Reports'],['buys','المشتريات','Purchases'],['pen','الجزاءات','Penalties'],['stock','إرجاع وهدر وانتهاء صلاحية','Returns, waste, expiry'],['deps','الإيداعات','Deposits'],['drinks','مشروبات ووجبات','Drinks and meals']];
function renderMine(){
  const dd=uniq([...readNoteDepts(),...cashDepts(),...buyDepts(),...staffDepts(),...readDepts('stock'),...readDepts('deps')]).filter(d=>!deptOf(d).off),box=$('mineDeptBox'),uid=fbUser&&fbUser.uid;
  box.hidden=dd.length<2;
  if($('mineDept').dataset.list!==dd.join()){$('mineDept').innerHTML=opts(DEPT_O.filter(x=>dd.includes(x[0])),'',L('كل الأقسام','All departments'));$('mineDept').dataset.list=dd.join()}
  const dep=$('mineDept').value,inD=x=>!dep||x.dept===dep;
  const has={notes:noteDepts().length>0,reports:cashSendDepts().length>0||repAll().length>0,buys:buySendDepts().length>0,pen:penSendDepts().length>0,stock:stockSendDepts().length>0,deps:depSendDepts().length>0,drinks:drinkSendDepts().length>0};
  const cats=MINE_CATS.filter(c=>c[0]==='all'||has[c[0]]);
  $('mineCats').innerHTML=cats.map(c=>`<button type="button" class="chip" data-mc="${c[0]}" aria-pressed="${c[0]===mineCat}">${c[1]} · ${c[2]}</button>`).join('');
  $('mineTitle').innerHTML='ما أرسلته <span class="en">What I sent</span>';
  $('mineHint').textContent='يراها أنت والمدير التنفيذي ومدير التشغيل، ومن أعطته الإدارة صلاحية. التقفيل والفواتير يراها المحاسب، والجزاءات الموارد البشرية، وطلبات الصيانة مسؤول الصيانة · You, the CEO and the operations manager see these, and anyone management gave permission. Maintenance sees the maintenance requests. The accountant sees closings and bills, HR the penalties.';
  const own=x=>x.uid===uid||x.cashierUid===uid;
  const pick={notes:()=>allItems().filter(x=>own(x)&&(x.t==='inc'||x.t==='quick')),reports:()=>[...allItems().filter(x=>own(x)&&x.t==='rep'),...allCash().filter(own)],buys:()=>allBuys().filter(own),pen:()=>allStaff().filter(own),stock:()=>allStock().filter(own),deps:()=>allDeps().filter(own),drinks:()=>[]};
  if(mineCat==='drinks'){const l=rows('drinks').filter(inD);$('mList').innerHTML=l.length?`${drinkList(l,0)}`:waiting(ready('drinks'),'','لا يوجد شيء هنا · Nothing here');return}
  const list=(mineCat==='all'?['notes','reports','buys','pen','stock','deps'].filter(k=>has[k]).flatMap(k=>pick[k]()):pick[mineCat]()).filter(inD).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,150);
  const gone=['all','reports'].includes(mineCat)&&!viewAs?OLDSENT.filter(inD):[];
  keepTyping('mList',waiting(ready('notes'),list.map(x=>itemRow(x)).join(''),gone.length?'':'لا يوجد شيء هنا · Nothing here')
    +(gone.length?`<details class="more"><summary>${esc(L(`تقفيلات سابقة: ${gone.length}`,`Earlier closings: ${gone.length}`))}</summary><p class="hint">${esc(L('مضى عليها 3 أيام، فلم تعد أرقامها تظهر لك. هي محفوظة عند الإدارة والمحاسب.','More than 3 days old, so you no longer see the figures. Management and the accountant keep them.'))}</p>${gone.slice(0,60).map(x=>`<div class="irow" data-raw><b class="t">✓ ${esc(L('تقفيل','Closing'))} · ${esc(x.date)}</b><span class="v"></span><small>${esc(deptS(x.dept))} · ${esc(lab(SHIFTS,x.shift))}</small></div>`).join('')}</details>`:''));
}
$('mineCats').addEventListener('click',e=>{const c=e.target.closest('[data-mc]');if(!c)return;mineCat=c.dataset.mc;renderMine();hydratePhotos();hydrateFiles()});
$('mineDept').addEventListener('change',()=>{renderMine();hydratePhotos();hydrateFiles()});

/* ---------- the daily report: one branch at a time, laid out like the paper form ---------- */
let tBranch='';
const branchScope=()=>isMgmt()?BRANCHES.filter(b=>!b.off).map(b=>b.id):uniq([...noteSee(),...moneySee()].map(d=>deptOf(d).b));
/* a chef's daily report has the kitchen, not the sales */
const seesSales=b=>isMgmt()||moneySee().some(d=>deptOf(d).b===b),seesNoteD=d=>isMgmt()||noteSee().includes(d);
function branchData(b,d){
  const inB=x=>deptOf(x.dept).b===b&&x.date===d,notes=allItems().filter(inB);
  return {notes,inc:notes.filter(x=>x.t==='inc'),quick:notes.filter(x=>x.t==='quick'),reps:latestReps(notes.filter(x=>x.t==='rep')),
    cash:allCash().filter(x=>inB(x)&&!x.void).sort((a,c)=>(a.at||0)-(c.at||0)),buys:allBuys().filter(x=>inB(x)&&!x.void),drinks:rows('drinks').filter(inB),staff:allStaff().filter(inB)};
}
const ROWS_SALES=[['cash','الكاش (أ)','Cash (A)'],['mada','مدى','Mada'],['visa','فيزا','Visa'],['mc','ماستركارد','Mastercard'],['card','مجموع الشبكة (ب)','Total card (B)','tot'],
  ['kapp','تطبيق كنزو','Kenzo App'],['hunger','هنقرستيشن','HungerStation'],['jahez','جاهز','Jahez'],['toyou','تويو','ToYou'],['keeta','كيتا','Keeta'],['chefz','ذا شفز','The Chefz'],['apps','مجموع التطبيقات (ج)','Total apps (C)','tot'],
  ['total','صافي المبيعات الفعلي (أ+ب+ج)','Actual net sales (A+B+C)','grand'],['foodics','صافي المبيعات في فودكس','Net sales per Foodics','grand'],['diff','الفرق (+ / −)','Variance (+ / −)','grand'],['orders','عدد الطلبات (فودكس)','Orders (Foodics)','']];
/* the 13 lines of the paper form's operations section, in its order */
const ROWS_OPS=[['l86','قائمة 86 (غير متوفر)','86 list (unavailable)'],['cancel','طلبات ملغاة','Cancelled orders'],['ret','طلبات مرتجعة','Returned orders'],['lost','المفقودات','Lost and found'],
  ['maint','الصيانة','Maintenance issues'],['wait','قائمة الانتظار (عدد)','Waiting list (no.)'],['waitmin','متوسط الانتظار (دقيقة)','Avg. waiting time (min)'],['peak','ساعة الذروة','Peak hour'],
  ['compl','شكاوى الضيوف','Guest complaints'],['praise','إشادات الضيوف','Guest compliments'],['errors','أخطاء الطلبات','Order errors'],['delays','تأخير المطبخ','Kitchen delays'],['acc','حوادث وإصابات','Accidents and incidents']];
const TH=(ar,en)=>`<th>${esc(ar)} · ${esc(en)}</th>`;
const money=v=>v==null||v===''?'—':esc(sar(num(v)));
function salesTable(cash){
  const one=cash.length===1;
  const head=`<tr>${TH('البند','Item')}${cash.map(c=>`<th>${esc(lab(SHIFTS,c.shift)||L('وردية','Shift'))}<br><span data-raw>${esc(c.cashier||c.byName||'')}</span></th>`).join('')}${one?'':TH('مجموع اليوم','Day total')}</tr>`;
  const body=ROWS_SALES.map(([k,ar,en,cls])=>{
    const vals=cash.map(c=>k==='orders'?num(c.orders):num(c[k])),any=vals.some(v=>v!=null),tot=vals.reduce((t,v)=>t+(v||0),0);
    if(!any&&!['cash','total','foodics','diff','orders'].includes(k))return '';
    const fmt=v=>v==null?'—':k==='orders'?String(v):k==='diff'?`<span class="${v<0?'neg':v>0?'pos':''}">${esc(sgn(v))}</span>`:esc(sar(v));
    return `<tr class="${cls||''}"><td>${esc(L(ar,en))}</td>${vals.map(v=>`<td class="n">${fmt(v)}</td>`).join('')}${one?'':`<td class="n"><b>${k==='diff'&&any?osHTML(sum(cash,shortOf),sum(cash,overOf)):fmt(any?Math.round(tot*100)/100:null)}</b></td>`}</tr>`;
  }).join('');
  return `<div class="dwrap"><table class="dtbl"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}
function opsTable(ops){
  const r=ROWS_OPS.map(([k,ar,en])=>`<tr><td>${esc(L(ar,en))}</td><td${OPS_NUM.has(k)?' class="n"':''} data-raw>${ops[k]==null||ops[k]===''?'—':esc(String(ops[k]))}</td></tr>`).join('');
  return `<div class="dwrap"><table class="dtbl"><thead><tr>${TH('البند','Item')}${TH('اليوم','The day')}</tr></thead><tbody>${r}</tbody></table></div>`;
}
/* the warehouse and the main kitchen: only purchases, returns, waste, expiry and what waits to be checked */
function stockReport(b,d){
  const reps=latestReps(allItems().filter(x=>x.t==='rep'&&x.date===d&&deptOf(x.dept).b===b));
  return `<div class="dr"><h2>${esc(brL(b))}</h2><div class="sub2">${esc(L('التقرير اليومي','Daily report'))} · ${esc(d)}</div>${stockHTML(b,d,d,false)}${reps.length?`<h3>${esc(L('تقرير نهاية اليوم','End-of-day report'))}</h3>${reps.map(r=>itemRow(r)).join('')}`:''}</div>`;
}
function branchReport(b,d){
  if(isStock(b))return stockReport(b,d);
  const x=branchData(b,d),br=BRANCHES.find(v=>v.id===b)||{},sales=seesSales(b)?deptsOfBranch(b).filter(id=>deptOf(id).sales):[],others=deptsOfBranch(b).filter(id=>!deptOf(id).sales&&seesNoteD(id)&&((!deptOf(id).off&&deptOf(id).cat!=='housing')||x.reps.some(v=>v.dept===id)));
  let h=`<div class="dr"><h2>${esc(br.brand||'')} · ${esc(L('التقرير اليومي','Daily report'))}</h2><div class="sub2">${esc(brL(b))} · ${esc(d)}</div>`;
  if(sales.length){
    const co=cashOps(x.cash)[0],legacy=x.reps.find(r=>deptOf(r.dept).sales);
    h+=`<h3>1. ${esc(L('ملخص المبيعات','Sales summary'))}</h3>`+(x.cash.length?salesTable(x.cash):`<p class="muted">${esc(L('لم يُرسل تقرير كاشير بعد','No cashier report yet'))}</p>`);
    h+=`<h3>2. ${esc(L('العمليات والخدمة','Operations and service'))}</h3>`+opsTable(co?co.ops:legacy&&legacy.ops||{});
    const notes=x.cash.flatMap(c=>[c.note&&[c,L('سبب الفرق','Reason for the difference'),c.note],c.opnotes&&[c,L('ملاحظات','Notes'),c.opnotes]].filter(Boolean));
    h+=`<h3>3. ${esc(L('ملاحظات التشغيل','Operational notes'))}</h3>`+(notes.length?notes.map(([c,t,v])=>`<p class="txt"><b data-raw>${esc(c.cashier||c.byName||'')} (${esc(lab(SHIFTS,c.shift))}) — ${esc(t)}:</b> ${esc(v)}</p>`).join(''):'<p class="muted">—</p>');
    h+=`<div class="signs">${x.cash.map(c=>`<div><b>${esc(L('الكاشير','Cashier'))}:</b> <span data-raw>${esc(c.cashier||c.byName||'')} · ${esc(fmtTime(c.at))}</span>${mgrNotes(c).map(m=>`<br><b>${esc(L('ملاحظة','Note'))} — ${esc(m.byName||'')}:</b> <span data-raw>${esc(m.text||'')}</span>`).join('')}</div>`).join('')}</div>`;
  }
  others.forEach(id=>{
    const rs=x.reps.filter(v=>v.dept===id);
    h+=`<h3>${esc(deptS(id))}</h3>`;
    if(!rs.length){h+=`<p class="muted">${esc(L('لم يُرسل تقرير نهاية اليوم','No end-of-day report'))}</p>`;return}
    rs.forEach(r=>{const o=r.ops||{},fsx=r.fs;
    const kv=[[L('أُرسل','Sent'),fmtTime(r.at)+' · '+(r.byName||'')],...OPS.filter(k=>o[k[0]]!=null&&o[k[0]]!=='').map(k=>[L(k[1],k[2]),o[k[0]]]),
      r.low&&[L('قارب على النفاد','Running low'),r.low],r.train&&[L('احتياج تدريب','Training needs'),r.train],...(r.hc?[[L('تفقد السكن','Housing check'),hcSum(r)],...hcBad(r).map(q=>[hcName(q),hcAns(q)])]:xqRows(r)),r.notes&&[L('ملاحظات','Notes'),r.notes]].filter(Boolean);
    h+=`<div class="dwrap"><table class="dtbl"><tbody>${kv.map(([a,v])=>`<tr><td>${esc(a)}</td><td data-raw>${esc(String(v))}</td></tr>`).join('')}</tbody></table></div>`;
    if(fsx)h+=`<p class="mline">${FS_CHECKS.map(c=>`<span class="nw">${fsx[c[0]]?'✓':'✗'} ${esc(L(c[1],c[2]))}</span>`).join(' · ')}</p>`;
    if((r.waste||[]).length)h+=`<p class="mline"><b>${esc(L('الهدر','Waste'))}:</b> <span data-raw>${esc(r.waste.map(w=>`${w.item} ${w.qty??''} ${w.unit||''}${w.value!=null?' ('+sar(w.value)+' SAR)':''}`).join(' · '))}</span></p>`;
    });
  });
  const incRows=[...x.quick,...x.inc].sort(sortUrg);
  h+=`<h3>${esc(L(`الملاحظات والمشاكل (${incRows.length})`,`Notes and problems (${incRows.length})`))}</h3>`;
  /* notes and purchases as short lines: easy to read on a phone and on paper */
  const ST=i=>i.status==='done'?['ok',L('تمت المراجعة','Reviewed')]:i.t==='quick'?['wait',L('بانتظار التفاصيل','Details to come')]:['open',isMt(i)?L('مفتوحة','Open'):L('بانتظار المراجعة','To review')];
  h+=incRows.length?`<div class="rlist">${incRows.map(i=>{const st=ST(i);return `<div class="rl"><div class="rlh"><span>${esc(fmtTime(i.at))} · ${esc(deptS(i.dept))} · <b>${esc(i.t==='quick'?L('ملاحظة سريعة','Quick note'):lab(KINDS,i.kind))}</b>${i.allergy?' ⚠':''}</span><span class="st ${st[0]}">${esc(st[1])}</span></div>
    <div class="rlb" data-raw>${esc([i.item,i.detail||i.memo].filter(Boolean).join(' — ').slice(0,220))}${i.value!=null&&i.value!==''?` <span class="nw">(${esc(sar(i.value))} SAR)</span>`:''}</div>${i.status==='done'&&i.solution?`<div class="rls" data-raw>✓ ${esc(i.solution)}</div>`:''}</div>`}).join('')}</div>`:'<p class="muted">—</p>';
  if(seesSales(b))h+=`<h3>${esc(L(`المشتريات: ${x.buys.length} فاتورة · ${sar(sum(x.buys,v=>v.amount))} ريال`,`Purchases: ${x.buys.length===1?'1 bill':x.buys.length+' bills'} · ${sar(sum(x.buys,v=>v.amount))} SAR`))}</h3>`;
  if(x.buys.length)h+=`<div class="rlist">${x.buys.map(v=>`<div class="rl"><div class="rlh"><span>${esc(deptS(v.dept))} · <b>${esc(lab(BUY_FOR,v.for))}</b> · ${esc(lab(PAID,v.paid))}</span><b class="amt">${money(v.amount)}</b></div>
    <div class="rlb" data-raw>${esc(v.what||'')}${v.shop?' · '+esc(v.shop):''}</div></div>`).join('')}</div>`;
  /* a warehouse inside the branch: its returns, waste and expiry of the day */
  {const s=allStock().filter(v=>v.date===d&&!v.void&&deptOf(v.dept).b===b);if(s.length)h+=`<h3>${esc(L(`الإرجاع والهدر وانتهاء الصلاحية: ${s.length}`,`Returns, waste and expiry: ${s.length}`))}</h3>${s.map(v=>itemRow(v)).join('')}`}
  if(x.drinks.length)h+=`<h3>${esc(L(`مشروبات ووجبات الموظفين: ${x.drinks.length} · ${sar(sum(x.drinks,v=>v.price))} ريال`,`Staff drinks and meals: ${x.drinks.length} · ${sar(sum(x.drinks,v=>v.price))} SAR`))}</h3>${drinkList(x.drinks,0)}`;
  if(x.staff.length)h+=`<div class="pensec"><h3>${esc(L(`الجزاءات والقرارات: ${x.staff.length}`,`Penalties and decisions: ${x.staff.length}`))}</h3><div class="dwrap"><table class="dtbl"><tbody>${x.staff.map(p=>`<tr><td data-raw>${esc(p.emp)}</td><td>${esc(lab(PEN,p.type))}</td><td data-raw>${esc(p.what||'')}</td></tr>`).join('')}</tbody></table></div></div>`;
  return h+'</div>';
}
function branchCards(bs,d){
  return `<div class="bcards">${bs.map(b=>{
    const x=branchData(b,d),sd=x.cash.length,fo=sum(x.cash,c=>cashSales(c)),ord=sum(x.cash,c=>c.orders);
    const others=deptsOfBranch(b).filter(id=>!deptOf(id).sales&&deptOf(id).cat!=='housing'&&seesNoteD(id)&&(!deptOf(id).off||x.reps.some(r=>r.dept===id))),sent=others.filter(id=>x.reps.some(r=>r.dept===id)).length,hasSales=seesSales(b)&&deptsOfBranch(b).some(id=>deptOf(id).sales);
    const open=x.inc.concat(x.quick).filter(i=>i.status!=='done').length;
    if(isStock(b)){const s=stockData(b,d,d),R2=(a,v)=>`<div class="row2"><span>${esc(a)}</span><b>${v}</b></div>`;
      return `<button type="button" class="bcard" data-br="${esc(b)}"><h3>${esc(brL(b))}</h3>${R2(L('المشتريات','Purchases'),esc(s.buys.length?`${s.buys.length} · ${amt(s.buys)}`:'—'))}${R2(L('الإرجاع','Returns'),esc(s.ret.length?amt(s.ret):'—'))}${R2(L('الهدر','Waste'),esc(s.waste.length?amt(s.waste):'—'))}${R2(L('انتهاء الصلاحية','Expired'),esc(s.exp.length?amt(s.exp):'—'))}${R2(L('بانتظار المراجعة','To check'),s.pend.length)}</button>`}
    const R=(a,v)=>`<div class="row2"><span>${esc(a)}</span><b>${v}</b></div>`;
    return `<button type="button" class="bcard" data-br="${esc(b)}"><h3>${esc(brL(b))}</h3>
      ${hasSales?R(L('المبيعات (فودكس)','Sales (Foodics)'),sd?esc(sar(fo)):'—')+R(L('الطلبات','Orders'),sd?esc(String(ord)):'—')+R(L('عجز أو زيادة','Short or extra'),sd?osHTML(sum(x.cash,shortOf),sum(x.cash,overOf)):'—')
        +R(L('تقارير الكاشير','Cashier reports'),esc(sd?String(sd):L('لا يوجد بعد','none yet'))):''}
      ${others.length?R(L('تقارير نهاية اليوم','End-of-day reports'),esc(`${sent} / ${others.length}`)):''}
      ${R(L('مشاكل مفتوحة','Open problems'),esc(String(open)))}
      ${!seesSales(b)?'':R(L('المشتريات','Purchases'),esc(x.buys.length?`${x.buys.length} · ${sar(sum(x.buys,v=>v.amount))}`:'—'))}
    </button>`}).join('')}</div>`;
}
let tMode='day',sumOpen=false;
/* the morning summary of that day: what it adds is the advice, the figures are on the cards already */
const daySum=d=>{const s=isMgmt()&&sums.find(x=>(x.date||x.id)===d);return s?`<details class="more" id="dSum"${sumOpen?' open':''}><summary>${esc(L('ملخص الإدارة والتوصيات','Management summary and advice'))}</summary><div class="rep1">${sumBody(s)}</div></details>`:''};
/* the day someone picked; empty: today, or yesterday until the first report of today arrives */
let tPick='';
const anyReport=(bs,d)=>{const inB=x=>x.date===d&&bs.includes(deptOf(x.dept).b);return allCash().some(c=>!c.void&&inB(c))||allItems().some(x=>x.t==='rep'&&inB(x))||(bs.length===1&&isStock(bs[0])&&(allBuys().some(x=>!x.void&&inB(x))||allStock().some(x=>!x.void&&inB(x))))};
function renderToday(){
  /* management has the weekly report in the tab beside this one */
  $('v-today').classList.toggle('nomoney',!readsMoney()||isMgmt());if(!readsMoney()||isMgmt())tMode='day';
  const bs=branchScope();if(bs.length===1)tBranch=bs[0];if(tBranch&&!bs.includes(tBranch))tBranch='';
  const now=bizDate(),scope=tBranch?[tBranch]:bs;let d=tPick||now;
  const old=tMode==='day'&&!tPick&&ready('notes')&&ready('money')&&ready('buys')&&ready('stock')&&!anyReport(scope,now);
  if(old)d=addDays(now,-1);
  if($('tDate').value!==d)$('tDate').value=d;
  $('tOldDay').hidden=!old;
  if(old)$('tOldDay').innerHTML=`<b>${esc(L('تقارير أمس','Yesterday\'s reports'))} <span dir="ltr">${esc(d)}</span></b><span>${esc(L('لم يصل أي تقرير اليوم بعد. تتغير الصفحة وحدها عند وصول أول تقرير.','No report has arrived today yet. This page changes by itself when the first one does.'))}</span><button class="btn ghost small" type="button" data-tnow>${esc(L('افتح اليوم','Open today'))}</button>`;
  $('tDateL').textContent=tMode==='week'?L('آخر يوم في الأسبوع','Last day of the week'):L('اليوم','Day');
  document.querySelectorAll('#tMode [data-tm]').forEach(c=>c.setAttribute('aria-pressed',c.dataset.tm===tMode?'true':'false'));
  if(tMode==='week'){const [f,t]=weekRange(d);needFrom(f);$('tOld').hidden=!(f<liveFrom()&&olderBusy());
    $('tBranches').innerHTML=bs.length>1?[['','كل الفروع','All branches'],...bs.map(b=>[b,(BRANCHES.find(x=>x.id===b)||{}).ar,(BRANCHES.find(x=>x.id===b)||{}).en])].map(c=>`<button type="button" class="chip" data-br="${c[0]}" aria-pressed="${c[0]===tBranch}">${esc(L(c[1],c[2]))}</button>`).join(''):'';
    $('tPrint').hidden=true;$('tPdf').hidden=false;
    $('tBody').innerHTML=`<div class="dr"><h2>${esc(L('التقرير الأسبوعي','Weekly report'))}</h2><div class="sub2">${esc(tBranch?brL(tBranch):L('كل الفروع','All branches'))} · ${esc(f)} → ${esc(t)}</div>${weekHTML(tBranch,f,t,false)}</div>`;return}
  $('tPdf').hidden=!tBranch;
  needFrom(d);$('tOld').hidden=!(d<liveFrom()&&olderBusy());
  $('tBranches').innerHTML=bs.length>1?[['','كل الفروع','All branches'],...bs.map(b=>[b,(BRANCHES.find(x=>x.id===b)||{}).ar,(BRANCHES.find(x=>x.id===b)||{}).en])].map(c=>`<button type="button" class="chip" data-br="${c[0]}" aria-pressed="${c[0]===tBranch}">${esc(c[1])} · ${esc(c[2])}</button>`).join(''):'';
  $('tPrint').hidden=!tBranch;
  if(tBranch){$('tBody').innerHTML=branchReport(tBranch,d);return}
  const urgent=allItems().filter(i=>i.t==='inc'&&i.status!=='done'&&isUrgent(i)).sort(sortInc);
  keepTyping('tBody',branchCards(bs,d)+daySum(d)+(urgent.length?`<h3 class="h">عاجلة ومفتوحة <span class="en">Urgent and open</span></h3>`+urgent.map(i=>itemRow(i)).join(''):''));
}
document.addEventListener('click',e=>{const c=e.target.closest('#v-today [data-br]');if(!c)return;tBranch=c.dataset.br;renderToday();scrollTo({top:0})});
$('tDate').addEventListener('change',()=>{tPick=$('tDate').value;renderToday();hydratePhotos()});
$('tOldDay').addEventListener('click',e=>{if(e.target.closest('[data-tnow]')){tPick=bizDate();renderToday();hydratePhotos()}});
$('tPrint').onclick=()=>{try{window.print()}catch(err){note('الطباعة غير متاحة هنا · Printing isn\'t available here')}};
$('tMode').addEventListener('click',e=>{const c=e.target.closest('[data-tm]');if(!c)return;tMode=c.dataset.tm;renderToday()});
$('tPdf').onclick=()=>{const d=$('tDate').value||bizDate();
  if(tMode==='week'){const [f,t]=weekRange(d);makePDF(weekHTML(tBranch,f,t,true),pdfName('weekly',tBranch||'all',f,t),$('tPdf'));return}
  if(tBranch&&isStock(tBranch)){makePDF(stockHTML(tBranch,d,d,true),pdfName('daily',tBranch,d),$('tPdf'));return}
  if(tBranch)makePDF(`<div class="dr">${branchReport(tBranch,d).replace(/<div class="dr">/,'')}`,pdfName('daily',tBranch,d),$('tPdf'))};
$('bPdf').onclick=()=>{const l=allBuys().filter(buyFilter()).filter(x=>!x.void);if(!l.length){note(L('لا توجد فواتير في هذه الفترة','No bills in this period'));return}makePDF(suppliersHTML(l,$('bFrom').value,$('bTo').value),pdfName('suppliers',$('bFrom').value,$('bTo').value),$('bPdf'))};
$('fClosePdf').onclick=()=>{
  const bs=finBranches(),f=$('fFrom').value,t=$('fTo').value;
  const l=allCash().filter(c=>!c.void&&c.date>=f&&c.date<=t&&bs.includes(deptOf(c.dept).b)&&(!fBranch||deptOf(c.dept).b===fBranch)).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.at-b.at);
  if(l.length)makePDF(l.map((c,i)=>(i?'<div class="pbreak"></div>':'')+closingHTML(c)).join(''),pdfName('closings',fBranch||'all',f,t),$('fClosePdf'))};

/* ---------- finance: one branch at a time ---------- */
function setRange(fromId,toId,n){const t=bizDate();
  if(n==='m0'){$(fromId).value=t.slice(0,8)+'01';$(toId).value=t;return}
  if(n==='m1'){const f=addDays(t.slice(0,8)+'01',-1);$(fromId).value=f.slice(0,8)+'01';$(toId).value=f;return}
  n=+n;$(toId).value=n===1?addDays(t,-1):t;$(fromId).value=n===0?t:n===1?addDays(t,-1):addDays(t,-(n-1))}
function chipRange(box,fromId,toId,after){
  $(box).addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c)return;setRange(fromId,toId,c.dataset.p);$(box).querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===c?'true':'false'));after()});
  [fromId,toId].forEach(i=>$(i).addEventListener('change',()=>{$(box).querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed','false'));after()}));
}
setRange('fFrom','fTo',7);setRange('pFrom','pTo',30);setRange('bFrom','bTo',7);setRange('dFrom','dTo',7);
chipRange('fChips','fFrom','fTo',()=>renderFinance());chipRange('pChips','pFrom','pTo',()=>renderPenalties());chipRange('bChips','bFrom','bTo',()=>renderBuys());chipRange('dChips','dFrom','dTo',()=>renderDrinks());
let fBranch='';
/* every branch whose closings or bills this person reads (the main kitchen and the warehouse have bills only) */
const finBranches=()=>(isMgmt()||isAcc()?BRANCHES.map(b=>b.id):uniq(moneySee().map(d=>deptOf(d).b))).filter(b=>!isStock(b));
['fType'].forEach(i=>$(i).addEventListener('change',()=>renderFinance()));
document.addEventListener('click',e=>{const c=e.target.closest('#fBranches [data-fb]');if(!c)return;fBranch=c.dataset.fb;renderFinance()});
function renderFinance(){
  const bs=finBranches();if(bs.length===1)fBranch=bs[0];if(fBranch&&!bs.includes(fBranch))fBranch='';
  const from=$('fFrom').value,to=$('fTo').value,ty=$('fType').value;needFrom(from);
  $('fWin').hidden=!olderBusy();$('fLim').hidden=isMgmt()||isAcc();
  $('fBranches').innerHTML=bs.length>1?[['','كل الفروع','All branches'],...bs.map(b=>{const x=BRANCHES.find(v=>v.id===b);return [b,x.ar,x.en]})].map(c=>`<button type="button" class="chip" data-fb="${c[0]}" aria-pressed="${c[0]===fBranch}">${esc(c[1])} · ${esc(c[2])}</button>`).join(''):'';
  const inB=x=>x.date>=from&&x.date<=to&&(fBranch?deptOf(x.dept).b===fBranch:bs.includes(deptOf(x.dept).b));
  const cash=allCash().filter(x=>inB(x)&&!x.void);
  const S=k=>sum(cash,c=>c[k]),sales=sum(cash,cashSales),short=sum(cash,shortOf),over=sum(cash,overOf),osales=sum(cash.filter(c=>num(c.orders)),cashSales),ord=sum(cash,c=>c.orders);
  const deps=allDeps().filter(x=>inB(x)&&!x.void),open=[...cash,...deps].filter(x=>!x.chk).length;
  $('fFigs').innerHTML=fig(String(open),'بانتظار المراجعة · Waiting to be checked','',open?'warn':'good','pend')
    +fig(sar(sales),'المبيعات في فودكس · Sales in Foodics',`التقفيلات: ${cash.length} · ${cash.length} closings`,'','sales')
    +fig(sar(S('total')),'المبيعات الفعلية · Actual sales',`كاش ${sar(S('cash'))}، شبكة ${sar(S('card'))}، تطبيقات ${sar(S('apps'))} · Cash ${sar(S('cash'))}, card ${sar(S('card'))}, apps ${sar(S('apps'))}`,'','sales')
    +fig(sar(short),'عجز الكاش · Cash short',short?`مرات: ${cash.filter(c=>shortOf(c)<0).length} · Times: ${cash.filter(c=>shortOf(c)<0).length}`:'',short?'bad':'good','shortall')+fig(sar(over),'زيادة الكاش · Extra cash',over?`مرات: ${cash.filter(c=>overOf(c)>0).length} · Times: ${cash.filter(c=>overOf(c)>0).length}`:'',over?'warn':'good','overall')
    +fig(String(ord),'الطلبات · Orders',ord?`متوسط الفاتورة ${sar(osales/ord)} · Average check ${sar(osales/ord)}`:'','','sales')
    +(readDepts('deps').length?fig(sar(sum(deps,x=>x.amount)),'المودع في البنك · Deposited in the bank',`كاش التقفيلات ${sar(S('cash'))} · Cash in closings ${sar(S('cash'))}`,deps.some(x=>num(x.diff))?'warn':'','deps'):'')
    +(readsFin()?(h=>fig(sar(sum(h,x=>x.recv==null?x.gave:x.recv)),'كاش لم يُودع بعد · Cash not deposited yet',h.length?`تسليمات: ${h.length}${h.some(handDiff)?'، فيها فرق':''} · ${h.length===1?'1 handover':h.length+' handovers'}${h.some(handDiff)?', with a difference':''}`:'',h.some(handDiff)?'bad':h.length?'warn':'good','hand'))(allHand().filter(x=>inB(x)&&x.st!=='dep')):'');
  /* all branches: one row per branch; one branch: one row per day */
  const keyOf=x=>fBranch?x.date:deptOf(x.dept).b,R=new Map();
  const row=k=>{let r=R.get(k);if(!r){r={k,n:0,cash:0,card:0,apps:0,total:0,foodics:0,short:0,over:0,orders:0};R.set(k,r)}return r};
  cash.forEach(c=>{const r=row(keyOf(c));r.n++;r.cash+=num(c.cash)||0;r.card+=num(c.card)||0;r.apps+=num(c.apps)||0;r.total+=num(c.total)||0;r.foodics+=cashSales(c)||0;r.short+=shortOf(c);r.over+=overOf(c);r.orders+=num(c.orders)||0});
  const list=[...R.values()].sort((a,b)=>fBranch?(a.k<b.k?1:-1):bs.indexOf(a.k)-bs.indexOf(b.k));
  const T=list.reduce((t,r)=>{['n','cash','card','apps','total','foodics','short','over','orders'].forEach(k=>t[k]+=r[k]);return t},{n:0,cash:0,card:0,apps:0,total:0,foodics:0,short:0,over:0,orders:0});
  const cell=(r,k)=>r.n?sar(r[k]):'—';
  const nums=r=>`<td class="n w">${r.n||'—'}</td><td class="n w">${cell(r,'cash')}</td><td class="n w">${cell(r,'card')}</td><td class="n w">${cell(r,'apps')}</td><td class="n w">${cell(r,'total')}</td><td class="n">${cell(r,'foodics')}</td><td class="n ${r.short?'neg':''}">${r.n?esc(r.short?sgn(r2(r.short)):'0'):'—'}</td><td class="n">${r.n?esc(r.over?sgn(r2(r.over)):'0'):'—'}</td><td class="n w">${r.n?r.orders:'—'}</td>`;
  $('fTableH').textContent=fBranch?L('حسب اليوم','By day'):L('حسب الفرع','By branch');
  $('fTable').innerHTML=list.length?`<table class="tbl"><thead><tr><th>${fBranch?'التاريخ · Date':'الفرع · Branch'}</th><th class="w">ورديات · Shifts</th><th class="w">كاش · Cash</th><th class="w">شبكة · Card</th><th class="w">تطبيقات · Apps</th><th class="w">الفعلي · Actual</th><th>فودكس · Foodics</th><th>عجز · Short</th><th>زيادة · Extra</th><th class="w">الطلبات · Orders</th></tr></thead>
    <tbody>${list.map(r=>`<tr><td>${fBranch?`<span class="w">${esc(r.k)}</span><span class="p">${esc(r.k.slice(5))}</span>`:`<button type="button" class="linkbtn" data-fb="${esc(r.k)}">${esc(brL(r.k))}</button>`}</td>${nums(r)}</tr>`).join('')}</tbody>
    <tfoot><tr><td>${esc(L('المجموع','Total'))}</td>${nums(T)}</tr></tfoot></table>`:'<p class="muted">لا توجد بيانات في هذه الفترة · No data in this period</p>';
  $('fNewRep').hidden=!(isAcc()||role==='owner');
  const sh=cash.filter(c=>num(c.diff)<0),byC={};sh.forEach(c=>{const k=whoOf(c);(byC[k]=byC[k]||{k,name:c.cashier||c.byName||'',br:deptOf(c.dept).b,n:0,t:0});byC[k].n++;byC[k].t+=num(c.diff)});
  const shl=Object.values(byC).sort((a,b)=>b.n-a.n||a.t-b.t);
  $('fShort').innerHTML=shl.length?`<table class="tbl sm"><thead><tr>${TH('الكاشير','Cashier')}${TH('الفرع','Branch')}${TH('مرات العجز','Shortages')}${TH('مجموع العجز','Total short')}</tr></thead><tbody>${shl.map(r=>`<tr${r.n>1?' class="warnrow"':''}><td data-raw>${esc(r.name)}</td><td>${esc(brL(r.br))}</td><td class="n"><button type="button" class="linkbtn" data-dr="short:${esc(r.k)}" data-drt="${esc(L('العجز','Shortages')+' — '+r.name)}">${r.n}${r.n>1?' ⚠':''}</button></td><td class="n neg" dir="ltr">${esc(sar(r.t))}</td></tr>`).join('')}</tbody></table>`:`<p class="muted">${esc(L('لا يوجد عجز في هذه الفترة','No shortages in this period'))}</p>`;
  $('fClosePdf').hidden=!cash.length;
  const reps=readsFin()?rows('fin').filter(f=>f.date>=from&&f.date<=to&&(!fBranch||f.branch===fBranch)):[];
  $('fRep').innerHTML=readsFin()?waiting(ready('fin'),reps.map(finCard).join(''),'لا توجد تقارير في هذه الفترة · No reports in this period'):'';
  $('fRepH').hidden=!readsFin();
  keepTyping('fList',checkLists([...allCash(),...allDeps()].filter(inB).filter(x=>!ty||x.t===ty),!ready('money')));
}
$('fCsv').onclick=()=>{
  const from=$('fFrom').value,to=$('fTo').value,bs=finBranches(),inB=x=>x.date>=from&&x.date<=to&&(fBranch?deptOf(x.dept).b===fBranch:bs.includes(deptOf(x.dept).b));
  const list=[...allCash(),...allDeps()].filter(inB).sort((a,b)=>a.at-b.at);
  csvDownload(`kenzo-qaf-finance-${fBranch||'all'}-${from}-to-${to}.csv`,['Date','Time','Branch','Department','Type','By','Cashier','Shift','Cash (A)','Mada','Visa','Mastercard','Card (B)','Kenzo App','HungerStation','Jahez','ToYou','Keeta','The Chefz','Apps (C)','Actual (A+B+C)','Foodics','Difference','Reason','Orders','Bought for','Items','Shop','Amount (SAR)','Paid with','Notes','Manager notes','Checked','Checked by','Cancelled'],
    list.map(x=>[x.date,fmtTime(x.at),BRANCHES.find(b=>b.id===deptOf(x.dept).b)?.en,dname(x.dept),x.t==='cash'?'Cashier report':x.t==='buy'?'Purchase':{dep:'Bank deposit',ret:'Return',waste:'Waste',exp:'Expired'}[x.t],x.byName,x.cashier,x.shift?lab(SHIFTS,x.shift):'',x.cash,x.mada,x.visa,x.mc,x.card,x.kapp,x.hunger,x.jahez,x.toyou,x.keeta,x.chefz,x.apps,x.total,x.foodics,x.diff,x.note,x.orders,
      x.for?lab(BUY_FOR,x.for):'',x.what||x.item||x.bank,x.shop||x.from,x.amount,x.paid?lab(PAID,x.paid):'',x.t==='cash'?[x.opnotes,x.notes].filter(Boolean).join(' | '):x.note,x.t==='cash'?mgrNotes(x).map(m=>`${m.byName||''}: ${m.text||''}`).join(' | '):'',x.chk?'Yes':'',x.chkBy,x.void?'Yes':'']));
};

/* ---------- the final review: the accountant's copy fills itself from the closings; what was sent never changes ---------- */
const REV=[...PAY.map(p=>[p[0],p[1],p[2]]),['foodics','المبيعات في فودكس','Sales in Foodics'],['orders','عدد الطلبات','Orders']];
const daySends=(b,d)=>allCash().filter(c=>!c.void&&c.date===d&&deptOf(c.dept).b===b).sort((x,y)=>(x.at||0)-(y.at||0));
const finalOf=(b,d)=>rows('fin').find(f=>f.t==='final'&&f.branch===b&&f.date===d)||null;
/* still right: the same closings are in as when it was approved */
const finalOk=f=>{const now=daySends(f.branch,f.date).map(c=>c.id).sort().join();return now===(f.src||[]).slice().sort().join()};
/* finished days with closings and no valid final copy, newest first */
function reviewDays(){const m=new Map();allCash().forEach(c=>{if(!c.void)m.set(deptOf(c.dept).b+'|'+c.date,1)});return [...m.keys()].map(k=>k.split('|')).filter(([b,d])=>{const f=finalOf(b,d);return d<bizDate(b)&&(!f||!finalOk(f))}).sort((x,y)=>x[1]<y[1]?1:x[1]>y[1]?-1:0)}
const revSum=(l,k)=>l.some(c=>num(c[k])!=null)?Math.round(sum(l,c=>c[k])*100)/100:null;
function revCalc(v){const s=ks=>Math.round(ks.reduce((t,k)=>t+(num(v[k])||0),0)*100)/100,card=s(['mada','visa','mc']),apps=s(['kapp','hunger','jahez','toyou','keeta','chefz']),total=Math.round(((num(v.cash)||0)+card+apps)*100)/100;return {card,apps,total,diff:num(v.foodics)==null?null:Math.round((total-v.foodics)*100)/100}}
let rvB='',rvD='';
function renderReview(){
  needFrom(addDays(bizDate(),-30));
  const Q=([b,d])=>`<button type="button" class="ntab" data-rv="${b}|${d}" aria-pressed="${b===rvB&&d===rvD}">${esc(brL(b))}<small dir="ltr">${esc(d)}</small></button>`;
  const q=reviewDays();if(!rvB){if(q.length)[rvB,rvD]=q[0];else{rvB='taif';rvD=addDays(bizDate(),-1)}}
  $('rvWait').innerHTML=`<h3 class="grp todo">${esc(L('أيام تنتظر المراجعة','Days waiting for review'))} <span class="cnt">${q.length}</span></h3>`+(q.length?`<div class="rvq">${q.slice(0,6).map(Q).join('')}</div>`+(q.length>6?`<details class="more"${$('rvWait').querySelector('details[open]')?' open':''}><summary>${esc(L(`أيام أقدم (${q.length-6})`,`Older days (${q.length-6})`))}</summary><div class="rvq" style="padding:0 12px">${q.slice(6).map(Q).join('')}</div></details>`:''):`<div class="empty">${esc(ready('money')&&ready('fin')?L('كل الأيام تمت مراجعتها ✓','Every day has been reviewed ✓'):L('جاري التحميل…','Loading…'))}</div>`);
  if($('rvBranch').value!==rvB)$('rvBranch').value=rvB;if($('rvDate').value!==rvD)$('rvDate').value=rvD;$('rvDate').max=bizDate();
  const l=daySends(rvB,rvD),f=finalOf(rvB,rvD),key=JSON.stringify([rvB,rvD,l.map(c=>[c.id,c.at]),f&&f.at,LANG]);
  if($('rvBody').dataset.k===key)return;$('rvBody').dataset.k=key;say('rvMsg','');
  $('rvSend').hidden=!l.length;
  if(!l.length){$('rvBody').innerHTML=`<div class="empty">${esc(ready('money')?L('لا توجد تقفيلات لهذا اليوم','No closings for this day'):L('جاري التحميل…','Loading…'))}</div>`;return}
  const cur=f&&f.v||{},locked=f&&f.uid!==fbUser.uid&&role!=='owner';
  $('rvBody').innerHTML=`<div class="sec" data-raw><h2>${esc(brL(rvB))} · ${esc(dayName(rvD))} <span dir="ltr">${esc(rvD)}</span></h2>
    ${f?`<p class="dayline">${esc(finalOk(f)?L('هذا اليوم معتمد. أي تعديل يحفظ نسخة جديدة ويبقي القديمة.','This day is approved. A change saves a new version and keeps the old one.'):L('وصل تقفيل جديد بعد الاعتماد. راجع الأرقام واعتمد مرة ثانية.','A new closing arrived after approval. Check the figures and approve again.'))}</p>`:''}
    <h3 class="h">${esc(L('ما أرسله الكاشير','What the cashiers sent'))}</h3>${l.map(c=>itemRow(c)).join('')}<p class="dayline">${esc(L('مجموع اليوم، كل واحد لوحده:','The day, each on its own:'))} ${osHTML(sum(l,shortOf),sum(l,overOf))}</p>
    <h3 class="h" style="margin-top:14px">${esc(L('النسخة النهائية','The final copy'))}</h3><p class="hint">${esc(L('الأرقام معبأة من التقفيلات. عدّل الخطأ فقط، والمرسل لا يتغير.','Filled in from the closings. Correct only what is wrong; what was sent does not change.'))}</p>
    ${REV.map(([k,a,e])=>{const s=revSum(l,k),v=f&&k in cur?cur[k]:s,off=APPS.some(p=>p[0]===k)&&!appsOf(rvB).includes(k)&&!s&&!v;return `<div class="rvrow"${off?' hidden':''} data-rk="${k}" data-s="${s??''}"><label for="v_${k}">${esc(L(a,e))}</label><small>${esc(L('المرسل: ','Sent: '))}<b dir="ltr">${s==null?'—':esc(k==='orders'?String(s):sar(s))}</b></small><input id="v_${k}" type="number" inputmode="decimal" min="0" step="0.01" value="${v??''}"${locked?' disabled':''}></div>`}).join('')}
    <div class="totals"><div>${esc(L('مجموع الشبكة','Total card'))}<output id="v_card">—</output></div><div>${esc(L('مجموع التطبيقات','Total apps'))}<output id="v_apps">—</output></div><div>${esc(L('المبيعات الفعلية','Actual sales'))}<output id="v_total">—</output></div><div>${esc(L('الفرق عن فودكس','Difference from Foodics'))}<output id="v_diff">—</output></div></div>
    <div class="rvbank"><label for="v_bank">${esc(L('الشبكة المستلمة في البنك (من كشف البنك)','Card money received in the bank (from the bank statement)'))}</label><input id="v_bank" type="number" inputmode="decimal" min="0" step="0.01" value="${f&&f.bank!=null?f.bank:''}"${locked?' disabled':''}><small id="v_bankd"></small><p class="hint">${esc(L('لم يصل المبلغ بعد؟ اتركه فارغاً واعتمد، ثم أضفه لاحقاً.','Not in yet? Leave it empty and approve, then add it later.'))}</p></div>
    <label for="v_note">${esc(L('ملاحظة (مطلوبة إذا عدّلت رقماً)','Note (required if you change a figure)'))}</label><textarea id="v_note" rows="3"${locked?' disabled':''}>${esc(f&&f.note||'')}</textarea></div>`;
  $('rvBtn').disabled=!!locked;if(locked)say('rvMsg',L('اعتمدها شخص آخر، لا يعدلها إلا هو أو المستخدم الرئيسي','Approved by someone else; only they or the main user can change it'),1);
  revDraw();
}
const revRead=()=>Object.fromEntries(REV.map(([k])=>[k,num($('v_'+k).value)]));
function revDraw(){
  if(!$('v_cash'))return;const v=revRead(),c=revCalc(v),bank=num($('v_bank').value);
  $('v_card').textContent=sar(c.card);$('v_apps').textContent=sar(c.apps);$('v_total').textContent=sar(c.total);$('v_diff').textContent=c.diff==null?'—':sgn(c.diff);$('v_diff').className=c.diff<0?'neg':c.diff>0?'pos':'zero';
  document.querySelectorAll('#rvBody .rvrow').forEach(r=>r.classList.toggle('fixed1',(num(r.dataset.s)||0)!==(num(r.querySelector('input').value)||0)));
  const d=bank==null?null:Math.round((bank-c.card)*100)/100;$('v_bankd').textContent=d==null?'':d?L(`الفرق عن الشبكة: ${sgn(d)}`,`Difference from card sales: ${sgn(d)}`):L('مطابق للشبكة ✓','Matches card sales ✓');$('v_bankd').className=d?'neg':'zero';
}
$('rvBody').addEventListener('input',revDraw);
$('rvWait').addEventListener('click',e=>{const b=e.target.closest('[data-rv]');if(!b)return;[rvB,rvD]=b.dataset.rv.split('|');renderReview();$('rvBody').scrollIntoView({behavior:'smooth',block:'start'})});
$('rvBranch').innerHTML=opts(BR.filter(b=>salesDeptsOf(b[0]).length));
['rvBranch','rvDate'].forEach(i=>$(i).addEventListener('change',()=>{rvB=$('rvBranch').value;rvD=$('rvDate').value||rvD;needFrom(rvD);renderReview()}));
$('rvBtn').onclick=async()=>{
  if(!fs||!fbUser||!(isAcc()||role==='owner'))return;
  const l=daySends(rvB,rvD),v=revRead(),c=revCalc(v),f=finalOf(rvB,rvD),nt=val('v_note'),sent=Object.fromEntries(REV.map(([k])=>[k,revSum(l,k)])),fixed=REV.some(([k])=>(v[k]||0)!==(sent[k]||0));
  if(!l.length)return;if(!ready('fin')||!ready('money'))return say('rvMsg',L('انتظر حتى يكتمل التحميل','Wait until everything has loaded'),1);
  if(v.foodics==null)return say('rvMsg',L('أدخل المبيعات في فودكس','Enter the Foodics sales'),1);
  if(fixed&&!nt){say('rvMsg',L('اكتب ملاحظة عن سبب التعديل','Write a note about why you changed it'),1);$('v_note').focus();return}
  $('rvBtn').disabled=true;say('rvMsg',L('جاري الحفظ…','Saving…'));
  try{
    const doc=Object.assign({t:'final',branch:rvB,date:rvD,at:Date.now(),uid:f?f.uid:fbUser.uid,byName:f?f.byName:myName(),byRole:f?f.byRole||'':role,lastBy:myName(),v,sent,src:l.map(x=>x.id),foodics:v.foodics,orders:v.orders,bank:num($('v_bank').value),note:nt,status:fixed?'diff':'ok',files:[],
      hist:f?[...(f.hist||[]),{at:f.at,by:f.lastBy||f.byName||'',total:f.total,v:f.v,bank:f.bank??null,note:f.note||''}]:[]},c);
    const b=rvB,d=rvD,r=await save(fs.doc(`fin/rv_${b}_${d}`),doc);
    /* the closings behind it are checked too, except any this person sent */
    for(const x of l)if(!x.chk&&x.uid!==fbUser.uid)fs.doc(`depts/${itemDept(x)}/money/${x.id}`).update({chk:true,chkAt:Date.now(),chkBy:myName(),chkNote:L('ضمن المراجعة النهائية','In the final review')}).catch(()=>{});
    say('rvMsg',r==='queued'?QUEUED:L('تم اعتماد النسخة النهائية ✓','Final copy approved ✓'));note(L(`تم اعتماد ${brL(b)} · ${d} ✓`,`${brL(b)} · ${d} approved ✓`),1);
  }catch(err){say('rvMsg',errText(err),1)}finally{$('rvBtn').disabled=false}
};
/* the approved days, in the shape the analysis reads */
function finalMoney(test){
  /* the day's shortages and extras stay apart when the approved total is what the closings add up to */
  return rows('fin').filter(f=>f.t==='final'&&finalOk(f)).map(f=>{const ds=daySends(f.branch,f.date),same=Math.abs(sum(ds,c=>c.diff)-(num(f.diff)||0))<.01,dept=salesDeptsOf(f.branch)[0],o=cashOps(daySends(f.branch,f.date))[0];return Object.assign({},f.v,{id:f.id,_c:'fin',_dept:'',t:'cash',dept,branch:f.branch,date:f.date,at:f.at,uid:f.uid,byName:f.lastBy||f.byName,byRole:f.byRole,card:f.card,apps:f.apps,total:f.total,foodics:f.foodics,diff:f.diff,orders:f.orders,note:f.note,ops:o?o.ops:{}},same?{_sh:sum(ds,shortOf),_ov:sum(ds,overOf)}:{})}).filter(test);
}

/* ---------- labour % and purchases %: one salary total per branch each month, written by the accountant.
   No names and no single salaries. Read by management and the accountant only (the database rules check it too). ---------- */
let PAYL=[],payOn=false,payRdy=false,payM='',PMON={},payKey='',payOpen=false;
/* Foodics sales are written with the 15% VAT, which is not the restaurant's money: salaries are compared with sales without it.
   Bills are written with their VAT too, so purchases are compared with sales as written: both sides the same */
const VAT=1.15,noVat=v=>v/VAT;
const canPay=()=>!viewAs&&(role==='owner'||isAcc());
const PAY_SHARED=['office','مكتب الإدارة','Head office'];
const payShared=()=>[...BRANCHES.filter(b=>isStock(b.id)&&!b.off).map(b=>[b.id,b.ar,b.en]),PAY_SHARED];
const payName=b=>b==='office'?L(PAY_SHARED[1],PAY_SHARED[2]):brL(b);
const payOf=(m,b)=>PAYL.find(x=>x.m===m&&x.b===b)||null;
const monthAdd=(m,n)=>{const [y,k]=m.split('-').map(Number),t=y*12+k-1+n;return Math.floor(t/12)+'-'+String(t%12+1).padStart(2,'0')};
const monthDays=m=>{const [y,k]=m.split('-').map(Number);return new Date(Date.UTC(y,k,0)).getUTCDate()};
const MONTHS=[['يناير','January'],['فبراير','February'],['مارس','March'],['أبريل','April'],['مايو','May'],['يونيو','June'],['يوليو','July'],['أغسطس','August'],['سبتمبر','September'],['أكتوبر','October'],['نوفمبر','November'],['ديسمبر','December']];
const monthL=m=>{const [y,k]=m.split('-');return L(MONTHS[k-1][0],MONTHS[k-1][1])+' '+y};
/* "120,000", "١٢٠٠٠٠" and "120 000" are the same amount; anything else is refused, never guessed */
function payNum(t){const s=latinD(t).replace(/[,،٬\s]/g,'').replace('٫','.');return /^\d{1,8}(\.\d{1,2})?$/.test(s)?r2(parseFloat(s)):null}
function subPay(){
  if(payOn||!fs||!fbUser||!readsFin())return;payOn=true;
  dataSubs.push(fs.collection('pay').where('m','>=',monthAdd(bizDate().slice(0,7),-13)).onSnapshot(META,s=>{PAYL=s.docs.map(d=>d.data());if(!s.metadata.fromCache)payRdy=true;renderSoon()},fail));
}
/* the closings and bills of one month. The last week is already on the phone; the days before it are read once and kept until the app is closed */
function payMonth(m){
  const from=m+'-01',to=m+'-'+String(monthDays(m)).padStart(2,'0');let P=PMON[m];
  if(!P){
    const cut=liveFrom();P=PMON[m]={cut,rows:[],busy:0,bad:false};
    const end=to<cut?to:addDays(cut,-1);
    if(from<=end)[...SALES_DEPTS.map(d=>['money',d]),...ALL_DEPTS.map(d=>['buys',d])].forEach(([c,d])=>{P.busy++;
      fs.collection(colPath(c,d)).where('date','>=',from).where('date','<=',end).get().then(s=>{P.rows=P.rows.concat(s.docs.map(docOf(c,d)))}).catch(()=>{P.bad=true}).finally(()=>{P.busy--;if(!P.busy){if(P.bad&&PMON[m]===P)setTimeout(()=>{if(PMON[m]===P)delete PMON[m]},20000);renderSoon()}})});
  }
  const live=[...rows('money'),...rows('buys')].filter(x=>x.date>=P.cut&&x.date>=from&&x.date<=to),all=[...P.rows,...live].filter(x=>!x.void);
  return {busy:P.busy>0||!ready('money')||!ready('buys'),bad:P.bad,cash:all.filter(x=>x.t==='cash'),buys:all.filter(x=>x.t==='buy')};
}
/* salaries are for the whole month, so only the part of the days that have sales is compared with those sales */
function payCalc(m,D){
  const n=monthDays(m),today=bizDate(),B=x=>deptOf(itemDept(x)).b,till=m===today.slice(0,7)?+today.slice(8)-1:n;
  const one=(b,shared,days0)=>{const c=shared?[]:D.cash.filter(x=>B(x)===b),l=D.buys.filter(x=>B(x)===b),p=payOf(m,b),days=shared?days0:uniq(c.map(x=>x.date)).length,sales=sum(c,cashSales),buy=sum(l,x=>x.amount),pay=p?p.amount:null,part=pay==null?null:pay*days/n;
    return {b,p,pay,part,days,sales,buy,nb:l.length,lab:part==null||!sales?null:pctf(part,noVat(sales)),pur:sales&&l.length?pctf(buy,sales):null}};
  const br=BRANCHES.filter(b=>!isStock(b.id)).map(b=>Object.assign(one(b.id),{off:b.off})).filter(r=>!r.off||r.days||r.p);
  const any=uniq(D.cash.map(x=>x.date)).length,sh=payShared().map(b=>one(b[0],true,any));
  const all=[...br,...sh],sales=sum(br,r=>r.sales),buy=sum(all,r=>r.buy),miss=br.filter(r=>r.sales&&r.pay==null),missS=sh.filter(r=>r.pay==null);
  const part=sum(all,r=>r.part),full=sum(all,r=>r.pay);
  return {n,till,any,br,sh,sales,buy,full,part,miss,missS,lab:miss.length||!sales||!all.some(r=>r.p)?null:pctf(part,noVat(sales)),pur:sales?pctf(buy,sales):null};
}
function payForm(){
  const m=payM,l=[...BRANCHES.filter(b=>!isStock(b.id)&&(!b.off||payOf(m,b.id))).map(b=>b.id)],s=payShared().map(b=>b[0]),k=LANG+m+[...l,...s].map(b=>b+(payOf(m,b)||{}).amount).join();
  $('lyForm').hidden=!canPay();if(!canPay())return;
  /* what someone is typing is never replaced by a refresh */
  if(payKey===k||(payOpen&&payKey.startsWith(LANG+m)))return;payKey=k;payOpen=false;
  const row=b=>{const x=payOf(m,b),h=x&&x.hist&&x.hist.length?x.hist[x.hist.length-1]:null;return `<div><label for="ly_${esc(b)}">${esc(payName(b))}</label><input id="ly_${esc(b)}" data-pay="${esc(b)}" inputmode="decimal" autocomplete="off" dir="ltr" value="${x?esc(sar(x.amount)):''}">${x?`<p class="hint">${esc(L('كتبه','By'))} <bdi>${esc(x.byName||'')}</bdi> · <span dir="ltr">${esc(fmtDay(x.at))}</span>${h?' · '+esc(L('كان','was'))+` <span dir="ltr">${esc(sar(h.amount))}</span>`:''}</p>`:''}</div>`};
  const prev=monthAdd(m,-1),can=[...l,...s].some(b=>!payOf(m,b)&&payOf(prev,b));
  $('lyRows').innerHTML=`<p class="hint">${esc(L('مجموع رواتب كل الموظفين في الفرع لهذا الشهر، بالريال. لا تكتب أسماء ولا راتب شخص واحد.','The total salaries of everyone in the branch for this month, in SAR. No names and no single salaries.'))}</p>
    ${can?`<button class="btn ghost small" type="button" data-lycopy>${esc(L('انسخ مبالغ '+monthL(prev),'Copy the amounts of '+monthL(prev)))}</button>`:''}
    <div class="grid">${l.map(row).join('')}</div><h4>${esc(L('مشترك بين كل الفروع','Shared by all branches'))}</h4><div class="grid">${s.map(row).join('')}</div>`;
  $('lyH').textContent=L('رواتب '+monthL(m),'Salaries of '+monthL(m));
}
function renderLabour(){
  subPay();const now=bizDate().slice(0,7);if(!payM)payM=now;
  const mh=Array.from({length:13},(_,i)=>monthAdd(now,-i)).map(m=>`<option value="${m}">${esc(monthL(m))}</option>`).join('');if($('ly_m').dataset.h!==mh){$('ly_m').dataset.h=mh;$('ly_m').innerHTML=mh}$('ly_m').value=payM;
  const D=payMonth(payM),R=payCalc(payM,D),W=D.busy||!payRdy;
  $('lyWin').hidden=!W;$('lyBad').hidden=!D.bad||D.busy;if(payRdy)payForm();else $('lyForm').hidden=true;
  const none=L('لم تُدخل الرواتب','Salaries not entered'),pc=v=>W?'…':pfmt(v),mny=v=>W?'…':sar(Math.round(v));
  const names=l=>l.map(r=>payName(r.b)).join(L('، ',', '));
  $('lyFigs').innerHTML=[[pc(R.lab),'الرواتب من المبيعات · Salaries, % of sales',W?'':R.miss.length?none+': '+names(R.miss):R.lab!=null?L('من المبيعات بدون الضريبة','Of sales without VAT'):''],[pc(R.pur),'المشتريات من المبيعات · Purchases, % of sales',''],[mny(R.sales),'المبيعات في فودكس · Sales in Foodics',W||!R.sales?'':L('بدون الضريبة: ','Without VAT: ')+sar(Math.round(noVat(R.sales)))],[mny(R.full),'مجموع رواتب الشهر · Salaries of the month','']]
    .map(f=>`<div class="fig"><span class="fl">${bi(f[1])}</span><b>${esc(f[0])}</b>${f[2]?`<small>${esc(f[2])}</small>`:''}</div>`).join('');
  const nt=[];if(!W){
    if(!R.any)nt.push(L('لا توجد تقفيلات في هذا الشهر.','There are no closings in this month.'));
    else if(R.any<R.till)nt.push(L(`وصلت مبيعات ${R.any} من ${R.till} يوم. نقارن معها رواتب نفس عدد الأيام، لا رواتب الشهر كامل.`,`Sales of ${R.any} of ${R.till} days arrived. They are compared with the salaries of the same number of days, not of the whole month.`));
    if(R.missS.length&&R.lab!=null)nt.push(L('النسبة العامة بدون رواتب: ','The overall % is without the salaries of: ')+names(R.missS));
  }
  $('lyNote').hidden=!nt.length;$('lyNote').textContent=nt.join(' ');
  const kv=(a,e,v)=>`<div><span>${esc(L(a,e))}</span>${v}</div>`;
  $('lyBr').innerHTML=R.br.map(r=>`<div class="sec lyb"><h3>${esc(payName(r.b))}</h3><div class="ly2"><div><b><bdi>${esc(pc(r.lab))}</bdi></b><span>${esc(L('الرواتب','Salaries'))}</span></div><div><b><bdi>${esc(pc(r.pur))}</bdi></b><span>${esc(L('المشتريات','Purchases'))}</span></div></div>
    <div class="kv">${kv('المبيعات','Sales',W?'…':riyal(r.sales)+(r.days<R.till?` <small>${esc(L(`${r.days} من ${R.till} يوم`,`${r.days} of ${R.till} days`))}</small>`:'')+(r.sales?` <small>${esc(L('بدون الضريبة: ','Without VAT: ')+sar(Math.round(noVat(r.sales))))}</small>`:''))}${kv('رواتب الشهر','Salaries of the month',W?'…':r.pay==null?esc(none):riyal(r.pay)+(r.days<R.n&&r.days?` <small>${esc(L(`لـ ${r.days} يوم: ${sar(Math.round(r.part))}`,`for ${r.days} days: ${sar(Math.round(r.part))}`))}</small>`:''))}${kv('المشتريات','Purchases',W?'…':r.nb?riyal(r.buy):esc(L('لا توجد فواتير مسجلة','No bills logged')))}</div></div>`).join('');
  $('lySh').innerHTML=R.sh.map(r=>`<div class="sec lyb"><h3>${esc(payName(r.b))}</h3><div class="kv">${kv('رواتب الشهر','Salaries of the month',W?'…':r.pay==null?esc(none):riyal(r.pay))}${r.b==='office'?'':kv('المشتريات','Purchases',W?'…':riyal(r.buy))}</div></div>`).join('');
}
$('ly_m').addEventListener('change',()=>{payM=$('ly_m').value;payKey='';payOpen=false;say('lyMsg','');renderLabour()});
$('lyForm').addEventListener('input',e=>{if(e.target.matches('[data-pay]')){payOpen=true;if($('lyMsg').dataset.tone)say('lyMsg','')}});
$('lyForm').addEventListener('click',e=>{if(!e.target.closest('[data-lycopy]'))return;const p=monthAdd(payM,-1);
  document.querySelectorAll('#lyRows [data-pay]').forEach(i=>{const x=payOf(p,i.dataset.pay);if(!i.value.trim()&&x)i.value=sar(x.amount)});payOpen=true;say('lyMsg','راجع المبالغ ثم احفظ · Check the amounts, then save')});
$('flab').addEventListener('submit',async e=>{
  e.preventDefault();if(!fs||!fbUser||!canPay())return;
  const m=payM,todo=[],btn=$('lySave');
  for(const i of document.querySelectorAll('#lyRows [data-pay]')){const b=i.dataset.pay,old=payOf(m,b),t=i.value.trim();if(!t&&!old)continue;
    const v=payNum(t);if(v==null||v>1e7){say('lyMsg',L('المبلغ غير صحيح: ','This amount is not correct: ')+payName(b),1);i.focus();return}
    if(!old||old.amount!==v)todo.push([b,v,old])}
  if(!todo.length){say('lyMsg','لا يوجد تغيير للحفظ · Nothing changed',1);return}
  btn.disabled=true;say('lyMsg','جاري الحفظ… · Saving…');
  try{
    const now=Date.now(),w=fs.batch();
    todo.forEach(([b,amount,old])=>w.set(fs.doc('pay/'+m+'_'+b),{m,b,amount,uid:fbUser.uid,byName:myName().slice(0,80),at:now,hist:old?[...(old.hist||[]),{amount:old.amount,byName:old.byName||'',at:old.at||0}]:[]}));
    await w.commit();payOpen=false;payKey='';say('lyMsg','تم الحفظ ✓ · Saved ✓');renderLabour();
  }catch(err){say('lyMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- purchases and bills: count and total per day and department ---------- */
['bBranch','bDeptF','bForF'].forEach(i=>$(i).addEventListener('change',()=>renderBuys()));
const buyFilter=()=>{const from=$('bFrom').value,to=$('bTo').value,br=$('bBranch').value,dp=$('bDeptF').value,fo=$('bForF').value;
  return x=>x.date>=from&&x.date<=to&&(!br||deptOf(x.dept).b===br)&&(!dp||x.dept===dp)&&(!fo||x.for===fo)};
/* what is still owed to staff does not depend on the dates chosen: an old one must not be forgotten */
const owedList=()=>{const br=$('bBranch').value,dp=$('bDeptF').value,fo=$('bForF').value,a=addDays(bizDate(),-PAY_DAYS);return allBuys().filter(x=>owedBack(x)&&x.date>=a&&(!br||deptOf(x.dept).b===br)&&(!dp||x.dept===dp)&&(!fo||x.for===fo))};
/* purchases in one page: the bills, and what went back, was wasted or expired */
let bTab='bills';
const stkFilter=()=>{const from=$('bFrom').value,to=$('bTo').value,br=$('bBranch').value,dp=$('bDeptF').value;return x=>x.date>=from&&x.date<=to&&(!br||deptOf(x.dept).b===br)&&(!dp||x.dept===dp)};
$('bTabs').addEventListener('click',e=>{const b=e.target.closest('[data-bt]');if(b){bTab=b.dataset.bt;renderBuys();hydratePhotos();hydrateFiles()}});
function drawBuyFilters(){
  const vb=visBr(),v0=$('bBranch').value,b=v0&&vb.includes(v0)?v0:vb.length===1?vb[0]:'',rd=uniq([...buyDepts(),...readDepts('stock')]);
  drawPick('bBranch',brOpts(),'كل الفروع · All');
  drawPick('bDeptF',DEPT_O.filter(d=>rd.includes(d[0])&&(!b||deptOf(d[0]).b===b)&&!deptOf(d[0]).off),'كل الأقسام · All');
  const m=new Map();(b?[b]:vb).flatMap(forOf).forEach(f=>{if(!m.has(f[0]))m.set(f[0],f[0]==='cafe'?BUY_FOR.find(x=>x[0]==='cafe'):f)});
  /* older bills keep what was chosen then */
  allBuys().forEach(x=>{if(x.for&&!m.has(x.for)&&(!b||deptOf(x.dept).b===b)){const f=BUY_FOR.find(q=>q[0]===x.for);if(f)m.set(f[0],f)}});
  drawPick('bForF',[...m.values()],'الكل · All');
}
function renderBuys(){
  drawBuyFilters();
  needFrom($('bFrom').value);if(isMgmt()||isAcc())needFrom(addDays(bizDate(),-PAY_DAYS));
  const two=readDepts('stock').length>0;if(!two)bTab='bills';const S=bTab==='stock';
  $('bTabs').hidden=!two;if(two)$('bTabs').innerHTML=[['bills',L('الفواتير','Bills'),allBuys().filter(buyFilter()).filter(x=>!x.void).length],['stock',L('إرجاع، هدر، انتهاء صلاحية','Return, waste, expiry'),allStock().filter(stkFilter()).filter(x=>!x.void).length]].map(t=>`<button type="button" class="ntab" data-bt="${t[0]}" aria-pressed="${t[0]===bTab}">${esc(t[1])}<b>${t[2]}</b></button>`).join('');
  $('bNew').hidden=!allowedView(S?'stock':'buy');$('bNew').href=S?'#stock':'#buy';$('bNew').textContent='+ '+(S?L('سجّل إرجاعاً أو هدراً','Log a return or waste'):L('سجّل فاتورة','Log a bill'));
  if(S)$('bForF').closest('div').hidden=true;$('bDays').hidden=S;$('bPdf').hidden=S;$('bKit').hidden=!S;
  if(S){const l=allStock().filter(stkFilter()),v=l.filter(x=>!x.void),o=v.filter(x=>!x.chk).length,F=(t,lab,tone,k)=>{const y=v.filter(x=>x.t===t);return fig(sar(sum(y,x=>x.amount)),lab,`العدد: ${y.length} · Count: ${y.length}`,y.length?tone:'',k)};
    $('bFigs').innerHTML=fig(String(o),'بانتظار المراجعة · Waiting to be checked','',o?'warn':'good','pend')+F('ret','إرجاع للمورد (ريال) · Returned to suppliers (SAR)','','ret')+F('waste','الهدر (ريال) · Waste (SAR)','warn','sw')+F('exp','انتهاء صلاحية (ريال) · Expired (SAR)','bad','sx');
    keepTyping('bList',checkLists(l,!ready('stock')));return}
  const list=allBuys().filter(buyFilter()),live=list.filter(x=>!x.void);
  const own=owedList(),open=live.filter(x=>!x.chk).length;
  $('bFigs').innerHTML=fig(String(open),'بانتظار المراجعة · Waiting to be checked','',open?'warn':'good','pend')
    +fig(String(live.length),'الفواتير · Bills','','','purch')
    +fig(sar(sum(live,x=>x.amount)),'المجموع (ريال) · Total (SAR)','','','purch')
    +fig(sar(sum(own,x=>x.amount)),'باقي للموظفين، دفعوها من حسابهم · Still owed to staff',own.length?billsN(own.length)+' · '+L(`آخر ${PAY_DAYS} يوماً`,`last ${PAY_DAYS} days`):'',own.length?'warn':'','own');
  const R=new Map();live.forEach(x=>{const k=x.date+'|'+x.dept;let r=R.get(k);if(!r){r={date:x.date,dept:x.dept,n:0,t:0};R.set(k,r)}r.n++;r.t+=num(x.amount)||0});
  const rs=[...R.values()].sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:ALL_DEPTS.indexOf(a.dept)-ALL_DEPTS.indexOf(b.dept));
  $('bTable').innerHTML=rs.length?`<table class="tbl sm"><thead><tr><th>التاريخ · Date</th><th>القسم · Department</th><th>الفواتير · Bills</th><th>المجموع · Total</th></tr></thead><tbody>${rs.map(r=>`<tr><td><span class="w">${esc(r.date)}</span><span class="p">${esc(r.date.slice(5))}</span></td><td>${esc(deptS(r.dept))}</td><td class="n"><button type="button" class="linkbtn" data-dr="day:${esc(r.date+'|'+r.dept)}" data-drt="${esc(deptS(r.dept)+' · '+r.date)}">${r.n}</button></td><td class="n">${esc(sar(r.t))}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">${esc(L('المجموع','Total'))}</td><td class="n">${live.length}</td><td class="n">${esc(sar(sum(live,x=>x.amount)))}</td></tr></tfoot></table>`:'<p class="muted">لا توجد فواتير في هذه الفترة · No bills in this period</p>';
  /* reviewed and still owed, also from before the dates chosen */
  keepTyping('bList',checkLists(uniq([...list,...own.filter(x=>x.chk)]),!ready('buys')));
}
$('bCsv').onclick=()=>{
  if(bTab==='stock'){const l=allStock().filter(stkFilter()).sort((a,b)=>a.at-b.at);
    csvDownload(`kenzo-qaf-returns-waste-${$('bFrom').value}-to-${$('bTo').value}.csv`,['Date','Time','Branch','Department','Type','By','Item','Quantity','Supplier','Purchase bill','Return bill','Value (SAR)','Reason','Checked','Checked by','Cancelled'],
      l.map(x=>[x.date,fmtTime(x.at),(BRANCHES.find(b=>b.id===deptOf(x.dept).b)||{}).en,dname(x.dept),{ret:'Return',waste:'Waste',exp:'Expired'}[x.t],x.byName,x.item,x.qty,x.shop,x.buyNo,x.retNo,x.amount,x.note,x.chk?'Yes':'',x.chkBy,x.void?'Yes':'']));return}
  const list=allBuys().filter(buyFilter()).sort((a,b)=>a.at-b.at);
  csvDownload(`kenzo-qaf-purchases-${$('bFrom').value}-to-${$('bTo').value}.csv`,['Date','Time','Branch','Department','By','Bought for','Items','Shop','Amount (SAR)','Paid with','Paid back','Paid back by','Note','Checked','Checked by','Cancelled'],
    list.map(x=>[x.date,fmtTime(x.at),BRANCHES.find(b=>b.id===deptOf(x.dept).b)?.en,dname(x.dept),x.byName,lab(BUY_FOR,x.for),(x.items||[]).length?x.items.map(i=>`${i.n}${i.q?' x'+i.q:''}${i.a!=null?' '+i.a:''}`).join(' | '):x.what,x.shop,x.amount,lab(PAID,x.paid),x.paid==='own'?(x.pb?'Yes':'No'):'',x.pbBy||'',x.note,x.chk?'Yes':'',x.chkBy,x.void?'Yes':'']));
};

/* ---------- staff drinks: today, the week, the month ---------- */
function renderDrinks(){
  const from=$('dFrom').value,to=$('dTo').value;needFrom(from);
  $('dLog').hidden=!drinkSendDepts().length;
  const list=rows('drinks').filter(x=>x.date>=from&&x.date<=to),emps=new Map();
  list.forEach(x=>{const k=norm(x.emp);let r=emps.get(k);if(!r){r={emp:String(x.emp).trim(),n:0,v:0,days:new Map()};emps.set(k,r)}r.n++;r.v+=num(x.price)||0;r.days.set(x.date+(x.k||'drink'),(r.days.get(x.date+(x.k||'drink'))||0)+1)});
  const E=[...emps.values()].map(r=>Object.assign(r,{extra:[...r.days.values()].filter(n=>n>1).length})).sort((a,b)=>b.v-a.v);
  const extra=E.reduce((t,r)=>t+r.extra,0);
  $('dFigs').innerHTML=fig(String(list.length),'المشروبات والوجبات · Drinks and meals','')+fig(sar(sum(list,x=>x.price)),'القيمة (ريال) · Value (SAR)','')
    +fig(String(E.length),'الموظفون · Employees','')+fig(String(extra),'أيام بأكثر من الحصة · Days over the allowance','',extra?'bad':'good');
  $('dTable').innerHTML=E.length?`<table class="tbl sm"><thead><tr><th>الموظف · Employee</th><th>العدد · Count</th><th>القيمة · Value</th><th>زيادة · Over</th></tr></thead><tbody>${E.map(r=>`<tr><td data-raw>${esc(r.emp)}</td><td class="n">${r.n}</td><td class="n">${esc(sar(r.v))}</td><td class="n ${r.extra?'neg':''}">${r.extra||'—'}</td></tr>`).join('')}</tbody><tfoot><tr><td>${esc(L('المجموع','Total'))}</td><td class="n">${list.length}</td><td class="n">${esc(sar(sum(list,x=>x.price)))}</td><td class="n">${extra||'—'}</td></tr></tfoot></table>`:'<p class="muted">لا توجد مشروبات في هذه الفترة · No drinks in this period</p>';
  $('dList').innerHTML=list.length?`${drinkList(list,0)}`:waiting(ready('drinks'),'','لا يوجد شيء هنا · Nothing here');
}
$('dCsv').onclick=()=>{
  const from=$('dFrom').value,to=$('dTo').value,list=rows('drinks').filter(x=>x.date>=from&&x.date<=to).sort((a,b)=>a.at-b.at);
  csvDownload(`qaf-staff-drinks-${from}-to-${to}.csv`,['Date','Time','Employee','Type','Name','Price (SAR)','Second that day','Logged by'],list.map(x=>[x.date,fmtTime(x.at),x.emp,x.k==='meal'?'Meal':'Drink',x.drink,x.price,x.extra?'Yes':'',x.byName]));
};

/* ---------- spreadsheets ---------- */
function csvDownload(name,head,rows){
  const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  csvText(name,'\ufeff'+[head.map(q).join(','),...rows.map(r=>r.map(q).join(','))].join('\r\n'));
}
function csvText(name,text){
  if(viewAs||!anyDown())return;
  logShare('save',{c:/penalt/.test(name)?'staff':'report',title:name});
  if(window.KQ_SAVE){window.KQ_SAVE(name,text);return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
}
/* ---------- penalties (main user, management, HR) ---------- */
function renderPenalties(){
  const from=$('pFrom').value,to=$('pTo').value,dp=$('pDeptF').value,ty=$('pTypeF').value,q=($('pSearch').value||'').trim().toLowerCase();
  needFrom(from);$('pWin').hidden=!olderBusy();
  const list=allStaff().filter(x=>x.date>=from&&x.date<=to&&(!dp||x.dept===dp)&&(!ty||x.type===ty)&&(!q||String(x.emp||'').toLowerCase().includes(q)));
  const cnt=k=>list.filter(x=>x.type===k).length,ded=sum(list.filter(x=>x.type==='deduct'),x=>x.amount),days=sum(list.filter(x=>x.type==='suspend'),x=>x.days),open=list.filter(x=>!x.hr).length;
  $('pFigs').innerHTML=fig(String(list.length),'الجزاءات · Penalties','','','pen')
    +fig(String(cnt('verbal')+cnt('written')),'تنبيهات وإنذارات · Warnings',`كتابي: ${cnt('written')} · Written: ${cnt('written')}`,'','penw')
    +fig(sar(ded),'الخصومات (ريال) · Deductions (SAR)',`عدد: ${cnt('deduct')} · Count: ${cnt('deduct')}`,ded?'warn':'','pend2')
    +fig(String(days),'أيام الإيقاف · Suspension days','','','pens')
    +fig(String(open),'بانتظار قرار الموارد البشرية · Waiting for HR','',open?'warn':'good','peno');
  const g=new Map();
  list.forEach(x=>{const k=String(x.emp||'').trim().toLowerCase()+'|'+x.dept;let r=g.get(k);if(!r){r={emp:String(x.emp||'').trim(),dept:x.dept,n:0,ded:0,last:''};g.set(k,r)}r.n++;if(x.type==='deduct')r.ded+=num(x.amount)||0;if(x.date>r.last)r.last=x.date});
  const R=[...g.values()].sort((a,b)=>b.n-a.n||b.ded-a.ded);
  $('pTable').innerHTML=R.length?`<table class="tbl sm"><thead><tr><th>الموظف · Employee</th><th>القسم · Department</th><th>العدد · Count</th><th>الخصومات · Deductions</th><th class="w">آخر مرة · Last</th></tr></thead><tbody>${R.map(r=>`<tr><td data-raw>${esc(r.emp)}</td><td>${esc(deptS(r.dept))}</td><td class="n">${r.n}</td><td class="n">${r.ded?esc(sar(r.ded)):'—'}</td><td class="w">${esc(r.last)}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">لا توجد جزاءات في هذه الفترة · No penalties in this period</p>';
  keepTyping('penList',waiting(ready('staff'),list.map(penCard).join(''),'لا يوجد شيء هنا · Nothing here'));
}
$('pCsv').onclick=()=>{
  const from=$('pFrom').value,to=$('pTo').value;
  const list=allStaff().filter(x=>x.date>=from&&x.date<=to).sort((a,b)=>a.at-b.at);
  csvDownload(`kenzo-qaf-penalties-${from}-to-${to}.csv`,['Date','Department','Employee','Record','Penalty or decision','Deduction (SAR)','Suspension days','What happened','Logged by','HR decided by','HR decision'],
    list.map(x=>[x.date,dname(x.dept),x.emp,x.t==='hr'?'HR decision':'Penalty',lab(PEN,x.type),x.amount,x.days,x.what,x.byName,x.hr?(x.hrBy||'Yes'):'',x.hrNote]));
};

/* ---------- messages ---------- */
const mSel=new Set();
const GROUPS=[['all','الكل','Everyone',()=>true],['mgmt','الإدارة','Management',u=>['owner','ceo','opsmgr'].includes(u.role)],['brmgr','مديرو الفروع','Branch managers',u=>u.role==='brmgr'],
  ['brteam','مسؤولو ومشرفو الفروع','Branch officers and supervisors',u=>['brhead','brsup',...CHEFS,...LEGACY_ROLES].includes(u.role)],['cashier','الكاشير والكباتن','Cashiers and captains',u=>['cashier','captain'].includes(u.role)],['crew','الويتر والباريستا والشيف والعمال','Waiters, baristas, chefs, workers',u=>CREW_ROLES.includes(u.role)],
  ['office','المحاسب والمشتريات والمستودع والموارد البشرية','Accountant, procurement, warehouse, HR',u=>['accountant','procurement','whead','maint','hr'].includes(u.role)]];
const ROLE_ORDER=['owner','ceo','opsmgr','brmgr','brhead','brsup',...CHEFS,'cashier','captain',...CREW_ROLES,'accountant','whead','procurement','maint','hr',...LEGACY_ROLES];
/* who I may write to. The main user, the CEO and operations: everyone. HR: management.
   A branch manager or officer: their own branch only, never management; the officer also reaches the branch manager.
   The database rules check the same thing */
function msgPeople(){
  const me1=fbUser&&fbUser.uid;let l;
  if(isMgmt())l=Object.entries(users);
  else if(role==='hr')l=(DIR.mgmt||[]).map(p=>[p.id,{name:p.name,role:p.role}]);
  else if(TASK_DOWN[role]){const may=[...TASK_DOWN[role],...(role==='brhead'?['brmgr']:[])],m=new Map();
    myBranches().forEach(b=>(DIR[b]||[]).filter(p=>may.includes(p.role)).forEach(p=>{const u=m.get(p.id)||{name:p.name,role:p.role,branches:[]};u.branches.push(b);m.set(p.id,u)}));l=[...m]}
  else l=[];
  return l.filter(([id,u])=>id!==me1&&ROLE_ORDER.includes(u.role)).sort((a,b)=>ROLE_ORDER.indexOf(a[1].role)-ROLE_ORDER.indexOf(b[1].role)||DEPTS.findIndex(d=>d.id===a[1].dept)-DEPTS.findIndex(d=>d.id===b[1].dept)||String(a[1].name||'').localeCompare(String(b[1].name||'')));
}
const roleText=u=>{const r=ROLE_L[u.role]||[u.role,u.role];return L(r[0],r[1])+(userBranches(u).length&&u.role!=='head'?' — '+userBranches(u).map(brL).join(L('، ',', ')):u.dept?' — '+deptS(u.dept):'')};
const msgHere=()=>{const b=$('m_br').value;return msgPeople().filter(([,u])=>!b||placesOf(u).includes(b))};
function renderCompose(){
  fillPlace('m_br',placeOpts(msgPeople(),([,u])=>placesOf(u)));
  $('mWho').textContent=isMgmt()?L('اكتب لأي شخص أو مجموعة، مع صورة أو PDF أو رسالة صوتية.','Write to anyone or a group, with a photo, a PDF or a voice note.'):role==='hr'?L('رسائلك من هنا للإدارة فقط.','From here you write to management only.'):L('لموظفي فرعك فقط. الأمور اللي تخص الإدارة سجّلها كملاحظة.','To your branch\'s staff only. Log anything for management as a note.');
  const all=new Map(msgPeople()),ppl=msgHere();$('m_br').closest('div').hidden=$('m_br').options.length<3;
  [...mSel].forEach(id=>{if(!all.has(id))mSel.delete(id)});
  $('m_groups').innerHTML=GROUPS.filter(g=>g[0]==='all'?ppl.length:ppl.some(([,u])=>g[3](u))).map(g=>`<button type="button" class="chip" data-grp="${g[0]}">${g[1]} · ${g[2]}</button>`).join('')+(mSel.size?'<button type="button" class="chip" data-grp="none">مسح · Clear</button>':'');
  $('m_people').innerHTML=ppl.length?ppl.map(([id,u])=>`<label class="pick" data-raw><input type="checkbox" value="${esc(id)}"${mSel.has(id)?' checked':''}><span><b>${esc(u.name||u.email||'')}</b><small>${esc(roleText(u))}</small></span></label>`).join('')
    :`<div class="empty" data-raw>${esc(L('لا يوجد أحد في الفريق بعد','Nobody in the team yet'))}</div>`;
  $('m_count').textContent=L(`المختارون: ${mSel.size}`,`${mSel.size} chosen`);
  drawPicked('m_picked',[...mSel].filter(id=>!ppl.some(p=>p[0]===id)).map(id=>all.get(id).name||all.get(id).email||''));
}
$('m_br').addEventListener('change',renderCompose);
$('m_groups').addEventListener('click',e=>{const c=e.target.closest('[data-grp]');if(!c)return;const g=GROUPS.find(x=>x[0]===c.dataset.grp);
  if(c.dataset.grp==='none')mSel.clear();else msgHere().forEach(([id,u])=>{if(g[3](u))mSel.add(id)});renderCompose()});
$('m_people').addEventListener('change',e=>{const i=e.target.closest('input');if(!i)return;if(i.checked)mSel.add(i.value);else mSel.delete(i.value);$('m_count').textContent=L(`المختارون: ${mSel.size}`,`${mSel.size} chosen`)});
$('fm').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!canSend()||!fs)return;
  if(mRec.busy()){say('mMsg','أوقف التسجيل أولاً · Stop the recording first',1);return}
  const all=new Map(msgPeople()),to=[...mSel].filter(id=>all.has(id));
  if(!to.length){say('mMsg','اختر من ترسل له · Choose who to send it to',1);return}
  if(!val('m_text')&&!mPick.items.length&&!mRec.clips.length){say('mMsg','اكتب رسالة أو أرفق ملفاً · Write a message or attach a file',1);return}
  const btn=$('mBtn');btn.disabled=true;say('mMsg','جاري الإرسال… · Sending…');
  try{
    const ref=fs.collection('messages').doc(),base=`messages/${ref.id}/files`;
    const fr=await saveFiles(base,mPick.items);
    for(const c of mRec.clips){try{const f=fs.collection(base).doc();if(await save(f,{data:c.data,kind:'audio',name:'voice',secs:c.secs,uid:fbUser.uid,at:Date.now()})==='queued')fr.queued=true;fr.files.push({id:f.id,kind:'audio',name:'voice',secs:c.secs});fileCache[base+'/'+f.id]=c.data}catch(err){fr.lost++}}
    const toNames={},at=Date.now(),text=val('m_text');to.forEach(id=>{toNames[id]=all.get(id).name||all.get(id).email||''});
    /* the message for whoever sent it, and a copy in each person's inbox. Outside management each copy goes on its own, since the rules look up every person */
    const head={mo:bizDate().slice(0,7),from:fbUser.uid,fromName:myName(),to,toNames,text,files:fr.files,at,readBy:{},pushed:false},copy={mid:ref.id,from:fbUser.uid,fromName:myName(),text,files:fr.files,at,read:false,readAt:null},box=id=>fs.doc(`users/${id}/inbox/${ref.id}`);let r;
    if(isMgmt()){const b=fs.batch();b.set(ref,head);to.forEach(id=>b.set(box(id),copy));r=await commit(b)}
    else{r=await save(ref,head);const q=await Promise.all(to.map(id=>save(box(id),copy)));if(q.includes('queued'))r='queued'}
    $('m_text').value='';mPick.clear();mRec.clear();mSel.clear();renderCompose();const okS=r!=='queued'&&!fr.queued&&!fr.lost&&!fr.big;
    say('mMsg',r==='queued'||fr.queued?QUEUED:fr.lost||fr.big?'أُرسلت الرسالة بدون بعض المرفقات · Sent without some attachments':'تم إرسال الرسالة ✓ · Message sent',!!(fr.lost||fr.big));
    if(okS){mTab='out';say('mMsg','');renderMessages();scrollTo({top:0});note(L('تم إرسال الرسالة ✓','Message sent ✓'),1)}
  }catch(err){say('mMsg',errText(err),1)}finally{btn.disabled=false}
});
function commit(b){
  const p=b.commit();p.catch(err=>{if(err&&err.code==='permission-denied')note(errText(err))});
  return Promise.race([p.then(()=>'ok'),new Promise(r=>setTimeout(()=>r('queued'),6000))]);
}
/* names left open stay open when someone else reads the message */
const msgOpen=new Set();
$('msgList').addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.mw&&d.isConnected)msgOpen[d.open?'add':'delete'](d.dataset.mw)},true);
function msgCard(m,mode){
  const base=`messages/${mode==='sent'?m.id:m.mid}/files`,ids=m.to||[],read=ids.filter(id=>m.readBy&&m.readBy[id]);
  const unread=mode==='in'&&!m.read;
  const head=mode==='sent'?`<div class="meta">${esc(fmtDay(m.at))}</div>`
    :`<div class="meta">${esc(m.fromName||'')} · ${esc(fmtDay(m.at))}</div>`;
  /* "Read by 2 of 3" opens the names: ✓✓ and the time for whoever opened it, ✓ for the others */
  const who=[...read].sort((a,b)=>m.readBy[a]-m.readBy[b]).concat(ids.filter(id=>!read.includes(id)));
  const st=mode==='sent'?`<details class="msgw" data-mw="${esc(m.id)}"${msgOpen.has(m.id)?' open':''}><summary><span class="tag ${read.length===ids.length?'ok':'a'}">قرأها ${read.length} من ${ids.length} · Read by ${read.length} of ${ids.length}</span><i class="nar" aria-hidden="true"></i></summary><ul class="seenl" data-raw>${who.map(id=>{const v=read.includes(id);return `<li>${ticks(v)}<b>${esc((m.toNames&&m.toNames[id])||'—')}</b><span class="muted">${esc(v?fmtDay(m.readBy[id]):L('لم يفتحها بعد','Not opened yet'))}</span></li>`}).join('')}</ul></details>`:'';
  return `<article class="iss msgc${unread?' unread':''}" data-mid="${esc(m.id)}">${mode==='in'&&unread?'<div class="top"><span class="tag n">جديدة · New</span></div>':''}${head}${m.text?`<p class="txt">${esc(m.text)}</p>`:''}${filesHTML(m.files,base)}${st}</article>`;
}
let marking=false;
async function markRead(){
  if(marking||!fbUser||viewAs||document.hidden||current!=='messages'||(canSend()&&mTab!=='in'))return;
  const un=myInbox().filter(m=>!m.read);if(!un.length)return;
  marking=true;
  try{for(const m of un){const t=Date.now();
    try{await fs.doc(`users/${fbUser.uid}/inbox/${m.id}`).update({read:true,readAt:t})}catch(err){continue}
    /* the read receipt the sender sees */
    if(m.mid)fs.doc('messages/'+m.mid).update({['readBy.'+fbUser.uid]:t}).catch(()=>{})}}finally{marking=false}
}
/* whoever may send: what came, what was sent, and a new message each have a tab */
let mTab='in';
$('mTabs').addEventListener('click',e=>{const b=e.target.closest('[data-mt]');if(!b)return;mTab=b.dataset.mt;renderMessages();hydratePhotos();hydrateFiles()});
function renderMessages(){
  const owner=canSend(),T=owner?mTab:'';
  $('mTabs').hidden=!owner;if(owner)$('mTabs').innerHTML=[['in',L('وصلتني','Received'),unreadCount()+sharedNew()],['out',L('أرسلتها','Sent'),msgs.length],['new',L('+ رسالة جديدة','+ New message'),0]].map(t=>`<button type="button" class="ntab" data-mt="${t[0]}" aria-pressed="${t[0]===mTab}">${esc(t[1])}${t[2]?`<b>${t[2]}</b>`:''}</button>`).join('');
  $('mCompose').hidden=T!=='new';$('msgTitle').hidden=owner;$('msgList').hidden=owner&&T!=='out';
  {const l=sharedList();$('shBox').hidden=!l.length||(owner&&T!=='in');keepTyping('shIn',l.slice(0,60).map(x=>itemRow(x,!viewAs&&!(x.seen||{})[fbUser.uid]?`<span class="tag n">${esc(L('جديدة','New'))}</span> `:'')).join(''))}
  if(owner)renderCompose();
  if(viewAs){$('msgInT').hidden=$('msgIn').hidden=true;$('msgTitle').textContent='';$('msgList').innerHTML=`<div class="empty">${esc(L('رسائل هذا الشخص خاصة ولا تظهر هنا','This person\'s messages are private and are not shown here'))}</div>`;return}
  const inb=myInbox();
  $('msgInT').hidden=true;$('msgIn').hidden=T!=='in';
  if(owner)keepTyping('msgIn',waiting(inReady,inb.map(inboxCard).join(''),'لا توجد رسائل · No messages'));
  $('msgTitle').innerHTML='رسائلك: من الإدارة، أسئلة وأجوبة <span class="en">Your messages: from management, questions and answers</span>';
  if(owner)$('msgList').innerHTML=waiting(msgReady,msgs.map(m=>msgCard(m,'sent')).join(''),'لم ترسل أي رسالة بعد · No messages sent yet');
  else keepTyping('msgList',waiting(inReady,inb.map(inboxCard).join(''),'لا توجد رسائل · No messages'));
  setTimeout(markRead,1500);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)markRead()});

/* ---------- riyal sign, logos and PDF files ---------- */
/* ---------- the Saudi riyal sign (open font licence, from the official symbol) ---------- */
const SARI='<svg class="sar" viewBox="0 0 1256 1256" aria-label="ريال" role="img"><path fill="currentColor" d="M750,1119 C730,1163,716,1211,711,1262 L1136,1172 C1156,1127,1169,1079,1174,1028 Z M1136,901 C1156,857,1169,809,1174,758 L843,828 L843,693 L1136,631 C1156,587,1169,538,1174,488 L843,558 L843,72 C793,100,748,138,711,183 L711,586 L579,614 L579,6 C528,34,483,72,447,117 L447,642 L151,705 C131,750,117,798,112,849 L447,777 L447,948 L88,1024 C68,1068,55,1117,50,1167 L425,1088 C456,1081,482,1063,499,1038 L568,936 C575,926,579,913,579,899 L579,749 L711,721 L711,992 Z"/></svg>';
const riyal=v=>`<span class="mny" dir="ltr">${esc(sar(num(v)))} ${SARI}</span>`;

/* ---------- logos of the payment methods and delivery apps: uploaded once, kept in config/logos ----------
   Until then a plain icon shows with the name. */
const LOGO_KEYS=PAY.map(p=>p[0]);
let LOGOS={};
/* the delivery apps each branch works with. Qaf has none until the main user switches one on */
let APPCFG={};
const appsOf=b=>Array.isArray(APPCFG[b])?APPCFG[b]:(BRANCHES.find(x=>x.id===b)||{}).brand==='QAF'||(BRANCHES.find(x=>x.id===b)||{}).type==='cafe'||isStock(b)?[]:APPS.map(a=>a[0]);
function drawApps(){
  const on=appsOf(deptOf($('c_dept').value).b);let cut=false;
  APPS.forEach(a=>{const i=$('c_'+a[0]),show=on.includes(a[0]);i.closest('div').hidden=!show;if(!show&&i.value){i.value='';cut=true}});
  $('c_appsH').hidden=$('c_appsG').hidden=$('c_Cbox').hidden=!on.length;if(cut)calcCash();drawCStep();
  const c=appsOf(deptOf($('i_dept').value).b),s=$('i_ch'),k=c.join();if(s.dataset.k!==k){s.dataset.k=k;const v=s.value;s.innerHTML=opts(CHANNELS.filter(x=>!APPS.some(a=>a[0]===x[0])||c.includes(x[0])),'',CHOOSE);langify(s);if([...s.options].some(o=>o.value===v))s.value=v}
}
['c_dept','i_dept'].forEach(i=>$(i).addEventListener('change',drawApps));
/* cash of the branches this person works in, like the list of receivers */
function depMine(){const p={role,b:(me&&me.branch)||(me&&me.dept?deptOf(me.dept).b:'')||'',...(((me&&me.branches)||[]).length?{bs:me.branches}:{})};return SALES_DEPTS.filter(d=>officeCash(p)||inPlace(p,deptOf(d).b))}
function renderAppsBox(){
  const box=$('appsBox');box.hidden=!isMgmt();if(!isMgmt())return;
  const k=JSON.stringify(APPCFG)+LANG+role;if(box.dataset.k===k)return;box.dataset.k=k;
  $('appsRows').innerHTML=BRANCHES.filter(b=>!b.off&&salesDeptsOf(b.id).length).map(b=>`<div class="apr"><b>${esc(brL(b.id))}</b>${!editPlaces()?`<p class="txt">${esc(APPS.filter(a=>appsOf(b.id).includes(a[0])).map(a=>L(a[1],a[2])).join(L('، ',', '))||L('لا يوجد','None'))}</p>`:`<div class="checks">${APPS.map(a=>`<label class="check"><input type="checkbox" data-ab="${b.id}" value="${a[0]}"${appsOf(b.id).includes(a[0])?' checked':''}><span>${esc(L(a[1],a[2]))}</span></label>`).join('')}</div>`}</div>`).join('');
}
$('appsSave').onclick=async()=>{
  if(role!=='owner')return;const h=Object.assign({},APPCFG);BRANCHES.filter(b=>!b.off&&salesDeptsOf(b.id).length).forEach(b=>{h[b.id]=[...document.querySelectorAll(`[data-ab="${b.id}"]:checked`)].map(i=>i.value)});
  $('appsSave').disabled=true;try{await fs.doc('config/apps').set(h);say('appsMsg',L('تم الحفظ ✓ التقارير القديمة لم تتغير','Saved ✓ Old reports have not changed'))}catch(err){say('appsMsg',errText(err),1)}finally{$('appsSave').disabled=false}
};
const GEN_ICON={
  cash:'<svg viewBox="0 0 24 24" class="gico"><rect x="2" y="6" width="20" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  card:'<svg viewBox="0 0 24 24" class="gico"><rect x="2" y="5" width="20" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2 10h20" stroke="currentColor" stroke-width="2.4"/></svg>',
  app:'<svg viewBox="0 0 24 24" class="gico"><rect x="6" y="2" width="12" height="20" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="18" r="1.2" fill="currentColor"/></svg>'};
const payIcon=k=>LOGOS[k]&&/^data:image\//.test(LOGOS[k])?`<img class="plogo" src="${esc(LOGOS[k])}" alt="">`:GEN_ICON[k==='cash'?'cash':['mada','visa','mc'].includes(k)?'card':'app'];
function drawLogos(){
  LOGO_KEYS.forEach(k=>{const lb=document.querySelector(`label[for="c_${k}"]`);if(!lb)return;
    let s=lb.querySelector('.picon');if(!s){s=document.createElement('span');s.className='picon';s.dataset.raw='';lb.prepend(s)}s.innerHTML=payIcon(k)});
  if(current==='places')renderAppsBox()
}
/* the list of branches changed: load again with it. At once when the app has just opened or is out of sight; otherwise a bar, so nothing being written is lost */
let plNew=null;
const plBusy=()=>[...PICKERS.values()].some(p=>p.items.length)||[iRec,qRec].some(v=>v.busy()||v.clips.length)||pdfBusy||!!document.querySelector('.send .btn:disabled,.send2 .btn:disabled,#qBtn:disabled,#qNow:disabled,[data-itdo]:disabled');
function loadPlaces(){try{localStorage.setItem('kq-places',plNew);sessionStorage.setItem('kq-pl-try',plNew);if(localStorage.getItem('kq-places')===plNew)location.reload()}catch(err){}}
function subPlaces(){dataSubs.push(fs.doc('config/places').onSnapshot(META,s=>{
  if(s.metadata.fromCache&&!s.exists)return;
  if(role==='owner'&&!viewAs&&s.exists&&!s.metadata.fromCache&&!s.data().qafB)fs.doc('config/places').set({qafB:(s.data().branches||[]).filter(b=>b.brand==='QAF').map(b=>b.id)},{merge:true}).catch(()=>{});
  const k=plKey(s.exists?s.data():null);
  if(k===plKey(PLACES)){plNew=null;try{sessionStorage.removeItem('kq-pl-try')}catch(err){}$('plBar').hidden=true;return}
  let tried='';try{tried=sessionStorage.getItem('kq-pl-try')||''}catch(err){}
  if(tried===k)return;plNew=k;
  if(!plBusy()&&(performance.now()<15000||document.hidden))loadPlaces();else $('plBar').hidden=false;
},()=>{}))}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&plNew&&!plBusy())loadPlaces()});
function subLogos(){if(fs&&fbUser){subPlaces();subRepX()}if(fs&&fbUser)dataSubs.push(fs.doc('config/apps').onSnapshot(s=>{APPCFG=s.exists?s.data():{};drawApps();if(current==='places')renderAppsBox()},()=>{}));if(fs&&fbUser)dataSubs.push(fs.doc('config/hours').onSnapshot(s=>{HOURS=s.exists?s.data():{};if(role&&current)route()},()=>{}));if(fs&&fbUser)dataSubs.push(fs.doc('config/logos').onSnapshot(s=>{LOGOS=s.exists?s.data():{};drawLogos()},()=>{}))}
/* ---------- PDF files: the page is drawn as pictures on A4 pages, so Arabic shows exactly as on screen ---------- */
const PDF_LIBS=['https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js','https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js'];
const loadScript=u=>new Promise((ok,no)=>{if(document.querySelector(`script[data-src="${u}"]`)){const s=document.querySelector(`script[data-src="${u}"]`);if(s.dataset.ok)ok();else{s.addEventListener('load',ok);s.addEventListener('error',no)}return}
  const s=document.createElement('script');s.src=u;s.dataset.src=u;s.onload=()=>{s.dataset.ok='1';ok()};s.onerror=()=>{s.remove();no(new Error('load'))};document.head.appendChild(s)});
let pdfBusy=false;
/* who took what out of the app: written once and never changed; management reads it */
function logShare(how,m){
  if(viewAs||!fs||!fbUser||!m)return;
  fs.collection('shares').doc().set({uid:fbUser.uid,byName:myName().slice(0,80),byRole:role,at:Date.now(),how,c:m.c||'report',d:m.d||'',ref:m.ref||'',title:String(m.title||'').slice(0,160)})
    .catch(err=>{if(err&&err.code==='permission-denied')note(errText(err))});
}
/* an item can leave the app by whoever sent it or reads all of its kind; a penalty never */
const canSave=x=>!viewAs&&canDown(itemCol(x))&&(isMineX(x)||readsAllX(x)||canMaint(x)||(x.t==='hand'&&(isMgmt()||isAcc()||x.recvUid===(fbUser&&fbUser.uid)))||(x._c==='fin'&&(isMgmt()||isAcc()))||(itemCol(x)==='staff'&&(isMgmt()||isHR())));
const canShare=x=>canSave(x)&&itemCol(x)!=='staff';
/* where it belongs, in words: cash given or deposited belongs to a branch, not to a section of it */
const isCashMove=x=>['dep','hand'].includes(x.t),whereS=x=>isCashMove(x)?brL(deptOf(itemDept(x)).b):deptS(itemDept(x)),whereLong=x=>isCashMove(x)?whereS(x):deptL(itemDept(x));
const itemMeta=x=>({c:itemCol(x),d:itemDept(x)||'',ref:x.id,title:[itemCol(x)==='fin'?lab(XT_ALL,x.t):itemTitle(x),x.no&&x.t!=='buy'?x.no:'',itemDept(x)?whereS(x):x.branch?brL(x.branch):'',x.date].filter(Boolean).join(' · ')});
async function fileText(p){
  if(fileCache[p])return fileCache[p];
  const s=await fs.doc(p).get();if(!s.exists)return '';let d=s.data().data||'';
  for(let n=1;n<(s.data().parts||1);n++)d+=(await fs.doc(p+'~'+n).get()).data().data;
  return fileCache[p]=d;
}
/* one note, report, bill, deposit or handover on paper. "out" is the copy that leaves the app: no names of staff involved */
async function itemPaper(x,out){
  if(x.t==='cash')return closingHTML(x)+await paperFiles(x);
  const c=itemCol(x),R=[],P=(a,e,v)=>{if(v!=null&&v!=='')R.push([esc(L(a,e)),esc(String(v))])};
  let h=pH(c==='fin'?lab(XT_ALL,x.t):itemTitle(x),[itemDept(x)?whereLong(x):x.branch?brL(x.branch):'',x.date].filter(Boolean).join(' · ')),after='';
  const B=(a,e,v)=>{if(v)after+=`<h4>${esc(L(a,e))}</h4><p class="blk box">${esc(v)}</p>`};
  if(['inc','quick','rep'].includes(x.t)){
    P('رقم الملاحظة','Note number',x.no);P('سجّلها','Logged by',x.byName);P('الوقت','Time',fmtDay(x.at));
    if(x.t==='inc'){
      P('التصنيف','Category',lab(KG,kgOf(x.kind)));if(x.gc||x.kind==='complaint')P('الضيف اشتكى','The guest complained',L('نعم','Yes'));
      P('الحالة','Status',x.status==='done'?L('تمت المراجعة','Reviewed'):isMt(x)?lab(STAGES,stageOf(x)):L('بانتظار المراجعة','To review'));P('الأهمية','Urgency',lab(URG,x.urg||'med'));if(x.allergy)P('حساسية','Allergy',L('نعم','Yes'));
      P('الطبق','Plate',x.item);P('رقم الطلب','Order',x.order);P('الطاولة','Table',x.table);P('طلب الضيف','Guest asked',x.asked);P('ما خرج','What was sent',x.sent);if(x.action)P('الإجراء','Action',lab(ACTIONS,x.action));if(num(x.value))P('الخسارة (ريال)','Lost (SAR)',sar(x.value));
      if(!out)P('الموظف المعني','Staff involved',x.staff);if(x.dev)P('الجهاز','Device',[x.devName,x.dev].filter(Boolean).join(' · '));if(x.mcost!=null)P('تكلفة الصيانة (ريال)','Repair cost (SAR)',sar(x.mcost));P('فاتورة الصيانة','Repair bill',x.mbill);
      B('ماذا حدث','What happened',x.detail);B('ما تم عمله','What was done',x.solution);B('السبب','Root cause',x.cause);B('لمنع تكراره','To stop it happening again',x.prevent);
      if((x.mlog||[]).length)after+=`<h4>${esc(L('متابعة الصيانة','Maintenance follow-up'))}</h4>`+pTable([L('الوقت','Time'),L('المرحلة','Stage'),L('التفاصيل','Details')],x.mlog.map(m=>[esc(fmtDay(m.at)),esc(lab(STAGES,m.st)),esc([m.text,m.part?L('رقم القطعة: ','Part number: ')+m.part:''].filter(Boolean).join(' · '))]));
    }else if(x.t==='quick')B('الملاحظة','Note',x.memo);
    else{const o=x.ops||{};OPS.forEach(k=>{if(o[k[0]]!=null&&o[k[0]]!=='')P(k[1],k[2],o[k[0]])});if(x.none)P('المشاكل','Problems',L('بدون مشاكل','None'));xqRows(x).forEach(q=>P(q[0],q[0],q[1]));
      if((x.waste||[]).length)after+=`<h4>${esc(L('الهدر','Waste'))}</h4>`+pTable([L('الصنف','Item'),L('الكمية','Qty'),L('السبب','Reason'),L('القيمة','Value')],x.waste.map(w=>[esc(w.item),esc([w.qty,w.unit].filter(v=>v!=null).join(' ')),esc(lab(WASTE_R,w.reason)),w.value!=null?riyal(w.value):'—']));
      if(x.fs)after+=`<h4>${esc(L('سلامة الغذاء','Food safety'))}</h4>`+pTable([L('الفحص','Check'),''],FS_CHECKS.map(f=>[esc(L(f[1],f[2])),x.fs[f[0]]?'✓':'✗']));
      B('أصناف قاربت على النفاد','Running low',x.low);B('ملاحظات','Notes',x.notes);if(!out)B('احتياج تدريب','Training needs',x.train)}
  }else{
    /* money items: the same table as on the screen */
    const t=document.createElement('div');t.innerHTML=x.t==='hand'?handCard(x):c==='fin'?finCard(x):detailHTML(x);langify(t);t.querySelectorAll('.tag.n').forEach(n=>n.remove());if(x.t==='hand')R.push([esc(L('المبلغ المسلَّم','Amount handed over')),riyal(x.gave)],[esc(L('الحالة','Status')),handState(x)]);
    const rowsT=[...t.querySelectorAll('table.dtl tr,table.tbl tr')];rowsT.forEach(r=>{const d=r.children;if(d.length>1)R.push([d[0].innerHTML,[...d].slice(1).map(v=>v.innerHTML).join(' · ')])});
    if(!rowsT.length)after+=`<div class="blk">${[...t.querySelectorAll('.kv>div,p')].map(n=>`<p>${n.innerHTML}</p>`).join('')}</div>`;
  }
  h+=`<table class="pt">${R.map(r=>`<tr><td>${r[0]}</td><td><b>${r[1]}</b></td></tr>`).join('')}</table>`+after;
  (x.adds||[]).forEach(a=>{h+=`<p class="blk"><b>${esc(L('أضيف لاحقاً','Added later'))} (${esc(fmtDay(a.at))}):</b> ${esc(a.text)}</p>`});
  return h+await paperFiles(x);
}
async function paperFiles(x){
  const c=itemCol(x);
  const base=c==='fin'?`fin/${x.id}/files/`:filesBase(x)+'/',im=[],rest=[];
  for(const p of x.photos||[])im.push(`depts/${itemDept(x)}/photos/${p}`);
  (x.files||[]).forEach(f=>f.kind==='img'?im.push(base+f.id):rest.push(f));
  let h='',miss=0;
  for(const p of im){let d='';try{d=await fileText(p)}catch(err){}if(/^data:image\//.test(d))h+=`<div class="blk pimg"><img src="${esc(d)}" alt=""></div>`;else miss++}
  if(h)h=`<h4>${esc(L('الصور','Photos'))}</h4>`+h;
  const other=rest.length+(x.voice||[]).length;
  if(other)h+=`<p class="blk">📎 ${esc(L(`مرفقات في التطبيق فقط (PDF أو صوت): ${other}`,`Attachments only in the app (PDF or voice): ${other}`))}</p>`;
  if(miss)h+=`<p class="blk">${esc(L(`صور لم تُحمّل: ${miss}`,`Photos that did not load: ${miss}`))}</p>`;
  return h;
}
const shareText=x=>[itemMeta(x).title,...snapLines(Object.assign({},x,{staff:''})).slice(2).map(([a,b])=>a+': '+b),x.detail||x.memo||x.note||x.notes||'',x.status==='done'&&x.solution?L('ما تم عمله','What was done')+': '+x.solution:''].filter(Boolean).join('\n').slice(0,1500);
function reviewHTML(x){
  if(x.t!=='rep'||itemCol(x)!=='notes'||(!x.chk&&!canReview(x)))return '';
  return `<div class="sec" data-raw>${x.chk?`<div class="chkbar">✅ ${esc(L('تمت المراجعة','Reviewed'))}<small>${esc([x.chkBy,x.chkAt?fmtDay(x.chkAt):''].filter(Boolean).join(' · '))}</small></div>`:''}${canReview(x)?`<button class="btn ${x.chk?'ghost small':''}" type="button" data-itdo="chk">${esc(x.chk?L('إلغاء المراجعة','Undo the review'):L('سجّلها كمُراجعة','Mark as reviewed'))}</button>${itMsgHTML('chk')}`:''}</div>`;
}
function takeHTML(x){
  if(!canSave(x)||x.void)return '';
  const B=(k,ic,ar,en)=>`<button class="icb ${k}" type="button" data-take="${k}" aria-label="${esc(L(ar,en))}" title="${esc(L(ar,en))}">${icon(ic)}</button>`;
  return B('save','down','تنزيل PDF','Download as PDF')+(canShare(x)?B('share','chat','مشاركة بالواتساب','Share on WhatsApp'):'');
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-take]');if(!b||b.disabled)return;const x=findItem(openRef);if(!x||!canSave(x))return;
  const sh=b.dataset.take==='share';if(sh&&!canShare(x))return;
  const old=b.textContent;b.disabled=true;b.textContent=L('جاري تجهيز الملف…','Making the file…');
  try{const m=itemMeta(x),html=await itemPaper(x,sh);
    await makePDF(html,pdfName(m.title.split(' · ')[0],x.date,String(x.id).slice(-4)),null,Object.assign(m,sh?{share:true,text:shareText(x)}:{noshare:true}))}
  finally{b.disabled=false;b.textContent=old}
});
/* ---------- the weekly summary: what repeats, the best branch, the one that needs help ----------
   A score out of 5 from four things people can check.
   A branch with too few reports gets no score, so sending little is never better than sending bad news. */
const WK={days:5,orders:100,compl:.35,rep:.25,fix:.25,cash:.15};
let wkBack=0;
const wkRange=b=>weekRange(addDays(bizDate(),-1-7*b));
function weekScore(b,from,to){
  const x=weekData(b,from,to),days=[];for(let d=from;d<=to;d=addDays(d,1))days.push(d);
  const closed=days.filter(d=>x.cash.some(c=>c.date===d)).length,orders=sum(x.cash,c=>c.orders),sales=sum(x.cash,cashSales);
  /* a complaint may be both a note and a number in the closing: each day counts the larger of the two */
  /* the number of orders is optional: complaints are compared only with days that have it */
  const compl=sum(days.filter(d=>x.cash.some(c=>c.date===d&&num(c.orders))),d=>Math.max(x.inc.filter(i=>i.date===d&&isCompl(i)).length,sum(x.cash.filter(c=>c.date===d),c=>num((c.ops||{}).compl)||0)));
  const kit=DEPTS.filter(d=>d.b===b&&!d.sales&&!d.off&&!['housing','warehouse'].includes(d.cat)).map(d=>d.id),sent=closed+sum(kit,k=>days.filter(d=>x.reps.some(r=>r.dept===k&&r.date===d)).length),due=7*(1+kit.length);
  /* problems get two days before they count as not solved */
  const isFixed=i=>i.status==='done'||i.mst==='fixed',due2=x.inc.filter(i=>isFixed(i)||Date.now()-(i.at||0)>2*864e5),fixed=due2.filter(isFixed).length;
  const short=-sum(x.cash,c=>Math.min(0,num(c.diff)||0)),rate=orders?compl/orders*100:null,C=v=>Math.max(0,Math.min(5,v));
  const parts=[
    {k:'compl',w:WK.compl,v:rate==null?null:C(5-rate*2.5),t:L('شكاوى الضيوف','Guest complaints'),n:rate==null?'—':L(`${rate.toFixed(1)} لكل 100 طلب (${compl} شكوى)`,`${rate.toFixed(1)} per 100 orders (${compl})`),h:L('راجعوا شكاوى الأسبوع مع الفريق','Go through the week\'s complaints with the team')},
    {k:'rep',w:WK.rep,v:C(sent/due*5),t:L('إرسال التقارير','Reports sent'),n:L(`${sent} من ${due}`,`${sent} of ${due}`),h:L('ذكّروا الفريق بإرسال التقارير كل يوم','Remind the team to send the reports every day')},
    {k:'fix',w:WK.fix,v:due2.length?C(fixed/due2.length*5):null,t:L('حل المشاكل','Problems solved'),n:due2.length?L(`${fixed} من ${due2.length}`,`${fixed} of ${due2.length}`):L('لا توجد مشاكل','no problems'),h:L('فيه مشاكل مفتوحة تحتاج متابعة','Open problems need following up')},
    {k:'cash',w:WK.cash,v:sales?C(5-short/sales*1000):null,t:L('عجز الكاش','Cash shortage'),n:short?riyal(short):L('لا يوجد عجز','none'),h:L('راجعوا عجز الكاش مع الكاشير','Go through the cash shortages with the cashiers')}];
  const enough=closed>=WK.days&&orders>=WK.orders,use=parts.filter(p=>p.v!=null),W=sum(use,p=>p.w);
  const score=enough&&W?Math.round(sum(use,p=>p.v*p.w)/W*10)/10:null;
  return {b,x,closed,orders,compl,rate,parts,enough,score,weak:use.slice().sort((a,c)=>(5-c.v)*c.w-(5-a.v)*a.w)[0]};
}
function weekTop(inc){
  const g={};inc.forEach(i=>{(g[i.kind]=g[i.kind]||[]).push(i)});
  return Object.entries(g).filter(([,l])=>l.length>1).map(([k,l])=>{const it={},br={};l.forEach(i=>{if(i.item){const n=norm(i.item);(it[n]=it[n]||{n:0,t:i.item}).n++}const b=deptOf(i.dept).b;br[b]=(br[b]||0)+1});
    return {k,l,item:Object.values(it).filter(v=>v.n>1).sort((a,b)=>b.n-a.n)[0],br:Object.entries(br).sort((a,b)=>b[1]-a[1]),lost:sum(l,i=>i.value)}}).sort((a,b)=>b.l.length-a.l.length||b.lost-a.lost).slice(0,3);
}
function weekSummary(from,to){
  const ids=BRANCHES.filter(b=>!b.off&&salesDeptsOf(b.id).length).map(b=>b.id),now=ids.map(b=>weekScore(b,from,to)),was=Object.fromEntries(ids.map(b=>[b,weekScore(b,addDays(from,-7),addDays(to,-7)).score]));
  const ok=now.filter(s=>s.score!=null).sort((a,b)=>b.score-a.score),best=ok.length>1&&ok[0].score>ok[1].score?ok[0]:null,last=ok[ok.length-1],help=ok.length>1&&last.score<4&&ok[0].score-last.score>=.3?last:null;
  return {now:[...ok,...now.filter(s=>s.score==null)],was,best,help,scored:ok.length,top:weekTop(weekData('',from,to).inc)};
}
function weekSumHTML(from,to,pdf){
  const s=weekSummary(from,to),big=v=>`<span class="wks">${v.toFixed(1)} <small>${esc(L('من 5','of 5'))}</small></span>`;
  let h=pdf?pH(L('الملخص الأسبوعي','Weekly summary'),`${from} → ${to}`):'';
  h+=`<h3 class="h">${esc(L('أكثر المشاكل تكراراً','Problems that repeated most'))}</h3>`;
  h+=s.top.length?s.top.map((t,i)=>`<div class="wkc blk"><div class="wkh"><h3>${i+1}. ${esc(lab(KINDS,t.k))}</h3><b>${esc(L(t.l.length===2?'مرتين':t.l.length>10?`${t.l.length} مرة`:`${t.l.length} مرات`,`${t.l.length} times`))}</b></div>
      <p>${esc(t.br.map(([b,n])=>`${brL(b)}: ${n}`).join(' · '))}</p>${t.item?`<p>${esc(L('الأكثر','Most'))}: <b>${esc(t.item.t)}</b> ×${t.item.n}</p>`:''}${t.lost?`<p>${esc(L('الخسارة','Lost'))}: ${riyal(t.lost)}</p>`:''}
      ${pdf?'':`<details class="more"><summary>${esc(L('عرض الملاحظات','Show the notes'))}</summary>${t.l.slice().sort(sortInc).slice(0,20).map(x=>itemRow(x)).join('')}</details>`}</div>`).join(''):`<div class="empty">${esc(L('لم تتكرر أي مشكلة هذا الأسبوع ✓','No problem repeated this week ✓'))}</div>`;
  h+=`<h3 class="h">${esc(L('الفروع','Branches'))}</h3>`;
  if(s.best)h+=`<div class="wkc best blk"><div class="wkh"><h3>🏆 ${esc(L('أفضل فرع','Best branch'))}: ${esc(brL(s.best.b))}</h3>${big(s.best.score)}</div></div>`;
  if(s.help)h+=`<div class="wkc help blk"><div class="wkh"><h3>🤝 ${esc(L('يحتاج مساعدة','Needs help'))}: ${esc(brL(s.help.b))}</h3>${big(s.help.score)}</div><p>${esc(s.help.weak.t)}: ${/^</.test(s.help.weak.n)?s.help.weak.n:esc(s.help.weak.n)}</p><p><b>${esc(s.help.weak.h)}</b></p></div>`;
  if(!s.best&&!s.help)h+=`<p class="hint">${esc(s.scored>1?L('الفروع متقاربة هذا الأسبوع.','The branches are close this week.'):L('لا توجد مقارنة: نحتاج فرعين على الأقل بتقارير كافية.','No comparison: at least two branches need enough reports.'))}</p>`;
  h+=s.now.map(v=>{const p=s.was[v.b],d=v.score!=null&&p!=null?Math.round((v.score-p)*10)/10:null;
    return `<div class="wkc blk" data-wk="${esc(v.b)}"><div class="wkh"><h3>${esc(brL(v.b))}</h3>${v.score!=null?big(v.score):`<span class="tag a">${esc(L('بدون تقييم','No score'))}</span>`}</div>
      ${v.score==null?`<p>${esc(v.closed<WK.days?L(`التقارير لا تكفي: تقفيل ${v.closed} من 7 أيام (نحتاج ${WK.days}).`,`Not enough reports: closings for ${v.closed} of 7 days (${WK.days} needed).`):L(`الطلبات المسجّلة قليلة: ${v.orders} (نحتاج ${WK.orders}). اكتبوا عدد الطلبات في التقفيل.`,`Too few orders recorded: ${v.orders} (${WK.orders} needed). Write the number of orders in the closing.`))}</p>`
        :`${d!=null?`<p class="muted">${esc(d>0?L(`▲ أعلى من الأسبوع السابق بـ ${d}`,`▲ ${d} up on the week before`):d<0?L(`▼ أقل من الأسبوع السابق بـ ${-d}`,`▼ ${-d} down on the week before`):L('مثل الأسبوع السابق','Same as the week before'))}</p>`:''}${v.parts.map(q=>`<div class="wkb${q.v!=null&&q.v<3?' low':''}"><span>${esc(q.t)}</span><b>${/^</.test(q.n)?q.n:esc(q.n)}</b>${q.v!=null?`<i style="--w:${Math.round(q.v*20)}%"></i>`:''}</div>`).join('')}`}</div>`}).join('');
  h+=`<p class="hint">${esc(L('المطبخ المركزي والمستودع بدون تقييم لأنهما لا يستقبلان طلبات ضيوف.','The main kitchen and the warehouse have no score: they take no guest orders.'))}</p>`;
  h+=`<details class="more"${pdf?' open':''}><summary>${esc(L('كيف يُحسب التقييم؟','How is the score worked out?'))}</summary><ul class="blk">
    <li>${esc(L('الشكاوى 35%: بدون شكاوى = 5، وشكويان أو أكثر لكل 100 طلب = 0.','Complaints 35%: none is 5; two or more per 100 orders is 0.'))}</li>
    <li>${esc(L('إرسال التقارير 25%: التقفيل كل يوم، وتقرير المطبخ كل يوم.','Reports 25%: the closing every day, and the kitchen report every day.'))}</li>
    <li>${esc(L('مراجعة الملاحظات 25%: كم ملاحظة تمت مراجعتها. الجديدة لها يومان قبل أن تُحسب.','Notes reviewed 25%: how many were reviewed. A new one gets two days before it counts.'))}</li>
    <li>${esc(L('عجز الكاش 15%: بدون عجز = 5، وعجز نصف بالمئة من المبيعات أو أكثر = 0.','Cash shortage 15%: none is 5; half a percent of sales or more is 0.'))}</li>
    <li>${esc(L(`لا تقييم إذا كان التقفيل أقل من ${WK.days} أيام أو الطلبات أقل من ${WK.orders}.`,`No score with closings for fewer than ${WK.days} days, or fewer than ${WK.orders} orders.`))}</li>
</ul></details>`;
  return h;
}
const wkFull=pdf=>{const [f,t]=wkRange(wkBack);return weekHTML($('wkBr').value,f,t,!!pdf)};
function drawWkFull(){if(!$('wkMore').open||$('wkMore').hidden)return;const o=[['',L('كل الفروع','All branches')],...branchScope().map(b=>[b,brL(b)])].map(b=>`<option value="${esc(b[0])}">${esc(b[1])}</option>`).join(''),s=$('wkBr');if(s.dataset.h!==o){const v=s.value;s.innerHTML=o;s.dataset.h=o;s.value=v;if(s.selectedIndex<0)s.value=''}$('wkFull').innerHTML=`<div class="dr">${wkFull()}</div>`}
$('wkMore').addEventListener('toggle',drawWkFull);$('wkBr').addEventListener('change',drawWkFull);
$('wkFPdf').onclick=()=>{const [f,t]=wkRange(wkBack);makePDF(wkFull(1),pdfName('weekly',$('wkBr').value||'all',f,t),$('wkFPdf'))};
function renderWeek(){
  const [from,to]=wkRange(wkBack);needFrom(addDays(from,-7));
  $('wkPrev').textContent=L('‹ السابق','‹ Earlier');$('wkNext').textContent=L('التالي ›','Later ›');$('wkNext').disabled=!wkBack;$('wkPrev').disabled=wkBack>=12;
  $('wkLab').innerHTML=`<span dir="ltr">${esc(from)} → ${esc(to)}</span>`;
  const busy=!ready('notes')||!ready('money')||olderBusy();$('wkPdf').hidden=busy;$('wkMore').hidden=busy;
  const box=$('wkBody');box.dataset.raw='';keepTyping('wkBody',busy?`<div class="empty">… ${esc(L('جاري التحميل','Loading'))}</div>`:weekSumHTML(from,to));drawWkFull();
}
$('wkPrev').onclick=()=>{wkBack++;renderWeek()};
$('wkNext').onclick=()=>{if(wkBack)wkBack--;renderWeek()};
$('wkPdf').onclick=()=>{const [f,t]=wkRange(wkBack);makePDF(weekSumHTML(f,t,true),pdfName('weekly-summary',f,t),$('wkPdf'),{title:L('الملخص الأسبوعي','Weekly summary')+` · ${f} → ${t}`})};
/* ---------- the record of what was downloaded or shared ---------- */
let SHARES=[],shOn=false,shReady=false,shTab='share';
function subShares(){if(shOn||!isMgmt()||!fs)return;shOn=true;dataSubs.push(fs.collection('shares').orderBy('at','desc').limit(300).onSnapshot(META,s=>{SHARES=s.docs.map(d=>({id:d.id,...d.data()}));if(!s.metadata.fromCache)shReady=true;if(current==='shares')renderSoon()},fail))}
const SH_HOW={file:['📤 شارك الملف','📤 Shared the file'],wa:['💬 واتساب، نص','💬 WhatsApp, text'],save:['⬇ نزّل الملف','⬇ Downloaded'],photo:['⬇ نزّل صورة أو مرفق','⬇ Downloaded a photo or attachment']};
function renderShares(){
  subShares();const isS=x=>x.how==='file'||x.how==='wa',l=SHARES.filter(x=>shTab==='share'?isS(x):!isS(x));
  $('shTabs').innerHTML=[['share',L('المشاركات','Shared'),SHARES.filter(isS).length],['save',L('التنزيلات','Downloads'),SHARES.filter(x=>!isS(x)).length]].map(t=>`<button type="button" class="ntab" data-sht="${t[0]}" aria-pressed="${t[0]===shTab}">${esc(t[1])}<b>${t[2]}</b></button>`).join('');
  $('shList').innerHTML=waiting(shReady,l.map(x=>{const h=SH_HOW[x.how]||[x.how,x.how],u=users[x.uid],go=x.ref&&x.d&&!['report','file'].includes(x.c),T=go?'button':'div';
    return `<${T} class="irow" data-raw${go?` type="button" data-open="${esc(x.c)}|${esc(x.d)}|${esc(x.ref)}"`:''}><b class="t">${esc((u&&u.name)||x.byName||'—')}</b><span class="v"></span><small>${esc(L(h[0],h[1]))} · ${esc(fmtDay(x.at))}</small><span class="e">${esc(x.title)}</span></${T}>`}).join(''),'لا يوجد شيء هنا · Nothing here');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sht]');if(b){shTab=b.dataset.sht;renderShares()}});
/* photos: open, then download */
function openLight(im){
  $('lbImg').src=im.src;const p=im.dataset.fp||`depts/${im.dataset.dept}/photos/${im.dataset.pid}`,a=$('lbSave');
  if(a.href&&a.href.startsWith('blob:'))URL.revokeObjectURL(a.href);
  try{const s=im.src,bin=atob(s.slice(s.indexOf(',')+1)),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);a.href=URL.createObjectURL(new Blob([u8],{type:s.slice(5,s.indexOf(';'))}));a.hidden=!!viewAs||!canDownFile(p)}catch(err){a.hidden=true}
  a.download=`photo-${p.split('/').pop().slice(0,8)}.jpg`;a.dataset.p=p;$('lightbox').hidden=false;$('lbClose').focus();
}
/* a person's own private files are never recorded */
function logFile(p){if(!p||p.startsWith('users/'))return;const q=p.split('/'),x=current==='item'&&openRef?findItem(openRef):null;
  logShare('photo',x?itemMeta(x):{c:q[2]==='pfiles'?'staff':'file',d:q[0]==='depts'?q[1]:'',title:[L('مرفق','Attachment'),q[0]==='depts'?deptS(q[1]):''].filter(Boolean).join(' · ')})}
document.addEventListener('click',e=>{const a=e.target.closest('#lbSave,[data-fdl]');if(a&&a.getAttribute('href'))logFile(a.dataset.p||a.dataset.pdf)});
/* draws one piece of paper onto the pages of a PDF. Long ones are drawn page by page: a phone cannot hold one very tall picture */
async function drawPaper(pdf,host,state){
  document.body.appendChild(host);
  try{
    await Promise.all([...host.querySelectorAll('img')].map(i=>i.decode?i.decode().catch(()=>{}):0));
    await new Promise(r=>setTimeout(r,60));
    /* cut pages between rows and blocks, never through them */
    const W=794,PH=Math.floor(W*842/595.28),top=host.getBoundingClientRect().top,cuts=[];
    host.querySelectorAll('tr,.blk,h2,h3,h4,p,li,.row,img').forEach(el=>{if(el.parentElement.closest('.wkc'))return;const r=el.getBoundingClientRect();cuts.push(Math.round(r.bottom-top))});
    /* the empty margin at the end is not worth a page of its own */
    const H=cuts.length?Math.min(host.scrollHeight,Math.max(...cuts)+16):host.scrollHeight;
    cuts.push(H);cuts.sort((a,b)=>a-b);
    /* a record starts on a new page rather than being cut, unless it is long and there is still much room */
    const recs=[...host.querySelectorAll('.xitem')].map(el=>{const r=el.getBoundingClientRect(),z=el.lastElementChild;return [Math.round(r.top-top),Math.round((z?z.getBoundingClientRect().bottom:r.bottom)-top)]});
    const forced=[...host.querySelectorAll('.pbreak')].map(el=>Math.round(el.getBoundingClientRect().top-top)).filter(v=>v>0);
    const pages=[];let y=0;while(y<H-2){const lim=y+PH-24,rc=recs.find(q=>q[0]>y+40&&q[0]<lim&&q[1]>lim&&(q[1]-q[0]<PH-24||q[0]-y>PH*0.5)),f=forced.find(v=>v>y+4&&v<=lim)||(rc&&rc[0]);let c=f||cuts.filter(v=>v>y&&v<=y+PH-24).pop();if(!f&&(!c||c-y<PH*0.4))c=Math.min(y+PH-24,H);pages.push([y,c]);y=c}
    const O={scale:2,backgroundColor:'#ffffff',logging:false,windowWidth:W,width:W},whole=H*2<=9000?await window.html2canvas(host,O):null,pw=pdf.internal.pageSize.getWidth(),sc=pw/W;
    for(const [a,b] of pages){
      let c;
      if(whole){const k=whole.width/W;c=document.createElement('canvas');c.width=whole.width;c.height=Math.max(1,Math.round((b-a)*k));
        const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(whole,0,Math.round(a*k),whole.width,c.height,0,0,whole.width,c.height)}
      else c=await window.html2canvas(host,Object.assign({},O,{y:a,height:b-a}));
      if(state.n++)pdf.addPage();pdf.addImage(c.toDataURL('image/jpeg',0.9),'JPEG',0,18,pw,(b-a)*sc);c.width=c.height=0;
    }
  }finally{host.remove()}
}
function paperHost(html){const h=document.createElement('div');h.className='pdfdoc';h.dir=LANG==='en'?'ltr':'rtl';h.lang=LANG==='en'?'en':'ar';h.innerHTML=html;return h}
const newPDF=()=>new window.jspdf.jsPDF({unit:'pt',format:'a4',compress:true});
function pageNumbers(pdf,n){for(let i=1;i<=n;i++){pdf.setPage(i);pdf.setFontSize(8);pdf.setTextColor(140);pdf.text(`${i} / ${n}`,pdf.internal.pageSize.getWidth()/2,pdf.internal.pageSize.getHeight()-12,{align:'center'})}}
const PDF_BAD=['تعذّر تجهيز ملف PDF. تأكد من الإنترنت وحاول مرة أخرى','Couldn\'t make the PDF. Check the internet and try again'];
async function makePDF(html,name,btn,meta){
  meta=Object.assign({c:'report',title:name.replace(/\.pdf$/,'')},meta);
  if(pdfBusy||viewAs||!(anyDown()||(meta.sticker&&canDev())))return;pdfBusy=true;const old=btn&&btn.textContent;if(btn){btn.disabled=true;btn.textContent=L('جاري تجهيز الملف…','Making the file…')}
  try{
    await Promise.all(PDF_LIBS.map(loadScript));
    const host=paperHost(html);if(meta.strip)host.querySelectorAll('.pensec').forEach(n=>n.remove());
    const pens=!!host.querySelector('.pensec'),pdf=newPDF(),st={n:0};
    await drawPaper(pdf,host,st);pageNumbers(pdf,st.n);
    offerFile(pdf.output('blob'),name,Object.assign({},meta,pens?{noshare:true,again:()=>makePDF(html,name.replace(/\.pdf$/,'-share.pdf'),null,Object.assign({},meta,{strip:true,share:true,title:meta.title}))}:{}));
  }catch(err){note(L(...PDF_BAD))}
  finally{pdfBusy=false;if(btn){btn.disabled=false;btn.textContent=old}}
}

/* ---------- download reports: the chosen kinds and dates, with their photos, each kind in its own file (a long one in several, of a size a phone can handle) ---------- */
const EX_FILE={note:'notes',rep:'end-of-day',money:'closings',buys:'bills',stock:'returns-waste',deps:'deposits',hand:'cash-handovers',fin:'accountant-reports',staff:'penalties'};
const EX_KINDS=[['note','الملاحظات والمشاكل','Notes and problems','notes',x=>x.t==='inc'||x.t==='quick'],['rep','تقارير نهاية اليوم','End-of-day reports','notes',x=>x.t==='rep'],['money','التقفيلات','Closings','money'],['buys','الفواتير','Bills','buys'],
  ['stock','الإرجاع والهدر وانتهاء الصلاحية','Returns, waste, expiry','stock'],['deps','الإيداعات','Deposits','deps'],['hand','تسليم الكاش','Cash handovers','hand'],['fin','تقارير المحاسب','Accountant reports','fin'],['staff','الجزاءات والقرارات','Penalties and decisions','staff']];
const EX_MAX=92,EX_ITEMS=40,EX_PICS=30;
let exPlan=null;
const exKinds=()=>EX_KINDS.filter(k=>canDown(k[3])&&colSubs(k[3]).length);
const picsOf=x=>(x.photos||[]).length+(x.files||[]).filter(f=>f.kind==='img').length;
const exBranch=x=>x.branch||deptOf(itemDept(x)).b;
function renderExport(){
  const t=bizDate();if(!$('ex_to').value){$('ex_to').value=t;$('ex_from').value=addDays(t,-6)}$('ex_to').max=$('ex_from').max=t;
  const h=exKinds().map(k=>`<label class="check"><input type="checkbox" data-xk="${k[0]}"><span>${esc(L(k[1],k[2]))}</span></label>`).join('');
  if($('x_kinds').dataset.h!==h){$('x_kinds').dataset.h=h;$('x_kinds').innerHTML=h;exPlan=null}
  drawPick('x_br',brOpts().map(v=>[v[0],v[1],v[2]]),'كل الفروع · All branches');
  drawExport();
}
function drawExport(){
  const p=exPlan;if(!p){$('x_out').innerHTML='';return}
  /* branch staff are shown closings and bills for 15 days: say so, or the file would look complete */
  const cut=!isMgmt()&&role!=='accountant'&&p.from<addDays(bizDate(),-14)&&p.ks.some(k=>k[3]==='money'||(k[3]==='buys'&&role!=='procurement'));
  $('x_out').innerHTML=(cut?`<p class="dayline">${esc(L('التقفيلات والفواتير: آخر 15 يوماً فقط.','Closings and bills: the last 15 days only.'))}</p>`:'')+(p.parts.length?`<h3 class="h">${esc(L(`${p.n} سجل في ${p.parts.length} ملف`,`${p.n} records in ${p.parts.length} file${p.parts.length===1?'':'s'}`))}</h3>`+p.ks.map(k=>{const own=p.parts.map((q,i)=>({q,i})).filter(o=>o.q.k===k);
    return own.length?own.map(({q,i})=>{const l=q.l;return `<div class="tkc"><div><b>${esc(L(k[1],k[2]))}${q.of>1?` <span class="muted">${esc(L(`ملف ${q.no} من ${q.of}`,`File ${q.no} of ${q.of}`))}</span>`:''}</b> ${p.done.has(i)?`<span class="tag k">✓ ${esc(L('جهز','Made'))}</span>`:''}<div class="muted">${esc(l[0].date)} → ${esc(l[l.length-1].date)} · ${esc(L(`${l.length} سجل`,`${l.length} records`))}${p.pics?` · ${esc(L(`${sum(l,picsOf)} صورة`,`${sum(l,picsOf)} photos`))}`:''}</div></div><button class="btn${p.done.has(i)?' ghost':''}" type="button" data-xp="${i}"${pdfBusy?' disabled':''}>⬇ ${esc(L('جهّز الملف','Make the file'))}</button></div>`}).join(''):`<div class="tkc"><div><b>${esc(L(k[1],k[2]))}</b><div class="muted">${esc(L('لا يوجد شيء في هذه الأيام','Nothing on these days'))}</div></div></div>`}).join('')
    :`<div class="empty">${esc(L('لا يوجد شيء في هذه الأيام','Nothing on these days'))}</div>`);
}
/* changing a choice makes the old list wrong */
$('v-export').addEventListener('change',()=>{exPlan=null;$('x_out').innerHTML='';say('exMsg','')});
$('fe').addEventListener('submit',async e=>{
  e.preventDefault();const from=$('ex_from').value,to=$('ex_to').value,ks=exKinds().filter(k=>$('x_kinds').querySelector(`[data-xk="${k[0]}"]`).checked),br=$('x_br').value,pics=$('x_pics').checked;
  if(!from||!to||from>to){say('exMsg','اختر فترة صحيحة · Choose a valid period',1);return}
  if(daysBetween(from,to)>EX_MAX){say('exMsg',`أكثر مدة ${EX_MAX} يوماً في المرة · At most ${EX_MAX} days at a time`,1);return}
  if(!ks.length){say('exMsg','اختر ماذا تنزّل · Choose what to download',1);return}
  const btn=$('exBtn'),who=dataKey;btn.disabled=true;say('exMsg','جاري جمع التقارير… · Collecting the reports…');
  try{
    needFrom(from);const cols=uniq(ks.map(k=>k[3]));
    for(let i=0;i<120&&(olderBusy()||!cols.every(ready));i++)await new Promise(r=>setTimeout(r,250));
    if(who!==dataKey)return;
    /* never an incomplete file that looks complete */
    if(olderBusy()||!cols.every(ready)||cols.some(c=>from<liveFrom()&&(oldFrom[c]||'9')>from)){say('exMsg','لم تصل كل التقارير. تأكد من الإنترنت وحاول مرة ثانية · Not all reports arrived. Check the internet and try again',1);return}
    /* each kind by itself: a file never mixes two kinds */
    const parts=[],got=new Set();let total=0;
    ks.forEach(k=>{
      const l=rows(k[3]).filter(x=>{const id=k[3]+x._dept+x.id;if(got.has(id)||(k[4]&&!k[4](x))||x.void||x.date<from||x.date>to||(br&&exBranch(x)!==br))return false;got.add(id);return true});
      l.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.at||0)-(b.at||0));total+=l.length;
      const own=[];let cur=[],n=0;
      l.forEach(x=>{const p=pics?picsOf(x):0;if(cur.length&&(cur.length>=EX_ITEMS||n+p>EX_PICS)){own.push(cur);cur=[];n=0}cur.push(x);n+=p});if(cur.length)own.push(cur);
      own.forEach((c,i)=>parts.push({k,l:c,no:i+1,of:own.length}));
    });
    exPlan={parts,n:total,from,to,br,pics,ks,done:new Set()};say('exMsg','');drawExport();
  }finally{btn.disabled=false}
});
$('x_out').addEventListener('click',async e=>{
  const b=e.target.closest('[data-xp]');if(!b||pdfBusy||!exPlan||viewAs||!anyDown())return;
  const p=exPlan,i=+b.dataset.xp,q=p.parts[i],l=q.l,who=dataKey,before=new Set(Object.keys(fileCache)),place=p.br?brL(p.br):L('كل الفروع','All branches'),kind=L(q.k[1],q.k[2]),staff=q.k[3]==='staff';
  const gone=()=>who!==dataKey||p!==exPlan||current!=='export';
  pdfBusy=true;document.querySelectorAll('[data-xp]').forEach(x=>x.disabled=true);
  try{
    await Promise.all(PDF_LIBS.map(loadScript));const pdf=newPDF(),st={n:0};
    await drawPaper(pdf,paperHost(pH(kind,place+' · '+p.from+' → '+p.to)+`<p class="blk">${q.of>1?esc(L(`ملف ${q.no} من ${q.of}`,`File ${q.no} of ${q.of}`))+' · ':''}${esc(L('نزّله ','Downloaded by '))}${esc(myName())} · ${esc(fmtDay(Date.now()))}</p>`
      +pTable([L('اليوم','Date'),L('النوع','Type'),L('المكان','Place'),L('سجّلها','By')],l.map(x=>[esc(x.date),esc(itemMeta(x).title.split(' · ')[0]),esc(itemDept(x)?whereS(x):x.branch?brL(x.branch):''),esc(x.byName||'')]))),st);
    for(let n=0;n<l.length;n+=4){
      if(gone())return;b.textContent=`${Math.round(n/l.length*100)}%`;
      let h='';for(const x of l.slice(n,n+4))h+=`<div class="xitem">${await itemPaper(p.pics?x:Object.assign({},x,{photos:[],files:[],voice:[]}))}</div>`;
      await drawPaper(pdf,paperHost(h),st);
    }
    if(gone())return;pageNumbers(pdf,st.n);p.done.add(i);
    offerFile(pdf.output('blob'),pdfName(EX_FILE[q.k[0]],p.br||'all',l[0].date,l[l.length-1].date,q.of>1?`${q.no}of${q.of}`:''),{noshare:true,once:true,c:staff?'staff':'report',title:[kind,place,p.from+' → '+p.to,q.of>1?`${q.no}/${q.of}`:''].filter(Boolean).join(' · ')});
  }catch(err){note(L(...PDF_BAD))}
  finally{Object.keys(fileCache).forEach(k=>{if(!before.has(k))delete fileCache[k]});pdfBusy=false;if(current==='export')drawExport()}
});

/* the file is ready: one more tap saves or shares it (phones only allow that straight after a tap) */
addEventListener('hashchange',()=>{const b=$('fileReady');if(b)b.hidden=true});
function offerFile(blob,name,m){
  m=m||{};const url=URL.createObjectURL(blob),file=typeof File==='function'?new File([blob],name,{type:'application/pdf'}):null,can=!m.noshare&&!viewAs;
  const files=can&&file&&navigator.canShare&&navigator.canShare({files:[file]});
  const box=$('fileReady');box.hidden=false;
  const sB=files?`<button class="btn${m.share?'':' ghost'}" type="button" data-frs>📤 ${esc(L('شارك الملف (واتساب وغيره)','Share the file (WhatsApp and others)'))}</button>`:'',tB=can&&m.text?`<a class="btn ghost" href="https://wa.me/?text=${encodeURIComponent(m.text)}" target="_blank" rel="noopener" data-frw>💬 ${esc(L('واتساب، نص فقط','WhatsApp, text only'))}</a>`:'';
  box.innerHTML=`<b>${esc(L('الملف جاهز','The file is ready'))}</b><span data-raw>${esc(name)}</span>${!can?`<small class="hint">${esc(L('اسمك ووقت التنزيل ينحفظان في سجل تراه الإدارة.','Your name and the time are kept in a record management sees.'))}</small>`:''}${can?`<small class="hint">${esc(L('المشاركة تُخرج المعلومات من التطبيق، وتنحفظ باسمك.','Sharing takes the information out of the app, and is recorded with your name.'))}</small>`:''}${m.again?`<small class="hint">${esc(L('هذا الملف فيه جزاءات، فلا يُشارك.','This file has penalties in it, so it is not shared.'))}</small>`:''}
    <div class="chips">${m.share?sB+tB:''}<a class="btn${m.share?' ghost':''}" href="${url}" download="${esc(name)}" data-fr>${esc(L('حفظ','Save'))}</a>${m.share?'':sB+tB}${m.again?`<button class="btn ghost" type="button" data-fra>📤 ${esc(L('نسخة للمشاركة بدون الجزاءات','A copy to share, without penalties'))}</button>`:''}<a class="btn ghost" href="${url}" target="_blank" rel="noopener" data-fro>${esc(L('فتح','Open'))}</a><button class="btn ghost" type="button" data-frx>${esc(L('إغلاق','Close'))}</button></div>${can&&!files?`<small class="hint">${esc(L('لإرسال الملف نفسه من هذا الجهاز: احفظه ثم أرفقه في واتساب.','To send the file itself from this device: save it, then attach it in WhatsApp.'))}</small>`:''}`;
  box.onclick=e=>{const q=s=>e.target.closest(s);
    if(q('[data-frs]')){navigator.share({files:[file],title:name}).then(()=>logShare('file',m)).catch(err=>{if(!err||err.name!=='AbortError')note(L('تعذّرت المشاركة. احفظ الملف وأرفقه.','Could not share. Save the file and attach it.'))})}
    if(q('[data-frw]'))logShare('wa',m);
    if(q('[data-fr]')||q('[data-fro]'))logShare('save',m);
    /* several files to make: step aside so the next one can be tapped */
    if(m.once&&q('[data-fr]')){setTimeout(()=>{if(box.querySelector('[data-fr]')&&box.querySelector('[data-fr]').href===url)box.hidden=true},300);setTimeout(()=>URL.revokeObjectURL(url),60000)}
    if(q('[data-fra]')){box.hidden=true;m.again()}
    if(q('[data-frx]')){box.hidden=true;setTimeout(()=>URL.revokeObjectURL(url),60000)}};
}
/* the parts of every PDF */
const pH=(t,sub)=>`<div class="blk ph"><div><b>${esc(t)}</b><div>${esc(sub||'')}</div></div><div class="pbrand">KENZO · QAF</div></div>`;
const pTable=(head,rows,foot)=>`<table class="pt"><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>${foot?`<tfoot><tr>${foot.map(c=>`<td>${c}</td>`).join('')}</tr></tfoot>`:''}</table>`;
const pdfName=(...p)=>p.filter(Boolean).join('-').normalize('NFC').replace(/[\u064b-\u0652\u0640]/g,'').replace(/[^\p{L}\p{N}._-]+/gu,'-')+'.pdf';

/* ---------- a day closing, laid out like the paper form ---------- */
function closingHTML(c){
  const br=deptOf(c.dept).b,o=c.ops||{},A=num(c.cash),B=num(c.card),C=num(c.apps);
  const line=(k,ar,en,v,cls)=>`<tr class="${cls||''}"><td>${k?`<span class="picon">${payIcon(k)}</span>`:''}${esc(L(ar,en))}</td><td class="n">${v==null||v===''?'—':riyal(v)}</td></tr>`;
  let h=pH(L('تقفيل اليوم','Day closing'),`${brL(br)} · ${c.date}`);
  h+=`<div class="blk pkv"><div><span>${esc(L('الكاشير','Cashier'))}</span><b>${esc(c.cashier||c.byName||'')}</b></div><div><span>${esc(L('الوردية','Shift'))}</span><b>${esc(lab(SHIFTS,c.shift))}</b></div><div><span>${esc(L('أُرسل','Sent'))}</span><b dir="ltr">${esc(fmtDay(c.at))}</b></div><div><span>${esc(L('عدد الطلبات','Orders'))}</span><b>${esc(c.orders!=null?c.orders:'—')}</b></div></div>`;
  h+=`<h3>1. ${esc(L('ملخص المبيعات','Sales summary'))}</h3><table class="pt">`
    +line('cash','الكاش (أ)','Cash (A)',A)
    +['mada','visa','mc'].map(k=>num(c[k])!=null?line(k,lab(PAY,k),lab(PAY,k),c[k]):'').join('')+line('','مجموع الشبكة (ب)','Total card (B)',B,'tot')
    +APPS.map(a=>num(c[a[0]])!=null?line(a[0],a[1],a[2],c[a[0]]):'').join('')+line('','مجموع التطبيقات (ج)','Total apps (C)',C,'tot')
    +line('','صافي المبيعات الفعلي (أ+ب+ج)','Actual net sales (A+B+C)',c.total,'grand')+line('','صافي المبيعات في فودكس','Net sales per Foodics',c.foodics,'grand')
    +`<tr class="grand ${num(c.diff)<0?'neg':''}"><td>${esc(L('الفرق','Variance'))}</td><td class="n"><span dir="ltr">${num(c.diff)!=null?esc(sgn(c.diff)):'—'}</span></td></tr></table>`;
  if(c.note)h+=`<p class="blk"><b>${esc(L('سبب الفرق','Reason for the difference'))}:</b> ${esc(c.note)}</p>`;
  h+=`<h3>2. ${esc(L('العمليات والخدمة','Operations and service'))}</h3>`+pTable([L('البند','Item'),L('العدد أو التفاصيل','Number or details')],ROWS_OPS.map(r=>[esc(L(r[1],r[2])),esc(o[r[0]]!=null&&o[r[0]]!==''?o[r[0]]:'—')]));
  h+=`<h3>3. ${esc(L('ملاحظات التشغيل','Operational notes'))}</h3><p class="blk box">${esc(c.opnotes||'—')}</p>`;
  (c.adds||[]).forEach(a=>{h+=`<p class="blk"><b>${esc(L('أضافها المرسل لاحقاً','Added later by the sender'))} (${esc(fmtDay(a.at))}):</b> ${esc(a.text)}</p>`});
  h+=`<div class="blk sign"><div><span>${esc(L('الكاشير','Cashier'))}</span><b>${esc(c.cashier||c.byName||'')}</b></div><div><span>${esc(L('مراجعة المحاسب','Accountant check'))}</span><b>${esc(c.chk?(c.chkBy||'✓')+' · '+fmtDay(c.chkAt):L('لم يراجع بعد','Not checked yet'))}</b></div></div>`;
  return h;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cpdf]');if(!b)return;const [d,id]=b.dataset.cpdf.split('|');
  const c=rows('money').find(x=>x.id===id&&itemDept(x)===d);if(c)makePDF(closingHTML(c),pdfName('closing',deptOf(d).b,c.date,c.shift),b,Object.assign(itemMeta(c),canShare(c)?{text:shareText(c)}:{noshare:true}))});
const closingBtn=c=>c&&c.id&&!c.void&&canDown('money')?`<button class="btn ghost small" type="button" data-cpdf="${esc(itemDept(c))}|${esc(c.id)}">PDF</button>`:'';

/* ---------- the week: one branch or all, downloadable ---------- */
function weekRange(to){return [addDays(to,-6),to]}
function weekData(b,from,to){
  const inR=x=>x.date>=from&&x.date<=to&&(!b||deptOf(x.dept).b===b);
  const cash=allCash().filter(x=>inR(x)&&!x.void),notes=allItems().filter(inR),buys=allBuys().filter(x=>inR(x)&&!x.void),staff=allStaff().filter(inR),drinks=rows('drinks').filter(inR);
  return {cash,inc:notes.filter(x=>x.t==='inc'),reps:latestReps(notes.filter(x=>x.t==='rep')),buys,staff,drinks};
}
function weekHTML(b,from,to,forPdf){
  if(isStock(b))return stockHTML(b,from,to,forPdf);
  const x=weekData(b,from,to),days=[];for(let d=from;d<=to;d=addDays(d,1))days.push(d);
  let h=forPdf?pH(L('التقرير الأسبوعي','Weekly report'),`${b?brL(b):L('كل الفروع','All branches')} · ${from} → ${to}`):'';
  /* sales per day */
  const dayRow=d=>{const c=x.cash.filter(v=>v.date===d),act=sum(c,v=>v.total),fo=sum(c,cashSales),or=sum(c,v=>v.orders),fo2=sum(c.filter(v=>num(v.orders)),cashSales);
    return [esc(d.slice(5)),c.length?riyal(act):'—',c.length?riyal(fo):'—',c.length?osHTML(sum(c,shortOf),sum(c,overOf)):'—',c.length&&or?esc(or):'—',c.length&&or?riyal(fo2/or):'—']};
  const T=x.cash,tf=sum(T,cashSales),to2=sum(T,v=>v.orders);
  if(T.length||!b||salesDeptsOf(b).length){
    h+=`<h3>${esc(L('المبيعات حسب اليوم','Sales by day'))}</h3>`+pTable([L('اليوم','Day'),L('الفعلي','Actual'),L('فودكس','Foodics'),L('عجز أو زيادة','Short or extra'),L('الطلبات','Orders'),L('متوسط الفاتورة','Avg. check')],days.map(dayRow),
      [esc(L('المجموع','Total')),riyal(sum(T,v=>v.total)),riyal(tf),osHTML(sum(T,shortOf),sum(T,overOf)),esc(to2),to2?riyal(sum(T.filter(v=>num(v.orders)),cashSales)/to2):'—']);
    const short=T.filter(v=>num(v.diff)<0),byC={};short.forEach(v=>{const k=v.cashier||v.byName||'—';(byC[k]=byC[k]||{n:0,t:0});byC[k].n++;byC[k].t+=num(v.diff)});
    const unchk=T.filter(v=>!v.chk).length;
    h+=`<div class="blk pkv"><div><span>${esc(L('التقفيلات','Closings'))}</span><b>${T.length}</b></div><div><span>${esc(L('لم يراجعها المحاسب','Not checked'))}</span><b>${unchk}</b></div><div><span>${esc(L('مرات العجز','Shortages'))}</span><b>${short.length}</b></div></div>`;
    if(short.length)h+=pTable([L('الكاشير','Cashier'),L('مرات العجز','Shortages'),L('مجموع العجز','Total short')],Object.entries(byC).sort((a,c)=>c[1].n-a[1].n).map(([k,v])=>[esc(k),`<b class="${v.n>1?'neg':''}">${v.n}</b>`,`<span dir="ltr" class="neg">${esc(sar(v.t))}</span>`]));
  }
  /* notes */
  const open=x.inc.filter(i=>i.status!=='done').length,kinds={};x.inc.forEach(i=>{kinds[i.kind]=(kinds[i.kind]||0)+1});
  const reps=x.inc.filter(i=>repeatsOf(i)>1),seen=new Set(),groups=[];reps.forEach(i=>{const k=deptOf(i.dept).b+'|'+i.kind+'|'+norm(i.item||i.staff||'');if(!seen.has(k)){seen.add(k);groups.push(i)}});
  h+=`<h3>${esc(L('الملاحظات والمشاكل','Notes and problems'))}</h3><div class="blk pkv"><div><span>${esc(L('الكل','All'))}</span><b>${x.inc.length}</b></div><div><span>${esc(L('مفتوحة','Open'))}</span><b>${open}</b></div><div><span>${esc(L('تم حلها','Solved'))}</span><b>${x.inc.length-open}</b></div><div><span>${esc(L('مكررة','Repeated'))}</span><b>${reps.length}</b></div></div>`;
  if(x.inc.length)h+=pTable([L('النوع','Type'),L('العدد','Count')],Object.entries(kinds).sort((a,c)=>c[1]-a[1]).map(([k,n])=>[esc(lab(KINDS,k)),esc(n)]));
  if(groups.length)h+=`<h4>${esc(L('تتكرر','Keep repeating'))}</h4><ul class="blk">${groups.slice(0,12).map(i=>`<li>${esc(lab(KINDS,i.kind))} · ${esc(deptS(i.dept))}${i.item?' · '+esc(i.item):i.staff?' · '+esc(i.staff):''} — ×${repeatsOf(i)}</li>`).join('')}</ul>`;
  /* waste, purchases, drinks, penalties */
  const waste=sum(x.inc.filter(i=>WASTED.includes(i.kind)),i=>i.value)+sum(x.reps.flatMap(r=>r.waste||[]),w=>w.value);
  const sup={};x.buys.forEach(v=>{const k=String(v.shop||'—').trim()||'—';(sup[k]=sup[k]||{n:0,t:0});sup[k].n++;sup[k].t+=num(v.amount)||0});
  h+=`<h3>${esc(L('المشتريات والهدر','Purchases and waste'))}</h3><div class="blk pkv"><div><span>${esc(L('الفواتير','Bills'))}</span><b>${x.buys.length}</b></div><div><span>${esc(L('مجموع الفواتير','Bills total'))}</span><b>${riyal(sum(x.buys,v=>v.amount))}</b></div><div><span>${esc(L('قيمة الهدر','Waste value'))}</span><b>${riyal(waste)}</b></div>${x.drinks.length?`<div><span>${esc(L('مشروبات ووجبات الموظفين','Staff drinks and meals'))}</span><b>${x.drinks.length} · ${riyal(sum(x.drinks,v=>v.price))}</b></div>`:''}${isMgmt()||isHR()?`<div class="pensec"><span>${esc(L('الجزاءات والقرارات','Penalties and decisions'))}</span><b>${x.staff.length}</b></div>`:''}</div>`;
  if(Object.keys(sup).length)h+=pTable([L('المورد','Supplier'),L('الفواتير','Bills'),L('المبلغ','Amount')],Object.entries(sup).sort((a,c)=>c[1].t-a[1].t).slice(0,15).map(([k,v])=>[esc(k),esc(v.n),riyal(v.t)]));
  return h;
}

/* ---------- suppliers for a period (procurement, the accountant, management) ---------- */
function suppliersHTML(list,from,to){
  const sup={};list.forEach(v=>{const k=String(v.shop||'—').trim()||'—';(sup[k]=sup[k]||{n:0,t:0,items:[]});sup[k].n++;sup[k].t+=num(v.amount)||0;sup[k].items.push(v)});
  const all=Object.entries(sup).sort((a,c)=>c[1].t-a[1].t),tot=sum(list,v=>v.amount);
  let h=pH(L('تقرير الموردين','Suppliers report'),`${from} → ${to}`);
  h+=`<div class="blk pkv"><div><span>${esc(L('الموردون','Suppliers'))}</span><b>${all.length}</b></div><div><span>${esc(L('الفواتير','Bills'))}</span><b>${list.length}</b></div><div><span>${esc(L('المجموع','Total'))}</span><b>${riyal(tot)}</b></div></div>`;
  h+=pTable([L('المورد','Supplier'),L('الفواتير','Bills'),L('المبلغ','Amount'),'%'],all.map(([k,v])=>[`<b>${esc(k)}</b>`,esc(v.n),riyal(v.t),esc(tot?Math.round(v.t/tot*100)+'%':'—')]),[esc(L('المجموع','Total')),esc(list.length),riyal(tot),'100%']);
  all.forEach(([k,v])=>{h+=`<h4>${esc(k)}</h4>`+pTable([L('التاريخ','Date'),L('الفرع أو القسم','Branch or department'),L('طريقة الدفع','Paid with'),L('أرسلها','Sent by'),L('المبلغ','Amount')],
    v.items.sort((a,c)=>a.date<c.date?-1:1).map(b=>[esc(b.date),esc(deptS(b.dept)),esc(lab(PAID,b.paid)),esc(b.byName||''),riyal(b.amount)]))});
  return h;
}

/* ---------- details, questions, forwards and Important ---------- */
/* ---------- details of a note or report: questions to the sender, forwarding, star, notes added later ----------
   Everyone reads what they sent; management (and whoever the main user gave a department) reads it all,
   asks the sender, forwards it to someone with or without the sender's name, and stars it. */
const TALK_C=['notes','money','buys','staff','stock','deps'];
const itemCol=x=>x._c||(x.t==='cash'?'money':x.t==='buy'?'buys':x.t==='pen'||x.t==='hr'?'staff':['ret','waste','exp'].includes(x.t)?'stock':x.t==='dep'?'deps':x.t==='hand'?'hand':'notes');
const itemDept=x=>x._dept||x.dept;
const isMineX=x=>!!fbUser&&x.uid===fbUser.uid;
/* reads everything of that kind there, so may ask the sender, forward and star */
const readsAllX=x=>fullDepts(itemCol(x)).includes(itemDept(x))||(itemCol(x)==='money'&&isMgmt());
const canForward=x=>readsAllX(x)&&isMgmt();
const itemCache={};
function findItem(r){
  if(!r)return null;
  if(r.c==='fin')return rows('fin').find(x=>x.id===r.id)||null;
  const hit=rows(r.c).find(x=>x.id===r.id&&itemDept(x)===r.d);
  if(hit)return hit;
  const k=r.c+'/'+r.d+'/'+r.id;
  if(itemCache[k]===undefined&&fs){itemCache[k]=null;fs.doc(`depts/${r.d}/${r.c}/${r.id}`).get().then(s=>{itemCache[k]=s.exists?{id:s.id,_c:r.c,_dept:r.d,...s.data()}:false;renderSoon()}).catch(()=>{itemCache[k]=false;renderSoon()})}
  return itemCache[k]||null;
}
const itemTitle=x=>x.t==='inc'?lab(KINDS,x.kind):x.t==='quick'?L('ملاحظة سريعة','Quick note'):x.t==='rep'?(x.hc?L('تفقد السكن الأسبوعي','Weekly housing check'):L('تقرير نهاية اليوم','End-of-day report'))
  :x.t==='cash'?L('تقفيل اليوم','Day closing'):x.t==='buy'?L('فاتورة مشتريات','Purchase bill'):x.t==='hr'?L('قرار الموارد البشرية','HR decision'):x.t==='pen'?L('جزاء موظف','Staff penalty'):x.t==='dep'?L('إيداع في البنك','Bank deposit'):x.t==='hand'?L('تسليم كاش','Cash handover'):two2(STOCK_T,x.t);
const two2=(a,k)=>lab(a,k);

/* ---------- repeated notes: same branch and type, and the same plate, staff member or a similar description ---------- */
const words=t=>new Set(norm(t).replace(/[^\p{L}\p{N} ]/gu,' ').split(' ').filter(w=>w.length>2));
function similar(a,b){
  if(a.item&&b.item)return norm(a.item)===norm(b.item);
  if(a.staff&&b.staff&&norm(a.staff)===norm(b.staff))return true;
  const A=words(a.detail),B=words(b.detail);if(A.size<2||B.size<2)return false;
  let n=0;A.forEach(w=>{if(B.has(w))n++});return n/Math.min(A.size,B.size)>=0.5;
}
let repKey='',repMap={};
function repeatsOf(x){
  const list=rows('notes').filter(i=>i.t==='inc'),key=list.length+'|'+(list[0]&&list[0].at);
  if(key!==repKey){
    repKey=key;repMap={};
    const groups={};list.forEach(i=>{const g=deptOf(i.dept).b+'|'+i.kind;(groups[g]=groups[g]||[]).push(i)});
    Object.values(groups).forEach(g=>g.forEach(i=>{
      const same=g.filter(j=>j===i||(Math.abs(daysBetween(j.date,i.date))<=31&&similar(i,j)));
      if(same.length>1)repMap[itemDept(i)+'/'+i.id]=same.length;
    }));
  }
  return repMap[itemDept(x)+'/'+x.id]||0;
}
const repeatTag=x=>{const n=x.t==='inc'?repeatsOf(x):0;return n>1?`<span class="tag r">${esc(L(`مكررة ×${n}`,`Repeated ×${n}`))}</span>`:''};
/* a cashier's shortages this month, up to this closing */
/* a shortage belongs to the cashier, whoever sent the closing */
const whoOf=c=>c.cashierUid||c.uid||c.cashier;
function shortages(x){
  if(!(num(x.diff)<0))return 0;
  const m=x.date.slice(0,7);
  return allCash().filter(c=>!c.void&&whoOf(c)===whoOf(x)&&num(c.diff)<0&&c.date.slice(0,7)===m&&c.date<=x.date).length;
}
const shortTag=x=>{const n=x.t==='cash'?shortages(x):0;return n>1?`<span class="tag r">${esc(L(`عجز متكرر ×${n} هذا الشهر`,`Shortage ×${n} this month`))}</span>`:''};

/* the end of every card: notes added later, the questions and answers, and a way in */
function talkHTML(x,all){
  const t=x.talk||[],shown=all?t:t.slice(-2);
  const K={ask:['سؤال','Question'],ans:['جواب','Answer'],fwd:['تحويل','Forwarded'],fans:['رد على التحويل','Answer to the forward'],mnote:['ملاحظة','Note']};
  return shown.length?`<div class="talk">${!all&&t.length>2?`<div class="muted">${esc(L(`و${t.length-2} قبلها`,`and ${t.length-2} earlier`))}</div>`:''}${shown.map(m=>`<div class="tk ${esc(m.k||'')}"><span class="tkh">${esc(L((K[m.k]||K.ask)[0],(K[m.k]||K.ask)[1]))} · <span data-raw>${esc(m.byName||'')}</span> · ${esc(fmtDay(m.at))}</span><span class="tkb" data-raw>${esc(m.text||'')}</span>${filesHTML(m.files,`depts/${itemDept(x)}/tfiles`)}</div>`).join('')}</div>`:'';
}
function addsHTML(x){
  const a=x.adds||[];
  return a.length?`<div class="adds">${a.map(n=>`<div class="add"><span class="tkh">${esc(L('أضافها المرسل لاحقاً','Added later by the sender'))} · ${esc(fmtDay(n.at))}</span><span class="tkb" data-raw>${esc(n.text)}</span>${filesHTML(n.files,`depts/${itemDept(x)}/tfiles`)}</div>`).join('')}</div>`:'';
}
function xfoot(x,mode){
  if(!x||!x.id||mode==='detail')return '';
  const c=itemCol(x);if(!TALK_C.includes(c))return '';
  const t=(x.talk||[]).length,mine=isMineX(x),waiting=mine&&t&&(x.talk[t-1].k==='ask');
  return `${addsHTML(x)}${talkHTML(x)}<div class="xopen">${x.star?'<span class="tag a">★</span>':''}${waiting?`<span class="tag r">${esc(L('سؤال ينتظر جوابك','A question waits for your answer'))}</span>`:''}
    <button class="linkbtn" type="button" data-open="${esc(c)}|${esc(itemDept(x))}|${esc(x.id)}">${esc(t?L(`التفاصيل والأسئلة (${t}) ›`,`Details and questions (${t}) ›`):L('التفاصيل ›','Details ›'))}</button></div>`;
}

/* ---------- the details page ---------- */
let openRef=null,itM={k:'',t:'',bad:0};
const itMsgHTML=k=>itM.k===k&&itM.t?`<p class="msg near" id="itMsg" role="status" data-tone="${itM.bad?'bad':/…/.test(itM.t)?'wait':'ok'}">${esc(pickLang(itM.t))}</p>`:'';
/* shows the result under the button that was pressed */
function itSay(k,t,bad){itM={k,t:t||'',bad:bad?1:0};const old=$('itMsg');if(old)old.remove();const b=document.querySelector(`#itBody [data-itdo="${k}"]`);if(b&&t){b.insertAdjacentHTML('afterend',itMsgHTML(k));$('itMsg').scrollIntoView({block:'nearest'})}}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-open]');if(!b)return;
  const [c,d,id]=b.dataset.open.split('|');openRef={c,d,id};delete itemCache[c+'/'+d+'/'+id];
  if(location.hash==='#item')route();else location.hash='#item';
});
document.addEventListener('click',e=>{if(!e.target.closest('[data-fwdgo]'))return;const b=$('fwdBox');b.open=!b.open;if(b.open)$('itTo').focus({preventScroll:true})});
function renderItem(){
  const box=$('itBody');
  if(box.dataset.ref!==JSON.stringify(openRef)){box.dataset.ref=JSON.stringify(openRef);box.innerHTML='';itM={k:'',t:'',bad:0};['tAsk','tAns','tAdd','tFwd','tMt'].forEach(p=>makePicker(p).clear())}
  if(!openRef){box.innerHTML='<div class="empty">—</div>';return}
  const x=findItem(openRef);
  if(!x){box.innerHTML=itemCache[openRef.c+'/'+openRef.d+'/'+openRef.id]===false?`<div class="empty">${esc(L('لا يمكن فتح هذا العنصر','This item cannot be opened'))}</div>`:'<div class="empty">… جاري التحميل · Loading…</div>';return}
  if(openRef.c==='fin'||openRef.c==='hand'){box.innerHTML=`<div class="itbar" data-raw><a class="linkbtn" href="javascript:history.back()">‹ ${esc(L('رجوع','Back'))}</a><span class="icons">${takeHTML(x)}</span></div>${openRef.c==='fin'?finCard(x):handCard(x)}`;return}
  markSeen(x);
  const mine=isMineX(x),all=readsAllX(x),c=itemCol(x),t=x.talk||[],askers=(x.askers||[]).filter(u=>!fbUser||u!==fbUser.uid);
  const card=x.t==='rep'?repCard(x,'detail').replace('<details class="rep">','<details class="rep" open>'):detailHTML(x)||anyCard(x,'detail');
  /* what the reader came to do sits right under the note: ask its writer, or answer */
  let act='',ask='',fwd='';
  if(mine&&x.t==='ret'&&x.buyNo&&!x.retNo&&!x.void)act+=`<div class="sec"><h3>${esc(L('وصلت فاتورة الإرجاع؟','Has the return bill arrived?'))}</h3><label for="itRet">${esc(L('رقم فاتورة الإرجاع','Return bill number'))}</label><input id="itRet" autocomplete="off"><p class="hint">${esc(L('أضف صورتها من «أضف ملاحظة» بالأسفل.','Add its photo from "Add a note" below.'))}</p><button class="btn" type="button" data-itdo="retno">${esc(L('حفظ الرقم','Save the number'))}</button>${itMsgHTML('retno')}</div>`;
  if(mine){
    if(askers.length)ask+=`<div class="sec askbox"><h3>${esc(L('جاوب على السؤال','Answer the question'))}</h3><textarea data-keep="ans" id="itAns" aria-label="${esc(L('جوابك','Your answer'))}" rows="3"></textarea>${toolsHTML('itAns','tAns')}<button class="btn" type="button" data-itdo="ans">${esc(L('إرسال الجواب','Send the answer'))}</button>${itMsgHTML('ans')}</div>`;
    act+=`<div class="sec"><h3>${esc(L('أضف ملاحظة','Add a note'))}</h3><p class="hint">${esc(L('نسيت شيئاً؟ أضفه هنا. يظهر تحت التقرير ولا يغيّر الأصل.','Forgot something? Add it here. It shows under the report and doesn\'t change the original.'))}</p><textarea id="itAdd" aria-label="${esc(L('أضف ملاحظة','Add a note'))}" rows="3"></textarea>${toolsHTML('itAdd','tAdd')}<button class="btn ghost" type="button" data-itdo="add">${esc(L('إضافة الملاحظة','Add the note'))}</button>${itMsgHTML('add')}</div>`;
  }
  if((all||isLead(x))&&!mine){
    ask+=`<div class="sec askbox"><h3>${esc(x.t==='cash'?L('ملاحظة أو سؤال عن التقرير','Note or question about the report'):L(`اسأل ${x.byName||x.cashier||'المرسل'}`,`Ask ${x.byName||x.cashier||'the sender'}`))}</h3><p class="hint">${esc(x.t==='cash'?L(`الملاحظة تظهر تحت التقرير، والتقرير نفسه ما يتغير. السؤال يصل ${x.byName||'المرسل'} ليجاوب.`,`A note shows under the report; the report itself does not change. A question goes to ${x.byName||'the sender'} to answer.`):L('يصله سؤالك في رسائله، ويظهر جوابه هنا.','Your question goes to their messages; their answer shows here.'))}</p><textarea id="itAsk" aria-label="${esc(L('سؤالك','Your question'))}" rows="3" placeholder="${esc(L('مثلاً: ما سبب العجز؟','e.g. What caused the shortage?'))}"></textarea>${toolsHTML('itAsk','tAsk')}${x.t==='cash'?`<div class="chips"><button class="btn" type="button" data-itdo="mnote">${esc(L('أضف الملاحظة','Add the note'))}</button><button class="btn ghost" type="button" data-itdo="ask">${esc(L(`اسأل ${x.byName||'المرسل'}`,`Ask ${x.byName||'the sender'}`))}</button></div>${itMsgHTML('mnote')}`:`<button class="btn" type="button" data-itdo="ask">${esc(L('إرسال السؤال','Send the question'))}</button>`}${itMsgHTML('ask')}</div>`;
  }
  if(canForward(x)){
    const ppl=Object.entries(users).filter(([id,u])=>id!==(fbUser&&fbUser.uid)&&ACTIVE_ROLES.includes(u.role)&&id!==x.uid&&(officeCash({role:u.role,b:u.branch||''})||peopleOf(deptOf(itemDept(x)).b).some(p=>p.id===id))).sort((a,b)=>String(a[1].name||'').localeCompare(String(b[1].name||'')));
    fwd=`<details class="sec fwdbox" id="fwdBox"><summary>${esc(L('تحويل لشخص آخر للاستفسار','Forward to someone to ask about it'))}</summary>
      <label for="itTo">${esc(L('إلى','To'))}</label><select id="itTo"><option value="">${esc(CHOOSE)}</option>${ppl.map(([id,u])=>`<option value="${esc(id)}">${esc((u.name||u.email||'')+' — '+roleText(u))}</option>`).join('')}</select>
      <label class="chk"><input type="checkbox" id="itShow" checked> ${esc(L(`أظهر اسم المرسل (${x.byName||x.cashier||''})`,`Show the sender's name (${x.byName||x.cashier||''})`))}</label>
      <label for="itQ">${esc(L('سؤالك','Your question'))}</label><textarea id="itQ" rows="3"></textarea>${toolsHTML('itQ','tFwd')}
      <button class="btn" type="button" data-itdo="fwd">${esc(L('تحويل','Forward'))}</button>${itMsgHTML('fwd')}</details>`;
  }
  const starB=all&&!viewAs?`<button class="icb star${x.star?' on':''}" type="button" data-itdo="star" aria-pressed="${!!x.star}" aria-label="${esc(x.star?L('إزالة من المهم','Remove from Important'):L('أضف إلى المهم','Add to Important'))}" title="${esc(x.star?L('إزالة من المهم','Remove from Important'):L('أضف إلى المهم','Add to Important'))}">${icon('star',x.star)}</button>`:'';
  keepTyping('itBody',`<div class="itbar" data-raw><a class="linkbtn" href="javascript:history.back()">‹ ${esc(L('رجوع','Back'))}</a><span class="icons">${starB}${fwd?`<button class="icb" type="button" data-fwdgo aria-label="${esc(L('تحويل لشخص آخر','Forward to someone'))}" title="${esc(L('تحويل لشخص آخر','Forward to someone'))}">${icon('fwd')}</button>`:''}${takeHTML(x)}</span></div>${itMsgHTML('star')}${fwd}${card}${ask}
    ${t.length?`<div class="sec"><h3>${esc(L('الأسئلة والأجوبة','Questions and answers'))}</h3>${talkHTML(x,true)}</div>`:''}${reviewHTML(x)}${addsHTML(x)}${maintHTML(x)}${seenHTML(x)}
    ${act}`);
}
const snapLines=x=>{
  const o=[];const P=(a,e,v)=>{if(v!=null&&v!=='')o.push([L(a,e),String(v)])};
  isCashMove(x)?P('الفرع','Branch',whereS(x)):P('القسم','Department',deptL(itemDept(x)));P('التاريخ','Date',x.date+' '+fmtTime(x.at));if(['inc','quick'].includes(x.t))P('رقم الملاحظة','Note number',x.no);
  if(x.t==='inc'){P('النوع','Type',lab(KINDS,x.kind));if(x.dev)P('الجهاز','Device',[x.devName,x.dev].filter(Boolean).join(' · '));P('الطبق','Plate',x.item);P('الطاولة','Table',x.table);P('الموظف','Staff',x.staff);P('الخسارة (ريال)','Lost (SAR)',x.value!=null?sar(x.value):'')}
  if(x.t==='cash'){P('الوردية','Shift',lab(SHIFTS,x.shift));P('الفعلي','Actual',sar(cashSales(x)));P('فودكس','Foodics',sar(num(x.foodics)));P('الفرق','Difference',num(x.diff)!=null?sgn(x.diff):'')}
  if(['ret','waste','exp'].includes(x.t)){P('المورد','Supplier',x.shop);P('الصنف','Item',[x.item,x.qty].filter(Boolean).join(' × '));P('القيمة','Value',sar(num(x.amount)))}
  if(x.t==='dep'){P('المستلم','Received',sar(num(x.recv)));P('المودع','Deposited',sar(num(x.amount)));P('الفرق','Difference',sgn(num(x.diff)||0));P('البنك','Bank',x.bank)}
  if(x.t==='buy'){P('المورد','Supplier',x.shop);P('المبلغ','Amount',sar(num(x.amount)))}
  if(x.t==='pen'||x.t==='hr'){P('الموظف','Employee',x.emp);P('الجزاء','Penalty',lab(PEN,x.type))}
  return o;
};
async function itemDo(kind){
  const r=openRef,x=r&&findItem(r);if(!x||!fs||!fbUser)return;
  const ref=fs.doc(`depts/${r.d}/${r.c}/${r.id}`),now=Date.now(),me1={by:fbUser.uid,byName:myName(),at:now};
  const msg=(t,bad)=>itSay(kind,t,bad),txt=id=>($(id)&&$(id).value.trim())||'';
  /* the photos and PDFs added to this question, answer or note */
  const pk=makePicker({ask:'tAsk',ans:'tAns',add:'tAdd',fwd:'tFwd',mt:'tMt'}[kind]||'tAsk'),has=!['star','retno','chk'].includes(kind)&&pk.items.length>0,ATT='📎 '+L('مرفق','Attachment');
  const up=async()=>{if(!has)return [];msg(L('جاري الإرسال…','Sending…'));const f=await saveFiles(`depts/${r.d}/tfiles`,pk.items,{c:r.c,ref:r.id});if(!f.files.length||f.lost||f.big)throw Object.assign(new Error('files'),{code:'files'});return f.files};
  const inbox=(to,data,id)=>(id?fs.doc(`users/${to}/inbox/${id}`):fs.collection(`users/${to}/inbox`).doc()).set(Object.assign({from:fbUser.uid,fromName:myName(),ref:{c:r.c,d:r.d,id:r.id},at:now,read:false},data));
  try{
    if(kind==='ask'){const q=txt('itAsk')||(has?ATT:'');if(!q)return msg(L('اكتب سؤالك','Write your question'),1);
      const files=await up();
      await ref.update({talk:FV.arrayUnion(Object.assign({k:'ask',text:q,files},me1)),talkAt:now,askers:FV.arrayUnion(fbUser.uid)});
      await inbox(x.uid,{kind:'ask',text:q,files,title:itemTitle(x)});msg(L('أُرسل السؤال ✓','Question sent ✓'))}
    else if(kind==='mnote'){const q=txt('itAsk')||(has?ATT:'');if(!q)return msg(L('اكتب الملاحظة','Write the note'),1);
      const files=await up();
      await ref.update({talk:FV.arrayUnion(Object.assign({k:'mnote',text:q,files},me1)),talkAt:now});msg(L('أُضيفت الملاحظة تحت التقرير ✓','Note added under the report ✓'))}
    else if(kind==='ans'){const a=txt('itAns')||(has?ATT:'');if(!a)return msg(L('اكتب جوابك','Write your answer'),1);
      const files=await up();
      await ref.update({talk:FV.arrayUnion(Object.assign({k:'ans',text:a,files},me1)),talkAt:now});
      for(const u of (x.askers||[]).filter(u=>u!==fbUser.uid))await inbox(u,{kind:'reply',text:a,files,title:itemTitle(x)}).catch(()=>{});
      msg(L('أُرسل الجواب ✓','Answer sent ✓'))}
    else if(kind==='add'){const a=txt('itAdd')||(has?ATT:'');if(!a)return msg(L('اكتب الملاحظة','Write the note'),1);
      const files=await up();
      await ref.update({adds:FV.arrayUnion({text:a,at:now,files}),addsAt:now});msg(L('أُضيفت ✓','Added ✓'))}
    else if(kind==='retno'){const n=txt('itRet');if(!n)return msg(L('اكتب الرقم','Write the number'),1);await ref.update({retNo:n.slice(0,60),retNoAt:now});msg(L('تم الحفظ ✓','Saved ✓'))}
    else if(kind==='mt'){
      const st=(document.querySelector('input[name=mt_st]:checked')||{}).value,a=txt('mt_text'),due=$('mt_due').value,cost=num($('mt_cost').value);
      if(!canMaint(x))return;if(!st)return msg(L('اختر المرحلة','Choose the stage'),1);
      if(st==='parts'&&!due)return msg(L('حدد متى تصل القطعة','Say when the part arrives'),1);
      if(st==='fixed'&&!a)return msg(L('اكتب ما تم إصلاحه','Write what was repaired'),1);
      const dn=txt('mt_dev')===(x.dev||'')?null:await devCheck('mt_dev',r.d);if(dn&&dn.bad)return msg(dn.bad,1);
      const files=await up(),part=txt('mt_part').slice(0,60);
      await ref.update({...(dn?{dev:dn.no,devName:dn.name}:{}),mst:st,mdue:st==='parts'?due:'',mcost:cost,mbill:txt('mt_bill'),mAt:now,mlog:[...(x.mlog||[]),Object.assign({st,text:a,files},part?{part}:{},me1)]});
      $('mt_text').value='';if($('mt_part'))$('mt_part').value='';msg(st==='fixed'?L('تم الحفظ ✓ ننتظر تأكيد المرسل','Saved ✓ Waiting for the sender to confirm'):L('تم حفظ التحديث ✓','Update saved ✓'))}
    else if(kind==='chk'){if(!canReview(x))return;await ref.update({chk:!x.chk,chkAt:x.chk?null:now,chkBy:x.chk?'':myName(),chkNote:''})}
    else if(kind==='star')await ref.update({star:!x.star,starAt:now,starBy:x.star?'':myName()});
    else if(kind==='fwd'){
      const to=$('itTo').value,q=txt('itQ'),show=$('itShow').checked;
      if(!to)return msg(L('اختر الشخص','Choose the person'),1);if(!q)return msg(L('اكتب سؤالك','Write your question'),1);
      const files=await up(),ph=(x.photos||[])[0],f0=(x.files||[]).find(f=>f.kind==='img'),pd=ph?photoCache[itemDept(x)+'/'+ph]:f0&&fileCache[filesBase(x)+'/'+f0.id];
      const snap={title:itemTitle(x),who:show?(x.byName||x.cashier||''):'',hidden:!show,lines:snapLines(x),text:String(x.detail||x.memo||x.note||x.what||x.notes||'').slice(0,1500),photo:pd&&pd.length<600000?pd:''};
      await ref.update({talk:FV.arrayUnion(Object.assign({k:'fwd',text:L(`حُوّلت إلى ${users[to]&&users[to].name||''}: `,`Forwarded to ${users[to]&&users[to].name||''}: `)+q,files},me1)),talkAt:now});
      await inbox(to,{kind:'fwd',to,text:q,files,snap},'f-'+r.c+'-'+r.id);
      msg(L('حُوّلت ✓ يصلك رده في رسائلك','Forwarded ✓ Their answer comes to your messages'))}
    ['itAsk','itAns','itAdd','itQ','itAsk'].forEach((id,n)=>{if($(id)&&['ask','ans','add','fwd','mnote'][n]===kind)$(id).value=''});if(has)pk.clear();
    delete itemCache[r.c+'/'+r.d+'/'+r.id];render();
  }catch(err){msg(err&&err.code==='files'?L('لم نتمكن من إرسال المرفق، حاول مرة ثانية','The attachment couldn\'t be sent, try again'):errText(err),1)}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-itdo]');if(!b)return;b.disabled=true;itemDo(b.dataset.itdo).finally(()=>{b.disabled=false})});

/* ---------- messages: questions, answers and forwarded items ---------- */
function inboxCard(m){
  const unread=!m.read,new_=unread?'<span class="tag n">جديدة · New</span>':'';
  const r=m.ref,att=r?filesHTML(m.files,`depts/${r.d}/tfiles`):'',open=r?`<button class="linkbtn" type="button" data-open="${esc(r.c)}|${esc(r.d)}|${esc(r.id)}">${esc(L('افتح ›','Open ›'))}</button>`:'';
  if(m.kind==='ask')return `<article class="iss msgc${unread?' unread':''}"><div class="top">${new_}<span class="tag a">${esc(L('سؤال عن','Question about'))} ${esc(m.title||'')}</span></div>
    <div class="meta">${esc(m.fromName||'')} · ${esc(fmtDay(m.at))}</div><p class="txt">${esc(m.text||'')}</p>${att}<div class="xopen">${r?`<button class="btn small" type="button" data-open="${esc(r.c)}|${esc(r.d)}|${esc(r.id)}">${esc(L('افتح وجاوب ›','Open and answer ›'))}</button>`:''}</div></article>`;
  if(m.kind==='reply')return `<article class="iss msgc${unread?' unread':''}"><div class="top">${new_}<span class="tag ok">${esc(L('جواب عن','Answer about'))} ${esc(m.title||'')}</span></div>
    <div class="meta">${esc(m.fromName||'')} · ${esc(fmtDay(m.at))}</div><p class="txt">${esc(m.text||'')}</p>${att}<div class="xopen">${open}</div></article>`;
  if(m.kind==='fwd'){const s=m.snap||{};
    return `<article class="iss msgc fwd${unread?' unread':''}" data-mid="${esc(m.id)}"><div class="top">${new_}<span class="tag a">${esc(L('محوّلة إليك للاستفسار','Forwarded to you to ask about'))}</span></div>
      <div class="meta">${esc(L('من','From'))} ${esc(m.fromName||'')} · ${esc(fmtDay(m.at))}</div>
      <p class="txt"><b>${esc(m.text||'')}</b></p>${att}
      <div class="snap"><b>${esc(s.title||'')}</b>${s.hidden?` <span class="muted">· ${esc(L('اسم المرسل مخفي','Sender\'s name hidden'))}</span>`:s.who?` <span class="muted" data-raw>· ${esc(s.who)}</span>`:''}
        <div class="kv">${(s.lines||[]).map(l=>`<div><span>${esc(l[0])}</span>${esc(l[1])}</div>`).join('')}</div>${s.text?`<p class="txt">${esc(s.text)}</p>`:''}${s.photo&&/^data:image\//.test(s.photo)?`<div class="thumbs"><img src="${esc(s.photo)}" alt="${esc(L('صورة','Photo'))}"></div>`:''}</div>
      ${(m.answers||[]).map(a=>`<div class="tk ans"><span class="tkh">${esc(L('ردك','Your answer'))} · ${esc(fmtDay(a.at))}</span><span class="tkb" data-raw>${esc(a.text)}</span></div>`).join('')}
      <label for="fa_${esc(m.id)}">${esc(L('ردك','Your answer'))}</label><textarea id="fa_${esc(m.id)}" data-fans rows="3"></textarea>${(makePicker('fw'+m.id),toolsHTML('fa_'+m.id,'fw'+m.id))}
      <button class="btn small" type="button" data-fwdans="${esc(m.id)}">${esc(L('إرسال الرد','Send the answer'))}</button><span class="msg" data-fmsg></span></article>`}
  return msgCard(m,'in');
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-fwdans]');if(!b||!fbUser)return;
  const m=myInbox().find(x=>x.id===b.dataset.fwdans),card=b.closest('article'),pk=makePicker('fw'+b.dataset.fwdans),t=card.querySelector('[data-fans]').value.trim()||(pk.items.length?'📎 '+L('مرفق','Attachment'):''),out=card.querySelector('[data-fmsg]');
  if(!m||!t){out.textContent=L('اكتب ردك','Write your answer');return}
  b.disabled=true;const now=Date.now(),r=m.ref;
  try{
    const f=pk.items.length?await saveFiles(`depts/${r.d}/tfiles`,pk.items,{c:r.c,ref:r.id}):{files:[]},files=f.files;if(f.lost||f.big)throw new Error('files');
    await fs.doc(`depts/${r.d}/${r.c}/${r.id}`).update({talk:FV.arrayUnion({k:'fans',text:t,files,by:fbUser.uid,byName:myName(),at:now}),talkAt:now});
    await fs.collection(`users/${m.from}/inbox`).doc().set({kind:'reply',from:fbUser.uid,fromName:myName(),ref:r,text:t,files,title:(m.snap&&m.snap.title)||'',at:now,read:false});
    await fs.doc(`users/${fbUser.uid}/inbox/${m.id}`).update({answers:FV.arrayUnion({text:t,at:now})}).catch(()=>{});
    const ta=$('fa_'+m.id);if(ta)ta.value='';pk.clear();note(L('أُرسل ✓','Sent ✓'),1);
  }catch(err){out.textContent=errText(err)}finally{b.disabled=false}
});

/* ---------- branches and places (main user) ----------
   Added, named and closed here; never deleted, so old reports keep their place. The rules read the same record:
   "m" says which branch a new place belongs to, "sales" and "stock" which of them send closings, returns and waste. */
$('plBar').onclick=()=>{if(plNew)loadPlaces()};
const PL_T=[['rest','مطعم','Restaurant'],['cafe','مقهى','Café'],['store','مستودع','Warehouse']];
const PL_START={rest:[['service','الصالة','Service',1],['kitchen','المطبخ','Kitchen'],['housing','السكن','Accommodation'],['warehouse','المستودع','Warehouse']],cafe:[['cafe','المقهى','Café',1],['warehouse','المستودع','Warehouse'],['housing','السكن','Accommodation']],store:[['warehouse','المستودع','Warehouse',1]]};
const plId=()=>{const c='abcdefghijkmnpqrstuvwxyz23456789',a=new Uint32Array(6);crypto.getRandomValues(a);return 'x'+[...a].map(n=>c[n%c.length]).join('')};
const plCopy=()=>JSON.parse(JSON.stringify(PLACES));
async function savePlaces(v,msg){
  v=cleanPlaces(v);const all=[...DEPTS.filter(d=>d.id[0]!=='x'),...v.depts],hasSales=b=>all.some(d=>d.b===b&&(d.sales||['service','cafe'].includes(d.cat)));
  const doc=Object.assign({at:Date.now(),by:myName()},v,{m:Object.fromEntries(v.depts.map(d=>[d.id,d.b])),sales:v.depts.filter(d=>['service','cafe'].includes(d.cat)).map(d=>d.id),stock:v.depts.filter(d=>d.cat==='warehouse'||(!hasSales(d.b)&&d.cat!=='housing')).map(d=>d.id),qafB:v.branches.filter(b=>b.brand==='QAF').map(b=>b.id)});
  say(msg,'جاري الحفظ… · Saving…');
  try{await fs.doc('config/places').set(doc);plNew=JSON.stringify(v);loadPlaces()}catch(err){say(msg,errText(err),1)}
}
/* the CEO and the operations manager read this page; only the main user changes it */
const editPlaces=()=>role==='owner'&&!viewAs;
function renderPlaces(){
  const box=$('placesBox');box.hidden=!isMgmt();if(box.hidden)return;
  $('v-places').classList.toggle('readonly',!editPlaces());
  const n=b=>Object.values(users).filter(u=>userBranches(u).includes(b)&&!['off','pending'].includes(u.role)).length,k=LANG+role+BRANCHES.map(b=>n(b.id)).join();if(box.dataset.k===k)return;box.dataset.k=k;
  $('plList').innerHTML=BRANCHES.map(b=>{const own=b.id[0]==='x',ds=DEPTS.filter(d=>d.b===b.id),t=own?lab(PL_T,b.type):'';
    return `<div class="plb${b.off?' off':''}" data-plb="${esc(b.id)}"><h4>${esc(L(b.ar,b.en))}${b.off?` <span class="tag x">${esc(L('مغلق','Closed'))}</span>`:''}</h4><div class="muted">${esc([b.brand==='QAF'?L('قاف','Qaf'):L('كنزو','Kenzo'),t,L(`الموظفون: ${n(b.id)}`,`Staff: ${n(b.id)}`)].filter(Boolean).join(' · '))}</div>
      ${ds.map(d=>{const h=PLACES.hideD.includes(d.id);return `<div class="tkp"><span>${esc(deptS(d.id))}${h?` <span class="tag x">${esc(L('مغلق','Closed'))}</span>`:''}</span>${!editPlaces()||b.off||d.sales||(!h&&ds.filter(z=>!PLACES.hideD.includes(z.id)).length<2)?'':`<button type="button" class="linkbtn" data-pld="${esc(d.id)}">${esc(h?L('افتحه','Open it'):L('أغلقه','Close it'))}</button>`}</div>`}).join('')}
      <div class="chips"${editPlaces()?'':' hidden'}>${b.off?'':`<button type="button" class="btn ghost small" data-pladd>${esc(L('➕ أضف مكاناً','➕ Add a place'))}</button>`}<button type="button" class="linkbtn" data-ploff>${esc(b.off?L('افتح الفرع','Open the branch'):L('أغلق الفرع','Close the branch'))}</button></div></div>`}).join('');
}
$('plList').addEventListener('click',e=>{
  if(role!=='owner'||viewAs)return;const box=e.target.closest('[data-plb]');if(!box)return;const id=box.dataset.plb,v=plCopy();
  const flip=(k,x)=>{v[k]=v[k].includes(x)?v[k].filter(y=>y!==x):[...v[k],x]};
  const arm=(b,t)=>{if(b.dataset.armed==='1')return true;b.dataset.armed='1';const o=b.textContent;b.textContent=t;setTimeout(()=>{if(b.isConnected){b.dataset.armed='';b.textContent=o}},5000);return false};
  const d=e.target.closest('[data-pld]');if(d){if(!PLACES.hideD.includes(d.dataset.pld)&&!arm(d,L('اضغط مرة ثانية للإغلاق','Tap again to close it')))return;flip('hideD',d.dataset.pld);savePlaces(v,'plMsg');return}
  const o=e.target.closest('[data-ploff]');if(o){
    if(!PLACES.hideB.includes(id)){
      const s=Object.values(users).filter(u=>userBranches(u).includes(id)&&!['off','pending'].includes(u.role)).map(u=>u.name||u.email);
      if(s.length)return say('plMsg',L('انقل موظفيه أو أوقفهم أولاً: ','Move or stop its staff first: ')+s.slice(0,8).join(L('، ',', ')),1);
      if(!arm(o,L('اضغط مرة ثانية لإغلاق الفرع','Tap again to close the branch')))return}
    flip('hideB',id);savePlaces(v,'plMsg');return}
  if(e.target.closest('[data-pladd]')){
    const old=box.querySelector('.pladd');if(old){old.remove();return}
    box.insertAdjacentHTML('beforeend',`<div class="pladd"><div class="grid"><div><label for="pa_t">${esc(L('النوع','Type'))}</label><select id="pa_t">${opts(Object.entries(PL_CAT).map(([k,x])=>[k,...x]),'')}</select></div><div><label for="pa_ar">${esc(L('الاسم بالعربي','Name in Arabic'))}</label><input id="pa_ar" maxlength="40"></div><div><label for="pa_en">${esc(L('الاسم بالإنجليزي','Name in English'))}</label><input id="pa_en" maxlength="40" dir="ltr"></div></div><button type="button" class="btn small" data-plsave style="margin-top:10px">${esc(L('أضف المكان','Add the place'))}</button></div>`);langify(box);box.querySelector('#pa_ar').focus();return}
  if(e.target.closest('[data-plsave]')){
    const ar=val('pa_ar'),en=val('pa_en');if(!ar)return say('plMsg','اكتب الاسم بالعربي · Write the name in Arabic',1);
    v.depts.push({id:plId()+'-1',b:id,cat:$('pa_t').value,ar,en:en||ar});savePlaces(v,'plMsg')}
});
const plStart=()=>{$('pn_places').innerHTML=PL_START[$('pn_type').value].map((x,i)=>`<label class="check"><input type="checkbox" data-pn="${i}" checked${x[3]?' disabled':''}><span>${esc(L(x[1],x[2]))}</span></label>`).join('')};
$('pn_type').innerHTML=opts(PL_T,'rest');$('pn_brand').innerHTML=opts([['KENZO','كنزو','Kenzo'],['QAF','قاف','Qaf']],'KENZO');$('pn_type').addEventListener('change',plStart);plStart();
$('pnBtn').onclick=()=>{
  if(role!=='owner'||viewAs)return;const ar=val('pn_ar'),en=val('pn_en'),t=$('pn_type').value;
  if(!ar||!en)return say('pnMsg','اكتب الاسم بالعربي والإنجليزي · Write the name in Arabic and English',1);
  if(BRANCHES.some(b=>norm(b.ar)===norm(ar)||norm(b.en)===norm(en)))return say('pnMsg','يوجد فرع بهذا الاسم · There is already a branch with this name',1);
  const v=plCopy(),id=plId();v.branches.push({id,ar,en,brand:$('pn_brand').value,type:t});
  PL_START[t].forEach((x,i)=>{if($('pn_places').querySelector(`[data-pn="${i}"]`).checked)v.depts.push({id:id+'-'+(i+1),b:id,cat:x[0],ar:x[1],en:x[2]})});
  savePlaces(v,'pnMsg');
};

/* ---------- working hours of each branch (main user) ---------- */
const HOUR_BR=BRANCHES.filter(b=>HOURS0[b.id]&&!b.off);
const clock=h=>`${pad(Math.floor(h))}:${pad(Math.round(h%1*60))}`;
function renderHours(){
  renderAppsBox();
  const box=$('hoursBox');box.hidden=!isMgmt();if(!isMgmt())return;
  const k=JSON.stringify(HOURS)+LANG+role;if(box.dataset.k===k)return;box.dataset.k=k;
  $('hoursRows').innerHTML=HOUR_BR.map(b=>{const [o,c]=hoursOf(b.id);if(!editPlaces())return `<div class="tkp"><b>${esc(brL(b.id))}</b><span dir="ltr">${esc(o)} – ${esc(c)}</span></div>`;return `<div class="hrow"><b>${esc(brL(b.id))}</b><div><label for="ho_${b.id}">${esc(L('يفتح','Opens'))}</label><input type="time" id="ho_${b.id}" value="${o}"></div><div><label for="hc_${b.id}">${esc(L('يقفل','Closes'))}</label><input type="time" id="hc_${b.id}" value="${c}"></div><small>${esc(L(`التقارير المرسلة حتى ${clock(dayStart(b.id))} تُحسب لليوم السابق`,`Reports sent until ${clock(dayStart(b.id))} count for the day before`))}</small></div>`}).join('');
}
$('hoursSave').onclick=async()=>{
  if(role!=='owner')return;const h=Object.assign({},HOURS);
  for(const b of HOUR_BR){const o=$('ho_'+b.id).value,c=$('hc_'+b.id).value;if(!o||!c||o===c)return say('hoursMsg',L('اكتب وقت الفتح والإقفال لكل فرع','Fill in the opening and closing time of every branch'),1);h[b.id]={open:o,close:c}}
  $('hoursSave').disabled=true;
  try{await fs.doc('config/hours').set(h);say('hoursMsg',L('تم الحفظ ✓ التقارير القديمة لم تتغير','Saved ✓ Old reports have not changed'))}catch(err){say('hoursMsg',errText(err),1)}finally{$('hoursSave').disabled=false}
};

/* ---------- view as an employee: the main user picks a person, or a role and branch nobody has yet ---------- */
function renderViewAs(){
  const list=Object.entries(users).filter(([,u])=>u.role!=='owner'&&ACTIVE_ROLES.includes(u.role)).sort((a,b)=>String(a[1].name||'').localeCompare(String(b[1].name||'')));
  $('vaList').innerHTML=waiting(Object.keys(users).length>0,list.map(([id,u])=>`<button type="button" class="irow" data-raw data-va="${esc(id)}"><b class="t">${esc(u.name||u.email||'')}</b><small>${esc(roleText(u))}</small></button>`).join(''),'لا يوجد موظفون بعد · No employees yet');
}
const VA_ROLES=ROLES.filter(r=>!['pending','off'].includes(r[0]));
$('va_role').innerHTML=opts(VA_ROLES,'',CHOOSE);
function vaBoxes(){const r=$('va_role').value,staff=STAFF_ROLES.includes(r),need=needBr(r);$('va_brBox').hidden=!need;if(need){const h=opts(BR.filter(b=>!(BRANCHES.find(x=>x.id===b[0])||{}).off&&!brErr(r,b[0])),'',CHOOSE);if($('va_branch').dataset.h!==h){$('va_branch').innerHTML=h;$('va_branch').dataset.h=h}}}
$('va_role').addEventListener('change',vaBoxes);vaBoxes();
$('vaGo').onclick=()=>{const r=$('va_role').value,b=$('va_brBox').hidden?'':$('va_branch').value;if(!r)return say('vaMsg','اختر الوظيفة · Choose the role',1);if(!$('va_brBox').hidden&&!b)return say('vaMsg','اختر الفرع · Choose the branch',1);if(role==='owner'&&!viewAs)openAs({role:r,branch:b})};
$('vaList').addEventListener('click',e=>{const b=e.target.closest('[data-va]');if(b&&role==='owner'&&!viewAs)openAs({uid:b.dataset.va})});
$('viewExit').onclick=()=>openAs(null);

/* ---------- Important ★ ---------- */
/* "Important" at the top of every section: the starred items of that section, whatever the period or filter below */
const STAR_IN={
  notes:()=>allItems().filter(x=>x.t==='inc'||x.t==='quick'),
  crew:crewNotes,
  maint:()=>rows('notes').filter(isMt),
  today:()=>[...allItems().filter(x=>x.t==='rep'),...rows('money').filter(x=>x.t==='cash')],
  finance:()=>[...allCash(),...allDeps()],
  buys:()=>[...allBuys(),...allStock()],
  penalties:()=>rows('staff')
};
let starIn='';
const starNav=()=>NAV.find(n=>n.id==='star').ok();
function drawStarIn(){
  const v=current,f=STAR_IN[v];if(starIn&&starIn!==v){const o=$('v-'+starIn);if(o)o.classList.remove('staron');starIn=''}
  if(!f)return;const sec=$('v-'+v),l=f().filter(x=>x.star).sort((a,b)=>(b.starAt||0)-(a.starAt||0));
  const row=sec.querySelector(':scope>.fbar');let bar=sec.querySelector('.starbar');
  if(!bar){if(row){row.insertAdjacentHTML('beforeend','<div class="starbar" data-raw></div>');row.insertAdjacentHTML('afterend',`<div class="starlist" id="sl_${v}" data-raw></div>`)}else sec.insertAdjacentHTML('afterbegin',`<div class="starbar ntabs two" role="group" data-raw></div><div class="starlist" id="sl_${v}" data-raw></div>`);bar=sec.querySelector('.starbar')}
  if(!starNav()&&!l.length)starIn='';
  /* on the notes page Important is inside the filter */
  bar.hidden=row?!l.length&&starIn!==v:(!starNav()&&!l.length)||(v==='notes'&&starIn!=='notes');
  const on=starIn===v,k=LANG+on+l.length;sec.classList.toggle('staron',on);
  if(bar.dataset.k!==k){bar.dataset.k=k;bar.innerHTML=row?(on?`<button type="button" class="starone" data-stin=""><span class="stx">★</span> ${esc(L('المهم فقط. اضغط لإظهار الكل','Important only. Tap to show all'))}</button>`:`<button type="button" class="starone" data-stin="1" aria-label="${esc(L('المهم','Important'))}"><span class="stx">★</span> <b>${l.length}</b></button>`):`<button type="button" class="ntab" data-stin="" aria-pressed="${!on}">${esc(L('الكل','All'))}</button><button type="button" class="ntab" data-stin="1" aria-pressed="${on}"><span class="stx">★</span> ${esc(L('المهم','Important'))}<b>${l.length}</b></button>`}
  if(on)keepTyping('sl_'+v,l.map(x=>itemRow(x)).join('')||`<div class="empty">${esc(L('لا يوجد شيء في المهم هنا. افتح أي ملاحظة أو تقرير واضغط ☆','Nothing here yet. Open any note or report and tap ☆'))}</div>`);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-stin]');if(!b)return;const on=b.dataset.stin==='1';starIn=on?current:'';if(!on)$('v-'+current).classList.remove('staron');drawStarIn();const n=document.querySelector(`#v-${current} [data-stin="${on?'1':''}"]`);if(n)n.focus({preventScroll:true})});
function renderStar(){
  const list=TALK_C.flatMap(c=>rows(c)).filter(x=>x.star).sort((a,b)=>(b.starAt||0)-(a.starAt||0));
  keepTyping('starList',waiting(ready('notes'),list.map(x=>itemRow(x)).join(''),'لا يوجد شيء في المهم. افتح أي ملاحظة أو تقرير واضغط ☆ · Nothing here yet. Open any note or report and tap ☆'));
}


/* ======================================================================
   Deposits, returns/waste/expiry, search, details behind every number, vertical choices
   ====================================================================== */

/* ---------- bank deposits ---------- */
/* names to pick from in a penalty: the chosen branch only */
function drawEmp(){const b=deptOf($('p_dept').value).b;$('empList').innerHTML=uniq([...branchPeople(b).filter(p=>!fbUser||p.id!==fbUser.uid).map(p=>p.name),...allStaff().filter(x=>deptOf(itemDept(x)).b===b).map(x=>String(x.emp||'').trim())].filter(Boolean)).map(n=>`<option value="${esc(n)}"></option>`).join('')}
$('p_dept').addEventListener('change',drawEmp);$('d_dept').addEventListener('change',extraDefaults);

/* deposits sent before December 2026 also say the job of who gave the cash, and the bank */
const FROM_ROLES=[['cashier','كاشير','Cashier'],['brhead','مسؤول الفرع','Branch officer'],['brmgr','مدير الفرع','Branch manager'],['brsup','مشرف الفرع','Branch supervisor'],['other','آخر','Other']];
function calcDep(){
  const r=num($('y_recv').value),a=num($('y_amount').value),d=r!=null&&a!=null?Math.round((a-r)*100)/100:null;
  $('y_diff').textContent=d==null?'—':sgn(d)+' SAR';$('y_diff').className=d==null?'':d<0?'neg':d>0?'pos':'zero';
  $('y_names').innerHTML=uniq([...allDeps().filter(x=>deptOf(itemDept(x)).b===deptOf($('y_dept').value).b).map(x=>x.from),...Object.values(users).filter(u=>[...BR_ROLES,'cashier'].includes(u.role)&&userBranches(u).includes(deptOf($('y_dept').value).b)).map(u=>u.name)].filter(Boolean)).map(n=>`<option value="${esc(n)}"></option>`).join('');
  return d;
}
$('fy').addEventListener('input',e=>{if(/^y_(recv|amount)$/.test(e.target.id))calcDep()});
$('fy').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  const dept=$('y_dept').value,recv=num($('y_recv').value),amount=num($('y_amount').value),d=calcDep(),bad=(t,id)=>{say('yMsg',t,1);if(id)$(id).focus()};
  if(!depSendDepts().includes(dept))return bad('اختر الفرع · Choose the branch');
  if(!val('y_from'))return bad('اكتب اسم من سلّمك الكاش · Write who gave you the cash','y_from');
  if(!(recv>0))return bad('أدخل المبلغ المستلم · Enter the amount received','y_recv');
  if(!(amount>0))return bad('أدخل المبلغ المودع · Enter the amount deposited','y_amount');
  if(d&&!val('y_note'))return bad('يوجد فرق: اكتب تفسيره · There is a difference: explain it','y_note');
  if(!yPick.items.length)return bad('إيصال الإيداع مطلوب: صورة أو PDF · The deposit slip is required: a photo or PDF');
  if(!dateOk('y_date','yMsg'))return;
  const btn=$('yBtn');
  if(allDeps().some(x=>!x.void&&x.dept===dept&&x.date===$('y_date').value&&num(x.amount)===amount)&&!sureTwice(btn))return bad('إيداع بنفس الفرع والمبلغ والتاريخ موجود. اضغط مرة ثانية إذا كان إيداعاً آخر · A deposit with the same branch, amount and date is already in. Tap again if this is another one.');
  btn.disabled=true;say('yMsg','جاري الإرسال… · Sending…');
  try{
    const fr=await saveFiles(`depts/${dept}/dfiles`,yPick.items);
    if(!fr.files.length)return bad('لم نتمكن من حفظ الإيصال، حاول مرة ثانية · The slip couldn\'t be saved, try again');
    const linked=heldCash().filter(x=>depSel.has(x.id)&&itemDept(x)===dept),ref=fs.collection(`depts/${dept}/deps`).doc();
    const r=await save(ref,{t:'dep',hands:linked.map(x=>x.id),date:$('y_date').value,at:Date.now(),dept,uid:fbUser.uid,byName:myName(),byRole:role,from:val('y_from'),recv,amount,diff:d,note:val('y_note'),files:fr.files,void:false});
    for(const x of linked)await Promise.race([fs.doc(`depts/${dept}/hand/${x.id}`).update({st:'dep',dep:ref.id,depAt:Date.now()}),new Promise(z=>setTimeout(z,6000))]);
    depSel.clear();$('fy').dataset.linked='';linkDep();
    ['y_from','y_recv','y_amount','y_note'].forEach(i=>$(i).value='');yPick.clear();calcDep();saveDraft();
    say('yMsg',r==='queued'||fr.queued?QUEUED:'تم إرسال الإيداع ✓ · Deposit sent');
  }catch(err){say('yMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- cash handover: one person gives, another counts it, then it goes to the bank ----------
   What the giver wrote never changes. The receiver writes the amount they counted; every count is kept. */
const handDiff=x=>x.recv==null?0:Math.round((x.recv-x.gave)*100)/100;
function handState(x){
  if(x.void)return `<span class="tag x">${esc(L('ملغاة','Cancelled'))}</span>`;
  const d=handDiff(x),D=d?` <span class="tag r">${esc(L('فرق','Difference'))} <span dir="ltr">${esc(sgn(d))}</span></span>`:'';
  return (x.st==='dep'?`<span class="tag ok">✓ ${esc(L('أُودع في البنك','Deposited'))}</span>`:x.st==='recv'?`<span class="tag a">${esc(L('استُلم، لم يُودع بعد','Received, not deposited yet'))}</span>`:`<span class="tag a">${esc(L('بانتظار الاستلام','Waiting to be received'))}</span>`)+D;
}
/* the cash of one day, or of a period: "from" is only there when it is more than one day */
const daysAr=n=>n===2?'يومين':n<=10?n+' أيام':n+' يوماً';
const handDays=x=>!x.from||x.from===x.date?dayName(x.date)+' '+x.date:L(`من ${x.from} إلى ${x.date} (${daysAr(daysBetween(x.from,x.date))})`,`${x.from} to ${x.date} (${daysBetween(x.from,x.date)} days)`);
function handCard(x,act){
  const R=(a,e,v)=>v===''||v==null?'':`<tr><td>${esc(L(a,e))}</td><td>${v}</td></tr>`,T=v=>esc(String(v||''));
  return `<article class="sec hcard" data-raw data-hid="${esc(x.id)}" data-hdept="${esc(itemDept(x))}"><div class="deth"><h3>${esc(brL(deptOf(itemDept(x)).b))}</h3><b class="amt">${riyal(x.gave)}</b></div><div class="top">${handState(x)}</div>
    <table class="dtl">${R('سلّمه','Handed over by',T(x.byName))}${R('كاش','Cash of',T(handDays(x)))}${R('وقت التسليم','Handed over at',T(fmtDay(x.at)))}${R('سلّمه إلى','Given to',T(x.toName))}${R('ملاحظة المسلِّم','Giver\'s note',T(x.note))}
    ${x.recv!=null?R('استلمه','Received by',T(x.recvBy)+' · '+T(fmtDay(x.recvAt)))+R('المبلغ بعد العدّ','Amount counted',riyal(x.recv))+R('ملاحظة المستلم','Receiver\'s note',T(x.recvNote)):''}
    ${(x.log||[]).length>1?R('عدّ سابق','Earlier counts',x.log.slice(0,-1).map(l=>`${riyal(l.recv)} · ${T(fmtDay(l.at))}`).join('<br>')):''}</table>${filesHTML(x.files,filesBase(x))}${act||''}</article>`;
}
function renderHand(){
  drawDepTo();
  needFrom(addDays(bizDate(),-30));
  const h=$('h_date');if(!hTo&&!hFrom)$('h_from').value=h.value;if(!$('h_from').value||$('h_from').value>h.value)$('h_from').value=h.value;$('h_from').max=h.max=bizDate();
  const a=$('h_from').value,d=h.value,one=a===d,mine=allCash().filter(c=>!c.void&&c.uid===fbUser.uid&&c.date>=a&&c.date<=d&&c.dept===$('h_dept').value);if(a)needFrom(a);
  $('h_days').textContent=a&&d?one?L('كاش يوم واحد: ','One day\'s cash: ')+dayName(d)+' '+d:L(`كاش ${daysAr(daysBetween(a,d))}: من ${dayName(a)} ${a} إلى ${dayName(d)} ${d}`,`Cash of ${daysBetween(a,d)} days: ${dayName(a)} ${a} to ${dayName(d)} ${d}`):'';
  $('hHint').textContent=mine.length?one?L(`كاش تقفيلاتك لهذا اليوم: ${sar(sum(mine,c=>c.cash))} ريال`,`Cash in your closings of this day: ${sar(sum(mine,c=>c.cash))} SAR`):L(`كاش تقفيلاتك لهذه الأيام: ${sar(sum(mine,c=>c.cash))} ريال (${mine.length} تقفيل)`,`Cash in your closings of these days: ${sar(sum(mine,c=>c.cash))} SAR (${mine.length} closings)`):'';
  const l=rows('hand').filter(x=>x.uid===fbUser.uid).sort(sortInc).slice(0,40);
  keepTyping('hdList',waiting(ready('hand'),l.map(x=>handCard(x,x.st==='sent'&&!x.void?`<div><button class="x" type="button" data-hvoid>${esc(L('إلغاء التسليم','Cancel this handover'))}</button></div>`:'')).join(''),'لم تسلّم أي كاش بعد · Nothing handed over yet'));
}
/* most handovers are one day's: until the last day is chosen by hand it follows the first */
let hFrom=false,hTo=false;
$('h_from').addEventListener('change',()=>{hFrom=true;const a=$('h_from').value,h=$('h_date');if(a&&(!hTo||a>h.value)){h.value=a;h.dataset.picked=bizDate()}renderHand()});
$('h_date').addEventListener('change',()=>{hTo=true;$('h_date').dataset.picked=bizDate();const h=$('h_date').value;if(h&&$('h_from').value>h)$('h_from').value=h;renderHand()});
$('h_dept').addEventListener('change',()=>renderHand());
$('fh').addEventListener('submit',async e=>{
  e.preventDefault();if(!fs||!fbUser)return;
  const dept=$('h_dept').value,gave=num($('h_amount').value),bad=(m,id)=>{say('hdMsg',m,1);if(id)$(id).focus()};
  if(!handSendDepts().includes(dept))return bad('اختر الفرع · Choose the branch');
  if(!(gave>0))return bad('أدخل المبلغ الذي سلّمته · Enter the amount you handed over','h_amount');
  const toP=receiversOf(deptOf(dept).b).find(p=>p.id===$('h_to').value);
  if(!toP)return bad('اختر من يستلم الكاش · Choose who receives the cash','h_to');
  const from=$('h_from').value,date=$('h_date').value;
  if(!from||!date)return bad('اختر التاريخ · Choose the date',from?'h_date':'h_from');
  if(!dateOk('h_date','hdMsg'))return;
  const btn=$('hdBtn');
  if(allHand().some(x=>x.uid===fbUser.uid&&x.dept===dept&&!x.void&&x.date===date&&(x.from||x.date)===from&&x.gave===gave)&&!sureTwice(btn))return bad('سجّلت نفس المبلغ لنفس اليوم. اضغط مرة ثانية إذا كان تسليماً آخر · The same amount is already in for this day. Tap again if this is another handover.');
  btn.disabled=true;say('hdMsg','جاري الإرسال… · Sending…');
  try{
    /* the receiver opens the attachments too, so each one says who that is */
    const fr=await saveFiles(`depts/${dept}/hfiles`,hPick.items,{to:toP.id});if(fr.lost||fr.big)throw Object.assign(new Error('files'),{code:'files'});
    const r=await save(fs.collection(`depts/${dept}/hand`).doc(),{t:'hand',st:'sent',date,...(from!==date?{from}:{}),files:fr.files,at:Date.now(),dept,uid:fbUser.uid,byName:myName(),byRole:role,gave,toUid:toP.id,toName:toP.name,note:val('h_note'),void:false});
    ['h_amount','h_to','h_note'].forEach(i=>$(i).value='');hPick.clear();hFrom=hTo=false;$('h_date').dataset.picked='';freshDate('h_date');renderHand();saveDraft();
    say('hdMsg',r==='queued'?QUEUED:'تم تسجيل التسليم ✓ ينتظر تأكيد المستلم · Recorded ✓ Waiting for the receiver to confirm');
  }catch(err){say('hdMsg',err&&err.code==='files'?'تعذّر إرسال المرفق، حاول مرة ثانية · The attachment could not be sent, try again':errText(err),1)}finally{btn.disabled=false}
});
/* the receiver's page: cash to confirm, cash they hold, then the deposit */
let depSel=new Set();
const heldCash=()=>allHand().filter(x=>x.st==='recv'&&x.recvUid===(fbUser&&fbUser.uid)).sort(sortInc);
function renderDepPage(){
  needFrom(addDays(bizDate(),-30));
  const uid=fbUser&&fbUser.uid,wait=allHand().filter(x=>x.st==='sent'&&forMe(x)).sort(sortInc),held=heldCash();
  [...depSel].forEach(id=>{if(!held.some(x=>x.id===id))depSel.delete(id)});
  keepTyping('dpWait',(wait.length?`<h3 class="grp todo">${esc(L('كاش ينتظر استلامك','Cash waiting for you'))} <span class="cnt">${wait.length}</span></h3>`+wait.map(x=>handCard(x,`<div class="resolve2"><label for="hr_${esc(x.id)}">${esc(L('عدّ الكاش واكتب المبلغ الفعلي','Count the cash and write the real amount'))}</label><input id="hr_${esc(x.id)}" data-hrecv type="number" inputmode="decimal" min="0" step="0.01"><label for="hn_${esc(x.id)}">${esc(L('ملاحظة (مطلوبة إذا اختلف المبلغ)','Note (required if the amount differs)'))}</label><input id="hn_${esc(x.id)}" data-hnote><button class="btn" type="button" data-hok>${esc(L('استلمت هذا المبلغ','I received this amount'))}</button><p class="msg near" data-hmsg></p></div>`)).join(''):'')
    +(held.length?`<h3 class="grp todo">${esc(L('كاش عندك، لم يُودع بعد','Cash you hold, not deposited yet'))} <span class="cnt">${held.length}</span></h3><p class="hint">${esc(L('علّم على ما ستودعه، ثم أكمل الإيداع بالأسفل.','Tick what you are depositing, then complete the deposit below.'))}</p>`+held.map(x=>handCard(x,`<label class="check"><input type="checkbox" data-hsel="${esc(x.id)}"${depSel.has(x.id)?' checked':''}><span>${esc(L('أودع هذا المبلغ الآن','Deposit this now'))}</span></label>
      <details class="more"><summary>${esc(L('أخطأت في العدّ؟','Counted it wrong?'))}</summary><div class="resolve2"><label for="hr_${esc(x.id)}">${esc(L('المبلغ الصحيح','The right amount'))}</label><input id="hr_${esc(x.id)}" data-hrecv type="number" inputmode="decimal" min="0" step="0.01"><label for="hn_${esc(x.id)}">${esc(L('السبب','Reason'))}</label><input id="hn_${esc(x.id)}" data-hnote><button class="btn ghost" type="button" data-hok>${esc(L('حفظ العدّ الجديد','Save the new count'))}</button><p class="msg near" data-hmsg></p></div></details>`)).join(''):''));
  const nr=noReceiver();$('dpOld').hidden=!nr.length;
  $('dpOld').innerHTML=nr.length?`<details class="more"><summary>${esc(L(`تسليمات قديمة بدون مستلم مسجل (${nr.length})`,`Old handovers without a registered receiver (${nr.length})`))}</summary><div class="inmore"><p>${esc(L('ليست لك. اسم المستلم مكتوب كتابة، قبل أن يصير الاختيار من القائمة. يلغيها من سلّمها من صفحة تسليم الكاش، ثم يسجلها من جديد ويختار المستلم من القائمة.','These are not for you. The receiver\'s name was typed, before it was chosen from the list. Whoever handed it over cancels it on the cash handover page, then records it again and chooses the receiver from the list.'))}</p>${nr.map(x=>handCard(x)).join('')}</div></details>`:'';
  linkDep();
}
/* ticked handovers fill the deposit form and lock what they decide */
function linkDep(){
  const s=heldCash().filter(x=>depSel.has(x.id)),on=s.length>0;
  ['y_from','y_recv'].forEach(i=>$(i).readOnly=on);
  if(on){$('y_dept').value=itemDept(s[0]);$('y_dept').disabled=true;$('y_from').value=uniq(s.map(x=>x.byName)).join('، ');$('y_recv').value=Math.round(sum(s,x=>x.recv)*100)/100;$('fy').dataset.linked='1'}
  else if($('fy').dataset.linked){$('fy').dataset.linked='';['y_from','y_recv'].forEach(i=>$(i).value='');$('y_dept').disabled=depSendDepts().length<2}
  $('yLinked').textContent=on?L(`مرتبط بـ ${s.length} تسليم، المجموع ${sar(sum(s,x=>x.recv))} ريال`,`Linked to ${s.length===1?'1 handover':s.length+' handovers'}, total ${sar(sum(s,x=>x.recv))} SAR`):'';
  calcDep();
}
$('dpWait').addEventListener('change',e=>{const c=e.target.closest('[data-hsel]');if(!c)return;const x=heldCash().find(v=>v.id===c.dataset.hsel);
  if(c.checked){const o=heldCash().find(v=>depSel.has(v.id));if(o&&itemDept(o)!==itemDept(x)){c.checked=false;note('كل إيداع لفرع واحد · Each deposit is for one branch');return}depSel.add(x.id)}else depSel.delete(x.id);linkDep()});
document.addEventListener('click',async e=>{
  const ok=e.target.closest('[data-hok]'),vd=e.target.closest('[data-hvoid]');if((!ok&&!vd)||!fs||!fbUser)return;
  const card=e.target.closest('[data-hid]'),ref=fs.doc(`depts/${card.dataset.hdept}/hand/${card.dataset.hid}`),b=ok||vd;
  if(vd){if(!sureTwice(vd)){vd.textContent=L('اضغط مرة ثانية للتأكيد','Tap again to confirm');return}vd.disabled=true;try{await ref.update({void:true,voidAt:Date.now()})}catch(err){vd.disabled=false;note(errText(err))}return}
  const x=allHand().find(v=>v.id===card.dataset.hid),recv=num(card.querySelector('[data-hrecv]').value),nt=card.querySelector('[data-hnote]').value.trim(),m=card.querySelector('[data-hmsg]'),bad=t=>{m.textContent=t;m.dataset.tone='bad'};
  if(!x)return;if(recv==null||recv<0)return bad(L('اكتب المبلغ الذي عددته','Write the amount you counted'));
  if((recv!==x.gave||x.st==='recv')&&!nt)return bad(L('اكتب ملاحظة تشرح الفرق أو التعديل','Write a note about the difference or the change'));
  b.disabled=true;const now=Date.now();
  try{await ref.update({st:'recv',recv,recvUid:fbUser.uid,recvBy:myName(),recvAt:now,recvNote:nt,log:[...(x.log||[]),{recv,note:nt,at:now,by:fbUser.uid}]});note(L('تم تأكيد الاستلام ✓','Receipt confirmed ✓'),1)}
  catch(err){bad(errText(err));b.disabled=false}
});

/* ---------- returns to the supplier, waste and expiry (warehouse and main kitchen) ---------- */
const STOCK_T=[['ret','إرجاع للمورد','Return to the supplier'],['waste','هدر','Waste'],['exp','انتهاء صلاحية','Expired']];
$('d_kind').innerHTML=opts([['drink','مشروب','Drink'],['meal','وجبة','Meal']],'drink');
$('k_type').innerHTML=opts(STOCK_T,'ret');
function stockBoxes(){const ret=$('k_type').value==='ret';$('k_shopBox').hidden=!ret;document.querySelectorAll('#fk [data-kret]').forEach(e=>e.hidden=!ret);$('k_retno').disabled=$('k_wait').checked;if($('k_wait').checked)$('k_retno').value=''}
$('k_wait').addEventListener('change',stockBoxes);
$('k_type').addEventListener('change',stockBoxes);
$('fk').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  const t=$('k_type').value,dept=$('k_dept').value,amount=num($('k_amount').value),bad=(m,id)=>{say('kMsg',m,1);if(id)$(id).focus()};
  if(!stockSendDepts().includes(dept))return bad('اختر الفرع · Choose the branch');
  if(t==='ret'&&!val('k_shop'))return bad('اكتب اسم المورد · Write the supplier\'s name','k_shop');
  if(t==='ret'&&!val('k_buyno'))return bad('اكتب رقم فاتورة شراء المنتج · Write the number of the purchase bill','k_buyno');
  if(t==='ret'&&!val('k_retno')&&!$('k_wait').checked)return bad('اكتب رقم فاتورة الإرجاع، أو علّم «لم تصل بعد» · Write the return bill number, or tick "Not issued yet"','k_retno');
  if(!val('k_item'))return bad('اكتب الصنف · Write the item','k_item');
  if(amount==null)return bad('أدخل القيمة · Enter the value','k_amount');
  if(t==='ret'&&!kPick.items.length)return bad('أضف صورة المنتج أو الفاتورة · Add a photo of the product or the bill');
  if(!dateOk('k_date','kMsg'))return;
  const btn=$('kBtn');btn.disabled=true;say('kMsg','جاري الإرسال… · Sending…');
  try{
    const fr=await saveFiles(`depts/${dept}/sfiles`,kPick.items);
    const r=await save(fs.collection(`depts/${dept}/stock`).doc(),{t,date:$('k_date').value,at:Date.now(),dept,uid:fbUser.uid,byName:myName(),byRole:role,shop:t==='ret'?val('k_shop'):'',...(t==='ret'?{buyNo:val('k_buyno'),retNo:val('k_retno')}:{}),item:val('k_item'),qty:val('k_qty'),amount,note:val('k_note'),files:fr.files,void:false});
    ['k_shop','k_item','k_qty','k_amount','k_note','k_buyno','k_retno'].forEach(i=>$(i).value='');$('k_wait').checked=false;stockBoxes();kPick.clear();saveDraft();
    say('kMsg',r==='queued'||fr.queued?QUEUED:fr.big||fr.lost?'أُرسل بدون بعض المرفقات · Sent without some attachments':'تم الإرسال ✓ · Sent',!!(fr.big||fr.lost));
  }catch(err){say('kMsg',errText(err),1)}finally{btn.disabled=false}
});
/* waste and expiry also come from the waste lines of older end-of-day reports, for those who read them */
function stockData(b,from,to){
  const inR=x=>x.date>=from&&x.date<=to&&deptOf(x.dept).b===b&&!x.void,st=allStock().filter(inR);
  const rep=latestReps(allItems().filter(x=>x.t==='rep'&&inR(x))).flatMap(r=>(r.waste||[]).map(w=>({t:w.reason==='expired'?'exp':'waste',date:r.date,at:r.at,dept:r.dept,item:w.item,qty:`${w.qty??''} ${w.unit||''}`.trim(),amount:num(w.value),note:lab(WASTE_R,w.reason),byName:r.byName,_c:'notes',id:r.id,_dept:r._dept||r.dept})));
  const by=t=>[...st.filter(x=>x.t===t),...rep.filter(x=>x.t===t)].sort(sortInc),buys=allBuys().filter(inR).sort(sortInc);
  return {buys,ret:by('ret'),waste:by('waste'),exp:by('exp'),pend:[...buys,...st].filter(x=>!x.chk).sort(sortInc)};
}
const amt=l=>sar(sum(l,v=>v.amount));
function stockFigs(b,from,to){
  const x=stockData(b,from,to);
  return fig(amt(x.buys),'المشتريات (ريال) · Purchases (SAR)',`فواتير: ${x.buys.length} · Bills: ${x.buys.length}`,'','purch')
    +fig(amt(x.ret),'إرجاع للمورد (ريال) · Returned to suppliers (SAR)',`العدد: ${x.ret.length} · Count: ${x.ret.length}`,'','ret')
    +fig(amt(x.waste),'الهدر (ريال) · Waste (SAR)',`العدد: ${x.waste.length} · Count: ${x.waste.length}`,x.waste.length?'warn':'','swaste')
    +fig(amt(x.exp),'انتهاء صلاحية (ريال) · Expired (SAR)',`العدد: ${x.exp.length} · Count: ${x.exp.length}`,x.exp.length?'bad':'','sexp')
    +fig(String(x.pend.length),'فواتير بانتظار المراجعة · Waiting to be checked',x.pend.length?`${amt(x.pend)} ريال · ${amt(x.pend)} SAR`:'',x.pend.length?'warn':'good','pend');
}
function stockHTML(b,from,to,forPdf){
  const x=stockData(b,from,to),K=(t,v)=>`<div><span>${esc(t)}</span><b>${v}</b></div>`;
  let h=forPdf?pH(L('تقرير المشتريات والمخزون','Purchases and stock report'),`${brL(b)} · ${from===to?from:from+' → '+to}`):'';
  h+=`<div class="blk pkv">${K(L('المشتريات','Purchases'),riyal(sum(x.buys,v=>v.amount)))}${K(L('الإرجاع','Returns'),riyal(sum(x.ret,v=>v.amount)))}${K(L('الهدر','Waste'),riyal(sum(x.waste,v=>v.amount)))}${K(L('انتهاء الصلاحية','Expired'),riyal(sum(x.exp,v=>v.amount)))}${K(L('بانتظار المراجعة','To check'),x.pend.length)}</div>`;
  if(!forPdf)return h+[[L('فواتير بانتظار المراجعة','Bills waiting to be checked'),x.pend],[L('المشتريات','Purchases'),x.buys],[L('الإرجاع للمورد','Returns to suppliers'),x.ret],[L('الهدر','Waste'),x.waste],[L('انتهاء الصلاحية','Expired'),x.exp]]
    .map(([t,l])=>`<h3>${esc(t)} (${l.length})</h3>`+(l.map(v=>itemRow(v)).join('')||'<p class="muted">—</p>')).join('');
  const none=`<p class="muted">—</p>`,D=v=>esc(v.date),A=v=>v.amount==null?'—':riyal(v.amount);
  h+=`<h3>${esc(L('المشتريات','Purchases'))}</h3>`+(x.buys.length?pTable([L('المورد','Supplier'),L('المبلغ','Amount'),L('تاريخ الفاتورة','Bill date'),L('طريقة الدفع','Paid with'),L('أدخلها','Entered by'),L('المراجعة','Checked')],x.buys.map(v=>[esc(v.shop||'—'),A(v),D(v),esc(lab(PAID,v.paid)),esc(v.byName||''),v.chk?'✓':'—'])):none);
  h+=`<h3>${esc(L('الإرجاع للمورد','Returns to suppliers'))}</h3>`+(x.ret.length?pTable([L('المورد','Supplier'),L('الصنف','Item'),L('القيمة','Value'),L('التاريخ','Date'),L('السبب','Reason')],x.ret.map(v=>[esc(v.shop||'—'),esc([v.item,v.qty].filter(Boolean).join(' × ')),A(v),D(v),esc(v.note||'')])):none);
  [['waste',L('الهدر','Waste')],['exp',L('انتهاء الصلاحية','Expired')]].forEach(([k,t])=>{h+=`<h3>${esc(t)}</h3>`+(x[k].length?pTable([L('الصنف','Item'),L('القيمة','Value'),L('التاريخ','Date'),L('السبب','Reason')],x[k].map(v=>[esc([v.item,v.qty].filter(Boolean).join(' × ')),A(v),D(v),esc(v.note||'')])):none)});
  h+=`<h3>${esc(L('فواتير بانتظار المراجعة','Bills waiting to be checked'))}</h3>`+(x.pend.length?pTable([L('النوع','Type'),L('المورد أو الصنف','Supplier or item'),L('المبلغ','Amount'),L('التاريخ','Date')],x.pend.map(v=>[esc(itemTitle(v)),esc(v.shop||v.item||''),A(v),D(v)])):none);
  return h;
}

/* ---------- one line for any record: tap to open its details ---------- */
const rowTitle=x=>x.t==='buy'?(x.shop||x.what||itemTitle(x)):['ret','waste','exp'].includes(x.t)?`${itemTitle(x)}: ${x.shop||x.item||''}`:x.t==='pen'||x.t==='hr'?`${x.emp||''} — ${lab(PEN,x.type)}`:x._c==='drinks'?`${x.emp||''} — ${x.drink||''}`:x._c==='fin'?lab(XT_ALL,x.t):x.t==='cash'?`${itemTitle(x)} — ${x.cashier||x.byName||''}`:x.t==='dep'?`${itemTitle(x)} — ${x.bank||''}`:itemTitle(x);
const rowText=x=>x.t==='buy'?[x.what,x.note].filter(Boolean).join(' · '):x.t==='cash'?[x.note,x.opnotes].filter(Boolean).join(' · '):x.t==='rep'?[x.hc?hcSum(x):'',x.notes,x.low].filter(Boolean).join(' · '):[x.t==='inc'?x.item:'',x.detail||x.memo||x.what||x.note||''].filter(Boolean).join(' — ');
const rowVal=x=>x.t==='hand'?riyal(x.gave):x.t==='final'?riyal(cashSales(x)):x.t==='cash'?riyal(cashSales(x)):x._c==='drinks'?riyal(x.price):['buy','ret','waste','exp','dep'].includes(x.t)||(x.t==='pen'&&num(x.amount))?riyal(x.amount):x.t==='inc'&&num(x.value)?riyal(x.value):'';
const isNew=x=>Date.now()-(x.at||0)<864e5;
function rowState(x){
  if(x.void)return `<span class="tag x">${esc(L('ملغاة','Cancelled'))}</span>`;
  if(x.t==='hand')return handState(x);
  if(x.t==='ret'&&x.buyNo&&!x.retNo&&!x.chk)return `<span class="tag a">${esc(L('بانتظار فاتورة الإرجاع','Waiting for the return bill'))}</span>`;
  if(['cash','buy','ret','waste','exp','dep'].includes(x.t)&&x._c!=='notes')return x.chk?chkTag(x)+(x.t==='buy'&&x.paid==='own'?` <span class="tag ${x.pb?'ok':'a'}">${esc(x.pb?'💵 '+L('تم التعويض','Paid back'):L('بانتظار التعويض','To pay back'))}</span>`:''):`${isNew(x)?`<span class="tag n">${esc(L('جديدة','New'))}</span> `:''}<span class="tag a">${esc(L('بانتظار المراجعة','To check'))}</span>`;
  if((x.t==='inc'||x.t==='quick')&&x.status==='done')return `<span class="tag ok">✓ ${esc(L('تمت المراجعة','Reviewed'))}</span>`;
  if(x.t==='inc')return `<span class="tag a">${esc(isMt(x)?L('مفتوحة','Open'):L('بانتظار المراجعة','To review'))}</span>`;
  if(x.t==='quick')return `<span class="tag a">${esc(L('بانتظار التفاصيل','Details to come'))}</span>`;
  return '';
}
function itemRow(x,extra){
  const c=x._c||itemCol(x),open=c!=='drinks',T=open?'button':'div',d=itemDept(x)||'',txt=rowText(x);
  return `<${T} class="irow" data-raw${open?` type="button" data-open="${esc(c)}|${esc(d)}|${esc(x.id)}"`:''}><b class="t">${x.chk&&x.t!=='inc'?'✅ ':''}${esc(rowTitle(x))} ${noTag(x)}</b><span class="v">${rowVal(x)}</span>
    <small>${esc(c==='fin'?brL(x.branch):whereS(x))} · ${esc(x.date||'')} ${esc(fmtTime(x.at))}${x.byName?' · '+esc(x.byName):''}</small>${txt?`<span class="e">${esc(txt.slice(0,160))}</span>`:''}${extra||rowState(x)?`<small>${extra||''} ${isMt(x)&&x.status!=='done'&&extra&&['maint','device'].includes(current)?'':rowState(x)}</small>`:''}</${T}>`;
}

/* ---------- lists to check: waiting first, checked and cancelled apart ---------- */
/* what the card is, in words */
const KIND_T=x=>({cash:'🧾 '+L('تقفيل','Closing'),buy:'🛒 '+L('مشتريات','Purchase'),dep:'🏦 '+L('إيداع','Deposit'),ret:'↩️ '+L('إرجاع','Return'),waste:'🗑 '+L('هدر','Waste'),exp:'⏳ '+L('انتهاء صلاحية','Expired')})[x.t]||itemTitle(x);
const cardTitle=x=>x.t==='cash'?(x.cashier||x.byName||itemTitle(x)):['ret','waste','exp'].includes(x.t)?(x.shop||x.item||itemTitle(x)):rowTitle(x);
function checkCard(x){
  const c=itemCol(x),d=itemDept(x),b=[];
  if(canCheck(x)&&!x.chk&&!x.void)b.push(`<button class="btn small" type="button" data-chk>${esc(L('سجّلها كمُراجعة','Mark as reviewed'))}</button>`);
  if(payBtn(x))b.push(payBtn(x));
  if(c==='money'&&x.t==='cash')b.push(closingBtn(x));
  const R=(a,e,v)=>v?`<span class="nw">${esc(L(a,e))}: <b>${v}</b></span>`:'';
  return `<article class="iss money${x.t==='buy'?' buy':''}${x.void?' void':num(x.diff)<0?' short':''}" data-raw data-col="${esc(c)}" data-dept="${esc(d)}" data-id="${esc(x.id)}">
    <div class="deth"><h4 class="emp">${esc(cardTitle(x))}</h4><b class="amt">${rowVal(x)}</b></div>
    <div class="top"><span class="tag k">${esc(KIND_T(x))}</span>${rowState(x)}${closeTags(x)}${x.t==='cash'?shortTag(x):''}${diffTag(x.diff)}</div>
    <div class="mline">${[R('الفرع','Branch',esc(whereS(x))),R('التاريخ','Date',esc(x.date)),R('أدخلها','Entered by',esc(x.byName||'')),R('الدفع','Paid with',x.paid?esc(lab(PAID,x.paid)):''),R('استلمه من','Received from',esc(x.from||''))].filter(Boolean).join(' · ')}</div>
    ${x.note?`<p class="txt">${esc(x.note)}</p>`:''}
    <div class="xopen">${b.join('')}<button class="btn ghost small" type="button" data-open="${esc(c)}|${esc(d)}|${esc(x.id)}">${esc(L('التفاصيل','Details'))}</button></div></article>`;
}
function checkLists(list,busy){
  const todo=list.filter(x=>!x.chk&&!x.void).sort(sortInc),pay=list.filter(x=>x.chk&&owedBack(x)).sort(sortInc),done=list.filter(x=>x.chk&&!x.void&&!owedBack(x)).sort(sortInc),off=list.filter(x=>x.void).sort(sortInc);
  const G=(t,l)=>l.length?`<details class="grpbox"><summary>${esc(t)} (${l.length})</summary><div>${l.slice(0,300).map(x=>itemRow(x)).join('')}</div></details>`:'';
  return `<h3 class="grp todo">${esc(L('بانتظار المراجعة','Waiting to be checked'))} <span class="cnt">${todo.length}</span></h3>`
    +(todo.length?todo.slice(0,200).map(checkCard).join(''):busy?`<div class="empty">${esc(L('جاري التحميل…','Loading…'))}</div>`:`<div class="empty">${esc(L('لا يوجد شيء بانتظار المراجعة ✓','Nothing waiting to be checked ✓'))}</div>`)
    +(pay.length?`<h3 class="grp todo">${esc(L('بانتظار التعويض للموظف','Waiting to be paid back to staff'))} <span class="cnt">${pay.length}</span></h3>${pay.slice(0,200).map(checkCard).join('')}`:'')
    +G('✓ '+L('تمت مراجعتها','Checked'),done)+G(L('ملغاة','Cancelled'),off);
}

/* ---------- the details of one record, as a plain list ---------- */
const filesBase=x=>`depts/${itemDept(x)}/`+({money:x.t==='buy'?'mfiles':'mfiles',buys:'bfiles',staff:'pfiles',stock:'sfiles',deps:'dfiles',hand:'hfiles'}[itemCol(x)]||'photos');
const roleName=(k,uid)=>{const u=k||(uid&&users[uid]&&users[uid].role),r=ROLE_L[u];return r?L(r[0],r[1]):''};
function detailHTML(x){
  const c=itemCol(x),d=itemDept(x),rows=[],P=(a,e,v)=>{if(v!=null&&v!=='')rows.push([L(a,e),v])},T=v=>esc(String(v)),rl=roleName(x.byRole,x.uid);
  const by=x.byName?T(x.byName)+(rl?` <small class="muted">(${T(rl)})</small>`:''):'';
  const when=(a,e)=>{P(a,e,T(x.date));P('تاريخ الإدخال','Entry date',T(ksaDay(x.at)));P('وقت التسجيل','Entry time',`<span dir="ltr">${T(fmtTime(x.at))}</span>`)};
  if(x.t==='buy'){
    P('اسم المورد','Supplier',T(x.shop||'—'));P('رقم الفاتورة','Bill number',T(x.no||''));P('المبلغ','Amount',riyal(x.amount));P('طريقة الدفع','Paid with',T(lab(PAID,x.paid)));if(x.paid==='own')P('التعويض','Paid back',x.pb?T('✓ '+[x.pbBy,x.pbAt?fmtDay(x.pbAt):''].filter(Boolean).join(' · ')):T(L('لم يُعاد المبلغ بعد','Not yet')));P('أدخلها','Entered by',by);when('تاريخ الفاتورة','Bill date');
    P('الفرع أو القسم','Branch or department',T(deptL(d)));P('اشتُريت من أجل','Bought for',x.for?T(lab(BUY_FOR,x.for)):'');
    P('الأصناف','Items',(x.items||[]).length?x.items.map(i=>T(i.n)+(i.q?' × '+T(i.q):'')+(i.a!=null?' — '+riyal(i.a):'')).join('<br>'):T(x.what||''));
  }else if(['ret','waste','exp'].includes(x.t)){
    P('النوع','Type',T(itemTitle(x)));P('اسم المورد','Supplier',T(x.shop||''));if(x.t==='ret'){P('رقم فاتورة الشراء','Purchase bill no.',T(x.buyNo||''));P('رقم فاتورة الإرجاع','Return bill no.',x.retNo?T(x.retNo):x.buyNo?`<span class="tag a">${esc(L('لم تصل بعد','Not issued yet'))}</span>`:'')}P('الصنف','Item',T(x.item||''));P('الكمية','Quantity',T(x.qty||''));P('القيمة','Value',riyal(x.amount));P('أدخلها','Entered by',by);when('التاريخ','Date');P('الفرع','Branch',T(deptL(d)));
  }else if(x.t==='dep'){
    P('المبلغ المستلم','Amount received',riyal(x.recv));P('المبلغ المودع','Amount deposited',riyal(x.amount));P('الفرق','Difference',`<span dir="ltr" class="${x.diff<0?'neg':''}">${T(sgn(num(x.diff)||0))}</span>`);if(x.bank)P('اسم البنك','Bank',T(x.bank));
    P('استلمه من','Received from',T(x.from)+(x.fromRole?` <small class="muted">(${T(lab(FROM_ROLES,x.fromRole))})</small>`:''));P('أودعه','Deposited by',by);when('تاريخ الإيداع','Deposit date');P('الفرع','Branch',T(whereS(x)));
  }else if(x.t==='cash'){
    P('الكاشير','Cashier',T(x.cashier||x.byName||''));P('الوردية','Shift',T(lab(SHIFTS,x.shift)));P('الفرع','Branch',T(deptL(d)));P('أرسلها','Sent by',by);if(x.late)P('متأخر','Late',esc(L('أُرسل بعد يومه','Sent after its day')));when('تاريخ التقفيل','Closing date');
    PAY.forEach(p=>{if(num(x[p[0]])!=null)P(p[1],p[2],riyal(x[p[0]]))});
    P('المبيعات الفعلية','Actual sales',riyal(x.total));P('المبيعات في فودكس','Sales in Foodics',riyal(x.foodics));P('الفرق','Difference',num(x.diff)!=null?`<span dir="ltr" class="${x.diff<0?'neg':''}">${T(sgn(x.diff))}</span>`:'');P('سبب الفرق','Reason',T(x.note||''));P('عدد الطلبات','Orders',x.orders!=null?T(x.orders):'');
    ROWS_OPS.forEach(([k,a,e])=>{const v=(x.ops||{})[k];if(v!=null&&v!=='')P(a,e,T(v))});P('ملاحظات التشغيل','Operational notes',T(x.opnotes||''));P('ملاحظات','Notes',T(x.notes||''));
  }else if(x.t==='pen'||x.t==='hr'){
    P('الموظف','Employee',T(x.emp||''));P('الجزاء أو القرار','Penalty or decision',T(lab(PEN,x.type)));P('مبلغ الخصم','Deduction',num(x.amount)?riyal(x.amount):'');P('أيام الإيقاف','Suspension days',num(x.days)?T(x.days):'');P('ماذا حدث','What happened',T(x.what||''));P('سجّله','Logged by',by);when('التاريخ','Date');P('القسم','Department',T(deptL(d)));P('قرار الموارد البشرية','HR decision',x.hr&&x.t!=='hr'?T((x.hrNote||'')+(x.hrBy?' — '+x.hrBy:'')):'');
  }else return '';
  if(x.t==='dep'&&(x.hands||[]).length)P('تسليمات مرتبطة','Linked handovers',x.hands.map(id=>{const h=rows('hand').find(v=>v.id===id);return h?`${T(h.byName)} · ${T(h.date)} · ${riyal(h.gave)}${handDiff(h)?` <span dir="ltr" class="neg">(${T(sgn(handDiff(h)))})</span>`:''}`:T(id)}).join('<br>'));
  if(x.note&&x.t!=='cash')P('ملاحظة','Note',T(x.note));
  if(['cash','buy','ret','waste','exp','dep'].includes(x.t))P('الحالة','Status',x.chk&&x.t==='buy'?chkTag(x)+(x.chkBy?' '+T(x.chkBy):''):rowState(x)+(x.chk&&x.chkBy?' '+T(x.chkBy):''));
  let act=x.t==='pen'?penAct(x):x.t==='hr'?'':moneyActions(x);
  return `<article class="sec" data-raw data-col="${esc(c)}" data-dept="${esc(d)}" data-id="${esc(x.id)}"><div class="deth"><h2>${esc(itemTitle(x))}</h2><b class="amt">${rowVal(x)}</b></div>
    <table class="dtl">${rows.map(r=>`<tr><td>${esc(r[0])}</td><td>${r[1]}</td></tr>`).join('')}</table>
    ${(x.files||[]).length?`<h3 class="h" style="margin-top:14px">${esc(L('المرفقات','Attachments'))}</h3>${filesHTML(x.files,filesBase(x))}`:''}
    ${x.t==='cash'?`<div class="xopen">${closingBtn(x)}</div>`:''}<div style="display:grid;gap:8px;margin-top:12px">${act}</div></article>`;
}

/* ---------- search: words, name, date, branch, role ---------- */
const SEARCH_T=[['hand','تسليم الكاش','Cash handovers'],['notes','الملاحظات والمشاكل','Notes and problems'],['rep','تقارير نهاية اليوم','End-of-day reports'],['money','التقفيلات','Day closings'],['buys','الفواتير','Bills'],['deps','الإيداعات','Deposits'],['stock','إرجاع وهدر وانتهاء صلاحية','Returns, waste, expiry'],['staff','الجزاءات والقرارات','Penalties and decisions'],['drinks','مشروبات ووجبات الموظفين','Staff drinks and meals'],['fin','تقارير المحاسب','Accountant reports']];
/* the same letter written in different ways, and Arabic digits */
const fold=s=>norm(s).replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g,'');
const two=(arr,k)=>{const a=arr.find(v=>v[0]===k);return a?a[1]+' '+a[2]:''};
const hayCache=new WeakMap();
function hay(x){
  if(hayCache.has(x))return hayCache.get(x);
  const r=ROLE_L[x.byRole||(users[x.uid]&&users[x.uid].role)]||[],dd=deptOf(x.dept||x._dept),t=x._c==='drinks'?(x.k==='meal'?'وجبة meal':'مشروب drink'):x._c==='fin'?two(XT_ALL,x.t):{inc:'ملاحظة مشكلة note problem '+two(KINDS,x.kind),quick:'ملاحظة سريعة quick note',rep:'تقرير نهاية اليوم report',cash:'تقفيل closing '+two(SHIFTS,x.shift),buy:'فاتورة مشتريات bill purchase '+two(BUY_FOR,x.for)+' '+two(PAID,x.paid),dep:'إيداع deposit',pen:'جزاء penalty '+two(PEN,x.type),hr:'قرار decision '+two(PEN,x.type)}[x.t]||two(STOCK_T,x.t);
  const br=BRANCHES.find(b=>b.id===(x.branch||dd.b));
  const h=fold([t,dd.ar,dd.en,br&&br.ar+' '+br.en,x.date,ksaDay(x.at||0),x.byName,...r,x.cashier,x.item,x.dev,x.devName,x.detail,x.memo,x.staff,x.t==='buy'?'':x.no,...(x.xq||[]).flatMap(q=>[q.ar,q.v]),x.order,x.table,x.asked,x.sent,x.solution,x.cause,x.notes,x.low,x.train,x.note,x.opnotes,x.what,x.shop,x.emp,x.drink,x.bank,x.from,x.title,x.amount,x.value,x.foodics,x.total,x.recv,x.price,
    ...(x.items||[]).map(i=>i.n),...(x.waste||[]).map(w=>w.item),...Object.values(x.ops||{}),...(x.talk||[]).map(m=>m.text),...(x.adds||[]).map(m=>m.text)].filter(v=>v!=null&&v!=='').join(' '));
  hayCache.set(x,h);return h;
}
const searchTypes=()=>SEARCH_T.filter(t=>colSubs(t[0]==='rep'?'notes':t[0]).length);
function renderSearch(){
  const ty=searchTypes();if($('s_type').dataset.l!==ty.map(t=>t[0]).join()+LANG){const v=$('s_type').value;$('s_type').innerHTML=opts(ty,v,'الكل · All');$('s_type').dataset.l=ty.map(t=>t[0]).join()+LANG}
  drawPick('s_branch',brOpts(),'كل الفروع · All');
  /* jobs that exist in those branches, or that sent something there */
  {const all=isMgmt()||OFFICE_ROLES.includes(role),have=all?null:new Set([role,...visBr().flatMap(ownPeople).map(p=>p.role),...COLS.flatMap(c=>rows(c)).map(x=>x.byRole)]);
    drawPick('s_role',Object.entries(ROLE_L).filter(([k])=>!['pending','off',...LEGACY_ROLES].includes(k)&&(all||have.has(k))).map(([k,v])=>[k,...v]),'كل الوظائف · All')}
  if(!$('s_from').value){$('s_from').value=addDays(bizDate(),-30);$('s_to').value=bizDate()}
  const from=$('s_from').value,to=$('s_to').value,t=$('s_type').value,b=$('s_branch').value,ro=$('s_role').value,by=fold(val('s_by')),q=fold(val('s_q')).split(' ').filter(Boolean);
  needFrom(from);
  const all=['notes','money','buys','deps','hand','stock','staff','drinks','fin'].filter(c=>!t||c===(t==='rep'?'notes':t)).flatMap(c=>rows(c)).filter(x=>x.date>=from&&x.date<=to);
  $('s_names').innerHTML=uniq(all.map(x=>x.byName).filter(Boolean)).sort().map(n=>`<option value="${esc(n)}"></option>`).join('');
  const list=all.filter(x=>(!t||(t==='rep'?x.t==='rep':t!=='notes'||x.t!=='rep'))&&(!b||(x.branch||deptOf(itemDept(x)).b)===b)&&(!ro||(x.byRole||(users[x.uid]&&users[x.uid].role))===ro)&&(!by||fold(x.byName).includes(by)||fold(x.cashier).includes(by))&&q.every(w=>hay(x).includes(w))).sort(sortInc);
  $('s_n').textContent=olderBusy()?L('جاري التحميل…','Loading…'):L(`النتائج: ${list.length}`,`${list.length} results`)+(list.length>200?L('، يظهر أحدث 200',', newest 200 shown'):'');
  $('s_list').innerHTML=list.slice(0,200).map(x=>itemRow(x)).join('')||(olderBusy()?'':`<div class="empty">${esc(L('لا توجد نتائج. جرّب كلمة أخرى أو وسّع التاريخ من التصفية','No results. Try another word, or widen the dates in the filter'))}</div>`);
}
let sT=0;
$('v-search').addEventListener('input',()=>{clearTimeout(sT);sT=setTimeout(renderSearch,180)});
$('v-search').addEventListener('change',()=>renderSearch());
$('s_clear').onclick=()=>{['s_type','s_branch','s_role','s_by','s_from','s_to'].forEach(i=>$(i).value='');renderSearch()};

/* ---------- every number opens the records behind it ---------- */
let drill=null;
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-dr]');if(!b)return;
  const p=current,g=(f,t)=>[$(f).value,$(t).value];let from,to,br='',flt=null;
  if(p==='finance'){[from,to]=g('fFrom','fTo');br=fBranch}else if(p==='buys'){[from,to]=g('bFrom','bTo');flt=bTab==='stock'?stkFilter():buyFilter()}else if(p==='penalties'){[from,to]=g('pFrom','pTo');const dp=$('pDeptF').value,ty=$('pTypeF').value,q=($('pSearch').value||'').trim().toLowerCase();flt=x=>(!dp||x.dept===dp)&&(!ty||x.type===ty)&&(!q||String(x.emp||'').toLowerCase().includes(q))}
  else{[from,to]=g('aFrom','aTo');br=$('aBranch').value}
  if(p==='buys'&&b.dataset.dr==='own'){from=addDays(bizDate(),-PAY_DAYS);to=bizDate()}
  drill={k:b.dataset.dr,title:pickLang(b.dataset.drt||''),val:(b.querySelector('b')||{}).textContent||'',small:b.matches('.fig')?chipText(b.querySelector('small')||document.createElement('i')):'',p,from,to,br,flt,fin:p==='analysis'&&aFinal,st:p==='buys'&&bTab==='stock'};
  location.hash='#drill';
});
function drillList(D){
  const inR=x=>x.date>=D.from&&x.date<=D.to&&(!D.br||deptOf(x.dept).b===D.br)&&(!D.flt||D.flt(x)),i=D.k.indexOf(':'),k=i<0?D.k:D.k.slice(0,i),v=i<0?'':D.k.slice(i+1);
  const inc=()=>allItems().filter(x=>x.t==='inc'&&inR(x)),reps=()=>latestReps(allItems().filter(x=>x.t==='rep'&&inR(x))),cash=()=>D.fin?finalMoney(inR).map(x=>Object.assign(x,{t:'final'})):allCash().filter(x=>inR(x)&&!x.void),buys=()=>allBuys().filter(x=>inR(x)&&!x.void&&(!D.fin||x.chk)),st=t=>allStock().filter(x=>inR(x)&&!x.void&&(!t||x.t===t)),staff=()=>allStaff().filter(inR),op=n=>[...cash(),...reps()].filter(x=>num((x.ops||{})[n]));
  const wrep=t=>reps().filter(r=>(r.waste||[]).some(w=>!t||(t==='exp')===(w.reason==='expired')));
  const M={sales:cash,diff:()=>cash().filter(x=>num(x.diff)),shortall:()=>cash().filter(x=>shortOf(x)<0),overall:()=>cash().filter(x=>overOf(x)>0),mistakes:()=>[...inc().filter(x=>ERR.has(x.kind)),...op('errors')],comp:()=>inc().filter(x=>x.kind==='comp'),waste:()=>[...inc().filter(x=>WASTED.includes(x.kind)),...wrep(),...st('waste'),...st('exp')],
    compl:()=>[...inc().filter(isCompl),...op('compl')],purch:buys,notes:inc,urgent:()=>inc().filter(x=>x.status!=='done'&&isUrgent(x)),loss:()=>[...inc().filter(x=>num(x.value)),...cash().filter(x=>num(x.diff)<0),...wrep()],
    reps,solved:()=>inc().filter(x=>x.status==='done'),guest:()=>uniq([...inc().filter(isCompl),...op('compl'),...op('praise')]),wait:()=>op('waitmin'),
    kind:()=>inc().filter(x=>x.kind===v),kg:()=>inc().filter(x=>kgOf(x.kind)===v),src:()=>inc().filter(x=>x.src===v),dept:()=>inc().filter(x=>x.dept===v),ch:()=>inc().filter(x=>x.ch===v&&(ERR.has(x.kind)||x.kind==='late')),compr:()=>inc().filter(x=>x.kind==='comp'&&(x.reason||'other')===v),item:()=>inc().filter(x=>ERR.has(x.kind)&&norm(x.item)===norm(v)),
    mix:()=>cash().filter(x=>num(x[v])),guestk:()=>v==='praise'?op('praise'):M.compl(),lossk:()=>({comp:M.comp,wasted:()=>inc().filter(x=>WASTED.includes(x.kind)),err:()=>inc().filter(x=>!['comp',...WASTED].includes(x.kind)&&num(x.value)),waste:()=>wrep(),cash:()=>cash().filter(x=>num(x.diff)<0)}[v]||(()=>[]))(),
    ret:()=>st('ret'),swaste:()=>[...st('waste'),...wrep('waste')],sexp:()=>[...st('exp'),...wrep('exp')],deps:()=>allDeps().filter(x=>inR(x)&&!x.void),
    hand:()=>allHand().filter(x=>inR(x)&&x.st!=='dep'),stk:()=>st(),sw:()=>st('waste'),sx:()=>st('exp'),pend:()=>(D.p==='buys'?D.st?st():buys():D.p==='finance'?[...cash(),...allDeps().filter(x=>inR(x)&&!x.void)]:[...cash(),...buys(),...st(),...allDeps().filter(x=>inR(x)&&!x.void)]).filter(x=>!x.chk),own:()=>owedList(),day:()=>{const [a,d]=v.split('|');return buys().filter(x=>x.date===a&&x.dept===d)},short:()=>cash().filter(x=>num(x.diff)<0&&whoOf(x)===v),
    pen:staff,penw:()=>staff().filter(x=>['verbal','written'].includes(x.type)),pens:()=>staff().filter(x=>x.type==='suspend'),peno:()=>staff().filter(x=>!x.hr),pend2:()=>staff().filter(x=>x.type==='deduct')};
  return (M[k]?M[k]():[]).sort(sortInc);
}
/* how each number is worked out, in one plain sentence */
const HOW={
  guest:['الإشادات ÷ (الإشادات + الشكاوى). مثال: 3 إشادات و7 شكاوى = 3 من 10 = 30%. الأعداد يكتبها الكاشير في تقفيل اليوم، ومعها الملاحظات المسجلة في قسم «شكوى ضيف».','Compliments ÷ (compliments + complaints). Example: 3 compliments and 7 complaints = 3 of 10 = 30%. The counts come from the day closings, plus the notes logged under "Guest complaint".'],
  compl:['الشكاوى ÷ عدد الطلبات × 100. الشكاوى من تقفيل اليوم والملاحظات المسجلة في قسم «شكوى ضيف».','Complaints ÷ orders × 100. Complaints come from the day closings and the notes logged under "Guest complaint".'],
  mistakes:['100% ناقص (أخطاء الطلبات ÷ عدد الطلبات). تُحسب فقط الأيام التي أُدخل فيها عدد الطلبات من فودكس.','100% minus (order mistakes ÷ orders). Only days with a Foodics order count are included.'],
  diff:['المبيعات الفعلية ناقص مبيعات فودكس. موجب = زيادة، سالب = عجز.','Actual sales minus Foodics sales. Plus = over, minus = short.'],
  waste:['قيمة الهدر والتالف والمكسور وانتهاء الصلاحية من الملاحظات والتقارير.','The value of waste, damage, breakage and expiry in notes and reports.'],
  shortall:['المبيعات الفعلية أقل من فودكس. الزيادة لا تُطرح منه.','Actual sales below Foodics. Extra cash is not taken off it.'],
  overall:['المبيعات الفعلية أكثر من فودكس. العجز لا يُطرح منها.','Actual sales above Foodics. Shortages are not taken off it.'],
  loss:['الطلبات المجانية + الهدر والتلف + خسائر الأخطاء + العجز عن فودكس.','Free orders + waste and damage + losses from mistakes + shortages against Foodics.'],
  reps:['تقارير نهاية اليوم التي وصلت ÷ المطلوبة (كل قسم مطلوب منه تقرير واحد كل يوم).','End-of-day reports received ÷ expected (one per department per day).'],
  solved:['الملاحظات التي تمت مراجعتها ÷ كل الملاحظات في الفترة.','Reviewed notes ÷ all notes in the period.'],
  wait:['متوسط دقائق الانتظار التي كتبها الكاشير في التقفيل.','The average waiting minutes written in the closings.'],
  sales:['مجموع التقفيلات في الفترة.','The total of the closings in the period.'],
  deps:['مجموع المبالغ المودعة في البنك.','The total put in the bank.']};
const OP_OF={mistakes:'errors',compl:'compl',guest:'praise',wait:'waitmin'};
function renderDrill(){
  if(!drill)return;needFrom(drill.from);
  const l=drillList(drill),k0=drill.k.split(':'),pay=k0[0]==='mix'?k0[1]:'',op=OP_OF[k0[0]]||(k0[0]==='guestk'?k0[1]:'');
  const ex=x=>k0[0]==='guest'&&x.ops?`<b>${esc(L(`إشادات: ${num(x.ops.praise)||0}، شكاوى: ${num(x.ops.compl)||0}`,`Compliments: ${num(x.ops.praise)||0}, complaints: ${num(x.ops.compl)||0}`))}</b> `:pay?`<b>${esc(lab(PAY,pay))}: ${riyal(x[pay])}</b> `:op&&x.ops&&num(x.ops[op])?`<b>${esc(lab(OPS,op))}: ${esc(x.ops[op])}</b> `:(x.t==='cash'||x.t==='final')&&num(x.diff)?`<b class="${x.diff<0?'neg':'pos'}">${esc(L('الفرق','Difference'))} <span dir="ltr">${esc(sgn(x.diff))}</span></b> `:'';
  $('drBody').innerHTML=`<div class="sec" data-raw><div class="deth"><h2>${esc(drill.title)}</h2><b class="amt">${esc(drill.k==='own'?sar(sum(l,x=>x.amount)):drill.val)}</b></div><p style="margin:6px 0 0">${esc(drill.br?brL(drill.br):L('كل الفروع','All branches'))} · ${esc(drill.from)} → ${esc(drill.to)} · ${esc(L(`العدد: ${l.length}`,`${l.length} records`))}</p>${drill.small&&drill.k!=='own'?`<p style="margin:6px 0 0;font-size:16px;color:var(--ink)"><b>${esc(drill.small)}</b></p>`:''}${HOW[k0[0]]?`<p style="margin:8px 0 0">ⓘ ${esc(L('كيف حُسب؟ ','How is it worked out? '))}${esc(L(...HOW[k0[0]]))}</p>`:''}</div>`
    +(l.slice(0,300).map(x=>itemRow(x,ex(x))).join('')||`<div class="empty">${esc(olderBusy()?L('جاري التحميل…','Loading…'):L('لا توجد سجلات في هذه الفترة','No records in this period'))}</div>`);
}

/* ---------- choices one under the other ---------- */
/* suggestions under a field (phones showed the browser's own list sideways above the keyboard) */
document.querySelectorAll('input[list]').forEach(inp=>{
  const dl=inp.getAttribute('list');inp.removeAttribute('list');inp.parentElement.style.position='relative';
  const box=document.createElement('div');box.className='combo';box.hidden=true;box.dataset.raw='';let at=-1;
  const wrap=document.createElement('div');wrap.style.position='relative';inp.before(wrap);wrap.append(inp,box);
  const show=()=>{const q=fold(inp.value),o=[...$(dl).options].map(x=>x.value).filter(v=>!q||fold(v).includes(q)).slice(0,40);
    if(!o.length||(o.length===1&&o[0]===inp.value)){box.hidden=true;return}at=-1;box.innerHTML=o.map(v=>`<button type="button" tabindex="-1" data-v="${esc(v)}">${esc(pickLang(v))}</button>`).join('');box.hidden=false};
  const pick=v=>{inp.value=v;box.hidden=true;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));box.hidden=true};
  inp.addEventListener('focus',show);inp.addEventListener('input',show);inp.addEventListener('blur',()=>setTimeout(()=>{box.hidden=true},150));
  inp.addEventListener('keydown',e=>{const b=[...box.children];if(box.hidden||!b.length)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+b.length)%b.length;b.forEach((x,i)=>x.classList.toggle('on',i===at));b[at].scrollIntoView({block:'nearest'})}else if(e.key==='Enter'&&at>=0){e.preventDefault();pick(b[at].dataset.v)}else if(e.key==='Escape')box.hidden=true});
  box.addEventListener('mousedown',e=>e.preventDefault());box.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)pick(b.dataset.v)});
});
/* rows of round buttons (period, branch, status) become one list each: it opens downwards */
const SELS=[['fChips','fFrom','fTo'],['pChips','pFrom','pTo'],['bChips','bFrom','bTo'],['dChips','dFrom','dTo'],['aChips','aFrom','aTo'],['nChips'],['tBranches'],['fBranches'],['mineCats']];
const chipText=c=>{const s=LANG==='en'?c.querySelector('.en'):LANG==='ar'?c.querySelector('.ar'):null;return s?s.textContent.trim():pickLang(c.textContent.trim())};
function drawSelects(){
  SELS.forEach(([id,f,t])=>{
    const box=$(id),chips=[...box.querySelectorAll('.chip')];let s=$('sel_'+id);
    if(!s){s=document.createElement('select');s.id='sel_'+id;s.className='chipsel noprint';s.setAttribute('aria-label',pickLang(box.getAttribute('aria-label')||'')||L('الفترة','Period'));box.after(s);box.style.display='none';
      s.addEventListener('change',()=>{if(s.value==='x'){s.dataset.x='1';drawSelects();return}s.dataset.x='';const c=box.querySelectorAll('.chip')[+s.value];if(c)c.click();drawSelects()});
      new MutationObserver(()=>drawSelects()).observe(box,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']})}
    let on=chips.findIndex(c=>c.getAttribute('aria-pressed')==='true');if(f&&(on<0||s.dataset.x==='1'))on='x';
    const h=chips.map((c,i)=>`<option value="${i}">${esc(chipText(c))}</option>`).join('')+(f?`<option value="x">${esc(L('تاريخ محدد','Choose dates'))}</option>`:'');
    if(s.dataset.h!==h){s.innerHTML=h;s.dataset.h=h}s.value=String(on);s.hidden=chips.length<2;
    if(f)[f,t].forEach(i=>{$(i).closest('.bar>div').hidden=on!=='x'});
  });
}
drawSelects();

/* ---------- each person arranges the cards of a page their own way (kept on this phone) ---------- */
const ARR={analysis:['aKpis','aCols'],finance:['fFigs'],buys:['bFigs']};
let arrOn='',arrPick=null;
const arrName=id=>'kq-arr-'+id+'-'+(fbUser?fbUser.uid:'');
const arrGet=id=>{try{const v=JSON.parse(localStorage.getItem(arrName(id))||'{}');return {o:Array.isArray(v.o)?v.o:[],h:Array.isArray(v.h)?v.h:[]}}catch(err){return {o:[],h:[]}}};
const arrSet=(id,v)=>{try{localStorage.setItem(arrName(id),JSON.stringify(v))}catch(err){note(L('تعذّر حفظ الترتيب على هذا الجوال','The order couldn\'t be saved on this phone'))}};
/* a name for each card that stays the same when its numbers change */
function arrKeys(id){const n={},m=new Map();[...$(id).children].forEach(el=>{const i=el.querySelector('[id]');let k=id==='aCols'?(i?i.id:''):el.dataset.dr||'x';n[k]=(n[k]||0)+1;m.set(el,n[k]>1?k+'~'+n[k]:k)});return m}
function arrOrder(id){const v=arrGet(id),ks=[...arrKeys(id).values()],known=v.o.filter(k=>ks.includes(k));
  /* a card that is new since the order was saved goes after the one it normally follows */
  ks.forEach((k,i)=>{if(!known.includes(k)){const p=i?known.indexOf(ks[i-1]):-1;known.splice(p+1,0,k)}});return v.o.length?known:[...(FIRST[id]||[]).filter(k=>ks.includes(k)),...ks.filter(k=>!(FIRST[id]||[]).includes(k))]}
/* the most important cards; the others open with one tap */
const FIRST={aKpis:['sales','mistakes','loss','urgent'],aCols:['aGroup','aSrc'],fFigs:['pend','sales','shortall','hand']},SHOW={aKpis:4,aCols:2,fFigs:4,bFigs:4},xOpen={};
function moreBtn(p){const ids=ARR[p];let n=0,b=$('xm_'+p);const on=arrOn===p;
  ids.forEach(id=>{const v=arrGet(id),o=arrOrder(id).filter(k=>!v.h.includes(k)),fold=o.length>SHOW[id]+1;arrKeys(id).forEach((k,el)=>{const x=fold&&!v.h.includes(k)&&o.indexOf(k)>=SHOW[id];if(x&&!(el.hidden))n++;el.classList.toggle('xtra',x&&!on&&!xOpen[p])})});
  if(!b){b=document.createElement('button');b.type='button';b.id='xm_'+p;b.className='btn ghost xbtn noprint';b.dataset.raw='';b.dataset.xm=p;$(ids[ids.length-1]).after(b)}
  b.hidden=!n||on;const t=xOpen[p]?L('إظهار الأهم فقط','Show only the main ones'):L(`باقي الأرقام (${n})`,`The other figures (${n})`);if(b.textContent!==t)b.textContent=t}
document.addEventListener('click',e=>{const b=e.target.closest('[data-xm]');if(!b)return;const p=b.dataset.xm;xOpen[p]=!xOpen[p];moreBtn(p);if(!xOpen[p])$(ARR[p][0]).scrollIntoView({block:'center'})});
function arrDraw(id){
  const box=$(id),v=arrGet(id),o=arrOrder(id),on=(ARR[arrOn]||[]).includes(id);box.classList.toggle('arr',on);
  arrKeys(id).forEach((k,el)=>{el.style.order=String(o.indexOf(k));const off=v.h.includes(k);el.classList.toggle('off1',off);el.classList.toggle('picked1',on&&!!arrPick&&arrPick.id===id&&arrPick.k===k);
    let h=el.querySelector('.arrhide');if(!on){if(h)h.remove();return}
    if(!h){h=document.createElement('span');h.className='arrhide';h.dataset.raw='';h.setAttribute('role','button');el.append(h)}h.textContent=off?L('إظهار','Show'):L('إخفاء','Hide')});
  moreBtn(Object.keys(ARR).find(p=>ARR[p].includes(id)));
}
function arrBars(){
  Object.keys(ARR).forEach(p=>{let b=$('arr_'+p);if(!b){b=document.createElement('div');b.id='arr_'+p;b.dataset.raw=''}
    const on=arrOn===p;if(on){if(b.parentElement!==$('v-'+p))$(ARR[p][0]).before(b)}else if(b.parentElement!==$('fb_'+p))$('fb_'+p).append(b);b.className='arrbar noprint'+(on?' on':'');
    b.innerHTML=on?`<p>${esc(arrPick?L('الآن اضغط على المكان الجديد','Now tap its new place'):L('اضغط على البطاقة، ثم على مكانها الجديد','Tap a card, then tap its new place'))}</p><button class="btn small" type="button" data-arrgo="done">${esc(L('تم','Done'))}</button><button class="btn ghost small" type="button" data-arrgo="reset">${esc(L('الترتيب الأصلي','Original order'))}</button>`
      :`<button class="btn ghost small" type="button" data-arrgo="${p}">⇅ ${esc(L('ترتيب البطاقات','Arrange the cards'))}</button>`;
    ARR[p].forEach(arrDraw)});
}
Object.values(ARR).flat().forEach(id=>new MutationObserver(()=>arrDraw(id)).observe($(id),{childList:true}));
document.addEventListener('click',e=>{
  const g=e.target.closest('[data-arrgo]');
  if(g){const k=g.dataset.arrgo;arrPick=null;if(k==='reset')ARR[arrOn].forEach(id=>arrSet(id,{o:[],h:[]}));else arrOn=k==='done'?'':k;arrBars();return}
  if(!arrOn)return;
  const id=ARR[arrOn].find(i=>$(i).contains(e.target)&&e.target!==$(i));if(!id)return;
  e.preventDefault();e.stopPropagation();
  const el=[...$(id).children].find(c=>c.contains(e.target)),k=arrKeys(id).get(el),v=arrGet(id),o=arrOrder(id);
  if(e.target.closest('.arrhide')){v.h=v.h.includes(k)?v.h.filter(x=>x!==k):[...v.h,k];arrSet(id,{o,h:v.h});arrPick=null}
  else if(!arrPick||arrPick.id!==id)arrPick={id,k};
  else{const a=o.indexOf(arrPick.k),b=o.indexOf(k);if(a!==b){o.splice(a,1);o.splice(b,0,arrPick.k);arrSet(id,{o,h:v.h})}arrPick=null}
  arrBars();
},true);
addEventListener('hashchange',()=>{if(arrOn){arrOn='';arrPick=null}arrBars()});

/* ---------- the weekly housing check: each item once, in the order of the paper list ----------
   Sent as a report of that housing (field "hc"), so whoever reads its reports reads this too. The next check starts from the
   last one: the same number of rooms, the same names and added items, and what still needed attention */
const HS=[['clean','النظافة','Cleaning'],['water','الماء والسباكة','Water and plumbing'],['dev','الأجهزة','Appliances'],['ac','التكييف والكهرباء','Air conditioning and electricity'],['safe','السلامة','Safety'],['more','بنود الإدارة','Items from management']];
/* id, section, name, what is looked at, and for things a housing has several of: how many on the paper list, and one word for the buttons */
const HI=[
  ['hall','clean','الصالة','Living room','الأرضية، التهوية، لا أغراض متراكمة','Floor, airing, nothing piled up'],
  ['room','clean','الغرفة','Room','نظافة الأرضية، ترتيب الأسرة والدواليب، لا طعام في الغرفة','Clean floor, tidy beds and wardrobes, no food in the room',3,'الغرف','Rooms'],
  ['bath','clean','الحمام','Bathroom','المرحاض، المغسلة، الأرضية، المرآة، لا روائح','Toilet, basin, floor, mirror, no smells',2,'الحمامات','Bathrooms'],
  ['kitchen','clean','المطبخ','Kitchen','البوتاجاز، الأسطح، الحوض، المواعين نظيفة','Cooker, surfaces, sink, dishes washed'],
  ['trash','clean','النفايات','Rubbish','إخراج القمامة يومياً، الحاوية نظيفة ومغطاة','Taken out every day, bin clean and covered'],
  ['supply','water','توفر الماء','Water supply','الماء متوفر، الضغط جيد، الخزان نظيف','Water available, good pressure, clean tank'],
  ['plumb','water','سباكة الحمام','Bathroom plumbing','لا تسرب، السيفون والصنابير والدش تعمل، التصريف سليم','No leak; flush, taps and shower work; drains well',0,'','','bath'],
  ['sink','water','حوض المطبخ','Kitchen sink','الصنبور يعمل، لا تسرب ولا انسداد','Tap works, no leak, not blocked'],
  ['heater','dev','السخان','Water heater','يعمل، الماء حار، لا تسرب','Works, hot water, no leak',2,'السخانات','Water heaters'],
  ['fridge','dev','الثلاجة','Fridge','تبرد جيداً، نظيفة، لا أطعمة فاسدة','Cools well, clean, no spoiled food'],
  ['washer','dev','الغسالة','Washing machine','تعمل، الخرطوم والتصريف سليمان','Works, hose and drain are fine',2,'الغسالات','Washing machines'],
  ['cooker','dev','البوتاجاز','Cooker','الشعلات تعمل، لا رائحة غاز، الخرطوم والأسطوانة سليمة','Burners work, no gas smell, hose and cylinder are fine'],
  ['aircon','ac','المكيف','Air conditioner','يبرد، الفلتر نظيف، لا تسرب ماء','Cools, clean filter, no water leak',3,'المكيفات','Air conditioners'],
  ['fan','ac','مروحة السقف (الصالة)','Ceiling fan (living room)','تعمل بدون صوت أو اهتزاز','Works with no noise or shaking'],
  ['light','ac','الإضاءة والأفياش','Lights and sockets','كل اللمبات تعمل، لا أسلاك مكشوفة ولا توصيلات عشوائية','All bulbs work, no bare wires or loose extensions'],
  ['doors','safe','الأبواب والنوافذ','Doors and windows','الأقفال تعمل، النوافذ سليمة','Locks work, windows are fine'],
  ['pests','safe','الحشرات','Pests','لا صراصير ولا حشرات','No cockroaches or insects'],
  ['safety','safe','السلامة','Safety','لا تدخين داخل السكن، الممرات غير مسدودة','No smoking inside, corridors clear']];
const HC_MAX=12,HC_EX=20,houseAll=()=>DEPTS.filter(d=>d.cat==='housing'&&!d.off&&(seesNoteD(d.id)||(!viewAs&&houseDepts().includes(d.id)))).map(d=>d.id);
const hcOf=d=>allItems().filter(x=>x.t==='rep'&&x.hc&&x.dept===d).sort((a,b)=>b.at-a.at),hcBad=r=>r.hc.l.filter(q=>q.st==='bad');
const houseTo=d=>branchPeople(deptOf(d).b).filter(p=>['brmgr','brhead','brsup'].includes(p.role)&&p.id!==fbUser.uid).map(p=>p.id).slice(0,3);
const hcDue=d=>!hcOf(d).some(r=>r.date>addDays(bizDate(),-7));
const hcName=q=>L(q.ar,q.en||q.ar)+(q.nm?` (${q.nm})`:''),hcAns=q=>q.st==='ok'?L('✓ سليم','✓ Fine'):q.st==='bad'?L('⚠ يحتاج متابعة: ','⚠ Needs attention: ')+(q.nt||''):String(q.nt||'');
const hcRows=r=>(r.hc?r.hc.l:[]).map(q=>[hcName(q),hcAns(q)]);
const hcSum=r=>{const b=hcBad(r).length,n=r.hc.l.filter(q=>q.st).length;return L(`سليم ${n-b} من ${n}`,`${n-b} of ${n} fine`)+(b?L(` · يحتاج متابعة ${b}`,` · ${b} need attention`):'')};
function hcHTML(r){
  const kv=l=>`<div class="kv" data-raw>${l.map(q=>`<div><span>${esc(hcName(q))}</span>${esc(hcAns(q))}</div>`).join('')}</div>`,b=hcBad(r);
  return `<p class="txt" data-raw><b>${esc(hcSum(r))}</b></p>${b.length?`<div><h4>${esc(L('يحتاج متابعة','Needs attention'))}</h4>${kv(b)}</div>`:''}<details class="more"><summary>${esc(L('كل البنود','Every item'))}</summary>${HS.map(s=>{const l=r.hc.l.filter(q=>q.s===s[0]);return l.length?`<h4>${esc(L(s[1],s[2]))}</h4>${kv(l)}`:''}).join('')}</details>`;
}
/* what is being filled in, for each housing, kept on this device until it is sent */
let hcS={},hcD='',hcUid='';try{const v=JSON.parse(localStorage.getItem('kq-house')||'null');if(v&&v.s){hcS=v.s;hcUid=v.uid||''}}catch(err){}
const hcKeep=()=>{if(viewAs||!fbUser)return;hcUid=fbUser.uid;try{localStorage.setItem('kq-house',JSON.stringify({uid:hcUid,s:hcS}))}catch(err){}};
function hcState(d){
  if(fbUser&&hcUid&&hcUid!==fbUser.uid){hcS={};hcUid=''}
  /* a newer check than the one this started from: start again from it, unless something is already filled in */
  const o=hcS[d],l0=hcOf(d)[0],at=l0?l0.at:0;if(o&&o.day===bizDate()&&((o.b||0)>=at||Object.keys(o.a).length||o.ch))return o;
  const p=(l0||{}).hc,n={};HI.forEach(i=>{if(i[6])n[i[0]]=p&&p.n&&p.n[i[0]]!=null?p.n[i[0]]:i[6]});
  return hcS[d]={day:bizDate(),b:at,n,nm:{...(p&&p.nm)},ex:((p&&p.ex)||[]).slice(),a:{}};
}
/* the rows of one housing, in order: numbered things as many times as there are, added items at the end of their part */
function hcList(d){
  const S=hcState(d),out=[];
  HS.forEach(([s])=>{
    HI.filter(i=>i[1]===s).forEach(i=>{const g=i[9]||(i[6]?i[0]:'');
      if(!g)return out.push({k:i[0],s,ar:i[2],en:i[3],c:[i[4],i[5]]});
      for(let x=1;x<=S.n[g];x++)out.push({k:i[0]+x,s,ar:`${i[2]} ${x}`,en:`${i[3]} ${x}`,c:[i[4],i[5]],g,first:x===1,own:g===i[0],nk:g+x,nm:S.nm[g+x]||''})});
    S.ex.filter(e=>e.s===s).forEach(e=>out.push({k:e.id,s,ar:e.ar,en:e.ar,ex:1}));
    if(s==='more')repXFor(d).forEach(q=>out.push({k:q.id,s,ar:q.ar,en:q.en||q.ar,q:q.k}))});
  return out;
}
const hcDone=(S,r)=>{const a=S.a[r.k]||{};return r.q&&r.q!=='yn'?!!a.nt:!!a.st&&(a.st==='ok'||!!(a.nt||'').trim())};
let hcEdit='';
function hcRow(S,r,last,look){
  const a=S.a[r.k]||{},was=last&&hcBad(last).find(q=>q.k===r.k);
  if(r.q&&r.q!=='yn')return `<div class="hcr" data-hk="${esc(r.k)}"><label for="hc_${esc(r.k)}">${esc(L(r.ar,r.en))}</label><input id="hc_${esc(r.k)}" data-hcn ${r.q==='num'?'type="number" inputmode="decimal" step="any"':'maxlength="300"'} value="${esc(a.nt||'')}"></div>`;
  const B=(v,t)=>`<button type="button" data-hst="${v}" aria-pressed="${a.st===v}">${esc(t)}</button>`,nm=L(r.ar,r.en)+(r.nm?` (${r.nm})`:'');
  return `<div class="hcr${a.st==='bad'?' bad':a.st==='ok'?' ok':''}" data-hk="${esc(r.k)}"><div class="hct"><b>${esc(nm)}</b>${r.own?`<button type="button" class="hcb" data-hnm="${esc(r.nk)}" aria-label="${esc(L('سمِّ ','Name ')+L(r.ar,r.en))}">✎</button>`:''}${r.ex?`<button type="button" class="hcb" data-hdel="${esc(r.k)}" aria-label="${esc(L('حذف ','Remove ')+r.ar)}">×</button>`:''}
    <span class="hcs" role="group" aria-label="${esc(nm)}">${B('ok',L('✓ سليم','✓ Fine'))}${B('bad',L('⚠ متابعة','⚠ Attention'))}</span></div>
    ${look?`<p class="hcc">${esc(look)}</p>`:''}
    ${r.own&&hcEdit===r.nk?`<input data-hname="${esc(r.nk)}" maxlength="40" value="${esc(r.nm)}" placeholder="${esc(L('اسم أو مكان، مثال: الدور الأول','Name or place, e.g. first floor'))}" aria-label="${esc(L('الاسم','Name'))}">`:''}
    ${was?`<small class="hcw">${esc(L('آخر مرة: ','Last time: ')+(was.nt||''))}</small>`:''}
    ${a.st==='bad'?`<input data-hcn maxlength="300" value="${esc(a.nt||'')}" placeholder="${esc(L('ما المشكلة وما المطلوب؟','What is wrong, and what is needed?'))}" aria-label="${esc(L('ما المشكلة وما المطلوب؟','What is wrong, and what is needed?'))}">`:''}</div>`;
}
function renderHouse(){
  const can=viewAs?[]:houseDepts(),all=houseAll(),wait=()=>!ready('notes')||olderBusy();
  /* the last check can be some weeks old: it is read before the form opens, because the form starts from it */
  if(ready('notes'))needFrom(addDays(bizDate(),-35));
  $('fho').hidden=!can.length;
  if(can.length){
    if(!can.includes(hcD))hcD=can.find(hcDue)||can[0];
    const sel=$('ho_dept'),h=can.map(d=>`<option value="${esc(d)}">${esc(deptL(d))}</option>`).join('');if(sel.dataset.h!==h){sel.dataset.h=h;sel.innerHTML=h}sel.value=hcD;sel.closest('div').hidden=can.length<2;
    if(wait()){$('hoList').innerHTML=`<div class="empty">${esc(L('جاري التحميل…','Loading…'))}</div>`}
    else if(!$('hoList').contains(document.activeElement)||!document.activeElement.matches('input'))drawHouse();
  }
  if(wait()){$('hoLast').innerHTML='';return}
  const l=all.map(d=>{const r=hcOf(d)[0];return r?itemRow(r):isMgmt()?`<div class="irow"><b class="t">${esc(deptL(d))}</b><small>${esc(L('لم يُفحص بعد','Not checked yet'))}</small></div>`:''}).join('');
  $('hoLast').innerHTML=l?`<h3 class="h">${esc(L('آخر تفقد','Latest check'))}</h3>${l}`:'';
}
function drawHouse(){
  const S=hcState(hcD),R=hcList(hcD),last=hcOf(hcD)[0];
  const h=HS.map(([s,ar,en])=>{const l=R.filter(r=>r.s===s);if(s==='more'&&!l.length)return '';
    return `<section class="sec hcsec" data-hs="${s}"><h2>${esc(L(ar,en))}</h2>${HI.filter(i=>i[1]===s&&!i[9]).concat(HI.filter(i=>i[1]===s&&i[9])).sort((a,b)=>HI.indexOf(a)-HI.indexOf(b)).map(i=>{
      const g=i[9]||(i[6]?i[0]:''),rs=g?l.filter(r=>r.g===g&&r.k.startsWith(i[0])):l.filter(r=>r.k===i[0]);
      const step=i[6]?`<span class="hcn" role="group" aria-label="${esc(L('عدد ','How many: ')+L(i[7],i[8]))}"><button type="button" data-hn="${i[0]}|-1" aria-label="${esc(L('أقل','Fewer'))}"${S.n[i[0]]?'':' disabled'}>−</button><b>${S.n[i[0]]}</b><button type="button" data-hn="${i[0]}|1" aria-label="${esc(L('أضف ','Add ')+L(i[2],i[3]))}"${S.n[i[0]]<HC_MAX?'':' disabled'}>+</button></span>`:'';
      return `<div class="hcg">${step?`<div class="hch"><b>${esc(L(i[7],i[8]))}</b>${step}</div>`:''}${rs.length?g?`<p class="hcc">${esc(L(i[4],i[5]))}</p>`:'':''}${rs.map(r=>hcRow(S,r,last,g?'':L(i[4],i[5]))).join('')}</div>`}).join('')}
      ${l.filter(r=>r.ex||r.q).map(r=>`<div class="hcg">${hcRow(S,r,last)}</div>`).join('')}
      ${s==='more'?'':`<div class="hcadd"><input maxlength="60" data-hx="${s}" placeholder="${esc(L('بند آخر','Another item'))}" aria-label="${esc(L('بند آخر في ','Another item in ')+L(ar,en))}"><button type="button" class="btn ghost small" data-hadd="${s}">+ ${esc(L('أضف','Add'))}</button></div>`}</section>`}).join('');
  $('hoList').innerHTML=h;hcCount();
}
function hcCount(){const S=hcState(hcD),R=hcList(hcD).filter(r=>!(r.q&&r.q!=='yn')),n=R.filter(r=>hcDone(S,r)).length;$('hoN').innerHTML=`<span>${esc(L('تم فحص','Checked'))}</span><b>${n} / ${R.length}</b>`}
/* redraw without moving the page under the finger */
function hcRe(sel){const y=scrollY;drawHouse();scrollTo(0,y);const n=sel&&$('hoList').querySelector(sel);if(n)n.focus({preventScroll:true})}
$('ho_dept').onchange=e=>{hcD=e.target.value;hcEdit='';say('hoMsg','');drawHouse()};
$('hoList').addEventListener('click',e=>{
  const S=hcState(hcD),q=s=>e.target.closest(s),st=q('[data-hst]'),n=q('[data-hn]'),nm=q('[data-hnm]'),del=q('[data-hdel]'),add=q('[data-hadd]');
  if(st){const k=st.closest('[data-hk]').dataset.hk,a=S.a[k]=S.a[k]||{};a.st=a.st===st.dataset.hst?'':st.dataset.hst;hcKeep();hcRe(a.st==='bad'?`[data-hk="${k}"] [data-hcn]`:`[data-hk="${k}"] [data-hst="${st.dataset.hst}"]`)}
  else if(n){S.ch=1;const [k,v]=n.dataset.hn.split('|');S.n[k]=Math.max(0,Math.min(HC_MAX,S.n[k]+ +v));if(+v<0){const x=S.n[k]+1;delete S.nm[k+x];HI.filter(i=>i[0]===k||i[9]===k).forEach(i=>delete S.a[i[0]+x])}hcKeep();hcRe(`[data-hn="${k}|${v}"]`)}
  else if(nm){hcEdit=hcEdit===nm.dataset.hnm?'':nm.dataset.hnm;hcRe(hcEdit?'[data-hname]':`[data-hnm="${nm.dataset.hnm}"]`)}
  else if(del){if(!sureTwice(del)){del.textContent=L('حذف؟','Remove?');return}S.ch=1;S.ex=S.ex.filter(x=>x.id!==del.dataset.hdel);delete S.a[del.dataset.hdel];hcKeep();hcRe()}
  else if(add)hcAdd(add.dataset.hadd)});
function hcAdd(s){
  const S=hcState(hcD),i=$('hoList').querySelector(`[data-hx="${s}"]`),t=i.value.trim().slice(0,60);if(!t){i.focus();return}
  if(hcList(hcD).some(r=>[r.ar,r.en].some(v=>norm(v)===norm(t)))||HI.some(x=>[x[2],x[3],x[7],x[8]].some(v=>v&&norm(v)===norm(t)))){say('hoMsg','هذا البند موجود · This item is already there',1);i.focus();return}
  if(S.ex.length>=HC_EX){say('hoMsg','20 بنداً مضافاً كحد أقصى · 20 added items at most',1);return}
  say('hoMsg','');S.ch=1;S.ex.push({id:'e'+Date.now().toString(36),s,ar:t});hcKeep();hcRe(`[data-hx="${s}"]`);
}
$('hoList').addEventListener('input',e=>{const S=hcState(hcD),t=e.target;if(t.matches('[data-hcn]')){const k=t.closest('[data-hk]').dataset.hk;(S.a[k]=S.a[k]||{}).nt=t.value;hcKeep();hcCount()}else if(t.matches('[data-hname]')){S.ch=1;S.nm[t.dataset.hname]=t.value.trim();hcKeep()}});
$('hoList').addEventListener('keydown',e=>{if(e.key!=='Enter'||!e.target.matches('input'))return;e.preventDefault();if(e.target.dataset.hx)hcAdd(e.target.dataset.hx);else{if(e.target.dataset.hname)hcEdit='';e.target.blur();hcRe()}});
$('hoList').addEventListener('focusout',e=>{if(e.target.matches('[data-hname]'))setTimeout(()=>{if(!$('hoList').contains(document.activeElement)||!document.activeElement.matches('input')){hcEdit='';hcRe()}},150)});
$('fho').addEventListener('submit',async e=>{
  e.preventDefault();if(!fs||!fbUser||viewAs||!houseDepts().includes(hcD)||!ready('notes'))return;
  const dept=hcD,S=hcState(dept),R=hcList(dept),miss=R.find(r=>!(r.q&&r.q!=='yn')&&!hcDone(S,r));
  if(miss){const a=S.a[miss.k]||{},b=$('hoList').querySelector(`[data-hk="${miss.k}"]`);say('hoMsg',a.st==='bad'?'اكتب ما المشكلة · Write what is wrong':'بقيت بنود لم تُفحص · Some items are not checked yet',1);b.scrollIntoView({block:'center'});(b.querySelector('[data-hcn]')||b.querySelector('[data-hst]')).focus({preventScroll:true});return}
  const btn=$('hoBtn'),date=bizDate();btn.disabled=true;say('hoMsg','جاري الإرسال… · Sending…');
  try{
    const old=rows('notes').find(x=>x.t==='rep'&&x.hc&&x.dept===dept&&x.date===date&&x.uid===fbUser.uid),id=old?old.id:`h_${date}_${fbUser.uid}`,fr=await saveFiles(`depts/${dept}/photos`,oPick.items,houseTo(dept).length?{to:houseTo(dept)}:{});
    const l=R.map(r=>{const a=S.a[r.k]||{};return {k:r.k,s:r.s,ar:r.ar,en:r.en,...(r.nm?{nm:r.nm}:{}),st:r.q&&r.q!=='yn'?'':a.st,nt:a.st==='ok'?'':(a.nt||'').trim().slice(0,300)}}).filter(q=>q.st||q.nt);
    /* the others who do this check read it, so whoever does the next one starts from it; no alert (toC) */
    const to=houseTo(dept);
    const doc={t:'rep',date,at:Date.now(),dept,uid:fbUser.uid,byName:myName(),byRole:role,to,toC:to,files:[...((old&&old.files)||[]),...fr.files],notes:val('ho_notes'),chk:false,hc:{l,n:S.n,nm:Object.fromEntries(Object.entries(S.nm).filter(x=>x[1])),ex:S.ex}};
    const r=await save(fs.doc(`depts/${dept}/notes/${id}`),doc,{mergeFields:Object.keys(doc)});
    hcS[dept]={day:date,b:doc.at,n:{...S.n},nm:{...S.nm},ex:S.ex.slice(),a:{}};hcKeep();oPick.clear();$('ho_notes').value='';saveDraft();hcEdit='';
    renderHouse();scrollTo({top:0});say('hoMsg',r==='queued'?QUEUED:'تم إرسال التفقد ✓ · Check sent ✓');
  }catch(err){say('hoMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ======================================================================
   Simple layout: first page for every job, bottom bar, Add sheet, one filter button, closing in steps
   ====================================================================== */
/* everything this person can add or send, in one place: the Add button, and the main buttons on the first page */
function sends(){
  const l=[],a=(id,ic,ar,en,o)=>l.push({id,href:id,ic,ar,en,...o});if(viewAs&&!sendDepts().length)return l;
  if(noteWriter()){a('incident','📝','ملاحظة أو مشكلة','Log a note');a('quick','⚡','ملاحظة سريعة','Quick note',{n:DRAFTS.length});a('mt','🔧','طلب صيانة','Maintenance request',{href:'incident',mt:1})}
  if(cashSendDepts().length)a('cash','🧾','تقفيل اليوم','Day closing');
  if(repDepts().length)a('report','📋','تقرير نهاية اليوم','End-of-day report');
  if(houseDepts().length)a('house','🛏️','تفقد السكن الأسبوعي','Weekly housing check');
  if(buySendDepts().length)a('buy','🛒','فاتورة مشتريات','Purchase bill');
  if(stockSendDepts().length)a('stock','↩️','إرجاع، هدر، انتهاء صلاحية','Return, waste, expiry');
  if(handSendDepts().length)a('hand','💵','تسليم كاش للإيداع','Hand over cash');
  if(depSendDepts().length)a('dep','🏦','استلام وإيداع في البنك','Receive and deposit',{n:rows('hand').filter(x=>x.st==='sent'&&forMe(x)).length});
  if(allowedView('accrep'))a('accrep','📊','تقرير المحاسب','Accountant report');
  if(drinkSendDepts().length)a('drink','☕','مشروب أو وجبة موظف','Staff drink or meal');
  if(penSendDepts().length)a('pen','⚠️',...(isHR()?['قرار الموارد البشرية','HR decision']:['جزاء موظف','Staff penalty']));
  if(taskSender()&&!viewAs)a('task','✅','مهمة جديدة','New task',{href:'tasks',op:'tkNew'});
  if(canSend())a('msg','✉️','رسالة جديدة','New message',{href:'messages',op:'m_text'});
  return l;
}
/* what each job sends most; the rest is one tap away under Add */
const MAIN_S={cashier:['cash','incident','buy'],whead:['buy','stock','report'],procurement:['buy','stock','incident'],headchef:['incident','report','stock'],execchef:['incident','report','stock'],chef:['incident','report','stock'],accountant:['accrep'],hr:['pen'],maint:['incident','mt']};
const sendA=(s,cls)=>`<a class="${cls}" href="#${s.href}"${s.mt?' data-newmt':''}${s.op?` data-op="${s.op}"`:''}><i aria-hidden="true">${s.ic}</i><span>${esc(L(s.ar,s.en))}</span>${s.n?`<b class="badge">${s.n}</b>`:''}</a>`;
function homeButtons(){
  if(isMgmt())return '';
  const l=sends().filter(s=>s.id!=='quick'&&!s.op),m=MAIN_S[role]||['incident','report','buy'],top=m.map(i=>l.find(s=>s.id===i)).filter(Boolean),rest=l.filter(s=>!top.includes(s)),show=l.length<=4?[...top,...rest]:top;
  return show.map((s,i)=>sendA(s,'sendb'+(i?'':' main'))).join('');
}
/* what waits for this person now. Every line opens the page where it is done */
function needRows(){
  const l=[],a=(k,n,href,ar,en,o)=>{if(n)l.push({k,n,href,ar,en,...o})};if(!fbUser||viewAs)return l;
  const pg=notesPage(),mine=x=>x.uid===fbUser.uid,from=addDays(bizDate(),-29);
  if((isMgmt()||leadBranch().length)&&pg!=='mine'){
    const N=(pg==='crew'?crewNotes():allItems()).filter(x=>['inc','quick'].includes(x.t)&&x.status!=='done'&&(x.date>=from||urgOpen(x)||pg==='crew')),u=N.filter(urgOpen);
    a('urg',u.length,pg,'ملاحظات عاجلة','Urgent notes',{red:1,sub:['لم تُراجع بعد','Not reviewed yet']});a('rev',N.length-u.length,pg,'ملاحظات بانتظار المراجعة','Notes to review')}
  const late=x=>x.due&&x.due<bizDate(),tk=myTasks();a('tk',tk.length,'tasks','مهام مطلوبة منك','Tasks for you',tk.some(late)?{red:1,sub:['منها مهمة فات موعدها','One or more is overdue']}:{});
  a('msg',unreadCount()+sharedNew(),'messages','رسائل جديدة','New messages');
  if(!isMgmt()&&ready('notes'))a('house',houseDepts().filter(hcDue).length,'house','تفقد السكن مطلوب','Housing check is due',{sub:['مرة كل أسبوع','Once a week']});
  if(role==='owner')a('pend',Object.values(users).filter(u=>u.role==='pending').length,'team','حسابات جديدة تنتظر موافقتك','New accounts waiting for you');
  if(depSendDepts().length){const h=rows('hand').filter(x=>x.st==='sent'&&forMe(x)),k=heldCash();
    a('hand',h.length,'dep','كاش ينتظر استلامك','Cash waiting for you',{sub:[sar(sum(h,x=>x.gave))+' ريال',sar(sum(h,x=>x.gave))+' SAR']});
    a('held',k.length,'dep','كاش معك لم تودعه','Cash you hold, not deposited',{sub:[sar(sum(k,x=>x.recv))+' ريال',sar(sum(k,x=>x.recv))+' SAR']})}
  if(isMgmt()){const h=allHand().filter(x=>x.st!=='dep'&&x.recvUid!==fbUser.uid&&!(x.st==='sent'&&forMe(x))),t=sar(sum(h,x=>x.recv==null?x.gave:x.recv));a('nodep',h.length,'finance','كاش لم يُودع في البنك','Cash not deposited in the bank',{sub:[t+' ريال',t+' SAR'],all:1})}
  if(isAcc()){const c=[...allCash(),...allDeps()].filter(x=>!x.void&&!x.chk).length,b=[...allBuys(),...allStock()].filter(x=>!x.void&&!x.chk).length,p=allBuys().filter(x=>owedBack(x)&&canPayB(x));
    a('chk',c,'finance','تقفيلات وإيداعات للمراجعة','Closings and deposits to check');a('chkb',b,'buys','فواتير للمراجعة','Bills to check');
    a('owe',p.length,'buys','فواتير دفعها موظفون، بانتظار التعويض','Bills staff paid, to pay back',{sub:[sar(sum(p,x=>x.amount))+' ريال',sar(sum(p,x=>x.amount))+' SAR']});a('days',reviewDays().length,'review','أيام تنتظر المراجعة النهائية','Days waiting for the final review')}
  if(isHR())a('pen',allStaff().filter(p=>!p.void&&!p.hr&&p.t!=='hr').length,'penalties','جزاءات تنتظر قرارك','Penalties waiting for your decision');
  if(isMaintP())a('mt',rows('notes').filter(x=>isMt(x)&&['new','doing','parts'].includes(stageOf(x))).length,'maint','طلبات صيانة مفتوحة','Open maintenance requests');
  const fx=allItems().filter(x=>isMt(x)&&x.mst==='fixed'&&x.status!=='done'&&mine(x)).length;if(isMgmt())a('fix',fx,'maint','صيانة تنتظر تأكيدك','Repairs waiting for you to confirm',{mt:'fixed'});
  if(!isMgmt())return l.sort((x,y)=>(y.red||0)-(x.red||0));a('dr',DRAFTS.length,'quick','ملاحظات محفوظة لم ترسلها','Saved notes you have not sent');
  return l.sort((x,y)=>(y.red||0)-(x.red||0));
}
const needHTML=r=>`<a class="need${r.red?' red':''}" href="#${r.href}" data-need="${r.k}"><b>${r.n}</b><span>${esc(L(r.ar,r.en))}${r.sub?`<small>${esc(L(...r.sub))}</small>`:''}</span></a>`;
document.addEventListener('click',e=>{const n=e.target.closest('[data-need]');if(!n)return;const k=n.dataset.need;
  if(k==='urg')urgOpened.notes=urgOpened.crew=true;
  if(k==='urg'||k==='rev'){nPlace='';nKindV='';$('nBy').value='';crTab='open';if(!$('nClear').hidden)$('nClear').click()}
  if(k==='fix')mtTab='fixed';if(k==='mt')mtTab='open'});
/* one line for each branch; a tap opens its report */
function branchLines(){
  const bs=branchScope(),now=bizDate(),ok=['notes','money','buys','stock'].every(ready),old=ok&&!anyReport(bs,now),d=old?addDays(now,-1):now;
  if(!ok)return `<div class="empty">${esc(L('جاري التحميل…','Loading…'))}</div>`;
  return `<h2 class="hsec">${esc(old?L('الفروع أمس','Branches yesterday'):L('الفروع اليوم','Branches today'))} <small dir="ltr">${esc(d)}</small></h2><div class="brows">${bs.map(b=>{
    const x=branchData(b,d),sd=x.cash.length,sales=seesSales(b)&&deptsOfBranch(b).some(id=>deptOf(id).sales),open=allItems().filter(i=>['inc','quick'].includes(i.t)&&i.status!=='done'&&deptOf(i.dept).b===b).length;
    const others=deptsOfBranch(b).filter(id=>!deptOf(id).sales&&deptOf(id).cat!=='housing'&&seesNoteD(id)&&!deptOf(id).off),sent=others.filter(id=>x.reps.some(r=>r.dept===id)).length;
    const st=sales?(sd?['ok',L('✓ وصل التقفيل','✓ Closing sent')]:[old?'':'no',L('لم يصل التقفيل','No closing yet')]):others.length?(sent===others.length?['ok',L('✓ وصل التقرير','✓ Report sent')]:[old?'':'no',L('لم يصل التقرير','No report yet')]):['no',''];
    const F=(v,ar,en)=>`<span><b>${esc(v)}</b> ${esc(L(ar,en))}</span>`,s=sales?null:stockData(b,d,d);
    return `<button type="button" class="brow" data-gobr="${esc(b)}" data-god="${esc(d)}"><span><span class="bt1"><span>${esc(brL(b))}</span><span class="bst ${st[0]}">${esc(st[1])}</span></span><span class="bnum">${sales?(sd?F(sar(sum(x.cash,cashSales)),'ريال مبيعات','SAR sales')+F(String(sum(x.cash,c=>c.orders)),'طلب','orders'):''):F(String(s.buys.length),'فاتورة',s.buys.length===1?'bill':'bills')}${F(String(open),'ملاحظة مفتوحة',open===1?'open note':'open notes')}</span></span></button>`}).join('')}</div><a class="hall" href="#today" data-goall>${esc(L('التقرير اليومي كامل','The full daily report'))}</a>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-gobr]');if(b){tBranch=b.dataset.gobr;tPick=b.dataset.god;tMode='day';location.hash='today';return}if(e.target.closest('[data-goall]')){tBranch='';tPick=''}});
function renderHome(){return PLAN==='b'?renderHomeB():PLAN==='c'?renderHomeC():renderHomeA()}
function renderHomeA(){
  const d=bizDate(myBranch()),h=ksa(Date.now()).getUTCHours(),uid=fbUser&&fbUser.uid,nd=noteDepts(),mg=isMgmt(),office=mg||['accountant','hr','procurement','maint'].includes(role);
  const nr=needRows(),need=nr.length?`<h2 class="hsec">${esc(L('يحتاجك الآن','Needs you now'))}</h2><div class="needs">${nr.map(needHTML).join('')}</div>`:!office||viewAs?'':!ready('notes')?`<div class="empty">${esc(L('جاري التحميل…','Loading…'))}</div>`:`<div class="allok">✓ ${esc(L('لا يوجد شيء ينتظرك الآن','Nothing is waiting for you now'))}</div>`;
  if($('hMsg').dataset.h!==need){$('hMsg').dataset.h=need;$('hMsg').innerHTML=need}
  const br=mg?branchLines():'';if($('hBr').dataset.h!==br){$('hBr').dataset.h=br;$('hBr').innerHTML=br}
  $('hHero').hidden=office;$('hLast').hidden=mg;
  $('hDept').textContent=needBr(role)&&myBranches().length?myBranches().map(brL).join(L('، ',', ')):nd.length===1?deptL(nd[0]):L(`${nd.length} أقسام`,`${nd.length} departments`);
  const notes=allItems().filter(x=>x.uid===uid),cash=allCash().filter(x=>x.date===d&&!x.void&&(x.uid===uid||x.cashierUid===uid)),rd=repDepts();
  const n=notes.filter(x=>(x.t==='inc'||x.t==='quick')&&x.date===d).length,cnt=n?L(`ملاحظاتك اليوم: ${n}`,`Your notes today: ${n}`):'';
  /* a cashier is asked about the closing; whoever writes the end-of-day report, about the report */
  if(cashSendDepts().length&&!(rd.length&&role!=='cashier')){
    $('hStateL').textContent='تقفيل اليوم · Day closing';
    $('hState').textContent=cash.length?L(`✓ أرسلت ${cash.length}`,`✓ ${cash.length} sent`):'لم يُرسل بعد · Not sent yet';$('hState').className='state '+(cash.length?'ok':'wait1');
    $('hCount').textContent=cnt;$('remind').hidden=true;
  }else if(rd.length){
    const sent=rd.filter(dep=>allItems().some(x=>x.t==='rep'&&x.dept===dep&&x.date===d));
    $('hStateL').textContent='تقرير نهاية اليوم · End-of-day report';
    $('hState').textContent=rd.length>1?L(`${sent.length} من ${rd.length}`,`${sent.length} of ${rd.length}`):sent.length?'✓ تم الإرسال · Sent':'لم يُرسل بعد · Not sent yet';
    $('hState').className='state '+(sent.length===rd.length&&rd.length?'ok':'wait1');
    $('hCount').textContent=cnt;
    $('remind').hidden=!rd.length||sent.length===rd.length||(h>=5&&h<21);
  }else{
    $('hStateL').textContent='ملاحظاتك اليوم · Your notes today';
    $('hState').textContent=String(n);$('hState').className='state '+(n?'ok':'');
    $('hCount').textContent='';$('remind').hidden=true;
  }
  if(office)$('remind').hidden=true;
  const quick=notes.filter(x=>x.t==='quick'&&x.status!=='done'&&x.uid===uid),open=notes.filter(x=>x.t==='inc'&&x.status!=='done'&&x.uid===uid);
  $('hQuick').innerHTML=mg?'':(viewAs?'':draftsHTML())+(quick.length?'<h3 class="h">ملاحظات أرسلتها وتنتظر التفاصيل <span class="en">Sent notes waiting for the details</span></h3>'+quick.map(q=>quickCard(q,'head')).join(''):'')
    +(open.length?'<h3 class="h">ملاحظاتك بانتظار المراجعة <span class="en">Your notes waiting to be reviewed</span></h3>'+open.slice(0,8).map(i=>isMt(i)&&i.mst==='fixed'?incCard(i,'head'):noteMini(i)).join(''):'');
  const hb=homeButtons();if($('hBig').dataset.h!==hb){$('hBig').dataset.h=hb;$('hBig').innerHTML=hb}
  if(mg)return;
  const latest=[...notes.filter(x=>x.t!=='quick'&&!(x.t==='inc'&&x.status!=='done')),...allCash(),...allBuys(),...allStaff(),...allStock(),...allDeps()].filter(x=>x.uid===uid).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,5);
  $('hLast').hidden=!latest.length&&office;
  keepTyping('hList',waiting(ready('notes')&&ready('money'),latest.map(x=>itemRow(x)).join(''),'لم يُرسل شيء بعد · Nothing sent yet'));
}

const homeButtonsB=()=>sends().filter(s=>s.id!=='quick'&&!s.op).map((s,n)=>sendA(s,'sendb'+(n?'':' main'))).join('');
function renderHomeB(){
  const d=bizDate(myBranch()),h=ksa(Date.now()).getUTCHours(),uid=fbUser&&fbUser.uid,nd=noteDepts(),un=unreadCount()+sharedNew();
  $('hDept').textContent=needBr(role)&&myBranches().length?myBranches().map(brL).join(L('، ',', ')):nd.length===1?deptL(nd[0]):L(`${nd.length} أقسام`,`${nd.length} departments`);
  $('hMsg').innerHTML=(myTasks().length?`<a class="msgbar" href="#tasks">${esc(L(`مهام مطلوبة منك: ${myTasks().length}`,myTasks().length===1?'1 task for you':`${myTasks().length} tasks for you`))}</a>`:'')+(un?`<a class="msgbar" href="#messages">${esc(L(`رسائل وأسئلة جديدة: ${un}`,un===1?'1 new message or question':`${un} new messages and questions`))}</a>`:'');
  const notes=allItems().filter(x=>x.uid===uid),cash=allCash().filter(x=>x.date===d&&!x.void&&(x.uid===uid||x.cashierUid===uid)),rd=repDepts();
  const n=notes.filter(x=>(x.t==='inc'||x.t==='quick')&&x.date===d).length;
  if(cashSendDepts().length){
    $('hStateL').textContent='تقفيل اليوم · Day closing';
    $('hState').textContent=cash.length?L(`✓ أرسلت ${cash.length}`,`✓ ${cash.length} sent`):'✗ لم يُرسل بعد · Not sent yet';$('hState').className='state '+(cash.length?'ok':'no');
    $('hCount').textContent=L(`ملاحظاتك اليوم: ${n}`,n===1?'Your notes today: 1':`Your notes today: ${n}`);
    $('remind').hidden=true;
  }else if(rd.length){
    const sent=rd.filter(dep=>notes.some(x=>x.t==='rep'&&x.dept===dep&&x.date===d));
    $('hStateL').textContent='تقرير نهاية اليوم · End-of-day report';
    $('hState').textContent=rd.length>1?L(`${sent.length} من ${rd.length}`,`${sent.length} of ${rd.length}`):sent.length?'✓ تم الإرسال · Sent':'✗ لم يُرسل بعد · Not sent yet';
    $('hState').className='state '+(sent.length===rd.length&&rd.length?'ok':'no');
    $('hCount').textContent=L(`ملاحظاتك اليوم: ${n}`,n===1?'Your notes today: 1':`Your notes today: ${n}`);
    $('remind').hidden=!rd.length||sent.length===rd.length||(h>=5&&h<21);
  }else{
    $('hStateL').textContent='ملاحظاتك اليوم · Your notes today';
    $('hState').textContent=String(n);$('hState').className='state '+(n?'ok':'');
    $('hCount').textContent='';$('remind').hidden=true;
  }
  const quick=notes.filter(x=>x.t==='quick'&&x.status!=='done'&&x.uid===uid),open=notes.filter(x=>x.t==='inc'&&x.status!=='done'&&x.uid===uid);
  $('hQuick').innerHTML=(viewAs?'':draftsHTML())+(quick.length?'<h3 class="h">ملاحظات أرسلتها وتنتظر التفاصيل <span class="en">Sent notes waiting for the details</span></h3>'+quick.map(q=>quickCard(q,'head')).join(''):'')
    +(open.length?'<h3 class="h">ملاحظاتك بانتظار المراجعة <span class="en">Your notes waiting to be reviewed</span></h3>'+open.slice(0,8).map(i=>isMt(i)&&i.mst==='fixed'?incCard(i,'head'):noteMini(i)).join(''):'');
  $('hBig').innerHTML=homeButtonsB();
  const latest=[...notes.filter(x=>x.t!=='quick'&&!(x.t==='inc'&&x.status!=='done')),...allCash(),...allBuys(),...allStaff(),...allStock(),...allDeps()].filter(x=>x.uid===uid).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,8);
  keepTyping('hList',waiting(ready('notes')&&ready('money'),latest.map(x=>itemRow(x)).join(''),'لم يُرسل شيء بعد · Nothing sent yet'));
}


/* ---------- plan C: the first page is the whole app, one picture button for each page ---------- */
const EMO={tasks:'✅',messages:'✉️',mine:'📤',notes:'📝',crew:'📝',incident:'📝',quick:'⚡',maint:'🔧',devices:'🧊',finance:'💰',cash:'🧾',hand:'💵',dep:'🏦',review:'🔎',accrep:'📊',labour:'👥',buys:'🛒',buy:'🛒',stock:'↩️',drinks:'☕',drink:'☕',penalties:'⚠️',pen:'⚠️',team:'🧑‍🍳',people:'📇',today:'📅',week:'📅',report:'📋',house:'🛏️',analysis:'📈',export:'⬇️',places:'🏠',repset:'☑️',shares:'🔗',viewas:'👁️'};
function renderHomeC(){
  renderHomeA();$('hMsg').innerHTML='';$('hMsg').dataset.h='';$('hBig').innerHTML='';$('hBig').dataset.h='';$('hLast').hidden=true;
  const G=MENU_G.map(([k,ar,en,ids])=>({k,ar,en,rows:menuRows(ids).filter(r=>r.id!=='home')})).filter(g=>g.rows.length);
  const T=r=>{const bs=uniq(r.ids.map(id=>(NAV.find(n=>n.id===id)||{}).b).filter(b=>b&&b!=='dr'));
    return `<a class="tile" href="#${r.id}"><i aria-hidden="true">${EMO[r.id]||'•'}</i><span>${esc(L(r.lab[0],r.lab[1]))}</span><span class="tbs">${r.ids.filter(id=>NEW_IN[id]).map(id=>`<b class="badge new" data-nw="${id}" hidden></b>`).join('')}${bs.map(b=>`<b class="badge" data-b="${b}" hidden></b>`).join('')}</span></a>`};
  const me1=`<button type="button" class="tile" data-acct><i aria-hidden="true">👤</i><span>${esc(L('حسابي واللون واللغة','My account, colour, language'))}</span></button>`;
  const h=`<div class="tiles">${G.flatMap(g=>g.rows).map(T).join('')}${me1}</div>`;
  if($('hBr').dataset.h!==h){$('hBr').dataset.h=h;$('hBr').innerHTML=h;updateBadges()}
}
document.addEventListener('click',e=>{if(e.target.closest('[data-acct]'))setMenu(true)});

/* ---------- the floating + ---------- */
const FAB_NO=['house','quick','incident','cash','report','buy','pen','drink','accrep','stock','dep','hand','auth','pending','config','loading','item','device','messages','search','viewas','places','repset','review','labour','team'];
function drawFab(){const on=!viewAs&&!FAB_NO.includes(current)&&!document.body.classList.contains('nonav')&&(PLAN==='b'?noteDepts().length>0:sends().length>0);
  $('fab').hidden=!on;document.body.classList.toggle('hasfab',on);$('fab').setAttribute('aria-label',PLAN==='b'?L('ملاحظة سريعة','Quick note'):L('إضافة','Add'))}
$('fab').onclick=()=>{if(PLAN==='b')location.hash='quick';else addOpen()};
$('homeBtn').onclick=()=>{location.hash='home'};

/* ---------- the bottom bar on phones: Home, Notes, Add, More ---------- */
const notesPage=()=>role==='maint'?'maint':isMgmt()?'notes':leadBranch().length&&allowedView('crew')?'crew':allowedView('notes')?'notes':allowedView('mine')&&noteWriter()?'mine':allowedView('messages')?'messages':'';
function drawTabs(){
  drawFab();$('homeBtn').hidden=PLAN!=='c'||current==='home'||!fbUser||document.body.classList.contains('nonav');
  const on=PLAN==='a'&&!document.body.classList.contains('nonav')&&!!NAV.some(n=>n.id===current||['item','drill','device'].includes(current)),bar=$('tabbar');document.body.classList.toggle('tb',on);bar.hidden=!on;if(!on){if(document.body.classList.contains('nonav'))addClose();return}
  const pg=notesPage(),svg=k=>`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${k}</svg>`,cur=v=>v===current?' aria-current="page"':'';
  const nr=needRows(),nb=nr.filter(r=>r.href===pg&&(r.red||role==='maint'||pg==='messages'||pg==='crew')).reduce((t,r)=>t+r.n,0),other=nr.some(r=>r.href!==pg&&r.k!=='dr');
  const T={notes:L('الملاحظات','Notes'),crew:L('الملاحظات','Notes'),maint:L('الصيانة','Repairs'),mine:L('ما أرسلته','Sent'),messages:L('الرسائل','Messages')}[pg];
  const h=`<a href="#home"${cur('home')} data-tb="home">${svg(I_.home)}<span>${esc(L('الرئيسية','Home'))}</span>${other&&current!=='home'?'<i class="dot1"></i>':''}</a>`
    +(pg?`<a href="#${pg}"${cur(pg)} data-tb="notes">${svg(I_[pg]||I_.notes)}<span>${esc(T)}</span>${nb?`<b class="badge">${nb>99?'99+':nb}</b>`:''}</a>`:'')
    +`<button type="button" data-tb="more" aria-controls="side">${svg('<path d="M4 7h16M4 12h16M4 17h16"/>')}<span>${esc(L('المزيد','More'))}</span></button>`;
  if(bar.dataset.h!==h){bar.dataset.h=h;bar.innerHTML=h}
}
$('tabbar').addEventListener('click',e=>{if(e.target.closest('[data-tb=more]'))setMenu(true);else if(e.target.closest('a'))setMenu(false)});
let addFrom=null;
function addOpen(){const l=sends();if(!l.length)return;setMenu(false);addFrom=document.activeElement;
  $('addSheet').innerHTML=`<div class="addh"><h2 id="addH">${esc(L('ماذا تريد أن تضيف؟','What do you want to add?'))}</h2><button type="button" class="addx" aria-label="${esc(L('إغلاق','Close'))}">×</button></div><div class="addl">${l.map(s=>sendA(s,'')).join('')}</div>`;
  $('addBack').hidden=$('addSheet').hidden=false;$('addSheet').querySelector('.addl a').focus({preventScroll:true})}
function addClose(){if($('addSheet').hidden)return;$('addBack').hidden=$('addSheet').hidden=true;if(addFrom&&addFrom.isConnected)addFrom.focus({preventScroll:true})}
document.addEventListener('click',e=>{if(e.target.closest('[data-add]'))return addOpen();const o=e.target.closest('[data-op]');if(e.target.id==='addBack'||e.target.closest('.addx,#addSheet a'))addClose();
  if(o)setTimeout(()=>{const n=$(o.dataset.op);if(!n)return;if(n.id==='m_text'){const t=document.querySelector('#mTabs [data-mt=new]');if(t)t.click()}if(n.tagName==='DETAILS')n.open=true;n.scrollIntoView({block:'start'});const f=n.matches('textarea')?n:n.querySelector('textarea,input');if(f&&f.offsetParent)f.focus({preventScroll:true});scrollBy(0,-80)},250)});
addEventListener('keydown',e=>{if($('addSheet').hidden)return;if(e.key==='Escape')addClose();
  if(e.key==='Tab'){const f=[...$('addSheet').querySelectorAll('a,button')],i=f.indexOf(document.activeElement);if(e.shiftKey?i<=0:i===f.length-1){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}});
/* the bar leaves the screen to the keyboard while typing */
const types=n=>n&&n.matches&&n.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=date]):not([type=time])');
document.addEventListener('focusin',e=>{if(types(e.target)&&matchMedia('(pointer:coarse)').matches)document.body.classList.add('typing')});
document.addEventListener('focusout',()=>setTimeout(()=>{if(!types(document.activeElement))document.body.classList.remove('typing')},120));

/* ---------- content first: every filter of a page behind one button that says what is shown ---------- */
const FB={today:['#tMode','#tBranches','#sel_tBranches','.bar'],finance:['.bar','#fBranches','#sel_fBranches','.bar:has(#fType)'],buys:['.bar','.filt'],drinks:['.bar'],penalties:['.bar','.filt'],analysis:['#aMode','.bar']};
for(const p in FB){const s=$('v-'+p),box=document.createElement('div');box.className='panel fbox';box.id='fb_'+p;box.hidden=true;
  const dl=p==='today'?$('tPdf').parentElement:null;if(dl){dl.className='chips noprint';dl.style.marginBottom='14px';$('tBody').before(dl)}
  FB[p].forEach(q=>{const n=s.querySelector(':scope>'+q);if(!n)return;if(n.matches('.filt')){box.append(n.querySelector('.grid'));n.remove()}else box.append(n)});
  s.prepend(box);box.insertAdjacentHTML('beforebegin',`<div class="fbar noprint" data-raw><button type="button" class="fbtn" data-ff="${p}" aria-expanded="false" aria-controls="fb_${p}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg><span></span><i aria-hidden="true">⌄</i></button></div>`)}
['crew','maint'].forEach(p=>$('v-'+p).insertAdjacentHTML('afterbegin','<div class="fbar noprint" data-raw></div>'));
function drawFilters(){
  const p=current;if(!FB[p])return;const box=$('fb_'+p),b=document.querySelector(`[data-ff="${p}"]`),out=[];
  if(p==='today'){const d=$('tDate').value,now=bizDate();out.push(tMode==='week'?L('الأسبوع حتى ','Week to ')+d:d===now?L('اليوم','Today'):d===addDays(now,-1)?L('أمس','Yesterday'):d);if(branchScope().length>1)out.push(tBranch?brL(tBranch):L('كل الفروع','All branches'))}
  else box.querySelectorAll('select').forEach(s=>{if(s.hidden||s.closest('[hidden]:not(.fbox)'))return;const o=s.selectedOptions[0],t=o?pickLang(o.textContent.trim()):'';if(!t)return;
    if(s.value==='x'){const i=[...box.querySelectorAll('input[type=date]')].slice(0,2).map(n=>n.value);out.push(i[0]===i[1]?i[0]:i.join(' ← '))}
    else if(s.id==='aBranch'&&!s.value)out.push(L('كل الفروع','All branches'));else if(/^sel_/.test(s.id)||s.value)out.push(t)});
  if(p==='penalties'&&$('pSearch').value)out.push($('pSearch').value);
  if(p==='analysis'&&aFinal)out.push(L('الأرقام النهائية','Final figures'));
  const t=out.join(' · ');if(b.querySelector('span').textContent!==t)b.querySelector('span').textContent=t;b.setAttribute('aria-label',L('تصفية: ','Filter: ')+t);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ff]');if(!b)return;const x=$('fb_'+b.dataset.ff);x.hidden=!x.hidden;b.setAttribute('aria-expanded',!x.hidden)});
document.addEventListener('change',e=>{if(e.target.closest('.fbox'))setTimeout(drawFilters,0)});document.addEventListener('click',e=>{if(e.target.closest('.fbox'))setTimeout(drawFilters,0)});

/* ---------- the cashier closing, one part at a time, with the running total ---------- */
let cStep=1;
const cAll=()=>[1,2,...($('c_appsG').hidden?[]:[3]),4],C_ST={1:['الكاش','Cash'],2:['الشبكة','Cards'],3:['التطبيقات','Apps'],4:['الإرسال','Send']};
function drawCStep(){
  if(PLAN==='b'){cStep=4;$('cStepH').hidden=$('cTot').hidden=$('cBack').hidden=$('cNext').hidden=true;$('c_A').textContent=$('c_cash').value?sar(num($('c_cash').value)):'—';return}
  const S=cAll();if(!S.includes(cStep))cStep=4;const i=S.indexOf(cStep),T=cashSum();
  document.querySelectorAll('#fc [data-cst]').forEach(n=>n.hidden=+n.dataset.cst!==cStep);
  const h=`<ol>${S.map((s,k)=>`<li class="${k<i?'done':k===i?'now':''}"><button type="button" data-cgo="${s}"${k===i?' aria-current="step"':''}>${esc(L(...C_ST[s]))}</button></li>`).join('')}</ol>`;
  if($('cStepH').dataset.h!==h){$('cStepH').dataset.h=h;$('cStepH').innerHTML=h}
  $('cTot').innerHTML=`<span>${esc(L('المجموع حتى الآن','Total so far'))}</span><b>${esc(T.any?sar(T.actual)+L(' ريال',' SAR'):'—')}</b>`;$('cTot').hidden=cStep===4;
  $('c_A').textContent=T.any?sar(T.v.cash||0):'—';
  $('cBack').hidden=!i;$('cNext').hidden=cStep===4;$('cBtn').hidden=cStep!==4;
}
const cashSum=()=>{const v={};SALES_IDS.forEach(k=>v[k]=num($('c_'+k).value));return {v,any:SALES_IDS.some(k=>v[k]!=null),actual:Math.round(SALES_IDS.reduce((t,k)=>t+(v[k]||0),0)*100)/100}};
function cGo(s,quiet){cStep=s;if(PLAN==='b'){drawCStep();return}drawCStep();if(!quiet){say('cMsg','');const y=$('fc').getBoundingClientRect().top+scrollY-74;if(scrollY>y)scrollTo({top:Math.max(0,y)})}}
/* a missing answer opens its own part */
function cFocus(id){const n=$(id),b=n.closest('[data-cst]');if(b&&+b.dataset.cst!==cStep)cGo(+b.dataset.cst,1);n.focus()}
function cNextGo(to){
  const S=cAll(),t=to||S[S.indexOf(cStep)+1];if(t<=cStep){cGo(t);return}
  if(cStep===1){
    if(!cashSendDepts().includes($('c_dept').value))return say('cMsg','اختر الفرع · Choose the branch',1);
    if(!$('c_shift').value){say('cMsg','اختر الوردية · Choose the shift',1);return cFocus('c_shift')}
    if(!dateOk('c_date','cMsg'))return;
    if(role!=='cashier'&&!$('c_who').value){say('cMsg','اختر اسم الكاشير · Choose the cashier',1);return cFocus('c_who')}
  }
  if(t===4&&!cashSum().any)return say('cMsg','أدخل مبالغ المبيعات · Enter the sales amounts',1);
  cGo(t);
}
$('cNext').onclick=()=>cNextGo();$('cBack').onclick=()=>{const S=cAll();cGo(S[S.indexOf(cStep)-1])};
$('cStepH').addEventListener('click',e=>{const b=e.target.closest('[data-cgo]');if(b)cNextGo(+b.dataset.cgo)});
$('fc').addEventListener('input',drawCStep);$('fc').addEventListener('change',()=>setTimeout(drawCStep,0));
/* Enter on the keyboard goes to the next part; only the last one sends */
$('fc').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')&&cStep!==4){e.preventDefault();cNextGo()}});
addEventListener('hashchange',()=>{if(current==='cash')cGo(1,1)});

/* the whole page once; the observer above handles everything drawn later */
langify(document.body);setLang(LANG);

/* ---------- drafts ---------- */
const FIELD_SEL=['fi','fr','fc','fb','fp','fy','fk','fh'].map(f=>`#${f} input,#${f} select,#${f} textarea`).join(',');
let draftUid='';
function snap(){
  const f={};
  document.querySelectorAll(FIELD_SEL).forEach(e=>{if(!e.id||e.type==='file'||e.dataset.k||e.id==='c_name')return;f[e.id]=(e.type==='checkbox'||e.type==='radio')?e.checked:e.value});
  return {f,rDraft,uid:fbUser?fbUser.uid:draftUid};
}
/* someone else signed in on this device: start with empty forms */
function resetDrafts(){
  document.querySelectorAll(FIELD_SEL).forEach(e=>{if(e.type==='file')return;if(e.type==='checkbox'||e.type==='radio')e.checked=false;else if(e.tagName==='SELECT')e.selectedIndex=0;else if(e.type!=='date')e.value=''});
  rDraft={waste:[]};drawRows();markTiles('i_kinds');showGroups();toggleSales();
  $('fw').reset();wSel.clear();$('tkNew').open=false;
  if(!viewAs)try{localStorage.removeItem('kq-draft')}catch(err){}
}
function restore(o){
  if(!o||!o.f)return;
  draftUid=o.uid||'';
  if(o.rDraft)rDraft={waste:o.rDraft.waste||[]};
  drawRows();
  for(const id in o.f){const e=$(id);if(!e)continue;if(e.type==='checkbox'||e.type==='radio')e.checked=!!o.f[id];else if(o.f[id]!=='')e.value=o.f[id]}
  markTiles('i_kinds');showGroups();toggleSales();
}
let sdT=null;
function saveDraft(){if(viewAs)return;clearTimeout(sdT);sdT=setTimeout(()=>{try{localStorage.setItem('kq-draft',JSON.stringify(snap()))}catch(err){}},400)}
document.addEventListener('input',e=>{if(e.target.closest('#fi,#fr,#fc,#fb,#fp,#fy,#fk,#fh'))saveDraft()});
if(!viewWant())try{restore(JSON.parse(localStorage.getItem('kq-draft')||'null'))}catch(err){}
/* fill a department list with the departments allowed for this person; lock it when there is only one */
function scopeSelect(id,list){
  list=openDepts(list);
  const el=$(id),cur=el.value;let keep='';try{keep=localStorage.getItem('kq-dept')||''}catch(err){}
  const want=list.includes(cur)?cur:list.includes(keep)?keep:list[0]||'';
  /* cash is given and deposited for a branch: its name alone, unless two places of one branch are in the list */
  const names=['h_dept','y_dept'].includes(id)&&uniq(list.map(d=>deptOf(d).b)).length===list.length?list.map(d=>{const b=BRANCHES.find(x=>x.id===deptOf(d).b);return b?[d,b.ar,b.en]:[d,deptOf(d).ar,deptOf(d).en]}):DEPT_O.filter(d=>list.includes(d[0]));
  const html=opts(names,want);
  if(el.dataset.list!==list.join()){el.innerHTML=html;el.dataset.list=list.join()}
  el.value=want;el.disabled=list.length<2;
  const box=el.closest('div');if(box&&!box.classList.contains('sec'))box.hidden=list.length<2&&!!list.length;
}
/* The date on a form: today, unless the person picked another one today or is still filling in yesterday's.
   An empty form never keeps yesterday's date, and nothing can be dated in the future. */
const FORM_DATES={i_date:['i_detail','i_item'],r_date:['r_notes','r_low','r_train'],c_date:['c_cash','c_mada','c_visa','c_mc','c_kapp','c_hunger','c_jahez','c_toyou','c_keeta','c_chefz','c_foodics'],b_date:['b_shop','b_amount'],p_date:['p_emp','p_what'],d_date:['d_emp','d_drink'],y_date:['y_recv','y_amount'],k_date:['k_item','k_amount'],h_date:['h_amount'],x_date:['x_foodics','x_note']};
Object.keys(FORM_DATES).forEach(id=>$(id).addEventListener('change',()=>{$(id).dataset.picked=bizDate()}));
const DATE_DEPT={i_date:'i_dept',r_date:'r_dept',c_date:'c_dept',b_date:'b_dept',p_date:'p_dept',d_date:'d_dept',k_date:'k_dept',h_date:'h_dept'};
const formBranch=id=>{const s=DATE_DEPT[id]&&$(DATE_DEPT[id]);return s&&s.value?deptOf(s.value).b:myBranch()};
function freshDate(id){
  const el=$(id),now=bizDate(),d=bizDate(formBranch(id)),v=el.value,own=el.dataset.picked===now;el.max=now;
  if(!v||v>now||(!own&&(v>d||v<addDays(d,-1)||(v<d&&FORM_DATES[id].every(f=>!val(f))))))el.value=d;
  dayLine(id);
}
/* the day a report is for, in words: after midnight people are not sure which day it is */
const dayName=d=>new Intl.DateTimeFormat(LANG==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{weekday:'long',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
function dayLine(id){const p=$(id+'_day');if(p&&$(id).value)p.textContent=L('هذا التقرير ليوم ','This report is for ')+dayName($(id).value)+' '+$(id).value}
Object.entries(DATE_DEPT).forEach(([id,s])=>{$(s).addEventListener('change',()=>freshDate(id));$(id).addEventListener('change',()=>dayLine(id))});
function dateOk(id,msg){if($(id).value<=bizDate())return true;say(msg,'التاريخ في المستقبل، اختر اليوم أو يوماً قبله · The date is in the future; choose today or an earlier day',1);$(id).focus();return false}
function setFormDefaults(){
  if(!editing)freshDate('i_date');
  freshDate('r_date');
  scopeSelect('i_dept',noteDepts());scopeSelect('r_dept',repDepts());scopeSelect('q_dept',noteDepts());drawSrc();
  if(editing){$('i_dept').value=editing.dept;$('i_dept').disabled=true}
  drawTo();drawApps();
  if(!editing)freshDate('i_date');freshDate('r_date');
  drawKinds($('i_dept').value);toggleSales();
}
['i_dept','r_dept','q_dept'].forEach(id=>$(id).addEventListener('change',e=>{try{localStorage.setItem('kq-dept',e.target.value)}catch(err){}if(id==='i_dept')drawKinds(e.target.value);if(id==='r_dept')toggleSales();if(id!=='q_dept')drawTo()}));

/* ---------- send a note ---------- */
$('fi').addEventListener('submit',async e=>{
  e.preventDefault();
  const k=kindVal();
  if(!k||kStep!=='done'){say('iMsg','اختر القسم أولاً · Choose a category first',1);return}
  if(!val('i_detail')&&!val('i_item')){say('iMsg','اكتب ما حدث · Describe what happened',1);$('i_detail').focus();return}
  if(!fs||!fbUser)return;
  if(iRec.busy()){say('iMsg','أوقف التسجيل أولاً · Stop the recording first',1);return}
  const ed=editing,dept=ed?ed.dept:$('i_dept').value;
  if(!noteDepts().includes(dept)){say('iMsg','اختر القسم · Choose the department',1);return}
  if(!dateOk('i_date','iMsg'))return;
  const btn=$('iBtn');btn.disabled=true;say('iMsg','جاري الإرسال… · Sending…');
  try{
    /* who may open the attachments besides management: maintenance (its requests) and the person chosen */
    const dv=k==='equipment'?await devCheck('i_dev',dept):null;if(dv&&dv.bad){say('iMsg',dv.bad,1);$('i_dev').focus();return}
    const share=withReaders(toVal('i_to'),k,dept),lv=staffNote(),ex=Object.assign({},k==='equipment'?{m:true}:{},lv.br?{b:true}:{},share.to?{to:share.to}:{}),pb=`depts/${dept}/photos`;
    let before=ed?ed.files:[],vBefore=ed?ed.voice:[];
    if(ed&&ed.draft)before=await copyFiles(ed.files,draftBase(),pb,ex);
    else if(ed&&Object.keys(ex).some(k=>k!=='b')){before=await copyFiles(ed.files,pb,pb,ex);vBefore=(await copyFiles(ed.voice.map(id=>({id})),`depts/${dept}/voice`,`depts/${dept}/voice`,ex)).map(f=>f.id)}
    const fr=await saveFiles(pb,iPick.items,ex);let lost=fr.lost+fr.big,queued=fr.queued;
    const vids=[];
    for(const c of iRec.clips){
      try{const ref=fs.collection(`depts/${dept}/voice`).doc();if(await save(ref,Object.assign({data:c.data,uid:fbUser.uid,at:Date.now()},ex,c.secs!=null?{secs:c.secs}:{}))==='queued')queued=true;vids.push(ref.id);voiceCache[dept+'/'+ref.id]=c.data}catch(err){lost++}
    }
    const shown=id=>{const g=$(id).closest('[data-g]');return !g||!g.hidden};
    const doc={t:'inc',date:$('i_date').value||(ed?ed.date:bizDate()),at:ed?ed.at:Date.now(),dept,uid:fbUser.uid,byName:myName(),byRole:role,kind:k,
      src:val('i_src'),staff:val('i_staff'),detail:val('i_detail'),/* an official visit is always urgent: it can bring a fine and a deadline */
      urg:k==='g_visit'||shown('i_allergy')&&$('i_allergy').checked?'high':$('i_urg').value,status:'open',photos:ed?ed.photos:[],files:[...before,...fr.files],voice:[...vBefore,...vids]};
    if(dv&&dv.no)Object.assign(doc,{dev:dv.no,devName:dv.name});
    Object.assign(doc,share);
    /* the branch was already told of a note sent before its details, unless it turns out to be urgent */
    if(lv.br)Object.assign(doc,!ed||ed.draft||isUrgent(doc)?lv:{br:true});
    if(ed)doc.writtenAt=Date.now();
    /* management is told of an urgent one; repairs have their own messages */
    if(isUrgent(doc)&&k!=='equipment'&&!isMgmt())doc.uPush=true;
    if(shown('i_item'))Object.assign(doc,{item:val('i_item'),order:val('i_order'),table:val('i_table'),ch:val('i_ch'),action:val('i_action'),allergy:$('i_allergy').checked});
    if(shown('i_asked'))Object.assign(doc,{asked:val('i_asked'),sent:val('i_sent')});
    if(shown('i_reason'))doc.reason=val('i_reason');
    if(shown('i_appr'))doc.appr=val('i_appr');
    if(shown('i_value'))doc.value=num($('i_value').value);
    const sent=ed&&!ed.draft;let no=sent?ed.no||'':'';
    if(!sent)no=doc.no=await takeNo(dept);
    if(await save(sent?fs.doc(`depts/${dept}/notes/${ed.id}`):fs.collection(`depts/${dept}/notes`).doc(),doc,sent?{mergeFields:Object.keys(doc)}:undefined)==='queued')queued=true;
    if(ed&&ed.draft)await dropDraft(ed).catch(()=>{});
    $('i_to').value='';
    ['i_item','i_order','i_table','i_asked','i_sent','i_staff','i_detail','i_value','i_appr','i_dev'].forEach(id=>$(id).value='');$('i_dev_n').textContent='';
    ['i_ch','i_src','i_action','i_reason'].forEach(id=>$(id).value='');$('i_urg').value='med';$('i_allergy').checked=false;$('i_now').checked=false;kStep='';
    document.querySelectorAll('input[name=i_kind]').forEach(r=>r.checked=false);markTiles('i_kinds');showGroups();
    iPick.clear();iRec.clear();if(ed&&editing===ed){editing=null;showEditing()}saveDraft();
    say('iMsg',queued?QUEUED:lost?'أُرسلت الملاحظة بدون بعض المرفقات · Note sent without some attachments':'تم إرسال الملاحظة ✓'+(no?' رقمها '+no:'')+' · Note sent'+(no?', number '+no:''),!!lost);
  }catch(err){say('iMsg',err&&err.code==='files'?'تعذّر إرسال المرفقات، حاول مرة ثانية · The attachments could not be sent, try again':errText(err),1)}finally{btn.disabled=false}
});

/* ---------- send the end-of-day report ---------- */
$('fr').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  const dept=$('r_dept').value,date=$('r_date').value||bizDate();
  if(!repDepts().includes(dept)){say('rMsg','اختر القسم · Choose the department',1);return}
  if(!dateOk('r_date','rMsg'))return;
  const btn=$('rBtn');btn.disabled=true;say('rMsg','جاري الإرسال… · Sending…');
  try{
    /* each person has their own report for a department and day: sending again updates theirs, never a colleague's */
    const old=rows('notes').find(x=>x.t==='rep'&&!x.hc&&x.dept===dept&&x.date===date&&x.uid===fbUser.uid),had=!!old,id=old?old.id:`r_${date}_${fbUser.uid}`;
    const ops={};
    for(const k in OPS_ID){const el=$(OPS_ID[k]);if(el.closest('[hidden]'))continue;const v=OPS_NUM.has(k)?num(el.value):el.value.trim();if(v!==null&&v!=='')ops[k]=v}
    const share=toVal('r_to'),fr=await saveFiles(`depts/${dept}/photos`,rPick.items,share.to?{to:share.to}:{});
    const doc={t:'rep',date,at:Date.now(),dept,uid:fbUser.uid,byName:myName(),byRole:role,files:[...((old&&old.files)||[]),...fr.files],none:$('r_none').checked,ops,
      waste:rDraft.waste.filter(w=>String(w.item||'').trim()).map(w=>({item:String(w.item).trim(),qty:num(w.qty),unit:w.unit,reason:w.reason,value:num(w.value)})),
      low:val('r_low'),notes:val('r_notes'),train:val('r_train'),chk:false};
    Object.assign(doc,share);
    doc.xq=readRepX(dept);
    const r=await save(fs.doc(`depts/${dept}/notes/${id}`),doc,{mergeFields:Object.keys(doc)});
    rDraft={waste:[]};drawRows();
    document.querySelectorAll('#fr input:not([type=checkbox]):not([type=date]),#fr textarea').forEach(el=>{if(!el.dataset.k)el.value=''});
    rPick.clear();$('r_to').value='';$('r_none').checked=false;clearRepX();$('r_prefill').textContent='';saveDraft();
    say('rMsg',r==='queued'?QUEUED:had?'تم تحديث التقرير ✓ · Report updated':'تم إرسال التقرير ✓ · Report sent');
  }catch(err){say('rMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- cards ---------- */
/* the top of every note: what it is and its state, then where, which department, who wrote it and when */
function noteTop(x,title,state,tags){
  const d=deptOf(x.dept),rl=ROLE_L[x.byRole],F=(a,e,v)=>`<div><dt>${esc(L(a,e))}</dt><dd>${v}</dd></div>`;
  return `<div class="nct"><h3>${esc(title)} ${noTag(x)}</h3>${state}</div>${tags?`<div class="top">${tags}</div>`:''}
    <dl class="ncf" data-raw>${F('المكان','Place',esc(d.b?brL(d.b):x.dept||'—'))}${F('القسم','Department',esc(d.cat?lab(CATS,d.cat):'—'))}
    ${F('سجّلها','Written by',`${esc(x.byName||'—')}${rl?`<small>${esc(L(rl[0],rl[1]))}</small>`:''}`)}${F('الوقت','When',`<span dir="ltr">${esc(noteDay(x))}</span><small>${esc(fmtTime(x.at))}</small>`)}</dl>`;
}
const noteSecH=(a,e,h)=>h?`<div class="ncs"><h4>${esc(L(a,e))}</h4>${h}</div>`:'';
/* reviewing a note closes it: the branch manager or officer, or management, never whoever wrote it (the main user has nobody above).
   A repair ends when its sender says it is solved; whoever may review can also end it, one step deeper so it is never by mistake */
const canReviewN=x=>!viewAs&&!!fbUser&&(x.uid===fbUser.uid?role==='owner':isMgmt()||isLead(x)||(leadBranch().includes(x.dept)&&noteSee().includes(x.dept)));
function closeHTML(i){
  const mine=!viewAs&&!!fbUser&&i.uid===fbUser.uid,can=canReviewN(i),mt=isMt(i),R=(a,e,v)=>v?`<div class="kv1"><span class="lbl">${esc(L(a,e))}</span><p class="txt" data-raw>${esc(v)}</p></div>`:'';
  const F=`<div><label>${esc(L('ما تم عمله','What was done'))}</label><input data-sol data-keep="sol" value="${esc(i.solution||'')}"></div>`;
  if(i.status==='done')return `<div class="solved"><b>✓ ${esc(L('تمت المراجعة','Reviewed'))}</b><span data-raw>${esc(i.doneBy||'')}${i.doneAt?' · '+esc(fmtDay(i.doneAt)):''}</span>${R('ما تم عمله','What was done',i.solution)}${R('السبب','Root cause',i.cause)}${R('لمنع تكراره','To stop it happening again',i.prevent)}</div>`
    +(can||mine?`<button class="btn ghost wide" data-reopen type="button">↺ ${esc(L('إعادة فتح الملاحظة','Open the note again'))}</button>`:'');
  if(mt)return `<div class="wait">${esc(i.mst==='fixed'?L('ينتظر تأكيد '+(i.byName||'المرسل')+' أنها انحلت','Waiting for '+(i.byName||'the sender')+' to confirm it is solved'):stageOf(i)==='new'?L('وصلت الصيانة، ولم يبدأ الإصلاح بعد','Maintenance has it; the repair has not started yet'):L('عند الصيانة: ','With maintenance: ')+lab(STAGES,stageOf(i)))}</div>`
    +(can||mine?`<div class="closebox"><details class="solve"><summary>${esc(L('انحلت بدون الصيانة؟','Solved without maintenance?'))}</summary><div class="grid">${F}</div><button class="btn wide" type="button" data-solve>✓ ${esc(mine&&!can?L('نعم، انحلت','Yes, it is solved'):L('تمت المراجعة','Reviewed'))}</button></details></div>`:'');
  if(!can)return `<div class="wait">${esc(L('بانتظار المراجعة من مدير الفرع أو الإدارة','Waiting to be reviewed by the branch manager or management'))}</div>`;
  return `<div class="closebox"><details class="solve"><summary>${esc(L('اكتب ما تم عمله (اختياري)','Write what was done (optional)'))}</summary><div class="grid">${F}<div><label>${esc(L('السبب الأساسي','Root cause'))}</label><input data-cause data-keep="cause" value="${esc(i.cause||'')}"></div><div><label>${esc(L('لمنع تكراره','To stop it happening again'))}</label><input data-prev data-keep="prev" value="${esc(i.prevent||'')}"></div></div></details><button class="btn wide" type="button" data-solve>✓ ${esc(L('تمت المراجعة','Reviewed'))}</button></div>`;
}
/* the number of a note: the first English letter of its branch, then a count that never repeats */
const noTag=x=>x.no?`<bdi class="nno">${esc(String(x.no).replace('-',''))}</bdi>`:'';
/* the real day beside the hour: a note written at 01:01 belongs to the evening before, but it is dated the day it was written */
const noteDay=x=>x.at&&x.date===ksaDay(x.at-dayStart(deptOf(x.dept).b)*36e5)?ksaDay(x.at):x.date||'';
/* one note in a list: only what is needed to know it. Everything else is inside */
const unseen=x=>!viewAs&&!!fbUser&&x.uid!==fbUser.uid&&x.status!=='done'&&!(x.seen||{})[fbUser.uid]&&Date.now()-(x.at||0)<3*864e5;
function noteMini(x){
  const q=x.t==='quick',txt=[q?'':x.item,q?x.memo:x.detail].filter(Boolean).join(' — '),g=KG.find(k=>k[0]===kgOf(x.kind));
  return `<article class="iss ncard ${q?'quick ':''}${urgOpen(x)?'high':x.status==='done'?'done':''}" data-dept="${esc(itemDept(x))}" data-id="${esc(x.id||'')}"><button type="button" class="ncb" data-raw data-open="notes|${esc(itemDept(x))}|${esc(x.id)}">
    <span class="nc1">${q?`<b class="nck">${esc(L('ملاحظة سريعة','Quick note'))}</b>`:`<b class="nck" style="--kc:${g[4]}">${kgIcon(g,20)}${esc(L(g[1],g[2]))}</b>`}${noTag(x)}${x.status==='done'?`<span class="tag ok">✓ ${esc(L('تمت المراجعة','Reviewed'))}</span>`:unseen(x)?`<span class="tag n">${esc(L('جديدة','New'))}</span>`:''}</span>
    <span class="nct2">${esc(txt.slice(0,400)||L('صورة أو تسجيل، افتحها','A photo or a recording; open it'))}</span>
    <span class="nc3"><b>${esc(brL(deptOf(x.dept).b))}</b> · ${esc(x.byName||'—')} · <span dir="ltr">${esc(noteDay(x))} ${esc(fmtTime(x.at))}</span></span></button></article>`;
}
/* urgent notes nobody has reviewed yet have their own box above the list, and are not repeated in it */
const urgOpened={};
function urgBox(k,l){
  if(!l.length)return '';const on=!!urgOpened[k];
  return `<div class="urgb"><button type="button" class="urgh" data-urg="${k}" aria-expanded="${on}" data-raw><span>🚨 ${esc(L('عاجلة','Urgent'))}</span><b>${l.length}</b></button>${on?`<div class="urgl">${l.map(noteMini).join('')}</div>`:''}</div>`;
}
/* the red bar leads straight to them */
$('urgBar').addEventListener('click',()=>{urgOpened.notes=urgOpened.crew=true});
document.addEventListener('click',e=>{const b=e.target.closest('[data-urg]');if(!b)return;const k=b.dataset.urg;urgOpened[k]=!urgOpened[k];render();const n=document.querySelector(`[data-urg="${k}"]`);if(n)n.focus({preventScroll:true})});
function incCard(i,mode){
  const tags=[];
  if(i.allergy)tags.push('<span class="tag r">⚠ حساسية · Allergy</span>');
  if(i.urg!=='med'||!i.urg)tags.push(`<span class="tag ${i.urg==='high'?'r':''}">${esc(lab(URG,i.urg))}</span>`);
  if(i.gc&&i.kind!=='complaint')tags.unshift(`<span class="tag a">${esc(L('الضيف اشتكى','The guest complained'))}</span>`);tags.unshift(kgTag(i.kind));tags.push(repeatTag(i));if(isMt(i)&&i.status!=='done')tags.unshift(stageTag(i));
  const state=i.status==='done'?'<span class="tag lg ok">✓ تمت المراجعة · Reviewed</span>':isMt(i)?'<span class="tag lg a">مفتوحة · Open</span>':'<span class="tag lg a">بانتظار المراجعة · To review</span>';
  const info=[
    i.item&&['الطبق · Plate',i.item],i.order&&['رقم الطلب · Order',i.order],i.table&&['الطاولة · Table',i.table],i.ch&&['نوع الطلب · Order type',lab(CHANNELS,i.ch)],
    i.asked&&['طلب الضيف · Guest asked',i.asked],i.sent&&['ما خرج · What was sent',i.sent],
    i.src&&['الخطأ من · Caused by',lab(SOURCES,i.src)],i.action&&['الإجراء · Action',lab(ACTIONS,i.action)],
    i.reason&&['لماذا مجاني · Why free',lab(COMP_R,i.reason)],i.appr&&['اعتمده · Approved by',i.appr],i.value!=null&&['الخسارة · Lost (SAR)',sar(i.value)],i.staff&&['الموظف · Staff',i.staff]
  ].filter(Boolean);
  if(i.dev)info.unshift(['الجهاز · Device',[i.devName,i.dev].filter(Boolean).join(' · ')]);
  const dept=i._dept||i.dept,mine=!!fbUser&&i.uid===fbUser.uid;
  let foot='';
  if(i.reply)foot+=`<div class="reply"><b>${esc(L('رد '+(i.replyBy||'الإدارة'),'Reply from '+(i.replyBy||'management')))}:</b> <span data-raw>${esc(i.reply)}</span></div>`;
  if(i.status!=='done'&&mine&&isMt(i)&&i.mst==='fixed'){
    const last=(i.mlog||[]).filter(m=>m.st==='fixed').pop()||{};
    foot+=`<div class="askfix"><b>${esc(L('الصيانة أصلحتها. هل انحلت المشكلة؟','Maintenance says it is repaired. Is it solved?'))}</b>${last.text?`<p class="txt" data-raw>${esc(last.text)}</p>`:''}<input type="hidden" data-sol value="${esc(last.text||L('تم الإصلاح','Repaired'))}">
      <button class="btn" type="button" data-solve>${esc(L('✓ نعم، انحلت','✓ Yes, it is solved'))}</button>
      <label>${esc(L('إذا لا، ما الذي ما زال؟','If not, what is still wrong?'))}</label><input data-nty data-keep="nty" aria-label="${esc(L('ما الذي ما زال؟','What is still wrong?'))}"><button class="btn ghost" type="button" data-notyet>${esc(L('لا، ما زالت','No, it is not'))}</button></div>`;
  }else foot+=closeHTML(i);
  return `<article class="iss ${isUrgent(i)?'high':i.urg==='med'?'med':''} ${i.status==='done'?'done':''}" data-dept="${esc(dept)}" data-id="${esc(i.id||'')}">
    ${noteTop(i,lab(KINDS,i.kind),state,tags.filter(Boolean).join(''))}
    ${noteSecH('ماذا حدث','What happened',(i.detail?`<p class="txt">${esc(i.detail)}</p>`:'')+voicesHTML(i.voice,dept,i.vtext))}
    ${noteSecH('التفاصيل','Details',info.length?`<div class="kv">${info.map(x=>`<div><span>${esc(x[0])}</span>${esc(x[1])}</div>`).join('')}</div>`:'')}
    ${noteSecH('الصور والملفات','Photos and files',thumbsHTML(i.photos,dept)+filesHTML(i.files,`depts/${dept}/photos`))}
    ${foot}${xfoot(i,mode)}</article>`;
}
function repCard(r,mode){
  const s=r.sales||{},o=r.ops||{},tags=[];
  if(r.hc)tags.push(`<span class="tag ${hcBad(r).length?'a':'ok'}" data-raw>${esc(L('تفقد السكن','Housing check'))}</span>`);
  if(r.chk)tags.push(chkTag(r));
  if(r.none)tags.push('<span class="tag ok">✓ بدون مشاكل · No problems</span>');
  if(s.diff!=null&&s.diff!==0)tags.push(`<span class="tag ${s.diff<0?'r':'a'}">الفرق · Variance ${esc((s.diff>0?'+':'')+sar(s.diff))}</span>`);
  if((r.waste||[]).length)tags.push(`<span class="tag">${r.waste.length} هدر · waste</span>`);
  if((r.mistakes||[]).length)tags.push(`<span class="tag a">${r.mistakes.length} أخطاء موظفين · staff mistakes</span>`);
  const sRows=[['الكاش · Cash (A)',s.cash],['مدى · Mada',s.mada],['فيزا · Visa',s.visa],['ماستركارد · Mastercard',s.mc],['الشبكة · Card (B)',s.card],['تطبيق كنزو · Kenzo App',s.kapp],['هنقرستيشن · HungerStation',s.hunger],['جاهز · Jahez',s.jahez],['تويو · ToYou',s.toyou],['كيتا · Keeta',s.keeta],['ذا شفز · The Chefz',s.chefz],['التطبيقات · Apps (C)',s.apps],['الفعلي · Actual (A+B+C)',s.total],['فودكس · Foodics',s.foodics]].filter(x=>x[1]!=null);
  const oRows=OPS.filter(x=>o[x[0]]!=null&&o[x[0]]!=='').map(x=>[x[1]+' · '+x[2],o[x[0]]]);
  const kv=rows=>`<div class="kv">${rows.map(x=>`<div><span>${esc(x[0])}</span>${esc(typeof x[1]==='number'?sar(x[1]):x[1])}</div>`).join('')}</div>`;
  const signed=[r.cashier&&'الكاشير · Cashier: '+r.cashier,r.sup&&'المشرف · Supervisor: '+r.sup].filter(Boolean).join(' · ');
  return `<details class="rep"><summary><span><b>${esc(deptL(r.dept))}</b> <span class="muted" data-raw>${esc(r.date)} · ${esc(fmtTime(r.at))}${r.byName?' · '+esc(r.byName):''}</span></span>${tags.join('')}</summary><div class="body">
    ${sRows.length||r.orders!=null?`<div><h4>المبيعات · Sales${r.orders!=null?' · '+esc(r.orders)+' طلب · orders':''}</h4>${kv(sRows)}${s.diff!=null?`<p class="txt"><b class="${s.diff<0?'neg':s.diff>0?'pos':'zero'}">الفرق · Variance: ${esc((s.diff>0?'+':'')+sar(s.diff))} SAR</b>${s.note?' — '+esc(s.note):''}</p>`:''}</div>`:''}
    ${oRows.length?`<div><h4>العمليات والخدمة · Operations and service</h4>${kv(oRows)}</div>`:''}
    ${(r.waste||[]).length?`<div><h4>الهدر · Waste</h4><ul>${r.waste.map(w=>`<li>${esc(w.item)} — ${esc(w.qty==null?'':w.qty)} ${esc(w.unit)} · ${esc(lab(WASTE_R,w.reason))}${w.value!=null?' · '+esc(sar(w.value))+' SAR':''}</li>`).join('')}</ul></div>`:''}
    ${(r.mistakes||[]).length?`<div><h4>أخطاء الموظفين · Staff mistakes</h4><ul>${r.mistakes.map(m=>`<li><b>${esc(m.who)}</b>: ${esc(m.what)}${m.action?' — '+esc(m.action):''}</li>`).join('')}</ul></div>`:''}
    ${r.low?`<div><h4>قارب على النفاد · Running low</h4><p class="txt">${esc(r.low)}</p></div>`:''}
    ${r.hc?hcHTML(r):xqRows(r).length?`<div><h4>بنود إضافية · Added items</h4><div class="kv" data-raw>${xqRows(r).map(q=>`<div><span>${esc(q[0])}</span>${esc(q[1])}</div>`).join('')}</div></div>`:''}
    ${r.notes?`<div><h4>ملاحظات · Notes</h4><p class="txt">${esc(r.notes)}</p></div>`:''}
    ${filesHTML(r.files,`depts/${r._dept||r.dept}/photos`)}
    ${signed?`<p class="muted">${esc(signed)}</p>`:''}
  ${xfoot(r,mode)}</div></details>`;
}

/* ---------- numbers ---------- */
function latestReps(reps){const m=new Map();reps.forEach(r=>{const k=r.dept+'|'+r.date+'|'+(r.uid||'')+(r.hc?'|h':''),o=m.get(k);if(!o||r.at>o.at)m.set(k,r)});return [...m.values()]}
const salesOf=r=>{const s=r.sales||{};return num(s.foodics)!=null?num(s.foodics):num(s.total)};
function maxCount(inc,rep,kindTest,opKey){
  const m=new Map();
  inc.filter(kindTest).forEach(i=>{const k=i.dept+'|'+i.date;m.set(k,(m.get(k)||0)+1)});
  rep.forEach(r=>{const n=num(r.ops&&r.ops[opKey]);if(n!=null){const k=r.dept+'|'+r.date;m.set(k,Math.max(m.get(k)||0,n))}});
  let t=0;m.forEach(v=>t+=v);return t;
}
const cashSales=x=>num(x.foodics)!=null?num(x.foodics):num(x.total);
/* one row per department and day with sales: all of that day's cash reports, or the sales in an older end-of-day report */
function salesDays(rep,money){
  const m=new Map();
  money.filter(x=>x.t==='cash'&&!x.void).forEach(c=>{const k=c.dept+'|'+c.date;let r=m.get(k);
    if(!r){r={dept:c.dept,date:c.date,n:0,sales:0,orders:null,os:0,diff:0,short:0,over:0,mix:{}};m.set(k,r)}
    const d=num(c.diff)||0;r.n++;r.sales+=cashSales(c)||0;r.diff+=d;r.short+=shortOf(c);r.over+=overOf(c);if(num(c.orders))r.os+=cashSales(c)||0;
    if(num(c.orders)!=null)r.orders=(r.orders||0)+num(c.orders);
    PAY.forEach(p=>{r.mix[p[0]]=(r.mix[p[0]]||0)+(num(c[p[0]])||0)})});
  rep.filter(r=>deptOf(r.dept).sales&&(r.sales||num(r.orders)!=null)).forEach(r=>{const k=r.dept+'|'+r.date;if(m.has(k))return;
    const s=r.sales||{},d=num(s.diff)||0;
    m.set(k,{dept:r.dept,date:r.date,n:0,sales:salesOf(r)||0,orders:num(r.orders),os:num(r.orders)?salesOf(r)||0:0,diff:d,short:Math.min(0,d),over:Math.max(0,d),mix:Object.fromEntries(PAY.map(p=>[p[0],num(s[p[0]])||0]))})});
  return [...m.values()];
}
/* the operations section of the cashiers' daily reports, added up per department and day, read like an end-of-day report */
function cashOps(money){
  const m=new Map();
  money.filter(x=>x.t==='cash'&&!x.void&&x.ops).forEach(c=>{const k=c.dept+'|'+c.date;let r=m.get(k);if(!r){r={dept:c.dept,date:c.date,ops:{},cashOps:true};m.set(k,r)}
    for(const o in c.ops){const v=c.ops[o];if(OPS_NUM.has(o)){if(num(v)!=null)r.ops[o]=o==='waitmin'?Math.max(r.ops[o]||0,num(v)):(r.ops[o]||0)+num(v)}else if(v)r.ops[o]=r.ops[o]?r.ops[o]+' / '+v:v}});
  return [...m.values()];
}
function stats(list,money,buyList){
  money=money||[];
  const inc=list.filter(x=>x.t==='inc'),rep0=latestReps(list.filter(x=>x.t==='rep'));
  const co=cashOps(money),seen=new Set(co.map(r=>r.dept+'|'+r.date)),rep=[...rep0,...co.filter(()=>true)];
  const sd=salesDays(rep0,money),buys=(buyList||money.filter(x=>x.t==='buy')).filter(x=>!x.void);
  const sales=sd.reduce((t,r)=>t+r.sales,0),orders=sd.reduce((t,r)=>t+(r.orders||0),0);
  /* order accuracy: only mistakes from branches and days whose order count is in (Qaf can report before Taif does) */
  const oKeys=new Set(sd.filter(r=>r.orders).map(r=>deptOf(r.dept).b+'|'+r.date)),hasO=x=>oKeys.has(deptOf(x.dept).b+'|'+x.date);
  const errs=maxCount(inc.filter(hasO),rep.filter(hasO),i=>ERR.has(i.kind),'errors');
  const mistakes=maxCount(inc,rep,i=>ERR.has(i.kind),'errors');
  const acc=orders?Math.max(0,100-errs/orders*100):null;
  const compV=sum(inc.filter(i=>i.kind==='comp'),i=>i.value);
  const wastedV=sum(inc.filter(i=>WASTED.includes(i.kind)),i=>i.value);
  const errV=sum(inc.filter(i=>!['comp',...WASTED].includes(i.kind)),i=>i.value);
  const wasteV=sum(rep0.flatMap(r=>r.waste||[]),w=>w.value);
  const short=sd.reduce((t,r)=>t+r.short,0),over=sd.reduce((t,r)=>t+r.over,0),osales=sd.reduce((t,r)=>t+r.os,0),variance=sd.reduce((t,r)=>t+r.diff,0);
  const solvedL=inc.filter(i=>i.status==='done');
  const hrs=solvedL.filter(i=>i.doneAt&&i.at).map(i=>(i.doneAt-i.at)/36e5);
  const compl=maxCount(inc,rep,isCompl,'compl'),complO=maxCount(inc.filter(hasO),rep.filter(hasO),isCompl,'compl'),praise=sum(rep,r=>r.ops&&r.ops.praise);
  const waits=rep.map(r=>num(r.ops&&r.ops.waitmin)).filter(x=>x!=null);
  return {inc,rep:rep0,opsRows:rep,sd,buys,purch:sum(buys,b=>b.amount),sales,orders,errs,mistakes,acc,compV,wastedV,errV,wasteV,short,over,osales,complO,variance,loss:compV+wastedV+errV+wasteV-short,
    allergy:inc.filter(i=>i.allergy).length,solved:solvedL.length,avgH:hrs.length?hrs.reduce((a,b)=>a+b,0)/hrs.length:null,
    openUrgent:inc.filter(i=>i.status!=='done'&&isUrgent(i)).length,compl,praise,wait:waits.length?waits.reduce((a,b)=>a+b,0)/waits.length:null};
}
const ofSales=(v,st)=>{if(!st.sales)return '';const p=pfmt(pctf(v,st.sales));return `${p} من المبيعات · ${p} of sales`};
const bi=t=>{t=String(t??'');const i=t.indexOf(' · ');return i<0?esc(t):`${esc(t.slice(0,i))}<span class="en" dir="ltr">${esc(t.slice(i+3))}</span>`};
function fig(v,label,small,tone,key){const t=key?'button':'div';return `<${t} class="fig ${tone||''}"${key?` type="button" data-dr="${esc(key)}" data-drt="${esc(label)}"`:''}><span class="fl">${bi(label)}</span><b>${esc(v)}</b>${small?`<small>${bi(small)}</small>`:''}</${t}>`}
/* cash, the average bill and purchases have their own pages under Money and Purchases; here only the accountant's final copy of them */
function figCards(st){
  return fig(sar(st.sales),'المبيعات (ريال) · Sales (SAR)',st.orders?`${st.orders} طلب · ${st.orders} orders`:'','','sales')
   +(st.acc==null?fig(String(st.mistakes),'أخطاء الطلبات · Order mistakes','النسبة تظهر بعد إدخال عدد الطلبات من فودكس · The % shows once the Foodics order count is in','','mistakes')
     :fig(pfmt(st.acc),'دقة الطلبات · Order accuracy',`الأخطاء ${st.errs}، الهدف 98% · ${st.errs===1?'1 mistake':st.errs+' mistakes'}, target 98%`,st.acc<98?'bad':'good','mistakes'))
   +fig(sar(st.compV),'طلبات مجانية (ريال) · Free orders (SAR)',ofSales(st.compV,st),st.compV?'warn':'','comp')
   +fig(sar(st.wastedV+st.wasteV),'هدر وإتلاف (ريال) · Waste (SAR)',ofSales(st.wastedV+st.wasteV,st),st.wastedV+st.wasteV?'warn':'','waste')
   +(!aFinal?'':fig(sar(st.short),'عجز الكاش · Cash short','',st.short<0?'bad':'','shortall')+fig(sar(st.over),'زيادة الكاش · Extra cash','',st.over?'warn':'','overall')
   +fig(st.orders?sar(st.osales/st.orders):'—','متوسط الفاتورة (ريال) · Average check (SAR)',st.orders?`${st.orders} طلب · ${st.orders} orders`:'','','sales'))
   +fig(st.orders?String(Math.round(st.complO/st.orders*1000)/10):'—','شكاوى لكل 100 طلب · Complaints per 100 orders',`الشكاوى: ${st.compl} · Complaints: ${st.compl}`,st.orders&&st.complO/st.orders>.01?'warn':'','compl')
   +(!aFinal?'':fig(sar(st.purch),'المشتريات (ريال) · Purchases (SAR)',st.buys.length?`فواتير: ${st.buys.length} · Bills: ${st.buys.length}`:'',st.purch?'warn':'','purch'))
   +fig(String(st.inc.length),'ملاحظات · Notes','','','notes')
   +fig(String(st.openUrgent),'عاجلة مفتوحة · Urgent and open',st.allergy?`${st.allergy} حساسية · ${st.allergy} allergy`:'',st.openUrgent?'bad':'','urgent');
}
function countRows(list,key,labf,valf){
  const m=new Map();
  list.forEach(x=>{const k=key(x);if(k==null||k==='')return;m.set(k,(m.get(k)||0)+(valf?(num(valf(x))||0):1))});
  return [...m].map(([k,n])=>({k,label:labf?labf(k):k,n}));
}
function bars(rows,fmt,hot,pref){
  rows=rows.filter(r=>r.n>0).sort((a,b)=>b.n-a.n);
  const tot=rows.reduce((t,r)=>t+r.n,0);
  if(!tot)return '<p class="muted">لا توجد بيانات بعد · No data yet</p>';
  return rows.slice(0,10).map(r=>{const p=r.n/tot*100;const g=pref?'button':'div';return `<${g} class="br${hot&&hot(r.k)?' hot':''}"${pref?` type="button" data-dr="${esc(pref+':'+r.k)}" data-drt="${esc(r.label)}"`:''}><span>${esc(r.label)}</span><span class="bt"><i style="width:${p.toFixed(1)}%"></i></span><b>${esc(fmt?fmt(r.n):String(r.n))} · ${pfmt(p)}</b></${g}>`}).join('');
}

/* ---------- data ---------- */
/* management's lists and figures leave out staff notes still with the branch ("lv"); they are in Staff notes */
const allItems=()=>rows('notes');
/* departments expected to send an end-of-day report: every non-sales department of a branch that has someone running it */
const headDepts=()=>uniq(Object.values(users).flatMap(u=>BR_ROLES.includes(u.role)&&u.branch?userBranches(u).flatMap(brDepts):u.role==='headchef'?u.depts||[]:u.role==='whead'?uniq([u.dept||'wh',...(u.depts||[])]):LEGACY_ROLES.includes(u.role)&&u.dept?[u.dept]:[]).filter(d=>!deptOf(d).sales&&!deptOf(d).off&&deptOf(d).cat!=='housing'));
/* newest first */
const sortInc=(a,b)=>(b.at||0)-(a.at||0);
/* open urgent notes stay on top until they are solved */
const urgOpen=x=>x.status!=='done'&&((x.t==='inc'&&isUrgent(x))||(x.t==='quick'&&!!x.now));
const sortUrg=(a,b)=>(urgOpen(b)?1:0)-(urgOpen(a)?1:0)||sortInc(a,b);
const loaded=()=>ready('notes');
function waiting(ready,html,empty){return html||(!ready?'<div class="empty">جاري التحميل… · Loading…</div>':`<div class="empty">${empty}</div>`)}

/* ---------- views ---------- */
/* the notes page: a place, one of the seven categories, and the sender's name or the note's number. The rest is behind the filter button */
const noteBrand=x=>(BRANCHES.find(b=>b.id===deptOf(x.dept).b)||{}).brand||'';
let nPlace='',nKindV='';
/* a place is one branch, or all the branches of Kenzo or of Qaf ("B:") */
const inPlaceN=x=>!nPlace||(nPlace.startsWith('B:')?noteBrand(x)===nPlace.slice(2):deptOf(x.dept).b===nPlace);
const inKindN=x=>!nKindV||(x.t==='inc'&&kgOf(x.kind)===nKindV);
/* the dates start as the last 30 days; anything else counts as a filter */
const nDates30=()=>$('nTo').value===bizDate()&&$('nFrom').value===addDays(bizDate(),-29);
const nDepts=()=>isMgmt()?ALL_DEPTS:uniq([...noteSee(),...allItems().map(x=>x.dept)]);
function drawNoteFil(list){
  const put=(id,h,v)=>{const s=$(id);if(s.dataset.h!==h){s.innerHTML=h;s.dataset.h=h}s.value=v},O=(v,t,n,cur)=>`<option value="${esc(v)}" data-n="${n}">${esc(t)}${v===cur?'':` (${n})`}</option>`;
  const mine=uniq(nDepts().map(d=>deptOf(d).b)),bs=BRANCHES.filter(b=>mine.includes(b.id)),by=k=>bs.filter(b=>b.brand===k),inK=list.filter(inKindN),cnt=f=>inK.filter(f).length;
  if(nPlace&&!nPlace.startsWith('B:')&&!mine.includes(nPlace))nPlace='';
  put('nPlace',O('',L('كل الفروع','All branches'),inK.length,nPlace)+[['KENZO','كنزو','Kenzo'],['QAF','قاف','Qaf']].map(k=>{const l=by(k[0]);return !l.length?'':`<optgroup label="${esc(L(k[1],k[2]))}">${l.length>1?O('B:'+k[0],L('كل فروع '+k[1],'All '+k[2]),cnt(x=>noteBrand(x)===k[0]),nPlace):''}${l.map(b=>O(b.id,brL(b.id),cnt(x=>deptOf(x.dept).b===b.id),nPlace)).join('')}</optgroup>`}).join(''),nPlace);
  $('nPlace').hidden=bs.length<2;
  const here=list.filter(inPlaceN);
  put('nKind',O('',L('كل التصنيفات','All categories'),here.length,nKindV)+KG.map(g=>O(g[0],L(g[1],g[2]),here.filter(x=>x.t==='inc'&&kgOf(x.kind)===g[0]).length,nKindV)).join(''),nKindV);
  const on=[nFilter!=='open',!nDates30()].filter(Boolean).length,b=$('nMore');b.querySelector('b').hidden=!on;b.querySelector('b').textContent=on;b.setAttribute('aria-expanded',!$('nMoreBox').hidden);$('nClear').hidden=!on;
  const st=allItems().filter(x=>x.star&&x.t!=='rep').length;$('nStarB').hidden=!starNav()&&!st;$('nStarB').innerHTML=`<span class="stx">★</span> ${esc(L('المهم','Important'))} (${st})`;
  const names=uniq(allItems().filter(x=>x.t!=='rep').map(x=>x.byName).filter(Boolean)).sort().map(n=>`<option value="${esc(n)}"></option>`).join('');if($('nNames').dataset.h!==names){$('nNames').innerHTML=names;$('nNames').dataset.h=names}
}
const redrawNotes=()=>{renderNotes();langify($('v-notes'))};
['nPlace','nKind'].forEach(id=>$(id).addEventListener('change',e=>{if(id==='nPlace')nPlace=e.target.value;else nKindV=e.target.value;redrawNotes()}));
{let t=0;$('nBy').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(redrawNotes,180)})}
$('nMore').onclick=()=>{$('nMoreBox').hidden=!$('nMoreBox').hidden;$('nMore').setAttribute('aria-expanded',!$('nMoreBox').hidden)};
$('nClear').onclick=()=>{$('nTo').value=bizDate();$('nFrom').value=addDays(bizDate(),-29);document.querySelector('#nChips [data-s=open]').click()};
/* "T15", "t-15" and "15" all find note 15; anything else is a name */
const noKey=s=>fold(s).replace(/[^\p{L}\p{N}]/gu,'');
const byOrNo=(x,q)=>/\d/.test(q)?!!x.no&&(noKey(x.no)===q||(/^\d+$/.test(q)&&noKey(x.no).replace(/^\p{L}+/u,'')===q)):noKey(x.byName).includes(q);
function renderNotes(){
  const q=noKey($('nBy').value),d30=nDates30(),st=q&&nFilter==='open'?'all':nFilter,t=$('nTo').value;
  /* a name or a number is looked for in every state, and further back */
  const f=q&&d30?addDays(bizDate(),-89):$('nFrom').value;
  if(f)needFrom(f);
  const N=allItems().filter(x=>['inc','quick'].includes(x.t)&&(!q||byOrNo(x,q)));
  const all=N.filter(x=>(st==='all'||(st==='done')===(x.status==='done'))&&(!f||x.date>=f||(d30&&urgOpen(x)))&&(!t||x.date<=t)).sort(sortInc);
  drawNoteFil(all);
  {const l=(STAT&&STAT.list||[]).filter(x=>x.n>0);$('nStat').hidden=!l.length;$('nStat').innerHTML=l.length?`<b>${esc(L('ملاحظات محفوظة لم تُرسل منذ أكثر من 3 أيام','Saved notes not sent for more than 3 days'))}</b> ${l.map(x=>`<span class="nw">${esc(x.name)}: <b>${esc(x.n)}</b></span>`).join(' · ')}<small>${esc(L('العدد فقط، المحتوى عند صاحبها','Only the number; the content stays with its writer'))}</small>`:''}
  const both=all.filter(x=>inPlaceN(x)&&inKindN(x)),ur=q||st==='done'?[]:both.filter(urgOpen),rest=both.filter(x=>!ur.includes(x));
  $('nUrg').innerHTML=urgBox('notes',ur);
  $('nInfo').textContent=(q?L('النتائج: ','Found: '):st==='open'?L('بانتظار المراجعة: ','To review: '):st==='done'?L('تمت مراجعتها: ','Reviewed: '):L('كل الملاحظات: ','All notes: '))+both.length+(ur.length?L(`، منها ${ur.length} عاجلة`,`, ${ur.length} urgent`):'')+(q&&d30?' · '+L('آخر 90 يوماً','last 90 days'):d30?' · '+L('آخر 30 يوماً','last 30 days'):$('nFrom').value||t?' · '+[$('nFrom').value,t].filter(Boolean).join(' → '):'');
  keepTyping('nList',rest.length||!ur.length?waiting(loaded(),rest.map(noteMini).join(''),q?'لا توجد نتائج · No results':st==='open'?'لا توجد ملاحظات بانتظار المراجعة ✓ · No notes to review':'لا يوجد شيء هنا · Nothing here'):'');
}
function renderAnalysis(){
  const from=$('aFrom').value,to=$('aTo').value,br=$('aBranch').value;
  if(!from||!to||from>to){$('aLead').textContent='اختر فترة صحيحة · Choose a valid period';return}
  needFrom(from);
  const inRange=x=>x.date>=from&&x.date<=to&&(!br||deptOf(x.dept).b===br);
  /* final figures: only the days the accountant approved, and the bills that were checked */
  const items=allItems().filter(x=>inRange(x)&&!(aFinal&&x.t==='rep'&&deptOf(x.dept).sales)),fm=aFinal?finalMoney(inRange):null;
  const st=stats(items,aFinal?fm:allMoney().filter(inRange),allBuys().filter(x=>inRange(x)&&(!aFinal||x.chk))),days=daysBetween(from,to);
  document.querySelectorAll('#aMode [data-am]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.am==='final')===aFinal?'true':'false'));
  {const all=uniq(allCash().filter(x=>!x.void&&inRange(x)).map(x=>deptOf(x.dept).b+'|'+x.date)).length;$('aFinInfo').hidden=!aFinal;$('aFinInfo').textContent=aFinal?L(`اعتمد المحاسب ${fm.length} من ${all} يوم مبيعات. الأيام الباقية غير محسوبة هنا.`,`The accountant approved ${fm.length} of ${all} sales days. The others are not counted here.`):''}
  $('aWin').hidden=!olderBusy();
  const hd=headDepts().filter(d=>!br||deptOf(d).b===br);
  const got=new Set(st.rep.filter(r=>hd.includes(r.dept)).map(r=>r.dept+'|'+r.date));
  const comply=hd.length?pctf(got.size,hd.length*days):null;
  const solvedP=st.inc.length?pctf(st.solved,st.inc.length):null;
  const guestTot=st.compl+st.praise;
  const stk=isStock(br);['aCh','aLoss','aComp','aItems','aMix','aGuest'].forEach(i=>$(i).closest('.panel').hidden=stk);
  $('aLead').hidden=stk;
  $('aKpis').innerHTML=stk?stockFigs(br,from,to)+fig(String(st.inc.length),'ملاحظات · Notes','','','notes')+fig(String(st.openUrgent),'عاجلة مفتوحة · Urgent and open','',st.openUrgent?'bad':'','urgent'):figCards(st)
    +fig(sar(st.loss),'مجموع الخسائر (ريال) · Total losses (SAR)',ofSales(st.loss,st),st.loss?'warn':'','loss')
    +fig(pfmt(comply),'التقارير المرسلة · Reports sent',hd.length?`وصل ${got.size} من ${hd.length*days} تقرير مطلوب · ${got.size} of ${hd.length*days} expected reports`:'لم ينضم رؤساء الأقسام بعد · No heads have joined yet',comply==null?'':comply<90?'bad':'good','reps')
    +fig(pfmt(solvedP),'ملاحظات تمت مراجعتها · Reviewed notes',st.avgH!=null?`متوسط ${Math.round(st.avgH*10)/10} ساعة · avg ${Math.round(st.avgH*10)/10} hours`:'','','solved')
    +fig(pfmt(guestTot?pctf(st.praise,guestTot):null),'رضا الضيوف · Guest satisfaction',guestTot?`الإشادات ${st.praise} من أصل ${guestTot}، والشكاوى ${st.compl} · ${st.praise} compliments out of ${guestTot} comments, the other ${st.compl} are complaints`:'لا توجد آراء بعد · No comments yet',guestTot?(st.praise>=st.compl?'good':'bad'):'','guest')
    +fig(st.wait==null?'—':Math.round(st.wait)+L(' دقيقة',' min'),'متوسط الانتظار · Avg. waiting time','','','wait');
  const srcRows=countRows(st.inc.filter(i=>i.src),i=>i.src,k=>lab(SOURCES,k));
  const srcTot=srcRows.reduce((t,r)=>t+r.n,0),topSrc=srcRows.slice().sort((a,b)=>b.n-a.n)[0];
  const kindRows=countRows(st.inc,i=>i.kind,k=>lab(KINDS,k)),topKind=kindRows.slice().sort((a,b)=>b.n-a.n)[0];
  const la=[],le=[],half=s=>s.split(' · ');
  if(st.allergy){la.push(`⚠ ملاحظات حساسية ضيوف: ${st.allergy}.`);le.push(st.allergy===1?'1 allergy note.':`${st.allergy} allergy notes.`)}
  if(st.acc!=null){if(st.acc<98){la.push(`دقة الطلبات ${pfmt(st.acc)}، أقل من هدف 98%.`);le.push(`Order accuracy is ${pfmt(st.acc)}, below the 98% target.`)}else{la.push(`دقة الطلبات ${pfmt(st.acc)} ضمن الهدف.`);le.push(`Order accuracy is ${pfmt(st.acc)}, on target.`)}}
  else if(st.mistakes){la.push(`أخطاء الطلبات: ${st.mistakes}.`);le.push(st.mistakes===1?'1 order mistake.':`${st.mistakes} order mistakes.`)}
  if(topSrc){const p=pfmt(pctf(topSrc.n,srcTot)),h=half(topSrc.label);la.push(`${p} من الملاحظات سببها ${h[0]}.`);le.push(`${p} of notes were caused by ${h[1]||h[0]}.`)}
  else if(topKind){const h=half(topKind.label);la.push(`أكثر الملاحظات: ${h[0]}.`);le.push(`Most notes: ${h[1]||h[0]}.`)}
  if(!la.length){if(st.inc.length||st.rep.length){la.push('لا توجد مشاكل كبيرة في هذه الفترة.');le.push('No major problems in this period.')}else{la.push('لا توجد بيانات في هذه الفترة بعد.');le.push('No data in this period yet.')}}
  $('aLead').innerHTML=`${esc(la.join(' '))}<span class="en" dir="ltr" style="display:block;font-size:16px;margin-top:4px">${esc(le.join(' '))}</span>`;
  $('aGroup').innerHTML=bars(countRows(st.inc,i=>kgOf(i.kind),k=>lab(KG,k)),null,null,'kg');
  $('aSrc').innerHTML=bars(srcRows,null,null,'src');
  $('aDept').innerHTML=bars(countRows(st.inc,i=>i.dept,dname),null,null,'dept');
  $('aCh').innerHTML=bars(countRows(st.inc.filter(i=>i.ch&&(ERR.has(i.kind)||i.kind==='late')),i=>i.ch,k=>lab(CHANNELS,k)),null,null,'ch');
  $('aLoss').innerHTML=bars([{k:'comp',label:'طلبات مجانية · Free orders',n:st.compV},{k:'wasted',label:'طلبات أُتلفت أو أُلغيت · Wasted or cancelled orders',n:st.wastedV},{k:'err',label:'أخطاء أخرى · Other mistakes',n:st.errV},{k:'waste',label:'هدر المطبخ · Kitchen waste',n:st.wasteV},{k:'cash',label:'عجز عن فودكس · Short against Foodics',n:-st.short}],n=>sar(n)+' SAR',null,'lossk');
  $('aComp').innerHTML=bars(countRows(st.inc.filter(i=>i.kind==='comp'),i=>i.reason||'other',k=>lab(COMP_R,k),i=>i.value),n=>sar(n)+' SAR',null,'compr');
  const itemsRows=countRows(st.inc.filter(i=>ERR.has(i.kind)&&i.item),i=>i.item.trim().toLowerCase());
  itemsRows.forEach(r=>{const x=st.inc.find(i=>i.item&&i.item.trim().toLowerCase()===r.k);r.label=x?x.item:r.k});
  $('aItems').innerHTML=bars(itemsRows,null,null,'item');
  $('aMix').innerHTML=bars(PAY.map(p=>({k:p[0],label:L(p[1],p[2]),n:st.sd.reduce((t,r)=>t+(r.mix[p[0]]||0),0)})),n=>sar(n)+' SAR',null,'mix');
  $('aGuest').innerHTML=bars([{k:'praise',label:'إشادات · Compliments',n:st.praise},{k:'compl',label:'شكاوى · Complaints',n:st.compl}],null,k=>k==='compl','guestk');
  $('aComply').innerHTML=hd.length?hd.map(dp=>{const n=new Set(st.rep.filter(r=>r.dept===dp).map(r=>r.date)).size,p=pctf(n,days);return `<div class="br${p<90?' hot':''}"><span>${esc(dname(dp))}</span><span class="bt"><i style="width:${Math.min(100,p).toFixed(1)}%"></i></span><b>${n}/${days} · ${pfmt(p)}</b></div>`}).join(''):'<p class="muted">لم ينضم رؤساء الأقسام بعد · No heads have joined yet</p>';
  const n=Math.min(days,62),start=addDays(to,-(n-1)),pts=[];
  for(let i=0;i<n;i++){const d=addDays(start,i);pts.push([d,st.inc.filter(x=>x.date===d).length])}
  const max=Math.max(1,...pts.map(p=>p[1]));
  $('aTrend').innerHTML=`<div class="trend">${pts.map(([d,c])=>`<i class="${c?'':'z'}" style="height:${Math.max(2,c/max*100)}%" title="${d}: ${c}"><span class="sr">${d}: ${c}</span></i>`).join('')}</div><div class="tl"><span>${esc(start)}</span><span>${esc(to)}</span></div>`;
}
$('aMode').addEventListener('click',e=>{const b=e.target.closest('[data-am]');if(!b)return;aFinal=b.dataset.am==='final';renderAnalysis();arrBars()});
/* the morning summary of one day. Its figures are on the page it opens in, so only the words are shown */
function sumBody(s){
  const two=(ar,en)=>`<span class="ar">${esc(ar||'')}</span>${en?`<span class="en" style="display:block">${esc(en)}</span>`:''}`;
  const sec=(s.sections||[]).map(se=>`<div><h4>${esc(se.ar||'')} <span class="en">${esc(se.en||'')}</span></h4><ul>${(se.lines||[]).map(l=>typeof l==='string'?`<li>${esc(l)}</li>`:`<li>${two(l.ar,l.en)}</li>`).join('')}</ul></div>`).join('');
  return `<p class="lead">${two(s.headline_ar,s.headline_en)}</p>${sec}`;
}
function renderBranches(){renderHours();renderPlaces()}
function renderTeam(){
  const keep={};
  document.querySelectorAll('#pList [data-uid][data-dirty]').forEach(b=>{keep[b.dataset.uid]={r:b.querySelector('[data-role]').value,d:b.querySelector('[data-dept]').value,br:b.querySelector('[data-branch]').value,xb:[...b.querySelectorAll('[data-xb]')].map(x=>x.value),see:[...b.querySelectorAll('[data-see]:checked')].map(x=>x.value),open:b.querySelector('[data-seebox]').open,pop:b.querySelector('[data-permbox]').open,perm:PERMS.filter(p=>b.querySelector(`[data-${p[0]}]`).checked).map(p=>p[0])}});
  renderTeamRows();
  for(const id in keep){const b=document.querySelector(`#pList [data-uid="${CSS.escape(id)}"]`);if(!b)continue;b.dataset.dirty='1';b.querySelector('[data-role]').value=keep[id].r;b.querySelector('[data-dept]').value=keep[id].d;b.querySelector('[data-branch]').value=keep[id].br;b.querySelector('[data-xbs]').innerHTML=keep[id].xb.map(v=>xbRow(keep[id].r,v)).join('');langify(b.querySelector('[data-xbs]'));b.querySelectorAll('[data-see]').forEach(x=>x.checked=keep[id].see.includes(x.value));b.querySelector('[data-seebox]').open=keep[id].open;b.querySelector('[data-permbox]').open=keep[id].pop;PERMS.forEach(p=>{b.querySelector(`[data-${p[0]}]`).checked=keep[id].perm.includes(p[0])});teamBoxes(b,keep[id].r)}
}
const savedAt={};
/* permissions given person by person, and the jobs they can be given to */
const PERMS=[['dep','صلاحية الإيداع في البنك','Can deposit cash in the bank',()=>[...SEE_ROLES,'execchef',...CREW_ROLES]],['cls','صلاحية إرسال تقفيل اليوم','Can send the day closing',()=>['captain','waiter','runner','hbarista','barista','worker']],
  ['mnt','مسؤول صيانة أيضاً','Also a maintenance officer',()=>[...SEE_ROLES,'execchef',...CREW_ROLES]],['pen','صلاحية إرسال الجزاءات','Can send penalties',()=>PEN_ROLES],['xn','يشوف باقي الملاحظات (غير المطبخ)','Also reads the other notes (not only the kitchen)',()=>['execchef']],['xf','يشوف التقارير المالية (التقفيلات والفواتير، آخر 15 يوم)','Also reads the financial reports (closings and bills, last 15 days)',()=>['execchef']],['dl','تنزيل ومشاركة ما يراه من الملاحظات والتقارير','Can download and share the notes and reports they see',()=>[...SEE_ROLES,'execchef',...CREW_ROLES,'maint']]];
const hasPerms=r=>SEE_ROLES.includes(r)||PERMS.some(p=>p[3]().includes(r)),permN=u=>PERMS.filter(p=>u[p[0]]===true&&p[3]().includes(u.role)).length+(SEE_ROLES.includes(u.role)&&(u.see||[]).length?1:0);
/* why this job cannot be in this branch; empty when it can */
function brErr(r,b){
  if((BRANCHES.find(x=>x.id===b)||{}).off)return L('هذا الفرع مغلق','This branch is closed');
  if(r==='whead'&&!whOf(b))return L('لا يوجد مستودع في هذا الفرع','This branch has no warehouse');
  if(CHEFS.includes(r)&&!kitchensOf(b).length)return L('لا يوجد مطبخ في هذا الفرع','This branch has no kitchen');
  if(CREW_ROLES.includes(r))return crewDept(r,b)?'':L('لا يوجد قسم مناسب في هذا الفرع','This branch has no department for that job');
  if(STAFF_ROLES.includes(r)&&!salesDeptsOf(b).length)return L('الكاشير والكابتن يكونون في فرع فيه مبيعات','Cashiers and order captains work in a branch with sales');
  return '';
}
/* more than one branch: a list with a + button */
const xbOpts=(r,v)=>opts(BR.filter(b=>b[0]===v||!brErr(r,b[0])),v,CHOOSE);
const xbRow=(r,v)=>`<div class="xb"><select data-xb aria-label="${esc(L('فرع آخر','Another branch'))}">${xbOpts(r,v)}</select><button type="button" class="linkbtn" data-xbdel aria-label="${esc(L('إزالة الفرع','Remove the branch'))}">✕</button></div>`;
function xbBox(u){const r=u.role,l=optBr(r)?userBranches(u):userBranches(u).slice(1);
  return `<div class="xbbox" data-xbbox${needBr(r)||optBr(r)?'':' hidden'}><b data-xbt></b><div data-xbs>${l.map(b=>xbRow(r,b)).join('')}</div><button type="button" class="btn ghost small" data-xbadd>➕ ${esc(L('أضف فرعاً','Add a branch'))}</button><p class="hint" data-xbh></p></div>`}
function xbDraw(box){
  const r=box.querySelector('[data-role]').value,x=box.querySelector('[data-xbbox]'),sel=[...x.querySelectorAll('[data-xb]')],show=needBr(r)||optBr(r);
  x.hidden=!show;if(!show)return;
  sel.forEach(s=>{const v=s.value,h=r+LANG;if(s.dataset.r!==h){s.dataset.r=h;s.innerHTML=xbOpts(r,v);s.value=v;langify(s)}});
  const bs=uniq([needBr(r)?box.querySelector('[data-branch]').value:'',...sel.map(s=>s.value)]).filter(Boolean),mix=uniq(bs.map(brandIs)).length>1;
  x.querySelector('[data-xbt]').textContent=optBr(r)?L('الفروع','Branches'):sel.length?L('فروع أخرى','Other branches'):'';
  const h=x.querySelector('[data-xbh]');h.textContent=mix?'⚠ '+L('هذا الشخص بيشوف قاف وكنزو','This person will see both Qaf and Kenzo'):optBr(r)&&!bs.length?(r==='maint'?L('بدون اختيار: كل الفروع','None chosen: every branch'):L('بدون اختيار: كل مطابخ كنزو والمطبخ المركزي','None chosen: every Kenzo kitchen and the main kitchen')):'';h.hidden=!h.textContent;
}
document.addEventListener('click',e=>{
  const add=e.target.closest('#pList [data-xbadd]'),del=e.target.closest('#pList [data-xbdel]');if(!add&&!del)return;
  const box=e.target.closest('[data-uid]'),s=box.querySelector('[data-xbs]');box.dataset.dirty='1';
  if(add){s.insertAdjacentHTML('beforeend',xbRow(box.querySelector('[data-role]').value,''));langify(s.lastElementChild);s.lastElementChild.querySelector('select').focus()}else del.closest('.xb').remove();
  xbDraw(box);
});
/* the main user's app keeps what follows from the job and the branches right, also when a branch is added or closed */
let peopleKey='';
async function syncPeople(){
  if(role!=='owner'||viewAs||!fs)return;const J=v=>JSON.stringify(v||[]);
  const l=Object.entries(users).filter(([,u])=>CHEFS.includes(u.role)||(u.branches||[]).length).map(([id,u])=>[id,u,derive(u)]).filter(([,u,d])=>(u.dept||'')!==d.dept||['depts','branches','brands','seeN','seeF'].some(k=>J(u[k])!==J(d[k])));
  const k=JSON.stringify(l.map(([id,,d])=>[id,d]));if(!l.length||k===peopleKey)return;peopleKey=k;
  for(const [id,,d] of l)try{await fs.doc('users/'+id).update(d)}catch(err){peopleKey='';return}
}
function renderTeamRows(){
  const ids=Object.keys(users).sort((a,b)=>((users[a].role==='pending')?0:1)-((users[b].role==='pending')?0:1)||String(users[a].name||'').localeCompare(String(users[b].name||'')));
  $('pList').innerHTML=ids.length?ids.map(id=>{
    const u=users[id];
    if(u.role==='owner')return `<div class="person"><div><b>${esc(u.name||u.email)}</b><div class="muted">${esc(u.email||'')} · ${esc(L('المستخدم الرئيسي','Main user'))}</div></div></div>`;
    return `<details class="person" data-uid="${esc(id)}"${teamOpen[id]?' open':''}><summary data-raw><span><b>${esc(u.name||L('بدون اسم','No name'))}</b><small>${esc(u.role==='pending'?L('اختر وظيفته وفرعه','Choose the job and the branch'):roleText(u))}</small></span>${u.role==='pending'?`<span class="tag a">${esc(L('ينتظر موافقتك','Waiting for you'))}</span>`:u.role==='off'?`<span class="tag r">${esc(L('موقوف','Stopped'))}</span>`:''}</summary><div class="pin"><div class="muted" dir="ltr" style="text-align:start">${esc(u.email||'')}</div>
      <div class="grid"><div><label for="ro_${esc(id)}">الوظيفة · Role</label><select id="ro_${esc(id)}" data-role>${LEGACY_ROLES.includes(u.role)?`<option value="${esc(u.role)}" selected>${esc(L('وظيفة قديمة: اختر الجديدة','Old role: choose the new one'))}</option>`:''}${opts(ROLES,u.role||'pending')}</select></div>
      <div${LEGACY_ROLES.includes(u.role)?'':' hidden'} data-deptbox><label for="de_${esc(id)}">القسم · Department</label><select id="de_${esc(id)}" data-dept>${opts(DEPT_O,u.dept||'',CHOOSE)}</select></div>
      <div${needBr(u.role)?'':' hidden'} data-brbox><label for="br_${esc(id)}">الفرع · Branch</label><select id="br_${esc(id)}" data-branch>${opts(BR.filter(b=>b[0]===u.branch||!(BRANCHES.find(x=>x.id===b[0])||{}).off),u.branch||(u.dept?deptOf(u.dept).b:u.role==='whead'?'wh':''),CHOOSE)}</select></div>
      ${xbBox(u)}
      <details class="see perms" data-permbox${hasPerms(u.role)?'':' hidden'}><summary>${esc(L('الصلاحيات','Permissions'))}${permN(u)?` <span class="pill">${permN(u)}</span>`:''}</summary><div class="perml"><p class="hint" data-penauto${PEN_AUTO.includes(u.role)?'':' hidden'}>✓ ${esc(L('إرسال الجزاءات مفعّل لهذه الوظيفة','This job can always send penalties'))}</p>${PERMS.map(p=>`<label class="check" style="margin:0"${p[3]().includes(u.role)?'':' hidden'} data-${p[0]}box><input type="checkbox" data-${p[0]}${u[p[0]]===true?' checked':''}><span>${esc(L(p[1],p[2]))}</span></label>`).join('')}${seeBox(id,u)}</div></details>
      ${['off','pending'].includes(u.role)?`<div><button class="link" type="button" data-deluser>${esc(L('حذف الحساب','Delete the account'))}</button></div>`:''}
      <div><button class="btn small" type="button" data-saveuser>حفظ · Save</button> <span class="msg" data-umsg role="status"${Date.now()-(savedAt[id]||0)<5000?' style="color:var(--ok)"':''}>${Date.now()-(savedAt[id]||0)<5000?esc(L('تم الحفظ ✓','Saved ✓')):''}</span></div></div></details>`;
  }).join(''):'<div class="empty">لم ينضم أحد بعد · Nobody has joined yet</div>';
  document.querySelectorAll('#pList [data-uid]').forEach(xbDraw);
}
const teamOpen={};$('pList').addEventListener('toggle',e=>{const d=e.target;if(d.matches('details.person'))teamOpen[d.dataset.uid]=d.open},true);
/* data arrives in many small pieces: the page is drawn once for all of them, not once for each */
let soon=0;
function renderSoon(){if(!soon)soon=setTimeout(()=>{soon=0;render()},60)}
function render(){
  updateBadges();
  ({item:renderItem,star:renderStar,search:renderSearch,drill:renderDrill,home:renderHome,repset:renderRepSet,house:renderHouse,quick:renderQuick,maint:renderMaint,labour:renderLabour,devices:renderDevs,device:renderDev,shares:renderShares,crew:renderCrew,tasks:renderTasks,export:renderExport,people:renderPeople,week:renderWeek,hand:renderHand,dep:renderDepPage,review:renderReview,mine:renderMine,today:renderToday,notes:renderNotes,analysis:renderAnalysis,team:renderTeam,places:renderBranches,viewas:renderViewAs,
    finance:renderFinance,penalties:renderPenalties,messages:renderMessages,buys:renderBuys,drinks:renderDrinks,drink:renderDrinkForm,accrep:renderAccForm}[current]||(()=>{}))();
  drawStarIn();drawFilters();
  PICKERS.forEach(p=>p.draw());hydratePhotos();hydrateFiles();
}

/* ---------- routing ---------- */
function route(){
  if(!role){document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!=='v-loading');document.body.classList.add('nonav');return}
  const h0=location.hash.slice(1);let v=goneTo(h0);if(v!==h0)history.replaceState(null,'','#'+v);
  if(!allowedView(v))v=HOME[role]||'home';
  const moved=v!==current;current=v;
  document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!=='v-'+v);
  buildNav(v);
  if(moved){scrollTo({top:0});if($('note').classList.contains('ok'))note('')}
  if(v==='incident'||v==='report'||v==='quick')setFormDefaults();
  if(v==='report')prefillOps();
  if(['cash','buy','pen','drink','accrep','stock','dep','hand'].includes(v))extraDefaults();
  if(v==='search'&&moved&&!$('s_q').value)setTimeout(()=>$('s_q').focus(),50);
  $('findBtn').hidden=!allowedView('search')||v==='search';drawSelects();
  if(v==='pending'){
    $('pWho').textContent=[me&&me.name,fbUser&&fbUser.email].filter(Boolean).join(' · ');
    const off=role==='off';
    $('pTitle').innerHTML=off?'تم إيقاف حسابك <span class="en">Your access is turned off</span>':'بانتظار الموافقة <span class="en">Waiting for approval</span>';
    $('pText').textContent=off?'تواصل مع الإدارة إذا كان هذا خطأ · Contact management if this is a mistake.':'أخبر الإدارة أنك سجلت. سيختارون قسمك ثم يفتح التطبيق لك · Tell management you\'ve signed up. They will choose your department, then the app opens for you.';
  }
  render();updateBoxes();
}
addEventListener('hashchange',route);

/* ---------- management actions ---------- */
document.addEventListener('click',async e=>{
  const fb=e.target.closest('[data-finish],[data-discard]');
  if(fb&&fs){
    const card=fb.closest('.iss'),q=rows('notes').find(x=>x.id===card.dataset.id&&x.dept===card.dataset.dept);
    if(!q)return;
    if(fb.matches('[data-finish]')){startFinish(q);return}
    if(fb.dataset.armed!=='1'){fb.dataset.armed='1';fb.textContent='اضغط مرة ثانية للحذف · Tap again to delete';setTimeout(()=>{if(fb.isConnected){fb.dataset.armed='';fb.textContent='حذف · Delete'}},4000);return}
    fb.disabled=true;
    try{await fs.doc(`depts/${q.dept}/notes/${q.id}`).delete();if(editing&&editing.id===q.id){editing=null;showEditing()}}catch(err){fb.disabled=false;note(errText(err))}
    return;
  }
  const ny=e.target.closest('[data-notyet]');
  if(ny&&fs){
    const card=ny.closest('.iss'),i=card.querySelector('[data-nty]'),x=rows('notes').find(v=>v.id===card.dataset.id&&v.dept===card.dataset.dept);
    if(!i.value.trim()){note(L('اكتب ما الذي ما زال','Write what is still wrong'));i.focus();return}if(!x)return;
    ny.disabled=true;const now=Date.now();
    try{await fs.doc(`depts/${x.dept}/notes/${x.id}`).update({mst:'doing',mAt:now,mlog:[...(x.mlog||[]),{st:'doing',text:L('المرسل: ما زالت المشكلة. ','Sender: still not solved. ')+i.value.trim(),by:fbUser.uid,byName:myName(),at:now,files:[]}]});note(L('رجعت للصيانة ✓','Back with maintenance ✓'),1)}
    catch(err){ny.disabled=false;note(errText(err))}
    return;
  }
  const b=e.target.closest('[data-solve],[data-reopen],[data-replyb]');
  if(b&&fs){
    const card=b.closest('.iss'),ref=fs.doc(`depts/${card.dataset.dept}/notes/${card.dataset.id}`),v=sel=>{const x=card.querySelector(sel);return x?x.value.trim():''};
    if(b.matches('[data-replyb]')&&!v('[data-reply]')){card.querySelector('[data-reply]').focus();return}
    b.disabled=true;
    try{
      if(b.matches('[data-solve]'))await ref.update({status:'done',solution:v('[data-sol]'),cause:v('[data-cause]'),prevent:v('[data-prev]'),doneAt:Date.now(),doneBy:myName()}),note(L('تمت المراجعة ✓','Reviewed ✓'),1);
      else if(b.matches('[data-replyb]'))await ref.update({reply:v('[data-reply]'),replyAt:Date.now(),replyBy:myName()});
      else await ref.update({status:'open'}),note(L('فُتحت الملاحظة من جديد ✓','The note is open again ✓'),1);
    }catch(err){b.disabled=false;note(errText(err))}
    return;
  }
  /* deleting is for the main user only, and only once the account is off. What the person sent stays */
  const del=e.target.closest('[data-deluser]');
  if(del&&role==='owner'&&fs&&!viewAs){
    if(del.dataset.armed!=='1'){del.dataset.armed='1';del.textContent=L('اضغط مرة ثانية للحذف. تقاريره وملاحظاته تبقى','Tap again to delete. Their reports and notes stay');setTimeout(()=>{if(del.isConnected){del.dataset.armed='';del.textContent=L('حذف الحساب','Delete the account')}},5000);return}
    const box=del.closest('[data-uid]');del.disabled=true;delete box.dataset.dirty;
    try{await fs.doc('users/'+box.dataset.uid).delete();note(L('حُذف الحساب ✓','Account deleted ✓'),1)}catch(err){del.disabled=false;note(errText(err))}
    return;
  }
  const s=e.target.closest('[data-saveuser]');
  if(s&&role==='owner'&&fs){
    const box=s.closest('[data-uid]'),id=box.dataset.uid,r=box.querySelector('[data-role]').value,d=box.querySelector('[data-dept]').value,br=box.querySelector('[data-branch]').value,m=box.querySelector('[data-umsg]');
    const bad=t=>{m.textContent=t;m.style.color='var(--redt)'};
    if(LEGACY_ROLES.includes(r))return bad(L('اختر وظيفة من القائمة الجديدة','Choose a role from the new list'));
    if(needBr(r)&&!br)return bad(L('اختر الفرع','Choose the branch'));
    const more=needBr(r)||optBr(r)?[...box.querySelectorAll('[data-xb]')].map(x=>x.value):[];
    if(more.some(b=>!b))return bad(L('اختر الفرع أو اضغط ✕','Choose the branch, or tap ✕'));
    const bs=uniq([needBr(r)?br:'',...more]).filter(Boolean);
    for(const b of bs){const w=brErr(r,b);if(w)return bad(bs.length>1?brL(b)+': '+w:w)}
    s.disabled=true;
    const see=SEE_ROLES.includes(r)?[...box.querySelectorAll('[data-see]:checked')].map(x=>x.value):[];
    const upd={role:r,branch:needBr(r)?br:'',branches:bs,see,offRole:'',...Object.fromEntries(PERMS.map(p=>[p[0],p[3]().includes(r)&&box.querySelector(`[data-${p[0]}]`).checked]))};
    Object.assign(upd,derive(upd));
    try{delete box.dataset.dirty;await fs.doc('users/'+id).update(upd);savedAt[id]=Date.now();m.textContent=L('تم الحفظ ✓','Saved ✓');m.style.color='var(--ok)'}
    catch(err){m.textContent=errText(err);m.style.color='var(--redt)'}finally{s.disabled=false}
  }
});
function teamBoxes(box,r){box.querySelector('[data-penauto]').hidden=!PEN_AUTO.includes(r);box.querySelector('[data-permbox]').hidden=!hasPerms(r);PERMS.forEach(p=>{box.querySelector(`[data-${p[0]}box]`).hidden=!p[3]().includes(r)});box.querySelector('[data-deptbox]').hidden=!LEGACY_ROLES.includes(r);box.querySelector('[data-brbox]').hidden=!needBr(r);if(r==='whead'&&!box.querySelector('[data-branch]').value)box.querySelector('[data-branch]').value='wh';box.querySelector('[data-seebox]').hidden=!SEE_ROLES.filter(x=>!CREW_ROLES.includes(x)).includes(r);xbDraw(box)}
/* who can be given departments to read: everyone below management */
const SEE_ROLES=[...BR_ROLES,'headchef','cashier','captain','accountant','whead','procurement','hr',...LEGACY_ROLES];
function seeBox(id,u){
  const see=Array.isArray(u.see)?u.see:[],n=see.length;
  return `<details class="see"${SEE_ROLES.includes(u.role)?'':' hidden'} data-seebox><summary>${esc(L('الملاحظات والتقارير','Notes and reports'))}${n?` <span class="pill">${n}</span>`:''}</summary>
    <p class="hint">${esc(L('بدون صلاحية يرى كل شخص ما أرسله هو فقط. اختر الفروع أو الأقسام التي يرى ملاحظاتها وتقاريرها كاملة، ويقدر يسأل مرسلها. الجزاءات تبقى للإدارة والموارد البشرية.','Without permission, each person sees only what they sent. Choose the branches or departments whose notes and reports they see in full, and can ask the sender about. Penalties stay with management and HR.'))}</p>
    ${BRANCHES.map(b=>{const ds=brDepts(b.id),all=ds.every(d=>see.includes(d));return `<div class="seebr"><label class="seeall"><input type="checkbox" data-seeall="${esc(b.id)}"${all?' checked':''}> <b>${esc(brL(b.id))}</b> <small>${esc(L('كل الفرع','whole branch'))}</small></label>
      ${ds.length>1?`<div class="checks">${ds.map(d=>`<label><input type="checkbox" data-see data-br="${esc(b.id)}" value="${esc(d)}"${see.includes(d)?' checked':''}> ${esc(deptS(d))}</label>`).join('')}</div>`:ds.map(d=>`<input type="checkbox" data-see data-br="${esc(b.id)}" value="${esc(d)}" hidden${see.includes(d)?' checked':''}>`).join('')}</div>`}).join('')}
  </details>`;
}
document.addEventListener('change',e=>{const box=e.target.closest('#pList [data-uid]');if(!box)return;box.dataset.dirty='1';const r=e.target.closest('[data-role]');if(r)teamBoxes(box,r.value);else if(e.target.closest('[data-branch],[data-xb]'))xbDraw(box);
  const all=e.target.closest('[data-seeall]');if(all)box.querySelectorAll(`[data-see][data-br="${all.dataset.seeall}"]`).forEach(x=>x.checked=all.checked);
  const one=e.target.closest('[data-see]');if(one){const a=box.querySelector(`[data-seeall="${one.dataset.br}"]`);if(a)a.checked=[...box.querySelectorAll(`[data-see][data-br="${one.dataset.br}"]`)].every(x=>x.checked)}});
document.querySelectorAll('#nChips .chip').forEach(c=>c.onclick=()=>{nFilter=c.dataset.s;document.querySelectorAll('#nChips .chip').forEach(x=>x.setAttribute('aria-pressed',x===c?'true':'false'));renderNotes();hydratePhotos()});
['nFrom','nTo'].forEach(i=>$(i).addEventListener('change',redrawNotes));
document.querySelectorAll('#aChips .chip').forEach(c=>c.onclick=()=>{
  const n=+c.dataset.p,to=bizDate();$('aTo').value=to;$('aFrom').value=addDays(to,-(n-1));
  document.querySelectorAll('#aChips .chip').forEach(x=>x.setAttribute('aria-pressed',x===c?'true':'false'));renderAnalysis();
});
['aFrom','aTo','aBranch'].forEach(i=>$(i).addEventListener('change',()=>{if(i!=='aBranch')document.querySelectorAll('#aChips .chip').forEach(x=>x.setAttribute('aria-pressed','false'));renderAnalysis()}));
$('aCsv').onclick=()=>{
  const from=$('aFrom').value,to=$('aTo').value,br=$('aBranch').value;
  const items=allItems().filter(x=>x.date>=from&&x.date<=to&&(!br||deptOf(x.dept).b===br)).sort((a,b)=>a.at-b.at);
  const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const head=['No.','Date','Time','Department','By','Record','Category','Type','Guest complained','Allergy','Caused by','Order type','Order','Table','Plate','Guest asked','Sent','Action','Why free','Approved by','Value lost (SAR)','Staff','Details','Urgency','Status','Management reply','Orders'].concat(PAY.map(p=>p[2]),['Card (B)','Apps (C)','Actual net sales','Foodics net sales','Variance','Variance reason'],OPS.map(o=>o[2]),['Waste','Staff mistakes','Running low','Notes','Added items','Cashier','Supervisor']);
  const rows=items.map(x=>{const s=x.sales||{},o=x.ops||{};return [x.no||'',x.date,fmtTime(x.at),dname(x.dept),x.byName,x.t==='inc'?'Note':'End-of-day report',x.t==='inc'?lab(KG,kgOf(x.kind)):'',x.t==='inc'?lab(KINDS,x.kind):'',x.t==='inc'&&isCompl(x)?'Yes':'',x.allergy?'Yes':'',lab(SOURCES,x.src),lab(CHANNELS,x.ch),x.order,x.table,x.item,x.asked,x.sent,lab(ACTIONS,x.action),lab(COMP_R,x.reason),x.appr,x.value,x.staff,x.detail,x.t==='inc'?lab(URG,x.urg):'',x.t==='inc'?(x.status==='done'?'Reviewed':'Open'):'',x.reply,x.orders]
    .concat(PAY.map(p=>s[p[0]]),[s.card,s.apps,s.total,s.foodics,s.diff,s.note],OPS.map(k=>o[k[0]]),[(x.waste||[]).map(w=>`${w.item} ${w.qty??''} ${w.unit} (${lab(WASTE_R,w.reason)})${w.value!=null?' '+w.value+' SAR':''}`).join(' | '),(x.mistakes||[]).map(m=>`${m.who}: ${m.what}${m.action?' → '+m.action:''}`).join(' | '),x.low,x.notes,xqRows(x).map(q=>q.join(': ')).join(' | '),x.cashier,x.sup]).map(q).join(',')});
  csvText(`kenzo-qaf-${from}-to-${to}.csv`,'\ufeff'+[head.map(q).join(','),...rows].join('\r\n'));
};

/* ---------- sign in ---------- */
function setAuthMode(m){
  authMode=m;$('tabIn').setAttribute('aria-pressed',m==='in'?'true':'false');$('tabUp').setAttribute('aria-pressed',m==='up'?'true':'false');
  $('a_nameRow').hidden=m!=='up';$('a_passHint').hidden=m!=='up';
  $('a_pass').autocomplete=m==='up'?'new-password':'current-password';
  $('a_btn').textContent=m==='up'?'إنشاء الحساب · Create account':'دخول · Sign in';$('a_msg').textContent='';
}
$('tabIn').onclick=()=>setAuthMode('in');$('tabUp').onclick=()=>setAuthMode('up');
const authErr=c=>({'auth/invalid-email':'الإيميل غير صحيح · That email isn\'t valid','auth/user-not-found':'الإيميل أو كلمة المرور غير صحيحة · Wrong email or password','auth/wrong-password':'الإيميل أو كلمة المرور غير صحيحة · Wrong email or password','auth/invalid-credential':'الإيميل أو كلمة المرور غير صحيحة · Wrong email or password','auth/invalid-login-credentials':'الإيميل أو كلمة المرور غير صحيحة · Wrong email or password','auth/email-already-in-use':'هذا الإيميل مسجل، اختر دخول · This email already has an account; choose Sign in','auth/weak-password':'كلمة المرور قصيرة، 6 أحرف على الأقل · Password too short, at least 6 characters','auth/too-many-requests':'محاولات كثيرة، انتظر قليلاً · Too many tries, wait a little','auth/network-request-failed':'لا يوجد اتصال بالإنترنت · No internet connection'}[c]||'حدث خطأ، حاول مرة أخرى · Something went wrong, try again');
$('fa').addEventListener('submit',async e=>{
  e.preventDefault();if(!auth)return;
  const email=val('a_email'),pass=$('a_pass').value,name=val('a_name');
  if(!email||!pass){say('a_msg','اكتب الإيميل وكلمة المرور · Enter your email and password',1);return}
  if(authMode==='up'&&!name){say('a_msg','اكتب اسمك · Enter your name',1);$('a_name').focus();return}
  $('a_btn').disabled=true;say('a_msg','لحظة… · One moment…');
  try{
    if(authMode==='up'){pendingName=name;const c=await auth.createUserWithEmailAndPassword(email,pass);try{await c.user.updateProfile({displayName:name})}catch(err){}}
    else await auth.signInWithEmailAndPassword(email,pass);
    $('a_pass').value='';say('a_msg','');
  }catch(err){say('a_msg',authErr(err&&err.code),1)}finally{$('a_btn').disabled=false}
});
$('a_forgot').onclick=async()=>{
  const email=val('a_email');if(!email){say('a_msg','اكتب إيميلك أولاً · Enter your email first',1);$('a_email').focus();return}
  try{await auth.sendPasswordResetEmail(email);say('a_msg','أرسلنا رابط تغيير كلمة المرور إلى إيميلك · We sent a password reset link to your email')}catch(err){say('a_msg',authErr(err&&err.code),1)}
};
/* on a shared phone, notifications follow whoever is signed in */
async function signOutNow(){
  if(!auth)return;
  if(viewAs){openAs(null);return}
  try{sessionStorage.removeItem(VIEW_KEY)}catch(err){}
  let t='';pushFor='';try{t=localStorage.getItem('kq-push')||'';localStorage.removeItem('kq-push-uid')}catch(err){}
  /* no internet: this phone could not be taken off the account, so it gets a new address at the next sign-in and the old one dies */
  if(t&&fbUser){let off=false;await Promise.race([fs.doc('users/'+fbUser.uid).update({tokens:FV.arrayRemove(t)}).then(()=>{off=true}).catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);if(!off)try{localStorage.setItem('kq-push-new','1')}catch(err){}}
  auth.signOut();
}
$('outBtn').onclick=signOutNow;
$('sendVerify').onclick=async()=>{try{await fbUser.sendEmailVerification();say('vMsg','أرسلنا رابط التأكيد، افتحه ثم ارجع هنا · We sent the link; open it, then come back here')}catch(err){say('vMsg',authErr(err&&err.code),1)}};
$('iVerified').onclick=async()=>{
  try{await fbUser.reload();fbUser=auth.currentUser;await fbUser.getIdToken(true)}catch(err){}
  if(!fbUser.emailVerified){say('vMsg','لم يتم التأكيد بعد · Not confirmed yet',1);return}
  try{await claimOwner(fbUser);say('vMsg','تم ✓ · Done')}
  catch(err){say('vMsg','تم تأكيد إيميلك. انتظر موافقة الإدارة · Your email is confirmed. Wait for management to approve you.')}
};

/* ---------- install and notifications ---------- */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;updateBoxes()});
addEventListener('appinstalled',()=>{installEvt=null;updateBoxes()});
const pushOn=()=>{try{return !!localStorage.getItem('kq-push')&&!!fbUser&&localStorage.getItem('kq-push-uid')===fbUser.uid&&window.Notification&&Notification.permission==='granted'}catch(err){return false}};
const pushPossible=()=>CONFIGURED&&!!window.VAPID_KEY&&!/PASTE|YOUR_/i.test(window.VAPID_KEY)&&'serviceWorker' in navigator&&'Notification' in window;
function updateBoxes(){
  const ib=$('installBox'),pb=$('pushBox'),active=ACTIVE_ROLES.includes(role);
  if(viewAs){ib.hidden=pb.hidden=true;return}
  if(!standalone()&&(isIOS||installEvt)&&role&&role!=='config'){
    ib.hidden=false;
    ib.innerHTML=isIOS?'<p>ثبّت التطبيق: اضغط زر المشاركة <b>⬆︎</b> ثم «إضافة إلى الشاشة الرئيسية» <span class="en">· Install the app: tap Share ⬆︎, then Add to Home Screen. Notifications on iPhone need this.</span></p>'
      :'<p>ثبّت التطبيق على جوالك <span class="en">· Install the app on your phone</span></p><button class="btn small" type="button" id="doInstall">تثبيت · Install</button>';
    const b=$('doInstall');if(b)b.onclick=async()=>{if(!installEvt)return;installEvt.prompt();try{await installEvt.userChoice}catch(err){}installEvt=null;updateBoxes()};
  }else ib.hidden=true;
  const showPush=active&&pushPossible()&&!pushOn()&&(!isIOS||standalone())&&!(window.Notification&&Notification.permission==='denied');
  pb.hidden=!showPush;
  if(showPush){pb.innerHTML='<p>فعّل الإشعارات لتصلك التذكيرات والتنبيهات <span class="en">· Turn on notifications for reminders and alerts</span></p><button class="btn small" type="button" id="doPush">تفعيل · Turn on</button>';$('doPush').onclick=enablePush}
}
async function enablePush(){
  try{
    if(!(await firebase.messaging.isSupported())){note('هذا الجوال لا يدعم الإشعارات هنا · Notifications aren\'t supported here');return}
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){note('لم يتم السماح بالإشعارات · Notifications weren\'t allowed');updateBoxes();return}
    const reg=await navigator.serviceWorker.ready;
    messaging=messaging||firebase.messaging();
    const token=await messaging.getToken({vapidKey:window.VAPID_KEY,serviceWorkerRegistration:reg});
    if(!token)throw new Error('no token');
    await fs.doc('users/'+fbUser.uid).update({tokens:FV.arrayUnion(token)});
    try{localStorage.setItem('kq-push',token);localStorage.setItem('kq-push-uid',fbUser.uid)}catch(err){}
    note('تم تفعيل الإشعارات ✓ · Notifications are on',1);updateBoxes();
  }catch(err){note('لم نتمكن من تفعيل الإشعارات، حاول لاحقاً · Couldn\'t turn on notifications, try later')}
}
/* this phone already allows notifications: make sure they reach the person signed in now, on the phone's current address */
let pushFor='',pushAt=0;
async function syncPush(){
  if(viewAs)return;
  const uid=fbUser&&fbUser.uid;let had='';try{had=localStorage.getItem('kq-push')||''}catch(err){}
  /* taken off this account while the app is open (a phone found on two accounts): put it back, at most once a minute */
  const lost=pushFor===uid&&!!had&&!((me&&me.tokens)||[]).includes(had)&&Date.now()-pushAt>60000;
  if(!uid||(pushFor===uid&&!lost)||!ACTIVE_ROLES.includes(role)||!had||!pushPossible()||Notification.permission!=='granted')return;
  pushFor=uid;pushAt=Date.now();
  try{
    if(!(await firebase.messaging.isSupported()))return;
    const reg=await navigator.serviceWorker.ready;messaging=messaging||firebase.messaging();
    const ask={vapidKey:window.VAPID_KEY,serviceWorkerRegistration:reg};let token=await messaging.getToken(ask),swap=false;
    /* the address may still be on the account that used this phone before: change it, so their alerts never come here */
    try{const was=localStorage.getItem('kq-push-uid');swap=localStorage.getItem('kq-push-new')==='1'||(!!was&&was!==uid)}catch(err){}
    if(swap){
      try{await messaging.deleteToken();token=await messaging.getToken(ask);localStorage.removeItem('kq-push-new')}
      catch(err){try{localStorage.removeItem('kq-push');localStorage.removeItem('kq-push-uid')}catch(e){}updateBoxes();return}
    }
    if(!token||!fbUser||fbUser.uid!==uid)return;
    if(!((me&&me.tokens)||[]).includes(token))await fs.doc('users/'+uid).update({tokens:FV.arrayUnion(token)});
    try{localStorage.setItem('kq-push',token);localStorage.setItem('kq-push-uid',uid)}catch(err){}
    updateBoxes();listenForeground();
  }catch(err){pushFor=''}
}
let fgOn=false;
async function listenForeground(){
  if(fgOn||viewAs)return;
  try{if(pushPossible()&&pushOn()&&await firebase.messaging.isSupported()){fgOn=true;messaging=messaging||firebase.messaging();messaging.onMessage(p=>{const n=p&&p.notification||{};note([n.title,n.body].filter(Boolean).join(' — '),1)})}}catch(err){}
}

/* ---------- sessions and data ---------- */
function stopData(){dataSubs.forEach(f=>{try{f()}catch(err){}});dataSubs=[];users={};sums=[];sumReady=false;dataKey='';resetData()}
const fail=err=>{if(err&&err.code==='permission-denied')return;note('انقطع الاتصال بالبيانات · Lost connection to the data')};
function startData(){
  const key=[role,myDept(),myBranch(),myBranches().join(','),myDepts().join(','),noteSee().join(','),moneySee().join(','),!!(me&&me.dep)].join('|');
  if(key===dataKey)return;
  stopData();dataKey=key;
  if(isMgmt()){
    dataSubs.push(fs.collection('users').onSnapshot(s=>{users={};s.docs.forEach(d=>{users[d.id]=d.data()});renderSoon();drawTo();syncPeople();syncDir()},fail));
    dataSubs.push(fs.doc('stats/drafts').onSnapshot(s=>{STAT=s.exists?s.data():null;if(current==='notes')renderSoon()},()=>{}));
    dataSubs.push(fs.collection('summaries').orderBy('date','desc').limit(90).onSnapshot(META,s=>{sums=s.docs.map(d=>({id:d.id,...d.data()}));if(!s.metadata.fromCache)sumReady=true;renderSoon()},fail));
  }
  startLive();
}
function setRole(r){
  role=r;
  $('outBtn').hidden=!fbUser;
  if(ACTIVE_ROLES.includes(r))startData();else stopData();
  route();arrBars();
}
async function createMe(u){
  const base={name:pendingName||u.displayName||(u.email||'').split('@')[0],email:u.email||'',dept:'',at:Date.now(),tokens:[]};
  try{await fs.doc('users/'+u.uid).set(Object.assign({},base,{role:'pending'}))}catch(err){note(errText(err))}
}
/* only the main user's confirmed email is accepted by the database; a transaction, so nobody else sees the main user's
   screens for a moment, and nothing waits for it when the phone is offline */
const claimOwner=u=>fs.runTransaction(async t=>{t.update(fs.doc('users/'+u.uid),{role:'owner'})});
if(!CONFIGURED){role='config';route()}
else{
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  auth.onAuthStateChanged(u=>{
    if(viewAs){if(u&&u.uid===viewAs.real.uid)return;try{sessionStorage.removeItem(VIEW_KEY)}catch(err){}location.reload();return}
    fbUser=u;if(userUnsub){userUnsub();userUnsub=null}
    stopData();me=null;triedOwner=false;
    editing=null;showEditing();PICKERS.forEach(p=>p.clear());qRec.clear();iRec.clear();
    mRec.clear();
    /* nothing private stays in the page for the next person on the same phone */
    if(!u||u.uid!==draftUid){openRef=null;openDev='';['qMine','hQuick','shIn','mList','msgList','itBody','dpWait','dpOld','dvList','dvCard','lyFigs','lyBr','lySh','lyRows'].forEach(i=>{$(i).innerHTML=''});for(const k in fileCache)if(k.includes('/dfiles/'))delete fileCache[k]}
    if(u&&draftUid&&draftUid!==u.uid&&!viewWant())resetDrafts();
    if(u)draftUid=u.uid;
    if(!u){if(location.hash)history.replaceState(null,'',location.pathname+location.search);setRole('signedout');return}
    userUnsub=fs.doc('users/'+u.uid).onSnapshot(META,async s=>{
      if(!s.exists){if(!s.metadata.fromCache)await createMe(u);return}
      me=s.data();
      if(me.role!=='owner'&&u.emailVerified&&!triedOwner){triedOwner=true;claimOwner(u).catch(()=>{})}
      if(me.role==='owner'&&viewWant()){if(viewStarting)return;viewStarting=true;const on=await startViewAs();viewStarting=false;if(on)setRole(me.role);else setRole('owner');return}
      if(viewAs)return;
      const R=me.role;
      setRole(LEGACY_ROLES.includes(R)?(me.dept?R:'pending'):BR_ROLES.includes(R)||STAFF_ROLES.includes(R)||R==='headchef'?(me.branch||me.dept?R:'pending'):ACTIVE_ROLES.includes(R)||R==='off'?R:'pending');
      listenForeground();syncPush();
    },err=>{note(errText(err));setRole('pending')});
  });
}
/* the app stays open for days on a phone: when a new working day starts, move to it */
let dayNow=bizDate();
/* a branch's own new day starts later than 5: forms left open move to it then */
const branchDays=()=>BRANCHES.filter(b=>!b.off).map(b=>bizDate(b.id)).join();let brNow=branchDays();
function checkDay(){
  const bd=branchDays();if(bd!==brNow){brNow=bd;if(role&&bizDate()===dayNow)route()}
  const d=bizDate(),was=dayNow;if(d===was)return;dayNow=d;
  if(tPick===was)tPick='';
  if($('nTo').value===was){$('nTo').value=d;$('nFrom').value=addDays(d,-29)}
  if(role&&dataKey){dataKey='';startData()}
  document.querySelectorAll('#aChips,#fChips,#pChips,#bChips,#dChips').forEach(b=>{const c=b.querySelector('.chip[aria-pressed=true]');if(c)c.click()});
  if(role)route();
}
setInterval(checkDay,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDay()});
addEventListener('online',()=>note(''));
addEventListener('offline',()=>note('لا يوجد إنترنت. ما ترسله يُحفظ ويُرسل لاحقاً · You are offline. What you send is saved and sent later.'));
showGroups();toggleSales();route();
})();

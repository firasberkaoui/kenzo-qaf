/* Kenzo & Qaf — daily report and incident log. Plain script, no build step. */
(()=>{
'use strict';

/* ---------- helpers ---------- */
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const bizDate=()=>{const d=new Date();if(d.getHours()<5)d.setDate(d.getDate()-1);return ymd(d)};
const parseD=s=>{const p=s.split('-').map(Number);return new Date(p[0],p[1]-1,p[2])};
const addDays=(s,n)=>{const d=parseD(s);d.setDate(d.getDate()+n);return ymd(d)};
const daysBetween=(a,b)=>{const p=s=>{const x=s.split('-').map(Number);return Date.UTC(x[0],x[1]-1,x[2])};return Math.round((p(b)-p(a))/864e5)+1};
const num=v=>{if(v===''||v==null)return null;const n=parseFloat(v);return isFinite(n)?n:null};
const sar=n=>n==null?'—':(Math.round(n*100)/100).toLocaleString('en-US',{maximumFractionDigits:2});
const pctf=(a,b)=>b?a/b*100:null;
const pfmt=p=>p==null?'—':(Math.round(p*10)/10)+'%';
const fmtTime=ms=>ms?new Date(ms).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):'';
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
  {id:'hq',ar:'المطبخ المركزي والمستودع',en:'Main kitchen and warehouse',brand:'KENZO'}
];
const BR=BRANCHES.map(b=>[b.id,b.ar,b.en]);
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
  dpt('qaf-a','qaf','housing','قاف — السكن','Qaf · Accommodation',['سكن قاف','Qaf accommodation']),
  dpt('ck','hq','kitchen','المطبخ المركزي','Main kitchen',['المطبخ المركزي','Main kitchen']),
  dpt('wh','hq','warehouse','المستودع','Warehouse',['المستودع','Warehouse'])
];
const DEPT_O=DEPTS.map(d=>[d.id,d.ar,d.en]);
const SALES_DEPTS=DEPTS.filter(d=>d.sales).map(d=>d.id);
const CATS=[['kitchen','مطبخ','Kitchen'],['service','صالة','Service'],['cafe','مقهى','Café'],['housing','سكن','Accommodation'],['warehouse','مستودع','Warehouse']];
const KINDS=[
  ['wrong','طبق خطأ','Wrong plate','err'],
  ['mod','طلب خاص لم يُنفّذ','Request not followed','err'],
  ['missing','صنف ناقص','Missing item','err'],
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
  ['other','أخرى','Other','svc']
];
/* the note types each kind of department sees (accommodation and the warehouse have no orders) */
const ORDER_CATS=new Set(['kitchen','service','cafe']);
const kindsFor=dep=>{const c=deptOf(dep).cat;return KINDS.filter(k=>k[0]!=='staff'&&(ORDER_CATS.has(c)||!c||['equipment','out','train','clean','safety','money','other'].includes(k[0])))};
const ERR=new Set(['wrong','mod','missing','quality','foreign']);
const G={
  order:['wrong','mod','missing','quality','foreign','late','wasted','comp','void','complaint'],
  ask:['wrong','mod','missing'],
  comp:['comp'],
  appr:['comp','void','wasted'],
  value:['wrong','mod','missing','quality','foreign','wasted','comp','void','money','complaint','equipment']
};
const SOURCES=[['kitchen','المطبخ','Kitchen'],['service','الصالة أو الكابتن','Service or captain'],['cashier','الكاشير','Cashier'],['expo','الإكسبو','Expo'],['packing','التغليف أو التوصيل','Packing or delivery'],['ck','المطبخ المركزي','Main kitchen'],['cafe','المقهى','Café'],['supplier','المورد','Supplier'],['guest','الضيف','Guest'],['unknown','غير معروف','Unknown']];
const CHANNELS=[['dine','صالة','Dine-in'],['take','سفري','Takeaway'],['kapp','تطبيق كنزو','Kenzo App'],['hunger','هنقرستيشن','HungerStation'],['jahez','جاهز','Jahez'],['toyou','تويو','ToYou'],['keeta','كيتا','Keeta'],['chefz','ذا شفز','The Chefz']];
const PAY=[['cash','الكاش','Cash'],['mada','مدى','Mada'],['visa','فيزا','Visa'],['mc','ماستركارد','Mastercard'],['kapp','تطبيق كنزو','Kenzo App'],['hunger','هنقرستيشن','HungerStation'],['jahez','جاهز','Jahez'],['toyou','تويو','ToYou'],['keeta','كيتا','Keeta'],['chefz','ذا شفز','The Chefz']];
const ACTIONS=[['remade','أُعيد تحضيره','Remade'],['free','قُدّم مجاناً','Made free'],['discount','خصم','Discount'],['refund','استرجاع المبلغ','Refund'],['sorry','اعتذار فقط','Apology only'],['none','لا شيء','Nothing']];
const COMP_R=[['complaint','شكوى ضيف','Guest complaint'],['late','تأخير','Delay'],['error','خطأ منّا','Our mistake'],['vip','ضيف مهم','VIP guest'],['owner','الإدارة أو الملاك','Management or owners'],['staff','وجبة موظف','Staff meal'],['promo','تسويق أو مؤثر','Marketing or influencer'],['other','أخرى','Other']];
const URG=[['med','متوسط','Medium'],['high','عاجل','Urgent'],['low','عادي','Low']];
const WASTE_R=[['expired','منتهي الصلاحية','Expired'],['spoiled','تالف','Spoiled'],['prep','خطأ تحضير','Prep error'],['over','تحضير زائد','Made too much'],['dropped','سقط أو انسكب','Dropped or spilled'],['returned','مرتجع من ضيف','Returned by guest'],['other','أخرى','Other']];
const OPS=[['wait','قائمة الانتظار','Waiting list'],['waitmin','متوسط الانتظار (دقيقة)','Avg. wait (min)'],['peak','ساعة الذروة','Peak hour'],['cancel','طلبات ملغاة','Cancelled orders'],['ret','طلبات مرتجعة','Returned orders'],['errors','أخطاء الطلبات','Order errors'],['delays','تأخير المطبخ','Kitchen delays'],['compl','شكاوى الضيوف','Guest complaints'],['praise','إشادات الضيوف','Guest compliments'],['l86','قائمة 86','86 list'],['reasons','أسباب الإلغاء والإرجاع','Cancel and return reasons'],['maint','الصيانة','Maintenance'],['acc','حوادث وإصابات','Accidents and incidents'],['lost','المفقودات','Lost and found'],['star','نجم اليوم','Star of the Day']];
/* the fields on the end-of-day report form (old reports can also hold reasons and star) */
const OPS_ID={wait:'r_wait',waitmin:'r_waitmin',peak:'r_peak',cancel:'r_cancel',ret:'r_return',errors:'r_errors',delays:'r_delays',compl:'r_compl',praise:'r_praise',l86:'r_86',maint:'r_maint',acc:'r_acc',lost:'r_lost'};
const OPS_NUM=new Set(['wait','waitmin','cancel','ret','errors','delays','compl','praise']);
const ROLES=[['pending','بانتظار الموافقة','Waiting'],['ceo','الرئيس التنفيذي','CEO'],['opsmgr','مدير العمليات','Operation manager'],['brmgr','مدير الفرع','Branch manager'],
  ['execchef','الشيف التنفيذي','Executive chef'],['headchef','رئيس الطهاة','Head chef'],['supervisor','المشرف','Supervisor'],['head','رئيس قسم','Head of department'],
  ['cashier','كاشير','Cashier'],['accountant','المحاسب','Accountant'],['procurement','مسؤول المشتريات','Procurement officer'],['hr','الموارد البشرية','HR'],['off','موقوف','Access off']];
/* roles tied to one department; the branch manager is tied to a branch */
const DEPT_ROLES=['head','headchef','supervisor','cashier'];
const ACTIVE_ROLES=['owner','ceo','opsmgr','brmgr','execchef','headchef','supervisor','head','cashier','accountant','procurement','hr'];
const UNITS=['kg','g','portions','pcs','L'];
const CHOOSE='— اختر · Choose —';

/* ---------- language: Arabic, English, or both ---------- */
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
let auth=null,fs=null,FV=null,messaging=null;
/* includeMetadataChanges: a list that is still empty on the server must stop showing Loading… */
const META={includeMetadataChanges:true};
if(CONFIGURED){
  firebase.initializeApp(CFG);
  auth=firebase.auth();fs=firebase.firestore();FV=firebase.firestore.FieldValue;
  try{fs.enablePersistence({synchronizeTabs:true}).catch(()=>{})}catch(err){}
}

/* ---------- state ---------- */
let fbUser=null,me=null,role=null,current='',dataKey='',userUnsub=null,triedOwner=false,pendingName='';
let users={},sums=[],sumReady=false,dataSubs=[];
let nFilter='open',authMode='in';
let rDraft={waste:[]};
let photos=[];
const photoCache={},voiceCache={};
let qPhotos=[],editing=null;
const isMgmt=()=>role==='owner'||role==='ceo'||role==='opsmgr';
const myBranch=()=>me&&me.branch||'';
/* ---------- who covers what (the database rules say the same) ---------- */
const ALL_DEPTS=DEPTS.map(d=>d.id);
/* departments whose notes, reports, purchases and penalties this person runs */
function leadDepts(){
  if(isMgmt())return ALL_DEPTS;
  if(role==='brmgr')return DEPTS.filter(d=>d.b===myBranch()).map(d=>d.id);
  if(role==='execchef')return DEPTS.filter(d=>d.cat==='kitchen').map(d=>d.id);
  if(['head','headchef','supervisor'].includes(role)&&myDept())return [myDept()];
  return [];
}
/* where this person writes notes: cashiers too, in their own department */
const noteDepts=()=>role==='cashier'&&myDept()?[myDept()]:leadDepts();
/* extra departments the main user lets this person read (notes, reports, purchases), from the Team page */
const extraSee=()=>isMgmt()||!me||!Array.isArray(me.see)?[]:me.see.filter(d=>ALL_DEPTS.includes(d));
const uniq=a=>[...new Set(a)];
const readNoteDepts=()=>uniq([...(role==='procurement'?ALL_DEPTS:noteDepts()),...extraSee()]);
/* cashier daily reports: read */
function cashDepts(){
  if(isMgmt()||role==='accountant')return SALES_DEPTS;
  if(role==='brmgr')return SALES_DEPTS.filter(d=>deptOf(d).b===myBranch());
  return DEPT_ROLES.includes(role)&&deptOf(myDept()).sales?[myDept()]:[];
}
/* … and send: cashiers, supervisors and heads of a sales department, the branch manager, the main user */
const cashSendDepts=()=>role==='owner'?SALES_DEPTS:['accountant','ceo','opsmgr'].includes(role)?[]:cashDepts();
const buyDepts=()=>isMgmt()||role==='accountant'||role==='procurement'?ALL_DEPTS:noteDepts();
const cashReadDepts=()=>uniq([...cashDepts(),...extraSee().filter(d=>deptOf(d).sales)]);
const buyReadDepts=()=>uniq([...buyDepts(),...extraSee()]);
const buySendDepts=()=>role==='procurement'||role==='owner'?ALL_DEPTS:['ceo','opsmgr','accountant','hr'].includes(role)?[]:noteDepts();
const staffDepts=()=>isMgmt()||role==='hr'?ALL_DEPTS:leadDepts();
const penSendDepts=()=>role==='hr'||role==='owner'?ALL_DEPTS:['ceo','opsmgr'].includes(role)?[]:leadDepts();
const DRINK_DEPTS=DEPTS.filter(d=>d.drinks).map(d=>d.id);
const drinkDepts=()=>isMgmt()||role==='accountant'||role==='hr'?DRINK_DEPTS:DRINK_DEPTS.filter(d=>noteDepts().includes(d));
const drinkSendDepts=()=>['ceo','opsmgr','accountant','hr'].includes(role)?[]:drinkDepts();
/* end-of-day reports: departments without a cashier (sales departments send the cashier daily report) */
const repDepts=()=>['ceo','opsmgr'].includes(role)?[]:leadDepts().filter(d=>!deptOf(d).sales);
const readsFin=()=>isMgmt()||role==='accountant';
const HOME={signedout:'auth',pending:'pending',off:'pending',config:'config',owner:'today',ceo:'today',opsmgr:'today',brmgr:'today',
  head:'home',headchef:'home',supervisor:'home',cashier:'home',execchef:'home',accountant:'finance',procurement:'buys',hr:'penalties'};
const myDept=()=>me&&me.dept||'';
const myName=()=>(me&&me.name)||(fbUser&&fbUser.email)||'';

/* ---------- fill lists ---------- */
/* "staff issue" moved to staff penalties; old notes of that kind still show */
const kindVal=()=>{const c=document.querySelector('input[name=i_kind]:checked');return c?c.value:''};
function drawKinds(dep){
  const cur=kindVal(),list=kindsFor(dep);
  $('i_kinds').innerHTML=list.map(k=>`<label class="${k[3]}"><input type="radio" name="i_kind" id="ik_${k[0]}" value="${k[0]}"${k[0]===cur?' checked':''}><span><b><span class="ar">${esc(k[1])}</span><span class="en">${esc(k[2])}</span></b></span></label>`).join('');
  markTiles('i_kinds');showGroups();
}
drawKinds('');
$('menuList').innerHTML=MENU.map(m=>`<option value="${esc(menuName(m))}"></option>`).join('');
$('i_dept').innerHTML=opts(DEPT_O);$('r_dept').innerHTML=opts(DEPT_O);
$('i_ch').innerHTML=opts(CHANNELS,'',CHOOSE);
$('i_src').innerHTML=opts(SOURCES,'',CHOOSE);
$('i_action').innerHTML=opts(ACTIONS,'',CHOOSE);
$('i_reason').innerHTML=opts(COMP_R,'',CHOOSE);
$('i_urg').innerHTML=opts(URG,'med');
$('nKind').innerHTML=opts(KINDS.map(k=>k.slice(0,3)),'','كل الأنواع · All types');
$('nDept').innerHTML=opts(DEPT_O,'','كل الأقسام · All');
$('nBranch').innerHTML=opts(BR,'','كل الفروع · All');
$('aBranch').innerHTML=opts(BR,'','كل الفروع · All');
{const t=bizDate();$('tDate').value=t;$('nFrom').value=addDays(t,-29);$('nTo').value=t;$('aFrom').value=addDays(t,-6);$('aTo').value=t;}

/* ---------- messages ---------- */
function say(id,msg,bad){const el=$(id);el.textContent=msg;el.style.color=bad?'var(--redt)':'var(--ok)'}
function note(msg,ok){const n=$('note');n.textContent=msg||'';n.classList.toggle('on',!!msg);n.classList.toggle('ok',!!ok)}
const errText=err=>{
  const c=err&&err.code||'';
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
function showGroups(){
  const k=kindVal();$('i_body').hidden=!k;
  document.querySelectorAll('#fi [data-g]').forEach(el=>{el.hidden=!k||!G[el.dataset.g].includes(k)});
  priceHint();
}
function priceHint(){
  const m=menuFind($('i_item').value);
  $('i_price').textContent=m?`سعر المنيو · Menu price: ${m[2]} SAR`:'';
  if(m&&kindVal()==='comp'&&!$('i_value').value)$('i_value').value=m[2];
}
$('i_item').addEventListener('change',priceHint);
$('i_kinds').addEventListener('change',()=>{markTiles('i_kinds');showGroups();if(kindVal()==='comp'&&!$('i_action').value)$('i_action').value='free';saveDraft()});
$('i_allergy').addEventListener('change',()=>{if($('i_allergy').checked)$('i_urg').value='high'});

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
  document.querySelectorAll('#fr [data-kit]').forEach(el=>el.hidden=dp.cat!=='kitchen');
  document.querySelectorAll('#fr [data-ord]').forEach(el=>el.hidden=!ORDER_CATS.has(dp.cat));
}
/* the kitchen's daily food-safety checks, as in chain restaurants' HACCP logs */
const FS_CHECKS=[['temp','درجات حرارة الثلاجات والفريزرات مسجّلة','Fridge and freezer temperatures logged'],['clean','جدول التنظيف منفّذ','Cleaning schedule done'],
  ['label','الأكل ملصّق ومؤرّخ (الأقدم أولاً)','Food labelled and dated (first in, first out)'],['recv','الطلبيات فُحصت عند الاستلام','Deliveries checked on arrival'],['hand','مغاسل الأيدي مجهزة','Hand-wash stations stocked']];
/* the payment fields of the cash report */
const SALES_IDS=['cash','mada','visa','mc','kapp','hunger','jahez','toyou','keeta','chefz'];
function prefillOps(){
  const d=$('r_date').value,dep=$('r_dept').value;
  const list=rows('notes').filter(x=>x.dept===dep&&x.t==='inc'&&x.date===d);
  const c={errors:list.filter(i=>ERR.has(i.kind)).length,delays:list.filter(i=>i.kind==='late').length,compl:list.filter(i=>i.kind==='complaint').length,cancel:list.filter(i=>i.kind==='void').length};
  let used=false;
  for(const k in c){const el=$(OPS_ID[k]);if(c[k]&&!el.value&&!el.closest('[hidden]')){el.value=c[k];used=true}}
  $('r_prefill').textContent=used?'بعض الأعداد مأخوذة من ملاحظات قسمك اليوم، عدّلها إذا لزم · Some counts come from your department\'s notes today; change them if needed.':'';
  const qn=rows('notes').filter(x=>x.dept===dep&&x.t==='quick').length;
  if(qn)$('r_prefill').textContent+=($('r_prefill').textContent?' ':'')+`ملاحظات سريعة لم تكتمل: ${qn}، أكملها قبل إرسال التقرير · ${qn===1?'1 quick note':qn+' quick notes'} to finish before you send the report.`;
}

/* ---------- photos ---------- */
function drawThumbs(){$('i_thumbs').innerHTML=photos.map((p,i)=>`<div class="ph"><img src="${p.url}" alt="صورة ${i+1} · Photo ${i+1}"><button type="button" data-rm="${i}" aria-label="حذف الصورة · Remove photo">×</button></div>`).join('')}
$('i_photos').addEventListener('change',e=>{
  [...e.target.files].slice(0,Math.max(0,4-photos.length)).forEach(f=>photos.push({file:f,url:URL.createObjectURL(f)}));
  e.target.value='';drawThumbs();
});
$('i_thumbs').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;const p=photos.splice(+b.dataset.rm,1)[0];if(p)URL.revokeObjectURL(p.url);drawThumbs()});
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
function thumbsHTML(ids,dept){return (ids||[]).length?`<div class="thumbs">${ids.map((p,n)=>`<img data-dept="${esc(dept)}" data-pid="${esc(p)}" alt="صورة ${n+1} · Photo ${n+1}">`).join('')}</div>`:''}
function voicesHTML(ids,dept){return (ids||[]).length?`<div class="voices">${ids.map((v,n)=>`<div class="voice"><audio controls preload="none" data-dept="${esc(dept)}" data-vid="${esc(v)}" aria-label="تسجيل صوتي ${n+1} · Voice note ${n+1}"></audio></div>`).join('')}</div>`:''}

/* ---------- quick notes: photo and voice now, details after the rush ---------- */
function drawQThumbs(){$('q_thumbs').innerHTML=qPhotos.map((p,i)=>`<div class="ph"><img src="${p.url}" alt="صورة ${i+1} · Photo ${i+1}"><button type="button" data-qrm="${i}" aria-label="حذف الصورة · Remove photo">×</button></div>`).join('')}
$('q_photo').addEventListener('change',e=>{[...e.target.files].slice(0,Math.max(0,4-qPhotos.length)).forEach(f=>qPhotos.push({file:f,url:URL.createObjectURL(f)}));e.target.value='';drawQThumbs();say('qMsg','')});
$('q_thumbs').addEventListener('click',e=>{const b=e.target.closest('[data-qrm]');if(!b)return;const p=qPhotos.splice(+b.dataset.qrm,1)[0];if(p)URL.revokeObjectURL(p.url);drawQThumbs()});
async function saveMedia(dept,items,kind){
  const ids=[];let queued=false,lost=0;
  for(const x of items){
    try{const data=kind==='photos'?await toDataURL(x.file):x.data,ref=fs.collection(`depts/${dept}/${kind}`).doc();
      if(await save(ref,Object.assign({data,uid:fbUser.uid,at:Date.now()},x.secs!=null?{secs:x.secs}:{}))==='queued')queued=true;
      ids.push(ref.id);(kind==='photos'?photoCache:voiceCache)[dept+'/'+ref.id]=data}catch(err){lost++}
  }
  return {ids,queued,lost};
}
$('qBtn').onclick=async()=>{
  if(qRec.busy()){say('qMsg','أوقف التسجيل أولاً · Stop the recording first',1);return}
  if(!qPhotos.length&&!qRec.clips.length&&!val('q_memo')){say('qMsg','أضف صورة أو تسجيلاً صوتياً · Add a photo or a voice recording',1);return}
  if(!fs||!fbUser||!noteDepts().length)return;
  const dept=$('q_dept').value||noteDepts()[0],btn=$('qBtn');
  if(!noteDepts().includes(dept)){say('qMsg','اختر القسم · Choose the department',1);return}btn.disabled=true;say('qMsg','جاري الحفظ… · Saving…');
  try{
    const ph=await saveMedia(dept,qPhotos,'photos'),vo=await saveMedia(dept,qRec.clips,'voice');
    const r=await save(fs.collection(`depts/${dept}/notes`).doc(),{t:'quick',date:bizDate(),at:Date.now(),dept,uid:fbUser.uid,byName:myName(),memo:val('q_memo'),photos:ph.ids,voice:vo.ids,status:'open'});
    qPhotos.forEach(p=>URL.revokeObjectURL(p.url));qPhotos=[];drawQThumbs();qRec.clear();$('q_memo').value='';
    const lost=ph.lost+vo.lost;
    say('qMsg',r==='queued'||ph.queued||vo.queued?QUEUED:lost?'حُفظت بدون بعض المرفقات · Saved without some attachments':'تم الحفظ ✓ أكملها بعد الزحمة من الرئيسية · Saved. Finish it after the rush, from Home.',!!lost);
  }catch(err){say('qMsg',errText(err),1)}finally{btn.disabled=false}
};
function quickCard(q,mode){
  const dept=q._dept||q.dept;
  return `<article class="iss quick" data-dept="${esc(dept)}" data-id="${esc(q.id||'')}">
    <div class="top"><span class="tag a">بانتظار التفاصيل · Details to come</span></div>
    <div class="meta">${esc(deptL(q.dept))} · ${esc(q.date)} ${esc(fmtTime(q.at))}${q.byName?' · '+esc(q.byName):''}</div>
    ${q.memo?`<p class="txt">${esc(q.memo)}</p>`:''}${thumbsHTML(q.photos,dept)}${voicesHTML(q.voice,dept)}
    ${fbUser&&q.uid===fbUser.uid?'<div class="chips"><button class="btn small" type="button" data-finish>اكتب التفاصيل · Write the details</button><button class="btn ghost small" type="button" data-discard>حذف · Delete</button></div>':''}
  </article>`;
}
function startFinish(q){
  editing={id:q.id,dept:q.dept,at:q.at,date:q.date,photos:q.photos||[],voice:q.voice||[]};
  $('i_date').value=q.date;
  if(q.memo&&!val('i_detail'))$('i_detail').value=q.memo;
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
    ${thumbsHTML(editing.photos,editing.dept)}${voicesHTML(editing.voice,editing.dept)}
    <button type="button" class="link" id="i_unedit">إلغاء الإكمال · Stop finishing</button>`;
  $('i_unedit').onclick=()=>{editing=null;showEditing()};
  hydratePhotos();
}
document.addEventListener('click',e=>{const im=e.target.closest('.thumbs img[data-pid]');if(im&&im.src){$('lbImg').src=im.src;$('lightbox').hidden=false;$('lbClose').focus()}});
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
const XSTATUS=[['ok','مطابق','Matches'],['diff','يوجد فرق','Difference found'],['wait','بانتظار مستندات','Waiting for documents']];
const DRINK_NAMES=['لاتيه · Latte','أمريكانو · Americano','كابتشينو · Cappuccino','سبانش لاتيه · Spanish latte','آيس لاتيه · Iced latte','V60','ماتشا لاتيه · Matcha latte','شاي · Tea','ماء · Water'];
const ROLE_L={owner:['المستخدم الرئيسي','Main user'],ceo:['الرئيس التنفيذي','CEO'],opsmgr:['مدير العمليات','Operation manager'],brmgr:['مدير الفرع','Branch manager'],
  execchef:['الشيف التنفيذي','Executive chef'],headchef:['رئيس الطهاة','Head chef'],supervisor:['المشرف','Supervisor'],head:['رئيس قسم','Head of department'],cashier:['كاشير','Cashier'],
  accountant:['المحاسب','Accountant'],procurement:['مسؤول المشتريات','Procurement officer'],hr:['الموارد البشرية','HR'],pending:['بانتظار الموافقة','Waiting'],off:['موقوف','Access off']};
const isAcc=()=>role==='accountant',isHR=()=>role==='hr';
const fmtDay=ms=>ms?ymd(new Date(ms))+' '+fmtTime(ms):'';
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
  $('langBtn').textContent=l==='en'?'عربي':'English';
  document.querySelectorAll('#langSeg [data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===l?'true':'false'));
  if(role&&role!=='config')route();else drawWho();
}
new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(n=>{if(n.nodeType===1)langify(n);else if(n.nodeType===3&&n.parentElement)langify(n.parentElement.closest(CHROME)||n.parentElement)})}).observe(document.body,{childList:true,subtree:true});
$('langBtn').onclick=()=>setLang(LANG==='en'?'ar':'en');
$('langSeg').addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(b)setLang(b.dataset.lang)});

/* ---------- side menu: what each person can open ---------- */
const noteWriter=()=>noteDepts().length>0;
const NAV=[
  {id:'home',ar:'الرئيسية',en:'Home',ok:()=>['head','headchef','supervisor','cashier','execchef'].includes(role)},
  {id:'today',ar:'التقرير اليومي',en:'Daily report',ok:()=>isMgmt()||role==='brmgr'||extraSee().length>0},
  {id:'notes',ar:'الملاحظات والمشاكل',en:'Notes and problems',ok:()=>isMgmt()||['brmgr','execchef','procurement'].includes(role)||extraSee().length>0,b:'open'},
  {id:'finance',ar:'المالية',en:'Finance',ok:()=>isMgmt()||isAcc()||role==='brmgr',b:'chk'},
  {id:'buys',ar:'المشتريات والفواتير',en:'Purchases and bills',ok:()=>isMgmt()||['accountant','procurement','brmgr','execchef'].includes(role)},
  {id:'drinks',ar:'مشروبات الموظفين',en:'Staff drinks',ok:()=>drinkDepts().length>0},
  {id:'penalties',ar:'الجزاءات والقرارات',en:'Penalties and decisions',ok:()=>isMgmt()||isHR()||role==='brmgr'},
  {id:'mine',lab:()=>role==='cashier'?['تقاريري','My reports']:role==='execchef'?['المطابخ','The kitchens']:['قسمي','My department'],ok:()=>['head','headchef','supervisor','cashier','execchef'].includes(role)},
  {id:'messages',ar:'الرسائل',en:'Messages',ok:()=>ACTIVE_ROLES.includes(role),b:'unread'},
  {id:'analysis',ar:'التحليل',en:'Analysis',ok:()=>isMgmt()},
  {id:'summary',ar:'ملخص الإدارة',en:'Daily summary',ok:()=>isMgmt()},
  {id:'team',ar:'الفريق',en:'Team',ok:()=>role==='owner',b:'pend'},
  {g:['إرسال','Send']},
  {id:'quick',ar:'ملاحظة سريعة',en:'Quick note',ok:noteWriter},
  {id:'incident',ar:'ملاحظة أو مشكلة',en:'Log a note',ok:noteWriter},
  {id:'cash',ar:'التقرير اليومي للكاشير',en:'Cashier daily report',ok:()=>cashSendDepts().length>0},
  {id:'report',ar:'تقرير نهاية اليوم',en:'End-of-day report',ok:()=>repDepts().length>0},
  {id:'buy',ar:'مشتريات',en:'Purchase',ok:()=>buySendDepts().length>0},
  {id:'drink',ar:'مشروب موظف',en:'Staff drink',ok:()=>drinkSendDepts().length>0},
  {id:'pen',lab:()=>isHR()?['قرار الموارد البشرية','HR decision']:['جزاء موظف','Staff penalty'],ok:()=>penSendDepts().length>0},
  {id:'accrep',ar:'تقرير المحاسب',en:'Accountant report',ok:()=>isAcc()||role==='owner'}
];
const navLab=n=>n.lab?n.lab():[n.ar,n.en];
function allowedView(v){
  if(v==='auth')return role==='signedout';
  if(v==='pending')return role==='pending'||role==='off';
  if(v==='config')return role==='config';
  return NAV.some(n=>n.id===v&&n.ok());
}
function buildNav(v){
  const items=NAV.filter(n=>n.g||n.ok()),out=[];
  items.forEach((n,i)=>{if(!n.g||items.slice(i+1).some(x=>!x.g))out.push(n)});
  $('nav').innerHTML=out.map(n=>{if(n.g)return `<div class="ng">${n.g[0]} · ${n.g[1]}</div>`;const l=navLab(n);
    return `<a class="ni" href="#${n.id}"${n.id===v?' aria-current="page"':''}><span class="nl">${esc(l[0])} · ${esc(l[1])}</span>${n.b?`<b class="badge" data-b="${n.b}" hidden></b>`:''}</a>`}).join('');
  const cur=out.find(n=>n.id===v),cl=cur&&navLab(cur);
  $('pageTitle').textContent=cl?cl[0]+' · '+cl[1]:'';
  document.body.classList.toggle('nonav',!out.some(n=>n.id));
  if(!out.some(n=>n.id))setMenu(false);
  drawWho();updateBadges();
}
function drawWho(){
  const r=ROLE_L[role],show=fbUser&&r&&!['pending','off'].includes(role);
  const where=DEPT_ROLES.includes(role)&&myDept()?' — '+deptL(myDept()):role==='brmgr'&&myBranch()?' — '+brL(myBranch()):'';
  $('who').innerHTML=fbUser?`<b>${esc(myName())}</b>${show?esc(L(r[0],r[1])+where):''}`:'';
}
function updateBadges(){
  const live=c=>{const o=[];for(const d in (LIVE[c]||{}))LIVE[c][d].forEach(x=>o.push(x));return o};
  const sees=allowedView('notes');
  const c={open:sees?live('notes').filter(x=>(x.t==='inc'&&x.status!=='done')||x.t==='quick').length:0,unread:unreadCount(),
    pend:role==='owner'?Object.values(users).filter(u=>u.role==='pending').length:0,
    chk:isAcc()?[...live('money'),...live('buys')].filter(x=>!x.void&&!x.chk).length:0};
  document.querySelectorAll('[data-b]').forEach(b=>{const n=c[b.dataset.b]||0;b.hidden=!n;b.textContent=n});
  $('menuBtn').classList.toggle('dot',!!(c.unread||c.pend));
}
function setMenu(open){document.body.classList.toggle('menu',open);$('menuBtn').setAttribute('aria-expanded',open?'true':'false')}
$('menuBtn').onclick=()=>setMenu(!document.body.classList.contains('menu'));
$('scrim').onclick=()=>setMenu(false);
$('nav').addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});

/* a list redraws when anything changes: keep what is being typed in its cards */
function keepTyping(box,html){
  const el=$(box),kept={};let focus=null;
  el.querySelectorAll('[data-id] input[data-keep]').forEach(i=>{const k=i.closest('[data-id]').dataset.id+'|'+i.dataset.keep;if(i.value)kept[k]=i.value;if(document.activeElement===i)focus=k});
  el.innerHTML=html;
  if(!Object.keys(kept).length&&!focus)return;
  el.querySelectorAll('[data-id] input[data-keep]').forEach(i=>{const k=i.closest('[data-id]').dataset.id+'|'+i.dataset.keep;if(kept[k])i.value=kept[k];if(k===focus)i.focus()});
}
document.addEventListener('click',e=>{if(e.target.closest('[data-signout]')&&auth)auth.signOut()});

/* ---------- data: the last week stays live; older days are read once, when a screen needs them ----------
   Live listeners on a short window keep the free Firebase plan's daily reads low. */
const LIVE_DAYS=7,MAX_DAYS=100;
const COLS=['notes','money','buys','staff','drinks','fin'];
let LIVE={},OLD={},RDY={},oldFrom={},oldBusyN=0,msgs=[],msgReady=false;
const liveFrom=()=>addDays(bizDate(),-LIVE_DAYS);
function colDepts(c){return c==='notes'?readNoteDepts():c==='money'?cashReadDepts():c==='buys'?buyReadDepts():c==='staff'?staffDepts():c==='drinks'?drinkDepts():c==='fin'?(readsFin()?['_']:[]):[]}
const colPath=(c,d)=>c==='fin'?'fin':`depts/${d}/${c}`;
const docOf=(c,d)=>x=>({id:x.id,_c:c,_dept:d==='_'?'':d,...x.data()});
function resetData(){LIVE={};OLD={};RDY={};oldFrom={};oldBusyN=0;msgs=[];msgReady=false}
function startLive(){
  const from=liveFrom();
  COLS.forEach(c=>{LIVE[c]={};OLD[c]={};RDY[c]={};colDepts(c).forEach(d=>{
    dataSubs.push(fs.collection(colPath(c,d)).where('date','>=',from).orderBy('date','desc').limit(1500).onSnapshot(META,s=>{
      LIVE[c][d]=s.docs.map(docOf(c,d));if(!s.metadata.fromCache)RDY[c][d]=true;render()},fail));
  })});
  if(fbUser)subMsgs();
}
function rows(c){
  const out=[],seen=new Set();
  for(const d in (LIVE[c]||{}))LIVE[c][d].forEach(x=>{seen.add(d+'/'+x.id);out.push(x)});
  for(const d in (OLD[c]||{}))OLD[c][d].forEach(x=>{if(!seen.has(d+'/'+x.id))out.push(x)});
  return out.sort((a,b)=>(b.at||0)-(a.at||0));
}
const ready=c=>colDepts(c).every(d=>RDY[c]&&RDY[c][d]);
const olderBusy=()=>oldBusyN>0;
function needFrom(from){
  if(!fs||!from||!dataKey)return;
  const lf=liveFrom();if(from>=lf)return;
  const min=addDays(bizDate(),-MAX_DAYS);if(from<min)from=min;
  COLS.forEach(c=>{
    const have=oldFrom[c]||lf;if(from>=have)return;
    oldFrom[c]=from;
    colDepts(c).forEach(d=>{
      oldBusyN++;
      fs.collection(colPath(c,d)).where('date','>=',from).where('date','<',have).get().then(s=>{
        OLD[c]=OLD[c]||{};OLD[c][d]=(OLD[c][d]||[]).concat(s.docs.map(docOf(c,d)));
      }).catch(()=>{if(oldFrom[c]===from)oldFrom[c]=have}).finally(()=>{oldBusyN--;render()});
    });
  });
}
const allMoney=()=>rows('money');
const allCash=()=>rows('money').filter(x=>x.t==='cash');
const allBuys=()=>rows('buys').concat(rows('money').filter(x=>x.t==='buy'));
const allStaff=()=>rows('staff');
const unreadCount=()=>role==='owner'||!fbUser?0:msgs.filter(m=>!m.read).length;
function subMsgs(){
  const q=role==='owner'?fs.collection('messages'):fs.collection(`users/${fbUser.uid}/inbox`);
  dataSubs.push(q.orderBy('at','desc').limit(150).onSnapshot(META,s=>{msgs=s.docs.map(x=>({id:x.id,...x.data()}));if(!s.metadata.fromCache)msgReady=true;render()},fail));
}
const fileCache={},pdfUrl={};

/* ---------- attachments: photos and PDFs ---------- */
const PDF_MAX_BYTES=620000;
const fileKind=f=>/pdf$/i.test(f.type||'')||/\.pdf$/i.test(f.name||'')?'pdf':/^image\//.test(f.type||'')?'img':'';
function makePicker(p,max){
  const items=[],box=$(p+'_flist'),msg=p+'_fMsg';
  const draw=()=>{box.innerHTML=items.map((x,i)=>x.kind==='img'
    ?`<div class="ph"><img src="${x.url}" alt="صورة ${i+1} · Photo ${i+1}"><button type="button" data-frm="${i}" aria-label="حذف · Remove">×</button></div>`
    :`<div class="fchip" data-raw><b>PDF</b><span>${esc(x.file.name)}</span><button type="button" data-frm="${i}" aria-label="Remove">×</button></div>`).join('')};
  $(p+'_files').addEventListener('change',e=>{
    let bad=false;
    [...e.target.files].forEach(f=>{const k=fileKind(f);if(!k||items.length>=(max||6))return;
      if(k==='pdf'&&f.size>PDF_MAX_BYTES){bad=true;return}
      items.push({file:f,kind:k,url:k==='img'?URL.createObjectURL(f):''})});
    e.target.value='';say(msg,bad?'ملف PDF أكبر من 600 كيلوبايت، صوّره بدلاً من ذلك · A PDF is over 600 KB; take a photo of it instead.':'',bad);draw();
  });
  box.addEventListener('click',e=>{const b=e.target.closest('[data-frm]');if(!b)return;const x=items.splice(+b.dataset.frm,1)[0];if(x&&x.url)URL.revokeObjectURL(x.url);draw()});
  return {items,clear(){items.splice(0).forEach(x=>{if(x.url)URL.revokeObjectURL(x.url)});draw();say(msg,'')}};
}
async function fileData(x){
  if(x.kind==='img')return await toDataURL(x.file);
  const d=await blobToDataURL(x.file);
  if(d.length>850000)throw Object.assign(new Error('big'),{big:true});
  return 'data:application/pdf'+d.slice(d.indexOf(';'));
}
async function saveFiles(base,items){
  const files=[];let lost=0,queued=false,big=0;
  for(const x of items){
    try{const data=await fileData(x),ref=fs.collection(base).doc(),name=(x.file.name||'file').slice(0,80);
      if(await save(ref,{data,kind:x.kind,name,uid:fbUser.uid,at:Date.now()})==='queued')queued=true;
      files.push({id:ref.id,kind:x.kind,name});fileCache[base+'/'+ref.id]=data}
    catch(err){if(err&&err.big)big++;else lost++}
  }
  return {files,lost,queued,big};
}
function filesHTML(files,base){
  files=files||[];if(!files.length)return '';
  const img=files.filter(f=>f.kind==='img'),rest=files.filter(f=>f.kind!=='img');
  return (img.length?`<div class="thumbs">${img.map((f,n)=>`<img data-fp="${esc(base+'/'+f.id)}" alt="صورة ${n+1} · Photo ${n+1}">`).join('')}</div>`:'')
    +(rest.length?`<div class="files">${rest.map(f=>f.kind==='audio'
      ?`<div class="voice"><audio controls preload="none" data-fp="${esc(base+'/'+f.id)}" aria-label="رسالة صوتية · Voice note"></audio>${f.secs?`<small>${fmtSecs(f.secs)}</small>`:''}</div>`
      :`<a class="fchip" data-raw data-pdf="${esc(base+'/'+f.id)}" target="_blank" rel="noopener"><b>PDF</b><span>${esc(f.name||'file.pdf')}</span></a>`).join('')}</div>`:'');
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
    fs.doc(p).get().then(s=>{if(s.exists&&s.data().data){fileCache[p]=s.data().data;document.querySelectorAll('[data-fp],[data-pdf]').forEach(x=>{if((x.dataset.fp||x.dataset.pdf)===p)fillFile(x,p)})}else delete fileCache[p]}).catch(()=>{delete fileCache[p]});
  });
}
document.addEventListener('click',e=>{const im=e.target.closest('.thumbs img[data-fp]');if(im&&im.src){$('lbImg').src=im.src;$('lightbox').hidden=false;$('lbClose').focus()}});
document.addEventListener('click',e=>{const a=e.target.closest('a[data-pdf]');if(a&&!a.getAttribute('href')){e.preventDefault();note('الملف يتحمّل، حاول بعد لحظة · The file is still loading, try again in a moment',true)}});

/* ---------- forms: lists and defaults ---------- */
$('c_shift').innerHTML=opts(SHIFTS,'',CHOOSE);
$('b_paid').innerHTML=opts(PAID,'',CHOOSE);
$('b_for').innerHTML=opts(BUY_FOR,'',CHOOSE);
$('p_type').innerHTML=opts(PEN,'',CHOOSE);
$('x_type').innerHTML=opts(XTYPES,'day');$('x_app').innerHTML=opts(APPS,'',CHOOSE);$('x_status').innerHTML=opts(XSTATUS,'',CHOOSE);
$('x_branch').innerHTML=opts(BR.filter(b=>b[0]!=='hq'));
$('pDeptF').innerHTML=opts(DEPT_O,'','كل الأقسام · All');$('pTypeF').innerHTML=opts(PEN,'','كل الأنواع · All types');
$('bBranch').innerHTML=opts(BR,'','كل الفروع · All');$('bDeptF').innerHTML=opts(DEPT_O,'','كل الأقسام · All');$('bForF').innerHTML=opts(BUY_FOR,'','الكل · All');
$('r_fs').innerHTML=FS_CHECKS.map(c=>`<label><input type="checkbox" id="r_fs_${c[0]}"><span>${esc(c[1])} · ${esc(c[2])}</span></label>`).join('');
const cPick=makePicker('c'),bPick=makePicker('b'),mPick=makePicker('m'),xPick=makePicker('x');
const mRec=makeRecorder('m');
function extraDefaults(){
  const d=bizDate();
  ['c_date','b_date','p_date','d_date','x_date'].forEach(id=>{if(!$(id).value||$(id).value<addDays(d,-1))$(id).value=d});
  scopeSelect('c_dept',cashSendDepts());scopeSelect('b_dept',buySendDepts());scopeSelect('p_dept',penSendDepts());scopeSelect('d_dept',drinkSendDepts());
  if($('c_name').dataset.uid!==(fbUser&&fbUser.uid)||!val('c_name')){$('c_name').value=myName();$('c_name').dataset.uid=fbUser?fbUser.uid:''}
  penBoxes();calcCash();
  const ph=$('v-pen').querySelector('h2'),pp=$('v-pen').querySelector('p');
  ph.innerHTML=isHR()?'قرار الموارد البشرية <span class="en">HR decision</span>':'جزاء موظف <span class="en">Staff penalty</span>';
  pp.textContent=isHR()?'سجّل كل جزاء أو قرار تتخذينه، ليبقى في ملف الموظف · Record every penalty or decision you take, so it stays on the employee\'s record.'
    :'لا يراه إلا رئيس القسم ومدير الفرع والموارد البشرية والإدارة · Only the head of department, the branch manager, HR and management see it.';
  $('empList').innerHTML=[...new Set(allStaff().map(x=>String(x.emp||'').trim()).filter(Boolean))].map(n=>`<option value="${esc(n)}"></option>`).join('');
  const dk=rows('drinks');
  $('empList2').innerHTML=[...new Set(dk.map(x=>String(x.emp||'').trim()).filter(Boolean))].map(n=>`<option value="${esc(n)}"></option>`).join('');
  $('drinkList').innerHTML=[...new Set([...dk.map(x=>String(x.drink||'').trim()).filter(Boolean),...DRINK_NAMES])].map(n=>`<option value="${esc(n)}"></option>`).join('');
}

/* ---------- the cashier daily report: the paper Daily Report, one per shift ---------- */
const C_OPS={l86:'c_86',cancel:'c_cancel',ret:'c_return',lost:'c_lost',maint:'c_maint',wait:'c_wait',waitmin:'c_waitmin',peak:'c_peak',compl:'c_compl',praise:'c_praise',errors:'c_errors',delays:'c_delays',acc:'c_acc'};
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
  const T=calcCash(),dept=$('c_dept').value;
  if(!cashSendDepts().includes(dept)){say('cMsg','اختر الفرع · Choose the branch',1);return}
  if(!$('c_shift').value){say('cMsg','اختر الوردية · Choose the shift',1);$('c_shift').focus();return}
  if(!T.any){say('cMsg','أدخل مبالغ المبيعات · Enter the sales amounts',1);$('c_cash').focus();return}
  if(T.foodics==null){say('cMsg','أدخل صافي المبيعات في فودكس · Enter the net sales per Foodics',1);$('c_foodics').focus();return}
  if(num($('c_orders').value)==null){say('cMsg','أدخل عدد الطلبات من فودكس · Enter the number of orders from Foodics',1);$('c_orders').focus();return}
  if(T.diff&&Math.abs(T.diff)>=0.01&&!val('c_mnote')){say('cMsg','اكتب سبب الفرق · Explain the difference',1);$('c_mnote').focus();return}
  const btn=$('cBtn');btn.disabled=true;say('cMsg','جاري الإرسال… · Sending…');
  try{
    const fr=await saveFiles(`depts/${dept}/mfiles`,cPick.items);
    const ops={};for(const k in C_OPS){const el=$(C_OPS[k]),v=OPS_NUM.has(k)?num(el.value):el.value.trim();if(v!==null&&v!=='')ops[k]=v}
    const doc=Object.assign({t:'cash',date:$('c_date').value||bizDate(),at:Date.now(),dept,uid:fbUser.uid,byName:myName(),cashier:val('c_name')||myName(),shift:$('c_shift').value},T.v,
      {card:T.B,apps:T.C,total:T.actual,foodics:T.foodics,diff:T.diff,note:val('c_mnote'),orders:num($('c_orders').value),ops,opnotes:val('c_opnotes'),notes:val('c_notes'),files:fr.files,void:false});
    const r=await save(fs.collection(`depts/${dept}/money`).doc(),doc);
    [...SALES_IDS,'foodics','orders','mnote','notes','opnotes'].forEach(k=>$('c_'+k).value='');Object.values(C_OPS).forEach(id=>$(id).value='');$('c_shift').value='';
    cPick.clear();calcCash();saveDraft();
    say('cMsg',r==='queued'||fr.queued?QUEUED:fr.big?'أُرسل التقرير، لكن ملف PDF كان كبيراً جداً · Report sent, but a PDF was too large':fr.lost?'أُرسل التقرير بدون بعض المرفقات · Report sent without some attachments':'تم إرسال التقرير ✓ · Report sent',!!(fr.big||fr.lost));
    scrollTo({top:0,behavior:'smooth'});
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
  if(!buySendDepts().includes(dept)){say('bMsg','اختر القسم · Choose the department',1);return}
  if(!$('b_for').value){say('bMsg','اختر من أجل ماذا اشتريت · Choose what it was bought for',1);$('b_for').focus();return}
  if(!bPick.items.length){say('bMsg','صورة الفاتورة مطلوبة · The bill photo is required',1);return}
  const items=bItems.filter(x=>String(x.n).trim()).map(x=>({n:String(x.n).trim(),q:String(x.q||'').trim(),a:num(x.a)}));
  if(!items.length){say('bMsg','اكتب ماذا اشتريت (صنف واحد على الأقل) · Write what you bought (at least one item)',1);const f=document.querySelector('#b_items input');if(f)f.focus();return}
  if(!(amount>0)){say('bMsg','أدخل المجموع بالضبط · Enter the exact total',1);$('b_amount').focus();return}
  if(!$('b_paid').value){say('bMsg','اختر طريقة الدفع · Choose how it was paid',1);$('b_paid').focus();return}
  const btn=$('bBtn');btn.disabled=true;say('bMsg','جاري الإرسال… · Sending…');
  try{
    const fr=await saveFiles(`depts/${dept}/bfiles`,bPick.items);
    if(!fr.files.length){say('bMsg','لم نتمكن من حفظ صورة الفاتورة، حاول مرة ثانية · The bill photo couldn\'t be saved, try again',1);return}
    const r=await save(fs.collection(`depts/${dept}/buys`).doc(),{t:'buy',date:$('b_date').value||bizDate(),at:Date.now(),dept,uid:fbUser.uid,byName:myName(),
      for:$('b_for').value,items,what:items.map(x=>x.n).join('، '),shop:val('b_shop'),amount,paid:$('b_paid').value,note:val('b_note'),files:fr.files,void:false});
    bItems=[{n:'',q:'',a:''}];drawItems();['b_shop','b_amount','b_note'].forEach(id=>$(id).value='');$('b_amount').dataset.typed='';$('b_paid').value='';$('b_for').value='';bPick.clear();saveDraft();
    say('bMsg',r==='queued'||fr.queued?QUEUED:'تم إرسال المشتريات ✓ · Purchase sent');
    scrollTo({top:0,behavior:'smooth'});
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
  if(!val('p_emp')){say('pMsg','اكتب اسم الموظف · Write the employee\'s name',1);$('p_emp').focus();return}
  if(!t){say('pMsg','اختر نوع الجزاء أو القرار · Choose the penalty or decision',1);$('p_type').focus();return}
  if(!val('p_what')){say('pMsg','اكتب ماذا حدث · Write what happened',1);$('p_what').focus();return}
  if(t==='deduct'&&!(num($('p_amount').value)>0)){say('pMsg','أدخل مبلغ الخصم · Enter the deduction amount',1);$('p_amount').focus();return}
  const btn=$('pBtn');btn.disabled=true;say('pMsg','جاري الإرسال… · Sending…');
  try{
    const now=Date.now(),doc={t:isHR()?'hr':'pen',date:$('p_date').value||bizDate(),at:now,dept,uid:fbUser.uid,byName:myName(),
      emp:val('p_emp'),type:t,what:val('p_what'),amount:t==='deduct'?num($('p_amount').value):null,days:t==='suspend'?num($('p_days').value):null};
    if(isHR())Object.assign(doc,{hr:true,hrAt:now,hrBy:myName(),hrNote:''});
    const r=await save(fs.collection(`depts/${dept}/staff`).doc(),doc);
    ['p_emp','p_what','p_amount','p_days'].forEach(id=>$(id).value='');$('p_type').value='';penBoxes();saveDraft();
    say('pMsg',r==='queued'?QUEUED:'تم الإرسال ✓ · Sent');
    scrollTo({top:0,behavior:'smooth'});
  }catch(err){say('pMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- Qaf staff drinks: one a day per employee ---------- */
function drinkWarn(){
  const emp=norm(val('d_emp')),d=$('d_date').value,dep=$('d_dept').value;
  const had=emp?rows('drinks').filter(x=>x.dept===dep&&x.date===d&&norm(x.emp)===emp):[];
  $('d_warn').textContent=had.length?L(`⚠ ${val('d_emp')} أخذ مشروبه اليوم: ${had.map(x=>x.drink).join('، ')}`,`⚠ ${val('d_emp')} already had today's drink: ${had.map(x=>x.drink).join(', ')}`):'';
  $('d_warn').style.color=had.length?'var(--redt)':'';
  return had.length;
}
$('d_emp').addEventListener('input',drinkWarn);$('d_date').addEventListener('change',()=>{drinkWarn();renderDrinkForm()});$('d_dept').addEventListener('change',renderDrinkForm);
$('d_drink').addEventListener('change',()=>{const last=rows('drinks').find(x=>norm(x.drink)===norm(val('d_drink'))&&num(x.price)!=null);if(last&&!val('d_price'))$('d_price').value=last.price});
$('fd').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  const dept=$('d_dept').value,price=num($('d_price').value);
  if(!drinkSendDepts().includes(dept)){say('dMsg','اختر القسم · Choose the department',1);return}
  if(!val('d_emp')){say('dMsg','اكتب اسم الموظف · Write the employee\'s name',1);$('d_emp').focus();return}
  if(!val('d_drink')){say('dMsg','اكتب المشروب · Write the drink',1);$('d_drink').focus();return}
  if(price==null){say('dMsg','أدخل سعر المشروب · Enter the drink\'s price',1);$('d_price').focus();return}
  const btn=$('dBtn'),extra=drinkWarn()>0;
  if(extra&&btn.dataset.armed!=='1'){btn.dataset.armed='1';say('dMsg','هذا مشروب ثانٍ اليوم. اضغط حفظ مرة ثانية لتسجيله · This is a second drink today. Tap Save again to record it.',1);setTimeout(()=>{btn.dataset.armed=''},6000);return}
  btn.dataset.armed='';btn.disabled=true;say('dMsg','جاري الحفظ… · Saving…');
  try{
    const r=await save(fs.collection(`depts/${dept}/drinks`).doc(),{date:$('d_date').value||bizDate(),at:Date.now(),dept,uid:fbUser.uid,byName:myName(),emp:val('d_emp'),drink:val('d_drink'),price,extra});
    ['d_emp','d_drink','d_price'].forEach(id=>$(id).value='');$('d_warn').textContent='';$('d_emp').focus();
    say('dMsg',r==='queued'?QUEUED:'تم الحفظ ✓ · Saved');
  }catch(err){say('dMsg',errText(err),1)}finally{btn.disabled=false}
});
/* one line per drink: easy to read on a phone */
function drinkRow(x,del){
  return `<div class="rl" data-col="drinks" data-dept="${esc(x.dept)}" data-id="${esc(x.id)}"><div class="rlh"><span data-raw><b>${esc(x.emp)}</b>${x.extra?` <span class="tag r">⚠ ${esc(L('مشروب ثانٍ','2nd drink'))}</span>`:''}</span><b class="amt">${esc(sar(num(x.price)))}</b></div>
    <div class="rlb"><span data-raw>${esc(x.drink)}</span> <span class="muted">· ${esc(x.date)} ${esc(fmtTime(x.at))} · ${esc(L('سجّله','by'))} <span data-raw>${esc(x.byName||'')}</span></span>${del&&fbUser&&x.uid===fbUser.uid?' <button class="x" type="button" data-deldrink>حذف · Delete</button>':''}</div></div>`;
}
const drinkList=(list,del)=>`<div class="rlist">${list.map(x=>drinkRow(x,del)).join('')}</div>`;
function renderDrinkForm(){
  const d=$('d_date').value||bizDate(),dep=$('d_dept').value,list=rows('drinks').filter(x=>x.dept===dep&&x.date===d);
  $('dTodayH').innerHTML=`مشروبات ${esc(d)} <span class="en">Drinks on ${esc(d)}</span>`;
  $('dToday').innerHTML=list.length?`<p class="muted">${esc(L(`العدد: ${list.length} · المجموع: ${sar(sum(list,x=>x.price))} ريال`,`${list.length} drinks · ${sar(sum(list,x=>x.price))} SAR`))}</p>${drinkList(list,1)}`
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
function xBoxes(){const t=$('x_type').value;document.querySelectorAll('#fa2 [data-x]').forEach(el=>el.hidden=!el.dataset.x.split(' ').includes(t));xAuto()}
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
  $('x_auto').textContent=L(`من تقارير الكاشير (${cash.length}): الفعلي ${sar(tot)}، فودكس ${sar(fo)}، الطلبات ${ord}. الفواتير المرسلة: ${bills.length} بمجموع ${sar(bt)} ريال.`,
    `From the cashier reports (${cash.length}): actual ${sar(tot)}, Foodics ${sar(fo)}, ${ord} orders. Bills sent: ${bills.length}, total ${sar(bt)} SAR.`);
  calcX();
}
function renderAccForm(){xBoxes()}
['x_type','x_branch','x_date'].forEach(i=>$(i).addEventListener('change',xBoxes));
$('fa2').addEventListener('input',e=>{if(/^x_(foodics|cash|card|apps)$/.test(e.target.id))calcX()});
$('fa2').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  const t=$('x_type').value;
  if(t==='apps'&&(!$('x_app').value||!$('x_from').value||!$('x_to').value)){say('xMsg','اختر التطبيق والفترة · Choose the app and the period',1);return}
  if(t==='other'&&!val('x_title')){say('xMsg','اكتب عنواناً · Write a title',1);$('x_title').focus();return}
  if(!$('x_status').value){say('xMsg','اختر النتيجة · Choose the result',1);$('x_status').focus();return}
  const btn=$('xBtn');btn.disabled=true;say('xMsg','جاري الإرسال… · Sending…');
  try{
    const ref=fs.collection('fin').doc(),fr=await saveFiles(`fin/${ref.id}/files`,xPick.items);
    const doc={t,branch:$('x_branch').value,date:t==='apps'?$('x_to').value:$('x_date').value||bizDate(),at:Date.now(),uid:fbUser.uid,byName:myName(),status:$('x_status').value,note:val('x_note'),files:fr.files};
    if(t==='apps')Object.assign(doc,{app:$('x_app').value,from:$('x_from').value,to:$('x_to').value});
    if(t==='other')doc.title=val('x_title');
    X_NUM.forEach(k=>{const el=$('x_'+k);if(el&&!el.closest('[hidden]')){const v=num(el.value);if(v!=null)doc[k]=v}});
    if(t==='day')doc.diff=calcX();
    const r=await save(ref,doc);
    X_NUM.forEach(k=>{const el=$('x_'+k);if(el)el.value=''});['x_note','x_title'].forEach(i=>$(i).value='');$('x_status').value='';xPick.clear();calcX();
    say('xMsg',r==='queued'||fr.queued?QUEUED:'تم إرسال التقرير ✓ · Report sent');
    scrollTo({top:0,behavior:'smooth'});
  }catch(err){say('xMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- cards ---------- */
/* who may check (accountant), confirm (the manager's signature on a cashier report) and cancel (whoever sent it, until it is checked) */
const canCheck=x=>isMgmt()||isAcc()||(role==='procurement'&&x.t==='buy');
const canConfirm=x=>x.t==='cash'&&(isMgmt()||role==='brmgr'||(['supervisor','head'].includes(role)&&myDept()===x.dept))&&!(fbUser&&x.uid===fbUser.uid&&role==='cashier');
function moneyActions(x){
  const mine=fbUser&&x.uid===fbUser.uid;let h='';
  if(x.void)return '';
  if(x.t==='cash'){
    if(x.mgr)h+=`<div class="reply">✓ أكده المدير · Confirmed by the manager<span data-raw>${x.mgrBy?' — '+esc(x.mgrBy):''}${x.mgrAt?' · '+esc(fmtTime(x.mgrAt)):''}${x.mgrNote?'<br>'+esc(x.mgrNote):''}</span></div>`;
    else if(canConfirm(x))h+=`<div class="resolve"><input data-mgrnote data-keep="mgr" aria-label="ملاحظة المدير · Manager's note" placeholder="ملاحظة المدير (اختياري) · Manager's note (optional)"><button class="btn small" type="button" data-confirm>تأكيد التقرير · Confirm report</button></div>`;
  }
  if(x.chk)h+=`<div class="reply">✓ راجعه المحاسب · Checked by the accountant<span data-raw>${x.chkBy?' — '+esc(x.chkBy):''}${x.chkNote?'<br>'+esc(x.chkNote):''}</span></div>`;
  else if(canCheck(x))h+=`<div class="resolve"><input data-chknote data-keep="chk" aria-label="ملاحظة المراجعة · Check note" placeholder="ملاحظة (اختياري) · Note (optional)"><button class="btn small" type="button" data-chk>تمت المراجعة ✓ · Mark checked</button></div>`;
  if(canCheck(x)&&x.chk)h+='<div><button class="btn ghost small" type="button" data-unchk>إلغاء المراجعة · Undo check</button></div>';
  if(mine&&!x.chk)h+='<div><button class="x" type="button" data-void>إلغاء هذا · Cancel this</button></div>';
  return h;
}
const opsLine=o=>{if(!o)return '';const p=[];
  [['compl','شكاوى','complaints'],['praise','إشادات','compliments'],['cancel','ملغاة','cancelled'],['ret','مرتجعة','returned'],['errors','أخطاء','errors'],['delays','تأخير','delays']].forEach(([k,a,e])=>{if(num(o[k]))p.push(L(`${a}: ${o[k]}`,`${o[k]} ${e}`))});
  return p.join(' · ')};
function cashCard(c){
  const d=c._dept||c.dept,base=`depts/${d}/mfiles`,tags=['<span class="tag">تقرير الكاشير · Cashier report</span>'];
  if(c.shift)tags.push(`<span class="tag">${esc(lab(SHIFTS,c.shift))}</span>`);
  if(num(c.diff))tags.push(`<span class="tag ${c.diff<0?'r':'a'}">الفرق ${esc(sgn(c.diff))} · Difference ${esc(sgn(c.diff))}</span>`);
  if(c.mgr)tags.push('<span class="tag ok">✓ أكده المدير · Confirmed</span>');else tags.push('<span class="tag a">بانتظار تأكيد المدير · Waiting for the manager</span>');
  if(c.chk)tags.push('<span class="tag ok">✓ راجعه المحاسب · Checked</span>');
  if(c.void)tags.push('<span class="tag r">ملغي · Cancelled</span>');
  const net=cashSales(c),M=(ar,en,v)=>v==null||v===''?'':`<span class="nw">${esc(L(ar,en))} <b>${esc(sar(num(v)))}</b></span>`;
  const line=[M('كاش','Cash',c.cash),M('شبكة','Card',c.card),M('تطبيقات','Apps',c.apps),c.orders!=null?`<span class="nw">${esc(L(`${c.orders} طلب`,`${c.orders} orders`))}</span>`:''].filter(Boolean).join(' · ');
  const det=[['الكاش · Cash (A)',c.cash],...PAY.filter(p=>p[0]!=='cash'&&num(c[p[0]])).map(p=>[p[1]+' · '+p[2],c[p[0]]]),['الفعلي · Actual (A+B+C)',c.total],['فودكس · Foodics',c.foodics]].filter(r=>num(r[1])!=null);
  const o=c.ops||{},oText=OPS.filter(x=>!OPS_NUM.has(x[0])&&o[x[0]]).map(x=>[x[1]+' · '+x[2],o[x[0]]]);
  return `<article class="iss money${c.void?' done':''}" data-col="money" data-dept="${esc(d)}" data-id="${esc(c.id||'')}">
    <div class="top">${tags.join('')}${net!=null?`<b class="amt">${esc(sar(net))} SAR</b>`:''}</div>
    <div class="meta">${esc(deptS(d))} · ${esc(c.date)} ${esc(fmtTime(c.at))} · ${esc(c.cashier||c.byName||'')}</div>
    ${line?`<div class="mline" data-raw>${line}</div>`:''}
    ${opsLine(o)?`<div class="mline" data-raw>${esc(opsLine(o))}</div>`:''}
    ${c.note?`<div class="kv1"><span class="lbl">سبب الفرق · Reason for the difference</span><p class="txt">${esc(c.note)}</p></div>`:''}
    ${c.opnotes?`<div class="kv1"><span class="lbl">ملاحظات التشغيل · Operational notes</span><p class="txt">${esc(c.opnotes)}</p></div>`:''}
    ${c.notes?`<p class="txt">${esc(c.notes)}</p>`:''}
    ${filesHTML(c.files,base)}
    <details class="more"><summary>كل المبالغ والعمليات · All amounts and operations</summary><div class="kv">${det.map(r=>`<div><span>${esc(r[0])}</span>${esc(sar(num(r[1])))}</div>`).join('')}${oText.map(r=>`<div><span>${esc(r[0])}</span>${esc(r[1])}</div>`).join('')}</div></details>
    ${moneyActions(c)}</article>`;
}
function buyCard(b){
  const d=b._dept||b.dept,col=b._c||'buys',base=`depts/${d}/${col==='money'?'mfiles':'bfiles'}`,tags=['<span class="tag">مشتريات · Purchase</span>'];
  if(b.for)tags.push(`<span class="tag">${esc(lab(BUY_FOR,b.for))}</span>`);
  if(b.paid)tags.push(`<span class="tag${b.paid==='own'?' a':''}">${esc(lab(PAID,b.paid))}</span>`);
  if(b.chk)tags.push('<span class="tag ok">✓ راجعه المحاسب · Checked</span>');
  if(b.void)tags.push('<span class="tag r">ملغي · Cancelled</span>');
  const items=(b.items||[]).length?`<ul class="items">${b.items.map(i=>`<li data-raw>${esc(i.n)}${i.q?' × '+esc(i.q):''}${i.a!=null?' — '+esc(sar(i.a)):''}</li>`).join('')}</ul>`:b.what?`<p class="txt"><b>${esc(b.what)}</b></p>`:'';
  return `<article class="iss money buy${b.void?' done':''}" data-col="${esc(col)}" data-dept="${esc(d)}" data-id="${esc(b.id||'')}">
    <div class="top">${tags.join('')}<b class="amt">${esc(sar(num(b.amount)))} SAR</b></div>
    <div class="meta">${esc(deptS(d))} · ${esc(b.date)} ${esc(fmtTime(b.at))} · ${esc(b.byName||'')}${b.shop?' · '+esc(b.shop):''}</div>
    ${items}${b.note?`<p class="txt">${esc(b.note)}</p>`:''}
    ${filesHTML(b.files,base)}${moneyActions(b)}</article>`;
}
function penCard(p){
  const d=p._dept||p.dept,cls={deduct:'r',suspend:'r',termination:'r',written:'a'}[p.type]||'';
  const tags=[p.t==='hr'?'<span class="tag">قرار الموارد البشرية · HR decision</span>':'',`<span class="tag ${cls}">${esc(lab(PEN,p.type))}</span>`];
  if(p.type==='deduct'&&num(p.amount))tags.push(`<span class="tag r">${esc(sar(num(p.amount)))} SAR</span>`);
  if(p.type==='suspend'&&num(p.days))tags.push(`<span class="tag r">${esc(String(p.days))} أيام · ${esc(String(p.days))} days</span>`);
  if(p.hr&&p.t!=='hr')tags.push('<span class="tag ok">✓ قررت الموارد البشرية · HR decided</span>');
  const can=(isHR()||isMgmt())&&p.t!=='hr';let act='';
  if(p.hr&&p.t!=='hr')act+=`<div class="reply">✓ قرار الموارد البشرية · HR decision<span data-raw>${p.hrBy?' — '+esc(p.hrBy):''}${p.hrNote?'<br>'+esc(p.hrNote):''}</span></div>${can?'<div><button class="btn ghost small" type="button" data-hrundo>تعديل القرار · Change the decision</button></div>':''}`;
  else if(can)act+='<div class="resolve"><input data-hrnote data-keep="hr" aria-label="قرار الموارد البشرية · HR decision" placeholder="القرار: موافقة، تعديل، رفض… · Decision: approved, changed, refused…"><button class="btn small" type="button" data-hrok>حفظ القرار · Save decision</button></div>';
  else if(!p.hr)act+='<div class="wait">بانتظار قرار الموارد البشرية · Waiting for HR\'s decision</div>';
  return `<article class="iss pen" data-col="staff" data-dept="${esc(d)}" data-id="${esc(p.id||'')}">
    <div class="top">${tags.join('')}</div>
    <div class="meta">${esc(deptS(d))} · ${esc(p.date)} · ${esc(p.byName||'')}</div>
    <h4 class="emp" data-raw>${esc(p.emp||'')}</h4>
    ${p.what?`<p class="txt">${esc(p.what)}</p>`:''}${act}</article>`;
}
function finCard(f){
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
function anyCard(x,mode){return x.t==='inc'?incCard(x,mode||'head'):x.t==='quick'?quickCard(x,mode||'head'):x.t==='rep'?repCard(x):x.t==='cash'?cashCard(x):x.t==='buy'?buyCard(x):x.t==='pen'||x.t==='hr'?penCard(x):''}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-chk],[data-unchk],[data-void],[data-hrok],[data-hrundo],[data-confirm]');
  if(!b||!fs)return;
  const card=b.closest('[data-col]');if(!card)return;
  if(b.matches('[data-void]')&&b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent='اضغط مرة ثانية للتأكيد · Tap again to confirm';setTimeout(()=>{if(b.isConnected){b.dataset.armed='';b.textContent='إلغاء هذا · Cancel this'}},4000);return}
  const ref=fs.doc(`depts/${card.dataset.dept}/${card.dataset.col}/${card.dataset.id}`),v=sel=>{const i=card.querySelector(sel);return i?i.value.trim():''};
  b.disabled=true;
  try{
    if(b.matches('[data-chk]'))await ref.update({chk:true,chkAt:Date.now(),chkBy:myName(),chkNote:v('[data-chknote]')});
    else if(b.matches('[data-unchk]'))await ref.update({chk:false,chkAt:null,chkBy:'',chkNote:''});
    else if(b.matches('[data-confirm]'))await ref.update({mgr:true,mgrAt:Date.now(),mgrBy:myName(),mgrNote:v('[data-mgrnote]')});
    else if(b.matches('[data-void]'))await ref.update({void:true,voidAt:Date.now()});
    else if(b.matches('[data-hrok]')){if(!v('[data-hrnote]')){b.disabled=false;card.querySelector('[data-hrnote]').focus();return}await ref.update({hr:true,hrAt:Date.now(),hrBy:myName(),hrNote:v('[data-hrnote]')})}
    else await ref.update({hr:false,hrAt:null,hrBy:'',hrNote:''});
  }catch(err){b.disabled=false;note(errText(err))}
});

/* ---------- home: the people who send ---------- */
function homeButtons(){
  const B=(href,cls,t,s)=>`<a class="bigbtn ${cls}" href="#${href}"><b>${t}</b><span>${s}</span></a>`,out=[];
  if(cashSendDepts().length)out.push(B('cash',role==='cashier'?'wide':'','التقرير اليومي للكاشير · Cashier daily report','نهاية الوردية: المبيعات والعمليات والملاحظات · End of shift: sales, operations, notes'));
  if(noteWriter()){
    out.push(B('quick','quick'+(role==='cashier'?'':' wide'),'ملاحظة سريعة · Quick note','وقت الزحمة: صورة وصوت الآن، والتفاصيل بعدين · Rush time: photo and voice now, details later'));
    out.push(B('incident','','+ ملاحظة أو مشكلة · Log a note','خطأ، شكوى، صيانة، نقص تدريب… · Mistake, complaint, maintenance, training…'));
  }
  if(drinkSendDepts().length)out.push(B('drink','','مشروب موظف · Staff drink','مشروب واحد لكل موظف في اليوم · One drink per employee a day'));
  if(buySendDepts().length)out.push(B('buy','buy','مشتريات · Purchase','فاتورة: صورة والمجموع بالضبط · A bill: photo and exact total'));
  if(penSendDepts().length)out.push(B('pen','pen','جزاء موظف · Staff penalty','تراه الموارد البشرية والإدارة · HR and management see it'));
  if(repDepts().length)out.push(B('report','alt','تقرير نهاية اليوم · End-of-day report','العمليات والهدر وسلامة الغذاء · Operations, waste and food safety'));
  return out.join('');
}
function renderHome(){
  const d=bizDate(),h=new Date().getHours(),uid=fbUser&&fbUser.uid,nd=noteDepts(),un=unreadCount();
  $('hDept').textContent=role==='execchef'?L('كل المطابخ','All kitchens'):nd.length===1?deptL(nd[0]):L(`${nd.length} أقسام`,`${nd.length} departments`);
  $('hMsg').innerHTML=un?`<a class="msgbar" href="#messages">${esc(L(`رسائل جديدة من الإدارة: ${un}`,un===1?'1 new message from management':`${un} new messages from management`))}</a>`:'';
  const notes=allItems(),cash=allCash().filter(x=>x.date===d&&!x.void),rd=repDepts();
  if(role==='cashier'){
    const own=cash.filter(x=>x.uid===uid);
    $('hStateL').textContent='تقرير ورديتك · Your shift report';
    $('hState').textContent=own.length?'✓ تم الإرسال · Sent':'✗ لم يُرسل بعد · Not sent yet';$('hState').className='state '+(own.length?'ok':'no');
    $('hCount').textContent=L(`تقارير الكاشير في القسم اليوم: ${cash.length}`,cash.length===1?'1 cashier report from your department today':`${cash.length} cashier reports from your department today`);
    $('remind').hidden=true;
  }else if(cashDepts().length&&!rd.length){
    const toConfirm=cash.filter(x=>!x.mgr).length;
    $('hStateL').textContent='تقارير الكاشير اليوم · Cashier reports today';
    $('hState').textContent=cash.length?L(`${cash.length} وصلت`,`${cash.length} received`):'✗ لا يوجد بعد · None yet';$('hState').className='state '+(cash.length?'ok':'no');
    $('hCount').textContent=toConfirm?L(`بانتظار تأكيدك: ${toConfirm}`,`${toConfirm} waiting for your confirmation`):'';
    $('remind').hidden=true;
  }else{
    const sent=rd.filter(dep=>notes.some(x=>x.t==='rep'&&x.dept===dep&&x.date===d));
    $('hStateL').textContent='تقرير نهاية اليوم · End-of-day report';
    $('hState').textContent=rd.length>1?L(`${sent.length} من ${rd.length}`,`${sent.length} of ${rd.length}`):sent.length?'✓ تم الإرسال · Sent':'✗ لم يُرسل بعد · Not sent yet';
    $('hState').className='state '+(sent.length===rd.length&&rd.length?'ok':'no');
    const n=notes.filter(x=>x.t==='inc'&&x.date===d).length;
    $('hCount').textContent=L(`ملاحظات اليوم: ${n}`,n===1?'1 note today':`${n} notes today`);
    $('remind').hidden=!rd.length||sent.length===rd.length||(h>=5&&h<21);
  }
  const quick=notes.filter(x=>x.t==='quick'&&x.uid===uid),open=notes.filter(x=>x.t==='inc'&&x.status!=='done'&&x.uid===uid);
  $('hQuick').innerHTML=(quick.length?'<h3 class="h">ملاحظات لم تكتمل <span class="en">Notes to finish</span></h3>'+quick.map(q=>quickCard(q,'head')).join(''):'')
    +(open.length?'<h3 class="h">مشاكلك المفتوحة: حدّث حالتها عند حلها <span class="en">Your open problems: mark them solved when they are</span></h3>'+open.slice(0,8).map(i=>incCard(i,'head')).join(''):'');
  $('hBig').innerHTML=homeButtons();
  const latest=[...notes.filter(x=>x.t!=='quick'&&!(x.t==='inc'&&x.status!=='done'&&x.uid===uid)),...allCash(),...allBuys(),...allStaff()].sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,8);
  keepTyping('hList',waiting(ready('notes')&&ready('money'),latest.map(x=>anyCard(x)).join(''),'لم يُرسل شيء بعد · Nothing sent yet'));
}

/* ---------- my department, sorted by category ---------- */
let mineCat='all';
const MINE_CATS=[['all','الكل','All'],['notes','الملاحظات والمشاكل','Notes and problems'],['reports','التقارير','Reports'],['buys','المشتريات','Purchases'],['pen','الجزاءات','Penalties'],['drinks','مشروبات الموظفين','Staff drinks']];
function renderMine(){
  const dd=[...new Set([...noteDepts(),...cashDepts()])],box=$('mineDeptBox');
  box.hidden=dd.length<2;
  if($('mineDept').dataset.list!==dd.join()){$('mineDept').innerHTML=opts(DEPT_O.filter(x=>dd.includes(x[0])),'',L('كل الأقسام','All departments'));$('mineDept').dataset.list=dd.join()}
  const dep=$('mineDept').value,inD=x=>!dep||x.dept===dep;
  const has={notes:noteDepts().length>0,reports:true,buys:buyDepts().length>0,pen:staffDepts().length>0,drinks:drinkDepts().length>0};
  const cats=MINE_CATS.filter(c=>c[0]==='all'||has[c[0]]);
  $('mineCats').innerHTML=cats.map(c=>`<button type="button" class="chip" data-mc="${c[0]}" aria-pressed="${c[0]===mineCat}">${c[1]} · ${c[2]}</button>`).join('');
  $('mineTitle').innerHTML=role==='cashier'?'تقاريري وقسمي <span class="en">My reports and department</span>':role==='execchef'?'المطابخ <span class="en">The kitchens</span>':'كل ما أرسله قسمك <span class="en">Everything your department sent</span>';
  $('mineHint').textContent=role==='cashier'?'يراها المشرف ومدير الفرع والمحاسب والإدارة · Your supervisor, the branch manager, the accountant and management see these.'
    :'يراها قسمك ومدير الفرع والإدارة. المال يراه المحاسب، والجزاءات تراها الموارد البشرية · Your department, the branch manager and management see these. The accountant sees the money and HR the penalties.';
  const pick={notes:()=>allItems().filter(x=>x.t==='inc'||x.t==='quick'),reports:()=>[...allItems().filter(x=>x.t==='rep'),...allCash()],buys:allBuys,pen:allStaff,drinks:()=>[]};
  if(mineCat==='drinks'){const l=rows('drinks').filter(inD);$('mList').innerHTML=l.length?`${drinkList(l,0)}`:waiting(ready('drinks'),'','لا يوجد شيء هنا · Nothing here');return}
  const list=(mineCat==='all'?['notes','reports','buys','pen'].filter(k=>has[k]).flatMap(k=>pick[k]()):pick[mineCat]()).filter(inD).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,150);
  keepTyping('mList',waiting(ready('notes'),list.map(x=>anyCard(x)).join(''),'لا يوجد شيء هنا · Nothing here'));
}
$('mineCats').addEventListener('click',e=>{const c=e.target.closest('[data-mc]');if(!c)return;mineCat=c.dataset.mc;renderMine();hydratePhotos();hydrateFiles()});
$('mineDept').addEventListener('change',()=>{renderMine();hydratePhotos();hydrateFiles()});

/* ---------- the daily report: one branch at a time, laid out like the paper form ---------- */
let tBranch='';
const branchScope=()=>isMgmt()?BRANCHES.map(b=>b.id):role==='brmgr'&&myBranch()?uniq([myBranch(),...extraSee().map(d=>deptOf(d).b)]):extraSee().length?uniq([...noteDepts(),...extraSee()].map(d=>deptOf(d).b)):[];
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
    return `<tr class="${cls||''}"><td>${esc(L(ar,en))}</td>${vals.map(v=>`<td class="n">${fmt(v)}</td>`).join('')}${one?'':`<td class="n"><b>${fmt(any?Math.round(tot*100)/100:null)}</b></td>`}</tr>`;
  }).join('');
  return `<div class="dwrap"><table class="dtbl"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}
function opsTable(ops){
  const r=ROWS_OPS.map(([k,ar,en])=>`<tr><td>${esc(L(ar,en))}</td><td${OPS_NUM.has(k)?' class="n"':''} data-raw>${ops[k]==null||ops[k]===''?'—':esc(String(ops[k]))}</td></tr>`).join('');
  return `<div class="dwrap"><table class="dtbl"><thead><tr>${TH('البند','Item')}${TH('اليوم','The day')}</tr></thead><tbody>${r}</tbody></table></div>`;
}
function branchReport(b,d){
  const x=branchData(b,d),br=BRANCHES.find(v=>v.id===b)||{},sales=deptsOfBranch(b).filter(id=>deptOf(id).sales),others=deptsOfBranch(b).filter(id=>!deptOf(id).sales);
  let h=`<div class="dr"><h2>${esc(br.brand||'')} · ${esc(L('التقرير اليومي','Daily report'))}</h2><div class="sub2">${esc(brL(b))} · ${esc(d)}</div>`;
  if(sales.length){
    const co=cashOps(x.cash)[0],legacy=x.reps.find(r=>deptOf(r.dept).sales);
    h+=`<h3>1. ${esc(L('ملخص المبيعات','Sales summary'))}</h3>`+(x.cash.length?salesTable(x.cash):`<p class="muted">${esc(L('لم يُرسل تقرير كاشير بعد','No cashier report yet'))}</p>`);
    h+=`<h3>2. ${esc(L('العمليات والخدمة','Operations and service'))}</h3>`+opsTable(co?co.ops:legacy&&legacy.ops||{});
    const notes=x.cash.flatMap(c=>[c.note&&[c,L('سبب الفرق','Reason for the difference'),c.note],c.opnotes&&[c,L('ملاحظات','Notes'),c.opnotes]].filter(Boolean));
    h+=`<h3>3. ${esc(L('ملاحظات التشغيل','Operational notes'))}</h3>`+(notes.length?notes.map(([c,t,v])=>`<p class="txt"><b data-raw>${esc(c.cashier||c.byName||'')} (${esc(lab(SHIFTS,c.shift))}) — ${esc(t)}:</b> ${esc(v)}</p>`).join(''):'<p class="muted">—</p>');
    h+=`<div class="signs">${x.cash.map(c=>`<div><b>${esc(L('الكاشير','Cashier'))}:</b> <span data-raw>${esc(c.cashier||c.byName||'')} · ${esc(fmtTime(c.at))}</span><br><b>${esc(L('المدير','Manager'))}:</b> <span data-raw>${c.mgr?'✓ '+esc(c.mgrBy||'')+' · '+esc(fmtTime(c.mgrAt)):esc(L('لم يؤكد بعد','not confirmed yet'))}</span></div>`).join('')}</div>`;
  }
  others.forEach(id=>{
    const r=x.reps.find(v=>v.dept===id),o=r&&r.ops||{},fsx=r&&r.fs;
    h+=`<h3>${esc(deptS(id))}</h3>`;
    if(!r){h+=`<p class="muted">${esc(L('لم يُرسل تقرير نهاية اليوم','No end-of-day report'))}</p>`;return}
    const kv=[[L('أُرسل','Sent'),fmtTime(r.at)+' · '+(r.byName||'')],...OPS.filter(k=>o[k[0]]!=null&&o[k[0]]!=='').map(k=>[L(k[1],k[2]),o[k[0]]]),
      r.low&&[L('قارب على النفاد','Running low'),r.low],r.train&&[L('احتياج تدريب','Training needs'),r.train],r.notes&&[L('ملاحظات','Notes'),r.notes]].filter(Boolean);
    h+=`<div class="dwrap"><table class="dtbl"><tbody>${kv.map(([a,v])=>`<tr><td>${esc(a)}</td><td data-raw>${esc(String(v))}</td></tr>`).join('')}</tbody></table></div>`;
    if(fsx)h+=`<p class="mline">${FS_CHECKS.map(c=>`<span class="nw">${fsx[c[0]]?'✓':'✗'} ${esc(L(c[1],c[2]))}</span>`).join(' · ')}</p>`;
    if((r.waste||[]).length)h+=`<p class="mline"><b>${esc(L('الهدر','Waste'))}:</b> <span data-raw>${esc(r.waste.map(w=>`${w.item} ${w.qty??''} ${w.unit||''}${w.value!=null?' ('+sar(w.value)+' SAR)':''}`).join(' · '))}</span></p>`;
  });
  const incRows=[...x.quick,...x.inc].sort((a,c)=>(a.at||0)-(c.at||0));
  h+=`<h3>${esc(L(`الملاحظات والمشاكل (${incRows.length})`,`Notes and problems (${incRows.length})`))}</h3>`;
  /* notes and purchases as short lines: easy to read on a phone and on paper */
  const ST=i=>i.t==='quick'?['wait',L('بانتظار التفاصيل','Details to come')]:i.status==='done'?['ok',L('تم الحل','Solved')]:['open',L('مفتوحة','Open')];
  h+=incRows.length?`<div class="rlist">${incRows.map(i=>{const st=ST(i);return `<div class="rl"><div class="rlh"><span>${esc(fmtTime(i.at))} · ${esc(deptS(i.dept))} · <b>${esc(i.t==='quick'?L('ملاحظة سريعة','Quick note'):lab(KINDS,i.kind))}</b>${i.allergy?' ⚠':''}</span><span class="st ${st[0]}">${esc(st[1])}</span></div>
    <div class="rlb" data-raw>${esc([i.item,i.detail||i.memo].filter(Boolean).join(' — ').slice(0,220))}${i.value!=null&&i.value!==''?` <span class="nw">(${esc(sar(i.value))} SAR)</span>`:''}</div>${i.status==='done'&&i.solution?`<div class="rls" data-raw>✓ ${esc(i.solution)}</div>`:''}</div>`}).join('')}</div>`:'<p class="muted">—</p>';
  h+=`<h3>${esc(L(`المشتريات: ${x.buys.length} فاتورة · ${sar(sum(x.buys,v=>v.amount))} ريال`,`Purchases: ${x.buys.length===1?'1 bill':x.buys.length+' bills'} · ${sar(sum(x.buys,v=>v.amount))} SAR`))}</h3>`;
  if(x.buys.length)h+=`<div class="rlist">${x.buys.map(v=>`<div class="rl"><div class="rlh"><span>${esc(deptS(v.dept))} · <b>${esc(lab(BUY_FOR,v.for))}</b> · ${esc(lab(PAID,v.paid))}</span><b class="amt">${money(v.amount)}</b></div>
    <div class="rlb" data-raw>${esc(v.what||'')}${v.shop?' · '+esc(v.shop):''}</div></div>`).join('')}</div>`;
  if(x.drinks.length)h+=`<h3>${esc(L(`مشروبات الموظفين: ${x.drinks.length} · ${sar(sum(x.drinks,v=>v.price))} ريال`,`Staff drinks: ${x.drinks.length} · ${sar(sum(x.drinks,v=>v.price))} SAR`))}</h3>${drinkList(x.drinks,0)}`;
  if(x.staff.length)h+=`<h3>${esc(L(`الجزاءات والقرارات: ${x.staff.length}`,`Penalties and decisions: ${x.staff.length}`))}</h3><div class="dwrap"><table class="dtbl"><tbody>${x.staff.map(p=>`<tr><td data-raw>${esc(p.emp)}</td><td>${esc(lab(PEN,p.type))}</td><td data-raw>${esc(p.what||'')}</td></tr>`).join('')}</tbody></table></div>`;
  return h+'</div>';
}
function branchCards(bs,d){
  return `<div class="bcards">${bs.map(b=>{
    const x=branchData(b,d),sd=x.cash.length,fo=sum(x.cash,c=>cashSales(c)),diff=sum(x.cash,c=>c.diff),ord=sum(x.cash,c=>c.orders),conf=x.cash.filter(c=>c.mgr).length;
    const others=deptsOfBranch(b).filter(id=>!deptOf(id).sales),sent=others.filter(id=>x.reps.some(r=>r.dept===id)).length,hasSales=deptsOfBranch(b).some(id=>deptOf(id).sales);
    const open=x.inc.filter(i=>i.status!=='done').length+x.quick.length;
    const R=(a,v)=>`<div class="row2"><span>${esc(a)}</span><b>${v}</b></div>`;
    return `<button type="button" class="bcard" data-br="${esc(b)}"><h3>${esc(brL(b))}</h3>
      ${hasSales?R(L('المبيعات (فودكس)','Sales (Foodics)'),sd?esc(sar(fo)):'—')+R(L('الطلبات','Orders'),sd?esc(String(ord)):'—')+R(L('الفرق','Difference'),sd?`<span class="${diff<0?'neg':diff>0?'pos':''}">${esc(sgn(diff))}</span>`:'—')
        +R(L('تقارير الكاشير','Cashier reports'),esc(sd?L(`${sd} (أكد المدير ${conf})`,`${sd} (${conf} confirmed)`):L('لا يوجد بعد','none yet'))):''}
      ${others.length?R(L('تقارير نهاية اليوم','End-of-day reports'),esc(`${sent} / ${others.length}`)):''}
      ${R(L('مشاكل مفتوحة','Open problems'),esc(String(open)))}
      ${R(L('المشتريات','Purchases'),esc(x.buys.length?`${x.buys.length} · ${sar(sum(x.buys,v=>v.amount))}`:'—'))}
    </button>`}).join('')}</div>`;
}
function renderToday(){
  const bs=branchScope();if(bs.length===1)tBranch=bs[0];if(tBranch&&!bs.includes(tBranch))tBranch='';
  const d=$('tDate').value||bizDate();if(!$('tDate').value)$('tDate').value=d;
  needFrom(d);$('tOld').hidden=!(d<liveFrom()&&olderBusy());
  $('tBranches').innerHTML=bs.length>1?[['','كل الفروع','All branches'],...bs.map(b=>[b,(BRANCHES.find(x=>x.id===b)||{}).ar,(BRANCHES.find(x=>x.id===b)||{}).en])].map(c=>`<button type="button" class="chip" data-br="${c[0]}" aria-pressed="${c[0]===tBranch}">${esc(c[1])} · ${esc(c[2])}</button>`).join(''):'';
  $('tPrint').hidden=!tBranch;
  if(tBranch){$('tBody').innerHTML=branchReport(tBranch,d);return}
  const urgent=allItems().filter(i=>i.t==='inc'&&i.status!=='done'&&isUrgent(i)).sort(sortInc);
  keepTyping('tBody',branchCards(bs,d)+(urgent.length?`<h3 class="h">عاجلة ومفتوحة <span class="en">Urgent and open</span></h3>`+urgent.map(i=>incCard(i,'mgmt')).join(''):''));
}
document.addEventListener('click',e=>{const c=e.target.closest('#v-today [data-br]');if(!c)return;tBranch=c.dataset.br;renderToday();scrollTo({top:0})});
$('tDate').addEventListener('change',()=>{renderToday();hydratePhotos()});
$('tPrint').onclick=()=>{try{window.print()}catch(err){note('الطباعة غير متاحة هنا · Printing isn\'t available here')}};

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
const finBranches=()=>isMgmt()||isAcc()?BRANCHES.map(b=>b.id):role==='brmgr'&&myBranch()?[myBranch()]:[];
['fType','fOnly'].forEach(i=>$(i).addEventListener('change',()=>renderFinance()));
document.addEventListener('click',e=>{const c=e.target.closest('#fBranches [data-fb]');if(!c)return;fBranch=c.dataset.fb;renderFinance()});
function renderFinance(){
  const bs=finBranches();if(bs.length===1)fBranch=bs[0];if(fBranch&&!bs.includes(fBranch))fBranch='';
  const from=$('fFrom').value,to=$('fTo').value,ty=$('fType').value,only=$('fOnly').checked;needFrom(from);
  $('fWin').hidden=!olderBusy();
  $('fBranches').innerHTML=bs.length>1?[['','كل الفروع','All branches'],...bs.map(b=>{const x=BRANCHES.find(v=>v.id===b);return [b,x.ar,x.en]})].map(c=>`<button type="button" class="chip" data-fb="${c[0]}" aria-pressed="${c[0]===fBranch}">${esc(c[1])} · ${esc(c[2])}</button>`).join(''):'';
  const inB=x=>x.date>=from&&x.date<=to&&(fBranch?deptOf(x.dept).b===fBranch:bs.includes(deptOf(x.dept).b));
  const cash=allCash().filter(x=>inB(x)&&!x.void),buys=allBuys().filter(x=>inB(x)&&!x.void);
  const S=k=>sum(cash,c=>c[k]),sales=sum(cash,cashSales),diff=sum(cash,c=>c.diff),short=cash.reduce((t,c)=>t+Math.min(0,num(c.diff)||0),0),purch=sum(buys,b=>b.amount),ord=sum(cash,c=>c.orders);
  const open=[...cash,...buys].filter(x=>!x.chk).length;
  $('fFigs').innerHTML=fig(sar(sales),'صافي المبيعات (فودكس) · Net sales (Foodics)',`تقارير الكاشير: ${cash.length} · ${cash.length} cashier reports`)
    +fig(sar(S('total')),'الفعلي (أ+ب+ج) · Actual (A+B+C)',`كاش ${sar(S('cash'))}، شبكة ${sar(S('card'))}، تطبيقات ${sar(S('apps'))} · Cash ${sar(S('cash'))}, card ${sar(S('card'))}, apps ${sar(S('apps'))}`)
    +fig(sar(diff),'الفرق عن فودكس · Difference vs Foodics',short<0?`عجز ${sar(short)} · ${sar(short)} short`:'',short<0?'bad':diff?'warn':'good')
    +fig(String(ord),'الطلبات (فودكس) · Orders (Foodics)',ord?`متوسط الفاتورة ${sar(sales/ord)} · Average check ${sar(sales/ord)}`:'')
    +fig(sar(purch),'المشتريات (ريال) · Purchases (SAR)',`فواتير: ${buys.length} · ${buys.length} bills`,purch?'warn':'')
    +fig(String(open),'بانتظار المراجعة · Not checked yet','',open?'warn':'good');
  /* all branches: one row per branch; one branch: one row per day */
  const keyOf=x=>fBranch?x.date:deptOf(x.dept).b,R=new Map();
  const row=k=>{let r=R.get(k);if(!r){r={k,n:0,cash:0,card:0,apps:0,total:0,foodics:0,diff:0,orders:0,buy:0,nb:0};R.set(k,r)}return r};
  cash.forEach(c=>{const r=row(keyOf(c));r.n++;r.cash+=num(c.cash)||0;r.card+=num(c.card)||0;r.apps+=num(c.apps)||0;r.total+=num(c.total)||0;r.foodics+=cashSales(c)||0;r.diff+=num(c.diff)||0;r.orders+=num(c.orders)||0});
  buys.forEach(b=>{const r=row(keyOf(b));r.buy+=num(b.amount)||0;r.nb++});
  const list=[...R.values()].sort((a,b)=>fBranch?(a.k<b.k?1:-1):bs.indexOf(a.k)-bs.indexOf(b.k));
  const T=list.reduce((t,r)=>{['n','cash','card','apps','total','foodics','diff','orders','buy','nb'].forEach(k=>t[k]+=r[k]);return t},{n:0,cash:0,card:0,apps:0,total:0,foodics:0,diff:0,orders:0,buy:0,nb:0});
  const cell=(r,k)=>k==='buy'?(r.nb?sar(r.buy):'—'):r.n?sar(r[k]):'—';
  const nums=r=>`<td class="n w">${r.n||'—'}</td><td class="n w">${cell(r,'cash')}</td><td class="n w">${cell(r,'card')}</td><td class="n w">${cell(r,'apps')}</td><td class="n w">${cell(r,'total')}</td><td class="n">${cell(r,'foodics')}</td><td class="n ${r.diff<0?'neg':r.diff>0?'pos':''}">${r.n?esc(sgn(r.diff)):'—'}</td><td class="n w">${r.n?r.orders:'—'}</td><td class="n">${cell(r,'buy')}</td>`;
  $('fTableH').innerHTML=fBranch?`${esc(brL(fBranch))}: حسب اليوم <span class="en">by day</span>`:'حسب الفرع <span class="en">By branch</span>';
  $('fTable').innerHTML=list.length?`<table class="tbl"><thead><tr><th>${fBranch?'التاريخ · Date':'الفرع · Branch'}</th><th class="w">ورديات · Shifts</th><th class="w">كاش · Cash</th><th class="w">شبكة · Card</th><th class="w">تطبيقات · Apps</th><th class="w">الفعلي · Actual</th><th>فودكس · Foodics</th><th>الفرق · Diff.</th><th class="w">الطلبات · Orders</th><th>مشتريات · Purchases</th></tr></thead>
    <tbody>${list.map(r=>`<tr><td>${fBranch?`<span class="w">${esc(r.k)}</span><span class="p">${esc(r.k.slice(5))}</span>`:`<button type="button" class="linkbtn" data-fb="${esc(r.k)}">${esc(brL(r.k))}</button>`}</td>${nums(r)}</tr>`).join('')}</tbody>
    <tfoot><tr><td>${esc(L('المجموع','Total'))}</td>${nums(T)}</tr></tfoot></table>`:'<p class="muted">لا توجد بيانات في هذه الفترة · No data in this period</p>';
  $('fNewRep').hidden=!(isAcc()||role==='owner');
  const reps=readsFin()?rows('fin').filter(f=>f.date>=from&&f.date<=to&&(!fBranch||f.branch===fBranch)):[];
  $('fRep').innerHTML=readsFin()?waiting(ready('fin'),reps.map(finCard).join(''),'لا توجد تقارير في هذه الفترة · No reports in this period'):'';
  $('fRepH').hidden=!readsFin();
  let todo=[...allCash().filter(inB),...allBuys().filter(inB)].filter(x=>!ty||x.t===ty).sort((a,b)=>(b.at||0)-(a.at||0));if(only)todo=todo.filter(x=>!x.chk&&!x.void);
  keepTyping('fList',waiting(ready('money')&&ready('buys'),todo.map(x=>x.t==='cash'?cashCard(x):buyCard(x)).join(''),only?'لا يوجد شيء بانتظار المراجعة ✓ · Nothing waiting to be checked':'لا يوجد شيء هنا · Nothing here'));
}
$('fCsv').onclick=()=>{
  const from=$('fFrom').value,to=$('fTo').value,bs=finBranches(),inB=x=>x.date>=from&&x.date<=to&&(fBranch?deptOf(x.dept).b===fBranch:bs.includes(deptOf(x.dept).b));
  const list=[...allCash(),...allBuys()].filter(inB).sort((a,b)=>a.at-b.at);
  csvDownload(`kenzo-qaf-finance-${fBranch||'all'}-${from}-to-${to}.csv`,['Date','Time','Branch','Department','Type','By','Cashier','Shift','Cash (A)','Mada','Visa','Mastercard','Card (B)','Kenzo App','HungerStation','Jahez','ToYou','Keeta','The Chefz','Apps (C)','Actual (A+B+C)','Foodics','Difference','Reason','Orders','Bought for','Items','Shop','Amount (SAR)','Paid with','Notes','Confirmed by manager','Checked','Checked by','Cancelled'],
    list.map(x=>[x.date,fmtTime(x.at),BRANCHES.find(b=>b.id===deptOf(x.dept).b)?.en,dname(x.dept),x.t==='cash'?'Cashier report':'Purchase',x.byName,x.cashier,x.shift?lab(SHIFTS,x.shift):'',x.cash,x.mada,x.visa,x.mc,x.card,x.kapp,x.hunger,x.jahez,x.toyou,x.keeta,x.chefz,x.apps,x.total,x.foodics,x.diff,x.note,x.orders,
      x.for?lab(BUY_FOR,x.for):'',x.what,x.shop,x.amount,x.paid?lab(PAID,x.paid):'',x.t==='cash'?[x.opnotes,x.notes].filter(Boolean).join(' | '):x.note,x.mgr?(x.mgrBy||'Yes'):'',x.chk?'Yes':'',x.chkBy,x.void?'Yes':'']));
};

/* ---------- purchases and bills: count and total per day and department ---------- */
['bBranch','bDeptF','bForF'].forEach(i=>$(i).addEventListener('change',()=>renderBuys()));
const buyFilter=()=>{const from=$('bFrom').value,to=$('bTo').value,br=$('bBranch').value,dp=$('bDeptF').value,fo=$('bForF').value;
  return x=>x.date>=from&&x.date<=to&&(!br||deptOf(x.dept).b===br)&&(!dp||x.dept===dp)&&(!fo||x.for===fo)};
function renderBuys(){
  needFrom($('bFrom').value);
  const list=allBuys().filter(buyFilter()),live=list.filter(x=>!x.void);
  const own=live.filter(x=>x.paid==='own'),open=live.filter(x=>!x.chk).length;
  $('bFigs').innerHTML=fig(String(live.length),'الفواتير · Bills','')
    +fig(sar(sum(live,x=>x.amount)),'المجموع (ريال) · Total (SAR)','')
    +fig(sar(sum(own,x=>x.amount)),'دفعها الموظفون، للتعويض · Paid by staff, to pay back',`${own.length} فواتير · ${own.length} bills`,own.length?'warn':'')
    +fig(String(open),'بانتظار المراجعة · Not checked yet','',open?'warn':'good');
  const R=new Map();live.forEach(x=>{const k=x.date+'|'+x.dept;let r=R.get(k);if(!r){r={date:x.date,dept:x.dept,n:0,t:0};R.set(k,r)}r.n++;r.t+=num(x.amount)||0});
  const rs=[...R.values()].sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:ALL_DEPTS.indexOf(a.dept)-ALL_DEPTS.indexOf(b.dept));
  $('bTable').innerHTML=rs.length?`<table class="tbl sm"><thead><tr><th>التاريخ · Date</th><th>القسم · Department</th><th>الفواتير · Bills</th><th>المجموع · Total</th></tr></thead><tbody>${rs.map(r=>`<tr><td><span class="w">${esc(r.date)}</span><span class="p">${esc(r.date.slice(5))}</span></td><td>${esc(deptS(r.dept))}</td><td class="n">${r.n}</td><td class="n">${esc(sar(r.t))}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">${esc(L('المجموع','Total'))}</td><td class="n">${live.length}</td><td class="n">${esc(sar(sum(live,x=>x.amount)))}</td></tr></tfoot></table>`:'<p class="muted">لا توجد فواتير في هذه الفترة · No bills in this period</p>';
  keepTyping('bList',waiting(ready('buys'),list.map(buyCard).join(''),'لا يوجد شيء هنا · Nothing here'));
}
$('bCsv').onclick=()=>{
  const list=allBuys().filter(buyFilter()).sort((a,b)=>a.at-b.at);
  csvDownload(`kenzo-qaf-purchases-${$('bFrom').value}-to-${$('bTo').value}.csv`,['Date','Time','Branch','Department','By','Bought for','Items','Shop','Amount (SAR)','Paid with','Note','Checked','Checked by','Cancelled'],
    list.map(x=>[x.date,fmtTime(x.at),BRANCHES.find(b=>b.id===deptOf(x.dept).b)?.en,dname(x.dept),x.byName,lab(BUY_FOR,x.for),(x.items||[]).length?x.items.map(i=>`${i.n}${i.q?' x'+i.q:''}${i.a!=null?' '+i.a:''}`).join(' | '):x.what,x.shop,x.amount,lab(PAID,x.paid),x.note,x.chk?'Yes':'',x.chkBy,x.void?'Yes':'']));
};

/* ---------- staff drinks: today, the week, the month ---------- */
function renderDrinks(){
  const from=$('dFrom').value,to=$('dTo').value;needFrom(from);
  $('dLog').hidden=!drinkSendDepts().length;
  const list=rows('drinks').filter(x=>x.date>=from&&x.date<=to),emps=new Map();
  list.forEach(x=>{const k=norm(x.emp);let r=emps.get(k);if(!r){r={emp:String(x.emp).trim(),n:0,v:0,days:new Map()};emps.set(k,r)}r.n++;r.v+=num(x.price)||0;r.days.set(x.date,(r.days.get(x.date)||0)+1)});
  const E=[...emps.values()].map(r=>Object.assign(r,{extra:[...r.days.values()].filter(n=>n>1).length})).sort((a,b)=>b.v-a.v);
  const extra=E.reduce((t,r)=>t+r.extra,0);
  $('dFigs').innerHTML=fig(String(list.length),'المشروبات · Drinks','')+fig(sar(sum(list,x=>x.price)),'القيمة (ريال) · Value (SAR)','')
    +fig(String(E.length),'الموظفون · Employees','')+fig(String(extra),'أيام بأكثر من مشروب · Days with more than one drink','',extra?'bad':'good');
  $('dTable').innerHTML=E.length?`<table class="tbl sm"><thead><tr><th>الموظف · Employee</th><th>المشروبات · Drinks</th><th>القيمة · Value</th><th>أيام بأكثر من مشروب · Days over one</th></tr></thead><tbody>${E.map(r=>`<tr><td data-raw>${esc(r.emp)}</td><td class="n">${r.n}</td><td class="n">${esc(sar(r.v))}</td><td class="n ${r.extra?'neg':''}">${r.extra||'—'}</td></tr>`).join('')}</tbody><tfoot><tr><td>${esc(L('المجموع','Total'))}</td><td class="n">${list.length}</td><td class="n">${esc(sar(sum(list,x=>x.price)))}</td><td class="n">${extra||'—'}</td></tr></tfoot></table>`:'<p class="muted">لا توجد مشروبات في هذه الفترة · No drinks in this period</p>';
  $('dList').innerHTML=list.length?`${drinkList(list,0)}`:waiting(ready('drinks'),'','لا يوجد شيء هنا · Nothing here');
}
$('dCsv').onclick=()=>{
  const from=$('dFrom').value,to=$('dTo').value,list=rows('drinks').filter(x=>x.date>=from&&x.date<=to).sort((a,b)=>a.at-b.at);
  csvDownload(`qaf-staff-drinks-${from}-to-${to}.csv`,['Date','Time','Employee','Drink','Price (SAR)','Second drink that day','Logged by'],list.map(x=>[x.date,fmtTime(x.at),x.emp,x.drink,x.price,x.extra?'Yes':'',x.byName]));
};

/* ---------- spreadsheets ---------- */
function csvDownload(name,head,rows){
  const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  csvText(name,'\ufeff'+[head.map(q).join(','),...rows.map(r=>r.map(q).join(','))].join('\r\n'));
}
function csvText(name,text){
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
  $('pFigs').innerHTML=fig(String(list.length),'الجزاءات · Penalties','')
    +fig(String(cnt('verbal')+cnt('written')),'تنبيهات وإنذارات · Warnings',`كتابي: ${cnt('written')} · Written: ${cnt('written')}`)
    +fig(sar(ded),'الخصومات (ريال) · Deductions (SAR)',`عدد: ${cnt('deduct')} · Count: ${cnt('deduct')}`,ded?'warn':'')
    +fig(String(days),'أيام الإيقاف · Suspension days','')
    +fig(String(open),'بانتظار قرار الموارد البشرية · Waiting for HR','',open?'warn':'good');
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

/* ---------- messages from the main user ---------- */
const mSel=new Set();
const GROUPS=[['all','الكل','Everyone',()=>true],['mgmt','الإدارة','Management',u=>['ceo','opsmgr'].includes(u.role)],['brmgr','مديرو الفروع','Branch managers',u=>u.role==='brmgr'],
  ['chefs','الطهاة','Chefs',u=>['execchef','headchef'].includes(u.role)],['head','رؤساء الأقسام والمشرفون','Heads and supervisors',u=>['head','supervisor'].includes(u.role)],['cashier','الكاشير','Cashiers',u=>u.role==='cashier'],
  ['office','المحاسب والمشتريات والموارد البشرية','Accountant, procurement, HR',u=>['accountant','procurement','hr'].includes(u.role)]];
const ROLE_ORDER=['ceo','opsmgr','brmgr','execchef','headchef','supervisor','head','cashier','accountant','procurement','hr'];
const msgPeople=()=>Object.entries(users).filter(([id,u])=>id!==(fbUser&&fbUser.uid)&&ROLE_ORDER.includes(u.role))
  .sort((a,b)=>ROLE_ORDER.indexOf(a[1].role)-ROLE_ORDER.indexOf(b[1].role)||DEPTS.findIndex(d=>d.id===a[1].dept)-DEPTS.findIndex(d=>d.id===b[1].dept)||String(a[1].name||'').localeCompare(String(b[1].name||'')));
const roleText=u=>{const r=ROLE_L[u.role]||[u.role,u.role];return L(r[0],r[1])+(u.dept?' — '+deptS(u.dept):u.branch?' — '+brL(u.branch):'')};
function renderCompose(){
  const ppl=msgPeople();
  [...mSel].forEach(id=>{if(!users[id])mSel.delete(id)});
  $('m_groups').innerHTML=GROUPS.filter(g=>g[0]==='all'?ppl.length:ppl.some(([,u])=>g[3](u))).map(g=>`<button type="button" class="chip" data-grp="${g[0]}">${g[1]} · ${g[2]}</button>`).join('')+(mSel.size?'<button type="button" class="chip" data-grp="none">مسح · Clear</button>':'');
  $('m_people').innerHTML=ppl.length?ppl.map(([id,u])=>`<label class="pick" data-raw><input type="checkbox" value="${esc(id)}"${mSel.has(id)?' checked':''}><span><b>${esc(u.name||u.email||'')}</b><small>${esc(roleText(u))}</small></span></label>`).join('')
    :`<div class="empty" data-raw>${esc(L('لا يوجد أحد في الفريق بعد','Nobody in the team yet'))}</div>`;
  $('m_count').textContent=L(`المختارون: ${mSel.size}`,`${mSel.size} chosen`);
}
$('m_groups').addEventListener('click',e=>{const c=e.target.closest('[data-grp]');if(!c)return;const g=GROUPS.find(x=>x[0]===c.dataset.grp);
  if(c.dataset.grp==='none')mSel.clear();else msgPeople().forEach(([id,u])=>{if(g[3](u))mSel.add(id)});renderCompose()});
$('m_people').addEventListener('change',e=>{const i=e.target.closest('input');if(!i)return;if(i.checked)mSel.add(i.value);else mSel.delete(i.value);$('m_count').textContent=L(`المختارون: ${mSel.size}`,`${mSel.size} chosen`)});
$('fm').addEventListener('submit',async e=>{
  e.preventDefault();
  if(role!=='owner'||!fs)return;
  if(mRec.busy()){say('mMsg','أوقف التسجيل أولاً · Stop the recording first',1);return}
  const to=[...mSel].filter(id=>users[id]);
  if(!to.length){say('mMsg','اختر من ترسل له · Choose who to send it to',1);return}
  if(!val('m_text')&&!mPick.items.length&&!mRec.clips.length){say('mMsg','اكتب رسالة أو أرفق ملفاً · Write a message or attach a file',1);return}
  const btn=$('mBtn');btn.disabled=true;say('mMsg','جاري الإرسال… · Sending…');
  try{
    const ref=fs.collection('messages').doc(),base=`messages/${ref.id}/files`;
    const fr=await saveFiles(base,mPick.items);
    for(const c of mRec.clips){try{const f=fs.collection(base).doc();if(await save(f,{data:c.data,kind:'audio',name:'voice',secs:c.secs,uid:fbUser.uid,at:Date.now()})==='queued')fr.queued=true;fr.files.push({id:f.id,kind:'audio',name:'voice',secs:c.secs});fileCache[base+'/'+f.id]=c.data}catch(err){fr.lost++}}
    const toNames={},at=Date.now(),text=val('m_text');to.forEach(id=>{toNames[id]=users[id].name||users[id].email||''});
    /* the message for the main user, and a copy in each person's inbox */
    const b=fs.batch();
    b.set(ref,{from:fbUser.uid,fromName:myName(),to,toNames,text,files:fr.files,at,readBy:{},pushed:false});
    to.forEach(id=>b.set(fs.doc(`users/${id}/inbox/${ref.id}`),{mid:ref.id,from:fbUser.uid,fromName:myName(),text,files:fr.files,at,read:false,readAt:null}));
    const r=await commit(b);
    $('m_text').value='';mPick.clear();mRec.clear();mSel.clear();renderCompose();
    say('mMsg',r==='queued'||fr.queued?QUEUED:fr.lost||fr.big?'أُرسلت الرسالة بدون بعض المرفقات · Sent without some attachments':'تم إرسال الرسالة ✓ · Message sent',!!(fr.lost||fr.big));
  }catch(err){say('mMsg',errText(err),1)}finally{btn.disabled=false}
});
function commit(b){
  const p=b.commit();p.catch(err=>{if(err&&err.code==='permission-denied')note(errText(err))});
  return Promise.race([p.then(()=>'ok'),new Promise(r=>setTimeout(()=>r('queued'),6000))]);
}
function msgCard(m,mode){
  const base=`messages/${mode==='sent'?m.id:m.mid}/files`,ids=m.to||[],read=ids.filter(id=>m.readBy&&m.readBy[id]);
  const unread=mode==='in'&&!m.read;
  const head=mode==='sent'?`<div class="meta">${esc(L('إلى','To'))}: ${esc(ids.map(id=>(m.toNames&&m.toNames[id])||'—').join('، '))}</div>`
    :`<div class="meta">${esc(m.fromName||'')} · ${esc(fmtDay(m.at))}</div>`;
  const st=mode==='sent'?`<div class="top"><span class="tag ${read.length===ids.length?'ok':'a'}">قرأها ${read.length} من ${ids.length} · Read by ${read.length} of ${ids.length}</span><span class="meta">${esc(fmtDay(m.at))}</span></div>${read.length?`<div class="meta">✓ ${esc(read.map(id=>(m.toNames&&m.toNames[id])||'').join('، '))}</div>`:''}`:'';
  return `<article class="iss msgc${unread?' unread':''}" data-mid="${esc(m.id)}">${mode==='in'&&unread?'<div class="top"><span class="tag r">جديدة · New</span></div>':''}${head}${m.text?`<p class="txt">${esc(m.text)}</p>`:''}${filesHTML(m.files,base)}${st}</article>`;
}
let marking=false;
async function markRead(){
  if(marking||!fbUser||document.hidden||current!=='messages'||role==='owner')return;
  const un=msgs.filter(m=>!m.read);if(!un.length)return;
  marking=true;
  try{for(const m of un){const t=Date.now();
    try{await fs.doc(`users/${fbUser.uid}/inbox/${m.id}`).update({read:true,readAt:t})}catch(err){continue}
    /* the read receipt the main user sees */
    fs.doc('messages/'+m.mid).update({['readBy.'+fbUser.uid]:t}).catch(()=>{})}}finally{marking=false}
}
function renderMessages(){
  const owner=role==='owner';
  $('mCompose').hidden=!owner;
  if(owner)renderCompose();
  $('msgTitle').innerHTML=owner?'الرسائل المرسلة <span class="en">Sent messages</span>':'رسائل من الإدارة <span class="en">Messages from management</span>';
  $('msgList').innerHTML=waiting(msgReady,msgs.map(m=>msgCard(m,owner?'sent':'in')).join(''),owner?'لم ترسل أي رسالة بعد · No messages sent yet':'لا توجد رسائل · No messages');
  if(!owner)setTimeout(markRead,1500);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)markRead()});

/* the whole page once; the observer above handles everything drawn later */
langify(document.body);setLang(LANG);

/* ---------- drafts ---------- */
const FIELD_SEL=['fi','fr','fc','fb','fp'].map(f=>`#${f} input,#${f} select,#${f} textarea`).join(',');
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
  try{localStorage.removeItem('kq-draft')}catch(err){}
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
function saveDraft(){clearTimeout(sdT);sdT=setTimeout(()=>{try{localStorage.setItem('kq-draft',JSON.stringify(snap()))}catch(err){}},400)}
document.addEventListener('input',e=>{if(e.target.closest('#fi,#fr,#fc,#fb,#fp'))saveDraft()});
try{restore(JSON.parse(localStorage.getItem('kq-draft')||'null'))}catch(err){}
/* fill a department list with the departments allowed for this person; lock it when there is only one */
function scopeSelect(id,list){
  const el=$(id),cur=el.value;let keep='';try{keep=localStorage.getItem('kq-dept')||''}catch(err){}
  const want=list.includes(cur)?cur:list.includes(keep)?keep:list[0]||'';
  const html=opts(DEPT_O.filter(d=>list.includes(d[0])),want);
  if(el.dataset.list!==list.join()){el.innerHTML=html;el.dataset.list=list.join()}
  el.value=want;el.disabled=list.length<2;
  const box=el.closest('div');if(box)box.hidden=list.length<2&&!!list.length;
}
function setFormDefaults(){
  const d=bizDate();
  if(!editing&&(!$('i_date').value||$('i_date').value<addDays(d,-1)))$('i_date').value=d;
  if(!$('r_date').value||$('r_date').value<addDays(d,-1))$('r_date').value=d;
  scopeSelect('i_dept',noteDepts());scopeSelect('r_dept',repDepts());scopeSelect('q_dept',noteDepts());
  if(editing){$('i_dept').value=editing.dept;$('i_dept').disabled=true}
  drawKinds($('i_dept').value);toggleSales();
}
['i_dept','r_dept','q_dept'].forEach(id=>$(id).addEventListener('change',e=>{try{localStorage.setItem('kq-dept',e.target.value)}catch(err){}if(id==='i_dept')drawKinds(e.target.value);if(id==='r_dept')toggleSales()}));

/* ---------- send a note ---------- */
$('fi').addEventListener('submit',async e=>{
  e.preventDefault();
  const k=kindVal();
  if(!k){say('iMsg','اختر ماذا حدث · Choose what happened',1);return}
  if(!val('i_detail')&&!val('i_item')){say('iMsg','اكتب ما حدث · Describe what happened',1);$('i_detail').focus();return}
  if(!fs||!fbUser)return;
  if(iRec.busy()){say('iMsg','أوقف التسجيل أولاً · Stop the recording first',1);return}
  const ed=editing,dept=ed?ed.dept:$('i_dept').value;
  if(!noteDepts().includes(dept)){say('iMsg','اختر القسم · Choose the department',1);return}
  const btn=$('iBtn');btn.disabled=true;say('iMsg','جاري الإرسال… · Sending…');
  try{
    const ids=[];let lost=0,queued=false;
    for(const p of photos){
      try{const data=await toDataURL(p.file);const ref=fs.collection(`depts/${dept}/photos`).doc();if(await save(ref,{data,uid:fbUser.uid,at:Date.now()})==='queued')queued=true;ids.push(ref.id);photoCache[dept+'/'+ref.id]=data}catch(err){lost++}
    }
    const vids=[];
    for(const c of iRec.clips){
      try{const ref=fs.collection(`depts/${dept}/voice`).doc();if(await save(ref,Object.assign({data:c.data,uid:fbUser.uid,at:Date.now()},c.secs!=null?{secs:c.secs}:{}))==='queued')queued=true;vids.push(ref.id);voiceCache[dept+'/'+ref.id]=c.data}catch(err){lost++}
    }
    const shown=id=>{const g=$(id).closest('[data-g]');return !g||!g.hidden};
    const doc={t:'inc',date:$('i_date').value||(ed?ed.date:bizDate()),at:ed?ed.at:Date.now(),dept,uid:fbUser.uid,byName:myName(),kind:k,
      src:val('i_src'),staff:val('i_staff'),detail:val('i_detail'),urg:shown('i_allergy')&&$('i_allergy').checked?'high':$('i_urg').value,status:'open',photos:ed?[...ed.photos,...ids]:ids,voice:ed?[...ed.voice,...vids]:vids};
    if(ed)doc.writtenAt=Date.now();
    if(shown('i_item'))Object.assign(doc,{item:val('i_item'),order:val('i_order'),table:val('i_table'),ch:val('i_ch'),action:val('i_action'),allergy:$('i_allergy').checked});
    if(shown('i_asked'))Object.assign(doc,{asked:val('i_asked'),sent:val('i_sent')});
    if(shown('i_reason'))doc.reason=val('i_reason');
    if(shown('i_appr'))doc.appr=val('i_appr');
    if(shown('i_value'))doc.value=num($('i_value').value);
    if(await save(ed?fs.doc(`depts/${dept}/notes/${ed.id}`):fs.collection(`depts/${dept}/notes`).doc(),doc)==='queued')queued=true;
    ['i_item','i_order','i_table','i_asked','i_sent','i_staff','i_detail','i_value','i_appr'].forEach(id=>$(id).value='');
    ['i_ch','i_src','i_action','i_reason'].forEach(id=>$(id).value='');$('i_urg').value='med';$('i_allergy').checked=false;
    document.querySelectorAll('input[name=i_kind]').forEach(r=>r.checked=false);markTiles('i_kinds');showGroups();
    photos.forEach(p=>URL.revokeObjectURL(p.url));photos=[];drawThumbs();iRec.clear();if(ed&&editing===ed){editing=null;showEditing()}saveDraft();
    say('iMsg',queued?QUEUED:lost?'أُرسلت الملاحظة بدون بعض الصور · Note sent without some photos':'تم إرسال الملاحظة ✓ · Note sent',!!lost);
    scrollTo({top:0,behavior:'smooth'});
  }catch(err){say('iMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- send the end-of-day report ---------- */
$('fr').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  const dept=$('r_dept').value,date=$('r_date').value||bizDate();
  if(!repDepts().includes(dept)){say('rMsg','اختر القسم · Choose the department',1);return}
  const btn=$('rBtn');btn.disabled=true;say('rMsg','جاري الإرسال… · Sending…');
  try{
    const id='r_'+date,had=rows('notes').some(x=>x.id===id&&x.dept===dept);
    const ops={};
    for(const k in OPS_ID){const el=$(OPS_ID[k]);if(el.closest('[hidden]'))continue;const v=OPS_NUM.has(k)?num(el.value):el.value.trim();if(v!==null&&v!=='')ops[k]=v}
    const doc={t:'rep',date,at:Date.now(),dept,uid:fbUser.uid,byName:myName(),none:$('r_none').checked,ops,
      waste:rDraft.waste.filter(w=>String(w.item||'').trim()).map(w=>({item:String(w.item).trim(),qty:num(w.qty),unit:w.unit,reason:w.reason,value:num(w.value)})),
      low:val('r_low'),notes:val('r_notes'),train:val('r_train')};
    if(deptOf(dept).cat==='kitchen')doc.fs=Object.fromEntries(FS_CHECKS.map(c=>[c[0],$('r_fs_'+c[0]).checked]));
    const r=await save(fs.doc(`depts/${dept}/notes/${id}`),doc);
    rDraft={waste:[]};drawRows();
    document.querySelectorAll('#fr input:not([type=checkbox]):not([type=date]),#fr textarea').forEach(el=>{if(!el.dataset.k)el.value=''});
    $('r_none').checked=false;FS_CHECKS.forEach(c=>$('r_fs_'+c[0]).checked=false);$('r_prefill').textContent='';saveDraft();
    say('rMsg',r==='queued'?QUEUED:had?'تم تحديث التقرير ✓ · Report updated':'تم إرسال التقرير ✓ · Report sent');
  }catch(err){say('rMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- cards ---------- */
function incCard(i,mode){
  const tags=[];
  if(i.allergy)tags.push('<span class="tag r">⚠ حساسية · Allergy</span>');
  tags.push(`<span class="tag ${i.urg==='high'?'r':i.urg==='med'?'a':''}">${esc(lab(URG,i.urg))}</span>`);
  tags.push(`<span class="tag">${esc(lab(KINDS,i.kind))}</span>`);
  if(i.status==='done')tags.push('<span class="tag ok">✓ تم الحل · Solved</span>');
  const info=[
    i.item&&['الطبق · Plate',i.item],i.order&&['رقم الطلب · Order',i.order],i.table&&['الطاولة · Table',i.table],i.ch&&['نوع الطلب · Order type',lab(CHANNELS,i.ch)],
    i.asked&&['طلب الضيف · Guest asked',i.asked],i.sent&&['ما خرج · What was sent',i.sent],
    i.src&&['الخطأ من · Caused by',lab(SOURCES,i.src)],i.action&&['الإجراء · Action',lab(ACTIONS,i.action)],
    i.reason&&['لماذا مجاني · Why free',lab(COMP_R,i.reason)],i.appr&&['اعتمده · Approved by',i.appr],i.value!=null&&['الخسارة · Lost (SAR)',sar(i.value)],i.staff&&['الموظف · Staff',i.staff]
  ].filter(Boolean);
  const dept=i._dept||i.dept,mine=!!fbUser&&i.uid===fbUser.uid,R=(ar,en,v)=>v?`<div class="kv1"><span class="lbl">${ar} · ${en}</span><p class="txt">${esc(v)}</p></div>`:'';
  let foot='';
  if(i.reply)foot+=`<div class="reply"><b>${esc(L('رد '+(i.replyBy||'الإدارة'),'Reply from '+(i.replyBy||'management')))}:</b> <span data-raw>${esc(i.reply)}</span></div>`;
  if(i.status==='done'){
    foot+=`<div class="solved"><b>✓ ${esc(L('تم الحل','Solved'))}</b><span data-raw>${i.doneBy?' — '+esc(i.doneBy):''}${i.doneAt?' · '+esc(fmtDay(i.doneAt)):''}</span>${R('ما تم عمله','What was done',i.solution)}${R('السبب','Root cause',i.cause)}${R('لمنع تكراره','To stop it happening again',i.prevent)}</div>`;
    if(mine||role==='owner')foot+='<div><button class="btn ghost small" data-reopen type="button">لم يُحل، أعد فتحها · Not solved, reopen</button></div>';
  }else if(mine||role==='owner'){
    foot+=`<details class="more solve"><summary>تم الحل؟ · Solved?</summary><div class="grid">
      <div><label>ما تم عمله · What was done</label><input data-sol data-keep="sol"></div>
      <div><label>السبب الأساسي · Root cause</label><input data-cause data-keep="cause" placeholder="لماذا حدث؟ · Why did it happen?"></div>
      <div><label>لمنع تكراره · To stop it happening again</label><input data-prev data-keep="prev"></div>
      <div><button class="btn small" type="button" data-solve>✓ تم الحل · Mark solved</button></div></div></details>`;
  }else foot+=`<div class="wait">ينتظر الحل من ${esc(i.byName||'صاحب الملاحظة')} · Waiting for ${esc(i.byName||'the person who logged it')} to solve it</div>`;
  if(!mine&&mode==='mgmt')foot+='<div class="resolve"><input aria-label="رد · Reply" placeholder="ردك أو تعليماتك · Your reply or instructions" data-reply data-keep="reply"><button class="btn ghost small" type="button" data-replyb>إرسال الرد · Send reply</button></div>';
  return `<article class="iss ${isUrgent(i)?'high':i.urg==='med'?'med':''} ${i.status==='done'?'done':''}" data-dept="${esc(dept)}" data-id="${esc(i.id||'')}">
    <div class="top">${tags.join('')}</div>
    <div class="meta">${esc(deptL(i.dept))} · ${esc(i.date)} ${esc(fmtTime(i.at))}${i.byName?' · '+esc(i.byName):''}${i.writtenAt?' · '+esc(L('كُتبت '+fmtTime(i.writtenAt),'written '+fmtTime(i.writtenAt))):''}</div>
    ${info.length?`<div class="kv">${info.map(x=>`<div><span>${esc(x[0])}</span>${esc(x[1])}</div>`).join('')}</div>`:''}
    ${i.detail?`<p class="txt">${esc(i.detail)}</p>`:''}
    ${thumbsHTML(i.photos,dept)}${voicesHTML(i.voice,dept)}
    ${foot}</article>`;
}
function repCard(r){
  const s=r.sales||{},o=r.ops||{},tags=[];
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
    ${r.notes?`<div><h4>ملاحظات · Notes</h4><p class="txt">${esc(r.notes)}</p></div>`:''}
    ${signed?`<p class="muted">${esc(signed)}</p>`:''}
  </div></details>`;
}

/* ---------- numbers ---------- */
function latestReps(reps){const m=new Map();reps.forEach(r=>{const k=r.dept+'|'+r.date,o=m.get(k);if(!o||r.at>o.at)m.set(k,r)});return [...m.values()]}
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
    if(!r){r={dept:c.dept,date:c.date,n:0,sales:0,orders:null,diff:0,short:0,mix:{}};m.set(k,r)}
    const d=num(c.diff)||0;r.n++;r.sales+=cashSales(c)||0;r.diff+=d;r.short+=Math.min(0,d);
    if(num(c.orders)!=null)r.orders=(r.orders||0)+num(c.orders);
    PAY.forEach(p=>{r.mix[p[0]]=(r.mix[p[0]]||0)+(num(c[p[0]])||0)})});
  rep.filter(r=>deptOf(r.dept).sales&&(r.sales||num(r.orders)!=null)).forEach(r=>{const k=r.dept+'|'+r.date;if(m.has(k))return;
    const s=r.sales||{},d=num(s.diff)||0;
    m.set(k,{dept:r.dept,date:r.date,n:0,sales:salesOf(r)||0,orders:num(r.orders),diff:d,short:Math.min(0,d),mix:Object.fromEntries(PAY.map(p=>[p[0],num(s[p[0]])||0]))})});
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
  const wastedV=sum(inc.filter(i=>i.kind==='wasted'||i.kind==='void'),i=>i.value);
  const errV=sum(inc.filter(i=>!['comp','wasted','void'].includes(i.kind)),i=>i.value);
  const wasteV=sum(rep0.flatMap(r=>r.waste||[]),w=>w.value);
  const short=sd.reduce((t,r)=>t+r.short,0),variance=sd.reduce((t,r)=>t+r.diff,0);
  const solvedL=inc.filter(i=>i.status==='done');
  const hrs=solvedL.filter(i=>i.doneAt&&i.at).map(i=>(i.doneAt-i.at)/36e5);
  const compl=maxCount(inc,rep,i=>i.kind==='complaint','compl'),praise=sum(rep,r=>r.ops&&r.ops.praise);
  const waits=rep.map(r=>num(r.ops&&r.ops.waitmin)).filter(x=>x!=null);
  return {inc,rep:rep0,opsRows:rep,sd,buys,purch:sum(buys,b=>b.amount),sales,orders,errs,mistakes,acc,compV,wastedV,errV,wasteV,short,variance,loss:compV+wastedV+errV+wasteV-short,
    allergy:inc.filter(i=>i.allergy).length,solved:solvedL.length,avgH:hrs.length?hrs.reduce((a,b)=>a+b,0)/hrs.length:null,
    openUrgent:inc.filter(i=>i.status!=='done'&&isUrgent(i)).length,compl,praise,wait:waits.length?waits.reduce((a,b)=>a+b,0)/waits.length:null};
}
const ofSales=(v,st)=>{if(!st.sales)return '';const p=pfmt(pctf(v,st.sales));return `${p} من المبيعات · ${p} of sales`};
const bi=t=>{t=String(t??'');const i=t.indexOf(' · ');return i<0?esc(t):`${esc(t.slice(0,i))}<span class="en" dir="ltr">${esc(t.slice(i+3))}</span>`};
function fig(v,label,small,tone){return `<div class="fig ${tone||''}"><b>${esc(v)}</b><span>${bi(label)}</span>${small?`<small>${bi(small)}</small>`:''}</div>`}
function figCards(st){
  return fig(sar(st.sales),'المبيعات (ريال) · Sales (SAR)',st.orders?`${st.orders} طلب · ${st.orders} orders`:'')
   +(st.acc==null?fig(String(st.mistakes),'أخطاء الطلبات · Order mistakes','النسبة تظهر بعد إدخال عدد الطلبات من فودكس · The % shows once the Foodics order count is in')
     :fig(pfmt(st.acc),'دقة الطلبات · Order accuracy',`الأخطاء ${st.errs}، الهدف 98% · ${st.errs===1?'1 mistake':st.errs+' mistakes'}, target 98%`,st.acc<98?'bad':'good'))
   +fig(sar(st.compV),'طلبات مجانية (ريال) · Free orders (SAR)',ofSales(st.compV,st),st.compV?'warn':'')
   +fig(sar(st.wastedV+st.wasteV),'هدر وإتلاف (ريال) · Waste (SAR)',ofSales(st.wastedV+st.wasteV,st),st.wastedV+st.wasteV?'warn':'')
   +fig(sar(st.variance),'الفرق عن فودكس · Variance vs Foodics',st.short<0?`عجز ${sar(st.short)} · ${sar(st.short)} short`:'',st.short<0?'bad':'')
   +fig(st.orders?sar(st.sales/st.orders):'—','متوسط الفاتورة (ريال) · Average check (SAR)',st.orders?`${st.orders} طلب · ${st.orders} orders`:'')
   +fig(st.orders?String(Math.round(st.compl/st.orders*1000)/10):'—','شكاوى لكل 100 طلب · Complaints per 100 orders',`الشكاوى: ${st.compl} · Complaints: ${st.compl}`,st.orders&&st.compl/st.orders>.01?'warn':'')
   +fig(sar(st.purch),'المشتريات (ريال) · Purchases (SAR)',st.buys.length?`فواتير: ${st.buys.length} · Bills: ${st.buys.length}`:'',st.purch?'warn':'')
   +fig(String(st.inc.length),'ملاحظات · Notes',st.compl?`${st.compl} شكاوى · ${st.compl} complaints`:'')
   +fig(String(st.openUrgent),'عاجلة مفتوحة · Urgent and open',st.allergy?`${st.allergy} حساسية · ${st.allergy} allergy`:'',st.openUrgent?'bad':'');
}
function countRows(list,key,labf,valf){
  const m=new Map();
  list.forEach(x=>{const k=key(x);if(k==null||k==='')return;m.set(k,(m.get(k)||0)+(valf?(num(valf(x))||0):1))});
  return [...m].map(([k,n])=>({k,label:labf?labf(k):k,n}));
}
function bars(rows,fmt,hot){
  rows=rows.filter(r=>r.n>0).sort((a,b)=>b.n-a.n);
  const tot=rows.reduce((t,r)=>t+r.n,0);
  if(!tot)return '<p class="muted">لا توجد بيانات بعد · No data yet</p>';
  return rows.slice(0,10).map(r=>{const p=r.n/tot*100;return `<div class="br${hot&&hot(r.k)?' hot':''}"><span>${esc(r.label)}</span><span class="bt"><i style="width:${p.toFixed(1)}%"></i></span><b>${esc(fmt?fmt(r.n):String(r.n))} · ${pfmt(p)}</b></div>`}).join('');
}

/* ---------- data ---------- */
const allItems=()=>rows('notes');
const headDepts=()=>[...new Set(Object.values(users).filter(u=>['head','headchef','supervisor'].includes(u.role)&&u.dept&&!deptOf(u.dept).sales).map(u=>u.dept))];
const sortInc=(a,b)=>((a.status==='done')-(b.status==='done'))||(isUrgent(b)-isUrgent(a))||((b.urg==='med')-(a.urg==='med'))||(b.at-a.at);
const loaded=()=>ready('notes');
function waiting(ready,html,empty){return html||(!ready?'<div class="empty">جاري التحميل… · Loading…</div>':`<div class="empty">${empty}</div>`)}

/* ---------- views ---------- */
function renderNotes(){
  const k=$('nKind').value,dp=$('nDept').value,nb=$('nBranch').value,f=$('nFrom').value,t=$('nTo').value;
  if(f)needFrom(f);
  const inB=x=>!nb||deptOf(x.dept).b===nb;
  const list=allItems().filter(x=>x.t==='inc'&&inB(x)&&(nFilter==='all'||(nFilter==='done'?x.status==='done':x.status!=='done'))&&(!k||x.kind===k)&&(!dp||x.dept===dp)&&(!f||x.date>=f)&&(!t||x.date<=t)).sort(sortInc);
  const qk=nFilter==='done'||k?[]:allItems().filter(x=>x.t==='quick'&&inB(x)&&(!dp||x.dept===dp)&&(!f||x.date>=f)&&(!t||x.date<=t)).sort((a,b)=>b.at-a.at);
  keepTyping('nList',waiting(loaded(),qk.map(q=>quickCard(q,'mgmt')).join('')+list.map(i=>incCard(i,'mgmt')).join(''),nFilter==='open'?'لا توجد ملاحظات مفتوحة ✓ · No open notes':'لا يوجد شيء هنا · Nothing here'));
}
function renderAnalysis(){
  const from=$('aFrom').value,to=$('aTo').value,br=$('aBranch').value;
  if(!from||!to||from>to){$('aLead').textContent='اختر فترة صحيحة · Choose a valid period';return}
  needFrom(from);
  const inRange=x=>x.date>=from&&x.date<=to&&(!br||deptOf(x.dept).b===br);
  const items=allItems().filter(inRange);
  const st=stats(items,allMoney().filter(inRange),allBuys().filter(inRange)),days=daysBetween(from,to);
  $('aWin').hidden=!olderBusy();
  const hd=headDepts().filter(d=>!br||deptOf(d).b===br);
  const got=new Set(st.rep.filter(r=>hd.includes(r.dept)).map(r=>r.dept+'|'+r.date));
  const comply=hd.length?pctf(got.size,hd.length*days):null;
  const solvedP=st.inc.length?pctf(st.solved,st.inc.length):null;
  const guestTot=st.compl+st.praise;
  $('aKpis').innerHTML=figCards(st)
    +fig(sar(st.loss),'مجموع الخسائر (ريال) · Total losses (SAR)',ofSales(st.loss,st),st.loss?'warn':'')
    +fig(pfmt(comply),'التقارير المرسلة · Reports sent',hd.length?`${got.size} من ${hd.length*days} · ${got.size} of ${hd.length*days}`:'لم ينضم رؤساء الأقسام بعد · No heads have joined yet',comply==null?'':comply<90?'bad':'good')
    +fig(pfmt(solvedP),'ملاحظات تم حلها · Notes solved',st.avgH!=null?`متوسط ${Math.round(st.avgH*10)/10} ساعة · avg ${Math.round(st.avgH*10)/10} hours`:'')
    +fig(pfmt(guestTot?pctf(st.praise,guestTot):null),'رضا الضيوف · Positive guest feedback',`${st.praise} إشادة و${st.compl} شكوى · ${st.praise} compliments, ${st.compl} complaints`,guestTot?(st.praise>=st.compl?'good':'bad'):'')
    +fig(st.wait==null?'—':Math.round(st.wait)+' min','متوسط الانتظار · Avg. waiting time','');
  const srcRows=countRows(st.inc.filter(i=>i.src),i=>i.src,k=>lab(SOURCES,k));
  const srcTot=srcRows.reduce((t,r)=>t+r.n,0),topSrc=srcRows.slice().sort((a,b)=>b.n-a.n)[0];
  const kindRows=countRows(st.inc,i=>i.kind,k=>lab(KINDS,k)),topKind=kindRows.slice().sort((a,b)=>b.n-a.n)[0];
  const la=[],le=[],half=s=>s.split(' · ');
  if(st.allergy){la.push(`⚠ ملاحظات حساسية ضيوف: ${st.allergy}.`);le.push(st.allergy===1?'1 allergy note.':`${st.allergy} allergy notes.`)}
  if(st.acc!=null){if(st.acc<98){la.push(`دقة الطلبات ${pfmt(st.acc)}، أقل من هدف 98%.`);le.push(`Order accuracy is ${pfmt(st.acc)}, below the 98% target.`)}else{la.push(`دقة الطلبات ${pfmt(st.acc)} ضمن الهدف.`);le.push(`Order accuracy is ${pfmt(st.acc)}, on target.`)}}
  else if(st.mistakes){la.push(`أخطاء الطلبات: ${st.mistakes}.`);le.push(st.mistakes===1?'1 order mistake.':`${st.mistakes} order mistakes.`)}
  if(topSrc){const p=pfmt(pctf(topSrc.n,srcTot)),h=half(topSrc.label);la.push(`${p} من الأخطاء سببها ${h[0]}.`);le.push(`${p} of mistakes came from ${h[1]||h[0]}.`)}
  else if(topKind){const h=half(topKind.label);la.push(`أكثر الملاحظات: ${h[0]}.`);le.push(`Most notes: ${h[1]||h[0]}.`)}
  if(!la.length){if(st.inc.length||st.rep.length){la.push('لا توجد مشاكل كبيرة في هذه الفترة.');le.push('No major problems in this period.')}else{la.push('لا توجد بيانات في هذه الفترة بعد.');le.push('No data in this period yet.')}}
  $('aLead').innerHTML=`${esc(la.join(' '))}<span class="en" dir="ltr" style="display:block;font-size:16px;margin-top:4px">${esc(le.join(' '))}</span>`;
  $('aKind').innerHTML=bars(kindRows,null,k=>ERR.has(k));
  $('aSrc').innerHTML=bars(srcRows);
  $('aDept').innerHTML=bars(countRows(st.inc,i=>i.dept,dname));
  $('aCh').innerHTML=bars(countRows(st.inc.filter(i=>i.ch&&(ERR.has(i.kind)||i.kind==='late')),i=>i.ch,k=>lab(CHANNELS,k)));
  $('aLoss').innerHTML=bars([{k:'comp',label:'طلبات مجانية · Free orders',n:st.compV},{k:'wasted',label:'طلبات أُتلفت أو أُلغيت · Wasted or cancelled orders',n:st.wastedV},{k:'err',label:'أخطاء أخرى · Other mistakes',n:st.errV},{k:'waste',label:'هدر المطبخ · Kitchen waste',n:st.wasteV},{k:'cash',label:'عجز عن فودكس · Short against Foodics',n:-st.short}],n=>sar(n)+' SAR');
  $('aComp').innerHTML=bars(countRows(st.inc.filter(i=>i.kind==='comp'),i=>i.reason||'other',k=>lab(COMP_R,k),i=>i.value),n=>sar(n)+' SAR');
  const itemsRows=countRows(st.inc.filter(i=>ERR.has(i.kind)&&i.item),i=>i.item.trim().toLowerCase());
  itemsRows.forEach(r=>{const x=st.inc.find(i=>i.item&&i.item.trim().toLowerCase()===r.k);r.label=x?x.item:r.k});
  $('aItems').innerHTML=bars(itemsRows);
  $('aMix').innerHTML=bars(PAY.map(p=>({k:p[0],label:L(p[1],p[2]),n:st.sd.reduce((t,r)=>t+(r.mix[p[0]]||0),0)})),n=>sar(n)+' SAR');
  $('aGuest').innerHTML=bars([{k:'praise',label:'إشادات · Compliments',n:st.praise},{k:'compl',label:'شكاوى · Complaints',n:st.compl}],null,k=>k==='compl');
  $('aComply').innerHTML=hd.length?hd.map(dp=>{const n=st.rep.filter(r=>r.dept===dp).length,p=pctf(n,days);return `<div class="br${p<90?' hot':''}"><span>${esc(dname(dp))}</span><span class="bt"><i style="width:${Math.min(100,p).toFixed(1)}%"></i></span><b>${n}/${days} · ${pfmt(p)}</b></div>`}).join(''):'<p class="muted">لم ينضم رؤساء الأقسام بعد · No heads have joined yet</p>';
  const n=Math.min(days,62),start=addDays(to,-(n-1)),pts=[];
  for(let i=0;i<n;i++){const d=addDays(start,i);pts.push([d,st.inc.filter(x=>x.date===d).length])}
  const max=Math.max(1,...pts.map(p=>p[1]));
  $('aTrend').innerHTML=`<div class="trend">${pts.map(([d,c])=>`<i class="${c?'':'z'}" style="height:${Math.max(2,c/max*100)}%" title="${d}: ${c}"><span class="sr">${d}: ${c}</span></i>`).join('')}</div><div class="tl"><span>${esc(start)}</span><span>${esc(to)}</span></div>`;
}
function sumCard(s,open){
  const k=(s.kpis||[]).map(x=>fig(String(x.v??''),(x.ar||'')+(x.en?' · '+x.en:''),'',x.tone==='bad'?'bad':x.tone==='good'?'good':'')).join('');
  const two=(ar,en)=>`<span class="ar">${esc(ar||'')}</span>${en?`<span class="en" style="display:block">${esc(en)}</span>`:''}`;
  const sec=(s.sections||[]).map(se=>`<div><h4>${esc(se.ar||'')} <span class="en">${esc(se.en||'')}</span></h4><ul>${(se.lines||[]).map(l=>typeof l==='string'?`<li>${esc(l)}</li>`:`<li>${two(l.ar,l.en)}</li>`).join('')}</ul></div>`).join('');
  return `<details class="rep"${open?' open':''}><summary><span><b>${esc(s.date||s.id)}</b> <span class="muted" data-raw>${esc(LANG==='en'?s.headline_en||'':s.headline_ar||'')}</span></span></summary><div class="body">
    <p class="lead">${two(s.headline_ar,s.headline_en)}</p>
    ${k?`<div class="figs">${k}</div>`:''}${sec}</div></details>`;
}
function renderSummary(){$('sList').innerHTML=waiting(sumReady,sums.map((s,i)=>sumCard(s,i===0)).join(''),'أول ملخص يصل صباح الغد · The first summary arrives tomorrow morning')}
function renderTeam(){
  const keep={};
  document.querySelectorAll('#pList [data-uid][data-dirty]').forEach(b=>{keep[b.dataset.uid]={r:b.querySelector('[data-role]').value,d:b.querySelector('[data-dept]').value,br:b.querySelector('[data-branch]').value,see:[...b.querySelectorAll('[data-see]:checked')].map(x=>x.value),open:b.querySelector('[data-seebox]').open}});
  renderTeamRows();
  for(const id in keep){const b=document.querySelector(`#pList [data-uid="${CSS.escape(id)}"]`);if(!b)continue;b.dataset.dirty='1';b.querySelector('[data-role]').value=keep[id].r;b.querySelector('[data-dept]').value=keep[id].d;b.querySelector('[data-branch]').value=keep[id].br;b.querySelectorAll('[data-see]').forEach(x=>x.checked=keep[id].see.includes(x.value));b.querySelector('[data-seebox]').open=keep[id].open;teamBoxes(b,keep[id].r)}
}
const savedAt={};
function renderTeamRows(){
  const ids=Object.keys(users).sort((a,b)=>((users[a].role==='pending')?0:1)-((users[b].role==='pending')?0:1)||String(users[a].name||'').localeCompare(String(users[b].name||'')));
  $('pList').innerHTML=ids.length?ids.map(id=>{
    const u=users[id];
    if(u.role==='owner')return `<div class="person"><div><b>${esc(u.name||u.email)}</b><div class="muted">${esc(u.email||'')} · ${esc(L('المستخدم الرئيسي','Main user'))}</div></div></div>`;
    return `<div class="person" data-uid="${esc(id)}"><div><b>${esc(u.name||L('بدون اسم','No name'))}</b>${u.role==='pending'?'<span class="pill">جديد · New</span>':''}<div class="muted" dir="ltr" style="text-align:start">${esc(u.email||'')}</div></div>
      <div class="grid"><div><label for="ro_${esc(id)}">الدور · Role</label><select id="ro_${esc(id)}" data-role>${opts(ROLES,u.role||'pending')}</select></div>
      <div${DEPT_ROLES.includes(u.role)?'':' hidden'} data-deptbox><label for="de_${esc(id)}">القسم · Department</label><select id="de_${esc(id)}" data-dept>${opts(DEPT_O,u.dept||'',CHOOSE)}</select></div>
      <div${u.role==='brmgr'?'':' hidden'} data-brbox><label for="br_${esc(id)}">الفرع · Branch</label><select id="br_${esc(id)}" data-branch>${opts(BR,u.branch||'',CHOOSE)}</select></div>
      ${seeBox(id,u)}
      <div><button class="btn small" type="button" data-saveuser>حفظ · Save</button> <span class="msg" data-umsg role="status"${Date.now()-(savedAt[id]||0)<5000?' style="color:var(--ok)"':''}>${Date.now()-(savedAt[id]||0)<5000?esc(L('تم الحفظ ✓','Saved ✓')):''}</span></div></div></div>`;
  }).join(''):'<div class="empty">لم ينضم أحد بعد · Nobody has joined yet</div>';
}
function render(){
  updateBadges();
  ({home:renderHome,mine:renderMine,today:renderToday,notes:renderNotes,analysis:renderAnalysis,summary:renderSummary,team:renderTeam,
    finance:renderFinance,penalties:renderPenalties,messages:renderMessages,buys:renderBuys,drinks:renderDrinks,drink:renderDrinkForm,accrep:renderAccForm}[current]||(()=>{}))();
  hydratePhotos();hydrateFiles();
}

/* ---------- routing ---------- */
function route(){
  if(!role){document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!=='v-loading');document.body.classList.add('nonav');return}
  let v=location.hash.slice(1);
  if(!allowedView(v))v=HOME[role];
  const moved=v!==current;current=v;
  document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!=='v-'+v);
  buildNav(v);
  if(moved)scrollTo({top:0});
  if(v==='incident'||v==='report'||v==='quick')setFormDefaults();
  if(v==='report')prefillOps();
  if(['cash','buy','pen','drink','accrep'].includes(v))extraDefaults();
  /* the quick-note button floats over pages you read; forms have their own send button at the bottom */
  $('fab').hidden=!noteDepts().length||['quick','incident','auth','pending','config','cash','report','buy','pen','drink','accrep','team'].includes(v);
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
  const b=e.target.closest('[data-solve],[data-reopen],[data-replyb]');
  if(b&&fs){
    const card=b.closest('.iss'),ref=fs.doc(`depts/${card.dataset.dept}/notes/${card.dataset.id}`),v=sel=>{const x=card.querySelector(sel);return x?x.value.trim():''};
    if(b.matches('[data-solve]')&&!v('[data-sol]')){note('اكتب ما تم عمله · Write what was done');card.querySelector('[data-sol]').focus();return}
    if(b.matches('[data-replyb]')&&!v('[data-reply]')){card.querySelector('[data-reply]').focus();return}
    b.disabled=true;
    try{
      if(b.matches('[data-solve]'))await ref.update({status:'done',solution:v('[data-sol]'),cause:v('[data-cause]'),prevent:v('[data-prev]'),doneAt:Date.now(),doneBy:myName()});
      else if(b.matches('[data-replyb]'))await ref.update({reply:v('[data-reply]'),replyAt:Date.now(),replyBy:myName()});
      else await ref.update({status:'open'});
    }catch(err){b.disabled=false;note(errText(err))}
    return;
  }
  const s=e.target.closest('[data-saveuser]');
  if(s&&role==='owner'&&fs){
    const box=s.closest('[data-uid]'),id=box.dataset.uid,r=box.querySelector('[data-role]').value,d=box.querySelector('[data-dept]').value,br=box.querySelector('[data-branch]').value,m=box.querySelector('[data-umsg]');
    const bad=t=>{m.textContent=t;m.style.color='var(--redt)'};
    if(DEPT_ROLES.includes(r)&&!d)return bad('اختر القسم · Choose the department');
    if(r==='cashier'&&!deptOf(d).sales)return bad('الكاشير يكون في الصالة أو في قاف · A cashier must be in a service department or Qaf');
    if(r==='headchef'&&deptOf(d).cat!=='kitchen')return bad('رئيس الطهاة يكون في مطبخ · A head chef must be in a kitchen');
    if(r==='brmgr'&&!br)return bad('اختر الفرع · Choose the branch');
    s.disabled=true;
    const see=SEE_ROLES.includes(r)?[...box.querySelectorAll('[data-see]:checked')].map(x=>x.value):[];
    try{delete box.dataset.dirty;await fs.doc('users/'+id).update({role:r,dept:DEPT_ROLES.includes(r)?d:'',branch:r==='brmgr'?br:'',see});savedAt[id]=Date.now();m.textContent=L('تم الحفظ ✓','Saved ✓');m.style.color='var(--ok)'}
    catch(err){m.textContent=errText(err);m.style.color='var(--redt)'}finally{s.disabled=false}
  }
});
function teamBoxes(box,r){box.querySelector('[data-deptbox]').hidden=!DEPT_ROLES.includes(r);box.querySelector('[data-brbox]').hidden=r!=='brmgr';box.querySelector('[data-seebox]').hidden=!SEE_ROLES.includes(r)}
/* who can be given extra departments to read: everyone below management */
const SEE_ROLES=['brmgr','execchef','headchef','supervisor','head','cashier','accountant','procurement','hr'];
function seeBox(id,u){
  const see=Array.isArray(u.see)?u.see:[],n=see.length;
  return `<details class="see"${SEE_ROLES.includes(u.role)?'':' hidden'} data-seebox><summary>${esc(L('يقرأ أيضاً ملاحظات وتقارير','Can also read the notes and reports of'))}${n?` <span class="pill">${n}</span>`:''}</summary>
    <div class="checks">${DEPTS.map(d=>`<label><input type="checkbox" data-see value="${esc(d.id)}"${see.includes(d.id)?' checked':''}> ${esc(deptL(d.id))}</label>`).join('')}</div>
    <p class="hint">${esc(L('مثلاً: الشيف التنفيذي يقرأ ملاحظات الصالة، أو المشرف يقرأ ملاحظات المطبخ. الجزاءات تبقى خاصة.','For example: the executive chef reads the service notes, or a supervisor reads the kitchen notes. Penalties stay private.'))}</p></details>`;
}
document.addEventListener('change',e=>{const box=e.target.closest('#pList [data-uid]');if(!box)return;box.dataset.dirty='1';const r=e.target.closest('[data-role]');if(r)teamBoxes(box,r.value)});
document.querySelectorAll('#nChips .chip').forEach(c=>c.onclick=()=>{nFilter=c.dataset.s;document.querySelectorAll('#nChips .chip').forEach(x=>x.setAttribute('aria-pressed',x===c?'true':'false'));renderNotes();hydratePhotos()});
['nKind','nDept','nBranch','nFrom','nTo'].forEach(i=>$(i).addEventListener('change',()=>{renderNotes();hydratePhotos()}));
document.querySelectorAll('#aChips .chip').forEach(c=>c.onclick=()=>{
  const n=+c.dataset.p,to=bizDate();$('aTo').value=to;$('aFrom').value=addDays(to,-(n-1));
  document.querySelectorAll('#aChips .chip').forEach(x=>x.setAttribute('aria-pressed',x===c?'true':'false'));renderAnalysis();
});
['aFrom','aTo','aBranch'].forEach(i=>$(i).addEventListener('change',()=>{if(i!=='aBranch')document.querySelectorAll('#aChips .chip').forEach(x=>x.setAttribute('aria-pressed','false'));renderAnalysis()}));
$('aCsv').onclick=()=>{
  const from=$('aFrom').value,to=$('aTo').value,br=$('aBranch').value;
  const items=allItems().filter(x=>x.date>=from&&x.date<=to&&(!br||deptOf(x.dept).b===br)).sort((a,b)=>a.at-b.at);
  const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const head=['Date','Time','Department','By','Record','Type','Allergy','Caused by','Order type','Order','Table','Plate','Guest asked','Sent','Action','Why free','Approved by','Value lost (SAR)','Staff','Details','Urgency','Status','Management reply','Orders'].concat(PAY.map(p=>p[2]),['Card (B)','Apps (C)','Actual net sales','Foodics net sales','Variance','Variance reason'],OPS.map(o=>o[2]),['Waste','Staff mistakes','Running low','Notes','Cashier','Supervisor']);
  const rows=items.map(x=>{const s=x.sales||{},o=x.ops||{};return [x.date,fmtTime(x.at),dname(x.dept),x.byName,x.t==='inc'?'Note':'End-of-day report',x.t==='inc'?lab(KINDS,x.kind):'',x.allergy?'Yes':'',lab(SOURCES,x.src),lab(CHANNELS,x.ch),x.order,x.table,x.item,x.asked,x.sent,lab(ACTIONS,x.action),lab(COMP_R,x.reason),x.appr,x.value,x.staff,x.detail,x.t==='inc'?lab(URG,x.urg):'',x.t==='inc'?(x.status==='done'?'Solved':'Open'):'',x.reply,x.orders]
    .concat(PAY.map(p=>s[p[0]]),[s.card,s.apps,s.total,s.foodics,s.diff,s.note],OPS.map(k=>o[k[0]]),[(x.waste||[]).map(w=>`${w.item} ${w.qty??''} ${w.unit} (${lab(WASTE_R,w.reason)})${w.value!=null?' '+w.value+' SAR':''}`).join(' | '),(x.mistakes||[]).map(m=>`${m.who}: ${m.what}${m.action?' → '+m.action:''}`).join(' | '),x.low,x.notes,x.cashier,x.sup]).map(q).join(',')});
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
$('outBtn').onclick=()=>{if(auth)auth.signOut()};
$('sendVerify').onclick=async()=>{try{await fbUser.sendEmailVerification();say('vMsg','أرسلنا رابط التأكيد، افتحه ثم ارجع هنا · We sent the link; open it, then come back here')}catch(err){say('vMsg',authErr(err&&err.code),1)}};
$('iVerified').onclick=async()=>{
  try{await fbUser.reload();fbUser=auth.currentUser;await fbUser.getIdToken(true)}catch(err){}
  if(!fbUser.emailVerified){say('vMsg','لم يتم التأكيد بعد · Not confirmed yet',1);return}
  try{await fs.doc('users/'+fbUser.uid).update({role:'owner'});say('vMsg','تم ✓ · Done')}
  catch(err){say('vMsg','تم تأكيد إيميلك. انتظر موافقة الإدارة · Your email is confirmed. Wait for management to approve you.')}
};

/* ---------- install and notifications ---------- */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;updateBoxes()});
addEventListener('appinstalled',()=>{installEvt=null;updateBoxes()});
const pushOn=()=>{try{return !!localStorage.getItem('kq-push')&&window.Notification&&Notification.permission==='granted'}catch(err){return false}};
const pushPossible=()=>CONFIGURED&&!!window.VAPID_KEY&&!/PASTE|YOUR_/i.test(window.VAPID_KEY)&&'serviceWorker' in navigator&&'Notification' in window;
function updateBoxes(){
  const ib=$('installBox'),pb=$('pushBox'),active=ACTIVE_ROLES.includes(role);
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
    try{localStorage.setItem('kq-push',token)}catch(err){}
    note('تم تفعيل الإشعارات ✓ · Notifications are on',1);updateBoxes();
  }catch(err){note('لم نتمكن من تفعيل الإشعارات، حاول لاحقاً · Couldn\'t turn on notifications, try later')}
}
async function listenForeground(){
  try{if(pushPossible()&&pushOn()&&await firebase.messaging.isSupported()){messaging=messaging||firebase.messaging();messaging.onMessage(p=>{const n=p&&p.notification||{};note([n.title,n.body].filter(Boolean).join(' — '),1)})}}catch(err){}
}

/* ---------- sessions and data ---------- */
function stopData(){dataSubs.forEach(f=>{try{f()}catch(err){}});dataSubs=[];users={};sums=[];sumReady=false;dataKey='';resetData()}
const fail=err=>{if(err&&err.code==='permission-denied')return;note('انقطع الاتصال بالبيانات · Lost connection to the data')};
function startData(){
  const key=[role,myDept(),myBranch(),extraSee().join(',')].join('|');
  if(key===dataKey)return;
  stopData();dataKey=key;
  if(isMgmt()){
    dataSubs.push(fs.collection('users').onSnapshot(s=>{users={};s.docs.forEach(d=>{users[d.id]=d.data()});render()},fail));
    dataSubs.push(fs.collection('summaries').orderBy('date','desc').limit(90).onSnapshot(META,s=>{sums=s.docs.map(d=>({id:d.id,...d.data()}));if(!s.metadata.fromCache)sumReady=true;render()},fail));
  }
  startLive();
}
function setRole(r){
  role=r;
  $('outBtn').hidden=!fbUser;
  if(ACTIVE_ROLES.includes(r))startData();else stopData();
  route();
}
async function createMe(u){
  const base={name:pendingName||u.displayName||(u.email||'').split('@')[0],email:u.email||'',dept:'',at:Date.now(),tokens:[]};
  try{await fs.doc('users/'+u.uid).set(Object.assign({},base,{role:'owner'}))}
  catch(err){try{await fs.doc('users/'+u.uid).set(Object.assign({},base,{role:'pending'}))}catch(err2){note(errText(err2))}}
}
if(!CONFIGURED){role='config';route()}
else{
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  auth.onAuthStateChanged(u=>{
    fbUser=u;if(userUnsub){userUnsub();userUnsub=null}
    stopData();me=null;triedOwner=false;
    editing=null;showEditing();qPhotos.forEach(p=>URL.revokeObjectURL(p.url));qPhotos=[];drawQThumbs();qRec.clear();iRec.clear();
    cPick.clear();bPick.clear();mPick.clear();xPick.clear();mRec.clear();photos.forEach(p=>URL.revokeObjectURL(p.url));photos=[];drawThumbs();
    if(u&&draftUid&&draftUid!==u.uid)resetDrafts();
    if(u)draftUid=u.uid;
    if(!u){if(location.hash)history.replaceState(null,'',location.pathname+location.search);setRole('signedout');return}
    userUnsub=fs.doc('users/'+u.uid).onSnapshot(META,async s=>{
      if(!s.exists){if(!s.metadata.fromCache)await createMe(u);return}
      me=s.data();
      if(me.role!=='owner'&&u.emailVerified&&!triedOwner){triedOwner=true;try{await fs.doc('users/'+u.uid).update({role:'owner'});return}catch(err){}}
      const R=me.role;
      setRole(DEPT_ROLES.includes(R)?(me.dept?R:'pending'):R==='brmgr'?(me.branch?R:'pending'):ACTIVE_ROLES.includes(R)||R==='off'?R:'pending');
      listenForeground();
    },err=>{note(errText(err));setRole('pending')});
  });
}
addEventListener('online',()=>note(''));
addEventListener('offline',()=>note('لا يوجد إنترنت. ما ترسله يُحفظ ويُرسل لاحقاً · You are offline. What you send is saved and sent later.'));
showGroups();toggleSales();route();
})();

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
const DEPTS=[
  {id:'kt-k',ar:'كنزو الطائف — المطبخ',en:'Kenzo Taif · Kitchen',b:'taif',sales:false,sh:['مطبخ الطائف','Taif kitchen']},
  {id:'kt-s',ar:'كنزو الطائف — الصالة',en:'Kenzo Taif · Service',b:'taif',sales:true,sh:['صالة الطائف','Taif service']},
  {id:'km-k',ar:'كنزو مكة — المطبخ',en:'Kenzo Makkah · Kitchen',b:'makkah',sales:false,sh:['مطبخ مكة','Makkah kitchen']},
  {id:'km-s',ar:'كنزو مكة — الصالة',en:'Kenzo Makkah · Service',b:'makkah',sales:true,sh:['صالة مكة','Makkah service']},
  {id:'ck',ar:'المطبخ المركزي',en:'Main kitchen',b:'ck',sales:false,sh:['المطبخ المركزي','Main kitchen']},
  {id:'qaf',ar:'قاف — المقهى',en:'Qaf · Café',b:'qaf',sales:true,sh:['قاف','Qaf']}
];
const DEPT_O=DEPTS.map(d=>[d.id,d.ar,d.en]);
const BR=[['taif','كنزو الطائف','Kenzo Taif'],['makkah','كنزو مكة','Kenzo Makkah'],['ck','المطبخ المركزي','Main kitchen'],['qaf','قاف','Qaf']];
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
  ['equipment','عطل أو صيانة','Equipment or repair','svc'],
  ['staff','مشكلة موظف','Staff issue','svc'],
  ['other','أخرى','Other','svc']
];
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
const ROLES=[['pending','بانتظار الموافقة','Waiting'],['head','رئيس قسم','Head of department'],['cashier','كاشير','Cashier'],['accountant','المحاسب','Accountant'],['hr','الموارد البشرية','HR'],['ceo','الرئيس التنفيذي أو الإدارة','CEO or management'],['off','موقوف','Access off']];
const DEPT_ROLES=['head','cashier'];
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
let deptNotes={},deptReady={},users={},sums=[],sumReady=false,dataSubs=[];
let nFilter='open',authMode='in';
let rDraft={waste:[]};
let photos=[];
const photoCache={},voiceCache={};
let qPhotos=[],editing=null;
const isMgmt=()=>role==='owner'||role==='ceo';
const HOME={signedout:'auth',pending:'pending',off:'pending',head:'home',cashier:'home',owner:'today',ceo:'today',accountant:'finance',hr:'penalties',config:'config'};
const myDept=()=>me&&me.dept||'';
const myName=()=>(me&&me.name)||(fbUser&&fbUser.email)||'';

/* ---------- fill lists ---------- */
/* "staff issue" moved to staff penalties; old notes of that kind still show */
$('i_kinds').innerHTML=KINDS.filter(k=>k[0]!=='staff').map(k=>`<label class="${k[3]}"><input type="radio" name="i_kind" id="ik_${k[0]}" value="${k[0]}"><span><b><span class="ar">${esc(k[1])}</span><span class="en">${esc(k[2])}</span></b></span></label>`).join('');
$('menuList').innerHTML=MENU.map(m=>`<option value="${esc(menuName(m))}"></option>`).join('');
$('i_dept').innerHTML=opts(DEPT_O);$('r_dept').innerHTML=opts(DEPT_O);
$('i_ch').innerHTML=opts(CHANNELS,'',CHOOSE);
$('i_src').innerHTML=opts(SOURCES,'',CHOOSE);
$('i_action').innerHTML=opts(ACTIONS,'',CHOOSE);
$('i_reason').innerHTML=opts(COMP_R,'',CHOOSE);
$('i_urg').innerHTML=opts(URG,'med');
$('nKind').innerHTML=opts(KINDS.map(k=>k.slice(0,3)),'','كل الأنواع · All types');
$('nDept').innerHTML=opts(DEPT_O,'','كل الأقسام · All');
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
const kindVal=()=>{const c=document.querySelector('input[name=i_kind]:checked');return c?c.value:''};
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
  const s=deptOf($('r_dept').value).sales;
  document.querySelectorAll('#fr [data-svc]').forEach(el=>el.hidden=!s);
}
/* the payment fields of the cash report */
const SALES_IDS=['cash','mada','visa','mc','kapp','hunger','jahez','toyou','keeta','chefz'];
function prefillOps(){
  const d=$('r_date').value,dep=$('r_dept').value;
  const list=(deptNotes[dep]||[]).filter(x=>x.t==='inc'&&x.date===d);
  const c={errors:list.filter(i=>ERR.has(i.kind)).length,delays:list.filter(i=>i.kind==='late').length,compl:list.filter(i=>i.kind==='complaint').length,cancel:list.filter(i=>i.kind==='void').length};
  let used=false;
  for(const k in c){const el=$(OPS_ID[k]);if(c[k]&&!el.value&&!el.closest('[hidden]')){el.value=c[k];used=true}}
  $('r_prefill').textContent=used?'بعض الأعداد مأخوذة من ملاحظات قسمك اليوم، عدّلها إذا لزم · Some counts come from your department\'s notes today; change them if needed.':'';
  const qn=(deptNotes[dep]||[]).filter(x=>x.t==='quick').length;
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
  if(!fs||!fbUser||role!=='head')return;
  const dept=myDept(),btn=$('qBtn');btn.disabled=true;say('qMsg','جاري الحفظ… · Saving…');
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
    ${mode==='head'?'<div class="chips"><button class="btn small" type="button" data-finish>اكتب التفاصيل · Write the details</button><button class="btn ghost small" type="button" data-discard>حذف · Delete</button></div>':''}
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
   Cashier shift reports, purchases, penalties, messages, finance (accountant),
   HR, the side menu and the language switch.
   ====================================================================== */

/* ---------- lists ---------- */
const SHIFTS=[['morning','صباحي','Morning'],['evening','مسائي','Evening'],['night','ليلي','Night'],['day','يوم كامل','Full day']];
const PAID=[['till','كاش من الدرج','Cash from the till'],['petty','العهدة','Petty cash'],['own','من حسابي الشخصي','My own money'],['card','بطاقة الشركة','Company card'],['transfer','تحويل بنكي','Bank transfer']];
const PEN=[['verbal','تنبيه شفهي','Verbal warning'],['written','إنذار كتابي','Written warning'],['deduct','خصم من الراتب','Salary deduction'],['suspend','إيقاف عن العمل','Suspension'],['note','ملاحظة فقط','Note only']];
const ROLE_L={owner:['المستخدم الرئيسي','Main user'],ceo:['الإدارة','Management'],head:['رئيس قسم','Head'],cashier:['كاشير','Cashier'],accountant:['المحاسب','Accountant'],hr:['الموارد البشرية','HR'],pending:['بانتظار الموافقة','Waiting'],off:['موقوف','Access off']};
/* Finance and HR load the last 45 days, enough for "this month" and "last month" */
const WINDOW_MONEY=45;
const isAcc=()=>role==='accountant',isHR=()=>role==='hr';
const inDeptRole=()=>role==='head'||role==='cashier';
const salesHead=()=>role==='head'&&!!deptOf(myDept()).sales;
const fmtDay=ms=>ms?ymd(new Date(ms))+' '+fmtTime(ms):'';
const sgn=n=>(n>0?'+':'')+sar(n);

/* ---------- language: Arabic, English or both ---------- */
/* set only when it changes: setting text is itself a change the observer sees */
function biOpt(o){const t=pickLang(o.dataset.bt);if(o.textContent!==t)o.textContent=t}
function biAttr(el){if(el.dataset.bph)el.setAttribute('placeholder',pickLang(el.dataset.bph));if(el.dataset.bal)el.setAttribute('aria-label',pickLang(el.dataset.bal))}
/* Interface text only. Names, notes and other things people type are never split. */
const CHROME='label,button,option,h1,h2,h3,h4,p:not(.txt),.hint,.msg,.tag,.empty,.bigbtn b,.bigbtn span,.fig span,.fig small,.st,.wait,summary,th,.lbl,#note,.chip,.kv span,.calc,.totals div,.rowhead,.sub,.ng,.nl,.state,.reply,.alert,.lead,.br>span:first-child,.msgbar,.pill,.dep small';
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

/* ---------- side menu ---------- */
const NAV=[
  {id:'home',ar:'الرئيسية',en:'Home',r:['head','cashier']},
  {id:'today',ar:'اليوم',en:'Today',r:['owner','ceo']},
  {id:'notes',ar:'الملاحظات',en:'Incidents',r:['owner','ceo'],b:'open'},
  {id:'finance',ar:'المالية',en:'Finance',r:['owner','ceo','accountant']},
  {id:'penalties',ar:'الجزاءات',en:'Penalties',r:['owner','ceo','hr']},
  {id:'messages',ar:'الرسائل',en:'Messages',r:['owner','ceo','head','cashier','accountant','hr'],b:'unread'},
  {id:'analysis',ar:'التحليل',en:'Analysis',r:['owner','ceo']},
  {id:'summary',ar:'ملخص الإدارة',en:'Daily summary',r:['owner','ceo']},
  {id:'mine',ar:'قسمي',en:'My department',r:['head']},
  {id:'mine',ar:'تقاريري',en:'My reports',r:['cashier']},
  {id:'team',ar:'الفريق',en:'Team',r:['owner'],b:'pend'},
  {g:['إرسال','Send']},
  {id:'quick',ar:'ملاحظة سريعة',en:'Quick note',r:['head']},
  {id:'incident',ar:'ملاحظة',en:'Log a note',r:['head','owner']},
  {id:'cash',ar:'تقرير الكاشير',en:'Cash report',r:['cashier','owner','salesHead']},
  {id:'buy',ar:'مشتريات',en:'Purchase',r:['head','cashier','owner']},
  {id:'pen',ar:'جزاء موظف',en:'Staff penalty',r:['head','owner']},
  {id:'report',ar:'تقرير نهاية اليوم',en:'End-of-day report',r:['head','owner']}
];
const roleIn=r=>r.includes(role)||(r.includes('salesHead')&&salesHead());
function allowedView(v){
  if(v==='auth')return role==='signedout';
  if(v==='pending')return role==='pending'||role==='off';
  if(v==='config')return role==='config';
  return NAV.some(n=>n.id===v&&roleIn(n.r));
}
function buildNav(v){
  const items=NAV.filter(n=>n.g||roleIn(n.r)),out=[];
  items.forEach((n,i)=>{if(!n.g||items.slice(i+1).some(x=>!x.g))out.push(n)});
  $('nav').innerHTML=out.map(n=>n.g?`<div class="ng">${n.g[0]} · ${n.g[1]}</div>`
    :`<a class="ni" href="#${n.id}"${n.id===v?' aria-current="page"':''}><span class="nl">${esc(n.ar)} · ${esc(n.en)}</span>${n.b?`<b class="badge" data-b="${n.b}" hidden></b>`:''}</a>`).join('');
  const cur=out.find(n=>n.id===v);
  $('pageTitle').textContent=cur?cur.ar+' · '+cur.en:'';
  document.body.classList.toggle('nonav',!out.some(n=>n.id));
  if(!out.some(n=>n.id))setMenu(false);
  drawWho();updateBadges();
}
function drawWho(){
  const r=ROLE_L[role],show=fbUser&&r&&!['pending','off'].includes(role);
  const lbl=show?L(r[0],r[1])+(['head','cashier'].includes(role)&&myDept()?' — '+deptL(myDept()):''):'';
  $('who').innerHTML=fbUser?`<b>${esc(myName())}</b>${esc(lbl)}`:'';
}
function updateBadges(){
  const c={open:isMgmt()?allItems().filter(x=>(x.t==='inc'&&x.status!=='done')||x.t==='quick').length:0,unread:unreadCount(),pend:role==='owner'?Object.values(users).filter(u=>u.role==='pending').length:0};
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

/* ---------- data for the new parts ---------- */
let deptMoney={},moneyReady={},deptStaff={},staffReady={},msgs=[],msgReady=false;
/* msgs: for the main user, the messages he sent; for everyone else, their inbox */
const fileCache={},pdfUrl={};
function allMoney(){const o=[];for(const d in deptMoney)deptMoney[d].forEach(x=>o.push(x));return o}
function allStaff(){const o=[];for(const d in deptStaff)deptStaff[d].forEach(x=>o.push(x));return o}
const moneyLoaded=()=>inDeptRole()?!!moneyReady[myDept()]:DEPTS.every(d=>moneyReady[d.id]);
const staffLoaded=()=>role==='head'?!!staffReady[myDept()]:DEPTS.every(d=>staffReady[d.id]);
const unreadCount=()=>role==='owner'||!fbUser?0:msgs.filter(m=>!m.read).length;
function subColl(name,store,ready,d,days){
  const from=addDays(bizDate(),-days);
  dataSubs.push(fs.collection(`depts/${d}/${name}`).where('date','>=',from).orderBy('date','desc').limit(2000).onSnapshot(META,s=>{
    store[d]=s.docs.map(x=>({id:x.id,_dept:d,...x.data()})).sort((a,b)=>(b.at||0)-(a.at||0));
    if(!s.metadata.fromCache)ready[d]=true;render()},fail));
}
function subMsgs(){
  const q=role==='owner'?fs.collection('messages'):fs.collection(`users/${fbUser.uid}/inbox`);
  dataSubs.push(q.orderBy('at','desc').limit(150).onSnapshot(META,s=>{msgs=s.docs.map(x=>({id:x.id,...x.data()}));if(!s.metadata.fromCache)msgReady=true;render()},fail));
}
function resetExtra(){deptMoney={};moneyReady={};deptStaff={};staffReady={};msgs=[];msgReady=false}
function startExtra(){
  if(isMgmt())DEPTS.forEach(d=>{subColl('money',deptMoney,moneyReady,d.id,WINDOW_MONEY);subColl('staff',deptStaff,staffReady,d.id,WINDOW_MONEY)});
  else if(role==='head'&&myDept()){subColl('money',deptMoney,moneyReady,myDept(),WINDOW_HEAD);subColl('staff',deptStaff,staffReady,myDept(),WINDOW_HEAD)}
  else if(role==='cashier'&&myDept())subColl('money',deptMoney,moneyReady,myDept(),WINDOW_HEAD);
  else if(isAcc())DEPTS.forEach(d=>subColl('money',deptMoney,moneyReady,d.id,WINDOW_MONEY));
  else if(isHR())DEPTS.forEach(d=>subColl('staff',deptStaff,staffReady,d.id,WINDOW_MONEY));
  if(fbUser)subMsgs();
}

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
$('c_dept').innerHTML=opts(DEPT_O.filter(d=>deptOf(d[0]).sales));
$('b_dept').innerHTML=opts(DEPT_O);$('p_dept').innerHTML=opts(DEPT_O);
$('c_shift').innerHTML=opts(SHIFTS,'',CHOOSE);
$('b_paid').innerHTML=opts(PAID,'',CHOOSE);
$('p_type').innerHTML=opts(PEN,'',CHOOSE);
$('fDept').innerHTML=opts(DEPT_O,'','كل الأقسام · All');$('pDeptF').innerHTML=opts(DEPT_O,'','كل الأقسام · All');
$('pTypeF').innerHTML=opts(PEN,'','كل الأنواع · All types');
const cPick=makePicker('c'),bPick=makePicker('b'),mPick=makePicker('m');
const mRec=makeRecorder('m');
function extraDefaults(){
  const d=bizDate();
  ['c_date','b_date','p_date'].forEach(id=>{if(!$(id).value||$(id).value<addDays(d,-1))$(id).value=d});
  const lock=inDeptRole(),dep=myDept();
  [['c_dept'],['b_dept'],['p_dept']].forEach(([id])=>{
    if(lock&&dep&&[...$(id).options].some(o=>o.value===dep))$(id).value=dep;
    else if(!lock){let k='';try{k=localStorage.getItem('kq-dept')||''}catch(err){}if(k&&[...$(id).options].some(o=>o.value===k))$(id).value=k}
    $(id).disabled=lock;
  });
  if($('c_name').dataset.uid!==(fbUser&&fbUser.uid)||!val('c_name')){$('c_name').value=myName();$('c_name').dataset.uid=fbUser?fbUser.uid:''}
  penBoxes();calcCash();
  $('empList').innerHTML=[...new Set(allStaff().map(x=>String(x.emp||'').trim()).filter(Boolean))].map(n=>`<option value="${esc(n)}"></option>`).join('');
}

/* ---------- cashier shift report (like the paper Daily Report, section 1) ---------- */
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
  const T=calcCash();
  if(!T.any){say('cMsg','أدخل مبالغ المبيعات · Enter the sales amounts',1);$('c_cash').focus();return}
  if(T.foodics==null){say('cMsg','أدخل صافي المبيعات في فودكس · Enter the net sales per Foodics',1);$('c_foodics').focus();return}
  if(T.diff&&Math.abs(T.diff)>=0.01&&!val('c_mnote')){say('cMsg','اكتب سبب الفرق · Explain the difference',1);$('c_mnote').focus();return}
  const dept=inDeptRole()?myDept():$('c_dept').value;
  if(!deptOf(dept).sales){say('cMsg','اختر فرعاً فيه كاشير · Choose a branch with a cashier',1);return}
  const btn=$('cBtn');btn.disabled=true;say('cMsg','جاري الإرسال… · Sending…');
  try{
    const fr=await saveFiles(`depts/${dept}/mfiles`,cPick.items);
    const doc=Object.assign({t:'cash',date:$('c_date').value||bizDate(),at:Date.now(),dept,uid:fbUser.uid,byName:myName(),cashier:val('c_name')||myName(),shift:$('c_shift').value},T.v,
      {card:T.B,apps:T.C,total:T.actual,foodics:T.foodics,diff:T.diff,note:val('c_mnote'),orders:num($('c_orders').value),notes:val('c_notes'),files:fr.files,void:false});
    const r=await save(fs.collection(`depts/${dept}/money`).doc(),doc);
    SALES_IDS.concat(['foodics','orders','mnote','notes']).forEach(k=>$('c_'+k).value='');$('c_shift').value='';
    cPick.clear();calcCash();saveDraft();
    say('cMsg',r==='queued'||fr.queued?QUEUED:fr.big?'أُرسل التقرير، لكن ملف PDF كان كبيراً جداً · Report sent, but a PDF was too large':fr.lost?'أُرسل التقرير بدون بعض المرفقات · Report sent without some attachments':'تم إرسال تقرير الكاشير ✓ · Cash report sent',!!(fr.big||fr.lost));
    scrollTo({top:0,behavior:'smooth'});
  }catch(err){say('cMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- purchases with an outside bill ---------- */
$('fb').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  const amount=num($('b_amount').value);
  if(!val('b_what')){say('bMsg','اكتب ماذا اشتريت · Write what you bought',1);$('b_what').focus();return}
  if(!(amount>0)){say('bMsg','أدخل المبلغ بالضبط · Enter the exact amount',1);$('b_amount').focus();return}
  if(!bPick.items.length){say('bMsg','صورة الفاتورة مطلوبة · The bill photo is required',1);return}
  const dept=inDeptRole()?myDept():$('b_dept').value;
  const btn=$('bBtn');btn.disabled=true;say('bMsg','جاري الإرسال… · Sending…');
  try{
    const fr=await saveFiles(`depts/${dept}/mfiles`,bPick.items);
    if(!fr.files.length){say('bMsg','لم نتمكن من حفظ صورة الفاتورة، حاول مرة ثانية · The bill photo couldn\'t be saved, try again',1);return}
    const r=await save(fs.collection(`depts/${dept}/money`).doc(),{t:'buy',date:$('b_date').value||bizDate(),at:Date.now(),dept,uid:fbUser.uid,byName:myName(),
      what:val('b_what'),shop:val('b_shop'),amount,paid:$('b_paid').value,note:val('b_note'),files:fr.files,void:false});
    ['b_what','b_shop','b_amount','b_note'].forEach(id=>$(id).value='');$('b_paid').value='';bPick.clear();saveDraft();
    say('bMsg',r==='queued'||fr.queued?QUEUED:'تم إرسال المشتريات ✓ · Purchase sent');
    scrollTo({top:0,behavior:'smooth'});
  }catch(err){say('bMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- staff penalties (only HR and management read them) ---------- */
function penBoxes(){const t=$('p_type').value;$('p_amountBox').hidden=t!=='deduct';$('p_daysBox').hidden=t!=='suspend'}
$('p_type').addEventListener('change',penBoxes);
$('fp').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!fs||!fbUser)return;
  const t=$('p_type').value;
  if(!val('p_emp')){say('pMsg','اكتب اسم الموظف · Write the employee\'s name',1);$('p_emp').focus();return}
  if(!t){say('pMsg','اختر نوع الجزاء · Choose the penalty',1);$('p_type').focus();return}
  if(!val('p_what')){say('pMsg','اكتب ماذا حدث · Write what happened',1);$('p_what').focus();return}
  if(t==='deduct'&&!(num($('p_amount').value)>0)){say('pMsg','أدخل مبلغ الخصم · Enter the deduction amount',1);$('p_amount').focus();return}
  const dept=role==='head'?myDept():$('p_dept').value;
  const btn=$('pBtn');btn.disabled=true;say('pMsg','جاري الإرسال… · Sending…');
  try{
    const r=await save(fs.collection(`depts/${dept}/staff`).doc(),{t:'pen',date:$('p_date').value||bizDate(),at:Date.now(),dept,uid:fbUser.uid,byName:myName(),
      emp:val('p_emp'),type:t,what:val('p_what'),amount:t==='deduct'?num($('p_amount').value):null,days:t==='suspend'?num($('p_days').value):null});
    ['p_emp','p_what','p_amount','p_days'].forEach(id=>$(id).value='');$('p_type').value='';penBoxes();saveDraft();
    say('pMsg',r==='queued'?QUEUED:'تم الإرسال ✓ · Sent');
    scrollTo({top:0,behavior:'smooth'});
  }catch(err){say('pMsg',errText(err),1)}finally{btn.disabled=false}
});

/* ---------- cards for the new records ---------- */
function moneyActions(x){
  const mine=fbUser&&x.uid===fbUser.uid,canChk=isAcc()||isMgmt();let h='';
  if(x.void)return '';
  if(x.chk)h+=`<div class="reply">✓ تمت المراجعة · Checked<span data-raw>${x.chkBy?' — '+esc(x.chkBy):''}${x.chkNote?'<br>'+esc(x.chkNote):''}</span></div>`;
  if(canChk&&!x.chk)h+=`<div class="resolve"><input data-chknote data-keep="chk" aria-label="ملاحظة المراجعة · Check note" placeholder="ملاحظة (اختياري) · Note (optional)"><button class="btn small" type="button" data-chk>تمت المراجعة ✓ · Mark checked</button></div>`;
  if(canChk&&x.chk)h+='<div><button class="btn ghost small" type="button" data-unchk>إلغاء المراجعة · Undo check</button></div>';
  if(mine&&!x.chk&&inDeptRole())h+='<div><button class="x" type="button" data-void>إلغاء · Cancel this</button></div>';
  return h;
}
function cashCard(c){
  const d=c._dept||c.dept,base=`depts/${d}/mfiles`,tags=['<span class="tag">تقرير الكاشير · Cash report</span>'];
  if(c.shift)tags.push(`<span class="tag">${esc(lab(SHIFTS,c.shift))}</span>`);
  if(num(c.diff))tags.push(`<span class="tag ${c.diff<0?'r':'a'}">الفرق ${esc(sgn(c.diff))} · Difference ${esc(sgn(c.diff))}</span>`);
  if(c.chk)tags.push('<span class="tag ok">✓ تمت المراجعة · Checked</span>');
  if(c.void)tags.push('<span class="tag r">ملغي · Cancelled</span>');
  const net=cashSales(c),M=(ar,en,v)=>v==null||v===''?'':`<span class="nw">${esc(L(ar,en))} <b>${esc(sar(num(v)))}</b></span>`;
  const line=[M('كاش','Cash',c.cash),M('شبكة','Card',c.card),M('تطبيقات','Apps',c.apps),c.orders!=null?`<span class="nw">${esc(L(`${c.orders} طلب`,`${c.orders} orders`))}</span>`:''].filter(Boolean).join(' · ');
  const det=[['الكاش · Cash (A)',c.cash],...PAY.filter(p=>p[0]!=='cash'&&num(c[p[0]])).map(p=>[p[1]+' · '+p[2],c[p[0]]]),['الفعلي · Actual (A+B+C)',c.total],['فودكس · Foodics',c.foodics]].filter(r=>num(r[1])!=null);
  return `<article class="iss money${c.void?' done':''}" data-col="money" data-dept="${esc(d)}" data-id="${esc(c.id||'')}">
    <div class="top">${tags.join('')}${net!=null?`<b class="amt">${esc(sar(net))} SAR</b>`:''}</div>
    <div class="meta">${esc(deptS(d))} · ${esc(c.date)} ${esc(fmtTime(c.at))} · ${esc(c.cashier||c.byName||'')}</div>
    ${line?`<div class="mline" data-raw>${line}</div>`:''}
    ${c.note?`<div class="kv1"><span class="lbl">سبب الفرق · Reason for the difference</span><p class="txt">${esc(c.note)}</p></div>`:''}
    ${c.notes?`<p class="txt">${esc(c.notes)}</p>`:''}
    ${filesHTML(c.files,base)}
    <details class="more"><summary>كل المبالغ · All amounts</summary><div class="kv">${det.map(r=>`<div><span>${esc(r[0])}</span>${esc(sar(num(r[1])))}</div>`).join('')}</div></details>
    ${moneyActions(c)}</article>`;
}
function buyCard(b){
  const d=b._dept||b.dept,base=`depts/${d}/mfiles`,tags=['<span class="tag">مشتريات · Purchase</span>'];
  if(b.paid)tags.push(`<span class="tag">${esc(lab(PAID,b.paid))}</span>`);
  if(b.chk)tags.push('<span class="tag ok">✓ تمت المراجعة · Checked</span>');
  if(b.void)tags.push('<span class="tag r">ملغي · Cancelled</span>');
  return `<article class="iss money buy${b.void?' done':''}" data-col="money" data-dept="${esc(d)}" data-id="${esc(b.id||'')}">
    <div class="top">${tags.join('')}<b class="amt">${esc(sar(num(b.amount)))} SAR</b></div>
    <div class="meta">${esc(deptS(d))} · ${esc(b.date)} ${esc(fmtTime(b.at))} · ${esc(b.byName||'')}</div>
    <p class="txt"><b>${esc(b.what||'')}</b>${b.shop?' — '+esc(b.shop):''}</p>
    ${b.note?`<p class="txt">${esc(b.note)}</p>`:''}
    ${filesHTML(b.files,base)}${moneyActions(b)}</article>`;
}
function penCard(p){
  const d=p._dept||p.dept,cls={deduct:'r',suspend:'r',written:'a'}[p.type]||'',tags=[`<span class="tag ${cls}">${esc(lab(PEN,p.type))}</span>`];
  if(p.type==='deduct'&&num(p.amount))tags.push(`<span class="tag r">${esc(sar(num(p.amount)))} SAR</span>`);
  if(p.type==='suspend'&&num(p.days))tags.push(`<span class="tag r">${esc(String(p.days))} أيام · ${esc(String(p.days))} days</span>`);
  if(p.hr)tags.push('<span class="tag ok">✓ سجلتها الموارد البشرية · Recorded by HR</span>');
  const can=isHR()||isMgmt();let act='';
  if(p.hr)act+=`<div class="reply">✓ تم التسجيل · Recorded<span data-raw>${p.hrBy?' — '+esc(p.hrBy):''}${p.hrNote?'<br>'+esc(p.hrNote):''}</span></div>${can?'<div><button class="btn ghost small" type="button" data-hrundo>إلغاء التسجيل · Undo</button></div>':''}`;
  else if(can)act+='<div class="resolve"><input data-hrnote data-keep="hr" aria-label="ملاحظة الموارد البشرية · HR note" placeholder="ملاحظة (اختياري) · Note (optional)"><button class="btn small" type="button" data-hrok>تم التسجيل ✓ · Mark recorded</button></div>';
  return `<article class="iss pen" data-col="staff" data-dept="${esc(d)}" data-id="${esc(p.id||'')}">
    <div class="top">${tags.join('')}</div>
    <div class="meta">${esc(deptS(d))} · ${esc(p.date)} · ${esc(p.byName||'')}</div>
    <h4 class="emp" data-raw>${esc(p.emp||'')}</h4>
    ${p.what?`<p class="txt">${esc(p.what)}</p>`:''}${act}</article>`;
}
function anyCard(x,mode){return x.t==='inc'?incCard(x,mode||'head'):x.t==='quick'?quickCard(x,mode||'head'):x.t==='rep'?repCard(x):x.t==='cash'?cashCard(x):x.t==='buy'?buyCard(x):x.t==='pen'?penCard(x):''}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-chk],[data-unchk],[data-void],[data-hrok],[data-hrundo]');
  if(!b||!fs)return;
  const card=b.closest('[data-col]');if(!card)return;
  if(b.matches('[data-void]')&&b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent='اضغط مرة ثانية للتأكيد · Tap again to confirm';setTimeout(()=>{if(b.isConnected){b.dataset.armed='';b.textContent='إلغاء · Cancel this'}},4000);return}
  const ref=fs.doc(`depts/${card.dataset.dept}/${card.dataset.col}/${card.dataset.id}`),inp=card.querySelector('[data-chknote],[data-hrnote]');
  b.disabled=true;
  try{
    if(b.matches('[data-chk]'))await ref.update({chk:true,chkAt:Date.now(),chkBy:myName(),chkNote:inp?inp.value.trim():''});
    else if(b.matches('[data-unchk]'))await ref.update({chk:false,chkAt:null,chkBy:'',chkNote:''});
    else if(b.matches('[data-void]'))await ref.update({void:true,voidAt:Date.now()});
    else if(b.matches('[data-hrok]'))await ref.update({hr:true,hrAt:Date.now(),hrBy:myName(),hrNote:inp?inp.value.trim():''});
    else await ref.update({hr:false,hrAt:null,hrBy:'',hrNote:''});
  }catch(err){b.disabled=false;note(errText(err))}
});

/* ---------- home for heads and cashiers ---------- */
function homeButtons(){
  const B=(href,cls,t,s)=>`<a class="bigbtn ${cls}" href="#${href}"><b>${t}</b><span>${s}</span></a>`,out=[];
  if(role==='head'){
    out.push(B('quick','quick wide','ملاحظة سريعة · Quick note','وقت الزحمة: صورة وصوت الآن، والتفاصيل بعدين · Rush time: photo and voice now, details later'));
    out.push(B('incident','','+ ملاحظة · Log a note','طبق خطأ، طلب مجاني، إتلاف… · Wrong plate, free order, wasted order…'));
  }
  if(role==='cashier'||salesHead())out.push(B('cash',role==='cashier'?'wide':'','تقرير الكاشير · Cash report','نهاية الوردية: الكاش والشبكة والتطبيقات · End of shift: cash, card and apps'));
  out.push(B('buy','buy','مشتريات · Purchase','فاتورة من خارج المورد: صورة ومبلغ · Outside bill: photo and exact amount'));
  if(role==='head'){
    out.push(B('pen','pen','جزاء موظف · Staff penalty','تراه الموارد البشرية والإدارة فقط · Only HR and management see it'));
    out.push(B('report','alt','تقرير نهاية اليوم · End-of-day report','العمليات والهدر · Operations and waste'));
  }
  return out.join('');
}
function renderHome(){
  const d=bizDate(),h=new Date().getHours(),dep=myDept(),head=role==='head';
  const notes=deptNotes[dep]||[],money=deptMoney[dep]||[],staff=deptStaff[dep]||[],un=unreadCount();
  $('hDept').textContent=dname(dep);
  $('hMsg').innerHTML=un?`<a class="msgbar" href="#messages">${esc(L(`رسائل جديدة من الإدارة: ${un}`,un===1?'1 new message from management':`${un} new messages from management`))}</a>`:'';
  if(head){
    const sent=notes.some(x=>x.t==='rep'&&x.date===d),n=notes.filter(x=>x.t==='inc'&&x.date===d).length,quick=notes.filter(x=>x.t==='quick');
    $('hStateL').textContent='تقرير اليوم · Today\'s report';
    $('hState').textContent=sent?'✓ تم الإرسال · Sent':'✗ لم يُرسل بعد · Not sent yet';$('hState').className='state '+(sent?'ok':'no');
    $('hCount').textContent=L(`ملاحظات اليوم: ${n}`+(quick.length?` — لم تكتمل: ${quick.length}`:''),(n===1?'1 note today':`${n} notes today`)+(quick.length?`, ${quick.length} to finish`:''));
    $('hQuick').innerHTML=quick.length?'<h3 class="h">ملاحظات لم تكتمل <span class="en">Notes to finish</span></h3>'+quick.map(q=>quickCard(q,'head')).join(''):'';
    $('remind').hidden=sent||(h>=5&&h<21);
  }else{
    const today=money.filter(x=>x.t==='cash'&&x.date===d&&!x.void),own=today.filter(x=>x.uid===(fbUser&&fbUser.uid));
    $('hStateL').textContent='تقرير ورديتك · Your shift report';
    $('hState').textContent=own.length?'✓ تم الإرسال · Sent':'✗ لم يُرسل بعد · Not sent yet';$('hState').className='state '+(own.length?'ok':'no');
    $('hCount').textContent=L(`تقارير الكاشير في القسم اليوم: ${today.length}`,today.length===1?'1 cash report from the branch today':`${today.length} cash reports from the branch today`);
    $('hQuick').innerHTML='';$('remind').hidden=true;
  }
  $('hBig').innerHTML=homeButtons();
  const latest=(head?[...notes.filter(x=>x.t!=='quick'),...money,...staff]:money).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,6);
  $('hList').innerHTML=waiting(head?loaded():moneyLoaded(),latest.map(x=>anyCard(x)).join(''),'لم يُرسل شيء بعد · Nothing sent yet');
}
function renderMine(){
  const dep=myDept(),head=role==='head';
  $('mineTitle').innerHTML=head?'كل ما أرسله قسمك <span class="en">Everything your department sent</span>':'تقارير الكاشير والمشتريات <span class="en">Cash reports and purchases</span>';
  $('mineHint').textContent=head?'يراها قسمك والإدارة. المال يراه المحاسب، والجزاءات تراها الموارد البشرية. ردود الإدارة تظهر هنا · Your department and management see these. The accountant sees the money and HR sees the penalties. Management replies show here.'
    :'يراها رئيس القسم والإدارة والمحاسب · Your head of department, management and the accountant see these.';
  const all=(head?[...(deptNotes[dep]||[]),...(deptMoney[dep]||[]),...(deptStaff[dep]||[])]:(deptMoney[dep]||[])).sort((a,b)=>(b.at||0)-(a.at||0));
  $('mList').innerHTML=waiting(head?loaded():moneyLoaded(),all.map(x=>anyCard(x)).join(''),'لم يُرسل شيء بعد · Nothing sent yet');
}

/* ---------- money for the Today screen ---------- */
function todayMoney(d){
  const m=allMoney().filter(x=>x.date===d&&!x.void),buys=m.filter(x=>x.t==='buy');
  return DEPTS.filter(dp=>dp.sales).map(dp=>{
    const c=m.filter(x=>x.dept===dp.id&&x.t==='cash'),s=sum(c,x=>num(x.foodics)!=null?x.foodics:x.total),df=sum(c,x=>x.diff);
    return `<a class="dep ${c.length?'done':'miss'}" href="#finance"><b>${esc(deptL(dp.id))}</b>
      <div class="st">${c.length?`تقارير الكاشير: ${c.length} · Cash reports: ${c.length}`:'لا يوجد تقرير كاشير بعد · No cash report yet'}</div>
      ${c.length?`<small data-raw>${esc(sar(s))} SAR${df?` <span class="${df<0?'neg':'pos'}">(${esc(sgn(df))})</span>`:''}</small>`:''}</a>`;
  }).join('')+`<a class="dep${buys.length?' done':''}" href="#finance"><b>${esc(L('المشتريات','Purchases'))}</b><div class="st">${buys.length?`فواتير: ${buys.length} · Bills: ${buys.length}`:'لا توجد مشتريات · No purchases'}</div>${buys.length?`<small data-raw>${esc(sar(sum(buys,x=>x.amount)))} SAR</small>`:''}</a>`;
}

/* ---------- finance: cash reports and purchases (main user, management, accountant) ---------- */
function setRange(fromId,toId,n){const t=bizDate();$(toId).value=n===1?addDays(t,-1):t;$(fromId).value=n===0?t:n===1?addDays(t,-1):addDays(t,-(n-1))}
function chipRange(box,fromId,toId,after){
  $(box).addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c)return;setRange(fromId,toId,+c.dataset.p);$(box).querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===c?'true':'false'));after()});
  [fromId,toId].forEach(i=>$(i).addEventListener('change',()=>{$(box).querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed','false'));after()}));
}
setRange('fFrom','fTo',7);setRange('pFrom','pTo',30);
chipRange('fChips','fFrom','fTo',()=>renderFinance());chipRange('pChips','pFrom','pTo',()=>renderPenalties());
['fDept','fType','fOnly'].forEach(i=>$(i).addEventListener('change',()=>renderFinance()));
['pDeptF','pTypeF'].forEach(i=>$(i).addEventListener('change',()=>renderPenalties()));
$('pSearch').addEventListener('input',()=>renderPenalties());
function financeRows(list){
  const rows=new Map();
  list.forEach(x=>{const k=x.date+'|'+x.dept;let r=rows.get(k);if(!r){r={date:x.date,dept:x.dept,n:0,cash:0,card:0,apps:0,total:0,foodics:0,diff:0,buy:0,nb:0};rows.set(k,r)}
    if(x.t==='cash'){r.n++;r.cash+=num(x.cash)||0;r.card+=num(x.card)||0;r.apps+=num(x.apps)||0;r.total+=num(x.total)||0;r.foodics+=cashSales(x)||0;r.diff+=num(x.diff)||0}else if(x.t==='buy'){r.buy+=num(x.amount)||0;r.nb++}});
  const ix=id=>DEPTS.findIndex(d=>d.id===id);
  return [...rows.values()].sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:ix(a.dept)-ix(b.dept));
}
function renderFinance(){
  const from=$('fFrom').value,to=$('fTo').value,dp=$('fDept').value,ty=$('fType').value,only=$('fOnly').checked;
  $('fWin').hidden=!from||from>=addDays(bizDate(),-WINDOW_MONEY);
  const all=allMoney().filter(x=>x.date>=from&&x.date<=to&&(!dp||x.dept===dp)),live=all.filter(x=>!x.void);
  const cash=live.filter(x=>x.t==='cash'),buys=live.filter(x=>x.t==='buy');
  const S=k=>sum(cash,c=>c[k]),sales=sum(cash,cashSales),diff=sum(cash,c=>c.diff),short=cash.reduce((t,c)=>t+Math.min(0,num(c.diff)||0),0),purch=sum(buys,b=>b.amount);
  const open=live.filter(x=>!x.chk).length;
  $('fFigs').innerHTML=fig(sar(sales),'صافي المبيعات (فودكس) · Net sales (Foodics)',`تقارير الكاشير: ${cash.length} · ${cash.length} cash reports`)
    +fig(sar(S('total')),'الفعلي (أ+ب+ج) · Actual (A+B+C)',`كاش ${sar(S('cash'))}، شبكة ${sar(S('card'))}، تطبيقات ${sar(S('apps'))} · Cash ${sar(S('cash'))}, card ${sar(S('card'))}, apps ${sar(S('apps'))}`)
    +fig(sar(diff),'الفرق عن فودكس · Difference vs Foodics',short<0?`عجز ${sar(short)} · ${sar(short)} short`:'',short<0?'bad':diff?'warn':'good')
    +fig(sar(purch),'المشتريات (ريال) · Purchases (SAR)',`فواتير: ${buys.length} · ${buys.length} bills`,purch?'warn':'')
    +fig(String(open),'بانتظار المراجعة · Not checked yet','',open?'warn':'good');
  const R=financeRows(live);
  const T=R.reduce((t,r)=>{['n','cash','card','apps','total','foodics','diff','buy','nb'].forEach(k=>t[k]+=r[k]);return t},{n:0,cash:0,card:0,apps:0,total:0,foodics:0,diff:0,buy:0,nb:0});
  /* .w columns show on laptops only; .p (the short date) on phones only */
  const cell=(r,k)=>k==='buy'?(r.nb?sar(r.buy):'—'):r.n?sar(r[k]):'—';
  const nums=r=>`<td class="n w">${r.n||'—'}</td><td class="n w">${cell(r,'cash')}</td><td class="n w">${cell(r,'card')}</td><td class="n w">${cell(r,'apps')}</td><td class="n w">${cell(r,'total')}</td><td class="n">${cell(r,'foodics')}</td><td class="n ${r.diff<0?'neg':r.diff>0?'pos':''}">${r.n?esc(sgn(r.diff)):'—'}</td><td class="n">${cell(r,'buy')}</td>`;
  $('fTable').innerHTML=R.length?`<table class="tbl"><thead><tr><th>التاريخ · Date</th><th>القسم · Department</th><th class="w">ورديات · Shifts</th><th class="w">كاش · Cash</th><th class="w">شبكة · Card</th><th class="w">تطبيقات · Apps</th><th class="w">الفعلي · Actual</th><th>فودكس · Foodics</th><th>الفرق · Diff.</th><th>مشتريات · Purchases</th></tr></thead>
    <tbody>${R.map(r=>`<tr><td><span class="w">${esc(r.date)}</span><span class="p">${esc(r.date.slice(5))}</span></td><td>${esc(deptS(r.dept))}</td>${nums(r)}</tr>`).join('')}</tbody>
    <tfoot><tr><td colspan="2">${esc(L('المجموع','Total'))}</td>${nums(T)}</tr></tfoot></table>`:'<p class="muted">لا توجد بيانات في هذه الفترة · No data in this period</p>';
  let list=all.filter(x=>!ty||x.t===ty);if(only)list=list.filter(x=>!x.chk&&!x.void);
  keepTyping('fList',waiting(moneyLoaded(),list.map(x=>x.t==='cash'?cashCard(x):buyCard(x)).join(''),'لا يوجد شيء هنا · Nothing here'));
}
function csvDownload(name,head,rows){
  const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  csvText(name,'\ufeff'+[head.map(q).join(','),...rows.map(r=>r.map(q).join(','))].join('\r\n'));
}
function csvText(name,text){
  if(window.KQ_SAVE){window.KQ_SAVE(name,text);return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
}
$('fCsv').onclick=()=>{
  const from=$('fFrom').value,to=$('fTo').value,dp=$('fDept').value;
  const list=allMoney().filter(x=>x.date>=from&&x.date<=to&&(!dp||x.dept===dp)).sort((a,b)=>a.at-b.at);
  csvDownload(`kenzo-qaf-finance-${from}-to-${to}.csv`,['Date','Time','Department','Type','By','Cashier','Shift','Cash (A)','Mada','Visa','Mastercard','Card (B)','Kenzo App','HungerStation','Jahez','ToYou','Keeta','The Chefz','Apps (C)','Actual (A+B+C)','Foodics','Difference','Reason','Orders','What','Shop','Amount (SAR)','Paid with','Notes','Checked','Checked by','Cancelled'],
    list.map(x=>[x.date,fmtTime(x.at),dname(x.dept),x.t==='cash'?'Cash report':'Purchase',x.byName,x.cashier,x.shift?lab(SHIFTS,x.shift):'',x.cash,x.mada,x.visa,x.mc,x.card,x.kapp,x.hunger,x.jahez,x.toyou,x.keeta,x.chefz,x.apps,x.total,x.foodics,x.diff,x.note,x.orders,x.what,x.shop,x.amount,x.paid?lab(PAID,x.paid):'',x.t==='cash'?x.notes:x.note,x.chk?'Yes':'',x.chkBy,x.void?'Yes':'']));
};

/* ---------- penalties (main user, management, HR) ---------- */
function renderPenalties(){
  const from=$('pFrom').value,to=$('pTo').value,dp=$('pDeptF').value,ty=$('pTypeF').value,q=($('pSearch').value||'').trim().toLowerCase();
  $('pWin').hidden=!from||from>=addDays(bizDate(),-WINDOW_MONEY);
  const list=allStaff().filter(x=>x.date>=from&&x.date<=to&&(!dp||x.dept===dp)&&(!ty||x.type===ty)&&(!q||String(x.emp||'').toLowerCase().includes(q)));
  const cnt=k=>list.filter(x=>x.type===k).length,ded=sum(list.filter(x=>x.type==='deduct'),x=>x.amount),days=sum(list.filter(x=>x.type==='suspend'),x=>x.days),open=list.filter(x=>!x.hr).length;
  $('pFigs').innerHTML=fig(String(list.length),'الجزاءات · Penalties','')
    +fig(String(cnt('verbal')+cnt('written')),'تنبيهات وإنذارات · Warnings',`كتابي: ${cnt('written')} · Written: ${cnt('written')}`)
    +fig(sar(ded),'الخصومات (ريال) · Deductions (SAR)',`عدد: ${cnt('deduct')} · Count: ${cnt('deduct')}`,ded?'warn':'')
    +fig(String(days),'أيام الإيقاف · Suspension days','')
    +fig(String(open),'لم تُسجّل بعد · Not recorded yet','',open?'warn':'good');
  const g=new Map();
  list.forEach(x=>{const k=String(x.emp||'').trim().toLowerCase()+'|'+x.dept;let r=g.get(k);if(!r){r={emp:String(x.emp||'').trim(),dept:x.dept,n:0,ded:0,last:''};g.set(k,r)}r.n++;if(x.type==='deduct')r.ded+=num(x.amount)||0;if(x.date>r.last)r.last=x.date});
  const R=[...g.values()].sort((a,b)=>b.n-a.n||b.ded-a.ded);
  $('pTable').innerHTML=R.length?`<table class="tbl sm"><thead><tr><th>الموظف · Employee</th><th>القسم · Department</th><th>العدد · Count</th><th>الخصومات · Deductions</th><th class="w">آخر مرة · Last</th></tr></thead><tbody>${R.map(r=>`<tr><td data-raw>${esc(r.emp)}</td><td>${esc(deptS(r.dept))}</td><td class="n">${r.n}</td><td class="n">${r.ded?esc(sar(r.ded)):'—'}</td><td class="w">${esc(r.last)}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">لا توجد جزاءات في هذه الفترة · No penalties in this period</p>';
  keepTyping('penList',waiting(staffLoaded(),list.map(penCard).join(''),'لا يوجد شيء هنا · Nothing here'));
}
$('pCsv').onclick=()=>{
  const from=$('pFrom').value,to=$('pTo').value;
  const list=allStaff().filter(x=>x.date>=from&&x.date<=to).sort((a,b)=>a.at-b.at);
  csvDownload(`kenzo-qaf-penalties-${from}-to-${to}.csv`,['Date','Department','Employee','Penalty','Deduction (SAR)','Suspension days','What happened','Logged by','Recorded by HR','HR note'],
    list.map(x=>[x.date,dname(x.dept),x.emp,lab(PEN,x.type),x.amount,x.days,x.what,x.byName,x.hr?(x.hrBy||'Yes'):'',x.hrNote]));
};

/* ---------- messages from the main user ---------- */
const mSel=new Set();
const GROUPS=[['all','الكل','Everyone',()=>true],['head','رؤساء الأقسام','Heads',u=>u.role==='head'],['cashier','الكاشير','Cashiers',u=>u.role==='cashier'],['ceo','الإدارة','Management',u=>u.role==='ceo'],['accountant','المحاسب','Accountant',u=>u.role==='accountant'],['hr','الموارد البشرية','HR',u=>u.role==='hr']];
const ROLE_ORDER=['ceo','head','cashier','accountant','hr'];
const msgPeople=()=>Object.entries(users).filter(([id,u])=>id!==(fbUser&&fbUser.uid)&&ROLE_ORDER.includes(u.role))
  .sort((a,b)=>ROLE_ORDER.indexOf(a[1].role)-ROLE_ORDER.indexOf(b[1].role)||DEPTS.findIndex(d=>d.id===a[1].dept)-DEPTS.findIndex(d=>d.id===b[1].dept)||String(a[1].name||'').localeCompare(String(b[1].name||'')));
const roleText=u=>{const r=ROLE_L[u.role]||[u.role,u.role];return L(r[0],r[1])+(u.dept?' — '+deptL(u.dept):'')};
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
function setFormDefaults(){
  const d=bizDate();
  if(!editing&&(!$('i_date').value||$('i_date').value<addDays(d,-1)))$('i_date').value=d;
  if(!$('r_date').value||$('r_date').value<addDays(d,-1))$('r_date').value=d;
  const head=role==='head';
  let dep=head?myDept():'';
  if(!dep){try{dep=localStorage.getItem('kq-dept')||''}catch(err){}}
  if(dep&&deptOf(dep).en){$('i_dept').value=dep;$('r_dept').value=dep}
  $('i_dept').disabled=head;$('r_dept').disabled=head;
  toggleSales();
}
['i_dept','r_dept'].forEach(id=>$(id).addEventListener('change',e=>{try{localStorage.setItem('kq-dept',e.target.value)}catch(err){}}));

/* ---------- send a note ---------- */
$('fi').addEventListener('submit',async e=>{
  e.preventDefault();
  const k=kindVal();
  if(!k){say('iMsg','اختر ماذا حدث · Choose what happened',1);return}
  if(!val('i_detail')&&!val('i_item')){say('iMsg','اكتب ما حدث · Describe what happened',1);$('i_detail').focus();return}
  if(!fs||!fbUser)return;
  if(iRec.busy()){say('iMsg','أوقف التسجيل أولاً · Stop the recording first',1);return}
  const ed=editing,dept=ed?ed.dept:role==='head'?myDept():$('i_dept').value;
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
  const dept=role==='head'?myDept():$('r_dept').value,date=$('r_date').value||bizDate();
  const btn=$('rBtn');btn.disabled=true;say('rMsg','جاري الإرسال… · Sending…');
  try{
    const id='r_'+date,had=(deptNotes[dept]||[]).some(x=>x.id===id);
    const ops={};
    for(const k in OPS_ID){const el=$(OPS_ID[k]);if(el.closest('[hidden]'))continue;const v=OPS_NUM.has(k)?num(el.value):el.value.trim();if(v!==null&&v!=='')ops[k]=v}
    const doc={t:'rep',date,at:Date.now(),dept,uid:fbUser.uid,byName:myName(),none:$('r_none').checked,ops,
      waste:rDraft.waste.filter(w=>String(w.item||'').trim()).map(w=>({item:String(w.item).trim(),qty:num(w.qty),unit:w.unit,reason:w.reason,value:num(w.value)})),
      low:val('r_low'),notes:val('r_notes')};
    const r=await save(fs.doc(`depts/${dept}/notes/${id}`),doc);
    rDraft={waste:[]};drawRows();
    document.querySelectorAll('#fr input:not([type=checkbox]):not([type=date]),#fr textarea').forEach(el=>{if(!el.dataset.k)el.value=''});
    $('r_none').checked=false;$('r_prefill').textContent='';saveDraft();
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
  const dept=i._dept||i.dept;
  let foot='';
  if(i.status==='done')foot=`<div class="reply"><b>رد الإدارة · Management:</b> ${esc(i.reply||'تم الحل · Solved')}</div>${mode==='mgmt'?'<div><button class="btn ghost small" data-reopen type="button">إعادة فتح · Reopen</button></div>':''}`;
  else if(mode==='mgmt')foot='<div class="resolve"><input aria-label="الحل أو الرد · Solution or reply" placeholder="الحل أو الرد · Solution or reply" data-reply data-keep="reply"><button class="btn small" type="button" data-solve>تم الحل · Mark solved</button></div>';
  else foot='<div class="wait">بانتظار رد الإدارة · Waiting for management</div>';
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
function stats(list,money){
  money=money||[];
  const inc=list.filter(x=>x.t==='inc'),rep=latestReps(list.filter(x=>x.t==='rep'));
  const sd=salesDays(rep,money),buys=money.filter(x=>x.t==='buy'&&!x.void);
  const sales=sd.reduce((t,r)=>t+r.sales,0),orders=sd.reduce((t,r)=>t+(r.orders||0),0);
  /* order accuracy: only mistakes from branches and days whose order count is in (Qaf can report before Taif does) */
  const oKeys=new Set(sd.filter(r=>r.orders).map(r=>deptOf(r.dept).b+'|'+r.date)),hasO=x=>oKeys.has(deptOf(x.dept).b+'|'+x.date);
  const errs=maxCount(inc.filter(hasO),rep.filter(hasO),i=>ERR.has(i.kind),'errors');
  const mistakes=maxCount(inc,rep,i=>ERR.has(i.kind),'errors');
  const acc=orders?Math.max(0,100-errs/orders*100):null;
  const compV=sum(inc.filter(i=>i.kind==='comp'),i=>i.value);
  const wastedV=sum(inc.filter(i=>i.kind==='wasted'||i.kind==='void'),i=>i.value);
  const errV=sum(inc.filter(i=>!['comp','wasted','void'].includes(i.kind)),i=>i.value);
  const wasteV=sum(rep.flatMap(r=>r.waste||[]),w=>w.value);
  const short=sd.reduce((t,r)=>t+r.short,0),variance=sd.reduce((t,r)=>t+r.diff,0);
  const solvedL=inc.filter(i=>i.status==='done');
  const hrs=solvedL.filter(i=>i.doneAt&&i.at).map(i=>(i.doneAt-i.at)/36e5);
  const compl=maxCount(inc,rep,i=>i.kind==='complaint','compl'),praise=sum(rep,r=>r.ops&&r.ops.praise);
  const waits=rep.map(r=>num(r.ops&&r.ops.waitmin)).filter(x=>x!=null);
  return {inc,rep,sd,buys,purch:sum(buys,b=>b.amount),sales,orders,errs,mistakes,acc,compV,wastedV,errV,wasteV,short,variance,loss:compV+wastedV+errV+wasteV-short,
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
function allItems(){const out=[];for(const d in deptNotes)deptNotes[d].forEach(x=>out.push(x));return out}
const headDepts=()=>[...new Set(Object.values(users).filter(u=>u.role==='head'&&u.dept).map(u=>u.dept))];
const sortInc=(a,b)=>((a.status==='done')-(b.status==='done'))||(isUrgent(b)-isUrgent(a))||((b.urg==='med')-(a.urg==='med'))||(b.at-a.at);
const loaded=()=>role==='head'?!!deptReady[myDept()]:DEPTS.every(d=>deptReady[d.id]);
function waiting(ready,html,empty){return html||(!ready?'<div class="empty">جاري التحميل… · Loading…</div>':`<div class="empty">${empty}</div>`)}

/* ---------- views ---------- */
function renderToday(){
  const d=$('tDate').value||bizDate(),items=allItems().filter(x=>x.date===d),st=stats(items,allMoney().filter(x=>x.date===d));
  $('tFigs').innerHTML=figCards(st);
  $('tMoney').innerHTML=todayMoney(d);
  const hd=headDepts();
  $('tDepts').innerHTML=DEPTS.map(dp=>{
    const r=st.rep.find(x=>x.dept===dp.id);
    const st2=r?[`✓ أُرسل ${fmtTime(r.at)}${r.byName?' — '+r.byName:''}`,`Sent ${fmtTime(r.at)}`]:hd.includes(dp.id)?['✗ لم يُرسل بعد','Not sent yet']:['لم ينضم رئيس القسم بعد','No head has joined yet'];
    return `<div class="dep ${r?'done':'miss'}"><b>${esc(deptL(dp.id))}</b><div class="st">${esc(st2[0])}<span class="en" dir="ltr">${esc(st2[1])}</span></div></div>`;
  }).join('');
  keepTyping('tInc',waiting(loaded(),items.filter(x=>x.t==='quick').sort((a,b)=>b.at-a.at).map(q=>quickCard(q,'mgmt')).join('')+st.inc.slice().sort(sortInc).map(i=>incCard(i,'mgmt')).join(''),'لا توجد ملاحظات لهذا اليوم · No notes for this day'));
  $('tRep').innerHTML=waiting(loaded(),st.rep.sort((a,b)=>b.at-a.at).map(repCard).join(''),'لا توجد تقارير لهذا اليوم · No reports for this day');
}
function renderNotes(){
  const k=$('nKind').value,dp=$('nDept').value,f=$('nFrom').value,t=$('nTo').value;
  const list=allItems().filter(x=>x.t==='inc'&&(nFilter==='all'||(nFilter==='done'?x.status==='done':x.status!=='done'))&&(!k||x.kind===k)&&(!dp||x.dept===dp)&&(!f||x.date>=f)&&(!t||x.date<=t)).sort(sortInc);
  const qk=nFilter==='done'||k?[]:allItems().filter(x=>x.t==='quick'&&(!dp||x.dept===dp)&&(!f||x.date>=f)&&(!t||x.date<=t)).sort((a,b)=>b.at-a.at);
  keepTyping('nList',waiting(loaded(),qk.map(q=>quickCard(q,'mgmt')).join('')+list.map(i=>incCard(i,'mgmt')).join(''),nFilter==='open'?'لا توجد ملاحظات مفتوحة ✓ · No open notes':'لا يوجد شيء هنا · Nothing here'));
}
function renderAnalysis(){
  const from=$('aFrom').value,to=$('aTo').value,br=$('aBranch').value;
  if(!from||!to||from>to){$('aLead').textContent='اختر فترة صحيحة · Choose a valid period';return}
  const inRange=x=>x.date>=from&&x.date<=to&&(!br||deptOf(x.dept).b===br);
  const items=allItems().filter(inRange);
  const st=stats(items,allMoney().filter(inRange)),days=daysBetween(from,to);
  $('aWin').hidden=from>=addDays(bizDate(),-WINDOW_MGMT);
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
  document.querySelectorAll('#pList [data-uid][data-dirty]').forEach(b=>{keep[b.dataset.uid]={r:b.querySelector('[data-role]').value,d:b.querySelector('[data-dept]').value}});
  renderTeamRows();
  for(const id in keep){const b=document.querySelector(`#pList [data-uid="${CSS.escape(id)}"]`);if(!b)continue;b.dataset.dirty='1';b.querySelector('[data-role]').value=keep[id].r;b.querySelector('[data-dept]').value=keep[id].d;b.querySelector('[data-deptbox]').hidden=!DEPT_ROLES.includes(keep[id].r)}
}
function renderTeamRows(){
  const ids=Object.keys(users).sort((a,b)=>((users[a].role==='pending')?0:1)-((users[b].role==='pending')?0:1)||String(users[a].name||'').localeCompare(String(users[b].name||'')));
  $('pList').innerHTML=ids.length?ids.map(id=>{
    const u=users[id];
    if(u.role==='owner')return `<div class="person"><div><b>${esc(u.name||u.email)}</b><div class="muted">${esc(u.email||'')} · ${esc(L('المستخدم الرئيسي','Main user'))}</div></div></div>`;
    return `<div class="person" data-uid="${esc(id)}"><div><b>${esc(u.name||L('بدون اسم','No name'))}</b>${u.role==='pending'?'<span class="pill">جديد · New</span>':''}<div class="muted" dir="ltr" style="text-align:start">${esc(u.email||'')}</div></div>
      <div class="grid"><div><label for="ro_${esc(id)}">الدور · Role</label><select id="ro_${esc(id)}" data-role>${opts(ROLES,u.role||'pending')}</select></div>
      <div${DEPT_ROLES.includes(u.role)?'':' hidden'} data-deptbox><label for="de_${esc(id)}">القسم · Department</label><select id="de_${esc(id)}" data-dept>${opts(DEPT_O,u.dept||'',CHOOSE)}</select></div>
      <div><button class="btn small" type="button" data-saveuser>حفظ · Save</button> <span class="msg" data-umsg role="status"></span></div></div></div>`;
  }).join(''):'<div class="empty">لم ينضم أحد بعد · Nobody has joined yet</div>';
}
function render(){
  updateBadges();
  ({home:renderHome,mine:renderMine,today:renderToday,notes:renderNotes,analysis:renderAnalysis,summary:renderSummary,team:renderTeam,
    finance:renderFinance,penalties:renderPenalties,messages:renderMessages}[current]||(()=>{}))();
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
  if(v==='incident'||v==='report')setFormDefaults();
  if(v==='report')prefillOps();
  if(v==='cash'||v==='buy'||v==='pen')extraDefaults();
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
  if(fb&&role==='head'&&fs){
    const card=fb.closest('.iss'),q=(deptNotes[card.dataset.dept]||[]).find(x=>x.id===card.dataset.id);
    if(!q)return;
    if(fb.matches('[data-finish]')){startFinish(q);return}
    if(fb.dataset.armed!=='1'){fb.dataset.armed='1';fb.textContent='اضغط مرة ثانية للحذف · Tap again to delete';setTimeout(()=>{if(fb.isConnected){fb.dataset.armed='';fb.textContent='حذف · Delete'}},4000);return}
    fb.disabled=true;
    try{await fs.doc(`depts/${q.dept}/notes/${q.id}`).delete();if(editing&&editing.id===q.id){editing=null;showEditing()}}catch(err){fb.disabled=false;note(errText(err))}
    return;
  }
  const b=e.target.closest('[data-solve],[data-reopen]');
  if(b&&isMgmt()&&fs){
    const card=b.closest('.iss'),ref=fs.doc(`depts/${card.dataset.dept}/notes/${card.dataset.id}`);
    b.disabled=true;
    try{
      if(b.matches('[data-solve]'))await ref.update({status:'done',reply:(card.querySelector('[data-reply]').value||'').trim(),doneAt:Date.now(),doneBy:myName()});
      else await ref.update({status:'open'});
    }catch(err){b.disabled=false;note(errText(err))}
    return;
  }
  const s=e.target.closest('[data-saveuser]');
  if(s&&role==='owner'&&fs){
    const box=s.closest('[data-uid]'),id=box.dataset.uid,r=box.querySelector('[data-role]').value,d=box.querySelector('[data-dept]').value,m=box.querySelector('[data-umsg]');
    if(DEPT_ROLES.includes(r)&&!d){m.textContent='اختر القسم · Choose the department';m.style.color='var(--redt)';return}
    if(r==='cashier'&&!deptOf(d).sales){m.textContent='الكاشير يكون في الصالة أو في قاف · A cashier must be in a service department or Qaf';m.style.color='var(--redt)';return}
    s.disabled=true;
    try{delete box.dataset.dirty;await fs.doc('users/'+id).update({role:r,dept:DEPT_ROLES.includes(r)?d:''});m.textContent='تم ✓ · Saved';m.style.color='var(--ok)'}
    catch(err){m.textContent=errText(err);m.style.color='var(--redt)'}finally{s.disabled=false}
  }
});
document.addEventListener('change',e=>{const box=e.target.closest('#pList [data-uid]');if(!box)return;box.dataset.dirty='1';const r=e.target.closest('[data-role]');if(r)box.querySelector('[data-deptbox]').hidden=!DEPT_ROLES.includes(r.value)});
document.querySelectorAll('#nChips .chip').forEach(c=>c.onclick=()=>{nFilter=c.dataset.s;document.querySelectorAll('#nChips .chip').forEach(x=>x.setAttribute('aria-pressed',x===c?'true':'false'));renderNotes();hydratePhotos()});
['nKind','nDept','nFrom','nTo'].forEach(i=>$(i).addEventListener('change',()=>{renderNotes();hydratePhotos()}));
$('tDate').addEventListener('change',()=>{renderToday();hydratePhotos()});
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
  const ib=$('installBox'),pb=$('pushBox'),active=['head','cashier','accountant','hr','owner','ceo'].includes(role);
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
function stopData(){dataSubs.forEach(f=>{try{f()}catch(err){}});dataSubs=[];deptNotes={};deptReady={};users={};sums=[];sumReady=false;dataKey='';resetExtra()}
const fail=err=>{if(err&&err.code==='permission-denied')return;note('انقطع الاتصال بالبيانات · Lost connection to the data')};
/* Management loads the last 35 days, heads the last 14: enough for the screens, and cheap on the free Firebase plan */
const WINDOW_MGMT=35,WINDOW_HEAD=14;
function subDept(d,days){const from=addDays(bizDate(),-days);dataSubs.push(fs.collection(`depts/${d}/notes`).where('date','>=',from).orderBy('date','desc').limit(2000).onSnapshot(META,s=>{deptNotes[d]=s.docs.map(x=>({id:x.id,_dept:d,...x.data()})).sort((a,b)=>(b.at||0)-(a.at||0));if(!s.metadata.fromCache)deptReady[d]=true;render()},fail))}
function startData(){
  const key=role+'|'+myDept();
  if(key===dataKey)return;
  stopData();dataKey=key;
  if(isMgmt()){
    DEPTS.forEach(d=>subDept(d.id,WINDOW_MGMT));
    dataSubs.push(fs.collection('users').onSnapshot(s=>{users={};s.docs.forEach(d=>{users[d.id]=d.data()});render()},fail));
    dataSubs.push(fs.collection('summaries').orderBy('date','desc').limit(90).onSnapshot(META,s=>{sums=s.docs.map(d=>({id:d.id,...d.data()}));if(!s.metadata.fromCache)sumReady=true;render()},fail));
  }else if(role==='head'&&myDept())subDept(myDept(),WINDOW_HEAD);
  startExtra();
}
function setRole(r){
  role=r;
  $('outBtn').hidden=!fbUser;
  if(['owner','ceo','head','cashier','accountant','hr'].includes(r))startData();else stopData();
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
    cPick.clear();bPick.clear();mPick.clear();mRec.clear();photos.forEach(p=>URL.revokeObjectURL(p.url));photos=[];drawThumbs();
    if(u&&draftUid&&draftUid!==u.uid)resetDrafts();
    if(u)draftUid=u.uid;
    if(!u){if(location.hash)history.replaceState(null,'',location.pathname+location.search);setRole('signedout');return}
    userUnsub=fs.doc('users/'+u.uid).onSnapshot(META,async s=>{
      if(!s.exists){if(!s.metadata.fromCache)await createMe(u);return}
      me=s.data();
      if(me.role!=='owner'&&u.emailVerified&&!triedOwner){triedOwner=true;try{await fs.doc('users/'+u.uid).update({role:'owner'});return}catch(err){}}
      const R=me.role;
      setRole(['owner','ceo','accountant','hr','off'].includes(R)?R:DEPT_ROLES.includes(R)?(me.dept?R:'pending'):'pending');
      listenForeground();
    },err=>{note(errText(err));setRole('pending')});
  });
}
addEventListener('online',()=>note(''));
addEventListener('offline',()=>note('لا يوجد إنترنت. ما ترسله يُحفظ ويُرسل لاحقاً · You are offline. What you send is saved and sent later.'));
showGroups();toggleSales();route();
})();

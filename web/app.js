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
  {id:'kt-k',ar:'كنزو الطائف — المطبخ',en:'Kenzo Taif · Kitchen',b:'taif',sales:false},
  {id:'kt-s',ar:'كنزو الطائف — الصالة',en:'Kenzo Taif · Service',b:'taif',sales:true},
  {id:'km-k',ar:'كنزو مكة — المطبخ',en:'Kenzo Makkah · Kitchen',b:'makkah',sales:false},
  {id:'km-s',ar:'كنزو مكة — الصالة',en:'Kenzo Makkah · Service',b:'makkah',sales:true},
  {id:'ck',ar:'المطبخ المركزي',en:'Main kitchen',b:'ck',sales:false},
  {id:'qaf',ar:'قاف — المقهى',en:'Qaf · Café',b:'qaf',sales:true}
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
const OPS_ID={wait:'r_wait',waitmin:'r_waitmin',peak:'r_peak',cancel:'r_cancel',ret:'r_return',errors:'r_errors',delays:'r_delays',compl:'r_compl',praise:'r_praise',l86:'r_86',reasons:'r_reasons',maint:'r_maint',acc:'r_acc',lost:'r_lost',star:'r_star'};
const OPS_NUM=new Set(['wait','waitmin','cancel','ret','errors','delays','compl','praise']);
const ROLES=[['pending','بانتظار الموافقة','Waiting'],['head','رئيس قسم','Head of department'],['ceo','الرئيس التنفيذي أو الإدارة','CEO or management'],['off','موقوف','Access off']];
const UNITS=['kg','g','portions','pcs','L'];
const CHOOSE='— اختر · Choose —';

const lab=(arr,k)=>{const a=arr.find(x=>x[0]===k);return a?a[1]+' · '+a[2]:(k||'')};
const opts=(arr,sel,blank)=>(blank?`<option value="">${esc(blank)}</option>`:'')+arr.map(a=>`<option value="${esc(a[0])}"${a[0]===sel?' selected':''}>${esc(a[1])} · ${esc(a[2])}</option>`).join('');
const deptOf=id=>DEPTS.find(d=>d.id===id)||{id,ar:id||'—',en:'',b:'',sales:false};
const dname=id=>{const d=deptOf(id);return d.ar+(d.en?' · '+d.en:'')};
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
let rDraft={waste:[],mistakes:[]};
let photos=[];
const photoCache={},voiceCache={};
let qPhotos=[],editing=null;
const isMgmt=()=>role==='owner'||role==='ceo';
const myDept=()=>me&&me.dept||'';
const myName=()=>(me&&me.name)||(fbUser&&fbUser.email)||'';

/* ---------- fill lists ---------- */
$('i_kinds').innerHTML=KINDS.map(k=>`<label class="${k[3]}"><input type="radio" name="i_kind" id="ik_${k[0]}" value="${k[0]}"><span><b>${esc(k[1])}</b>${esc(k[2])}</span></label>`).join('');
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
const mistRow=(m,i)=>`<div class="row" data-l="mistakes" data-i="${i}">
  <div class="rowhead">خطأ ${i+1} · Mistake ${i+1}<button type="button" class="x" data-del>حذف · Remove</button></div>
  <div class="grid">
    <div><label for="rm_w${i}">اسم الموظف · Employee</label><input id="rm_w${i}" data-k="who" value="${esc(m.who)}"></div>
    <div><label for="rm_a${i}">الإجراء المتخذ · Action taken</label><input id="rm_a${i}" data-k="action" value="${esc(m.action)}" placeholder="تنبيه، إنذار، تدريب · warning, training"></div>
  </div>
  <div><label for="rm_t${i}">ماذا حدث؟ · What happened?</label><textarea id="rm_t${i}" data-k="what">${esc(m.what)}</textarea></div></div>`;
function drawRows(){$('r_waste').innerHTML=rDraft.waste.map(wasteRow).join('');$('r_mist').innerHTML=rDraft.mistakes.map(mistRow).join('')}
$('addWaste').onclick=()=>{rDraft.waste.push({item:'',qty:'',unit:'kg',reason:'expired',value:''});drawRows();saveDraft();$('rw_i'+(rDraft.waste.length-1)).focus()};
$('addMist').onclick=()=>{rDraft.mistakes.push({who:'',what:'',action:''});drawRows();saveDraft();$('rm_w'+(rDraft.mistakes.length-1)).focus()};
$('fr').addEventListener('click',e=>{
  if(!e.target.matches('[data-del]'))return;
  const row=e.target.closest('.row');rDraft[row.dataset.l].splice(+row.dataset.i,1);drawRows();saveDraft();
});
$('fr').addEventListener('input',e=>{
  const t=e.target,row=t.closest('.row');
  if(row&&t.dataset.k)rDraft[row.dataset.l][+row.dataset.i][t.dataset.k]=t.value;
  if(/^r_(cash|mada|visa|mc|kapp|hunger|jahez|toyou|keeta|chefz|foodics)$/.test(t.id))calcTotals();
});
$('fr').addEventListener('change',e=>{const t=e.target,row=t.closest('.row');if(row&&t.dataset.k)rDraft[row.dataset.l][+row.dataset.i][t.dataset.k]=t.value;if(t.id==='r_dept')toggleSales();saveDraft()});
function toggleSales(){
  const s=deptOf($('r_dept').value).sales;
  $('r_salesSec').hidden=!s;
  document.querySelectorAll('#fr [data-svc]').forEach(el=>el.hidden=!s);
}
const SALES_IDS=['cash','mada','visa','mc','kapp','hunger','jahez','toyou','keeta','chefz'];
function calcTotals(){
  const v={};SALES_IDS.forEach(k=>v[k]=num($('r_'+k).value));
  const any=SALES_IDS.some(k=>v[k]!=null);
  const B=(v.mada||0)+(v.visa||0)+(v.mc||0),C=(v.kapp||0)+(v.hunger||0)+(v.jahez||0)+(v.toyou||0)+(v.keeta||0)+(v.chefz||0);
  const actual=(v.cash||0)+B+C,foodics=num($('r_foodics').value);
  const variance=any&&foodics!=null?Math.round((actual-foodics)*100)/100:null;
  $('r_B').textContent=any?sar(B):'—';$('r_C').textContent=any?sar(C):'—';$('r_actual').textContent=any?sar(actual):'—';
  const o=$('r_var');o.textContent=variance==null?'—':(variance>0?'+':'')+sar(variance)+' SAR';o.className=variance==null?'':variance<0?'neg':variance>0?'pos':'zero';
  return {v,any,B,C,actual,foodics,variance};
}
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
    <div class="meta">${esc(dname(q.dept))} · ${esc(q.date)} ${esc(fmtTime(q.at))}${q.byName?' · '+esc(q.byName):''}</div>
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
  box.innerHTML=`<b>تكمل ملاحظة سريعة من الساعة ${esc(t)}</b><span class="en" dir="ltr">Finishing a quick note from ${esc(t)}. Choose what happened and write the details.</span>
    ${thumbsHTML(editing.photos,editing.dept)}${voicesHTML(editing.voice,editing.dept)}
    <button type="button" class="link" id="i_unedit">إلغاء الإكمال · Stop finishing</button>`;
  $('i_unedit').onclick=()=>{editing=null;showEditing()};
  hydratePhotos();
}
document.addEventListener('click',e=>{const im=e.target.closest('.thumbs img[data-pid]');if(im&&im.src){$('lbImg').src=im.src;$('lightbox').hidden=false;$('lbClose').focus()}});
$('lbClose').onclick=()=>{$('lightbox').hidden=true};
$('lightbox').addEventListener('click',e=>{if(e.target.id==='lightbox')$('lightbox').hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('lightbox').hidden=true});

/* ---------- drafts ---------- */
const FIELD_SEL='#fi input,#fi select,#fi textarea,#fr input,#fr select,#fr textarea';
function snap(){
  const f={};
  document.querySelectorAll(FIELD_SEL).forEach(e=>{if(!e.id||e.type==='file'||e.dataset.k)return;f[e.id]=(e.type==='checkbox'||e.type==='radio')?e.checked:e.value});
  return {f,rDraft};
}
function restore(o){
  if(!o||!o.f)return;
  if(o.rDraft)rDraft={waste:o.rDraft.waste||[],mistakes:o.rDraft.mistakes||[]};
  drawRows();
  for(const id in o.f){const e=$(id);if(!e)continue;if(e.type==='checkbox'||e.type==='radio')e.checked=!!o.f[id];else if(o.f[id]!=='')e.value=o.f[id]}
  markTiles('i_kinds');showGroups();toggleSales();calcTotals();
}
let sdT=null;
function saveDraft(){clearTimeout(sdT);sdT=setTimeout(()=>{try{localStorage.setItem('kq-draft',JSON.stringify(snap()))}catch(err){}},400)}
document.addEventListener('input',e=>{if(e.target.closest('#fi,#fr'))saveDraft()});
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
  const dept=role==='head'?myDept():$('r_dept').value,date=$('r_date').value||bizDate(),d=deptOf(dept);
  const T=calcTotals();
  if(d.sales&&T.variance&&Math.abs(T.variance)>=0.01&&!val('r_mnote')){say('rMsg','اكتب سبب الفرق عن فودكس · Explain the variance against Foodics',1);$('r_mnote').focus();return}
  const btn=$('rBtn');btn.disabled=true;say('rMsg','جاري الإرسال… · Sending…');
  try{
    const id='r_'+date,had=(deptNotes[dept]||[]).some(x=>x.id===id);
    const ops={};
    for(const k in OPS_ID){const el=$(OPS_ID[k]);if(el.closest('[hidden]'))continue;const v=OPS_NUM.has(k)?num(el.value):el.value.trim();if(v!==null&&v!=='')ops[k]=v}
    const sales=d.sales?Object.assign({},T.v,{card:T.any?T.B:null,apps:T.any?T.C:null,total:T.any?T.actual:null,foodics:T.foodics,diff:T.variance,note:val('r_mnote')}):null;
    const doc={t:'rep',date,at:Date.now(),dept,uid:fbUser.uid,byName:myName(),none:$('r_none').checked,
      orders:d.sales?num($('r_orders').value):null,sales,ops,
      waste:rDraft.waste.filter(w=>String(w.item||'').trim()).map(w=>({item:String(w.item).trim(),qty:num(w.qty),unit:w.unit,reason:w.reason,value:num(w.value)})),
      mistakes:rDraft.mistakes.filter(m=>String((m.who||'')+(m.what||'')).trim()).map(m=>({who:String(m.who||'').trim(),what:String(m.what||'').trim(),action:String(m.action||'').trim()})),
      low:val('r_low'),notes:val('r_notes'),cashier:val('r_cashier'),sup:val('r_sup')};
    const r=await save(fs.doc(`depts/${dept}/notes/${id}`),doc);
    rDraft={waste:[],mistakes:[]};drawRows();
    document.querySelectorAll('#fr input:not([type=checkbox]):not([type=date]),#fr textarea').forEach(el=>{if(!el.dataset.k&&el.id!=='r_cashier'&&el.id!=='r_sup')el.value=''});
    $('r_none').checked=false;$('r_prefill').textContent='';calcTotals();saveDraft();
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
  else if(mode==='mgmt')foot='<div class="resolve"><input aria-label="الحل أو الرد · Solution or reply" placeholder="الحل أو الرد · Solution or reply" data-reply><button class="btn small" type="button" data-solve>تم الحل · Mark solved</button></div>';
  else foot='<div class="wait">بانتظار رد الإدارة · Waiting for management</div>';
  return `<article class="iss ${isUrgent(i)?'high':i.urg==='med'?'med':''} ${i.status==='done'?'done':''}" data-dept="${esc(dept)}" data-id="${esc(i.id||'')}">
    <div class="top">${tags.join('')}</div>
    <div class="meta">${esc(dname(i.dept))} · ${esc(i.date)} ${esc(fmtTime(i.at))}${i.byName?' · '+esc(i.byName):''}${i.writtenAt?' · '+esc('كُتبت '+fmtTime(i.writtenAt)+' · written '+fmtTime(i.writtenAt)):''}</div>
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
  return `<details class="rep"><summary><span><b>${esc(dname(r.dept))}</b> <span class="en">${esc(r.date)} · ${esc(fmtTime(r.at))}${r.byName?' · '+esc(r.byName):''}</span></span>${tags.join('')}</summary><div class="body">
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
function stats(list){
  const inc=list.filter(x=>x.t==='inc'),rep=latestReps(list.filter(x=>x.t==='rep'));
  const sr=rep.filter(r=>deptOf(r.dept).sales);
  const sales=sum(sr,salesOf),orders=sum(sr,r=>r.orders);
  const oDates=new Set(sr.filter(r=>num(r.orders)).map(r=>r.date));
  const errs=maxCount(inc.filter(i=>oDates.has(i.date)),rep.filter(r=>oDates.has(r.date)),i=>ERR.has(i.kind),'errors');
  const mistakes=maxCount(inc,rep,i=>ERR.has(i.kind),'errors');
  const acc=orders?Math.max(0,100-errs/orders*100):null;
  const compV=sum(inc.filter(i=>i.kind==='comp'),i=>i.value);
  const wastedV=sum(inc.filter(i=>i.kind==='wasted'||i.kind==='void'),i=>i.value);
  const errV=sum(inc.filter(i=>!['comp','wasted','void'].includes(i.kind)),i=>i.value);
  const wasteV=sum(rep.flatMap(r=>r.waste||[]),w=>w.value);
  const short=rep.reduce((t,r)=>t+Math.min(0,(r.sales&&num(r.sales.diff))||0),0);
  const variance=sum(rep,r=>r.sales&&r.sales.diff);
  const solvedL=inc.filter(i=>i.status==='done');
  const hrs=solvedL.filter(i=>i.doneAt&&i.at).map(i=>(i.doneAt-i.at)/36e5);
  const compl=maxCount(inc,rep,i=>i.kind==='complaint','compl'),praise=sum(rep,r=>r.ops&&r.ops.praise);
  const waits=rep.map(r=>num(r.ops&&r.ops.waitmin)).filter(x=>x!=null);
  return {inc,rep,sales,orders,errs,mistakes,acc,compV,wastedV,errV,wasteV,short,variance,loss:compV+wastedV+errV+wasteV-short,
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
function renderHome(){
  const d=bizDate(),h=new Date().getHours(),mine=deptNotes[myDept()]||[];
  $('hDept').textContent=dname(myDept());
  const sent=mine.some(x=>x.t==='rep'&&x.date===d);
  $('hState').textContent=sent?'✓ تم الإرسال · Sent':'✗ لم يُرسل بعد · Not sent yet';
  $('hState').className='state '+(sent?'ok':'no');
  const n=mine.filter(x=>x.t==='inc'&&x.date===d).length,quick=mine.filter(x=>x.t==='quick');
  $('hCount').textContent=(n?`ملاحظات اليوم: ${n} · ${n===1?'1 note':n+' notes'} today`:'لا ملاحظات اليوم · No notes today')+(quick.length?` — لم تكتمل: ${quick.length} · ${quick.length} to finish`:'');
  $('hQuick').innerHTML=quick.length?'<h3 class="h">ملاحظات لم تكتمل <span class="en">Notes to finish</span></h3>'+quick.map(q=>quickCard(q,'head')).join(''):'';
  $('remind').hidden=sent||(h>=5&&h<21);
  $('hList').innerHTML=waiting(loaded(),mine.filter(x=>x.t!=='quick').slice(0,5).map(x=>x.t==='inc'?incCard(x,'head'):repCard(x)).join(''),'لم يُرسل شيء بعد · Nothing sent yet');
}
function renderMine(){
  const mine=deptNotes[myDept()]||[];
  $('mList').innerHTML=waiting(loaded(),mine.map(x=>x.t==='inc'?incCard(x,'head'):x.t==='quick'?quickCard(x,'head'):repCard(x)).join(''),'لم يُرسل شيء بعد · Nothing sent yet');
}
function renderToday(){
  const d=$('tDate').value||bizDate(),items=allItems().filter(x=>x.date===d),st=stats(items);
  $('tFigs').innerHTML=figCards(st);
  const hd=headDepts();
  $('tDepts').innerHTML=DEPTS.map(dp=>{
    const r=st.rep.find(x=>x.dept===dp.id);
    const st2=r?[`✓ أُرسل ${fmtTime(r.at)}${r.byName?' — '+r.byName:''}`,`Sent ${fmtTime(r.at)}`]:hd.includes(dp.id)?['✗ لم يُرسل بعد','Not sent yet']:['لم ينضم رئيس القسم بعد','No head has joined yet'];
    return `<div class="dep ${r?'done':'miss'}"><b>${esc(dp.ar)}</b><small>${esc(dp.en)}</small><div class="st">${esc(st2[0])}<span class="en" dir="ltr">${esc(st2[1])}</span></div></div>`;
  }).join('');
  $('tInc').innerHTML=waiting(loaded(),items.filter(x=>x.t==='quick').sort((a,b)=>b.at-a.at).map(q=>quickCard(q,'mgmt')).join('')+st.inc.slice().sort(sortInc).map(i=>incCard(i,'mgmt')).join(''),'لا توجد ملاحظات لهذا اليوم · No notes for this day');
  $('tRep').innerHTML=waiting(loaded(),st.rep.sort((a,b)=>b.at-a.at).map(repCard).join(''),'لا توجد تقارير لهذا اليوم · No reports for this day');
}
function renderNotes(){
  const k=$('nKind').value,dp=$('nDept').value,f=$('nFrom').value,t=$('nTo').value;
  const list=allItems().filter(x=>x.t==='inc'&&(nFilter==='all'||(nFilter==='done'?x.status==='done':x.status!=='done'))&&(!k||x.kind===k)&&(!dp||x.dept===dp)&&(!f||x.date>=f)&&(!t||x.date<=t)).sort(sortInc);
  const qk=nFilter==='done'||k?[]:allItems().filter(x=>x.t==='quick'&&(!dp||x.dept===dp)&&(!f||x.date>=f)&&(!t||x.date<=t)).sort((a,b)=>b.at-a.at);
  $('nList').innerHTML=waiting(loaded(),qk.map(q=>quickCard(q,'mgmt')).join('')+list.map(i=>incCard(i,'mgmt')).join(''),nFilter==='open'?'لا توجد ملاحظات مفتوحة ✓ · No open notes':'لا يوجد شيء هنا · Nothing here');
}
function renderAnalysis(){
  const from=$('aFrom').value,to=$('aTo').value,br=$('aBranch').value;
  if(!from||!to||from>to){$('aLead').textContent='اختر فترة صحيحة · Choose a valid period';return}
  const items=allItems().filter(x=>x.date>=from&&x.date<=to&&(!br||deptOf(x.dept).b===br));
  const st=stats(items),days=daysBetween(from,to);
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
  $('aMix').innerHTML=bars(PAY.map(p=>({k:p[0],label:p[1]+' · '+p[2],n:sum(st.rep,r=>r.sales&&r.sales[p[0]])})),n=>sar(n)+' SAR');
  $('aGuest').innerHTML=bars([{k:'praise',label:'إشادات · Compliments',n:st.praise},{k:'compl',label:'شكاوى · Complaints',n:st.compl}],null,k=>k==='compl');
  $('aComply').innerHTML=hd.length?hd.map(dp=>{const n=st.rep.filter(r=>r.dept===dp).length,p=pctf(n,days);return `<div class="br${p<90?' hot':''}"><span>${esc(dname(dp))}</span><span class="bt"><i style="width:${Math.min(100,p).toFixed(1)}%"></i></span><b>${n}/${days} · ${pfmt(p)}</b></div>`}).join(''):'<p class="muted">لم ينضم رؤساء الأقسام بعد · No heads have joined yet</p>';
  const n=Math.min(days,62),start=addDays(to,-(n-1)),pts=[];
  for(let i=0;i<n;i++){const d=addDays(start,i);pts.push([d,st.inc.filter(x=>x.date===d).length])}
  const max=Math.max(1,...pts.map(p=>p[1]));
  $('aTrend').innerHTML=`<div class="trend">${pts.map(([d,c])=>`<i class="${c?'':'z'}" style="height:${Math.max(2,c/max*100)}%" title="${d}: ${c}"><span class="sr">${d}: ${c}</span></i>`).join('')}</div><div class="tl"><span>${esc(start)}</span><span>${esc(to)}</span></div>`;
}
function sumCard(s,open){
  const k=(s.kpis||[]).map(x=>fig(String(x.v??''),(x.ar||'')+(x.en?' · '+x.en:''),'',x.tone==='bad'?'bad':x.tone==='good'?'good':'')).join('');
  const sec=(s.sections||[]).map(se=>`<div><h4>${esc(se.ar||'')} <span class="en">${esc(se.en||'')}</span></h4><ul>${(se.lines||[]).map(l=>typeof l==='string'?`<li>${esc(l)}</li>`:`<li>${esc(l.ar||'')}${l.en?`<br><span class="en">${esc(l.en)}</span>`:''}</li>`).join('')}</ul></div>`).join('');
  return `<details class="rep"${open?' open':''}><summary><span><b>${esc(s.date||s.id)}</b> <span class="en">${esc(s.headline_ar||'')}</span></span></summary><div class="body">
    <p class="lead">${esc(s.headline_ar||'')}<br><span class="en">${esc(s.headline_en||'')}</span></p>
    ${k?`<div class="figs">${k}</div>`:''}${sec}</div></details>`;
}
function renderSummary(){$('sList').innerHTML=waiting(sumReady,sums.map((s,i)=>sumCard(s,i===0)).join(''),'أول ملخص يصل صباح الغد · The first summary arrives tomorrow morning')}
function renderTeam(){
  const keep={};
  document.querySelectorAll('#pList [data-uid][data-dirty]').forEach(b=>{keep[b.dataset.uid]={r:b.querySelector('[data-role]').value,d:b.querySelector('[data-dept]').value}});
  renderTeamRows();
  for(const id in keep){const b=document.querySelector(`#pList [data-uid="${CSS.escape(id)}"]`);if(!b)continue;b.dataset.dirty='1';b.querySelector('[data-role]').value=keep[id].r;b.querySelector('[data-dept]').value=keep[id].d;b.querySelector('[data-deptbox]').hidden=keep[id].r!=='head'}
}
function renderTeamRows(){
  const ids=Object.keys(users).sort((a,b)=>((users[a].role==='pending')?0:1)-((users[b].role==='pending')?0:1)||String(users[a].name||'').localeCompare(String(users[b].name||'')));
  $('pList').innerHTML=ids.length?ids.map(id=>{
    const u=users[id];
    if(u.role==='owner')return `<div class="person"><div><b>${esc(u.name||u.email)}</b><div class="muted">${esc(u.email||'')} · المستخدم الرئيسي · Main user</div></div></div>`;
    return `<div class="person" data-uid="${esc(id)}"><div><b>${esc(u.name||'بدون اسم · No name')}</b>${u.role==='pending'?'<span class="pill">جديد · New</span>':''}<div class="muted" dir="ltr" style="text-align:start">${esc(u.email||'')}</div></div>
      <div class="grid"><div><label for="ro_${esc(id)}">الدور · Role</label><select id="ro_${esc(id)}" data-role>${opts(ROLES,u.role||'pending')}</select></div>
      <div${u.role==='head'?'':' hidden'} data-deptbox><label for="de_${esc(id)}">القسم · Department</label><select id="de_${esc(id)}" data-dept>${opts(DEPT_O,u.dept||'',CHOOSE)}</select></div>
      <div><button class="btn small" type="button" data-saveuser>حفظ · Save</button> <span class="msg" data-umsg role="status"></span></div></div></div>`;
  }).join(''):'<div class="empty">لم ينضم أحد بعد · Nobody has joined yet</div>';
}
function render(){
  if(isMgmt()){
    const o=allItems().filter(x=>(x.t==='inc'&&x.status!=='done')||x.t==='quick').length;$('openCount').hidden=!o;$('openCount').textContent=o;
    const p=Object.values(users).filter(u=>u.role==='pending').length;$('pendCount').hidden=!p||role!=='owner';$('pendCount').textContent=p;
  }
  ({home:renderHome,mine:renderMine,today:renderToday,notes:renderNotes,analysis:renderAnalysis,summary:renderSummary,team:renderTeam}[current]||(()=>{}))();
  hydratePhotos();
}

/* ---------- routing ---------- */
const ROUTES={auth:['signedout'],pending:['pending','off'],home:['head'],quick:['head'],incident:['head','owner'],report:['head','owner'],mine:['head'],today:['owner','ceo'],notes:['owner','ceo'],analysis:['owner','ceo'],summary:['owner','ceo'],team:['owner']};
const HOME={signedout:'auth',pending:'pending',off:'pending',head:'home',owner:'today',ceo:'today',config:'config'};
function route(){
  if(!role){document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!=='v-loading');return}
  let v=location.hash.slice(1);
  if(!ROUTES[v]||!ROUTES[v].includes(role))v=HOME[role];
  current=v;
  document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!=='v-'+v);
  document.querySelectorAll('nav a').forEach(a=>{a.hidden=!a.dataset.r.split(' ').includes(role);a.setAttribute('aria-current',a.getAttribute('href')==='#'+v?'page':'false')});
  if(v==='incident'||v==='report')setFormDefaults();
  if(v==='report')prefillOps();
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
    if(r==='head'&&!d){m.textContent='اختر القسم · Choose the department';m.style.color='var(--redt)';return}
    s.disabled=true;
    try{delete box.dataset.dirty;await fs.doc('users/'+id).update({role:r,dept:r==='head'?d:''});m.textContent='تم ✓ · Saved';m.style.color='var(--ok)'}
    catch(err){m.textContent=errText(err);m.style.color='var(--redt)'}finally{s.disabled=false}
  }
});
document.addEventListener('change',e=>{const box=e.target.closest('#pList [data-uid]');if(!box)return;box.dataset.dirty='1';const r=e.target.closest('[data-role]');if(r)box.querySelector('[data-deptbox]').hidden=r.value!=='head'});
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
  const blob=new Blob(['\ufeff'+[head.map(q).join(','),...rows].join('\r\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`kenzo-qaf-${from}-to-${to}.csv`;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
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
  const ib=$('installBox'),pb=$('pushBox'),active=['head','owner','ceo'].includes(role);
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
function stopData(){dataSubs.forEach(f=>{try{f()}catch(err){}});dataSubs=[];deptNotes={};deptReady={};users={};sums=[];sumReady=false;dataKey=''}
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
}
function setRole(r){
  role=r;
  $('outBtn').hidden=!fbUser;
  const lbl={owner:'المستخدم الرئيسي',ceo:'الإدارة',head:me&&me.dept?deptOf(me.dept).ar:'',pending:'',off:''}[r]||'';
  $('who').textContent=fbUser?[myName(),lbl].filter(Boolean).join(' — '):'';
  if(['owner','ceo','head'].includes(r))startData();else stopData();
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
    if(!u){if(location.hash)history.replaceState(null,'',location.pathname+location.search);setRole('signedout');return}
    userUnsub=fs.doc('users/'+u.uid).onSnapshot(META,async s=>{
      if(!s.exists){if(!s.metadata.fromCache)await createMe(u);return}
      me=s.data();
      if(me.role!=='owner'&&u.emailVerified&&!triedOwner){triedOwner=true;try{await fs.doc('users/'+u.uid).update({role:'owner'});return}catch(err){}}
      setRole(['owner','ceo','head','off'].includes(me.role)?(me.role==='head'&&!me.dept?'pending':me.role):'pending');
      listenForeground();
    },err=>{note(errText(err));setRole('pending')});
  });
}
addEventListener('online',()=>note(''));
addEventListener('offline',()=>note('لا يوجد إنترنت. ما ترسله يُحفظ ويُرسل لاحقاً · You are offline. What you send is saved and sent later.'));
showGroups();toggleSales();calcTotals();route();
})();

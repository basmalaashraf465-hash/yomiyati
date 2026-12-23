(function(){
"use strict";

/* ================= state ================= */
var KEY = 'bosy_day_v1';

function blank(){
  return {
    settings:{name:'',sex:'female',age:22,weight:null,height:null,goal:'lose',place:'gym',
              activity:1.375,waterGoal:8,sleepGoal:8,kcalOverride:null,quranDaily:1},
    books:[], days:{},
    exams:[], lectures:[], banks:[],
    quran:{sessions:[]},
    habits:[], habitLog:{},
    goals:[], reviews:[],
    achievements:[], exercises:[]
  };
}
function normalize(p){
  var b = blank();
  if(!p || typeof p !== 'object') return b;
  return {
    settings:Object.assign(b.settings, p.settings || {}),
    books:Array.isArray(p.books) ? p.books : [],
    days:(p.days && typeof p.days === 'object') ? p.days : {},
    exams:Array.isArray(p.exams) ? p.exams : [],
    lectures:Array.isArray(p.lectures) ? p.lectures : [],
    banks:Array.isArray(p.banks) ? p.banks : [],
    quran:{sessions:Array.isArray(p.quran && p.quran.sessions) ? p.quran.sessions : []},
    habits:Array.isArray(p.habits) ? p.habits : [],
    habitLog:(p.habitLog && typeof p.habitLog === 'object') ? p.habitLog : {},
    goals:Array.isArray(p.goals) ? p.goals : [],
    reviews:Array.isArray(p.reviews) ? p.reviews : [],
    achievements:Array.isArray(p.achievements) ? p.achievements : [],
    exercises:Array.isArray(p.exercises) ? p.exercises : []
  };
}
function readLocal(){
  try{ var raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; }
  catch(e){ return null; }
}
var S = blank();
function save(){
  try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){}
  if(window.Store && Store.queueSave) Store.queueSave(S);
}

/* ================= helpers ================= */
var nf = new Intl.NumberFormat('ar-EG-u-nu-latn', {maximumFractionDigits:2});
function fmt(n){
  return (n===null || n===undefined || n==='' || isNaN(n)) ? '—' : nf.format(n);
}
function $ (s, r){ return (r||document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
function esc(s){
  return String(s===null||s===undefined?'':s).replace(/[&<>"']/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
  });
}
function sets(s){
  return String(s).replace(/(\d+)\s*[×x]\s*(\d+)/g, '<span dir="ltr" style="display:inline-block;unicode-bidi:isolate">$1×$2</span>');
}
function daysWord(n){
  if(n === 1) return 'يوم';
  if(n === 2) return 'يومين';
  if(n >= 3 && n <= 10) return n + ' أيام';
  return n + ' يوم';
}
function streakWord(n){
  if(n === 1) return 'يوم واحد';
  if(n === 2) return 'يومين';
  return daysWord(n);
}
function countWord(n, one, two, few, many){
  if(n === 1) return one;
  if(n === 2) return two;
  if(n >= 3 && n <= 10) return n + ' ' + few;
  return n + ' ' + many;
}
function uid(p){ return (p||'x') + Date.now().toString(36) + Math.random().toString(36).slice(2,6); }

var AR_DAYS = ['الأحد','الاتنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
var AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

function dkey(d){ return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function todayKey(){ return dkey(new Date()); }
function parseDay(key){ var p = key.split('-'); return new Date(+p[0], +p[1]-1, +p[2]); }
function prettyDate(key){
  var d = parseDay(key);
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn',{weekday:'long', day:'numeric', month:'long'}).format(d);
}
function shortDate(key){ var p = key.split('-'); return p[2]+'/'+p[1]; }
function monthKey(d){ return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2); }
function monthName(key){
  var p = key.split('-');
  return AR_MONTHS[(+p[1])-1] + ' ' + p[0];
}
function daysUntil(key){
  var t = new Date(); t.setHours(0,0,0,0);
  var d = parseDay(key);
  return Math.round((d - t) / 86400000);
}
function dayOf(key, create){
  var d = S.days[key];
  if(!d){
    if(!create) return {weight:null, water:0, sleep:null, workout:false, meals:[]};
    d = {weight:null, water:0, sleep:null, workout:false, meals:[]};
    S.days[key] = d;
  }
  if(!Array.isArray(d.meals)) d.meals = [];
  if(typeof d.water !== 'number') d.water = 0;
  d.workout = !!d.workout;
  return d;
}
function dayKcal(d){ return (d.meals||[]).reduce(function(s,m){ return s + (Number(m.kcal)||0); }, 0); }
function latestWeight(){
  var keys = Object.keys(S.days).filter(function(k){
    var d = S.days[k];
    return d && d.weight !== null && d.weight !== undefined && d.weight !== '' && !isNaN(d.weight);
  }).sort().reverse();
  if(keys.length) return Number(S.days[keys[0]].weight);
  return (S.settings.weight !== null && S.settings.weight !== '') ? Number(S.settings.weight) : null;
}
function metrics(){
  var st = S.settings;
  var w = latestWeight();
  var h = st.height ? Number(st.height) : null;
  var age = st.age ? Number(st.age) : null;
  var o = {weight:w, height:h, age:age, bmi:null, bmiLabel:'', bmr:null, tdee:null, target:null};
  if(w && h){
    var m = h/100;
    o.bmi = w/(m*m);
    if(o.bmi < 18.5) o.bmiLabel = 'نقص وزن';
    else if(o.bmi < 25) o.bmiLabel = 'وزن طبيعي';
    else if(o.bmi < 30) o.bmiLabel = 'زيادة وزن';
    else o.bmiLabel = 'سمنة';
  }
  if(w && h && age){
    var bmr = (st.sex === 'male')
      ? 10*w + 6.25*h - 5*age + 5
      : 10*w + 6.25*h - 5*age - 161;
    o.bmr = bmr;
    o.tdee = bmr * (Number(st.activity) || 1.375);
    var t = o.tdee;
    if(st.goal === 'lose') t = Math.max(t - 400, 1200);
    else if(st.goal === 'gain') t = t + 300;
    o.target = Math.round(t/10)*10;
  }
  if(st.kcalOverride) o.target = Number(st.kcalOverride);
  return o;
}
function goalLabel(g){ return g==='gain' ? 'بتبني عضل' : (g==='maintain' ? 'بتحافظي على وزنك' : 'بتخسي'); }
function targetBasis(st){
  if(st.kcalOverride) return 'هدف السعرات اليدوي من الإعدادات';
  if(st.goal === 'gain') return 'الهدف = احتياجك + 300 سعرة';
  if(st.goal === 'maintain') return 'الهدف = احتياجك اليومي';
  return 'الهدف = احتياجك − 400 سعرة';
}
function greeting(){
  var h = new Date().getHours();
  if(h < 12) return 'صباح الخير';
  if(h < 17) return 'نهارك سعيد';
  if(h < 22) return 'مساء الخير';
  return 'سهرانة؟';
}
function numOrNull(v){ var n = parseFloat(v); return isFinite(n) ? n : null; }
function bar(pct, cls){
  var p = Math.max(0, Math.min(100, Number(pct)||0));
  return '<div class="bar'+(cls?' '+cls:'')+'"><i style="width:'+p+'%"></i></div>';
}

/* ================= weekly plans ================= */
var PLANS = {
  lose:{
    gym:[
      {t:'مقاومة — جسم كامل', x:['سكوات بالبار 3×10','بنش برس 3×10','سحب أرضي 3×12','ضغط كتف بالدمبل 3×12','مشي سريع 10 دقايق']},
      {t:'كارديو HIIT', x:['تسخين 5 دقايق','20 ثانية سريع / 40 ثانية راحة، 10 مرات','تبريد وتمدد 5 دقايق']},
      {t:'مقاومة — الجزء العلوي', x:['بنش برس 3×10','سحب أمامي 3×12','رفرفة جانبية 3×12','بايسبس + ترايسبس 3×12']},
      {t:'راحة نشيطة', x:['مشي 30 دقيقة','تمدد 10 دقايق']},
      {t:'مقاومة — الجزء السفلي', x:['سكوات 4×10','رفعة رومانية 3×12','دفع أرجل 3×12','سمانة 4×15']},
      {t:'راحة', x:['يوم راحة كامل — نامي بدري']},
      {t:'كارديو + بطن', x:['مشي أو جري 25 دقيقة','كرانش 3×20','بلانك 3×30 ثانية']}
    ],
    home:[
      {t:'دايرة جسم كامل', x:['سكوات 3×15','ضغط على الركبة 3×12','طعنات 3×12 لكل رجل','بلانك 3×30 ثانية','مشي في المكان 5 دقايق']},
      {t:'كارديو في البيت', x:['تسخين 5 دقايق','جري في المكان دقيقة × 8','نطة جاك 20 × 3','تبريد وتمدد']},
      {t:'علوي بوزن الجسم', x:['ضغط 3×10','ضغط واسع 3×10','سوبرمان 3×12','ترايسبس على الكرسي 3×12']},
      {t:'راحة نشيطة', x:['مشي 30 دقيقة','تمدد 10 دقايق']},
      {t:'سفلي بوزن الجسم', x:['سكوات سومو 3×15','جسر المؤخرة 3×15','طعنات 3×12 لكل رجل','سمانة 3×20']},
      {t:'راحة', x:['يوم راحة كامل']},
      {t:'بطن + كارديو خفيف', x:['كرانش 3×20','رفع أرجل 3×12','بلانك جانبي 2×20 ثانية لكل ناحية','مشي 20 دقيقة']}
    ]
  },
  gain:{
    gym:[
      {t:'دفع — صدر وكتف وترايسبس', x:['بنش برس 4×8','ضغط كتف بالدمبل 4×10','رفرفة جانبية 3×12','ترايسبس بالكيبل 3×12']},
      {t:'راحة', x:['يوم راحة — كلي كويس ونامي 7-8 ساعات']},
      {t:'سحب — ظهر وبايسبس', x:['سحب أمامي 4×10','سحب أرضي 4×10','بايسبس بالبار 3×10','ظهر سفلي 3×15']},
      {t:'رجل', x:['سكوات 4×8','دفع أرجل 4×12','رفعة رومانية 3×10','سمانة 4×15']},
      {t:'راحة', x:['يوم راحة']},
      {t:'جسم كامل خفيف', x:['سكوات 3×10','بنش 3×10','سحب أرضي 3×10','كارديو 10 دقايق']},
      {t:'راحة', x:['يوم راحة']}
    ],
    home:[
      {t:'دفع بوزن الجسم', x:['ضغط 4×12','ضغط مرفوع الرجلين 3×10','ضغط ضيق 3×12','بلانك 3×40 ثانية']},
      {t:'راحة', x:['يوم راحة']},
      {t:'سحب وظهر', x:['سحب بمنشفة 4×10','سوبرمان 4×15','بايسبس بدمبل 3×12']},
      {t:'رجل', x:['سكوات 4×15','طعنات 4×12 لكل رجل','جسر المؤخرة 4×15','سمانة 4×20']},
      {t:'راحة', x:['يوم راحة']},
      {t:'جسم كامل', x:['سكوات 3×15','ضغط 3×12','سحب بمنشفة 3×10','بلانك 3×40 ثانية']},
      {t:'راحة', x:['يوم راحة']}
    ]
  },
  maintain:{
    gym:[
      {t:'مقاومة جسم كامل', x:['سكوات 3×10','بنش 3×10','سحب أرضي 3×10','كارديو 10 دقايق']},
      {t:'كارديو متوسط', x:['مشي سريع أو دراجة 30 دقيقة']},
      {t:'علوي', x:['ضغط كتف 3×12','سحب أمامي 3×12','رفرفة جانبية 3×12','بايسبس 3×12']},
      {t:'راحة', x:['يوم راحة']},
      {t:'سفلي', x:['سكوات 4×10','دفع أرجل 3×12','سمانة 4×15']},
      {t:'راحة', x:['يوم راحة']},
      {t:'كارديو + مرونة', x:['مشي 25 دقيقة','تمدد 15 دقيقة']}
    ],
    home:[
      {t:'جسم كامل بوزن الجسم', x:['سكوات 3×15','ضغط 3×12','جسر المؤخرة 3×15','بلانك 3×30 ثانية']},
      {t:'كارديو', x:['مشي 30 دقيقة']},
      {t:'بطن وظهر', x:['كرانش 3×20','سوبرمان 3×15','بلانك جانبي 2×20 ثانية']},
      {t:'راحة', x:['يوم راحة']},
      {t:'سفلي', x:['سكوات سومو 3×15','طعنات 3×12','سمانة 3×20']},
      {t:'راحة', x:['يوم راحة']},
      {t:'تمدد ومرونة', x:['يوغا أو تمدد 20 دقيقة','مشي خفيف 20 دقيقة']}
    ]
  }
};
function todayPlan(){
  var g = S.settings.goal || 'lose';
  var p = S.settings.place || 'gym';
  var set = (PLANS[g] || PLANS.lose)[p] || PLANS.lose.gym;
  return set[new Date().getDay()];
}

/* ================= icons ================= */
var ICONS = {
  study:'<svg viewBox="0 0 24 24"><path d="M12 6.5S9.5 4.5 4 4.5v13C9.5 17.5 12 19.5 12 19.5s2.5-2 8-2v-13c-5.5 0-8 2-8 2z"/><path d="M12 6.5v13"/></svg>',
  banks:'<svg viewBox="0 0 24 24"><path d="M4 7.5h16M4 12h16M4 16.5h10"/></svg>',
  workouts:'<svg viewBox="0 0 24 24"><path d="M6.5 7v10M17.5 7v10M3.5 9.6v4.8M20.5 9.6v4.8M6.5 12h11"/></svg>',
  plan:'<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4M9 14l2 2 4-4"/></svg>',
  library:'<svg viewBox="0 0 24 24"><path d="M5 4.5h9a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2z"/><path d="M16 7h2.5a1.5 1.5 0 0 1 1.5 1.5V20"/><path d="M8.5 9h4"/></svg>',
  food:'<svg viewBox="0 0 24 24"><path d="M12 3s5.2 4.6 5.2 9.2a5.2 5.2 0 0 1-10.4 0c0-2 .9-3.4 2-4.4 0 1.5.8 2.6 2 2.6 0-3 1.2-5.6 1.2-7.4z"/></svg>',
  meals:'<svg viewBox="0 0 24 24"><path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M8 19h8"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
  more:'<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>',
  quran:'<svg viewBox="0 0 24 24"><path d="M4 5.5A2 2 0 0 1 6 3.5h12v14H6a2 2 0 0 0-2 2z"/><path d="M4 19.5V5.5"/><path d="M14 3.5v6l-2-1.3-2 1.3v-6"/></svg>',
  calendar:'<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/></svg>',
  habits:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M8.4 12.4l2.4 2.4 4.8-4.9"/></svg>',
  week:'<svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="4" height="4" rx="1.2"/><rect x="10" y="4.5" width="4" height="4" rx="1.2"/><rect x="16.5" y="4.5" width="4" height="4" rx="1.2"/><rect x="3.5" y="12" width="4" height="4" rx="1.2"/><rect x="10" y="12" width="4" height="4" rx="1.2"/><rect x="16.5" y="12" width="4" height="4" rx="1.2"/></svg>',
  books:'<svg viewBox="0 0 24 24"><path d="M4 5.4A2.4 2.4 0 0 1 6.4 3H20v15H6.4A2.4 2.4 0 0 0 4 20.4z"/><path d="M4 20.4V5.4"/></svg>',
  goals:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1"/></svg>',
  achv:'<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="5.4"/><path d="M8.6 13.6 7 21l5-2.6L17 21l-1.6-7.4"/></svg>',
  review:'<svg viewBox="0 0 24 24"><path d="M15.5 4.5 19.5 8.5 9 19H5v-4z"/><path d="M13.5 6.5 17.5 10.5"/></svg>',
  table:'<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3 9.8h18M9.2 9.8v9.7"/></svg>',
  clock:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>'
};

/* ================= ui bits ================= */
function ringHtml(o){
  var size = o.size || 96, stroke = o.stroke || 9;
  var r = (size - stroke) / 2, c = 2 * Math.PI * r;
  var pct = Math.max(0, Math.min(100, Number(o.pct) || 0));
  var off = c * (1 - pct/100);
  return '<div class="ring-wrap" style="width:'+size+'px;height:'+size+'px">'
    + '<svg class="ring" width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'">'
    + '<circle class="ring-bg" cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" stroke-width="'+stroke+'"/>'
    + '<circle class="ring-fg" cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" stroke-width="'+stroke+'"'
    + ' style="stroke:'+(o.color||'var(--accent)')+';--c:'+c.toFixed(1)+'px"'
    + ' stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'"/>'
    + '</svg>'
    + '<div class="ring-center">'+(o.center||'')+'</div>'
    + '</div>';
}
function chead(icon, title, sub, tab, linkText){
  return '<div class="chead"><span class="cicon">'+(ICONS[icon]||ICONS.plus)+'</span>'
    + '<div style="min-width:0"><h2>'+title+'</h2>'+(sub ? '<p class="sub">'+sub+'</p>' : '')+'</div>'
    + (tab ? '<button class="link" data-tab="'+tab+'">'+(linkText||'افتحي')+'</button>' : '')
    + '</div>';
}
var ART = {
  book:'<svg viewBox="0 0 64 64"><path d="M8 14h20a6 6 0 0 1 6 6v32a6 6 0 0 0-6-6H8z"/><path d="M56 14H36a6 6 0 0 0-6 6v32a6 6 0 0 1 6-6h20z"/><path d="M14 24h12M14 32h10M38 24h12M38 32h10"/></svg>',
  bowl:'<svg viewBox="0 0 64 64"><path d="M8 30h48a24 24 0 0 1-48 0z"/><path d="M20 50h24"/><path d="M24 22c0-4 4-4 4-8M34 22c0-4 4-4 4-8"/></svg>',
  target:'<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="12"/><circle cx="32" cy="32" r="3"/><path d="M32 6v6M32 52v6M6 32h6M52 32h6"/></svg>',
  medal:'<svg viewBox="0 0 64 64"><circle cx="32" cy="26" r="14"/><path d="M22 38 18 58l14-7 14 7-4-20"/></svg>',
  calendar:'<svg viewBox="0 0 64 64"><rect x="8" y="14" width="48" height="42" rx="6"/><path d="M8 26h48M22 8v10M42 8v10"/><path d="M20 36h6M30 36h6M40 36h6M20 46h6M30 46h6"/></svg>',
  dumbbell:'<svg viewBox="0 0 64 64"><path d="M18 22v20M46 22v20M10 27v10M54 27v10M18 32h28"/></svg>',
  spark:'<svg viewBox="0 0 64 64"><path d="M32 8v10M32 46v10M8 32h10M46 32h10M16 16l7 7M41 41l7 7M48 16l-7 7M23 41l-7 7"/><circle cx="32" cy="32" r="6"/></svg>'
};
function emptyArt(kind, text){
  return '<div class="empty">'+(ART[kind]||ART.spark)+'<div>'+text+'</div></div>';
}

/* ================= theme ================= */
function currentTheme(){
  if(S.settings && S.settings.theme) return S.settings.theme;
  try{
    if(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  }catch(e){}
  return 'light';
}
function applyTheme(t){
  document.documentElement.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light');
  var html = t === 'dark'
    ? '<svg viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>'
    : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6"/></svg>';
  $$('#themeBtn, #themeBtn2').forEach(function(btn){ btn.innerHTML = html; });
}


/* ================= quran helpers ================= */
function quranSessions(){ return (S.quran && S.quran.sessions) || []; }
function quranPagesOn(key){
  return quranSessions().filter(function(s){ return s.date === key; })
    .reduce(function(a,s){ return a + (Number(s.pages)||0); }, 0);
}
function quranStreak(){
  var n = 0, d = new Date();
  if(quranPagesOn(dkey(d)) <= 0) d.setDate(d.getDate()-1);
  while(quranPagesOn(dkey(d)) > 0){ n++; d.setDate(d.getDate()-1); }
  return n;
}
function quranWeekPages(){
  var total = 0, d = new Date();
  for(var i=0;i<7;i++){ total += quranPagesOn(dkey(d)); d.setDate(d.getDate()-1); }
  return total;
}

/* ================= habits helpers ================= */
function habitsOn(key){
  var m = S.habitLog || {};
  return Array.isArray(m[key]) ? m[key] : [];
}
function toggleHabit(id, key){
  var list = habitsOn(key).slice();
  var i = list.indexOf(id);
  if(i > -1) list.splice(i,1); else list.push(id);
  if(!S.habitLog) S.habitLog = {};
  S.habitLog[key] = list;
}

/* ================= goals helpers ================= */
function goalsFor(month){ return S.goals.filter(function(g){ return g.month === month; }); }
function lastReview(){
  var list = S.reviews.slice().sort(function(a,b){ return a.date < b.date ? 1 : -1; });
  return list[0] || null;
}

/* ================= home ================= */
function renderHome(){
  var key = todayKey(), d = dayOf(key, false), m = metrics(), st = S.settings;
  $('#greet').textContent = greeting() + (st.name ? ' يا ' + st.name : '');
  $('#homeDate').textContent = prettyDate(key);

  var eaten = dayKcal(d), target = m.target;
  var pct = target ? Math.min(100, Math.round(eaten/target*100)) : 0;
  $('#homeRing').innerHTML = ringHtml({
    size:112, stroke:10, pct:pct, color:'var(--hero-ink)',
    center:'<div class="kcal-num" id="homeKcal">'+fmt(eaten)+'</div>'
      + '<div class="kcal-of" id="homeKcalOf">'+(target ? 'من ' + fmt(target) + ' سعرة' : 'سعرة')+'</div>'
  });
  $('#homeKcalNote').textContent = target
    ? (eaten > target ? 'عديتي الهدف بـ ' + fmt(eaten-target) + ' سعرة' : 'فاضلك ' + fmt(target-eaten) + ' سعرة النهاردة')
    : 'حطي وزنك وطولك في الإعدادات عشان أحسبلك هدف السعرات';

  var wGoal = Number(st.waterGoal) || 8;
  $('#homeChips').innerHTML =
      '<span class="hchip">الماء <b>'+fmt(d.water)+'/'+fmt(wGoal)+'</b></span>'
    + '<span class="hchip">الوزن <b>'+(d.weight ? fmt(d.weight) : (m.weight ? fmt(m.weight) : '—'))+'</b></span>'
    + '<span class="hchip">النوم <b>'+(d.sleep ? fmt(d.sleep) : '—')+'</b></span>';

  /* quran */
  var qTarget = Number(st.quranDaily) || 1, qToday = quranPagesOn(key);
  $('#homeQuran').innerHTML = chead('quran','ورد القرآن',
      (qToday ? fmt(qToday) + ' صفحة النهاردة · الهدف ' + fmt(qTarget) : 'لسه مسجلتيش ورد النهاردة'), 'quran')
    + '<div class="ringrow">'
    + ringHtml({size:64, stroke:6, pct:Math.round(qToday/qTarget*100),
        center:'<div class="rval" style="font-size:15px">'+fmt(qToday)+'/'+fmt(qTarget)+'</div>'})
    + '<div class="grow"><div class="rlabel">'+(quranStreak() ? 'متواصلة ' + streakWord(quranStreak()) : 'ابدئي سلسلة النهاردة')+'</div>'
    + '<div class="mini">الأسبوع: ' + fmt(quranWeekPages()) + ' صفحة</div></div></div>';

  /* habits */
  var hs = S.habits, doneIds = habitsOn(key);
  var doneCount = hs.filter(function(h){ return doneIds.indexOf(h.id) > -1; }).length;
  var habHtml = chead('habits','العادات',
    (hs.length ? fmt(doneCount) + ' من ' + fmt(hs.length) + ' النهاردة' : 'لسه مفيش عادات'), 'habits', hs.length?'الكل':'ضيفي');
  if(hs.length){
    habHtml += '<div class="ringrow" style="margin-bottom:10px">'
      + ringHtml({size:56, stroke:6, pct:hs.length ? Math.round(doneCount/hs.length*100) : 0,
          center:'<div class="rval" style="font-size:14px">'+doneCount+'/'+hs.length+'</div>'})
      + '<div class="grow mini">دوسي على العادة عشان تعلّميها</div></div>';
    habHtml += hs.slice(0,3).map(function(h){
      var on = doneIds.indexOf(h.id) > -1;
      return '<button class="chip-toggle'+(on?' on':'')+'" data-act="habit-toggle" data-id="'+h.id+'">'
        + '<span class="box">'+(on?'✓':'')+'</span><span class="nm">'+esc(h.name)+'</span></button>';
    }).join('');
  }else{
    habHtml += emptyArt('target','لسه مفيش عادات.<br><b>ابدئي بواحدة صغيرة.</b>');
  }
  $('#homeHabits').innerHTML = habHtml;

  /* study */
  var exams = S.exams.slice().sort(function(a,b){ return (a.date||'') < (b.date||'') ? -1 : 1; });
  var next = exams.filter(function(e){ return e.date && daysUntil(e.date) >= 0; })[0];
  var lecTotal = S.lectures.reduce(function(a,l){ return a + (Number(l.total)||0); }, 0);
  var lecDone = S.lectures.reduce(function(a,l){ return a + Math.min(Number(l.watched)||0, Number(l.total)||0); }, 0);
  var studyHtml = chead('study','الدراسة',
    (next ? esc(next.course) + ' · ' + (daysUntil(next.date) === 0 ? 'النهاردة' : 'باقي ' + daysWord(daysUntil(next.date)))
          : (exams.length ? 'الامتحانات خلصت' : 'لسه مفيش امتحانات مسجلة')), 'study');
  if(lecTotal){
    studyHtml += '<div class="ringrow">'
      + ringHtml({size:56, stroke:6, pct:Math.round(lecDone/lecTotal*100),
          center:'<div class="rval" style="font-size:13px">'+Math.round(lecDone/lecTotal*100)+'%</div>'})
      + '<div class="grow"><div class="rlabel">محاضرات</div><div class="mini">'+fmt(lecDone)+' من '+fmt(lecTotal)+'</div></div></div>';
  }
  $('#homeStudy').innerHTML = studyHtml;

  /* workout */
  var plan = todayPlan(), done = d.workout;
  $('#homeWorkout').innerHTML = chead('workouts','تمرين النهاردة',
      AR_DAYS[new Date().getDay()] + ' · ' + (st.place==='home'?'البيت':'جيم'), 'workouts', 'الخطة')
    + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">'
    + '<div style="font-weight:700">'+plan.t+'</div>'
    + '<span class="badge'+(done?' ok':'')+'">'+(done?'خلص ✓':'لسه')+'</span></div>'
    + '<div class="mini">'+plan.x.slice(0,3).map(sets).join(' · ')+(plan.x.length>3?' · …':'')+'</div>'
    + '<button class="btn '+(done?'ghost':'accent')+' sm" data-act="tick-workout" style="margin-top:12px;width:100%">'
    + (done?'شيل علامة التمرين':'علّمي إنك خلصتي')+'</button>';

  /* reading */
  var reading = S.books.filter(function(b){ return b.status === 'reading'; });
  var readHtml = chead('books','القراءة',
    (reading.length ? countWord(reading.length,'كتاب واحد','كتابين','كتب','كتاب') : 'مفيش كتاب بقرأه دلوقتي'), 'books', 'المكتبة');
  if(reading.length){
    var b = reading[0], p = Math.max(0, Math.min(100, Number(b.progress)||0));
    readHtml += '<div class="ringrow">'
      + ringHtml({size:56, stroke:6, pct:p, center:'<div class="rval" style="font-size:13px">'+p+'%</div>'})
      + '<div class="grow"><div class="rlabel" style="color:var(--ink);font-weight:700">'+esc(b.title)+'</div>'
      + '<div class="mini">'+esc(b.author||'')+'</div></div></div>';
  }else{
    readHtml += emptyArt('book','مفيش كتاب مفتوح دلوقتي.<br><b>ضيفي واحد من المكتبة.</b>');
  }
  $('#homeRead').innerHTML = readHtml;

  /* monthly goal */
  var mk = monthKey(new Date());
  var mg = goalsFor(mk), gDone = mg.filter(function(g){ return g.done; }).length;
  var rev = lastReview(), revOld = !rev || daysUntil(rev.date) < -7;
  var goalHtml = chead('goals','هدف الشهر',
    (mg.length ? fmt(gDone) + ' من ' + fmt(mg.length) + ' · ' + monthName(mk) : 'لسه مفيش أهداف للشهر ده'), 'goals');
  if(mg.length){
    goalHtml += '<div class="ringrow">'
      + ringHtml({size:56, stroke:6, pct:Math.round(gDone/mg.length*100),
          center:'<div class="rval" style="font-size:13px">'+gDone+'/'+mg.length+'</div>'})
      + '<div class="grow mini">'+(revOld ? 'مراجعة الأسبوع مستنية ✍️' : 'آخر مراجعة ' + shortDate(rev.date))+'</div></div>';
  }else{
    goalHtml += emptyArt('target','حددي هدف واحد للشهر.<br><b>حاجة صغيرة وتخلص.</b>');
  }
  $('#homeGoal').innerHTML = goalHtml;
}

/* ================= more ================= */
function renderMore(){
  var tiles = [
    {tab:'quran', icon:'quran', title:'القرآن', sub: quranPagesOn(todayKey()) ? 'ورد النهاردة ✓' : 'لسه ورد النهاردة', accent:'quran'},
    {tab:'habits', icon:'habits', title:'العادات', sub: S.habits.length ? fmt(habitsOn(todayKey()).length)+' من '+fmt(S.habits.length)+' النهاردة' : 'لسه مفيش عادات', accent:'habits'},
    {tab:'books', icon:'books', title:'المكتبة', sub: S.books.length ? countWord(S.books.length,'كتاب واحد','كتابين','كتب','كتاب') : 'فاضية', accent:'books'},
    {tab:'goals', icon:'goals', title:'الأهداف', sub: goalsFor(monthKey(new Date())).length ? monthName(monthKey(new Date())) : 'لسه مفيش أهداف', accent:'goals'},
    {tab:'achv', icon:'achv', title:'الإنجازات', sub: S.achievements.length ? fmt(S.achievements.length) + ' محفوظين' : 'لسه مفيش شهادات', accent:'achv'},
    {tab:'table', icon:'table', title:'الجداول', sub: Object.keys(S.days).length ? fmt(Object.keys(S.days).length) + ' يوم مسجل' : 'لسه مفيش بيانات', accent:'table'}
  ];
  var moreGrid = $('#moreGrid');
  if(moreGrid) moreGrid.innerHTML = tiles.map(function(t){
    return '<button class="tile" data-tab="'+t.tab+'" data-accent="'+t.accent+'">'
      + '<div class="tic">'+ICONS[t.icon]+'</div>'
      + '<div class="tt">'+t.title+'</div><div class="ts">'+t.sub+'</div></button>';
  }).join('');

  var lecTotal = S.lectures.reduce(function(a,l){ return a + (Number(l.total)||0); }, 0);
  var lecDone = S.lectures.reduce(function(a,l){ return a + Math.min(Number(l.watched)||0, Number(l.total)||0); }, 0);
  var bankTotal = S.banks.reduce(function(a,b){ return a + (Number(b.total)||0); }, 0);
  var bankDone = S.banks.reduce(function(a,b){ return a + Math.min(Number(b.solved)||0, Number(b.total)||0); }, 0);
  $('#moreSummary').innerHTML =
      '<div class="li"><div class="grow"><div class="n">امتحانات مسجلة</div></div><div class="num" style="font-size:18px">'+fmt(S.exams.length)+'</div></div>'
    + '<div class="li"><div class="grow"><div class="n">محاضرات</div><div class="s">'+(lecTotal? fmt(lecDone)+' من '+fmt(lecTotal) : 'لسه')+'</div></div></div>'
    + '<div class="li"><div class="grow"><div class="n">بنوك أسئلة</div><div class="s">'+(bankTotal? fmt(bankDone)+' من '+fmt(bankTotal)+' سؤال' : 'لسه')+'</div></div></div>'
    + '<div class="li"><div class="grow"><div class="n">تمارين في المكتبة</div></div><div class="num" style="font-size:18px">'+fmt(S.exercises.length)+'</div></div>';
}

/* ================= study ================= */
function renderStudy(){
  var exams = S.exams.slice().sort(function(a,b){ return (a.date||'') < (b.date||'') ? -1 : 1; });
  $('#examsSub').textContent = exams.length ? countWord(exams.length,'امتحان واحد','امتحانين','امتحانات','امتحان') : 'ضيفي مواد الفاينل';

  if(!exams.length){
    $('#examsList').innerHTML = emptyArt('calendar','مفيش امتحانات مسجلة.<br><b>ضيفي أول مادة من تحت.</b>');
  }else{
    $('#examsList').innerHTML = exams.map(function(e){
      var dd = e.date ? daysUntil(e.date) : null;
      var lbl = dd === null ? '' : (dd < 0 ? 'عدّى' : (dd === 0 ? 'النهاردة' : (dd === 1 ? 'بكرة' : 'باقي ' + daysWord(dd))));
      var cls = dd !== null && dd >= 0 && dd <= 3 ? 'late' : '';
      return '<div class="li2"><div class="row-between"><div style="min-width:0">'
        + '<div class="n">'+esc(e.course)+'</div>'
        + '<div class="s">'+(e.date ? prettyDate(e.date) : '—')+(e.time ? ' · ' + esc(e.time) : '')+(e.place ? ' · ' + esc(e.place) : '')+'</div>'
        + '</div><div style="display:flex;gap:6px;align-items:center">'
        + (lbl ? '<span class="pill '+cls+'">'+lbl+'</span>' : '')
        + '<button class="x" data-act="del-exam" data-id="'+e.id+'" aria-label="مسح">✕</button>'
        + '</div></div></div>';
    }).join('');
  }

  var lc = S.lectures;
  var lt = lc.reduce(function(a,l){ return a + (Number(l.total)||0); }, 0);
  var ld = lc.reduce(function(a,l){ return a + Math.min(Number(l.watched)||0, Number(l.total)||0); }, 0);
  $('#lecturesSub').textContent = lt ? fmt(ld) + ' من ' + fmt(lt) + ' محاضرة' : 'ضيفي موادك وعدد المحاضرات';
  $('#lecturesList').innerHTML = lc.length ? lc.map(function(l){
    var total = Number(l.total)||0, watched = Math.min(Number(l.watched)||0, total);
    var pct = total ? Math.round(watched/total*100) : 0;
    return '<div class="li2"><div class="ringrow" style="margin:0">'
      + ringHtml({size:44, stroke:5, pct:pct, center:'<div class="tiny" style="font-weight:700;color:var(--ink)">'+pct+'%</div>'})
      + '<div class="grow" style="min-width:0">'
      + '<div class="n" style="font-size:13.5px">'+esc(l.course)+(l.title ? ' — ' + esc(l.title) : '')+'</div>'
      + '<div class="s">'+fmt(watched)+' من '+fmt(total)+'</div></div>'
      + '<input class="num-in" type="number" min="0" max="'+(total||999)+'" step="1" value="'+watched+'" data-act="lec-watched" data-id="'+l.id+'">'
      + '<button class="x" data-act="del-lecture" data-id="'+l.id+'" aria-label="مسح">✕</button>'
      + '</div></div>';
  }).join('') : emptyArt('book','مفيش مواد مضافة.<br><b>ضيفي مادة وعدد محاضراتها.</b>');

  var bt = S.banks.reduce(function(a,b){ return a + (Number(b.total)||0); }, 0);
  var bd = S.banks.reduce(function(a,b){ return a + Math.min(Number(b.solved)||0, Number(b.total)||0); }, 0);
  $('#banksSub').textContent = bt ? fmt(bd) + ' من ' + fmt(bt) + ' سؤال' : 'ضيفي بنك أسئلة لكل مادة';
  $('#banksList').innerHTML = S.banks.length ? S.banks.map(function(b){
    var total = Number(b.total)||0, solved = Math.min(Number(b.solved)||0, total);
    var pct = total ? Math.round(solved/total*100) : 0;
    return '<div class="li2"><div class="ringrow" style="margin:0">'
      + ringHtml({size:44, stroke:5, pct:pct, center:'<div class="tiny" style="font-weight:700;color:var(--ink)">'+pct+'%</div>'})
      + '<div class="grow" style="min-width:0">'
      + '<div class="n" style="font-size:13.5px">'+esc(b.course)+(b.name ? ' — ' + esc(b.name) : '')+'</div>'
      + '<div class="s">'+fmt(solved)+' من '+fmt(total)+'</div></div>'
      + '<input class="num-in" type="number" min="0" max="'+(total||9999)+'" step="1" value="'+solved+'" data-act="bank-solved" data-id="'+b.id+'">'
      + '<button class="x" data-act="del-bank" data-id="'+b.id+'" aria-label="مسح">✕</button>'
      + '</div></div>';
  }).join('') : emptyArt('book','مفيش بنوك أسئلة.<br><b>ضيفي بنك لكل مادة.</b>');
}

/* ================= workouts ================= */
function paintWorkoutInputs(){
  var st = S.settings;
  $('#wWeight').value = st.weight === null || st.weight === '' ? '' : st.weight;
  $('#wHeight').value = st.height === null || st.height === '' ? '' : st.height;
  $('#wAge').value = st.age === null || st.age === '' ? '' : st.age;
  $('#wGoal').value = st.goal || 'lose';
  $('#wPlace').value = st.place || 'gym';
}
function renderWorkouts(){
  var m = metrics(), st = S.settings, html = '';
  if(m.bmi === null){
    html = emptyArt('dumbbell','محتاجة وزنك وطولك.<br><b>حطيهم فوق وأنا أحسب الباقي.</b>');
  }else{
    html = '<div class="grid3" style="margin-top:4px">'
      + '<div class="stat"><div class="v">'+fmt(Math.round(m.bmi*10)/10)+'</div><div class="k">BMI</div></div>'
      + '<div class="stat"><div class="v">'+fmt(m.tdee ? Math.round(m.tdee) : null)+'</div><div class="k">حرق يومي</div></div>'
      + '<div class="stat"><div class="v">'+fmt(m.target)+'</div><div class="k">هدف السعرات</div></div>'
      + '</div>'
      + '<div class="mini" style="margin-top:10px">BMI '+fmt(Math.round(m.bmi*10)/10)+' → '+m.bmiLabel+' · '+goalLabel(st.goal)+'</div>'
      + '<div class="mini" style="margin-top:4px">'+targetBasis(st)+' · الوزن المستخدم '+fmt(m.weight)+' كجم</div>';
  }
  $('#wtResults').innerHTML = html;

  var plan = (PLANS[st.goal] || PLANS.lose)[st.place] || PLANS.lose.gym;
  var day = new Date().getDay();
  var today = dayOf(todayKey(), false);
  $('#planSub').textContent = (st.place === 'home' ? 'تمرين في البيت' : 'تمرين في الجيم') + ' · ' + goalLabel(st.goal);

  $('#planList').innerHTML = [0,1,2,3,4,5,6].map(function(i){
    var p = plan[i], isToday = i === day;
    return '<div class="day'+(isToday?' today':'')+'">'
      + '<div class="dh"><div class="dn">'+AR_DAYS[i]+(isToday?' · النهاردة':'')+'</div>'
      + (isToday ? '<span class="badge'+(today.workout?' ok':'')+'">'+(today.workout?'خلص ✓':'لسه')+'</span>' : '')
      + '</div>'
      + '<div style="font-weight:700;font-size:13px;margin-top:4px">'+p.t+'</div>'
      + '<ul>'+p.x.map(function(x){ return '<li>'+sets(x)+'</li>'; }).join('')+'</ul>'
      + (isToday ? '<button class="btn '+(today.workout?'ghost':'accent')+' sm" data-act="tick-workout" style="margin-top:10px;width:100%">'+(today.workout?'شيل علامة التمرين':'علّمي إنك خلصتي النهاردة')+'</button>' : '')
      + '</div>';
  }).join('');

  renderExercises();
}
function renderExercises(){
  $('#exSub').textContent = S.exercises.length ? countWord(S.exercises.length,'تمرين واحد','تمرينين','تمارين','تمرين') : 'اسم التمرين وطريقة أدائه';
  $('#exList').innerHTML = S.exercises.length ? S.exercises.map(function(x){
    return '<div class="li2"><div class="row-between"><div style="min-width:0">'
      + '<div class="n">'+esc(x.name)+(x.muscle ? ' <span class="pill">'+esc(x.muscle)+'</span>' : '')+'</div>'
      + (x.how ? '<div class="s">'+esc(x.how)+'</div>' : '')
      + '</div><div style="display:flex;gap:6px;align-items:center">'
      + (x.video ? '<a class="link" href="'+esc(x.video)+'" target="_blank" rel="noopener">فيديو</a>' : '')
      + '<button class="link" data-act="edit-ex" data-id="'+x.id+'">تعديل</button>'
      + '<button class="x" data-act="del-ex" data-id="'+x.id+'" aria-label="مسح">✕</button>'
      + '</div></div></div>';
  }).join('') : emptyArt('dumbbell','مفيش تمارين محفوظة.<br><b>ضيفي اللي بتعمليه في الجيم.</b>');
}

/* ================= food ================= */
function renderFood(){
  var key = todayKey(), d = dayOf(key, false), m = metrics();
  var eaten = dayKcal(d);
  var pct = m.target ? Math.min(100, Math.round(eaten/m.target*100)) : 0;
  $('#kcalSub').textContent = prettyDate(key);
  $('#foodRing').innerHTML =
      ringHtml({size:104, stroke:9, pct:pct,
        center:'<div class="rval" style="font-size:22px">'+fmt(eaten)+'</div>'
             + '<div class="tiny">'+(m.target ? 'من ' + fmt(m.target) : 'الهدف مش محسوب')+'</div>'})
    + '<div class="grow">'
    + '<div class="rlabel">'+(m.target ? 'فاضلك ' + fmt(Math.max(0, m.target-eaten)) + ' سعرة' : 'حطي وزنك وطولك في الإعدادات')+'</div>'
    + '<div class="mini">'+((d.meals||[]).length ? countWord((d.meals||[]).length,'وجبة واحدة','وجبتين','وجبات','وجبة') + ' النهاردة' : 'لسه مفيش وجبات')+'</div>'
    + (m.target && eaten > m.target ? '<div class="mini" style="color:var(--paprika);font-weight:700">عديتي الهدف بـ '+fmt(eaten-m.target)+'</div>' : '')
    + '</div>';

  var meals = d.meals || [];
  $('#mealsList').innerHTML = meals.length ? meals.map(function(x){
    return '<div class="li"><div class="grow"><div class="n">'+esc(x.name)+'</div>'
      + '<div class="s">'+esc(x.portion||'—')+'</div></div>'
      + '<div class="num" style="font-size:15px">'+fmt(x.kcal)+'</div>'
      + '<button class="x" data-act="del-meal" data-id="'+x.id+'" aria-label="مسح">✕</button></div>';
  }).join('') : emptyArt('bowl','لسه مسجلتيش أكل النهاردة.<br><b>أول وجبة تحت.</b>');
}


/* ================= quran ================= */
function renderQuran(){
  var key = todayKey(), st = S.settings;
  var target = Number(st.quranDaily) || 1;
  var today = quranPagesOn(key);
  var streak = quranStreak();
  $('#quranSub').textContent = prettyDate(key);
  $('#quranRing').innerHTML =
      ringHtml({size:104, stroke:9, pct:Math.round(today/target*100),
        center:'<div class="rval" style="font-size:22px">'+fmt(today)+'</div><div class="tiny">من '+fmt(target)+' صفحة</div>'})
    + '<div class="grow"><div class="rlabel">'+(streak ? 'متواصلة ' + streakWord(streak) : 'ابدئي سلسلة النهاردة')+'</div>'
    + '<div class="mini">الأسبوع: ' + fmt(quranWeekPages()) + ' صفحة</div>'
    + '<div class="mini">'+(today >= target ? 'ورد النهاردة كامل ✓' : 'فاضلك ' + fmt(target-today) + ' صفحة')+'</div></div>';
  $('#quranStreak').textContent = '';

  var sessions = quranSessions().slice().sort(function(a,b){ return a.date < b.date ? 1 : -1; });
  $('#quranWeekSub').textContent = sessions.length ? countWord(sessions.length,'ورد واحد','وردين','أوراد','ورد') + ' مسجلين' : 'لسه مفيش أوراد';
  if(!sessions.length){
    $('#quranList').innerHTML = emptyArt('book','لسه مفيش أوراد.<br><b>سجّلي أول ورد من فوق.</b>');
    return;
  }
  var groups = {}, order = [];
  sessions.forEach(function(s){
    if(!groups[s.date]){ groups[s.date] = []; order.push(s.date); }
    groups[s.date].push(s);
  });
  $('#quranList').innerHTML = order.slice(0,14).map(function(dk){
    var list = groups[dk];
    var total = list.reduce(function(a,s){ return a + (Number(s.pages)||0); }, 0);
    return '<div class="li2"><div class="row-between"><div class="n">'+prettyDate(dk)+'</div>'
      + '<span class="pill">'+fmt(total)+' صفحة</span></div>'
      + list.map(function(s){
          return '<div class="li" style="border-bottom:0;padding:6px 0">'
            + '<div class="grow"><div class="s">'
            + (s.kind === 'review' ? 'مراجعة' : 'حفظ جديد')
            + (s.from || s.to ? ' · ' + esc(s.from||'') + (s.to ? ' ← ' + esc(s.to) : '') : '')
            + (s.note ? ' · ' + esc(s.note) : '')
            + '</div></div>'
            + '<div class="num" style="font-size:13px">'+fmt(s.pages)+' ص</div>'
            + '<button class="x" data-act="del-quran" data-id="'+s.id+'" aria-label="مسح">✕</button></div>';
        }).join('')
      + '</div>';
  }).join('');
}

/* ================= habits ================= */
var DAY_LETTER = ['ح','ن','ث','ر','خ','ج','س'];
var HABIT_IDEAS = ['ماء ٨ أكواب','ورد قرآن','مذاكرة ساعة','نوم قبل ١٢','رياضة','قراءة ١٠ صفحات'];
function renderHabits(){
  var key = todayKey(), done = habitsOn(key), hs = S.habits;
  var doneCount = done.filter(function(id){ return hs.some(function(h){ return h.id===id; }); }).length;
  $('#habitsTodaySub').textContent = hs.length ? fmt(doneCount) + ' من ' + fmt(hs.length) : 'ضيفي عاداتك الأول';

  var top = hs.length ? '<div class="ringrow" style="margin-bottom:12px">'
    + ringHtml({size:64, stroke:6, pct:hs.length ? Math.round(doneCount/hs.length*100) : 0,
        center:'<div class="rval" style="font-size:15px">'+doneCount+'/'+hs.length+'</div>'})
    + '<div class="grow mini">دوسي على العادة عشان تعلّميها</div></div>' : '';
  $('#habitsToday').innerHTML = top + (hs.length ? hs.map(function(h){
    var on = done.indexOf(h.id) > -1;
    return '<button class="chip-toggle'+(on?' on':'')+'" data-act="habit-toggle" data-id="'+h.id+'">'
      + '<span class="box">'+(on?'✓':'')+'</span><span class="nm">'+esc(h.name)+'</span></button>';
  }).join('') : emptyArt('habits','مفيش عادات لسه.<br><b>ابدئي بواحدة صغيرة.</b>'));

  var days = [];
  for(var i=6;i>=0;i--){ var d = new Date(); d.setDate(d.getDate()-i); days.push(dkey(d)); }
  if(hs.length){
    $('#habitsGrid').innerHTML = '<div class="hrow"><div class="hname"></div><div class="dots">'
      + days.map(function(dk){ return '<div class="tiny" style="flex:1;text-align:center">'+DAY_LETTER[parseDay(dk).getDay()]+'</div>'; }).join('')
      + '</div></div>'
      + hs.map(function(h){
          return '<div class="hrow"><div class="hname">'+esc(h.name)+'</div><div class="dots">'
            + days.map(function(dk){ return '<div class="dot'+(habitsOn(dk).indexOf(h.id)>-1?' on':'')+'"></div>'; }).join('')
            + '</div></div>';
        }).join('');
  }else{
    $('#habitsGrid').innerHTML = emptyArt('week','ضيفي عادة وشوفي أسبوعك هنا.');
  }

  $('#habitsList').innerHTML = hs.length ? hs.map(function(h){
    return '<div class="li"><div class="grow"><div class="n">'+esc(h.name)+'</div></div>'
      + '<button class="x" data-act="del-habit" data-id="'+h.id+'" aria-label="مسح">✕</button></div>';
  }).join('') : '<div class="mini">لسه مفيش عادات</div>';

  var ideas = HABIT_IDEAS.filter(function(t){ return !hs.some(function(h){ return h.name === t; }); }).slice(0,4);
  $('#habitSuggest').innerHTML = ideas.length
    ? '<div class="tiny" style="margin-top:14px;margin-bottom:6px">اقتراحات</div><div class="sugg" style="margin-top:0">'
      + ideas.map(function(t){ return '<button type="button" data-act="add-habit" data-name="'+esc(t)+'">+ '+esc(t)+'</button>'; }).join('')
      + '</div>'
    : '';
}

/* ================= books ================= */
var editingBook = null;
function statusLabel(s){ return s==='done' ? 'خلصته' : (s==='reading' ? 'بقرأه' : 'عايزة أقرأه'); }
function renderBooks(){
  var q = ($('#bSearch').value || '').trim().toLowerCase();
  var list = S.books.slice().sort(function(a,b){ return (b.added||0) - (a.added||0); });
  if(q){
    list = list.filter(function(b){
      return (b.title||'').toLowerCase().indexOf(q) > -1
          || (b.author||'').toLowerCase().indexOf(q) > -1
          || (b.category||'').toLowerCase().indexOf(q) > -1;
    });
  }
  var total = S.books.length;
  var done = S.books.filter(function(b){ return b.status==='done'; }).length;
  var reading = S.books.filter(function(b){ return b.status==='reading'; }).length;
  $('#booksCount').textContent = total
    ? countWord(total,'كتاب واحد','كتابين','كتب','كتاب') + ' في المكتبة · بتقرأي ' + reading + ' · خلصتي ' + done
    : 'لسه مفيش كتب';

  if(!list.length){
    $('#booksList').innerHTML = emptyArt('book', total ? 'مفيش كتاب بالاسم ده.' : 'المكتبة فاضية.<br><b>ضيفي أول كتاب من تحت.</b>');
    return;
  }
  $('#booksList').innerHTML = list.map(function(b){
    var p = Math.max(0, Math.min(100, Number(b.progress)||0));
    return '<div class="book"><div class="ringrow" style="margin:0">'
      + ringHtml({size:46, stroke:5, pct:p, center:'<div class="tiny" style="font-weight:700;color:var(--ink)">'+p+'%</div>'})
      + '<div style="min-width:0"><div class="t">'+esc(b.title)+'</div>'
      + '<div class="a">'+esc(b.author||'—')+(b.category ? ' · '+esc(b.category) : '')+'</div></div></div>'
      + '<div class="row-between" style="margin-top:8px">'
      + '<span class="pill '+b.status+'">'+statusLabel(b.status)+'</span>'
      + '<div class="book-actions">'
      + (b.link ? '<a class="link" href="'+esc(b.link)+'" target="_blank" rel="noopener">افتحي PDF</a>' : '')
      + '<button class="link" data-act="edit-book" data-id="'+b.id+'">تعديل</button>'
      + '<button class="x" data-act="del-book" data-id="'+b.id+'" aria-label="مسح">✕</button>'
      + '</div></div></div>';
  }).join('');
}
function resetBookForm(){
  editingBook = null;
  $('#bookForm').reset();
  $('#bProgress').value = 0;
  $('#bProgressVal').textContent = '0';
  $('#bookFormTitle').textContent = 'ضيفي كتاب';
  $('#bookSubmit').textContent = 'ضيفي';
  $('#bookCancel').style.display = 'none';
}

/* ================= goals ================= */
function renderGoals(){
  var mk = monthKey(new Date());
  var list = goalsFor(mk);
  var done = list.filter(function(g){ return g.done; }).length;
  $('#goalsSub').textContent = monthName(mk);
  $('#goalsRing').innerHTML =
      ringHtml({size:104, stroke:9, pct:(list.length ? Math.round(done/list.length*100) : 0),
        center:'<div class="rval" style="font-size:22px">'+fmt(done)+'/'+fmt(list.length)+'</div><div class="tiny">خلصتيهم</div>'})
    + '<div class="grow"><div class="rlabel">'+(list.length ? 'هدف الشهر' : 'لسه مفيش أهداف')+'</div>'
    + '<div class="mini">'+(list.length - done) + ' فاضلين · ' + monthName(mk) + '</div></div>';

  $('#goalsList').innerHTML = list.length ? list.map(function(g){
    return '<div class="li"><button class="chip-toggle'+(g.done?' on':'')+'" data-act="goal-toggle" data-id="'+g.id+'" style="margin:0;flex:1">'
      + '<span class="box">'+(g.done?'✓':'')+'</span><span class="nm">'+esc(g.text)+'</span></button>'
      + '<button class="x" data-act="del-goal" data-id="'+g.id+'" aria-label="مسح">✕</button></div>';
  }).join('') : emptyArt('target','مفيش أهداف للشهر ده.<br><b>هدف واحد يكفي.</b>');

  var reviews = S.reviews.slice().sort(function(a,b){ return a.date < b.date ? 1 : -1; });
  $('#reviewsList').innerHTML = reviews.length ? reviews.slice(0,4).map(function(r){
    return '<div class="li2"><div class="row-between"><div class="n">أسبوع '+shortDate(r.date)+'</div>'
      + '<button class="x" data-act="del-review" data-id="'+r.id+'" aria-label="مسح">✕</button></div>'
      + (r.wins ? '<div class="s" style="margin-top:4px">مشي كويس: '+esc(r.wins)+'</div>' : '')
      + (r.blockers ? '<div class="s">وقفني: '+esc(r.blockers)+'</div>' : '')
      + (r.next ? '<div class="s">الخطة: '+esc(r.next)+'</div>' : '')
      + '</div>';
  }).join('') : '<div class="mini">لسه مفيش مراجعات</div>';
}

/* ================= achievements ================= */
function renderAchv(){
  $('#achvSub').textContent = S.achievements.length
    ? countWord(S.achievements.length,'إنجاز واحد','إنجازين','إنجازات','إنجاز') + ' محفوظين'
    : 'شهاداتك وإنجازاتك في مكان واحد';
  var list = S.achievements.slice().sort(function(a,b){ return (b.date||'') < (a.date||'') ? -1 : 1; });
  $('#achvList').innerHTML = list.length ? list.map(function(a){
    return '<div class="li2">'
      + '<div class="row-between" style="margin-bottom:6px">'
      + '<span class="pill '+(a.type === 'win' ? 'win' : 'cert')+'">'+(a.type === 'win' ? 'إنجاز' : 'شهادة')+'</span>'
      + '<div style="display:flex;gap:6px;align-items:center">'
      + (a.link ? '<a class="link" href="'+esc(a.link)+'" target="_blank" rel="noopener">افتحي</a>' : '')
      + '<button class="x" data-act="del-achv" data-id="'+a.id+'" aria-label="مسح">✕</button>'
      + '</div></div>'
      + '<div class="n">'+esc(a.title)+'</div>'
      + '<div class="s">'+(a.org ? esc(a.org) : '')+(a.date ? (a.org ? ' · ' : '') + prettyDate(a.date) : '')+'</div>'
      + (a.note ? '<div class="s">'+esc(a.note)+'</div>' : '')
      + '</div>';
  }).join('') : emptyArt('medal','مفيش شهادات لسه.<br><b>ضيفي أول واحدة من تحت.</b>');
}

/* ================= daily table ================= */
function renderTables(){
  var keys = Object.keys(S.days).sort().reverse();
  var t = todayKey();
  $('#rowsCount').textContent = keys.length ? keys.length + ' يوم مسجل' : 'مفيش صفوف لسه';
  if(!keys.length){
    $('#rowsList').innerHTML = emptyArt('calendar','مفيش بيانات لسه.<br><b>أضيفي أول صف من فوق.</b>');
    return;
  }
  var wGoal = Number(S.settings.waterGoal) || 8;
  var rows = keys.map(function(k){
    var d = dayOf(k, false);
    return '<tr'+(k===t?' class="today"':'')+'>'
      + '<td class="date">'+shortDate(k)+'</td>'
      + '<td>'+(d.weight ? fmt(d.weight) : '<span class="dash">—</span>')+'</td>'
      + '<td>'+fmt(d.water)+'/'+fmt(wGoal)+'</td>'
      + '<td>'+(d.sleep ? fmt(d.sleep) : '<span class="dash">—</span>')+'</td>'
      + '<td>'+fmt(dayKcal(d))+'</td>'
      + '<td>'+(d.workout ? '<span class="tick">✓</span>' : '<span class="dash">—</span>')+'</td>'
      + '<td><button class="x" data-act="del-row" data-key="'+k+'" aria-label="مسح">✕</button></td>'
      + '</tr>';
  }).join('');
  $('#rowsList').innerHTML =
    '<div class="table-wrap"><table>'
    + '<colgroup><col style="width:19%"><col style="width:15%"><col style="width:14%"><col style="width:14%"><col style="width:15%"><col style="width:13%"><col style="width:10%"></colgroup>'
    + '<thead><tr><th>التاريخ</th><th>وزن</th><th>ماء</th><th>نوم</th><th>سعرات</th><th>تمرين</th><th></th></tr></thead>'
    + '<tbody>'+rows+'</tbody></table></div>';
}

/* ================= settings ================= */
function fillSettings(){
  var st = S.settings;
  $('#sName').value = st.name || '';
  $('#sAge').value = st.age || '';
  $('#sSex').value = st.sex || 'female';
  $('#sWeight').value = st.weight === null ? '' : st.weight;
  $('#sHeight').value = st.height === null ? '' : st.height;
  $('#sGoal').value = st.goal || 'lose';
  $('#sPlace').value = st.place || 'gym';
  $('#sActivity').value = String(st.activity || 1.375);
  $('#sWater').value = st.waterGoal || 8;
  $('#sSleep').value = st.sleepGoal || 8;
  $('#sQuran').value = st.quranDaily || 1;
  $('#sOverride').value = st.kcalOverride || '';
}

/* ================= render all ================= */
function renderAll(){
  renderHome(); renderMore(); renderStudy(); renderWorkouts(); renderFood();
  renderQuran(); renderHabits(); renderBooks(); renderGoals(); renderAchv(); renderTables();
}


/* ================= navigation ================= */
/* One continuous page: every section is stacked, the rail just scrolls to it. */
function navOffset(){
  var bar = $('.topbar');
  if(bar && getComputedStyle(bar).display !== 'none') return bar.offsetHeight + 10;
  return 12;
}
function highlight(tab){
  $$('.rlink').forEach(function(b){ b.classList.toggle('active', b.dataset.tab === tab); });
}
function railIsOpen(){
  var rail = $('#rail');
  return !!(rail && rail.classList.contains('open'));
}
function openRail(){
  var rail = $('#rail'), scrim = $('#scrim'), tg = $('#navToggle');
  if(!rail) return;
  rail.classList.add('open');
  if(scrim) scrim.classList.add('open');
  if(tg) tg.setAttribute('aria-expanded', 'true');
  document.body.classList.add('noscroll');
}
function closeRail(){
  var rail = $('#rail'), scrim = $('#scrim'), tg = $('#navToggle');
  if(rail) rail.classList.remove('open');
  if(scrim) scrim.classList.remove('open');
  if(tg) tg.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('noscroll');
}
function go(tab){
  var el = $('#view-' + tab);
  if(!el) return;
  if(tab === 'workouts') paintWorkoutInputs();
  closeRail();
  highlight(tab);
  var y = el.getBoundingClientRect().top + (window.pageYOffset || 0) - navOffset();
  y = Math.max(0, Math.round(y));
  try{ window.scrollTo({top:y, behavior:'smooth'}); }catch(e){ window.scrollTo(0, y); }
  try{ if(history.replaceState) history.replaceState(null, '', '#' + tab); }catch(e){}
}
function restoreHash(){
  var h = (location.hash || '').replace('#', '');
  if(!h) return;
  var el = document.getElementById('view-' + h);
  if(!el) return;
  var y = Math.max(0, Math.round(el.getBoundingClientRect().top + (window.pageYOffset || 0) - navOffset()));
  window.scrollTo(0, y);
  highlight(h);
}
function spy(){
  var secs = $$('.view');
  if(!secs.length) return;
  var y = window.pageYOffset || 0;
  var probe = y + navOffset() + window.innerHeight * 0.3;
  var best = secs[0];
  secs.forEach(function(sec){
    var top = sec.getBoundingClientRect().top + y;
    if(top <= probe) best = sec;
  });
  if(y + window.innerHeight >= document.documentElement.scrollHeight - 4) best = secs[secs.length - 1];
  highlight(best.id.replace('view-', ''));
}
(function wireNav(){
  var tg = $('#navToggle'), scrim = $('#scrim');
  if(tg) tg.addEventListener('click', function(){ railIsOpen() ? closeRail() : openRail(); });
  if(scrim) scrim.addEventListener('click', closeRail);
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && railIsOpen()) closeRail(); });
  var ticking = false;
  window.addEventListener('scroll', function(){
    if(ticking) return;
    ticking = true;
    requestAnimationFrame(function(){ ticking = false; spy(); });
  }, {passive:true});
  window.addEventListener('resize', spy);
})();

/* ================= clicks ================= */
document.addEventListener('click', function(e){
  var tabBtn = e.target.closest('[data-tab]');
  if(tabBtn){ go(tabBtn.dataset.tab); return; }
  var btn = e.target.closest('[data-act]');
  if(!btn) return;
  var act = btn.dataset.act, id = btn.dataset.id, key = todayKey();

  if(act === 'toggle-theme'){
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    S.settings.theme = next;
    applyTheme(next);
    save();
  }
  if(act === 'open-settings'){ fillSettings(); $('#settingsOverlay').classList.add('open'); }
  if(act === 'close-settings'){ $('#settingsOverlay').classList.remove('open'); }
  if(act === 'water-plus'){ var dp = dayOf(key, true); dp.water = Math.min(30, (dp.water||0)+1); save(); renderAll(); }
  if(act === 'water-minus'){ var dm = dayOf(key, true); dm.water = Math.max(0, (dm.water||0)-1); save(); renderAll(); }
  if(act === 'tick-workout'){ var dw = dayOf(key, true); dw.workout = !dw.workout; save(); renderAll(); }

  if(act === 'habit-toggle'){ toggleHabit(id, key); save(); renderAll(); }
  if(act === 'add-habit'){
    var nm = btn.dataset.name;
    if(nm && !S.habits.some(function(h){ return h.name === nm; })){
      S.habits.push({id:uid('h'), name:nm});
      save(); renderAll();
    }
  }
  if(act === 'del-habit'){
    S.habits = S.habits.filter(function(h){ return h.id !== id; });
    Object.keys(S.habitLog).forEach(function(k){
      S.habitLog[k] = (S.habitLog[k]||[]).filter(function(x){ return x !== id; });
    });
    save(); renderAll();
  }

  if(act === 'del-exam'){ S.exams = S.exams.filter(function(x){ return x.id !== id; }); save(); renderAll(); }
  if(act === 'del-lecture'){ S.lectures = S.lectures.filter(function(x){ return x.id !== id; }); save(); renderAll(); }
  if(act === 'del-bank'){ S.banks = S.banks.filter(function(x){ return x.id !== id; }); save(); renderAll(); }
  if(act === 'del-quran'){
    S.quran.sessions = quranSessions().filter(function(x){ return x.id !== id; });
    save(); renderAll();
  }
  if(act === 'goal-toggle'){
    S.goals = S.goals.map(function(g){ return g.id === id ? Object.assign({}, g, {done:!g.done}) : g; });
    save(); renderAll();
  }
  if(act === 'del-goal'){ S.goals = S.goals.filter(function(g){ return g.id !== id; }); save(); renderAll(); }
  if(act === 'del-review'){ S.reviews = S.reviews.filter(function(r){ return r.id !== id; }); save(); renderAll(); }
  if(act === 'del-achv'){ S.achievements = S.achievements.filter(function(a){ return a.id !== id; }); save(); renderAll(); }

  if(act === 'del-book'){ S.books = S.books.filter(function(b){ return b.id !== id; }); save(); renderAll(); }
  if(act === 'edit-book'){
    var b = S.books.filter(function(x){ return x.id === id; })[0];
    if(!b) return;
    editingBook = b.id;
    $('#bTitle').value = b.title || '';
    $('#bAuthor').value = b.author || '';
    $('#bCategory').value = b.category || '';
    $('#bStatus').value = b.status || 'want';
    $('#bLink').value = b.link || '';
    $('#bProgress').value = b.progress || 0;
    $('#bProgressVal').textContent = b.progress || 0;
    $('#bookFormTitle').textContent = 'تعديل الكتاب';
    $('#bookSubmit').textContent = 'احفظي التعديل';
    $('#bookCancel').style.display = 'block';
    $('#bookForm').scrollIntoView({behavior:'smooth', block:'center'});
  }
  if(act === 'del-meal'){
    var dk = dayOf(key, true);
    dk.meals = dk.meals.filter(function(x){ return x.id !== id; });
    save(); renderAll();
  }
  if(act === 'del-row'){ delete S.days[btn.dataset.key]; save(); renderAll(); }

  if(act === 'edit-ex'){
    var ex = S.exercises.filter(function(x){ return x.id === id; })[0];
    if(!ex) return;
    editingEx = ex.id;
    $('#xName').value = ex.name || '';
    $('#xMuscle').value = ex.muscle || '';
    $('#xHow').value = ex.how || '';
    $('#xVideo').value = ex.video || '';
    $('#exSubmit').textContent = 'احفظي التعديل';
    $('#exCancel').style.display = 'block';
    $('#exForm').scrollIntoView({behavior:'smooth', block:'center'});
  }
  if(act === 'del-ex'){ S.exercises = S.exercises.filter(function(x){ return x.id !== id; }); save(); renderAll(); }

  if(act === 'import'){
    var inp = $('#importFile');
    if(inp){ inp.value = ''; inp.click(); }
  }
  if(act === 'export'){
    var blob = new Blob([JSON.stringify(S, null, 2)], {type:'application/json'});
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'my-data-' + todayKey() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
  }
  if(act === 'reset'){
    if(confirm('هتمسح كل الكتب والمواد والوجبات والعادات والأهداف والإعدادات. متأكدة؟')){
      S = blank(); save(); resetBookForm(); fillSettings(); renderAll();
      $('#settingsOverlay').classList.remove('open');
    }
  }
});

/* number inputs inside lists */
document.addEventListener('change', function(e){
  var el = e.target;
  var act = el.dataset && el.dataset.act;
  if(!act) return;
  var id = el.dataset.id;
  if(act === 'lec-watched'){
    var v = Math.max(0, parseInt(el.value, 10) || 0);
    S.lectures = S.lectures.map(function(l){ return l.id === id ? Object.assign({}, l, {watched:Math.min(v, Number(l.total)||v)}) : l; });
    save(); renderAll();
  }
  if(act === 'bank-solved'){
    var b = Math.max(0, parseInt(el.value, 10) || 0);
    S.banks = S.banks.map(function(x){ return x.id === id ? Object.assign({}, x, {solved:Math.min(b, Number(x.total)||b)}) : x; });
    save(); renderAll();
  }
});

/* ================= forms ================= */
$('#bProgress').addEventListener('input', function(){ $('#bProgressVal').textContent = this.value; });
$('#bStatus').addEventListener('change', function(){
  if(this.value === 'done'){ $('#bProgress').value = 100; $('#bProgressVal').textContent = '100'; }
});
$('#bSearch').addEventListener('input', renderBooks);
$('#bookCancel').addEventListener('click', function(){ resetBookForm(); });

$('#bookForm').addEventListener('submit', function(e){
  e.preventDefault();
  var title = $('#bTitle').value.trim();
  if(!title) return;
  var data = {
    title:title,
    author:$('#bAuthor').value.trim(),
    category:$('#bCategory').value.trim(),
    status:$('#bStatus').value,
    link:$('#bLink').value.trim(),
    progress:Math.max(0, Math.min(100, parseInt($('#bProgress').value,10)||0))
  };
  if(data.status === 'done') data.progress = 100;
  if(editingBook){
    S.books = S.books.map(function(b){ return b.id === editingBook ? Object.assign({}, b, data) : b; });
  }else{
    S.books.push(Object.assign({id:uid('b'), added:Date.now()}, data));
  }
  save(); resetBookForm(); renderAll();
});

$('#mealForm').addEventListener('submit', function(e){
  e.preventDefault();
  var name = $('#mName').value.trim();
  var kcal = parseInt($('#mKcal').value,10);
  if(!name || !isFinite(kcal)) return;
  var d = dayOf(todayKey(), true);
  d.meals.push({id:uid('m'), name:name, portion:$('#mPortion').value.trim(), kcal:kcal});
  save();
  $('#mName').value = ''; $('#mPortion').value = ''; $('#mKcal').value = '';
  renderAll();
});

$('#rowForm').addEventListener('submit', function(e){
  e.preventDefault();
  var key = $('#tDate').value || todayKey();
  var d = dayOf(key, true);
  var w = numOrNull($('#tWeight').value);
  var wa = numOrNull($('#tWater').value);
  var sl = numOrNull($('#tSleep').value);
  if(w !== null) d.weight = w;
  if(wa !== null) d.water = wa;
  if(sl !== null) d.sleep = sl;
  d.workout = $('#tWorkout').checked;
  save();
  $('#tWeight').value = ''; $('#tWater').value = ''; $('#tSleep').value = ''; $('#tWorkout').checked = false;
  renderAll();
});

$('#examForm').addEventListener('submit', function(e){
  e.preventDefault();
  var course = $('#eCourse').value.trim(), date = $('#eDate').value;
  if(!course || !date) return;
  S.exams.push({id:uid('e'), course:course, date:date, time:$('#eTime').value, place:$('#ePlace').value.trim()});
  save();
  $('#eCourse').value = ''; $('#eDate').value = ''; $('#eTime').value = ''; $('#ePlace').value = '';
  renderAll();
});

$('#lectureForm').addEventListener('submit', function(e){
  e.preventDefault();
  var course = $('#lCourse').value.trim(), total = parseInt($('#lTotal').value,10);
  if(!course || !isFinite(total) || total < 1) return;
  S.lectures.push({id:uid('l'), course:course, title:$('#lTitle').value.trim(), watched:0, total:total});
  save();
  $('#lCourse').value = ''; $('#lTitle').value = ''; $('#lTotal').value = '';
  renderAll();
});

$('#bankForm').addEventListener('submit', function(e){
  e.preventDefault();
  var course = $('#qCourse').value.trim(), total = parseInt($('#qTotal').value,10);
  if(!course || !isFinite(total) || total < 1) return;
  S.banks.push({id:uid('q'), course:course, name:$('#qName').value.trim(), solved:0, total:total});
  save();
  $('#qCourse').value = ''; $('#qName').value = ''; $('#qTotal').value = '';
  renderAll();
});

var editingEx = null;
$('#exCancel').addEventListener('click', function(){
  editingEx = null;
  $('#exForm').reset();
  $('#exSubmit').textContent = 'ضيفي تمرين';
  this.style.display = 'none';
});
$('#exForm').addEventListener('submit', function(e){
  e.preventDefault();
  var name = $('#xName').value.trim();
  if(!name) return;
  var data = {name:name, muscle:$('#xMuscle').value.trim(), how:$('#xHow').value.trim(), video:$('#xVideo').value.trim()};
  if(editingEx){
    S.exercises = S.exercises.map(function(x){ return x.id === editingEx ? Object.assign({}, x, data) : x; });
    editingEx = null;
    $('#exSubmit').textContent = 'ضيفي تمرين';
    $('#exCancel').style.display = 'none';
  }else{
    S.exercises.push(Object.assign({id:uid('x')}, data));
  }
  save(); $('#exForm').reset(); renderAll();
});

$('#quranForm').addEventListener('submit', function(e){
  e.preventDefault();
  var pages = parseFloat($('#qPages').value);
  if(!isFinite(pages) || pages <= 0) return;
  S.quran.sessions.push({
    id:uid('q'), date:todayKey(), kind:$('#qKind').value, pages:pages,
    from:$('#qFrom').value.trim(), to:$('#qTo').value.trim(), note:$('#qNote').value.trim()
  });
  save();
  $('#qPages').value = ''; $('#qFrom').value = ''; $('#qTo').value = ''; $('#qNote').value = '';
  renderAll();
});

$('#habitForm').addEventListener('submit', function(e){
  e.preventDefault();
  var name = $('#hName').value.trim();
  if(!name) return;
  S.habits.push({id:uid('h'), name:name});
  save(); $('#hName').value = ''; renderAll();
});

$('#goalForm').addEventListener('submit', function(e){
  e.preventDefault();
  var text = $('#gText').value.trim();
  if(!text) return;
  S.goals.push({id:uid('g'), month:monthKey(new Date()), text:text, done:false});
  save(); $('#gText').value = ''; renderAll();
});

$('#reviewForm').addEventListener('submit', function(e){
  e.preventDefault();
  var w = $('#rWins').value.trim(), b = $('#rBlockers').value.trim(), n = $('#rNext').value.trim();
  if(!w && !b && !n) return;
  S.reviews.push({id:uid('r'), date:todayKey(), wins:w, blockers:b, next:n});
  save();
  $('#rWins').value = ''; $('#rBlockers').value = ''; $('#rNext').value = '';
  renderAll();
});

$('#achvForm').addEventListener('submit', function(e){
  e.preventDefault();
  var title = $('#aTitle').value.trim();
  if(!title) return;
  S.achievements.push({
    id:uid('a'), title:title, type:$('#aType').value, date:$('#aDate').value,
    org:$('#aOrg').value.trim(), link:$('#aLink').value.trim(), note:$('#aNote').value.trim()
  });
  save(); $('#achvForm').reset(); renderAll();
});

/* workout inputs */
['wWeight','wHeight','wAge'].forEach(function(id){
  $('#'+id).addEventListener('change', function(){
    var v = numOrNull(this.value);
    if(id === 'wWeight') S.settings.weight = v;
    if(id === 'wHeight') S.settings.height = v;
    if(id === 'wAge') S.settings.age = v;
    save(); renderAll();
  });
});
$('#wGoal').addEventListener('change', function(){ S.settings.goal = this.value; save(); renderAll(); });
$('#wPlace').addEventListener('change', function(){ S.settings.place = this.value; save(); renderAll(); });

/* settings */
$('#settingsForm').addEventListener('submit', function(e){
  e.preventDefault();
  S.settings.name = $('#sName').value.trim();
  S.settings.age = numOrNull($('#sAge').value);
  S.settings.sex = $('#sSex').value;
  S.settings.weight = numOrNull($('#sWeight').value);
  S.settings.height = numOrNull($('#sHeight').value);
  S.settings.goal = $('#sGoal').value;
  S.settings.place = $('#sPlace').value;
  S.settings.activity = parseFloat($('#sActivity').value) || 1.375;
  S.settings.waterGoal = numOrNull($('#sWater').value) || 8;
  S.settings.sleepGoal = numOrNull($('#sSleep').value) || 8;
  S.settings.quranDaily = numOrNull($('#sQuran').value) || 1;
  S.settings.kcalOverride = numOrNull($('#sOverride').value);
  save(); paintWorkoutInputs(); renderAll();
  $('#settingsOverlay').classList.remove('open');
});
$('#settingsOverlay').addEventListener('click', function(e){ if(e.target === this) this.classList.remove('open'); });

/* import */
$('#importFile').addEventListener('change', function(){
  var f = this.files && this.files[0];
  if(!f) return;
  var fr = new FileReader();
  fr.onload = function(){
    try{
      var data = JSON.parse(String(fr.result));
      if(!data || typeof data !== 'object') throw new Error('bad');
      S = normalize(data);
      save(); fillSettings(); paintWorkoutInputs(); renderAll();
      alert('تم استيراد بياناتك');
    }catch(e){ alert('الملف مش صالح'); }
  };
  fr.readAsText(f);
});

/* ================= account / cloud ================= */
function wireAccount(){
  var box = $('#accountBox');
  if(!box) return;
  if(window.Store && Store.mode === 'cloud'){
    box.style.display = 'block';
    $('#accountLine').textContent = Store.email ? ('مسجل دخول بـ ' + Store.email) : 'متصل بالسحابة';
    $('#signOutBtn').addEventListener('click', function(){ Store.signOut(); });
  }
}

/* ================= init ================= */
function start(){
  $('#tDate').value = todayKey();
  applyTheme(currentTheme());
  $$('.cicon[data-icon]').forEach(function(el){
    el.innerHTML = ICONS[el.getAttribute('data-icon')] || ICONS.plus;
  });
  fillSettings();
  paintWorkoutInputs();
  wireAccount();
  renderAll();
  spy();
  restoreHash();
  if(location.hash){
    setTimeout(restoreHash, 400);
    if(document.fonts && document.fonts.ready){
      document.fonts.ready.then(restoreHash).catch(function(){});
    }
    window.addEventListener('load', restoreHash);
  }
}
function boot(){
  var chain = (window.Store && Store.ready) ? Promise.resolve(Store.ready) : Promise.resolve();
  chain.catch(function(){}).then(function(){
    var remote = null;
    if(window.Store && Store.load){
      try{ remote = Store.load(); }catch(e){ remote = null; }
    }
    return Promise.resolve(remote).then(function(r){
      S = normalize(r || readLocal());
      try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){}
      start();
    });
  }).catch(function(err){
    S = normalize(readLocal());
    start();
    if(window.console) console.error('boot failed', err);
  });
}
window.__app = {get S(){ return S; }, metrics:metrics, renderAll:renderAll, save:save, boot:boot};
boot();
})();

/* cloud store: Supabase auth + Postgres, with localStorage kept as the offline copy.
   Loaded after store-local.js. If config.js is empty (or supabase-js failed to load)
   this file does nothing and the app stays in local mode. */
(function(){
  var CFG = window.APP_CONFIG || {};
  if(!CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY || !window.supabase){
    if(window.console) console.info('cloud mode off: fill config.js to turn it on');
    return;
  }
  var sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
  var user = null;
  var readyDone = false, resolveReady;
  var ready = new Promise(function(r){ resolveReady = r; });
  var timer = null;
  var overlay = document.getElementById('authOverlay');
  var msg = document.getElementById('authMsg');

  function done(){ if(!readyDone){ readyDone = true; resolveReady(); } }
  function showAuth(){ if(overlay) overlay.classList.add('open'); }
  function hideAuth(){ if(overlay) overlay.classList.remove('open'); }
  function say(t){ if(msg) msg.textContent = t || ''; }
  function arErr(m){
    if(!m) return 'حصلت مشكلة، جربي تاني';
    if(/Invalid login credentials/i.test(m)) return 'الإيميل أو الباسورد غلط';
    if(/already registered/i.test(m)) return 'الإيميل ده متسجل قبل كده، سجلي دخول';
    if(/Email not confirmed/i.test(m)) return 'لازم تأكدي الإيميل الأول';
    if(/at least 6 characters/i.test(m)) return 'الباسورد لازم 6 حروف على الأقل';
    return m;
  }

  function wire(){
    var form = document.getElementById('authForm');
    if(form) form.addEventListener('submit', function(e){
      e.preventDefault(); say('');
      var email = (document.getElementById('authEmail').value || '').trim();
      var pass = document.getElementById('authPass').value || '';
      if(!email || !pass){ say('اكتبي الإيميل والباسورد'); return; }
      sb.auth.signInWithPassword({email:email, password:pass}).then(function(r){
        if(r.error) say(arErr(r.error.message));
      });
    });
    var su = document.getElementById('authSignup');
    if(su) su.addEventListener('click', function(){
      say('');
      var email = (document.getElementById('authEmail').value || '').trim();
      var pass = document.getElementById('authPass').value || '';
      if(!email || pass.length < 6){ say('اكتبي إيميل وباسورد 6 حروف على الأقل'); return; }
      sb.auth.signUp({email:email, password:pass}).then(function(r){
        if(r.error) say(arErr(r.error.message));
        else if(!(r.data && r.data.session)) say('بعتنالك إيميل تأكيد، افتحيه وبعدها سجلي دخول');
      });
    });
  }

  sb.auth.onAuthStateChange(function(_ev, session){
    if(session && session.user){ user = session.user; hideAuth(); done(); }
  });
  sb.auth.getSession().then(function(r){
    var s = r && r.data && r.data.session;
    if(s && s.user){ user = s.user; hideAuth(); done(); }
    else showAuth();
  });

  /* ---------------- tables ---------------- */
  function n(v){ return (v === undefined || v === null || v === '') ? null : Number(v); }
  var SYNC = [
    {t:'profiles', key:['id'], noDelete:true, rows:function(S,uid){
      return [{id:uid, settings:S.settings || {}, updated_at:new Date().toISOString()}];
    }},
    {t:'books', key:['id'], rows:function(S,uid){
      return (S.books||[]).map(function(b){ return {id:String(b.id), user_id:uid, title:b.title||'', author:b.author||'',
        category:b.category||'', link:b.link||'', status:b.status||'want', progress:Math.round(Number(b.progress)||0), added:Number(b.added)||0}; });
    }},
    {t:'day_logs', key:['user_id','day'], rows:function(S,uid){
      return Object.keys(S.days||{}).map(function(k){ var d = S.days[k];
        return {user_id:uid, day:k, weight:n(d.weight), water:Math.round(Number(d.water)||0), sleep:n(d.sleep), workout:!!d.workout}; });
    }},
    {t:'meals', key:['id'], rows:function(S,uid){
      var out = [];
      Object.keys(S.days||{}).forEach(function(k){
        ((S.days[k]||{}).meals||[]).forEach(function(m){
          out.push({id:String(m.id), user_id:uid, day:k, name:m.name||'', portion:m.portion||'', kcal:Math.round(Number(m.kcal)||0)});
        });
      });
      return out;
    }},
    {t:'exams', key:['id'], rows:function(S,uid){
      return (S.exams||[]).map(function(e){ return {id:String(e.id), user_id:uid, course:e.course||'', exam_date:e.date||null,
        exam_time:e.time||'', place:e.place||''}; });
    }},
    {t:'lectures', key:['id'], rows:function(S,uid){
      return (S.lectures||[]).map(function(l){ return {id:String(l.id), user_id:uid, course:l.course||'', title:l.title||'',
        watched:Math.round(Number(l.watched)||0), total:Math.round(Number(l.total)||0)}; });
    }},
    {t:'question_banks', key:['id'], rows:function(S,uid){
      return (S.banks||[]).map(function(b){ return {id:String(b.id), user_id:uid, course:b.course||'', name:b.name||'',
        solved:Math.round(Number(b.solved)||0), total:Math.round(Number(b.total)||0)}; });
    }},
    {t:'quran_log', key:['id'], rows:function(S,uid){
      var list = (S.quran && S.quran.sessions) || [];
      return list.map(function(s){ return {id:String(s.id), user_id:uid, day:s.date||null, kind:s.kind||'new',
        pages:Number(s.pages)||0, surah_from:s.from||'', surah_to:s.to||'', note:s.note||''}; });
    }},
    {t:'habits', key:['id'], rows:function(S,uid){
      return (S.habits||[]).map(function(h){ return {id:String(h.id), user_id:uid, name:h.name||''}; });
    }},
    {t:'habit_log', key:['user_id','day','habit_id'], rows:function(S,uid){
      var out = [];
      Object.keys(S.habitLog||{}).forEach(function(day){
        (S.habitLog[day]||[]).forEach(function(hid){ out.push({user_id:uid, day:day, habit_id:String(hid)}); });
      });
      return out;
    }},
    {t:'goals', key:['id'], rows:function(S,uid){
      return (S.goals||[]).map(function(g){ return {id:String(g.id), user_id:uid, month:g.month||'', goal_text:g.text||'', done:!!g.done}; });
    }},
    {t:'reviews', key:['id'], rows:function(S,uid){
      return (S.reviews||[]).map(function(r){ return {id:String(r.id), user_id:uid, day:r.date||null,
        wins:r.wins||'', blockers:r.blockers||'', next_step:r.next||''}; });
    }},
    {t:'achievements', key:['id'], rows:function(S,uid){
      return (S.achievements||[]).map(function(a){ return {id:String(a.id), user_id:uid, title:a.title||'', kind:a.type||'cert',
        day:a.date||null, org:a.org||'', link:a.link||'', note:a.note||''}; });
    }},
    {t:'exercises', key:['id'], rows:function(S,uid){
      return (S.exercises||[]).map(function(x){ return {id:String(x.id), user_id:uid, name:x.name||'', muscle:x.muscle||'',
        how_to:x.how||'', video:x.video||''}; });
    }}
  ];
  function ownerCol(t){ return t === 'profiles' ? 'id' : 'user_id'; }

  /* ---------------- load ---------------- */
  function load(){
    if(!user) return Promise.resolve(null);
    var uid = user.id;
    var qs = SYNC.map(function(def){
      return sb.from(def.t).select('*').eq(ownerCol(def.t), uid);
    });
    return Promise.all(qs).then(function(res){
      var data = {}, bad = null;
      res.forEach(function(r, i){
        if(r && r.error) bad = r.error;
        data[SYNC[i].t] = (r && r.data) || [];
      });
      if(bad) throw bad;
      var empty = Object.keys(data).every(function(t){ return !data[t].length; });
      if(empty) return null;

      var st = {settings:(data.profiles[0] && data.profiles[0].settings) || {}};
      st.books = data.books.map(function(r){
        return {id:r.id, title:r.title, author:r.author||'', category:r.category||'', link:r.link||'',
                status:r.status||'want', progress:r.progress||0, added:r.added||0};
      });
      st.days = {};
      data.day_logs.forEach(function(r){
        st.days[r.day] = {weight:r.weight, water:r.water||0, sleep:r.sleep, workout:!!r.workout, meals:[]};
      });
      data.meals.forEach(function(r){
        if(!st.days[r.day]) st.days[r.day] = {weight:null, water:0, sleep:null, workout:false, meals:[]};
        st.days[r.day].meals.push({id:r.id, name:r.name, portion:r.portion||'', kcal:r.kcal||0});
      });
      st.exams = data.exams.map(function(r){ return {id:r.id, course:r.course, date:r.exam_date, time:r.exam_time||'', place:r.place||''}; });
      st.lectures = data.lectures.map(function(r){ return {id:r.id, course:r.course, title:r.title||'', watched:r.watched||0, total:r.total||0}; });
      st.banks = data.question_banks.map(function(r){ return {id:r.id, course:r.course, name:r.name||'', solved:r.solved||0, total:r.total||0}; });
      st.quran = {sessions:data.quran_log.map(function(r){
        return {id:r.id, date:r.day, kind:r.kind||'new', pages:Number(r.pages)||0, from:r.surah_from||'', to:r.surah_to||'', note:r.note||''};
      })};
      st.habits = data.habits.map(function(r){ return {id:r.id, name:r.name}; });
      st.habitLog = {};
      data.habit_log.forEach(function(r){
        if(!st.habitLog[r.day]) st.habitLog[r.day] = [];
        st.habitLog[r.day].push(String(r.habit_id));
      });
      st.goals = data.goals.map(function(r){ return {id:r.id, month:r.month, text:r.goal_text, done:!!r.done}; });
      st.reviews = data.reviews.map(function(r){ return {id:r.id, date:r.day, wins:r.wins||'', blockers:r.blockers||'', next:r.next_step||''}; });
      st.achievements = data.achievements.map(function(r){
        return {id:r.id, title:r.title, type:r.kind||'cert', date:r.day, org:r.org||'', link:r.link||'', note:r.note||''};
      });
      st.exercises = data.exercises.map(function(r){ return {id:r.id, name:r.name, muscle:r.muscle||'', how:r.how_to||'', video:r.video||''}; });
      return st;
    });
  }

  /* ---------------- save ---------------- */
  function queueSave(state){
    if(!user) return;
    clearTimeout(timer);
    timer = setTimeout(function(){
      push(state).catch(function(e){
        if(window.console) console.warn('sync failed', e && (e.message || e));
      });
    }, 700);
  }

  function push(state){
    if(!user) return Promise.resolve();
    var uid = user.id;
    var chain = Promise.resolve();
    SYNC.forEach(function(def){
      var rows = def.rows(state, uid);
      chain = chain.then(function(){
        if(!rows.length) return null;
        return sb.from(def.t).upsert(rows, {onConflict:def.key.join(',')});
      }).then(function(){
        if(def.noDelete) return null;
        return sb.from(def.t).select(def.key.join(',')).eq(ownerCol(def.t), uid);
      }).then(function(res){
        if(!res || !res.data) return null;
        var keep = rows.map(function(r){
          return def.key.map(function(k){ return String(r[k]); }).join('|');
        });
        var gone = res.data.filter(function(r){
          return keep.indexOf(def.key.map(function(k){ return String(r[k]); }).join('|')) < 0;
        });
        if(!gone.length) return null;
        var seq = Promise.resolve();
        gone.forEach(function(g){
          seq = seq.then(function(){
            var q = sb.from(def.t).delete();
            def.key.forEach(function(k){ q = q.eq(k, g[k]); });
            return q;
          });
        });
        return seq;
      });
    });
    return chain;
  }

  window.Store = {
    mode: 'cloud',
    get email(){ return user ? user.email : ''; },
    ready: ready,
    load: load,
    queueSave: queueSave,
    signOut: function(){ sb.auth.signOut().then(function(){ location.reload(); }); }
  };
  wire();
})();

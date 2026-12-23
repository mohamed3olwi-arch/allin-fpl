/* ALLIN FPL — واجهة قراءة فقط لبيانات الفانتازي الرسمية.
   كل البيانات من ملفات JSON محلية (data/) مولّدة من FPL API العام بواسطة scripts/refresh.mjs. */
'use strict';

const AR = {
  Haaland:'هالاند', 'De Cuyper':'دي كايبر', 'Groß':'جروس', Barnes:'بارنز', Vuskovic:'فوشكوفيتش',
  Verbruggen:'فيربروجن', Gomez:'جوميز', Wirtz:'فيرتز', 'B.Fernandes':'برونو فيرنانديز', Gabriel:'جابرييل',
  'Muharemović':'موهاريموفيتش', Tavernier:'تافيرنييه', Tzolakis:'تسولاكيس', 'N.Jackson':'نيكولاس جاكسون',
  'Calvert-Lewin':'كالفرت-لوين', Trafford:'ترافورد', Hill:'هيل', Evanilson:'إيفانيلسون', Bogle:'بوجل',
  Hall:'هول', 'Ødegaard':'أوديجارد', Rogers:'روجرز', Barry:'باري', Isak:'إيزاك', Manzambi:'مانزامبي',
  'Van Hecke':'فان هيكه', Silva:'سيلفا', Justin:'جاستن', Alysson:'أليسون', 'Lewis-Potter':'لويس-بوتر',
  Neto:'نيتو', Rudoni:'رودوني', 'Dewsbury-Hall':'ديوزبري-هول', Ajayi:'أجايي', McBurnie:'ماكبرني',
  Raya:'رايا', Belloumi:'بلومي', Jacquet:'جاكيه', 'Gibbs-White':'جيبس-وايت', Ajer:'آير', 'O.Dango':'دانجو',
  Rice:'رايس', Palmer:'بالمر', 'A.Becker':'أليسون بيكر', Gvardiol:'جفارديول', Salah:'محمد صلاح',
  Saka:'بوكايو ساكا', Watkins:'واتكينز', 'Van Dijk':'فان دايك', Mbeumo:'ميبومو', Cucurella:'كوهوريا',
  Mateta:'ماتيتا', 'Moisés':'مويسيس', Sánchez:'سانشيز', Alisson:'أليسون', Foden:'فودين', Son:'سون',
  Szoboszlai:'سوبوسلاي', 'Bruno G.':'برونو جيماريش', 'Alexander-Arnold':'ألكسندر-أرنولد', Eze:'إيزي',
  Gordon:'جوردون', Tonali:'تونالي', Semenyo:'سيمينيو', Kluivert:'كلايفرت', Mitoma:'ميتوما', Saliba:'ساليبا'
};
const POS = {1:'حارس', 2:'مدافع', 3:'وسط', 4:'مهاجم'};
const POSPL = {1:'حراس', 2:'دفاع', 3:'وسط', 4:'هجوم'};
const CLUB = {ARS:'#E03A3E', AVL:'#95BFE5', BOU:'#DA291C', BRE:'#E30613', BHA:'#0057B8', CHE:'#034694',
  COV:'#6CB4E4', CRY:'#1B458F', EVE:'#003399', FUL:'#000000', HUL:'#F5A12D', IPS:'#3A64A3', LEE:'#1D428A',
  LIV:'#C8102E', MCI:'#6CABDD', MUN:'#DA291C', NEW:'#241F20', NFO:'#DD0000', TOT:'#132257', SUN:'#EB172B'};
const CHIPS = {wildcard:'الوايلد كارد', freehit:'فري هيت', bboost:'بنش بوست', '3xc':'تريبل كابتن', manager:'مدير'};

const S = { meta:{}, boot:null, fixtures:[], live:null, entry:null, picks:null, history:null, transfers:[], leagues:[], mc:[], route:'home', sub:null,
  players:{q:'', pos:0, sort:0}, lab:{out:null, inn:null, ft:1}, sheet:null };

const fmt = n => (n==null?'—':Number(n).toLocaleString('en-US'));
const price = t => (t==null?'—':`<span dir="ltr">£${(t/10).toFixed(1)}m</span>`);
const ar = p => AR[p.web_name] || p.web_name || (p.first_name+' '+p.second_name);
const teamOf = id => (S.boot.teams.find(t=>t.id===id)||{});
const playerOf = id => S.boot.elements.find(e=>e.id===id);
const evOf = gw => (S.boot.events.find(e=>e.id===gw)||{});
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const BASE = (() => {
  const p = location.pathname;
  return p.endsWith('/') ? p : p.replace(/[^/]*$/, '');
})();

async function boot(){
  const load = async f => { const r = await fetch(BASE + 'data/' + f); if(!r.ok) throw new Error(f); return r.json(); };
  try{
    const [meta, boot_, fixtures, live, entry, picks, history, transfers, leagues, mc] = await Promise.all([
      load('meta.json'), load('bootstrap.json'), load('fixtures.json'), load('live.json').catch(()=>null),
      load('entry.json'), load('picks.json').catch(()=>null), load('history.json').catch(()=>null),
      load('transfers.json').catch(()=>[]), load('leagues.json').catch(()=>[]), load('matchcentre.json').catch(()=>[])
    ]);
    Object.assign(S, {meta, boot:boot_, fixtures, live, entry, picks, history, transfers, leagues, mc});
    render();
  }catch(e){
    document.getElementById('view').innerHTML = `<div class="wrap"><div class="err"><b>تعذّر تحميل البيانات</b><p class="small">الملفات المحلية مش موجودة أو ناقصة. شغّل <code>node scripts/refresh.mjs</code> لتوليدها.</p><p class="tiny">${esc(e.message)}</p></div></div>`;
  }
}

/* ---------- derived data ---------- */
function curGw(){ const e = S.boot.events.find(x=>x.is_current); return e ? e.id : S.meta.current_event; }
function nextGw(){ const e = S.boot.events.find(x=>x.is_next); return e ? e.id : S.meta.next_event; }
function squadPlayers(){ return (S.picks?.picks||[]).map(p=>({...playerOf(p.element), pick:p})); }
function liveOf(id){ return (S.live?.elements||[]).find(x=>x.id===id); }
function ptsOf(p){ const l = liveOf(p.id); return l ? l.stats.total_points : (p.event_points||0); }
function nextFixture(teamId){ const gw = nextGw()||curGw(); return S.fixtures.find(f=>f.event===gw && (f.team_h===teamId||f.team_a===teamId)); }
function fixtureRun(teamId, n){ return S.fixtures.filter(f=>f.event && f.event>=(curGw()||1) && (f.team_h===teamId||f.team_a===teamId)).slice(0,n); }
function proj(p){ // شفاف: متوسط النقاط + الفورم + صعوبة الخصم
  const ppg = parseFloat(p.points_per_game||0), form = parseFloat(p.form||0);
  const fx = nextFixture(p.team); const diff = fx ? (fx.team_h===p.team?fx.team_h_difficulty:fx.team_a_difficulty) : 3;
  const mult = {1:1.25,2:1.12,3:1,4:.86,5:.74}[diff] || 1;
  const avail = p.status==='a' ? 1 : (p.status==='d' ? (p.chance_of_playing_next_round||50)/100 : 0);
  return ((ppg*.6)+(form*.4)) * mult * avail;
}
function deadline(){ const gw = nextGw()?evOf(nextGw()):evOf(curGw()); return gw.deadline_time ? new Date(gw.deadline_time) : null; }

/* ---------- shared UI ---------- */
function topBar(title, sub, right){
  return `<div class="top">
    <div class="titles"><h1>${esc(title)}</h1>${sub?`<div class="sub">${sub}</div>`:''}</div>
    <div class="row">${right||''}</div>
  </div>`;
}
function brandBar(sub, right){
  return `<div class="top">
    <div class="brand"><div class="logo">A</div><div><div class="nm">ALLIN <b>FPL</b></div><div class="tag">الفانتازي العربي</div></div></div>
    <div class="row">${right||''}</div>
  </div>
  <div class="wrap"><div class="titles" style="text-align:right;margin-bottom:4px"><h1 style="font-size:23px">مساء الخير</h1><div class="sub">${sub}</div></div></div>`;
}
const logoBtn = `<div class="brand"><div class="logo">A</div></div>`;
const iconBtn = (icon, act) => `<button class="iconBtn" data-act="${act||''}">${icon}</button>`;
const pill = (t, cls='') => `<span class="pill ${cls}">${t}</span>`;
const stat = (v,l,cls='') => `<div class="stat"><div class="v ${cls}">${v}</div><div class="l">${l}</div></div>`;
const kv = (k,v) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;

function sidebar(){
  const items = [['home','لوحة التحكم','⌂'],['team','فريقي','▣'],['players','مركز اللاعبين','◕'],['transfers','الانتقالات','⇄'],['matches','المباريات','▤'],['leagues','الدوريات','★'],['captain','ذكاء الكابتن','▲'],['more','الحساب والمصادر','⚙']];
  const side = document.getElementById('side');
  if(!side) return;
  side.innerHTML = `<div class="sbrand"><div class="logo">A</div><div><div class="nm">ALLIN <b>FPL</b></div><div class="tag">الفانتازي العربي</div></div></div>
    ${items.map(([r,l,g])=>`<button data-nav="${r}" class="${S.route===r?'on':''}"><span>${g}</span><span>${l}</span></button>`).join('')}
    <div class="foot">بيانات FPL الرسمية · قراءة فقط<br>آخر تحديث: ${when(S.meta.generated_at)}</div>`;
}
function tabs(){
  const items = [['home','الرئيسية','⌂'],['team','فريقي','▣'],['players','اللاعبون','◕'],['transfers','الانتقالات','⇄'],['more','المزيد','⁝⁝']];
  sidebar();
  document.getElementById('tabs').innerHTML = items.map(([r,l,g])=>
    `<button class="tab ${S.route===r?'on':''}" data-nav="${r}"><span class="g">${g}</span><span>${l}</span></button>`).join('');
}

/* ---------- dashboard ---------- */
function viewHome(){
  const e = S.entry, p = S.picks, hist = S.history?.current || [];
  const last5 = hist.slice(-5);
  const max = Math.max(...last5.map(h=>h.points), 1);
  const total = e.summary_overall_points ?? 0;
  const evPts = p?.entry_history?.points ?? e.summary_event_points ?? 0;
  const rank = e.summary_overall_rank;
  const myLeague = (S.leagues||[])[0];
  const myRow = myLeague?.standings?.results?.find(r=>r.entry===e.id);
  const d = deadline();
  const bank = p?.entry_history?.bank ?? e.last_deadline_bank ?? 0;
  const gwName = `الجولة ${curGw()}`;
  const sparkPts = hist.slice(-8).map(h=>h.total_points);
  return `${brandBar(`فريقك ${esc(e.name)} · ${gwName}`, iconBtn('🔔')+iconBtn('A'))}
  <div class="wrap"><div class="cols">
    <div class="card warm full">
      <div class="spread">
        <div>
          <div class="row" style="gap:8px">${pill(gwName,'on')}${pill(esc(e.name),'')}</div>
          <div style="font-size:42px;font-weight:800;line-height:1.1;margin-top:8px">${fmt(total)}</div>
          <div class="tiny">مجموع نقاط الموسم</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:26px;font-weight:800;color:var(--green)" dir="ltr">+${fmt(evPts)}</div>
          <div class="tiny">نقاط ${gwName}</div>
          <div style="margin-top:8px">${pill('▲ '+fmt(rank),'green')}</div>
        </div>
      </div>
      ${spark(sparkPts)}
      <div class="row" style="justify-content:space-between;margin-top:4px">
        ${hist.slice(-4).map(h=>`<span class="tiny">GW ${h.event}</span>`).join('')}
      </div>
    </div>
    <div class="grid3">
      ${stat(myRow?('#'+myRow.rank):'—','دوري الصحاب','')}
      ${stat(price(bank),'الميزانية','')}
      ${stat(fmt(rank),'الترتيب العام','')}
    </div>
    ${deadlineCard(d)}
    <div class="card">
      <div class="spread"><h3>أداء آخر 5 جولات</h3><span class="tiny">المتوسط ${avg(last5.map(h=>h.points)).toFixed(1)}</span></div>
      <div class="bars">${last5.map((h,i)=>`<div class="b"><div class="val">${h.points}</div>
        <div class="bar ${i===last5.length-1?'last':''}" style="height:${Math.max(10, h.points/max*64)}px"></div>
        <div class="lbl">GW${h.event}</div></div>`).join('')}</div>
    </div>
    ${chipStrip()}
    <div class="tiny center full" style="margin:14px 0">البيانات محدّثة ${when(S.meta.generated_at)} · من FPL API العام</div>
  </div></div>`;
}
function avg(a){ return a.length? a.reduce((x,y)=>x+y,0)/a.length : 0; }
function spark(pts){
  if(!pts.length) return '';
  const w=300,h=70,mn=Math.min(...pts),mx=Math.max(...pts);
  const dx = pts.length>1 ? w/(pts.length-1) : w;
  const path = pts.map((v,i)=>`${i?'L':'M'}${(i*dx).toFixed(1)},${(h-((v-mn)/(mx-mn||1))*(h-10)-5).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
    <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="rgba(255,122,24,.45)"/><stop offset="100%" stop-color="rgba(255,122,24,0)"/></linearGradient></defs>
    <path d="${path} L${w},${h} L0,${h} Z" fill="url(#g1)"/>
    <path d="${path}" fill="none" stroke="#FF7A18" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`;
}
function deadlineCard(d){
  if(!d) return '';
  const gw = evOf(nextGw()||curGw());
  return `<div class="card warm" id="dlCard">
    <div class="spread"><div class="row">${pill('⏱ ديدلاين '+esc(gw.name||''),'orange')}</div>${pill('لم يبدأ','solidRed')}</div>
    <div class="row" style="justify-content:space-between;margin-top:10px;align-items:flex-start">
      <div><div class="small muted">${d.toLocaleDateString('ar-EG',{weekday:'long', day:'numeric', month:'long'})}</div>
      <div style="font-size:20px;font-weight:800">${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}</div>
      <div class="tiny">آخر موعد للتعديل</div></div>
      <div class="countdown" id="cd"></div>
    </div>
    <div class="progress"><i id="dlBar" style="width:0%"></i></div>
    <div class="row" style="justify-content:space-between;margin-top:10px">
      <a class="btn ghost sm" style="width:auto" href="https://fantasy.premierleague.com/entry/${S.entry.id}/event/${nextGw()||curGw()}" target="_blank" rel="noopener">عدّل فريقك ←</a>
      <span class="tiny">لا تنسَ تأكيد فريقك قبل الديدلاين</span>
    </div>
  </div>`;
}
function chipStrip(){
  const used = (S.history?.chips||[]).map(c=>c.name);
  const all = ['3xc','bboost','freehit','wildcard'];
  return `<div class="chips4">${all.map(c=>{
    const u = used.includes(c);
    return `<div class="chipCard ${u?'used':''}"><div class="g">${c==='3xc'?'★':c==='bboost'?'✚':c==='freehit'?'≡':'⇄'}</div>
      <div class="n" style="font-size:9.5px;line-height:1.25">${CHIPS[c]}</div><div class="s" style="color:${u?'var(--muted2)':'var(--green)'}">${u?'مستخدم':'متاح'}</div></div>`;
  }).join('')}</div>`;
}

/* ---------- my team ---------- */
function viewTeam(){
  const squad = squadPlayers();
  const starters = squad.filter(p=>p.pick.position<=11);
  const bench = squad.filter(p=>p.pick.position>11).sort((a,b)=>a.pick.position-b.pick.position);
  const rows = [1,2,3,4].map(t=>starters.filter(p=>p.element_type===t));
  const p = S.picks, eh = p?.entry_history||{};
  const formation = rows.slice(1).map(r=>r.length).join('-');
  return `${topBar('فريقي', `${esc(S.entry.name)} · الجولة ${curGw()}`, iconBtn('✎')+iconBtn('⋮'))}
  <div class="wrap">
    <div class="grid4">
      ${stat(`<span dir="ltr">${formation||'—'}</span>`,'التشكيلة','')}
      ${stat(price(eh.value||0),'قيمة الفريق','')}
      ${stat(price(eh.bank||0),'في البنك','')}
      ${stat('#1','دوري الصحاب','')}
    </div>
    <div class="pitch" style="margin-top:10px">
      ${rows.map((r,i)=>`<div class="line">${r.map(pl).join('')}</div>`).join('')}
      <div class="hr" style="margin:12px 0 8px"></div>
      <div class="tiny" style="text-align:end;margin-bottom:4px">الاحتياط</div>
      <div class="benchRow">${bench.map(pl).join('')}</div>
    </div>
    ${chipStrip()}
    <div class="card">
      <div class="spread"><div class="row">${pill('⏱','orange')}<span class="small">الديدلاين بعد ${countdownText()}</span></div>
      <a class="btn sm" style="width:auto" href="https://fantasy.premierleague.com/entry/${S.entry.id}/event/${nextGw()||curGw()}" target="_blank" rel="noopener">تعديل الفريق ←</a></div>
    </div>
  </div>`;
}
function pl(p){
  const t = teamOf(p.team); const code = t.short_name||'—';
  const pts = ptsOf(p);
  const cap = p.pick?.is_captain ? '<span class="cap">C</span>' : (p.pick?.is_vice_captain ? '<span class="vice">V</span>' : '');
  return `<div class="pl" data-act="player" data-id="${p.id}">
    <div class="dot" style="border-color:${CLUB[code]||'#2C372E'};color:${CLUB[code]||'#fff'}">${code}</div>
    <div class="nm">${esc(ar(p))}</div>
    <div class="pts">${pts}</div>
  </div>`;
}
function countdownText(){
  const d = deadline(); if(!d) return '—';
  const ms = d - new Date(); if(ms<=0) return 'انتهى';
  const days = Math.floor(ms/864e5), hrs = Math.floor(ms%864e5/36e5), mins = Math.floor(ms%36e5/6e4);
  return `${days} يوم ${hrs} ساعة ${mins} دقيقة`;
}

/* ---------- players ---------- */
function viewPlayers(){
  const q = S.players.q.trim().toLowerCase();
  let list = S.boot.elements.slice();
  if(S.players.pos) list = list.filter(p=>p.element_type===S.players.pos);
  if(q) list = list.filter(p=>ar(p).toLowerCase().includes(q) || p.web_name.toLowerCase().includes(q) || teamOf(p.team).name.toLowerCase().includes(q));
  const sorters = [(a,b)=>b.total_points-a.total_points, (a,b)=>a.now_cost-b.now_cost, (a,b)=>parseFloat(b.form||0)-parseFloat(a.form||0), (a,b)=>parseFloat(b.selected_by_percent||0)-parseFloat(a.selected_by_percent||0)];
  list.sort(sorters[S.players.sort]);
  const shown = list.slice(0,60);
  return `${topBar('مركز اللاعبين', `${fmt(S.boot.elements.length)} لاعب · محدّث ${when(S.meta.generated_at)}`, iconBtn('☰'))}
  <div class="wrap">
    <div class="searchBox"><span class="ic">⌕</span>
      <input id="q" placeholder="ابحث عن لاعب أو نادي…" value="${esc(S.players.q)}"></div>
    <div class="seg" style="margin:10px 0">
      ${[0,1,2,3,4].map(i=>`<button data-act="pos" data-v="${i}" class="${S.players.pos===i?'on':''}">${i?POSPL[i]:'الكل'}</button>`).join('')}
      <button data-act="sort" class="pill ${S.players.sort===0?'on':''}">▼ النقاط</button>
    </div>
    <div class="seg" style="margin-bottom:10px">
      ${['النقاط','السعر','الفورم','الأكثر اختيارًا'].map((l,i)=>`<button data-act="sort" data-v="${i}" class="${S.players.sort===i?'on':''}">${l}</button>`).join('')}
    </div>
    <div class="list">
      ${shown.map(p=>{
        const t = teamOf(p.team);
        return `<div class="item" data-act="player" data-id="${p.id}">
          <div class="badge" style="background:${CLUB[t.short_name]||'#2C372E'}">${p.squad_number||''}</div>
          <div class="nm"><b>${esc(ar(p))}</b><span>${esc(t.name)} · ${POS[p.element_type]}${p.status!=='a'?' · '+statusAr(p):''}</span></div>
          <div class="meta"><div class="val">${price(p.now_cost)}</div><div class="tiny">السعر</div></div>
          <div class="meta"><div class="val">${p.total_points}</div><div class="tiny">النقاط</div></div>
          <div class="chipForm">${p.form}</div>
        </div>`;
      }).join('')}
    </div>
    ${list.length>shown.length?`<div class="tiny center" style="margin:14px">بيظهر أول ${shown.length} من ${fmt(list.length)} — استخدم البحث للتصفية</div>`:''}
  </div>`;
}
function statusAr(p){ return p.status==='i'?'مصاب':p.status==='d'?'مشكوك':p.status==='s'?'موقوف':p.status==='u'?'غير مسجل':'غير متاح'; }

/* ---------- transfers (simulation only) ---------- */
function viewTransfers(){
  const squad = squadPlayers();
  const eh = S.picks?.entry_history||{};
  const bank = eh.bank||0;
  const out = S.lab.out? playerOf(S.lab.out):null;
  const inn = S.lab.inn? playerOf(S.lab.inn):null;
  const spent = (inn?inn.now_cost:0) - (out?out.now_cost:0);
  const bankAfter = bank - spent;
  const hits = S.lab.ft>0 ? 0 : 4;
  const projBefore = squad.filter(p=>p.pick.position<=11).reduce((s,p)=>s+proj(p),0);
  const projAfter = projBefore - (out?proj(out):0) + (inn?proj(inn):0) - hits;
  const valid = inn && out && bankAfter>=0;
  return `${topBar('الانتقالات', `الجولة ${nextGw()||curGw()} · محاكاة بدون تنفيذ`, iconBtn('✦'))}
  <div class="wrap">
    <div class="card">
      <div class="spread"><div><div class="tiny">قيمة الفريق</div><div style="font-size:18px;font-weight:800">${price(eh.value||0)}</div></div>
        <div style="text-align:end"><div class="tiny">الميزانية المتاحة</div><div style="font-size:26px;font-weight:800;color:var(--orange)">${price(bank)}</div></div></div>
      <div class="tiny">${S.lab.ft} انتقال مجاني</div>
    </div>

    <div class="card ${out?'warm':''}">
      <div class="spread"><span class="tiny">اختر لاعبًا للبيع</span>${out?`<span class="pill red">${esc(ar(out))} · ${price(out.now_cost)}</span>`:'<span class="tiny">محددش</span>'}</div>
      <div class="benchRow" style="margin-top:8px">
        ${squad.map(p=>`<div class="b" data-act="sell" data-id="${p.id}" style="background:${S.lab.out===p.id?'rgba(255,122,24,.18)':'var(--card3)'};border:1px solid ${S.lab.out===p.id?'var(--orange)':'var(--line)'};border-radius:12px;padding:7px 6px">
          <div class="badge" style="background:${CLUB[teamOf(p.team).short_name]||'#2C372E'};margin:0 auto 4px">${teamOf(p.team).short_name}</div>
          <div style="font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(ar(p))}</div>
          <div class="tiny">${price(p.now_cost)}</div></div>`).join('')}
      </div>
    </div>

    <div class="card ${inn?'cool':''}">
      <div class="spread"><span class="tiny">اختر لاعبًا للشراء</span>${inn?`<span class="pill green">${esc(ar(inn))} · ${price(inn.now_cost)}</span>`:'<span class="tiny">محددش</span>'}</div>
      <input id="lq" placeholder="ابحث عن لاعب…" value="${esc(S.lab.q||'')}" style="margin:8px 0">
      <div class="list">
        ${S.boot.elements
          .filter(p=>!squad.some(s=>s.id===p.id))
          .filter(p=>!S.lab.q || ar(p).includes(S.lab.q) || p.web_name.toLowerCase().includes(S.lab.q.toLowerCase()))
          .filter(p=>p.now_cost <= bank + (out?out.now_cost:0))
          .sort((a,b)=>b.total_points-a.total_points).slice(0,8)
          .map(p=>`<div class="item" data-act="buy" data-id="${p.id}" style="${S.lab.inn===p.id?'border-color:var(--green)':''}">
            <div class="badge" style="background:${CLUB[teamOf(p.team).short_name]||'#2C372E'}">${p.squad_number||''}</div>
            <div class="nm"><b>${esc(ar(p))}</b><span>${POS[p.element_type]} · ${p.total_points} نقطة</span></div>
            <div class="meta"><div class="val">${price(p.now_cost)}</div><div class="tiny">سعر الشراء</div></div>
          </div>`).join('')}
      </div>
      ${(!out && bank < 50) ? `<div class="empty">الميزانية الحالية ${price(bank)} — اختار لاعبًا للبيع الأول علشان تشوف بدائل الشراء.</div>` : ''}
    </div>

    <div class="card">
      ${kv('الميزانية بعد الانتقال', `<span style="color:${bankAfter<0?'var(--red)':'var(--green)'}">${price(bankAfter)}</span>`)}
      ${kv('خصم النقاط (انتقال إضافي)', `<span style="color:${hits?'var(--red)':'var(--muted)'}">${hits?'-'+hits:'0'}</span>`)}
      ${kv('انتقالات مجانية', `<input id="ft" type="number" min="0" max="5" value="${S.lab.ft}" style="width:70px;padding:6px;text-align:center">`)}
      <div class="hr"></div>
      <div class="spread"><h3>محاكاة الفريق بعد الانتقال</h3>${valid?pill('التشكيلة صحيحة','green'):pill('ناقص','red')}</div>
      <div class="kv"><span>التوقع الحالي</span><b>${projBefore.toFixed(1)}</b></div>
      <div class="progress"><i style="width:${Math.min(100,projBefore/1.2)}%"></i></div>
      <div class="kv"><span>بعد الانتقال</span><b style="color:var(--green)">${projAfter.toFixed(1)} ${projAfter>projBefore?'▲':'▼'}</b></div>
      <div class="progress"><i style="width:${Math.min(100,Math.max(0,projAfter)/1.2)}%;background:linear-gradient(90deg,#4ADE80,#22C55E)"></i></div>
      <div class="tiny" style="margin-top:6px">تقدير على متوسط النقاط والفورم وصعوبة الخصم. مش توصية ومش تنفيذ.</div>
    </div>

    <div class="card" style="display:flex;gap:8px">
      <button class="btn ghost" data-act="resetLab" style="flex:0 0 34%">إلغاء</button>
      <a class="btn" style="flex:1" href="https://fantasy.premierleague.com/entry/${S.entry.id}/transfers" target="_blank" rel="noopener">أكمل في FPL ←</a>
    </div>
    <div class="tiny center" style="margin-bottom:14px">التطبيق لا ينفّذ انتقالات ولا يعدّل حسابك. التنفيذ من موقع FPL الرسمي.</div>
  </div>`;
}

/* ---------- more ---------- */
function viewMore(){
  return `${topBar('المزيد', 'الحساب والمصادر', iconBtn('⋮'))}
  <div class="wrap">
    <div class="card">
      <div class="spread"><h3>الحساب</h3>${pill('قراءة فقط','green')}</div>
      ${kv('رقم الفريق', S.entry.id)}
      ${kv('المدير', esc(S.entry.player_first_name+' '+S.entry.player_last_name))}
      ${kv('الموسم', S.meta.season)}
      ${kv('الجولة الحالية', curGw()||'—')}
      ${kv('آخر تحديث للبيانات', when(S.meta.generated_at))}
    </div>
    <div class="list">
      <div class="item" data-nav="leagues"><div class="badge" style="background:#2C372E">★</div><div class="nm"><b>الدوريات والمنافسون</b><span>ترتيب دورياتك ومقارنة المنافسين</span></div><div class="tiny">›</div></div>
      <div class="item" data-nav="matches"><div class="badge" style="background:#2C372E">▤</div><div class="nm"><b>مركز المباريات</b><span>النتائج والمواعيد والأحداث</span></div><div class="tiny">›</div></div>
      <div class="item" data-nav="captain"><div class="badge" style="background:#2C372E">▲</div><div class="nm"><b>ذكاء الكابتن</b><span>ترتيب مرشحي الكابتن بالأرقام</span></div><div class="tiny">›</div></div>
      <div class="item" data-nav="players"><div class="badge" style="background:#2C372E">◕</div><div class="nm"><b>اللاعبون</b><span>بحث وفلترة وترتيب</span></div><div class="tiny">›</div></div>
    </div>
    <div class="card">
      <h3>المصادر والحدود</h3>
      <div class="hr"></div>
      ${kv('بيانات اللعبة','FPL API العام')}
      ${kv('مركز المباريات','Match Centre (PulseLive)')}
      ${kv('تسجيل الدخول','غير مطلوب — غير متاح')}
      ${kv('تنفيذ انتقالات','غير متاح (من موقع FPL)')}
      ${kv('عدد الانتقالات المجانية','غير متاح من المصدر العام')}
      ${kv('التعليق النصي المباشر','غير متاح')}
      <div class="tiny" style="margin-top:8px">البيانات ملك البريميرليج. الموقع غير تابع لـFPL أو البريميرليج، وللاستخدام الشخصي.</div>
    </div>
    <div class="card center">
      <div class="brand" style="justify-content:center"><div class="logo">A</div><div class="nm">ALLIN <b>FPL</b></div></div>
      <div class="tiny" style="margin-top:6px">نسخة الويب · عربي · قراءة فقط</div>
    </div>
  </div>`;
}

/* ---------- leagues / matches / captain ---------- */
function viewLeagues(){
  const rows = S.leagues||[];
  const first = rows[0];
  const me = first?.standings?.results?.find(r=>r.entry===S.entry.id);
  return `${topBar('الدوريات والمنافسون', `${rows.length} دوري · ${first?.standings?.results?.length||0} منافس`, iconBtn('+'))}
  <div class="wrap">
    ${first?`<div class="card warm">
      <div class="spread"><div><div style="font-size:30px;font-weight:800;color:var(--orange)">#${me?me.rank:'—'}</div>
      <div class="tiny">${esc(first.name)} · ${me?fmt(me.total):'—'} نقطة</div></div>
      <div class="tiny">الجولة ${curGw()} · ${fmt(first.standings.results.length)} فريق</div></div>
    </div>
    <div class="card"><h3>ترتيب الدوري</h3>
      <div class="hr"></div>
      ${first.standings.results.slice(0,10).map(r=>`<div class="kv" style="${r.entry===S.entry.id?'color:var(--orange)':''}">
        <span>${r.rank}. ${esc(r.entry_name)}</span><b>${fmt(r.total)}</b></div>`).join('')}
    </div>`:'<div class="empty">مفيش دوريات في اللقطة الحالية</div>'}
  </div>`;
}
function viewMatches(){
  const gw = curGw();
  const fx = S.fixtures.filter(f=>f.event===gw);
  return `${topBar('مركز المباريات', `الجولة ${gw} · ${fx.length} مباراة`, iconBtn('▦'))}
  <div class="wrap">
    <div class="list">
      ${fx.map(f=>{
        const h=teamOf(f.team_h), a=teamOf(f.team_a);
        const st = f.finished?'انتهت':f.started?`${f.minutes}'`:(f.kickoff_time? new Date(f.kickoff_time).toLocaleString('ar-EG',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) : '—');
        return `<div class="item"><div class="badge" style="background:${CLUB[h.short_name]||'#2C372E'}">${h.short_name}</div>
          <div class="nm"><b>${esc(h.name)} × ${esc(a.name)}</b><span>${st}</span></div>
          <div class="val">${f.team_h_score!=null?`${f.team_h_score} - ${f.team_a_score}`:'vs'}</div>
          <div class="badge" style="background:${CLUB[a.short_name]||'#2C372E'}">${a.short_name}</div></div>`;
      }).join('')}
    </div>
  </div>`;
}
function viewCaptain(){
  const squad = squadPlayers().filter(p=>p.pick.position<=11);
  const ranked = squad.map(p=>({p, x:proj(p)})).sort((a,b)=>b.x-a.x);
  const top = ranked[0];
  return `${topBar('ذكاء الكابتن', 'ترتيب إحصائي شفاف — مش توصية', iconBtn('▲'))}
  <div class="wrap">
    ${top?`<div class="card warm"><div class="spread"><div><div class="tiny">الأعلى توقعًا</div>
      <div style="font-size:22px;font-weight:800">${esc(ar(top.p))}</div>
      <div class="tiny">${POS[top.p.element_type]} · ${teamOf(top.p.team).name}</div></div>
      <div style="text-align:center"><div style="font-size:28px;font-weight:800;color:var(--orange)">${top.x.toFixed(1)}</div><div class="tiny">نقطة متوقعة</div></div></div></div>`:''}
    <div class="list">
      ${ranked.map(({p,x})=>`<div class="item" data-act="player" data-id="${p.id}">
        <div class="badge" style="background:${CLUB[teamOf(p.team).short_name]||'#2C372E'}">${p.squad_number||''}</div>
        <div class="nm"><b>${esc(ar(p))}</b><span>${p.total_points} نقطة · فورم ${p.form}</span></div>
        <div class="val" style="color:var(--orange)">${x.toFixed(1)}</div></div>`).join('')}
    </div>
    <div class="tiny center" style="margin:14px">التقدير مبني على متوسط النقاط والفورم وصعوبة الخصم ونسبة المشاركة. لا يتوقع إصابات أو طرد.</div>
  </div>`;
}

/* ---------- player sheet ---------- */
function openPlayer(id){
  const p = playerOf(id); if(!p) return;
  const t = teamOf(p.team);
  const run = fixtureRun(p.team,4);
  const s = `<div class="grab"></div>
    <div class="spread"><div><h2>${esc(ar(p))}</h2><div class="tiny">${esc(t.name)} · ${POS[p.element_type]} · ${price(p.now_cost)}</div></div>
      <div class="badge" style="background:${CLUB[t.short_name]||'#2C372E'};width:52px;height:52px;border-radius:16px;font-size:16px">${p.squad_number||''}</div></div>
    <div class="grid4" style="margin-top:12px">
      ${stat(p.total_points,'نقاط','')}${stat(p.goals_scored,'أهداف','')}${stat(p.selected_by_percent+'%','الاختيار','')}${stat(p.form,'الفورم','')}
    </div>
    <div class="card flat" style="margin-top:10px">
      ${kv('متوسط النقاط/مباراة', p.points_per_game)}
      ${kv('دقائق', p.minutes)}
      ${kv('أسيست', p.assists)}
      ${kv('كلين شيت', p.clean_sheets)}
      ${kv('بونص', p.bonus)}
      ${kv('xG / xA', `${p.expected_goals} / ${p.expected_assists}`)}
      ${kv('الحالة', p.status==='a'?'متاح':statusAr(p))}
      ${p.news?`<div class="tiny" style="color:var(--amber);margin-top:6px">${esc(p.news)}</div>`:''}
    </div>
    <div class="row" style="margin-top:10px;gap:8px">
      ${run.map(f=>{
        const opp = teamOf(f.team_h===p.team?f.team_a:f.team_h);
        const diff = f.team_h===p.team?f.team_h_difficulty:f.team_a_difficulty;
        const col = diff<=2?'var(--green)':diff===3?'var(--amber)':'var(--red)';
        return `<div class="stat" style="flex:1"><div class="v" style="font-size:13px;color:${col}">${opp.short_name}</div><div class="l">GW${f.event}</div></div>`;
      }).join('')}
    </div>
    <div class="row" style="gap:8px;margin-top:12px">
      <button class="btn ghost" data-act="closeSheet">إغلاق</button>
      <button class="btn" data-act="pickBuy" data-id="${p.id}">أضف للانتقالات</button>
    </div>`;
  const wrap = document.getElementById('sheet');
  document.getElementById('sheetBody').innerHTML = s;
  wrap.hidden = false;
}

/* ---------- render ---------- */
const VIEWS = {home:viewHome, team:viewTeam, players:viewPlayers, transfers:viewTransfers, more:viewMore, leagues:viewLeagues, matches:viewMatches, captain:viewCaptain};
function render(){
  if(!S.boot) return;
  const v = VIEWS[S.route] || viewHome;
  document.getElementById('view').innerHTML = v();
  tabs();
  if(S.route==='home') startCountdown();
  if(S.route==='players'){ const q=document.getElementById('q'); if(q){ q.oninput = e=>{ S.players.q=e.target.value; render(); const n=document.getElementById('q'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length);} }; } }
  if(S.route==='transfers'){ const q=document.getElementById('lq'); if(q){ q.oninput = e=>{ S.lab.q=e.target.value; render(); const n=document.getElementById('lq'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length);} }; }
    const ft=document.getElementById('ft'); if(ft){ ft.onchange=e=>{ S.lab.ft=Math.max(0,Math.min(5,parseInt(e.target.value||0))); render(); }; } }
}
function startCountdown(){
  const tick = ()=>{
    const d = deadline(); const box = document.getElementById('cd'); if(!d||!box) return;
    const ms = d - new Date();
    if(ms<=0){ box.innerHTML = `<div class="cd"><b>—</b><span>انتهى</span></div>`; return; }
    const days=Math.floor(ms/864e5), hrs=Math.floor(ms%864e5/36e5), mins=Math.floor(ms%36e5/6e4), secs=Math.floor(ms%6e4/1000);
    box.innerHTML = [[days,'يوم'],[hrs,'ساعة'],[mins,'دقيقة'],[secs,'ثانية']]
      .map(([v,l])=>`<div class="cd"><b>${String(v).padStart(2,'0')}</b><span>${l}</span></div>`).join('');
    const bar = document.getElementById('dlBar');
    if(bar){ const week = 7*864e5; bar.style.width = Math.max(2,Math.min(100,(1-ms/week)*100)).toFixed(0)+'%'; }
  };
  tick(); if(window.__cd) clearInterval(window.__cd); window.__cd = setInterval(tick, 1000);
}
function when(iso){
  if(!iso) return '—';
  const d = new Date(iso); const mins = Math.round((Date.now()-d.getTime())/6e4);
  if(mins<2) return 'الآن'; if(mins<60) return `قبل ${mins} دقيقة`;
  const h = Math.round(mins/60); if(h<24) return `قبل ${h} ساعة`;
  return d.toLocaleDateString('ar-EG',{day:'numeric',month:'short'});
}
function toast(msg){ const t=document.getElementById('toast'); t.textContent=msg; t.hidden=false; clearTimeout(window.__t); window.__t=setTimeout(()=>t.hidden=true,2600); }

/* ---------- events ---------- */
document.addEventListener('click', e=>{
  const nav = e.target.closest('[data-nav]');
  if(nav){ S.route = nav.dataset.nav; if(location.hash.replace('#','')!==S.route) location.hash = S.route; render(); window.scrollTo({top:0}); return; }
  const a = e.target.closest('[data-act]');
  if(!a) return;
  const act = a.dataset.act, id = a.dataset.id ? +a.dataset.id : null;
  if(act==='player'){ openPlayer(id); }
  else if(act==='pos'){ S.players.pos = +a.dataset.v; render(); }
  else if(act==='sort'){ S.players.sort = +a.dataset.v; render(); }
  else if(act==='sell'){ S.lab.out = S.lab.out===id?null:id; if(S.lab.out===S.lab.inn) S.lab.inn=null; render(); }
  else if(act==='buy'){ S.lab.inn = S.lab.inn===id?null:id; render(); }
  else if(act==='pickBuy'){ S.lab.inn = id; document.getElementById('sheet').hidden = true; S.route='transfers'; render(); toast('اتضاف للمحاكاة — مفيش أي تنفيذ على حسابك'); }
  else if(act==='closeSheet'){ document.getElementById('sheet').hidden = true; }
  else if(act==='resetLab'){ S.lab = {out:null, inn:null, ft:1, q:''}; render(); }
});
document.getElementById('sheet').addEventListener('click', e=>{ if(e.target.id==='sheet') e.currentTarget.hidden = true; });

// deep links: #team, #players, #transfers, #leagues, #matches, #captain, #more
function routeFromHash(){ const h = (location.hash||'').replace('#',''); if(VIEWS[h]) S.route = h; }
window.addEventListener('hashchange', ()=>{ routeFromHash(); render(); window.scrollTo({top:0}); });
function applyQuery(){
  const q = new URLSearchParams(location.search);
  if(q.get('player')) setTimeout(()=>openPlayer(+q.get('player')), 300);
  if(q.get('sell')) S.lab.out = +q.get('sell');
  if(q.get('buy')) S.lab.inn = +q.get('buy');
}
routeFromHash();
boot();
window.addEventListener('load', applyQuery);


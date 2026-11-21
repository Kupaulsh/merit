/* Merit web. Plain JavaScript, no build step. Data stays in this browser (localStorage). */
(function () {
'use strict';

var KEY = 'merit_web_v2';
var SET = 'merit_web_settings';
var HORIZONS = [
  { k: 'daily', label: 'Daily', hint: 'Resets every day', pts: 10 },
  { k: 'weekly', label: 'Weekly', hint: 'Resets every Monday', pts: 25 },
  { k: 'monthly', label: 'Monthly', hint: 'Resets every month', pts: 50 },
  { k: 'yearly', label: 'Yearly', hint: 'Resets every year', pts: 200 },
  { k: 'decade', label: 'Decade', hint: 'A 10-year goal', pts: 1000 }
];
var AREAS = [
  { k: 'general', label: 'General', icon: '⭐', color: '#64748B' },
  { k: 'health', label: 'Health', icon: '❤️', color: '#E11D48' },
  { k: 'mind', label: 'Mind and learning', icon: '🧠', color: '#6366F1' },
  { k: 'money', label: 'Money', icon: '💰', color: '#D97706' },
  { k: 'relationships', label: 'Relationships', icon: '💞', color: '#DB2777' },
  { k: 'home', label: 'Home and chores', icon: '🏠', color: '#0D9488' },
  { k: 'fun', label: 'Fun and rest', icon: '🎨', color: '#9333EA' }
];
var GI = { flag: '\uD83C\uDFC1', sun: '\u2600\uFE0F', book: '\uD83D\uDCD6', run: '\uD83C\uDFC3', fitness: '\uD83D\uDCAA', water: '\uD83D\uDCA7', sleep: '\uD83D\uDE34', clean: '\uD83E\uDDF9', study: '\uD83C\uDF93', code: '\uD83D\uDCBB', music: '\uD83C\uDFB5', paint: '\uD83C\uDFA8', food: '\uD83C\uDF7D\uFE0F', money: '\uD83D\uDCB0', pet: '\uD83D\uDC3E', heart: '\u2764\uFE0F' };
var RI = { gift: '\uD83C\uDF81', pizza: '\uD83C\uDF55', icecream: '\uD83C\uDF66', game: '\uD83C\uDFAE', movie: '\uD83C\uDFAC', cash: '\uD83D\uDCB5', toy: '\uD83E\uDDF8', trip: '\uD83C\uDFD6\uFE0F', phone: '\uD83D\uDCF1', star: '\u2B50' };
var GKEYS = Object.keys(GI), RKEYS = Object.keys(RI);
function gi(k) { return GI[k] || (k && k.length <= 4 ? k : GI.flag); }
function ri(k) { return RI[k] || (k && k.length <= 4 ? k : RI.gift); }
var OLD_ICONS = ['🏁', '☀️', '📖', '🏃', '💪', '💧', '😴', '🧹', '🎓', '💻', '🎵', '🎨', '🍽️', '💰', '🐾', '❤️'];
var REWARD_ICONS = ['🎁', '🍕', '🍦', '🎮', '🎬', '💵', '🧸', '🏖️', '📱', '⭐'];
var MOODS = [
  { k: 'great', l: 'Great', e: '😄' }, { k: 'good', l: 'Good', e: '🙂' },
  { k: 'okay', l: 'Okay', e: '😐' }, { k: 'low', l: 'Low', e: '🙁' },
  { k: 'rough', l: 'Rough', e: '😢' }
];
var ACCENTS = [['Indigo', '#4F46E5'], ['Blue', '#2563EB'], ['Teal', '#0E9384'], ['Green', '#16A34A'], ['Orange', '#EA580C'], ['Rose', '#E11D48']];
var QUOTES = [
  ['Discipline is the bridge between goals and accomplishment.', 'Jim Rohn'],
  ['The secret of getting ahead is getting started.', 'Mark Twain'],
  ['We are what we repeatedly do. Excellence is a habit.', 'Will Durant'],
  ['It does not matter how slowly you go as long as you do not stop.', 'Confucius'],
  ['Strive for progress, not perfection.', 'Unknown'],
  ['Little by little, a little becomes a lot.', 'Tanzanian proverb'],
  ['Do something today that your future self will thank you for.', 'Unknown']
];

/* ---------- storage ---------- */
function load(key, fallback) {
  try { var r = localStorage.getItem(key); return r ? JSON.parse(r) : fallback; } catch (e) { return fallback; }
}
function save(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); return true; }
  catch (e) { toast('Browser storage is full. Remove some photos.'); return false; }
}
var data = load(KEY, { goals: [], rewards: [], activities: [], modifiedAt: 0 });
if (!data.modifiedAt) data.modifiedAt = 0;
var set = load(SET, { name: '', onboarded: false, accent: 0, dark: false, pin: null, child: false, lastH: 'daily', lastA: 'general', lastP: 10 });
var tab = 'overview';
var seq = 0;

function newId() { seq = (seq + 1) % 10; return String(Date.now()) + String(Math.floor(Math.random() * 1000)) + seq; }
function commit() { data.modifiedAt = Date.now(); save(KEY, data); render(); schedulePush(); }
function saveSet() { save(SET, set); applyTheme(); }
function applyTheme() {
  var r = document.documentElement;
  r.setAttribute('data-theme', set.dark ? 'dark' : 'light');
  var a = ACCENTS[set.accent] ? ACCENTS[set.accent][1] : ACCENTS[0][1];
  r.style.setProperty('--accent', a);
  if (!set.dark) r.style.setProperty('--accent-soft', a + '1A'); else r.style.removeProperty('--accent-soft');
}

/* ---------- helpers ---------- */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $(sel, root) { return (root || document).querySelector(sel); }
function area(k) { return AREAS.filter(function (a) { return a.k === k; })[0] || AREAS[0]; }
function horizon(k) { return HORIZONS.filter(function (h) { return h.k === k; })[0] || HORIZONS[0]; }
function sameDay(a, b) { a = new Date(a); b = new Date(b); return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function dayStart(d) { d = new Date(d); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
var DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function hhmm(s) { var p = String(s).split(':'), h = +p[0] || 0; return (h % 12 || 12) + ':' + (p[1] || '00') + ' ' + (h >= 12 ? 'PM' : 'AM'); }
var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
var MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function dayLabel(d) {
  d = new Date(d); var now = new Date();
  if (sameDay(d, now)) return 'Today';
  if (sameDay(d, addDays(now, -1))) return 'Yesterday';
  return WD[d.getDay()] + ', ' + d.getDate() + ' ' + MO[d.getMonth()];
}
function timeLabel(t) { t = new Date(t); var h = t.getHours() % 12 || 12; var m = ('0' + t.getMinutes()).slice(-2); return h + ':' + m + ' ' + (t.getHours() >= 12 ? 'PM' : 'AM'); }
function toast(msg) {
  var old = $('.toast'); if (old) old.remove();
  var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(function () { t.remove(); }, 2200);
}

/* ---------- rollover ---------- */
function weekStart(d) { d = new Date(d); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); }
function rolled(h, marked, now) {
  var m = new Date(marked);
  if (h === 'daily') return !sameDay(m, now);
  if (h === 'weekly') return weekStart(m).getTime() !== weekStart(now).getTime();
  if (h === 'monthly') return m.getFullYear() !== now.getFullYear() || m.getMonth() !== now.getMonth();
  if (h === 'yearly') return m.getFullYear() !== now.getFullYear();
  return now.getFullYear() - m.getFullYear() >= 10;
}
function rollOver() {
  var now = new Date(), changed = false;
  data.goals.forEach(function (g) {
    if (g.status !== 'pending' && g.kind !== 'once' && g.markedAt && rolled(g.horizon, g.markedAt, now)) {
      g.status = 'pending'; g.markedAt = null; changed = true;
    }
  });
  if (changed) save(KEY, data);
}

/* ---------- analytics ---------- */
function balance() { return data.activities.reduce(function (s, a) { return s + (a.delta || 0); }, 0); }
function earned() { return data.activities.reduce(function (s, a) { return s + (a.delta > 0 ? a.delta : 0); }, 0); }
function spent() { return data.activities.reduce(function (s, a) { return s + (a.delta < 0 ? -a.delta : 0); }, 0); }
function count(type) { return data.activities.filter(function (a) { return a.type === type; }).length; }
function doneOn(d) { return data.activities.filter(function (a) { return a.type === 'done' && sameDay(a.ts, d); }); }
function pointsOn(d) { return doneOn(d).reduce(function (s, a) { return s + a.delta; }, 0); }
function streak() {
  var d = dayStart(new Date());
  if (!doneOn(d).length) d = addDays(d, -1);
  var n = 0;
  while (doneOn(d).length) { n++; d = addDays(d, -1); }
  return n;
}
function bestStreak() {
  var days = {};
  data.activities.forEach(function (a) { if (a.type === 'done') days[dayStart(a.ts).getTime()] = 1; });
  var keys = Object.keys(days).map(Number).sort(function (a, b) { return a - b; });
  var best = 0, run = 0, prev = null;
  keys.forEach(function (k) {
    run = (prev !== null && Math.round((k - prev) / 86400000) === 1) ? run + 1 : 1;
    if (run > best) best = run; prev = k;
  });
  return best;
}
function areaDone30() {
  var cut = Date.now() - 30 * 86400000, m = {};
  AREAS.forEach(function (a) { m[a.k] = 0; });
  data.activities.forEach(function (a) { if (a.type === 'done' && a.ts > cut && a.area) m[a.area] = (m[a.area] || 0) + 1; });
  return m;
}
function qol() {
  var m = areaDone30(), tracked = AREAS.filter(function (a) { return a.k !== 'general'; });
  var covered = tracked.filter(function (a) { return m[a.k] > 0; }).length;
  var today = dayStart(new Date()), active = 0;
  for (var i = 0; i < 14; i++) if (doneOn(addDays(today, -i)).length) active++;
  return Math.round(100 * (0.5 * covered / tracked.length + 0.5 * active / 14));
}
function progress(h) {
  var l = data.goals.filter(function (g) { return g.horizon === h; });
  return { done: l.filter(function (g) { return g.status === 'done'; }).length, total: l.length };
}

/* ---------- actions ---------- */
function complete(id) {
  var g = data.goals.filter(function (x) { return x.id === id; })[0];
  if (!g || g.status === 'done') return;
  g.status = 'done'; g.markedAt = Date.now();
  data.activities.unshift({ id: newId(), ts: Date.now(), type: 'done', title: g.name, delta: g.points, refId: g.id, area: g.area, horizon: g.horizon });
  commit(); toast('+' + g.points + ' points for "' + g.name + '"');
}
function miss(id) {
  var g = data.goals.filter(function (x) { return x.id === id; })[0]; if (!g) return;
  g.status = 'missed'; g.markedAt = Date.now();
  data.activities.unshift({ id: newId(), ts: Date.now(), type: 'missed', title: g.name, delta: 0, refId: g.id, area: g.area, horizon: g.horizon });
  commit();
}
function undo(id) {
  var g = data.goals.filter(function (x) { return x.id === id; })[0]; if (!g) return;
  g.status = 'pending'; g.markedAt = null;
  for (var i = 0; i < data.activities.length; i++) {
    var a = data.activities[i];
    if (a.refId === id && (a.type === 'done' || a.type === 'missed')) { data.activities.splice(i, 1); break; }
  }
  commit();
}
function redeem(id) {
  var r = data.rewards.filter(function (x) { return x.id === id; })[0]; if (!r) return;
  if (r.stock === 0 || balance() < r.cost) return;
  if (!confirm('Redeem "' + r.name + '" for ' + r.cost + ' points?')) return;
  if (r.stock > 0) r.stock--;
  r.timesRedeemed = (r.timesRedeemed || 0) + 1;
  data.activities.unshift({ id: newId(), ts: Date.now(), type: 'redeem', title: r.name, delta: -r.cost, refId: r.id });
  commit(); toast('Redeemed "' + r.name + '". Enjoy it.');
  if (r.category === 'link' && r.link) {
    var u = /^https?:\/\//i.test(r.link) ? r.link : 'https://' + r.link;
    window.open(u, '_blank', 'noopener');
  }
}
function checkPin() {
  if (!set.pin) return true;
  var v = prompt('Parent PIN (4 digits)');
  if (v === null) return false;
  if (v === set.pin) return true;
  toast('Wrong PIN'); return false;
}
function setPin() {
  var a = prompt('New 4-digit parent PIN');
  if (a === null) return false;
  if (!/^\d{4}$/.test(a)) { toast('The PIN must be exactly 4 digits.'); return false; }
  var b = prompt('Confirm the PIN');
  if (b !== a) { toast('PINs did not match.'); return false; }
  set.pin = a; saveSet(); toast('PIN saved.'); return true;
}

/* ---------- sheets ---------- */
function openSheet(html, onMount) {
  closeSheet();
  var o = document.createElement('div'); o.className = 'overlay'; o.id = 'sheet';
  o.innerHTML = '<div class="sheet">' + html + '</div>';
  o.addEventListener('mousedown', function (e) { if (e.target === o && !ringing) closeSheet(); });
  document.body.appendChild(o);
  if (onMount) onMount(o);
}
function closeSheet() { var o = $('#sheet'); if (o) o.remove(); }
function opts(list, sel, val, lab) {
  return list.map(function (x) { return '<option value="' + esc(x[val]) + '"' + (x[val] === sel ? ' selected' : '') + '>' + esc(x[lab]) + '</option>'; }).join('');
}
function iconChips(list, sel, map) {
  return list.map(function (k) { return '<span class="chip' + (k === sel ? ' on' : '') + '" data-ic="' + k + '">' + map[k] + '</span>'; }).join('');
}

function goalSheet(id, defH) {
  var g = id ? data.goals.filter(function (x) { return x.id === id; })[0] : null;
  var icon = g ? (GI[g.icon] ? g.icon : 'flag') : 'flag';
  var days = g && g.days ? g.days.slice() : [];
  var hz = g ? g.horizon : (defH || set.lastH), ar = g ? g.area : set.lastA;
  openSheet(
    '<h2>' + (g ? 'Edit goal' : 'New goal') + '</h2>' +
    '<label class="f"><span>Name</span><input id="gn" placeholder="e.g. Read 20 minutes" value="' + esc(g ? g.name : '') + '"></label>' +
    '<label class="f"><span>Points</span><input id="gp" type="number" min="1" value="' + (g ? g.points : (defH ? horizon(defH).pts : set.lastP)) + '">' +
    '<div class="chips">' + [5, 10, 20, 50, 100].map(function (p) { return '<span class="chip" data-p="' + p + '">' + p + '</span>'; }).join('') + '</div></label>' +
    '<label class="f"><span>Goal length</span><select id="gh">' + HORIZONS.map(function (h) { return '<option value="' + h.k + '"' + (h.k === hz ? ' selected' : '') + '>' + h.label + ' – ' + h.hint + '</option>'; }).join('') + '</select></label>' +
    '<label class="f"><span>Life area</span><select id="ga">' + AREAS.map(function (a) { return '<option value="' + a.k + '"' + (a.k === ar ? ' selected' : '') + '>' + a.icon + ' ' + a.label + '</option>'; }).join('') + '</select></label>' +
    '<label class="f"><span>Alarm time (optional)</span><input id="gt" type="time" value="' + esc(g && g.alarmTime ? g.alarmTime : '') + '"></label>' +
    '<div class="f"><span class="muted" style="font-size:13px;font-weight:600">Repeat on (none = every day)</span><div class="chips" id="gdays">' + DN.map(function (n, i) { return '<span class="chip' + (days.indexOf(i + 1) >= 0 ? ' on' : '') + '" data-d="' + (i + 1) + '">' + n + '</span>'; }).join('') + '</div></div>' +
    '<label class="f"><span>Note (optional)</span><textarea id="gd" rows="2">' + esc(g ? g.details : '') + '</textarea></label>' +
    '<div class="f"><span class="muted" style="font-size:13px;font-weight:600">Icon</span><div class="chips" id="gi">' + iconChips(GKEYS, icon, GI) + '</div></div>' +
    '<p id="ge" style="color:var(--danger);font-weight:600;margin:0 0 10px"></p>' +
    '<button class="btn pri" id="gs" style="width:100%;padding:14px">' + (g ? 'Save changes' : 'Add goal') + '</button>',
    function (o) {
      o.addEventListener('click', function (e) {
        var t = e.target;
        if (t.dataset.p) $('#gp', o).value = t.dataset.p;
        if (t.dataset.d) {
          var dn = +t.dataset.d, ix = days.indexOf(dn);
          if (ix >= 0) days.splice(ix, 1); else days.push(dn);
          t.classList.toggle('on', ix < 0);
        }
        if (t.dataset.ic) {
          icon = t.dataset.ic;
          [].forEach.call(o.querySelectorAll('#gi .chip'), function (c) { c.classList.toggle('on', c.dataset.ic === icon); });
        }
      });
      var defaultPts = function (h) { return horizon(h).pts; };
      $('#gh', o).addEventListener('change', function () {
        if (!g && $('#gp', o).value === String(defaultPts(hz))) $('#gp', o).value = defaultPts(this.value);
        hz = this.value;
      });
      $('#gs', o).addEventListener('click', function () {
        var name = $('#gn', o).value.trim(), pts = parseInt($('#gp', o).value, 10);
        if (!name) { $('#ge', o).textContent = 'Give the goal a name.'; return; }
        if (!(pts > 0)) { $('#ge', o).textContent = 'Points must be a number above 0.'; return; }
        var rec = g || { id: newId(), kind: 'repeat', days: [], alarmTime: null, createdAt: Date.now(), status: 'pending', markedAt: null };
        rec.name = name; rec.points = pts; rec.horizon = $('#gh', o).value; rec.area = $('#ga', o).value;
        rec.details = $('#gd', o).value.trim(); rec.icon = icon;
        rec.alarmTime = $('#gt', o).value || null;
        rec.days = rec.alarmTime ? days.slice().sort() : [];
        rec.kind = rec.alarmTime ? (rec.days.length ? 'days' : 'alarm') : 'repeat';
        if (rec.alarmTime) askNotify();
        if (!g) data.goals.push(rec);
        set.lastH = rec.horizon; set.lastA = rec.area; set.lastP = pts; saveSet();
        closeSheet(); commit();
      });
    });
}

function rewardSheet(id) {
  var r = id ? data.rewards.filter(function (x) { return x.id === id; })[0] : null;
  var icon = r ? (RI[r.icon] ? r.icon : 'gift') : 'gift';
  openSheet(
    '<h2>' + (r ? 'Edit reward' : 'New reward') + '</h2>' +
    '<label class="f"><span>Name</span><input id="rn" placeholder="e.g. Movie night" value="' + esc(r ? r.name : '') + '"></label>' +
    '<label class="f"><span>Cost (points)</span><input id="rc" type="number" min="1" value="' + (r ? r.cost : 50) + '"></label>' +
    '<label class="f"><span>Category</span><select id="rk">' + ['food', 'activity', 'money', 'thing', 'link'].map(function (c) { return '<option value="' + c + '"' + ((r ? r.category : 'thing') === c ? ' selected' : '') + '>' + c.charAt(0).toUpperCase() + c.slice(1) + '</option>'; }).join('') + '</select></label>' +
    '<label class="f" id="rlw"><span>Link</span><input id="rl" placeholder="https://..." value="' + esc(r && r.link ? r.link : '') + '"></label>' +
    '<label class="f"><span>Stock (leave empty for unlimited)</span><input id="rs" type="number" min="0" value="' + (r && r.stock >= 0 ? r.stock : '') + '"></label>' +
    '<div class="f"><span class="muted" style="font-size:13px;font-weight:600">Icon</span><div class="chips" id="ri">' + iconChips(RKEYS, icon, RI) + '</div></div>' +
    '<p id="re" style="color:var(--danger);font-weight:600;margin:0 0 10px"></p>' +
    '<button class="btn pri" id="rsv" style="width:100%;padding:14px">' + (r ? 'Save changes' : 'Add reward') + '</button>',
    function (o) {
      var sync = function () { $('#rlw', o).style.display = $('#rk', o).value === 'link' ? '' : 'none'; };
      sync(); $('#rk', o).addEventListener('change', sync);
      o.addEventListener('click', function (e) {
        if (e.target.dataset.ic) {
          icon = e.target.dataset.ic;
          [].forEach.call(o.querySelectorAll('#ri .chip'), function (c) { c.classList.toggle('on', c.dataset.ic === icon); });
        }
      });
      $('#rsv', o).addEventListener('click', function () {
        var name = $('#rn', o).value.trim(), cost = parseInt($('#rc', o).value, 10);
        var sv = $('#rs', o).value.trim(), stock = sv === '' ? -1 : parseInt(sv, 10);
        if (!name) { $('#re', o).textContent = 'Give the reward a name.'; return; }
        if (!(cost > 0)) { $('#re', o).textContent = 'Cost must be a number above 0.'; return; }
        if (isNaN(stock)) { $('#re', o).textContent = 'Stock must be a number.'; return; }
        var rec = r || { id: newId(), timesRedeemed: 0, createdAt: Date.now() };
        rec.name = name; rec.cost = cost; rec.category = $('#rk', o).value; rec.stock = stock; rec.icon = icon;
        rec.link = rec.category === 'link' ? $('#rl', o).value.trim() : '';
        if (!r) data.rewards.push(rec);
        closeSheet(); commit();
      });
    });
}

/* ---------- views ---------- */
function viewOverview() {
  var q = QUOTES[Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1)) / 86400000) % QUOTES.length];
  var today = new Date();
  var score = qol(), label = score >= 70 ? 'Thriving' : score >= 40 ? 'Steady' : 'Getting started';
  var m = areaDone30(), max = Math.max.apply(null, [1].concat(AREAS.map(function (a) { return m[a.k]; })));
  var rate = count('done') + count('missed') ? Math.round(100 * count('done') / (count('done') + count('missed'))) : 0;

  var days = [], i;
  for (i = 6; i >= 0; i--) days.push(addDays(dayStart(today), -i));
  var pts = days.map(pointsOn), pmax = Math.max.apply(null, [1].concat(pts));
  var week = '<div class="week">' + days.map(function (d, k) {
    return '<div class="num"><span>' + pts[k] + '</span><i class="' + (pts[k] ? '' : 'z') + '" style="height:' + Math.max(4, Math.round(80 * pts[k] / pmax)) + 'px"></i>' + WD[d.getDay()].charAt(0) + '</div>';
  }).join('') + '</div>';

  var t0 = dayStart(today), end = addDays(t0, 7 - (t0.getDay() || 7)), start = addDays(end, -83), cells = '';
  for (i = 0; i < 84; i++) {
    var d = addDays(start, i), n = d > t0 ? -1 : doneOn(d).length;
    cells += '<i class="' + (n < 0 ? 'f' : '') + '" style="' + (n > 0 ? 'background:var(--accent);opacity:' + Math.min(1, 0.25 + 0.2 * (n - 1)) : '') + '" title="' + dayLabel(d) + ': ' + Math.max(n, 0) + '"></i>';
  }

  var affordable = data.rewards.filter(function (r) { return r.stock !== 0 && r.cost > balance(); }).sort(function (a, b) { return a.cost - b.cost; })[0];
  var next = !data.rewards.length ? '<span class="muted">Add a reward to give your points a purpose.</span>' :
    !affordable ? '<span class="muted">You can afford every reward. Time to redeem one.</span>' :
    '<div class="row"><b class="grow">' + esc(affordable.name) + '</b><span class="muted num">' + (affordable.cost - balance()) + ' to go</span></div>' +
    '<div class="bar" style="margin:10px 0 6px;height:10px"><i style="width:' + Math.min(100, 100 * balance() / affordable.cost) + '%"></i></div><span class="hint num">' + balance() + ' of ' + affordable.cost + ' points</span>';

  return '<h2 style="margin:16px 0 2px;font-size:22px">Hello' + (set.name ? ', ' + esc(set.name) : '') + '</h2>' +
    '<div class="hint" style="font-size:13px;margin-bottom:14px">"' + q[0] + '" — ' + q[1] + '</div>' +
    '<div class="grid2">' +
    stat('Balance', balance(), earned() + ' earned · ' + spent() + ' spent') +
    stat('Streak', streak() + 'd', 'Best ' + bestStreak() + ' days') +
    stat('Completion', rate + '%', count('done') + ' done · ' + count('missed') + ' missed') +
    stat('Today', pointsOn(today), doneOn(today).length + (doneOn(today).length === 1 ? ' goal' : ' goals') + ' finished') + '</div>' +
    '<div class="title">Quality of life</div><div class="panel">' +
    '<div class="row"><div class="ring" style="background:conic-gradient(var(--accent) ' + score * 3.6 + 'deg,var(--surface2) 0)"><b class="num">' + score + '</b></div>' +
    '<div class="grow"><b style="font-size:16px">' + label + '</b><div class="hint" style="margin-top:4px">Half balance across life areas, half how many of the last 14 days you finished something.</div></div></div>' +
    '<div style="margin-top:14px">' + AREAS.filter(function (a) { return a.k !== 'general'; }).map(function (a) {
      return '<div class="row" style="padding:4px 0"><span>' + a.icon + '</span><span style="width:120px;font-size:13px">' + a.label + '</span><div class="bar grow"><i style="width:' + 100 * m[a.k] / max + '%;background:' + a.color + '"></i></div><span class="num muted" style="width:28px;text-align:right;font-size:13px">' + m[a.k] + '</span></div>';
    }).join('') + '</div></div>' +
    '<div class="title">Points this week</div><div class="panel"><div class="hint num" style="margin-bottom:12px">' + pts.reduce(function (a, b) { return a + b; }, 0) + ' points in 7 days</div>' + week + '</div>' +
    '<div class="title">Last 12 weeks</div><div class="panel"><div class="heat">' + cells + '</div></div>' +
    '<div class="title">Progress by goal length</div><div class="panel">' + HORIZONS.map(function (h) {
      var p = progress(h.k);
      return '<div class="row" style="padding:6px 0"><b style="width:70px;font-size:14px">' + h.label + '</b><div class="bar grow"><i style="width:' + (p.total ? 100 * p.done / p.total : 0) + '%"></i></div><span class="num muted" style="width:48px;text-align:right;font-size:13px">' + p.done + '/' + p.total + '</span></div>';
    }).join('') + '</div>' +
    '<div class="title">Next reward</div><div class="panel">' + next + '</div>';
}
function stat(l, v, s) { return '<div class="panel stat"><div class="l">' + l + '</div><div class="v num">' + v + '</div><div class="s">' + s + '</div></div>'; }

function viewGoals() {
  if (!data.goals.length) {
    return '<div class="empty"><b>No goals yet</b>' + (set.child ? 'Ask a parent to add some goals.' : 'Add a daily habit, a monthly target or a 10-year dream. Finish goals to earn points.<br><br><button class="btn pri" data-act="addgoal">Add your first goal</button>') + '</div>';
  }
  var out = '';
  HORIZONS.forEach(function (h) {
    var l = data.goals.filter(function (g) { return g.horizon === h.k; });
    l.sort(function (a, b) {
      var sa = a.status === 'pending' ? 0 : 1, sb = b.status === 'pending' ? 0 : 1;
      return sa - sb || (a.alarmTime || '99:99').localeCompare(b.alarmTime || '99:99') || a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    });
    var p = progress(h.k);
    var closed = !!(set.collapsed && set.collapsed[h.k]);
    out += '<div class="title sec" role="button" tabindex="0" aria-expanded="' + !closed + '" data-act="toggle" data-h="' + h.k + '"><span><span class="chev">' + (closed ? '\u25B8' : '\u25BE') + '</span> ' + h.label + '</span><span class="num">' + p.done + ' of ' + p.total + ' done</span></div>';
    if (closed) return;
    if (!l.length) {
      out += '<div class="panel row" style="margin-bottom:8px"><span class="grow muted">No ' + h.label.toLowerCase() + ' goals yet</span>' + (set.child ? '' : '<button class="btn sm" data-act="addgoal" data-h="' + h.k + '">+ Add</button>') + '</div>';
      return;
    }
    l.forEach(function (g) {
      var a = area(g.area), fin = g.status !== 'pending';
      out += '<div class="panel goal' + (fin ? ' fin' : '') + (fin ? '' : ' tap') + '" data-id="' + g.id + '"' + (fin ? '' : ' data-act="done"') + '>' +
        '<div class="ic" style="background:' + a.color + '1F">' + esc(gi(g.icon)) + '</div>' +
        '<div class="grow"><div class="n">' + esc(g.name) + '</div><div class="sub">' + a.label + (g.alarmTime ? ' \u00B7 \u23F0 ' + hhmm(g.alarmTime) : '') + (g.alarmTime && g.days && g.days.length ? ' \u00B7 ' + g.days.map(function (d) { return DN[d - 1]; }).join(' ') : '') + '</div></div>' +
        (g.status === 'done' ? '<span class="pill ok">✓ Done</span>' : g.status === 'missed' ? '<span class="pill bad">Missed</span>' : '<span class="pill accent num">+' + g.points + '</span>') +
        '<button class="icon-btn" data-act="gmenu" data-id="' + g.id + '" aria-label="More">⋮</button></div>';
    });
  });
  return out;
}
function goalMenu(id) {
  var g = data.goals.filter(function (x) { return x.id === id; })[0]; if (!g) return;
  var fin = g.status !== 'pending';
  openSheet('<h2>' + esc(g.name) + '</h2>' +
    (!fin ? '<button class="btn" style="width:100%;margin-bottom:8px" data-m="done">Mark done</button><button class="btn" style="width:100%;margin-bottom:8px" data-m="miss">Mark missed</button>' : '<button class="btn" style="width:100%;margin-bottom:8px" data-m="undo">Undo</button>') +
    (!set.child ? '<button class="btn" style="width:100%;margin-bottom:8px" data-m="edit">Edit</button><button class="btn dng" style="width:100%" data-m="del">Delete</button>' : ''),
    function (o) {
      o.addEventListener('click', function (e) {
        var m = e.target.dataset.m; if (!m) return;
        closeSheet();
        if (m === 'done') complete(id); else if (m === 'miss') miss(id); else if (m === 'undo') undo(id);
        else if (m === 'edit') goalSheet(id);
        else if (m === 'del' && confirm('Delete "' + g.name + '"? Points already earned stay.')) { data.goals = data.goals.filter(function (x) { return x.id !== id; }); commit(); }
      });
    });
}

function viewRewards() {
  var bal = balance();
  var list = data.rewards.slice().sort(function (a, b) { return a.cost - b.cost; });
  var out = '<div class="panel row" style="background:var(--accent-soft);margin-top:14px"><span class="muted" style="font-weight:600">Your balance</span><span class="grow"></span><b class="num" style="font-size:22px;color:var(--accent)">' + bal + ' pts</b></div>';
  if (!list.length) out += '<div class="empty"><b>No rewards yet</b>' + (set.child ? 'Ask a parent to add rewards.' : 'Add something worth working toward.') + '</div>';
  list.forEach(function (r) {
    var can = r.stock !== 0 && bal >= r.cost;
    out += '<div class="panel" style="margin-top:10px"><div class="row"><div class="ic" style="width:44px;height:44px;border-radius:10px;background:var(--accent-soft);display:grid;place-items:center;font-size:22px">' + esc(ri(r.icon)) + '</div>' +
      '<div class="grow"><b style="font-size:16px">' + esc(r.name) + '</b><div style="margin-top:4px"><span class="pill">' + esc(r.category) + '</span> <span class="pill">' + (r.stock < 0 ? 'Unlimited' : r.stock + ' left') + '</span>' + (r.timesRedeemed ? ' <span class="pill">Redeemed ' + r.timesRedeemed + 'x</span>' : '') + '</div></div>' +
      (!set.child ? '<button class="icon-btn" data-act="rmenu" data-id="' + r.id + '" aria-label="More">⋮</button>' : '') + '</div>' +
      '<div class="bar" style="margin:14px 0 8px"><i style="width:' + Math.min(100, 100 * bal / r.cost) + '%"></i></div>' +
      '<div class="row"><span class="muted num" style="font-size:13px">' + bal + ' / ' + r.cost + ' pts</span><span class="grow"></span>' +
      '<button class="btn pri sm" data-act="redeem" data-id="' + r.id + '"' + (can ? '' : ' disabled') + '>' + (r.stock === 0 ? 'Sold out' : can ? 'Redeem' : (r.cost - bal) + ' more') + '</button></div></div>';
  });
  return out;
}
function rewardMenu(id) {
  var r = data.rewards.filter(function (x) { return x.id === id; })[0]; if (!r) return;
  openSheet('<h2>' + esc(r.name) + '</h2><button class="btn" style="width:100%;margin-bottom:8px" data-m="edit">Edit</button><button class="btn dng" style="width:100%" data-m="del">Delete</button>', function (o) {
    o.addEventListener('click', function (e) {
      var m = e.target.dataset.m; if (!m) return; closeSheet();
      if (m === 'edit') rewardSheet(id);
      else if (confirm('Delete "' + r.name + '"?')) { data.rewards = data.rewards.filter(function (x) { return x.id !== id; }); commit(); }
    });
  });
}

var jFilter = 'all', jMood = null, jPhoto = null, jText = '';
function viewJournal() {
  var items = data.activities.filter(function (a) {
    return jFilter === 'all' || (jFilter === 'goals' && (a.type === 'done' || a.type === 'missed')) || (jFilter === 'rewards' && a.type === 'redeem') || (jFilter === 'notes' && a.type === 'note');
  });
  var out = '<div class="panel" style="margin-top:14px"><b>How was today?</b><div class="moods" style="margin-top:10px">' +
    MOODS.map(function (m) { return '<button data-mood="' + m.k + '" class="' + (jMood === m.k ? 'on' : '') + '"><span>' + m.e + '</span>' + m.l + '</button>'; }).join('') + '</div>' +
    '<textarea id="jt" rows="3" placeholder="What went well? What was hard?">' + esc(jText) + '</textarea>' +
    (jPhoto ? '<img src="' + jPhoto + '" alt="" style="max-width:100%;max-height:160px;border-radius:10px;margin-top:10px">' : '') +
    '<div class="row" style="margin-top:10px"><label class="btn sm" style="cursor:pointer">Photo<input id="jp" type="file" accept="image/*" hidden></label><span class="grow"></span><button class="btn pri" data-act="jsave">Save entry</button></div></div>' +
    '<div class="chips" style="margin:14px 0 0">' + [['all', 'All'], ['goals', 'Goals'], ['rewards', 'Rewards'], ['notes', 'Notes']].map(function (f) { return '<span class="chip' + (jFilter === f[0] ? ' on' : '') + '" data-jf="' + f[0] + '">' + f[1] + '</span>'; }).join('') + '</div>';
  if (!items.length) out += '<div class="empty"><b>Nothing here yet</b>Finished goals, redeemed rewards and your notes show up here.</div>';
  var last = null;
  items.forEach(function (a) {
    var d = dayStart(a.ts).getTime();
    if (last !== d) { out += '<div class="title">' + dayLabel(a.ts) + '</div>'; last = d; }
    var mood = MOODS.filter(function (m) { return m.k === a.mood; })[0];
    var ic = a.type === 'done' ? '✓' : a.type === 'missed' ? '✕' : a.type === 'redeem' ? '🎁' : (mood ? mood.e : '📝');
    var cls = a.type === 'done' ? 'ok' : a.type === 'missed' ? 'bad' : a.type === 'redeem' ? 'warn' : 'accent';
    out += '<div class="panel entry"><div class="row"><span class="pill ' + cls + '" style="font-size:16px;padding:6px 10px">' + ic + '</span>' +
      '<div class="grow"><b>' + esc(a.type === 'note' ? (mood ? mood.l : 'Journal entry') : a.title) + '</b><div class="hint">' + timeLabel(a.ts) + (a.area ? ' · ' + area(a.area).label : '') + '</div></div>' +
      (a.delta ? '<b class="num" style="color:' + (a.delta > 0 ? 'var(--success)' : 'var(--warning)') + '">' + (a.delta > 0 ? '+' : '') + a.delta + '</b>' : '') +
      (a.type === 'note' && !set.child ? '<button class="icon-btn" data-act="jdel" data-id="' + a.id + '" aria-label="Delete">🗑</button>' : '') + '</div>' +
      (a.type === 'note' && a.note ? '<p style="margin:10px 0 0;white-space:pre-wrap">' + esc(a.note) + '</p>' : '') +
      (a.type === 'note' && a.photo ? '<img src="' + a.photo + '" alt="">' : '') + '</div>';
  });
  return out;
}
function readPhoto(file, cb) {
  var fr = new FileReader();
  fr.onload = function () {
    var img = new Image();
    img.onload = function () {
      var s = Math.min(1, 800 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      cb(c.toDataURL('image/jpeg', 0.6));
    };
    img.src = fr.result;
  };
  fr.readAsDataURL(file);
}

function cloudPanel() {
  var st = cloudState();
  if (st === 'off') return '<span class="muted">Merit works offline. To sync across devices, add your Supabase URL and anon key to <b>supabase-config.js</b> (see README).</span>';
  if (st === 'badkey') return '<span style="color:var(--danger);font-weight:600">The key in supabase-config.js is a service_role key. Replace it with the anon (public) key.</span>';
  if (st === 'nolib') return '<span class="muted">The Supabase library did not load. Check your internet connection and reload.</span>';
  if (!cloudUser) return '<div class="row"><span class="grow muted">Not signed in</span><button class="btn pri" data-act="signin">Sign in</button></div>';
  return '<b>' + esc(cloudUser.email || 'Signed in') + '</b><div class="row" style="flex-wrap:wrap;margin-top:12px"><button class="btn sm" data-act="syncnow">Sync now</button><button class="btn sm" data-act="signout">Sign out</button><button class="btn sm dng" data-act="clouddel">Delete cloud data</button></div>';
}
function viewSettings() {
  return '<div class="title">Profile</div><div class="panel"><input id="sn" placeholder="Your name" value="' + esc(set.name) + '"></div>' +
    '<div class="title">Appearance</div><div class="panel"><div>' + ACCENTS.map(function (a, i) { return '<span class="swatch' + (i === set.accent ? ' on' : '') + '" data-acc="' + i + '" style="background:' + a[1] + '" title="' + a[0] + '"></span>'; }).join('') + '</div>' +
    '<label class="row" style="margin-top:14px;cursor:pointer"><span class="grow">Dark mode</span><input type="checkbox" id="sd" style="width:auto"' + (set.dark ? ' checked' : '') + '></label></div>' +
    '<div class="title">Alarms</div><div class="panel"><label class="f"><span>Alarm sound</span><select id="ss">' + SOUNDS.map(function (n, i) { return '<option value="' + i + '"' + ((set.sound || 0) === i ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' +
    '<div class="row" style="flex-wrap:wrap"><button class="btn sm" data-act="testalarm">Test alarm</button><button class="btn sm" data-act="notify">Allow notifications</button></div>' +
    '<p class="hint" style="margin:12px 0 0">Alarms ring while Merit is open in a browser tab or added to your home screen. A closed browser cannot ring; the Android app can.</p></div>' +
    '<div class="title">Cloud sync</div><div class="panel">' + cloudPanel() + '</div>' +
    '<div class="title">Parent controls</div><div class="panel">' +
    '<div class="row" style="margin-bottom:12px"><span class="grow">Parent PIN<div class="hint">4 digits. Needed to leave child mode.</div></span><button class="btn sm" data-act="pin">' + (set.pin ? 'Change' : 'Set') + '</button>' + (set.pin ? '<button class="btn sm dng" data-act="pinoff">Remove</button>' : '') + '</div>' +
    '<div class="row"><span class="grow">Child mode<div class="hint">Hides editing and settings.</div></span><button class="btn sm pri" data-act="child">Turn on</button></div></div>' +
    '<div class="title">Data</div><div class="panel">' +
    '<p class="hint" style="margin:0 0 12px">Your data is saved in this browser only. Download a backup to move it to another device or browser.</p>' +
    '<div class="row" style="flex-wrap:wrap"><button class="btn sm" data-act="export">Download backup</button><label class="btn sm" style="cursor:pointer">Restore backup<input id="imp" type="file" accept="application/json" hidden></label>' +
    '<button class="btn sm" data-act="samples">Add samples</button><button class="btn sm dng" data-act="erase">Erase all</button></div></div>' +
    '<div class="title">About</div><div class="panel muted">Merit web 2.0<br>Build discipline. Reward progress.<br>Alarms are available in the Android app.</div>';
}

/* ---------- landing / shell ---------- */
function viewLanding() {
  return '<div class="hero"><h1>Merit</h1><p>One place for your goals, points, rewards, journal and progress, all in one view.</p>' +
    (cloudState() === 'on' ? '<button class="btn pri" data-act="signin" style="padding:14px 24px;margin:0 10px 10px 0">Sign in</button><button class="btn" data-act="google" style="padding:14px 24px;margin:0 10px 10px 0"><b style="color:#4285F4">G</b>&nbsp; Google</button><button class="btn" data-act="start" style="padding:14px 24px;margin-bottom:10px">Use without an account</button>' : '<button class="btn pri" data-act="start" style="padding:14px 24px">Get started</button>') +
    '<div class="title">What is inside</div>' +
    [['🏁', 'Goals', 'Daily, weekly, monthly, yearly and decade goals, sorted shortest to longest.'],
     ['🎁', 'Rewards', 'Spend points on rewards you set yourself.'],
     ['📊', 'Overview', 'Streaks, completion, a quality-of-life score and a 12-week heatmap.'],
     ['📖', 'Journal', 'Mood, notes and photos, next to everything you finished.']].map(function (i) {
      return '<div class="panel row" style="margin-bottom:10px"><span style="font-size:22px">' + i[0] + '</span><div><b>' + i[1] + '</b><div class="muted">' + i[2] + '</div></div></div>';
    }).join('') + '</div>';
}
function viewOnboard() {
  return '<div class="hero"><h1>Welcome</h1><p>What should we call you?</p>' +
    '<input id="on" placeholder="Your name" value="' + esc(set.name) + '" style="margin-bottom:14px">' +
    '<label class="row" style="margin-bottom:20px;cursor:pointer"><input type="checkbox" id="os" checked style="width:auto"><span>Start with sample goals and rewards</span></label>' +
    '<button class="btn pri" data-act="begin" style="padding:14px 24px">Continue</button></div>';
}
var onboarding = false;

function render() {
  var app = $('#app');
  if (!set.onboarded) { app.innerHTML = onboarding ? viewOnboard() : viewLanding(); return; }
  var tabs = [['overview', 'Overview'], ['goals', 'Goals'], ['rewards', 'Rewards'], ['journal', 'Journal']];
  if (!set.child) tabs.push(['settings', 'Settings']);
  if (!tabs.some(function (t) { return t[0] === tab; })) tab = 'overview';
  var body = tab === 'overview' ? viewOverview() : tab === 'goals' ? viewGoals() : tab === 'rewards' ? viewRewards() : tab === 'journal' ? viewJournal() : viewSettings();
  var scrollY = window.scrollY;
  app.innerHTML =
    (set.child ? '<div class="child"><span>Child mode</span><button data-act="parent">Parent exit</button></div>' : '') +
    '<header class="top"><div class="in"><h1>' + tabs.filter(function (t) { return t[0] === tab; })[0][1] + '</h1><span class="pill accent num">⚡ ' + balance() + ' pts</span></div>' +
    '<nav class="tabs">' + tabs.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</nav></header>' +
    '<div class="wrap">' + body + '</div>' +
    (!set.child && tab === 'goals' ? '<button class="fab" data-act="addgoal">+ Add goal</button>' : '') +
    (!set.child && tab === 'rewards' ? '<button class="fab" data-act="addreward">+ Add reward</button>' : '');
  window.scrollTo(0, scrollY);
}

/* ---------- alarms (ring while Merit is open in a tab or installed app) ---------- */
var SOUNDS = ['Classic', 'Digital', 'Siren'];
var audioCtx = null, soundTimer = null, ringing = null, ringQueue = [], snoozes = [];
var fired = load('merit_fired', {});

document.addEventListener('click', function () {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) {}
}, true);

function beep(freq, dur, type, vol) {
  if (!audioCtx) return;
  var o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, t);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + dur);
}
function sweep() {
  if (!audioCtx) return;
  var o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;
  o.type = 'sawtooth'; g.gain.value = 0.18;
  o.frequency.setValueAtTime(600, t); o.frequency.linearRampToValueAtTime(1200, t + 0.55); o.frequency.linearRampToValueAtTime(600, t + 1.1);
  o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 1.1);
}
function soundTick(n) {
  var s = set.sound || 0;
  if (s === 0) beep(n % 2 ? 660 : 880, 0.25, 'square', 0.2);
  else if (s === 1) { beep(1200, 0.08, 'square', 0.15); setTimeout(function () { beep(1200, 0.08, 'square', 0.15); }, 150); setTimeout(function () { beep(1200, 0.08, 'square', 0.15); }, 300); }
  else sweep();
  if (navigator.vibrate && n % 3 === 0) navigator.vibrate([300, 150, 300]);
}
function startSound() {
  stopSound();
  var n = 0, gap = (set.sound || 0) === 0 ? 400 : (set.sound === 1 ? 800 : 1200);
  soundTick(n++);
  soundTimer = setInterval(function () { soundTick(n++); }, gap);
}
function stopSound() { if (soundTimer) clearInterval(soundTimer); soundTimer = null; if (navigator.vibrate) navigator.vibrate(0); }

function askNotify() {
  try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
}
function ring(g) {
  if (ringing) { ringQueue.push(g); return; }
  ringing = g; startSound();
  try { if ('Notification' in window && Notification.permission === 'granted') new Notification(g.name, { body: g.points ? 'Time to earn ' + g.points + ' points.' : 'Alarm test' }); } catch (e) {}
  var test = g.id === 'test';
  openSheet('<div style="text-align:center;padding:12px 0"><div style="font-size:56px">⏰</div><h2 style="margin:8px 0 4px">' + esc(g.name) + '</h2>' +
    '<div class="muted" style="margin-bottom:20px">' + (test ? 'If you can hear this, alarms work.' : '+' + g.points + ' points when you finish') + '</div>' +
    (test ? '' : '<button class="btn pri" style="width:100%;padding:14px;margin-bottom:8px" data-r="done">I did it</button><button class="btn" style="width:100%;margin-bottom:8px" data-r="snooze">Snooze 5 minutes</button>') +
    '<button class="btn" style="width:100%" data-r="stop">Stop</button></div>',
    function (o) {
      var sheet = o.querySelector('.sheet');
      sheet.addEventListener('click', function (e) {
        var r = e.target.dataset.r; if (!r) return;
        stopSound(); closeSheet(); ringing = null;
        if (r === 'done') complete(g.id);
        if (r === 'snooze') snoozes.push({ g: g, at: Date.now() + 300000 });
        if (ringQueue.length) ring(ringQueue.shift());
      });
    });
}
function ymd(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function checkAlarms() {
  var now = new Date(), wd = now.getDay() || 7, mins = now.getHours() * 60 + now.getMinutes(), changed = false;
  data.goals.forEach(function (g) {
    if (!g.alarmTime) return;
    if (g.days && g.days.length && g.days.indexOf(wd) < 0) return;
    var p = g.alarmTime.split(':'), at = (+p[0]) * 60 + (+p[1]);
    if (mins < at || mins >= at + 5) return;
    if (g.status === 'done' && g.markedAt && sameDay(g.markedAt, now)) return;
    var key = g.id + '|' + ymd(now) + '|' + g.alarmTime;
    if (fired[key]) return;
    fired[key] = 1; changed = true; ring(g);
  });
  if (changed) {
    var today = ymd(now);
    Object.keys(fired).forEach(function (k) { if (k.split('|')[1] !== today) delete fired[k]; });
    save('merit_fired', fired);
  }
  snoozes = snoozes.filter(function (s) { if (Date.now() >= s.at) { ring(s.g); return false; } return true; });
}
setInterval(checkAlarms, 5000);

/* ---------- cloud sync (Supabase) ---------- */
var sb = null, cloudUser = null, pushTimer = null, syncing = false;
function cfg() { return window.MERIT_SUPABASE || {}; }
function isServiceRole(k) {
  try { return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; } catch (e) { return false; }
}
function cloudState() {
  var c = cfg();
  if (!c.url || !c.anonKey) return 'off';
  if (isServiceRole(c.anonKey)) return 'badkey';
  if (!window.supabase) return 'nolib';
  return 'on';
}
function emptyData(d) { return !d || (!(d.goals || []).length && !(d.rewards || []).length && !(d.activities || []).length); }
function initCloud() {
  if (cloudState() !== 'on') return;
  var c = cfg();
  sb = window.supabase.createClient(c.url, c.anonKey);
  sb.auth.getSession().then(function (r) {
    cloudUser = r.data && r.data.session ? r.data.session.user : null;
    if (cloudUser) { if (!set.onboarded) { set.onboarded = true; saveSet(); } syncNow(true); }
    render();
  });
  sb.auth.onAuthStateChange(function (ev, session) {
    cloudUser = session ? session.user : null;
    if (ev === 'PASSWORD_RECOVERY') {
      var pw = prompt('Type a new password (6+ characters)');
      if (pw && pw.length >= 6) sb.auth.updateUser({ password: pw }).then(function (r) { toast(r.error ? r.error.message : 'Password updated.'); });
    }
    if (ev === 'SIGNED_IN' && cloudUser) { if (!set.onboarded) { set.onboarded = true; saveSet(); } syncNow(true); }
    if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT') render();
  });
}
function schedulePush() {
  if (!sb || !cloudUser) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(function () { pushNow(); }, 3000);
}
function pushNow() {
  if (!sb || !cloudUser) return Promise.resolve(false);
  return sb.from('merit_data').upsert({ user_id: cloudUser.id, payload: data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
    .then(function (r) { return !r.error; });
}
function adopt(cloud) {
  data = { goals: cloud.goals || [], rewards: cloud.rewards || [], activities: cloud.activities || [], modifiedAt: cloud.modifiedAt || Date.now() };
  save(KEY, data); render();
}
/* Last write wins: the copy with the newer modifiedAt is kept. First link asks when both sides have data. */
function syncNow(silent) {
  if (!sb || !cloudUser || syncing) return Promise.resolve();
  syncing = true;
  return sb.from('merit_data').select('payload').eq('user_id', cloudUser.id).maybeSingle().then(function (r) {
    if (r.error) { if (!silent) toast('Sync failed: ' + r.error.message); return; }
    var cloud = r.data && r.data.payload, cm = cloud && cloud.modifiedAt ? cloud.modifiedAt : 0, lm = data.modifiedAt || 0;
    if (!cloud || emptyData(cloud)) { return pushNow().then(function (ok) { if (!silent) toast(ok ? 'Synced.' : 'Sync failed.'); }); }
    if (emptyData(data)) { adopt(cloud); if (!silent) toast('Loaded your cloud data.'); return; }
    if (set.linked !== cloudUser.id) {
      set.linked = cloudUser.id; saveSet();
      if (confirm('This account already has data in the cloud, and this device has data too.\n\nOK = use the cloud copy (replaces this device).\nCancel = keep this device (replaces the cloud copy).')) { adopt(cloud); toast('Loaded your cloud data.'); }
      else { data.modifiedAt = Date.now(); save(KEY, data); return pushNow().then(function () { toast('Cloud updated from this device.'); }); }
      return;
    }
    if (cm > lm) { adopt(cloud); if (!silent) toast('Loaded the newer cloud copy.'); }
    else if (lm > cm) { return pushNow().then(function (ok) { if (!silent) toast(ok ? 'Synced.' : 'Sync failed.'); }); }
    else if (!silent) toast('Already up to date.');
  }).catch(function () { if (!silent) toast('Could not reach the cloud.'); }).then(function () { syncing = false; });
}
function googleLogin(onError) {
  if (!sb) return;
  sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href.split('#')[0].split('?')[0] } })
    .then(function (r) { if (r.error && onError) onError(r.error.message); })
    .catch(function () { if (onError) onError('Could not start Google sign-in.'); });
}
function authSheet() {
  var signUp = false;
  openSheet('<h2 id="at">Sign in</h2><p class="muted" style="margin-top:-8px">Sync your goals, rewards and journal across devices.</p>' +
    '<label class="f"><span>Email</span><input id="ae" type="email" autocomplete="email"></label>' +
    '<label class="f"><span>Password</span><input id="ap" type="password" autocomplete="current-password"></label>' +
    '<p id="am" style="font-weight:600;margin:0 0 10px"></p>' +
    '<button class="btn pri" id="ab" style="width:100%;padding:14px">Sign in</button>' +
    '<div class="hint" style="text-align:center;margin:12px 0">or</div>' +
    '<button class="btn" id="ag" style="width:100%;padding:12px"><b style="color:#4285F4">G</b>&nbsp; Continue with Google</button>' +
    '<div class="row" style="margin-top:10px"><button class="btn sm" id="as">Create an account</button><span class="grow"></span><button class="btn sm" id="af">Forgot password</button></div>',
    function (o) {
      var msg = function (t, bad) { var m = $('#am', o); m.textContent = t; m.style.color = bad ? 'var(--danger)' : 'var(--success)'; };
      $('#ag', o).addEventListener('click', function () { googleLogin(function (m) { msg(m, true); }); });
      $('#as', o).addEventListener('click', function () {
        signUp = !signUp; $('#at', o).textContent = signUp ? 'Create account' : 'Sign in';
        $('#ab', o).textContent = signUp ? 'Create account' : 'Sign in'; this.textContent = signUp ? 'I have an account' : 'Create an account'; msg('');
      });
      $('#af', o).addEventListener('click', function () {
        var em = $('#ae', o).value.trim(); if (em.indexOf('@') < 1) { msg('Type your email above first.', true); return; }
        sb.auth.resetPasswordForEmail(em, { redirectTo: location.href.split('#')[0] }).then(function (r) { r.error ? msg(r.error.message, true) : msg('Password reset email sent.'); });
      });
      $('#ab', o).addEventListener('click', function () {
        var em = $('#ae', o).value.trim(), pw = $('#ap', o).value;
        if (em.indexOf('@') < 1) { msg('Enter a valid email.', true); return; }
        if (pw.length < 6) { msg('Password needs at least 6 characters.', true); return; }
        var btn = this; btn.disabled = true;
        var call = signUp ? sb.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: location.href.split('#')[0] } }) : sb.auth.signInWithPassword({ email: em, password: pw });
        call.then(function (r) {
          btn.disabled = false;
          if (r.error) { msg(r.error.message, true); return; }
          if (!r.data.session) { msg('Account created. Confirm the email we sent, then sign in.'); return; }
          cloudUser = r.data.session.user; set.onboarded = true; saveSet(); closeSheet(); render(); syncNow(false);
        }).catch(function () { btn.disabled = false; msg('Could not connect. Check your internet and try again.', true); });
      });
    });
}

/* ---------- events ---------- */
document.addEventListener('click', function (e) {
  var t = e.target;
  if (t.closest('#sheet')) return;
  var tb = t.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; render(); window.scrollTo(0, 0); return; }
  var ac = t.closest('[data-acc]'); if (ac) { set.accent = +ac.dataset.acc; saveSet(); render(); return; }
  var mo = t.closest('[data-mood]'); if (mo) { jText = $('#jt') ? $('#jt').value : jText; jMood = jMood === mo.dataset.mood ? null : mo.dataset.mood; render(); return; }
  var jf = t.closest('[data-jf]'); if (jf) { jFilter = jf.dataset.jf; render(); return; }
  var el = t.closest('[data-act]'); if (!el) return;
  var act = el.dataset.act, id = el.dataset.id || (el.closest('[data-id]') && el.closest('[data-id]').dataset.id);
  if (act === 'start') { onboarding = true; render(); }
  else if (act === 'begin') {
    set.name = $('#on').value.trim(); if ($('#os').checked) samples(); set.onboarded = true; saveSet(); commit();
  }
  else if (act === 'toggle') { set.collapsed = set.collapsed || {}; set.collapsed[el.dataset.h] = !set.collapsed[el.dataset.h]; saveSet(); render(); }
  else if (act === 'signin') authSheet();
  else if (act === 'google') googleLogin(function (m) { toast(m); });
  else if (act === 'signout') { sb.auth.signOut().then(function () { cloudUser = null; render(); }); }
  else if (act === 'syncnow') syncNow(false);
  else if (act === 'clouddel') {
    if (confirm('Delete your Merit data from the cloud? Data on this device stays.')) {
      sb.from('merit_data').delete().eq('user_id', cloudUser.id).then(function (r) { toast(r.error ? r.error.message : 'Cloud data deleted.'); });
    }
  }
  else if (act === 'testalarm') { ring({ id: 'test', name: 'Test alarm', points: 0 }); }
  else if (act === 'notify') {
    try { Notification.requestPermission().then(function (p) { toast(p === 'granted' ? 'Notifications allowed.' : 'Notifications are off.'); }); } catch (e) { toast('This browser has no notifications.'); }
  }
  else if (act === 'addgoal') goalSheet(null, el.dataset.h);
  else if (act === 'addreward') rewardSheet();
  else if (act === 'gmenu') goalMenu(id);
  else if (act === 'rmenu') rewardMenu(id);
  else if (act === 'done') complete(id);
  else if (act === 'redeem') redeem(id);
  else if (act === 'jsave') {
    var txt = $('#jt').value.trim();
    if (!txt && !jPhoto) { toast('Write something or add a photo first.'); return; }
    data.activities.unshift({ id: newId(), ts: Date.now(), type: 'note', title: 'Journal', delta: 0, note: txt, mood: jMood, photo: jPhoto });
    jText = ''; jMood = null; jPhoto = null; commit();
  }
  else if (act === 'jdel') { if (confirm('Delete this entry?')) { data.activities = data.activities.filter(function (a) { return a.id !== id; }); commit(); } }
  else if (act === 'pin') { setPin(); render(); }
  else if (act === 'pinoff') { if (checkPin()) { set.pin = null; saveSet(); render(); } }
  else if (act === 'child') { if (!set.pin && !setPin()) return; set.child = true; saveSet(); render(); }
  else if (act === 'parent') { if (checkPin()) { set.child = false; saveSet(); render(); } }
  else if (act === 'samples') { samples(); commit(); toast('Samples added.'); }
  else if (act === 'erase') {
    if (confirm('Erase all goals, rewards, points and journal on this device?')) { data = { goals: [], rewards: [], activities: [], modifiedAt: 0 }; commit(); }
  }
  else if (act === 'export') {
    var blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'merit-backup.json'; a.click();
  }
});
document.addEventListener('keydown', function (e) {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.act === 'toggle') { e.preventDefault(); e.target.click(); }
});
document.addEventListener('change', function (e) {
  var t = e.target;
  if (t.id === 'ss') { set.sound = +t.value; saveSet(); }
  else if (t.id === 'sd') { set.dark = t.checked; saveSet(); render(); }
  else if (t.id === 'jp' && t.files[0]) { jText = $('#jt').value; readPhoto(t.files[0], function (u) { jPhoto = u; render(); }); }
  else if (t.id === 'imp' && t.files[0]) {
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var d = JSON.parse(fr.result);
        if (!d || !Array.isArray(d.goals)) throw new Error('bad');
        data = { goals: d.goals || [], rewards: d.rewards || [], activities: d.activities || [], modifiedAt: 0 };
        commit(); toast('Backup restored.');
      } catch (err) { toast('That file is not a Merit backup.'); }
    };
    fr.readAsText(t.files[0]);
  }
});
document.addEventListener('input', function (e) { if (e.target.id === 'sn') { set.name = e.target.value.trim(); save(SET, set); } });
document.addEventListener('visibilitychange', function () { if (!document.hidden) { rollOver(); render(); syncNow(true); checkAlarms(); } });

function samples() {
  var now = Date.now();
  function g(name, ic, h, a, p) { return { id: newId(), name: name, icon: ic, details: '', kind: 'repeat', horizon: h, area: a, points: p, alarmTime: null, days: [], createdAt: now, status: 'pending', markedAt: null }; }
  function r(name, ic, cat, cost) { return { id: newId(), name: name, icon: ic, category: cat, cost: cost, stock: -1, link: '', timesRedeemed: 0, createdAt: now }; }
  data.goals = data.goals.concat([
    g('Make the bed', 'clean', 'daily', 'home', 5), g('Read 20 minutes', 'book', 'daily', 'mind', 10),
    g('Drink 8 glasses of water', 'water', 'daily', 'health', 10), g('Morning workout', 'fitness', 'daily', 'health', 15),
    g('Call family', 'heart', 'weekly', 'relationships', 25), g('Save a little every week', 'money', 'monthly', 'money', 30), g('Finish an online course', 'study', 'yearly', 'mind', 200),
    g('Own a home', 'heart', 'decade', 'home', 1000)
  ]);
  data.rewards = data.rewards.concat([r('Ice cream', 'icecream', 'food', 40), r('Movie night', 'movie', 'activity', 120), r('New game', 'game', 'thing', 400)]);
}

applyTheme(); rollOver(); render(); initCloud(); checkAlarms();
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
})();

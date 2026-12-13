'use strict';
/* Home Workout – Etappe 1: Geräteprofil, Generator, Plan-Editor, Timer, Verlauf, Export/Import.
   Reines JavaScript, keine Build-Schritte. Daten liegen im localStorage dieses Browsers. */

// ---------------------------------------------------------------- Helfer
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fmtMin = s => Math.max(1, Math.round(s / 60)) + ' Min';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
const FOCUS_NAME = Object.fromEntries(FOCUS.map(f => [f.id, f.name]));
// Feste Basiswerte; die Intensität ergibt sich aus der gewählten Dauer (mehr Zeit = mehr Sätze und Übungen)
const BASE = { work: 40, rest: 20, sets: 3 };

// ---------------------------------------------------------------- Speicher
const KEY = 'homeworkout.v1';
const defaults = () => ({
  version: 1,
  equipment: {},
  favorites: [],
  kettlebells: [],
  sessions: [],
  history: [],
  draft: null,
  gen: { duration: 30, focus: 'ganzkoerper', layout: 'circuit', manual: false, sets: 3, work: 40, rest: 20, onlyChecked: false, onlyFav: false, skip: {} },
  settings: { sound: true, vibrate: true },
});
function load() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') {
      Object.assign(d, s);
      d.gen = Object.assign(defaults().gen, s.gen);
      delete d.gen.intensity; // frühere Version kannte eine Intensitätsauswahl
      d.settings = Object.assign(defaults().settings, s.settings);
    }
    migrateEquipment(d.equipment);
    d.favorites = Array.isArray(d.favorites) ? [...new Set(d.favorites.filter(id => EX[id]))] : [];
    d.kettlebells = Array.isArray(d.kettlebells) ? d.kettlebells.filter(r => r && r.n > 0).map(r => ({ kg: Number(r.kg) || 0, n: clamp(Math.floor(r.n) || 1, 1, 10) })) : [];
    // Blöcke mit nicht mehr vorhandenen Übungen entfernen (z. B. gestrichene Geräte)
    const clean = pl => {
      // Blöcke mit unbekannter Übung entfernen; Reste früherer Versionen (Zusatzabschnitte, Phasenfeld) bereinigen
      if (pl && Array.isArray(pl.blocks)) pl.blocks = pl.blocks.filter(b => EX[b.exId] && (!b.phase || b.phase === 'main')).map(b => { delete b.phase; return b; });
      if (pl && !FOCUS_NAME[pl.focus]) pl.focus = 'ganzkoerper'; // z. B. nicht mehr vorhandener Schwerpunkt
      return pl;
    };
    if (!FOCUS_NAME[d.gen.focus]) d.gen.focus = 'ganzkoerper';
    delete d.gen.warmup;
    if (d.draft) clean(d.draft);
    d.sessions = Array.isArray(d.sessions) ? d.sessions.map(clean) : [];
  } catch (e) { /* defekte Daten ignorieren */ }
  return d;
}
let state = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { toast('Speichern im Browser nicht möglich. Bitte Export nutzen.'); }
}

const kbTotal = () => state.kettlebells.reduce((a, r) => a + r.n, 0);
function kbOk(e) {
  if (!e.equip.includes('kettlebell')) return true;
  const need = e.kb || 1;
  if (!state.kettlebells.length) return need === 1; // Gewichte nicht erfasst: genau eine Kettlebell angenommen
  return need === 1 ? kbTotal() >= 1 : state.kettlebells.some(r => r.n >= 2);
}
const haveEquip = e => e.equip.every(reqOk) && kbOk(e);
// Geräte, die für die aktuelle Planung ausgewählt sind (Profil minus abgewählte)
const planEquip = id => state.equipment[id] && !(state.gen.skip || {})[id];
const reqOkPlan = q => q.split('|').some(planEquip);
const equipMatch = (e, id) => !id || (id === 'koerper' ? !e.equip.length : e.equip.some(t => t.split('|').includes(id)));
const equipSelect = (cur, attr) => `<select class="txt" ${attr} aria-label="Nach Gerät filtern"><option value="">Alle Geräte</option><option value="koerper" ${cur === 'koerper' ? 'selected' : ''}>Nur Körpergewicht</option>${EQUIPMENT.map(q => `<option value="${q.id}" ${cur === q.id ? 'selected' : ''}>${esc(q.name)}</option>`).join('')}</select>`;
const isFav = id => state.favorites.includes(id);
const usable = e => haveEquip(e) && e.equip.every(reqOkPlan) && (!state.gen.onlyChecked || e.geprueft) && (!state.gen.onlyFav || isFav(e.id));
const kbWeights = need => [...new Set(state.kettlebells.filter(r => r.kg > 0 && r.n >= need).map(r => r.kg))].sort((a, b) => a - b);
function pickKg(e) {
  if (!e.equip.includes('kettlebell')) return null;
  const w = kbWeights(e.kb || 1);
  if (!w.length) return null;
  return w[e.load === 'h' ? w.length - 1 : e.load === 'l' ? 0 : Math.floor((w.length - 1) / 2)];
}
const focusNames = e => e.focus.map(f => FOCUS_NAME[f]).join(', ');
const kgLabel = (kg, e) => (kg && e && e.equip.includes('kettlebell')) ? (e.kb === 2 ? '2 × ' : '') + kg + ' kg' : '';
// Geräte-Anforderung: 'a|b' bedeutet „a oder b“
const equipName = id => id.split('|').map(q => (EQUIPMENT.find(e => e.id === q) || { name: q }).name).join(' oder ');
const reqOk = q => q.split('|').some(x => state.equipment[x]);
// Frühere Version kannte nur „theraband“: beide neuen Bänder übernehmen (Auswahl kann im Profil angepasst werden)
function migrateEquipment(eq) {
  if (eq && eq.theraband) { eq.loopband = true; eq.deuserband = true; }
  if (eq) { delete eq.theraband; delete eq.matte; } // Yogamatte ist kein Gerät mehr
  return eq;
}

// ---------------------------------------------------------------- Generator
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const GANZ = ['oberkoerper', 'unterkoerper', 'core'];
const matchFocus = (e, f) => f === 'ganzkoerper' ? e.focus.some(x => GANZ.includes(x)) : e.focus.includes(f);

function pickBalanced(pool, n, focus) {
  const byRegion = ['ganzkoerper', 'push', 'pull'].includes(focus); // Körperregionen ausbalancieren
  const keyOf = byRegion ? (e => e.focus[0]) : (e => e.muscles[0]);
  const groups = new Map();
  pool.map(e => ({ e, s: Math.random() }))
    .sort((a, b) => b.s - a.s)
    .forEach(({ e }) => { const k = keyOf(e); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); });
  let keys = [...groups.keys()];
  if (byRegion) {
    const pref = ['unterkoerper', 'oberkoerper', 'core'];
    keys = pref.filter(k => groups.has(k)).concat(keys.filter(k => !pref.includes(k)));
  } else shuffle(keys);
  const out = [], usedG = new Set();
  while (out.length < n && keys.length) {
    for (const k of keys.slice()) {
      if (out.length >= n) break;
      const list = groups.get(k);
      const i = list.findIndex(e => !usedG.has(e.g));
      if (i < 0) { keys.splice(keys.indexOf(k), 1); continue; }
      const [e] = list.splice(i, 1);
      usedG.add(e.g); out.push(e);
      if (!list.length) keys.splice(keys.indexOf(k), 1);
    }
  }
  return out;
}

// Standardwerte für Sätze, Arbeit und Pause je Schwerpunkt (oder eigene Werte)
function paceFor(o) {
  if (o.manual) return { sets: o.sets, work: o.work, rest: o.rest };
  if (o.focus === 'mobility') return { sets: 1, work: 45, rest: 10 };
  if (o.focus === 'pilates') return { sets: 1, work: 50, rest: 10 };
  return { sets: BASE.sets, work: BASE.work, rest: BASE.rest };
}

function generate(o) {
  const mob = o.focus === 'mobility', pil = o.focus === 'pilates', flow = mob || pil;
  const { work, rest, sets: baseSets } = paceFor(o);
  const maxSets = o.manual ? baseSets : flow ? 2 : 6;
  const total = o.duration * 60;
  const mainSec = total;

  const pool = EXERCISES.filter(e => usable(e) && matchFocus(e, o.focus));
  const cand = pool;
  if (!cand.length) return null;

  let n = Math.round(mainSec / (baseSets * (work + rest)));
  const grow = o.duration > 45 ? 4 : o.duration > 30 ? 2 : 0; // längere Einheiten dürfen mehr Übungen enthalten
  n = clamp(n, 2, flow ? 16 : o.manual ? 14 : (o.layout === 'circuit' ? 8 : 10) + grow);
  n = Math.min(n, cand.length);
  const picked = pickBalanced(cand, n, o.focus);
  if (pil) picked.sort((a, b) => a.ord - b.ord); // klassische Pilates-Reihenfolge
  const sets = o.manual ? baseSets : clamp(Math.round((mainSec + rest) / (picked.length * (work + rest))), 1, maxSets);
  const blocks = picked.map(e => ({ exId: e.id, sets, work, rest, kg: pickKg(e) }));
  return {
    title: `${FOCUS_NAME[o.focus]} · ${o.duration} Min`,
    focus: o.focus, layout: o.layout, blocks, created: new Date().toISOString(),
  };
}

function rerollBlock(plan, idx) {
  const b = plan.blocks[idx], taken = new Set(plan.blocks.map(x => x.exId));
  const pool = EXERCISES.filter(e => usable(e) && matchFocus(e, plan.focus) && !taken.has(e.id));
  if (!pool.length) return false;
  const ne = pool[Math.floor(Math.random() * pool.length)];
  b.exId = ne.id; b.kg = pickKg(ne);
  return true;
}

// ---------------------------------------------------------------- Ablauf aus Plan
// Geschätzte Dauer einer Wiederholungs-Übung (nur für Gesamtzeit und Fortschrittsanzeige): ca. 3 s je Wiederholung, bei Seiten doppelt
const repSeconds = (reps, e) => Math.max(5, Math.round((reps || 10) * 3 * (e && e.side ? 2 : 1)));
const isReps = b => b.mode === 'reps';
function buildSteps(plan, withPrep = true) {
  const seqAll = [];
  const blocks = plan.blocks.filter(b => EX[b.exId]);
  if (blocks.length) {
    if (plan.layout === 'circuit') {
      const maxS = Math.max(...blocks.map(b => b.sets));
      for (let r = 1; r <= maxS; r++) blocks.forEach(b => { if (b.sets >= r) seqAll.push({ b, set: r, circuit: true }); });
    } else blocks.forEach(b => { for (let s = 1; s <= b.sets; s++) seqAll.push({ b, set: s, circuit: false }); });
  }
  const work = seqAll.map((q, i) => {
    const e = EX[q.b.exId], byReps = q.b.mode === 'reps';
    return {
      kind: 'work', exId: e.id, name: e.name, desc: e.desc, seconds: byReps ? repSeconds(q.b.reps, e) : q.b.work, rest: q.b.rest,
      manual: byReps, reps: byReps ? (q.b.reps || 10) : 0,
      side: e.side, hintReps: e.reps, kgText: kgLabel(q.b.kg, e), setNo: q.set, setOf: q.b.sets, circuit: q.circuit, n: i + 1, nTotal: seqAll.length,
    };
  });
  const out = [];
  if (withPrep && work.length) out.push({ kind: 'prep', seconds: 10, next: work[0] });
  work.forEach((s, i) => {
    out.push(s);
    const nx = work[i + 1];
    if (nx && s.rest > 0) out.push({ kind: 'rest', seconds: s.rest, next: nx });
  });
  return out;
}
const planSeconds = plan => buildSteps(plan, false).reduce((a, s) => a + s.seconds, 0);

// ---------------------------------------------------------------- Toast, Dialog
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
}
const dlg = () => $('#dlg');
function openDialog(html) { const d = dlg(); d.innerHTML = html; if (!d.open) d.showModal(); }
function closeDialog() { const d = dlg(); if (d.open) d.close(); }

// Einheitliche Icons (Linien-Stil)
const ICONS = {
  play: '<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>',
  pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>',
  back: '<path d="M6 5v14"/><path d="M19 5L9 12l10 7z" fill="currentColor"/>',
  skip: '<path d="M18 5v14"/><path d="M5 5l10 7-10 7z" fill="currentColor"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  down: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
  swap: '<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 014-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 01-4 4H3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  star: '<path d="M12 2.5l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3-6.2 3.3 1.2-6.8-5-4.9 6.9-1z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

// Eigener Bestätigungsdialog statt confirm()
const C = { cb: null, resume: false };
function askConfirm({ title, text = '', ok = 'OK', cancel = 'Abbrechen', danger = false, onOk, resume = false }) {
  C.cb = onOk; C.resume = resume;
  openDialog(`<form method="dialog" class="dlg-in"><h3>${esc(title)}</h3>${text ? `<p class="muted">${esc(text)}</p>` : ''}
    <div class="row"><button type="button" class="btn ${danger ? 'danger-fill' : 'primary'}" data-act="cfmYes">${esc(ok)}</button><button class="btn" value="c" autofocus>${esc(cancel)}</button></div></form>`);
}

// ---------------------------------------------------------------- Ansichten
const ui = { exFocus: '', exAvail: true, exQ: '', exChecked: '', adv: false, edit: false, exFav: false, exEq: '', openBlk: null, allOpen: false };
const TABS = ['plan', 'sessions', 'history', 'exercises', 'profile'];
const tab = () => { const h = location.hash.slice(1); return TABS.includes(h) ? h : 'plan'; };

function seg(items, current, key) {
  return `<div class="seg">${items.map(([v, label]) => `<button type="button" class="${v === current ? 'on' : ''}" data-act="gen" data-k="${key}" data-v="${v}">${esc(label)}</button>`).join('')}</div>`;
}

function advSummary() {
  const g = state.gen, own = EQUIPMENT.filter(q => state.equipment[q.id]);
  return [own.length ? `${own.filter(q => planEquip(q.id)).length} von ${own.length} Geräten` : 'nur Körpergewicht', g.layout === 'circuit' ? 'Zirkel' : 'Satzweise',
    g.manual ? `${g.sets} × ${g.work} s / ${g.rest} s` : 'Zeiten automatisch', [g.onlyChecked ? 'nur geprüfte' : '', g.onlyFav ? 'nur Favoriten' : ''].filter(Boolean).join(' + ') || 'alle Übungen'].join(' · ');
}
function viewSettings() {
  const g = state.gen, pace = paceFor(g), d = state.draft;
  const own = EQUIPMENT.filter(q => state.equipment[q.id]);
  const adv = `<div class="field"><span>Geräte für diese Einheit</span>
      <div class="seg wrap"><button type="button" class="on" disabled>Körpergewicht</button>${own.map(q => `<button type="button" class="${planEquip(q.id) ? 'on' : ''}" data-act="genEq" data-id="${q.id}" aria-pressed="${planEquip(q.id) ? 'true' : 'false'}">${planEquip(q.id) ? '✓ ' : ''}${esc(q.name)}</button>`).join('')}</div>
      <p class="muted small">${own.length ? 'Antippen zum Ein- oder Ausschließen. ' : 'Noch keine Geräte im Profil. '}<a href="#profile">Geräte im Profil verwalten</a></p></div>
    <div class="field"><span>Ablauf</span>${seg([['circuit', 'Zirkel (Runden)'], ['sets', 'Satzweise']], g.layout, 'layout')}</div>
    <div class="field"><span>Sätze, Arbeit, Pause</span>${seg([['0', 'Automatisch'], ['1', 'Eigene Werte']], g.manual ? '1' : '0', 'manual')}
      ${g.manual ? `<div class="stps">${stepperA('Sätze', g.sets, 'genv', 'sets')}${stepperA('Arbeit', g.work + ' s', 'genv', 'work')}${stepperA('Pause', g.rest + ' s', 'genv', 'rest')}</div>`
        : `<p class="muted small">Automatisch: ${pace.sets} × ${pace.work} s, Pause ${pace.rest} s (Sätze werden an die Dauer angepasst)</p>`}
      <p class="muted small">Einzelne Übungen kannst du danach im Plan weiterhin fein einstellen.</p></div>
    <div class="field"><span>Übungen</span>${seg([['0', 'Alle'], ['1', 'Nur geprüfte']], g.onlyChecked ? '1' : '0', 'onlyChecked')}
      <div style="margin-top:.5rem">${seg([['0', 'Alle'], ['1', '★ Nur Favoriten']], g.onlyFav ? '1' : '0', 'onlyFav')}</div>${g.onlyFav && !state.favorites.length ? '<p class="muted small">Noch keine Favoriten. Markiere Übungen unter „Übungen“ mit dem Stern.</p>' : ''}</div>`;
  return `
  <section class="card">
    <div class="set-h"><h2>${d ? 'Neue Einheit planen' : 'Neue Einheit'}</h2>${d ? '<button type="button" class="btn small" data-act="backDraft">Zurück zur Einheit</button>' : ''}</div>
    <div class="field"><span>Dauer: <b id="durOut">${g.duration} Min</b></span>
      <input type="range" min="10" max="60" step="5" value="${g.duration}" data-bind="gen.duration" aria-label="Dauer in Minuten"></div>
    <div class="field"><span>Schwerpunkt</span><div class="seg wrap">${FOCUS.map(f => `<button type="button" class="${f.id === g.focus ? 'on' : ''}" aria-pressed="${f.id === g.focus}" data-act="gen" data-k="focus" data-v="${f.id}">${esc(f.name)}</button>`).join('')}</div></div>
    <div class="adv"><button type="button" class="adv-h" data-act="adv" aria-expanded="${ui.adv}"><span><b>Weitere Einstellungen</b><small class="muted">${esc(advSummary())}</small></span>${ic('chev', ui.adv ? 'flip' : '')}</button>
      ${ui.adv ? `<div class="adv-b">${adv}</div>` : ''}</div>
  </section>`;
}
function viewSettingsCompact() {
  const g = state.gen;
  return `<section class="card set-sum"><div><b>${g.duration} Min · ${esc(FOCUS_NAME[g.focus])}</b><div class="muted small">${esc(advSummary())}</div></div>
    <button type="button" class="btn small" data-act="editSet">Neu planen</button></section>`;
}
function actionBar(showDraft) {
  return showDraft
    ? `<div class="actionbar"><div class="actionbar-in"><button type="button" class="btn primary big" data-act="startDraft">${ic('play')} Starten</button><button type="button" class="btn" data-act="saveDraft">Speichern</button></div></div>`
    : `<div class="actionbar"><div class="actionbar-in"><button type="button" class="btn primary big" data-act="generate">Einheit generieren</button><button type="button" class="btn" data-act="newEmpty">Leere Einheit</button></div></div>`;
}
function viewPlan() {
  const d = state.draft, showDraft = d && !ui.edit;
  return (showDraft ? viewSettingsCompact() + viewDraft(d) : viewSettings()) + actionBar(showDraft);
}

const favBtn = (id, label = false) => `<button type="button" class="fav ${isFav(id) ? 'on' : ''}" data-act="fav" data-id="${id}" aria-pressed="${isFav(id)}" aria-label="${isFav(id) ? 'Favorit entfernen' : 'Als Favorit markieren'}">${ic('star')}${label ? '<span>' + (isFav(id) ? 'Favorit' : 'Favorisieren') + '</span>' : ''}</button>`;
function stepper(label, val, field, i) {
  return `<div class="stp"><span>${label}</span><div><button type="button" data-act="blk" data-op="${field}-" data-i="${i}" aria-label="${label} verringern">−</button><b>${val}</b><button type="button" data-act="blk" data-op="${field}+" data-i="${i}" aria-label="${label} erhöhen">+</button></div></div>`;
}
function stepperA(label, val, act, field) {
  return `<div class="stp"><span>${label}</span><div><button type="button" data-act="${act}" data-op="${field}-" aria-label="${label} verringern">−</button><b>${val}</b><button type="button" data-act="${act}" data-op="${field}+" aria-label="${label} erhöhen">+</button></div></div>`;
}
function modeOf(arr) { const c = {}; arr.forEach(v => { c[v] = (c[v] || 0) + 1; }); return Number(Object.entries(c).sort((x, y) => y[1] - x[1])[0][0]); }
function blockCard(b, i, n, mode) {
  const e = EX[b.exId];
  if (!e) return '';
  const open = ui.openBlk === b.exId;
  const meta = [e.muscles.join(', ')].concat(e.equip.map(equipName)).join(' · ');
  const ws = e.equip.includes('kettlebell') ? kbWeights(e.kb || 1) : [];
  const opts = [...new Set(ws.concat(b.kg && !ws.includes(b.kg) ? [b.kg] : []))].sort((a, c) => a - c);
  const kbSel = opts.length ? `<label class="kbsel small">Kettlebell ${e.kb === 2 ? '(je) ' : ''}<select data-kg data-i="${i}">${opts.map(w => `<option value="${w}" ${w === b.kg ? 'selected' : ''}>${w} kg</option>`).join('')}</select></label>` : '';
  const byReps = isReps(b);
  const dev = mode && (b.sets !== mode.sets || b.rest !== mode.rest || (!byReps && b.work !== mode.work));
  const kg = kgLabel(b.kg, e);
  const act = (op, icon, label, cls = '', dis = false) => `<button type="button" class="${cls}" data-act="blk" data-op="${op}" data-i="${i}" ${dis ? 'disabled' : ''}>${ic(icon)}<span>${label}</span></button>`;
  return `<article class="blk ${open ? 'open' : ''}">
    <button type="button" class="blk-h" data-act="blkToggle" data-id="${b.exId}" aria-expanded="${open}">
      <span class="blk-t"><strong>${esc(e.name)}</strong>${e.side ? ' <span class="tag">pro Seite</span>' : ''}${dev ? ' <span class="tag off">angepasst</span>' : ''}
        <span class="blk-s">${b.sets} × ${byReps ? (b.reps || 10) + ' Wdh.' : b.work + ' s'} · Pause ${b.rest} s${kg ? ' · ' + esc(kg) : ''}</span></span>${ic('chev', open ? 'flip' : '')}</button>
    ${open ? `<div class="blk-b"><div class="blk-meta"><p class="muted small">${esc(meta)}</p>${favBtn(e.id)}</div>
      <div class="modeseg seg" role="group" aria-label="Belastung"><button type="button" class="${byReps ? '' : 'on'}" aria-pressed="${!byReps}" data-act="blk" data-op="mode-time" data-i="${i}">Dauer (Sekunden)</button><button type="button" class="${byReps ? 'on' : ''}" aria-pressed="${byReps}" data-act="blk" data-op="mode-reps" data-i="${i}">Wiederholungen</button></div>
      <div class="stps">${stepper('Sätze', b.sets, 'sets', i)}${byReps ? stepper('Wiederholungen' + (e.side ? ' je Seite' : ''), b.reps || 10, 'reps', i) : stepper('Arbeit', b.work + ' s', 'work', i)}${stepper('Pause', b.rest + ' s', 'rest', i)}</div>
      ${kbSel}
      <div class="blk-acts">${act('up', 'up', 'Hoch', '', i === 0)}${act('down', 'down', 'Runter', '', i === n - 1)}${act('reroll', 'swap', 'Tauschen')}${act('del', 'trash', 'Entfernen', 'del')}</div></div>` : ''}
  </article>`;
}
function viewDraft(p) {
  const secs = planSeconds(p), nEx = p.blocks.length;
  const mains = p.blocks;
  const gv = k => { const src = k === 'work' ? mains.filter(b => !isReps(b)) : mains; const vs = [...new Set(src.map(b => b[k]))]; return vs.length === 1 ? vs[0] : '–'; };
  const mode = mains.length ? { sets: modeOf(mains.map(b => b.sets)), work: modeOf((mains.filter(b => !isReps(b)).length ? mains.filter(b => !isReps(b)) : mains).map(b => b.work)), rest: modeOf(mains.map(b => b.rest)) } : null;
  const sum = ['sets', 'work', 'rest'].every(k => gv(k) !== '–') ? `${gv('sets')} × ${gv('work')} s · Pause ${gv('rest')} s` : 'unterschiedlich eingestellt';
  const allBar = mains.length ? `<div class="allbar"><div class="allbar-h"><span class="small"><b>Alle Übungen:</b> ${sum}</span><button type="button" class="btn small" data-act="allToggle" aria-expanded="${ui.allOpen}">${ui.allOpen ? 'Fertig' : 'Ändern'}</button></div>${ui.allOpen ? `<div class="stps">${stepperA('Sätze', gv('sets'), 'allv', 'sets')}${stepperA('Arbeit', gv('work') + (gv('work') === '–' ? '' : ' s'), 'allv', 'work')}${stepperA('Pause', gv('rest') + (gv('rest') === '–' ? '' : ' s'), 'allv', 'rest')}</div>` : ''}</div>` : '';
  const sections = `<div class="plan-list"><div class="plan-list-h"><h3>Übungen</h3><button type="button" class="btn small" data-act="addEx">+ Übung</button></div>
    ${p.blocks.length ? p.blocks.map((b, i) => blockCard(b, i, p.blocks.length, mode)).join('') : '<p class="muted small">Noch keine Übungen. Füge welche hinzu.</p>'}</div>`;
  return `<section class="card">
    <label class="field"><span>Name der Einheit</span><input type="text" class="txt" value="${esc(p.title)}" data-plantitle maxlength="80"></label>
    <p class="summary"><b>≈ ${fmtMin(secs)}</b> · ${nEx} Übungen · ${p.layout === 'circuit' ? 'Zirkel' : 'Satzweise'}${p.sid ? ' · gespeichert' : ''}</p>
    ${allBar}
    <div class="row"><button type="button" class="btn ghost small danger" data-act="discardDraft">Einheit verwerfen</button></div>
  </section>${sections}`;
}

function viewSessions() {
  if (!state.sessions.length) return `<section class="card"><h2>Meine Vorlagen</h2><p class="muted">Noch nichts gespeichert. Generiere unter „Planen“ eine Einheit und speichere sie, dann erscheint sie hier zum erneuten Starten.</p></section>`;
  return `<section class="card"><h2>Meine Vorlagen</h2>${state.sessions.map(s => `
    <article class="item">
      <div><strong>${esc(s.title)}</strong>
        <div class="muted small">${FOCUS_NAME[s.focus] || ''} · ≈ ${fmtMin(planSeconds(s))} · ${s.blocks.length} Übungen</div></div>
      <div class="row tight">
        <button class="btn primary small" data-act="sessStart" data-id="${s.id}">${ic('play')} Start</button>
        <button class="btn small" data-act="sessEdit" data-id="${s.id}">Bearbeiten</button>
        <button class="btn small" data-act="sessDup" data-id="${s.id}">Kopie</button>
        <button class="btn small danger" data-act="sessDel" data-id="${s.id}">Löschen</button>
      </div></article>`).join('')}</section>`;
}

const fmtDate = iso => new Date(iso).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
function weekStart(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
const RPE = ['', 'Sehr leicht', 'Leicht', 'Passend', 'Hart', 'Sehr hart'];
function viewHistory() {
  const h = state.history.slice().sort((a, b) => b.date.localeCompare(a.date));
  const totalMin = Math.round(h.reduce((a, x) => a + x.actualSec, 0) / 60);
  const w0 = weekStart(new Date());
  const weeks = [];
  for (let i = 7; i >= 0; i--) { const s = new Date(w0); s.setDate(s.getDate() - i * 7); weeks.push({ s, n: 0 }); }
  h.forEach(x => { const s = weekStart(x.date).getTime(); const w = weeks.find(w => w.s.getTime() === s); if (w) w.n++; });
  const max = Math.max(1, ...weeks.map(w => w.n));
  const thisWeek = weeks[weeks.length - 1].n;
  return `<section class="card"><h2>Fortschritt</h2>
    <div class="stats"><div><b>${h.length}</b><span>Einheiten</span></div><div><b>${thisWeek}</b><span>diese Woche</span></div><div><b>${totalMin}</b><span>Minuten gesamt</span></div></div>
    <div class="bars" aria-label="Einheiten pro Woche, letzte 8 Wochen">${weeks.map(w => `<div class="bar"><i style="height:${Math.round(w.n / max * 100)}%"></i><em>${w.n || ''}</em><span>${w.s.getDate()}.${w.s.getMonth() + 1}.</span></div>`).join('')}</div>
    <p class="muted small center">Einheiten pro Woche (Wochenbeginn Montag)</p></section>
    <section class="card"><h2>Verlauf</h2>${h.length ? h.map(x => `<article class="item">
      <div><strong>${esc(x.title)}</strong>${x.completed ? '' : ' <span class="tag">vorzeitig beendet</span>'}
        <div class="muted small">${fmtDate(x.date)} · ${fmtTime(x.actualSec)} min${x.rpe ? ' · ' + RPE[x.rpe] : ''}</div>
        ${x.exercises && x.exercises.length ? `<div class="small">${esc(x.exercises.join(', '))}</div>` : ''}
        ${x.note ? `<div class="small note">„${esc(x.note)}“</div>` : ''}</div>
      <button class="btn small danger" data-act="histDel" data-id="${x.id}">Löschen</button></article>`).join('') : '<p class="muted">Noch keine Einheiten durchgeführt.</p>'}</section>`;
}

function exerciseListHtml() {
  const q = ui.exQ.trim().toLowerCase();
  const list = EXERCISES.filter(e => (!ui.exFocus || e.focus.includes(ui.exFocus)) && (!ui.exAvail || haveEquip(e)) && (!ui.exFav || isFav(e.id)) && equipMatch(e, ui.exEq) && (!ui.exChecked || (ui.exChecked === 'ja') === e.geprueft) && (!q || (e.name + ' ' + e.muscles.join(' ')).toLowerCase().includes(q)));
  const info = `<p class="muted small">${list.length} angezeigt · ${EXERCISES.filter(e => e.geprueft).length} von ${EXERCISES.length} Übungen geprüft · <span id="favCount">${state.favorites.length}</span> Favoriten</p>`;
  if (!list.length) return info + '<p class="muted">Keine Übungen gefunden.</p>';
  return info + list.map(e => `<details class="ex ${haveEquip(e) ? '' : 'na'}"><summary>${favBtn(e.id)}<strong>${esc(e.name)}</strong> ${e.geprueft ? '<span class="tag">geprüft</span>' : '<span class="tag off">ungeprüft</span>'} <span class="muted small">${focusNames(e)}${e.equip.length ? ' · ' + e.equip.map(equipName).join(', ') + (e.kb === 2 ? ' (2 Stück)' : '') : ' · Körpergewicht'}</span></summary>
    <p>${esc(e.desc)}</p><p class="muted small">Muskeln: ${esc(e.muscles.join(', '))} · Stufe ${e.level}/3${e.side ? ' · einseitig' : ''}${haveEquip(e) ? '' : ' · Gerät fehlt'}</p></details>`).join('');
}
function viewExercises() {
  return `<section class="card"><h2>Übungen (${EXERCISES.length})</h2>
    <div class="row tight"><input type="search" class="txt" placeholder="Suchen…" value="${esc(ui.exQ)}" data-ui="exQ">
      <select class="txt" data-ui="exFocus"><option value="">Alle Bereiche</option>${FOCUS.filter(f => f.id !== 'ganzkoerper').map(f => `<option value="${f.id}" ${ui.exFocus === f.id ? 'selected' : ''}>${f.name}</option>`).join('')}</select></div>
    <div class="row tight">${equipSelect(ui.exEq, 'data-ui="exEq"')}<select class="txt" data-ui="exChecked"><option value="">Geprüft: alle</option><option value="ja" ${ui.exChecked === 'ja' ? 'selected' : ''}>Nur geprüfte</option><option value="nein" ${ui.exChecked === 'nein' ? 'selected' : ''}>Nur ungeprüfte</option></select></div>
    <label class="check"><input type="checkbox" data-ui="exFav" ${ui.exFav ? 'checked' : ''}> ★ Nur Favoriten</label>
    <label class="check"><input type="checkbox" data-ui="exAvail" ${ui.exAvail ? 'checked' : ''}> Nur Übungen mit meinen Geräten</label>
    <div id="exList">${exerciseListHtml()}</div></section>`;
}

function kbBox() {
  const rows = state.kettlebells.map((r, i) => `<div class="kbrow"><label>Gewicht (kg)<input type="number" class="txt" inputmode="decimal" min="1" max="100" step="0.5" value="${r.kg || ''}" data-kb="kg" data-i="${i}"></label><label>Anzahl<input type="number" class="txt" inputmode="numeric" min="1" max="10" step="1" value="${r.n}" data-kb="n" data-i="${i}"></label><button type="button" class="btn small danger" data-act="kbDel" data-i="${i}" aria-label="Entfernen">✕</button></div>`).join('');
  return `<div class="kbbox"><h3>Meine Kettlebells (<span id="kbCount">${kbTotal()}</span> Stück)</h3>${rows || '<p class="muted small">Noch keine Gewichte eingetragen: Übungen mit einer Kettlebell bleiben verfügbar, Gewichte werden aber nicht vorgeschlagen.</p>'}
    <button type="button" class="btn small" data-act="kbAdd">+ Gewicht hinzufügen</button>
    <p class="muted small">Beispiel: 12 kg × 2 und 16 kg × 1. Übungen mit zwei Kettlebells erscheinen nur, wenn du mindestens zwei gleich schwere hast. Pro Übung wird ein passendes Gewicht vorgeschlagen (änderbar im Plan).</p></div>`;
}
function viewProfile() {
  const s = state.settings;
  return `<section class="card"><h2>Meine Geräte</h2>
    <p class="muted small">Körpergewicht-Übungen sind immer verfügbar. Die Auswahl wird gespeichert und bei der Planung berücksichtigt.</p>
    <div class="equip">${EQUIPMENT.map(q => `<label class="eq ${state.equipment[q.id] ? 'on' : ''}"><input type="checkbox" data-equip="${q.id}" ${state.equipment[q.id] ? 'checked' : ''}><span>${esc(q.name)}</span></label>`).join('')}</div>
    ${state.equipment.kettlebell ? kbBox() : ''}</section>
  <section class="card"><h2>Timer</h2>
    <label class="check"><input type="checkbox" data-set="sound" ${s.sound ? 'checked' : ''}> Signaltöne</label>
    <label class="check"><input type="checkbox" data-set="vibrate" ${s.vibrate ? 'checked' : ''}> Vibration (nur auf unterstützten Geräten)</label></section>
  <section class="card"><h2>Daten sichern und übertragen</h2>
    <p class="muted small">Alle Daten (Geräte, Favoriten, Vorlagen, Verlauf) liegen nur in diesem Browser. Mit Export und Import überträgst du sie zwischen Laptop und Smartphone und erstellst Backups.</p>
    <div class="row"><button class="btn primary" data-act="export">Export (JSON)</button>
      <button class="btn" data-act="importPick">Import…</button>
      <input type="file" id="importFile" accept="application/json,.json" hidden>
      <button class="btn danger" data-act="reset">Alles löschen</button></div></section>`;
}

function render() {
  const t = tab();
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.tab === t));
  const v = { plan: viewPlan, sessions: viewSessions, history: viewHistory, exercises: viewExercises, profile: viewProfile }[t];
  $('#view').innerHTML = v();
  document.body.classList.toggle('hasbar', !!$('.actionbar'));
}
window.addEventListener('hashchange', () => { ui.edit = false; render(); window.scrollTo(0, 0); });

// ---------------------------------------------------------------- Plan-Aktionen
function defaultsFor() {
  const c = paceFor(state.gen); return { sets: c.sets, work: c.work, rest: c.rest };
}
function blockOp(op, i) {
  const p = state.draft; if (!p) return;
  const b = p.blocks[i]; if (!b) return;
  const step = (k, d, lo, hi, st) => { b[k] = clamp(b[k] + d * st, lo, hi); };
  switch (op) {
    case 'sets-': step('sets', -1, 1, 10, 1); break;
    case 'sets+': step('sets', 1, 1, 10, 1); break;
    case 'work-': step('work', -1, 10, 180, 5); break;
    case 'work+': step('work', 1, 10, 180, 5); break;
    case 'reps-': b.reps = clamp((b.reps || 10) - 1, 1, 100); break;
    case 'reps+': b.reps = clamp((b.reps || 10) + 1, 1, 100); break;
    case 'mode-time': delete b.mode; break;
    case 'mode-reps': b.mode = 'reps'; if (!b.reps) b.reps = EX[b.exId].reps || 10; break;
    case 'rest-': step('rest', -1, 0, 120, 5); break;
    case 'rest+': step('rest', 1, 0, 120, 5); break;
    case 'del': if (ui.openBlk === b.exId) ui.openBlk = null; p.blocks.splice(i, 1); break;
    case 'reroll': if (!rerollBlock(p, i)) toast('Keine passende Alternative mit deinen Geräten.'); else ui.openBlk = p.blocks[i].exId; break;
    case 'up': case 'down': {
      const j = i + (op === 'up' ? -1 : 1);
      if (p.blocks[j]) [p.blocks[i], p.blocks[j]] = [p.blocks[j], p.blocks[i]];
      break;
    }
  }
  save(); render();
}

// Übungs-Auswahl
const P = { q: '', f: '', c: '', e: '', fav: false, sel: [] };
function pickerList() {
  const q = P.q.trim().toLowerCase();
  const list = EXERCISES.filter(e => (!P.f || e.focus.includes(P.f)) && (!P.c || (P.c === 'ja') === e.geprueft) && (!P.fav || isFav(e.id)) && equipMatch(e, P.e) && (!q || (e.name + ' ' + e.muscles.join(' ')).toLowerCase().includes(q)))
    .sort((a, b) => (haveEquip(b) - haveEquip(a)) || (isFav(b.id) - isFav(a.id)) || a.name.localeCompare(b.name, 'de'));
  const taken = new Set((state.draft ? state.draft.blocks : []).map(b => b.exId));
  return list.map(e => {
    const ok = haveEquip(e);
    const missing = e.equip.filter(x => !reqOk(x)).map(equipName).join(', ');
    const sel = P.sel.includes(e.id);
    return `<button type="button" class="pick ${sel ? 'sel' : ''}" data-act="pickEx" data-id="${e.id}" aria-pressed="${sel}" ${ok ? '' : 'disabled'}><span class="pk-box">${ic('check')}</span><span class="pk-body"><strong>${isFav(e.id) ? '★ ' : ''}${esc(e.name)}</strong>${taken.has(e.id) ? ' <span class="tag">schon enthalten</span>' : ''}${e.geprueft ? '' : ' <span class="tag off">ungeprüft</span>'}<span class="muted small">${focusNames(e)}${ok ? '' : ' · fehlt: ' + esc(missing)}</span></span></button>`;
  }).join('') || '<p class="muted">Keine Übungen gefunden.</p>';
}
function pickFoot() {
  const n = P.sel.length;
  return `<button type="button" class="btn primary big" id="pkOk" data-act="pickOk" ${n ? '' : 'disabled'}>${n ? n + (n === 1 ? ' Übung' : ' Übungen') + ' hinzufügen' : 'Übungen auswählen'}</button><button class="btn" value="x">Abbrechen</button>`;
}
function openPicker() {
  P.sel = []; P.q = ''; P.f = ''; P.e = ''; P.c = state.gen.onlyChecked ? 'ja' : ''; P.fav = !!state.gen.onlyFav;
  openDialog(`<form method="dialog" class="dlg-in"><div class="dlg-h"><h3>Übungen hinzufügen</h3><button class="btn small" value="x">Schließen</button></div>
    <div class="row tight"><input type="search" class="txt" placeholder="Suchen…" data-pk="q"><select class="txt" data-pk="f"><option value="">Alle Bereiche</option>${FOCUS.filter(f => f.id !== 'ganzkoerper').map(f => `<option value="${f.id}" ${P.f === f.id ? 'selected' : ''}>${f.name}</option>`).join('')}</select>
      ${equipSelect(P.e, 'data-pk="e"')}<select class="txt" data-pk="c"><option value="">Geprüft: alle</option><option value="ja" ${P.c === 'ja' ? 'selected' : ''}>Nur geprüfte</option><option value="nein" ${P.c === 'nein' ? 'selected' : ''}>Nur ungeprüfte</option></select></div>
    <label class="check"><input type="checkbox" data-pk="fav" ${P.fav ? 'checked' : ''}> ★ Nur Favoriten</label>
    <div id="pkList" class="pklist">${pickerList()}</div>
    <div class="pk-foot" id="pkFoot">${pickFoot()}</div></form>`);
}

// ---------------------------------------------------------------- Timer
const T = { running: false, steps: [], cum: [], i: 0, endAt: 0, remain: 0, paused: false, runStart: 0, pausedAcc: 0, pauseAt: 0, beeped: {}, half: false, iv: null, wl: null, plan: null, total: 0 };
let actx;
function beep(freq = 880, dur = 0.12, vol = 0.25) {
  if (!state.settings.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur);
  } catch (e) { /* Audio nicht verfügbar */ }
}
const buzz = p => { if (state.settings.vibrate && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* ignorieren */ } };
async function lockScreen() { try { if ('wakeLock' in navigator) T.wl = await navigator.wakeLock.request('screen'); } catch (e) { /* ignorieren */ } }
function unlockScreen() { try { if (T.wl) T.wl.release(); } catch (e) { /* ignorieren */ } T.wl = null; }

function startWorkout(plan) {
  const steps = buildSteps(plan);
  if (!steps.some(s => s.kind === 'work')) { toast('Die Einheit enthält keine Übungen.'); return; }
  Object.assign(T, { running: true, plan, steps, i: 0, pausedAcc: 0, paused: false });
  let c = 0; T.cum = steps.map(s => { const x = c; c += s.seconds; return x; }); T.total = c;
  T.runStart = Date.now();
  document.body.classList.add('noscroll');
  $('#timer').hidden = false;
  beep(660, 0.1); // Audio-Kontext per Nutzergeste aktivieren
  lockScreen();
  enterStep(0);
  clearInterval(T.iv); T.iv = setInterval(tick, 250);
}
function enterStep(i) {
  T.i = i; T.paused = false; T.beeped = {}; T.half = false;
  const s = T.steps[i];
  T.endAt = Date.now() + s.seconds * 1000;
  if (s.kind === 'work') { beep(1100, 0.35, 0.3); buzz([200]); }
  else if (s.kind === 'rest') { beep(520, 0.25); buzz([80]); }
  renderTimer();
  tick();
}
function advance(d) {
  const j = T.i + d;
  if (j >= T.steps.length) return finishWorkout(true);
  if (j < 0) return enterStep(0);
  enterStep(j);
}
function tick() {
  if (!T.running || T.paused) return;
  const s = T.steps[T.i], rem = T.endAt - Date.now(), secs = Math.ceil(rem / 1000);
  if (rem <= 0 && !s.manual) return advance(1); // Wiederholungs-Übungen enden erst mit „Erledigt“
  if (!s.manual && secs <= 3 && !T.beeped[secs] && s.seconds > 4) { T.beeped[secs] = 1; beep(880, 0.1); }
  if (s.kind === 'work' && !s.manual && s.side && !T.half && rem <= s.seconds * 500) {
    T.half = true; beep(990, 0.15); setTimeout(() => beep(990, 0.15), 200); buzz([100, 80, 100]);
    const b = $('#tSide'); if (b) { b.hidden = false; setTimeout(() => { b.hidden = true; }, 3000); }
  }
  const lrem = Math.max(0, rem);
  if (!s.manual) { const tm = $('#tTime'); if (tm) tm.textContent = fmtTime(secs); const ring = $('#tRing'); if (ring) ring.style.strokeDashoffset = String(565.5 * (1 - lrem / (s.seconds * 1000))); }
  const lf = $('#tLeft'); if (lf) lf.textContent = 'noch ' + fmtTime(T.total - (T.cum[T.i] + s.seconds - lrem / 1000));
  const pg = $('#tProg'); if (pg) pg.style.width = ((T.cum[T.i] + s.seconds - lrem / 1000) / T.total * 100) + '%';
}
function pauseToggle() {
  if (!T.running) return;
  const now = Date.now();
  if (!T.paused) { T.paused = true; T.pauseAt = now; T.remain = T.endAt - now; }
  else { T.paused = false; T.pausedAcc += now - T.pauseAt; T.endAt = now + T.remain; }
  const b = $('#tPause'); if (b) b.innerHTML = T.paused ? ic('play') + ' Weiter' : ic('pause') + ' Pause';
  const tag = $('#tPaused'); if (tag) tag.hidden = !T.paused;
}
function backStep() {
  const s = T.steps[T.i], elapsed = s.seconds * 1000 - (T.paused ? T.remain : T.endAt - Date.now());
  if (elapsed > 3000 || T.i === 0) enterStep(T.i); else enterStep(Math.max(0, T.i - 1));
}
function renderTimer() {
  const s = T.steps[T.i];
  const nxt = s.next;
  let badge, title, meta = '', desc = '';
  const kgx = x => (x.manual ? ' – ' + x.reps + ' Wdh.' + (x.side ? ' je Seite' : '') : '') + (x.kgText ? ' (' + esc(x.kgText) + ')' : '');
  if (s.kind === 'prep') { badge = 'Bereit machen'; title = 'Los geht’s in Kürze'; meta = 'Erste Übung: ' + esc(nxt.name) + kgx(nxt); desc = esc(nxt.desc); }
  else if (s.kind === 'rest') { badge = 'Pause'; title = 'Durchatmen'; meta = 'Als Nächstes: <b>' + esc(nxt.name) + '</b>' + kgx(nxt); desc = esc(nxt.desc); }
  else {
    badge = 'Training'; title = esc(s.name);
    const hint = s.manual ? (s.side ? 'je Seite' : '') : s.hintReps ? 'ca. ' + Math.max(4, Math.round(s.hintReps * s.seconds / 40)) + ' Wdh.' + (s.side ? ' pro Seite' : '') : (s.side ? 'pro Seite, Wechsel zur Halbzeit' : '');
    meta = `Übung ${s.n}/${s.nTotal} · ${s.circuit ? 'Runde' : 'Satz'} ${s.setNo}/${s.setOf}${hint ? ' · ' + hint : ''}${s.kgText ? ' · Kettlebell ' + esc(s.kgText) : ''}`;
    desc = esc(s.desc);
  }
  let upnext = '';
  if (s.kind === 'work') { const nw = T.steps.slice(T.i + 1).find(x => x.kind === 'work'); upnext = nw ? 'Danach: <b>' + esc(nw.name) + '</b>' + kgx(nw) : 'Letzte Übung – gleich geschafft!'; }
  $('#timer').className = 'timer k-' + s.kind;
  $('#timer').innerHTML = `
    <div class="t-top"><div class="t-prog"><i id="tProg"></i></div>
      <div class="t-bar"><span class="badge">${badge}</span><span class="t-left" id="tLeft"></span></div></div>
    <div class="t-main">
      <div class="ringwrap"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90" class="r-bg"/><circle id="tRing" cx="100" cy="100" r="90" class="r-fg" stroke-dasharray="565.5" stroke-dashoffset="0"/></svg>
        <div class="t-time ${s.manual ? 'reps' : ''}" id="tTime">${s.manual ? `<span>${s.reps}<small>Wdh.${s.side ? ' je Seite' : ''}</small></span>` : fmtTime(s.seconds)}</div></div>
      <h2 class="t-title">${title}</h2>
      <p class="t-meta">${meta}</p>
      ${upnext ? `<p class="t-next">${upnext}</p>` : ''}
      <div id="tSide" class="side-alert" hidden>Seite wechseln!</div>
      <div id="tPaused" class="side-alert paused" ${T.paused ? '' : 'hidden'}>Pausiert</div>
      <p class="t-desc">${desc}</p></div>
    <div class="t-ctl"><button class="btn big" data-act="tBack" aria-label="Zurück">${ic('back')}</button>${s.manual ? `<button class="btn primary big" id="tDone" data-act="tDone">${ic('check')} Erledigt</button>` : `<button class="btn primary big" id="tPause" data-act="tPause">${T.paused ? ic('play') + ' Weiter' : ic('pause') + ' Pause'}</button>`}<button class="btn big" data-act="tSkip" aria-label="Überspringen">${ic('skip')}</button></div>
    <div class="t-end"><button class="btn ghost" data-act="tEnd">Training beenden</button></div>`;
}

function finishWorkout(completed) {
  if (!T.running) return;
  const now = Date.now();
  const actualSec = Math.max(1, Math.round((now - T.runStart - T.pausedAcc - (T.paused ? now - T.pauseAt : 0)) / 1000));
  clearInterval(T.iv); T.running = false; unlockScreen();
  $('#timer').hidden = true; document.body.classList.remove('noscroll');
  const upto = completed ? T.steps.length : T.i;
  const names = [];
  T.steps.slice(0, upto).forEach(s => { if (s.kind === 'work' && !names.includes(s.name)) names.push(s.name); });
  T.result = { id: uid(), date: new Date().toISOString(), title: T.plan.title, plannedSec: T.total, actualSec, exercises: names, completed, rpe: 0, note: '' };
  if (completed) { beep(1200, 0.2); setTimeout(() => beep(1500, 0.3), 220); buzz([200, 100, 200, 100, 400]); }
  openDialog(`<form method="dialog" class="dlg-in"><h3>${completed ? 'Geschafft! 🎉' : 'Einheit beendet'}</h3>
    <p>${esc(T.plan.title)}<br><span class="muted">Dauer: ${fmtTime(actualSec)} min · ${names.length} Übungen</span></p>
    <div class="field"><span>Wie anstrengend war es?</span><div class="seg wrap" id="rpeSeg">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-act="rpe" data-v="${n}">${RPE[n]}</button>`).join('')}</div></div>
    <label class="field"><span>Notiz (optional)</span><input type="text" class="txt" id="resNote" maxlength="200" placeholder="z. B. Schulter zwickt, mehr Gewicht nächstes Mal"></label>
    <div class="row"><button class="btn primary" value="save" data-act="resSave">Im Verlauf speichern</button><button class="btn ghost" value="discard" data-act="resDiscard">Verwerfen</button></div></form>`);
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && T.running) { lockScreen(); tick(); }
});

// ---------------------------------------------------------------- Export / Import
function exportData() {
  const payload = { app: 'home-workout', version: 1, exportedAt: new Date().toISOString(), data: { equipment: state.equipment, favorites: state.favorites, kettlebells: state.kettlebells, sessions: state.sessions, history: state.history, gen: state.gen, settings: state.settings } };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'home-workout-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Export gespeichert (Downloads).');
}
let pendingImport = null;
function importData(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result);
      if (!j || j.app !== 'home-workout' || !j.data) throw new Error('format');
      pendingImport = j.data;
      const d = j.data;
      openDialog(`<form method="dialog" class="dlg-in"><h3>Import</h3>
        <p>Datei enthält ${(d.sessions || []).length} Vorlagen und ${(d.history || []).length} Verlaufseinträge.</p>
        <div class="row"><button class="btn primary" value="m" data-act="impMerge">Zusammenführen</button><button class="btn danger" value="r" data-act="impReplace">Ersetzen</button><button class="btn ghost" value="c">Abbrechen</button></div>
        <p class="muted small">Zusammenführen ergänzt fehlende Vorlagen, Verlauf und Geräte. Ersetzen überschreibt alle lokalen Daten.</p></form>`);
    } catch (e) { toast('Ungültige Datei. Bitte einen Export dieser App wählen.'); }
  };
  r.readAsText(file);
}
function applyImport(mode) {
  const d = pendingImport; if (!d) return;
  const arr = v => Array.isArray(v) ? v : [];
  if (mode === 'replace') {
    state = Object.assign(defaults(), { equipment: migrateEquipment(Object.assign({}, d.equipment)), kettlebells: arr(d.kettlebells), sessions: arr(d.sessions), history: arr(d.history), favorites: [...new Set(arr(d.favorites).filter(id => EX[id]))] });
    if (d.gen) { state.gen = Object.assign(defaults().gen, d.gen); delete state.gen.intensity; }
    if (d.settings) state.settings = Object.assign(defaults().settings, d.settings);
  } else {
    Object.entries(migrateEquipment(Object.assign({}, d.equipment))).forEach(([k, v]) => { if (v) state.equipment[k] = true; });
    arr(d.kettlebells).forEach(r => { const cur = state.kettlebells.find(x => x.kg === r.kg); if (cur) cur.n = Math.max(cur.n, r.n); else state.kettlebells.push({ kg: Number(r.kg) || 0, n: clamp(Math.floor(r.n) || 1, 1, 10) }); });
    state.favorites = [...new Set(state.favorites.concat(arr(d.favorites).filter(id => EX[id])))];
    const have = new Set(state.sessions.map(s => s.id)); arr(d.sessions).forEach(s => { if (!have.has(s.id)) state.sessions.push(s); });
    const hh = new Set(state.history.map(s => s.id)); arr(d.history).forEach(s => { if (!hh.has(s.id)) state.history.push(s); });
  }
  pendingImport = null; state.kettlebells = state.kettlebells.filter(r => r && r.n > 0);
  const cl = pl => { if (pl && Array.isArray(pl.blocks)) pl.blocks = pl.blocks.filter(b => EX[b.exId]); return pl; };
  state.sessions = state.sessions.map(cl);
  save(); render(); toast('Import abgeschlossen.');
}

// ---------------------------------------------------------------- Ereignisse
const actions = {
  gen(el) {
    const k = el.dataset.k, v = el.dataset.v;
    if (k === 'manual') {
      const on = v === '1';
      if (on && !state.gen.manual) { const p = paceFor(Object.assign({}, state.gen, { manual: false })); Object.assign(state.gen, { sets: p.sets, work: p.work, rest: p.rest }); }
      state.gen.manual = on;
    } else if (k === 'onlyChecked') state.gen.onlyChecked = v === '1';
    else if (k === 'onlyFav') state.gen.onlyFav = v === '1';
    else state.gen[k] = v;
    save(); render();
  },
  genEq(el) { const k = el.dataset.id; state.gen.skip = state.gen.skip || {}; state.gen.skip[k] = !state.gen.skip[k]; save(); render(); },
  genv(el) {
    const [f, d] = [el.dataset.op.slice(0, -1), el.dataset.op.endsWith('+') ? 1 : -1];
    const lim = { sets: [1, 10, 1], work: [10, 180, 5], rest: [0, 120, 5] }[f];
    state.gen[f] = clamp(state.gen[f] + d * lim[2], lim[0], lim[1]); save(); render();
  },
  allv(el) {
    const p = state.draft; if (!p) return;
    const f = el.dataset.op.slice(0, -1), d = el.dataset.op.endsWith('+') ? 1 : -1;
    const lim = { sets: [1, 10, 1], work: [10, 180, 5], rest: [0, 120, 5] }[f];
    p.blocks.forEach(b => { if (f === 'work' && isReps(b)) return; b[f] = clamp(b[f] + d * lim[2], lim[0], lim[1]); });
    save(); render();
  },
  kbAdd() { state.kettlebells.push({ kg: 0, n: 1 }); save(); render(); },
  kbDel(el) { state.kettlebells.splice(Number(el.dataset.i), 1); save(); render(); },
  generate() {
    const p = generate(state.gen);
    if (!p) {
      toast(state.gen.onlyFav ? 'Mit „Nur Favoriten“ gibt es dafür keine passenden Übungen. Mehr Favoriten markieren, Filter ausschalten oder Schwerpunkt ändern.'
        : state.gen.onlyChecked ? 'Mit „Nur geprüfte“ gibt es dafür keine passenden Übungen. Filter ausschalten oder Schwerpunkt ändern.'
        : 'Mit den gewählten Geräten gibt es dafür keine Übungen. Bitte Geräte oder Schwerpunkt ändern.');
      return;
    }
    state.draft = p; ui.edit = false; ui.openBlk = null; save(); render(); window.scrollTo(0, 0);
    const got = planSeconds(p);
    if (got < state.gen.duration * 60 * 0.75) toast(`Mit den verfügbaren Übungen ergibt das nur ca. ${fmtMin(got)} statt ${state.gen.duration} Min. Mehr Geräte, mehr Sätze oder ein anderer Schwerpunkt verlängern den Plan.`);
  },
  fav(el) {
    const id = el.dataset.id, i = state.favorites.indexOf(id);
    if (i >= 0) state.favorites.splice(i, 1); else state.favorites.push(id);
    save();
    if (tab() === 'exercises') { if (ui.exFav) $('#exList').innerHTML = exerciseListHtml(); else { el.classList.toggle('on', isFav(id)); el.setAttribute('aria-pressed', isFav(id)); } const fc = $('#favCount'); if (fc) fc.textContent = state.favorites.length; }
    else render();
  },
  adv() { ui.adv = !ui.adv; render(); },
  allToggle() { ui.allOpen = !ui.allOpen; render(); },
  editSet() { ui.edit = true; render(); window.scrollTo(0, 0); },
  backDraft() { ui.edit = false; render(); },
  blkToggle(el) { ui.openBlk = ui.openBlk === el.dataset.id ? null : el.dataset.id; render(); },
  cfmYes() { const cb = C.cb; C.cb = null; C.resume = false; closeDialog(); if (cb) setTimeout(cb, 60); },
  newEmpty() { ui.edit = false; ui.openBlk = null; state.draft = { title: 'Meine Einheit', focus: state.gen.focus, layout: state.gen.layout, blocks: [], created: new Date().toISOString() }; save(); render(); },
  blk(el) { blockOp(el.dataset.op, Number(el.dataset.i)); },
  addEx() { openPicker(); },
  pickEx(el) {
    const id = el.dataset.id, i = P.sel.indexOf(id);
    if (i >= 0) P.sel.splice(i, 1); else P.sel.push(id);
    el.classList.toggle('sel', i < 0); el.setAttribute('aria-pressed', i < 0);
    $('#pkFoot').innerHTML = pickFoot();
  },
  pickOk() {
    if (!state.draft || !P.sel.length) return;
    const d = defaultsFor(), ids = P.sel.filter(id => EX[id]);
    ids.forEach(id => state.draft.blocks.push({ exId: id, sets: d.sets, work: d.work, rest: d.rest, kg: pickKg(EX[id]) }));
    P.sel = [];
    save(); render(); closeDialog();
    toast(ids.length === 1 ? EX[ids[0]].name + ' hinzugefügt.' : ids.length + ' Übungen hinzugefügt.');
  },
  startDraft() { if (state.draft) startWorkout(state.draft); },
  saveDraft() {
    const p = state.draft; if (!p) return;
    if (!p.blocks.length) { toast('Die Einheit ist noch leer.'); return; }
    const copy = JSON.parse(JSON.stringify(p));
    if (p.sid) { const i = state.sessions.findIndex(s => s.id === p.sid); copy.id = p.sid; delete copy.sid; if (i >= 0) state.sessions[i] = copy; else state.sessions.push(copy); }
    else { copy.id = uid(); delete copy.sid; state.sessions.push(copy); p.sid = copy.id; }
    save(); render(); toast('Gespeichert unter „Vorlagen“.');
  },
  discardDraft() { askConfirm({ title: 'Einheit verwerfen?', text: 'Nicht gespeicherte Änderungen gehen verloren.', ok: 'Verwerfen', danger: true, onOk: () => { state.draft = null; ui.edit = false; save(); render(); } }); },
  sessStart(el) { const s = state.sessions.find(x => x.id === el.dataset.id); if (s) startWorkout(s); },
  sessEdit(el) { const s = state.sessions.find(x => x.id === el.dataset.id); if (!s) return; state.draft = Object.assign(JSON.parse(JSON.stringify(s)), { sid: s.id }); ui.edit = false; ui.openBlk = null; save(); if (location.hash === '#plan') render(); else location.hash = '#plan'; },
  sessDup(el) { const s = state.sessions.find(x => x.id === el.dataset.id); if (!s) return; const c = JSON.parse(JSON.stringify(s)); c.id = uid(); c.title += ' (Kopie)'; state.sessions.push(c); save(); render(); },
  sessDel(el) { const id = el.dataset.id; askConfirm({ title: 'Vorlage löschen?', ok: 'Löschen', danger: true, onOk: () => { state.sessions = state.sessions.filter(x => x.id !== id); if (state.draft && state.draft.sid === id) delete state.draft.sid; save(); render(); } }); },
  histDel(el) { const id = el.dataset.id; askConfirm({ title: 'Verlaufseintrag löschen?', ok: 'Löschen', danger: true, onOk: () => { state.history = state.history.filter(x => x.id !== id); save(); render(); } }); },
  export: exportData,
  importPick() { $('#importFile').click(); },
  reset() { askConfirm({ title: 'Alle Daten löschen?', text: 'Geräte, Vorlagen und Verlauf werden gelöscht. Ein vorheriger Export wird empfohlen.', ok: 'Alles löschen', danger: true, onOk: () => { state = defaults(); save(); render(); toast('Alle Daten gelöscht.'); } }); },
  impMerge() { applyImport('merge'); },
  impReplace() { applyImport('replace'); },
  tPause: pauseToggle, tDone() { if (T.running) { beep(1200, 0.15); buzz([60]); advance(1); } }, tSkip() { advance(1); }, tBack: backStep,
  tEnd() { if (!T.running) return; if (!T.paused) pauseToggle(); askConfirm({ title: 'Training beenden?', text: 'Du kannst es danach im Verlauf speichern oder verwerfen.', ok: 'Beenden', cancel: 'Weiter trainieren', resume: true, onOk: () => finishWorkout(false) }); },
  rpe(el) { T.result.rpe = Number(el.dataset.v); document.querySelectorAll('#rpeSeg button').forEach(b => b.classList.toggle('on', b === el)); },
  resSave() { const r = T.result; if (r) { r.note = ($('#resNote') || {}).value || ''; state.history.push(r); T.result = null; save(); render(); toast('Im Verlauf gespeichert.'); } },
  resDiscard() { T.result = null; },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = actions[el.dataset.act];
  if (!fn) return;
  if (el.dataset.act === 'fav') e.preventDefault();
  if (el.closest('form') && el.type !== 'submit' && el.tagName === 'BUTTON' && !el.value) e.preventDefault();
  fn(el, e);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.bind) {
    const [a, b] = el.dataset.bind.split('.');
    state[a][b] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value;
    save();
    if (b === 'duration') $('#durOut').textContent = el.value + ' Min';
  } else if (el.dataset.plantitle !== undefined && state.draft) {
    state.draft.title = el.value; save();
  } else if (el.dataset.ui) {
    ui[el.dataset.ui] = el.type === 'checkbox' ? el.checked : el.value;
    $('#exList').innerHTML = exerciseListHtml();
  } else if (el.dataset.pk) {
    P[el.dataset.pk] = el.type === 'checkbox' ? el.checked : el.value; $('#pkList').innerHTML = pickerList();
  } else if (el.dataset.equip) {
    state.equipment[el.dataset.equip] = el.checked; save();
    el.closest('.eq').classList.toggle('on', el.checked);
    if (el.dataset.equip === 'kettlebell') render();
  } else if (el.dataset.kb) {
    const r = state.kettlebells[Number(el.dataset.i)];
    if (r) {
      if (el.dataset.kb === 'kg') r.kg = Math.max(0, Number(el.value) || 0);
      else r.n = clamp(Math.floor(Number(el.value)) || 1, 1, 10);
      save(); const c = $('#kbCount'); if (c) c.textContent = kbTotal();
    }
  } else if (el.dataset.set) {
    state.settings[el.dataset.set] = el.checked; save();
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.kg !== undefined && state.draft) { const b = state.draft.blocks[Number(t.dataset.i)]; if (b) { b.kg = Number(t.value); save(); } }
  if (t.id === 'importFile' && e.target.files[0]) { importData(e.target.files[0]); e.target.value = ''; }
});
dlg().addEventListener('click', e => { if (e.target === dlg() && !T.result) closeDialog(); });
dlg().addEventListener('close', () => { T.result = null; if (C.resume && T.running && T.paused) pauseToggle(); C.resume = false; C.cb = null; });

// ---------------------------------------------------------------- Start
render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* offline-Modus optional */ });
}

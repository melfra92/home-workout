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
const PHASES = [['warmup', 'Aufwärmen'], ['main', 'Training'], ['cooldown', 'Cool-down']];
const PHASE_NAME = Object.fromEntries(PHASES);
const INTENSITY = {
  leicht: { name: 'Leicht', work: 30, rest: 30, sets: 2, maxLevel: 1, bias: -0.4 },
  mittel: { name: 'Mittel', work: 40, rest: 20, sets: 3, maxLevel: 2, bias: 0 },
  hart: { name: 'Hart', work: 45, rest: 15, sets: 4, maxLevel: 3, bias: 0.4 },
};

// ---------------------------------------------------------------- Speicher
const KEY = 'homeworkout.v1';
const defaults = () => ({
  version: 1,
  equipment: {},
  kettlebells: [],
  sessions: [],
  history: [],
  draft: null,
  gen: { duration: 30, intensity: 'mittel', focus: 'ganzkoerper', layout: 'circuit', warmup: true, manual: false, sets: 3, work: 40, rest: 20, onlyChecked: false },
  settings: { sound: true, vibrate: true },
});
function load() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') {
      Object.assign(d, s);
      d.gen = Object.assign(defaults().gen, s.gen);
      d.settings = Object.assign(defaults().settings, s.settings);
    }
    d.kettlebells = Array.isArray(d.kettlebells) ? d.kettlebells.filter(r => r && r.n > 0).map(r => ({ kg: Number(r.kg) || 0, n: clamp(Math.floor(r.n) || 1, 1, 10) })) : [];
    // Blöcke mit nicht mehr vorhandenen Übungen entfernen (z. B. gestrichene Geräte)
    const clean = pl => { if (pl && Array.isArray(pl.blocks)) pl.blocks = pl.blocks.filter(b => EX[b.exId]); return pl; };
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
const haveEquip = e => e.equip.every(q => state.equipment[q]) && kbOk(e);
const usable = e => haveEquip(e) && (!state.gen.onlyChecked || e.geprueft);
const kbWeights = need => [...new Set(state.kettlebells.filter(r => r.kg > 0 && r.n >= need).map(r => r.kg))].sort((a, b) => a - b);
function pickKg(e) {
  if (!e.equip.includes('kettlebell')) return null;
  const w = kbWeights(e.kb || 1);
  if (!w.length) return null;
  return w[e.load === 'h' ? w.length - 1 : e.load === 'l' ? 0 : Math.floor((w.length - 1) / 2)];
}
const kgLabel = (kg, e) => (kg && e && e.equip.includes('kettlebell')) ? (e.kb === 2 ? '2 × ' : '') + kg + ' kg' : '';
const equipName = id => (EQUIPMENT.find(q => q.id === id) || { name: id }).name;

// ---------------------------------------------------------------- Generator
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const GANZ = ['oberkoerper', 'unterkoerper', 'core', 'cardio'];
const matchFocus = (e, f) => f === 'ganzkoerper' ? e.focus.some(x => GANZ.includes(x)) : e.focus.includes(f);

function pickBalanced(pool, n, focus, bias) {
  const byRegion = ['ganzkoerper', 'push', 'pull'].includes(focus); // Körperregionen ausbalancieren
  const keyOf = byRegion ? (e => e.focus[0]) : (e => e.muscles[0]);
  const groups = new Map();
  pool.map(e => ({ e, s: Math.random() + bias * (e.level - 2) }))
    .sort((a, b) => b.s - a.s)
    .forEach(({ e }) => { const k = keyOf(e); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); });
  let keys = [...groups.keys()];
  if (byRegion) {
    const pref = ['unterkoerper', 'oberkoerper', 'core', 'cardio'];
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

const warmPool = () => EXERCISES.filter(e => usable(e) && ((e.focus.includes('mobility') && (e.phase === 'warmup' || e.phase === 'both')) || WARMUP_EXTRA.includes(e.id)));
const coolPool = () => EXERCISES.filter(e => usable(e) && e.focus.includes('mobility') && (e.phase === 'cooldown' || e.phase === 'both'));

// Standardwerte für Sätze, Arbeit und Pause je Intensität und Schwerpunkt (oder eigene Werte)
function paceFor(o) {
  const cfg = INTENSITY[o.intensity];
  if (o.manual) return { sets: o.sets, work: o.work, rest: o.rest };
  if (o.focus === 'mobility') return { sets: 1, work: { leicht: 30, mittel: 45, hart: 60 }[o.intensity], rest: 10 };
  if (o.focus === 'pilates') return { sets: 1, work: { leicht: 40, mittel: 50, hart: 60 }[o.intensity], rest: 10 };
  return { sets: cfg.sets, work: cfg.work, rest: cfg.rest };
}

function generate(o) {
  const cfg = INTENSITY[o.intensity];
  const mob = o.focus === 'mobility', pil = o.focus === 'pilates', flow = mob || pil;
  const { work, rest, sets: baseSets } = paceFor(o);
  const maxSets = o.manual ? baseSets : flow ? 2 : 6;
  const total = o.duration * 60;
  const useWarm = o.warmup && !flow;
  const warmSec = useWarm ? (o.duration >= 25 ? 300 : o.duration >= 15 ? 180 : 120) : 0;
  const coolSec = useWarm ? (o.duration >= 25 ? 240 : o.duration >= 15 ? 180 : 120) : 0;
  const mainSec = total - warmSec - coolSec;

  let pool = EXERCISES.filter(e => usable(e) && matchFocus(e, o.focus) && (mob || e.phase === 'main'));
  if (o.focus === 'push' || o.focus === 'pull') { // reine Cardio-Übungen nur im Notfall
    const nc = pool.filter(e => e.focus[0] !== 'cardio');
    if (nc.length >= 6) pool = nc;
  }
  let lvl = cfg.maxLevel, cand = pool.filter(e => e.level <= lvl);
  while (cand.length < 4 && lvl < 3) { lvl++; cand = pool.filter(e => e.level <= lvl); }
  if (!cand.length) return null;

  let n = Math.round(mainSec / (baseSets * (work + rest)));
  n = clamp(n, 2, flow ? 16 : o.manual ? 14 : o.layout === 'circuit' ? 8 : 10);
  n = Math.min(n, cand.length);
  const picked = pickBalanced(cand, n, o.focus, cfg.bias);
  if (pil) picked.sort((a, b) => a.ord - b.ord); // klassische Pilates-Reihenfolge
  const sets = o.manual ? baseSets : clamp(Math.round((mainSec + rest) / (picked.length * (work + rest))), 1, maxSets);
  const blocks = picked.map(e => ({ phase: 'main', exId: e.id, sets, work, rest, kg: pickKg(e) }));

  const used = new Set(picked.map(e => e.id)); // keine Übung doppelt im Plan
  if (useWarm) {
    const wp = warmPool().filter(e => !used.has(e.id)), extras = shuffle(wp.filter(e => WARMUP_EXTRA.includes(e.id))).slice(0, 2);
    const rest2 = shuffle(wp.filter(e => !WARMUP_EXTRA.includes(e.id)));
    const cnt = Math.max(2, Math.round(warmSec / 35));
    extras.concat(rest2).slice(0, cnt).forEach(e => { used.add(e.id); blocks.unshift({ phase: 'warmup', exId: e.id, sets: 1, work: 30, rest: 5 }); });
    // Reihenfolge der Aufwärm-Blöcke: zuerst Cardio-Extras
    const w = blocks.filter(b => b.phase === 'warmup').reverse();
    const m = blocks.filter(b => b.phase === 'main');
    blocks.length = 0; blocks.push(...w, ...m);
    const cp = shuffle(coolPool().filter(e => !used.has(e.id)));
    const ccnt = Math.max(2, Math.round(coolSec / 45));
    cp.slice(0, ccnt).forEach(e => blocks.push({ phase: 'cooldown', exId: e.id, sets: 1, work: 40, rest: 5 }));
  }
  return {
    title: `${FOCUS_NAME[o.focus]} · ${o.duration} Min · ${cfg.name}`,
    focus: o.focus, intensity: o.intensity, layout: o.layout, blocks, created: new Date().toISOString(),
  };
}

function rerollBlock(plan, idx) {
  const b = plan.blocks[idx], taken = new Set(plan.blocks.map(x => x.exId));
  let pool;
  if (b.phase === 'warmup') pool = warmPool();
  else if (b.phase === 'cooldown') pool = coolPool();
  else pool = EXERCISES.filter(e => usable(e) && matchFocus(e, plan.focus) && (plan.focus === 'mobility' || e.phase === 'main'));
  pool = pool.filter(e => !taken.has(e.id));
  if (!pool.length) return false;
  const ne = pool[Math.floor(Math.random() * pool.length)];
  b.exId = ne.id; b.kg = b.phase === 'main' ? pickKg(ne) : null;
  return true;
}

// ---------------------------------------------------------------- Ablauf aus Plan
function buildSteps(plan, withPrep = true) {
  const seqAll = [];
  for (const [ph] of PHASES) {
    const blocks = plan.blocks.filter(b => b.phase === ph && EX[b.exId]);
    if (!blocks.length) continue;
    const circuit = ph === 'main' && plan.layout === 'circuit';
    if (circuit) {
      const maxS = Math.max(...blocks.map(b => b.sets));
      for (let r = 1; r <= maxS; r++) blocks.forEach(b => { if (b.sets >= r) seqAll.push({ b, ph, set: r, circuit: true }); });
    } else blocks.forEach(b => { for (let s = 1; s <= b.sets; s++) seqAll.push({ b, ph, set: s, circuit: false }); });
  }
  const work = seqAll.map((q, i) => {
    const e = EX[q.b.exId];
    return {
      kind: 'work', phase: q.ph, exId: e.id, name: e.name, desc: e.desc, seconds: q.b.work, rest: q.b.rest,
      side: e.side, reps: e.reps, kgText: kgLabel(q.b.kg, e), setNo: q.set, setOf: q.b.sets, circuit: q.circuit, n: i + 1, nTotal: seqAll.length,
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

// ---------------------------------------------------------------- Ansichten
const ui = { exFocus: '', exAvail: true, exQ: '', exChecked: '' };
const TABS = ['plan', 'sessions', 'history', 'exercises', 'profile'];
const tab = () => { const h = location.hash.slice(1); return TABS.includes(h) ? h : 'plan'; };

function seg(items, current, key) {
  return `<div class="seg">${items.map(([v, label]) => `<button type="button" class="${v === current ? 'on' : ''}" data-act="gen" data-k="${key}" data-v="${v}">${esc(label)}</button>`).join('')}</div>`;
}

function viewPlan() {
  const g = state.gen, flow = g.focus === 'mobility' || g.focus === 'pilates', pace = paceFor(g);
  const have = EQUIPMENT.filter(q => state.equipment[q.id]).map(q => q.name);
  return `
  <section class="card">
    <h2>Neue Einheit</h2>
    <p class="muted small">Geräte: ${have.length ? esc(have.join(', ')) : 'nur Körpergewicht'} · <a href="#profile">ändern</a></p>
    <div class="field"><span>Dauer: <b id="durOut">${g.duration} Min</b></span>
      <input type="range" min="10" max="60" step="5" value="${g.duration}" data-bind="gen.duration"></div>
    <div class="field"><span>Intensität</span>${seg(Object.entries(INTENSITY).map(([k, v]) => [k, v.name]), g.intensity, 'intensity')}</div>
    <div class="field"><span>Schwerpunkt</span><div class="seg wrap">${FOCUS.map(f => `<button type="button" class="${f.id === g.focus ? 'on' : ''}" data-act="gen" data-k="focus" data-v="${f.id}">${esc(f.name)}</button>`).join('')}</div></div>
    <div class="field"><span>Ablauf</span>${seg([['circuit', 'Zirkel (Runden)'], ['sets', 'Satzweise']], g.layout, 'layout')}</div>
    <div class="field"><span>Sätze, Arbeit, Pause</span>${seg([['0', 'Automatisch'], ['1', 'Eigene Werte']], g.manual ? '1' : '0', 'manual')}
      ${g.manual ? `<div class="stps">${stepperA('Sätze', g.sets, 'genv', 'sets')}${stepperA('Arbeit', g.work + ' s', 'genv', 'work')}${stepperA('Pause', g.rest + ' s', 'genv', 'rest')}</div>`
        : `<p class="muted small">Automatisch: ${pace.sets} × ${pace.work} s, Pause ${pace.rest} s (Sätze werden an die Dauer angepasst)</p>`}
      <p class="muted small">Einzelne Übungen kannst du danach im Plan weiterhin fein einstellen.</p></div>
    <div class="field"><span>Übungen</span>${seg([['0', 'Alle'], ['1', 'Nur geprüfte']], g.onlyChecked ? '1' : '0', 'onlyChecked')}</div>
    ${flow ? '' : `<label class="check"><input type="checkbox" data-bind="gen.warmup" ${g.warmup ? 'checked' : ''}> Aufwärmen und Cool-down einplanen</label>`}
    <div class="row">
      <button class="btn primary" data-act="generate">Einheit generieren</button>
      <button class="btn" data-act="newEmpty">Leere Einheit</button>
    </div>
  </section>
  ${state.draft ? viewDraft(state.draft) : '<p class="muted center">Generiere eine Einheit oder starte mit einer leeren und füge Übungen selbst hinzu.</p>'}`;
}

function stepper(label, val, field, i) {
  return `<div class="stp"><span>${label}</span><div><button type="button" data-act="blk" data-op="${field}-" data-i="${i}" aria-label="${label} verringern">−</button><b>${val}</b><button type="button" data-act="blk" data-op="${field}+" data-i="${i}" aria-label="${label} erhöhen">+</button></div></div>`;
}
function stepperA(label, val, act, field) {
  return `<div class="stp"><span>${label}</span><div><button type="button" data-act="${act}" data-op="${field}-" aria-label="${label} verringern">−</button><b>${val}</b><button type="button" data-act="${act}" data-op="${field}+" aria-label="${label} erhöhen">+</button></div></div>`;
}
function blockCard(b, i) {
  const e = EX[b.exId];
  if (!e) return '';
  const meta = [e.muscles.join(', ')].concat(e.equip.map(equipName)).join(' · ');
  const ws = e.equip.includes('kettlebell') ? kbWeights(e.kb || 1) : [];
  const opts = [...new Set(ws.concat(b.kg && !ws.includes(b.kg) ? [b.kg] : []))].sort((a, c) => a - c);
  const kbSel = opts.length ? `<label class="kbsel small">Kettlebell ${e.kb === 2 ? '(je) ' : ''}<select data-kg data-i="${i}">${opts.map(w => `<option value="${w}" ${w === b.kg ? 'selected' : ''}>${w} kg</option>`).join('')}</select></label>` : '';
  return `<article class="blk">
    <div class="blk-h"><div><strong>${esc(e.name)}</strong>${e.side ? ' <span class="tag">pro Seite</span>' : ''}<div class="muted small">${esc(meta)}</div></div>
      <div class="ico">
        <button type="button" data-act="blk" data-op="up" data-i="${i}" aria-label="Nach oben" title="Nach oben">↑</button>
        <button type="button" data-act="blk" data-op="down" data-i="${i}" aria-label="Nach unten" title="Nach unten">↓</button>
        <button type="button" data-act="blk" data-op="reroll" data-i="${i}" aria-label="Austauschen" title="Andere Übung">⟳</button>
        <button type="button" data-act="blk" data-op="del" data-i="${i}" aria-label="Entfernen" title="Entfernen">✕</button>
      </div></div>
    <div class="stps">${stepper('Sätze', b.sets, 'sets', i)}${stepper('Arbeit', b.work + ' s', 'work', i)}${stepper('Pause', b.rest + ' s', 'rest', i)}</div>
    ${kbSel}
  </article>`;
}
function viewDraft(p) {
  const secs = planSeconds(p), nEx = p.blocks.length;
  const mains = p.blocks.filter(b => b.phase === 'main');
  const gv = k => { const vs = [...new Set(mains.map(b => b[k]))]; return vs.length === 1 ? vs[0] : '–'; };
  const allBar = mains.length ? `<div class="allbar"><span class="small"><b>Alle Trainingsübungen</b> gemeinsam ändern</span><div class="stps">${stepperA('Sätze', gv('sets'), 'allv', 'sets')}${stepperA('Arbeit', gv('work') + (gv('work') === '–' ? '' : ' s'), 'allv', 'work')}${stepperA('Pause', gv('rest') + (gv('rest') === '–' ? '' : ' s'), 'allv', 'rest')}</div></div>` : '';
  const sections = PHASES.map(([ph, label]) => {
    const items = p.blocks.map((b, i) => [b, i]).filter(([b]) => b.phase === ph);
    return `<div class="phase"><div class="phase-h"><h3>${label}</h3><button type="button" class="btn small" data-act="addEx" data-ph="${ph}">+ Übung</button></div>
      ${items.length ? items.map(([b, i]) => blockCard(b, i)).join('') : '<p class="muted small">Keine Übungen.</p>'}</div>`;
  }).join('');
  return `<section class="card">
    <label class="field"><span>Name der Einheit</span><input type="text" class="txt" value="${esc(p.title)}" data-plantitle maxlength="80"></label>
    <p class="summary"><b>≈ ${fmtMin(secs)}</b> · ${nEx} Übungen · ${p.layout === 'circuit' ? 'Zirkel' : 'Satzweise'}${p.sid ? ' · gespeichert' : ''}</p>
    ${allBar}
    <div class="row">
      <button class="btn primary big" data-act="startDraft">▶ Starten</button>
      <button class="btn" data-act="saveDraft">${p.sid ? 'Änderungen speichern' : 'Speichern'}</button>
      <button class="btn ghost" data-act="discardDraft">Verwerfen</button>
    </div>
  </section>${sections}`;
}

function viewSessions() {
  if (!state.sessions.length) return `<section class="card"><h2>Meine Einheiten</h2><p class="muted">Noch nichts gespeichert. Generiere unter „Planen“ eine Einheit und speichere sie.</p></section>`;
  return `<section class="card"><h2>Meine Einheiten</h2>${state.sessions.map(s => `
    <article class="item">
      <div><strong>${esc(s.title)}</strong>
        <div class="muted small">${FOCUS_NAME[s.focus] || ''} · ≈ ${fmtMin(planSeconds(s))} · ${s.blocks.length} Übungen</div></div>
      <div class="row tight">
        <button class="btn primary small" data-act="sessStart" data-id="${s.id}">▶ Start</button>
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
  const list = EXERCISES.filter(e => (!ui.exFocus || e.focus.includes(ui.exFocus)) && (!ui.exAvail || haveEquip(e)) && (!ui.exChecked || (ui.exChecked === 'ja') === e.geprueft) && (!q || (e.name + ' ' + e.muscles.join(' ')).toLowerCase().includes(q)));
  const info = `<p class="muted small">${list.length} angezeigt · ${EXERCISES.filter(e => e.geprueft).length} von ${EXERCISES.length} Übungen geprüft</p>`;
  if (!list.length) return info + '<p class="muted">Keine Übungen gefunden.</p>';
  return info + list.map(e => `<details class="ex ${haveEquip(e) ? '' : 'na'}"><summary><strong>${esc(e.name)}</strong> ${e.geprueft ? '<span class="tag">geprüft</span>' : '<span class="tag off">ungeprüft</span>'} <span class="muted small">${e.focus.map(f => FOCUS_NAME[f]).join(', ')}${e.equip.length ? ' · ' + e.equip.map(equipName).join(', ') + (e.kb === 2 ? ' (2 Stück)' : '') : ' · Körpergewicht'}</span></summary>
    <p>${esc(e.desc)}</p><p class="muted small">Muskeln: ${esc(e.muscles.join(', '))} · Stufe ${e.level}/3${e.side ? ' · einseitig' : ''}${haveEquip(e) ? '' : ' · Gerät fehlt'}</p></details>`).join('');
}
function viewExercises() {
  return `<section class="card"><h2>Übungen (${EXERCISES.length})</h2>
    <div class="row tight"><input type="search" class="txt" placeholder="Suchen…" value="${esc(ui.exQ)}" data-ui="exQ">
      <select class="txt" data-ui="exFocus"><option value="">Alle Bereiche</option>${FOCUS.filter(f => f.id !== 'ganzkoerper').map(f => `<option value="${f.id}" ${ui.exFocus === f.id ? 'selected' : ''}>${f.name}</option>`).join('')}</select></div>
    <div class="row tight"><select class="txt" data-ui="exChecked"><option value="">Geprüft: alle</option><option value="ja" ${ui.exChecked === 'ja' ? 'selected' : ''}>Nur geprüfte</option><option value="nein" ${ui.exChecked === 'nein' ? 'selected' : ''}>Nur ungeprüfte</option></select></div>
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
    <p class="muted small">Alle Daten (Geräte, Einheiten, Verlauf) liegen nur in diesem Browser. Mit Export und Import überträgst du sie zwischen Laptop und Smartphone und erstellst Backups.</p>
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
}
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

// ---------------------------------------------------------------- Plan-Aktionen
function defaultsFor(ph) {
  if (ph === 'warmup') return { sets: 1, work: 30, rest: 5 };
  if (ph === 'cooldown') return { sets: 1, work: 40, rest: 5 };
  const c = INTENSITY[state.gen.intensity]; return { sets: c.sets, work: c.work, rest: c.rest };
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
    case 'rest-': step('rest', -1, 0, 120, 5); break;
    case 'rest+': step('rest', 1, 0, 120, 5); break;
    case 'del': p.blocks.splice(i, 1); break;
    case 'reroll': if (!rerollBlock(p, i)) toast('Keine passende Alternative mit deinen Geräten.'); break;
    case 'up': case 'down': {
      const dir = op === 'up' ? -1 : 1; let j = i + dir;
      while (p.blocks[j] && p.blocks[j].phase !== b.phase) j += dir;
      if (p.blocks[j]) [p.blocks[i], p.blocks[j]] = [p.blocks[j], p.blocks[i]];
      break;
    }
  }
  save(); render();
}

// Übungs-Auswahl
const P = { ph: 'main', q: '', f: '', c: '' };
function pickerList() {
  const q = P.q.trim().toLowerCase();
  const list = EXERCISES.filter(e => (!P.f || e.focus.includes(P.f)) && (!P.c || (P.c === 'ja') === e.geprueft) && (!q || (e.name + ' ' + e.muscles.join(' ')).toLowerCase().includes(q)))
    .sort((a, b) => (haveEquip(b) - haveEquip(a)) || a.name.localeCompare(b.name, 'de'));
  const taken = new Set((state.draft ? state.draft.blocks : []).map(b => b.exId));
  return list.map(e => {
    const ok = haveEquip(e);
    const missing = e.equip.filter(x => !state.equipment[x]).map(equipName).join(', ');
    return `<button type="button" class="pick" data-act="pickEx" data-id="${e.id}" ${ok ? '' : 'disabled'}><strong>${esc(e.name)}</strong>${taken.has(e.id) ? ' <span class="tag">schon enthalten</span>' : ''}${e.geprueft ? '' : ' <span class="tag off">ungeprüft</span>'}<span class="muted small">${e.focus.map(f => FOCUS_NAME[f]).join(', ')}${ok ? '' : ' · fehlt: ' + esc(missing)}</span></button>`;
  }).join('') || '<p class="muted">Keine Übungen gefunden.</p>';
}
function openPicker(ph) {
  P.ph = ph; P.q = ''; P.f = ph === 'main' ? '' : 'mobility'; P.c = state.gen.onlyChecked ? 'ja' : '';
  openDialog(`<form method="dialog" class="dlg-in"><div class="dlg-h"><h3>Übung hinzufügen · ${PHASE_NAME[ph]}</h3><button class="btn small" value="x">Schließen</button></div>
    <div class="row tight"><input type="search" class="txt" placeholder="Suchen…" data-pk="q"><select class="txt" data-pk="f"><option value="">Alle Bereiche</option>${FOCUS.filter(f => f.id !== 'ganzkoerper').map(f => `<option value="${f.id}" ${P.f === f.id ? 'selected' : ''}>${f.name}</option>`).join('')}</select>
      <select class="txt" data-pk="c"><option value="">Geprüft: alle</option><option value="ja" ${P.c === 'ja' ? 'selected' : ''}>Nur geprüfte</option><option value="nein" ${P.c === 'nein' ? 'selected' : ''}>Nur ungeprüfte</option></select></div>
    <div id="pkList" class="pklist">${pickerList()}</div></form>`);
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
  if (rem <= 0) return advance(1);
  if (secs <= 3 && !T.beeped[secs] && s.seconds > 4) { T.beeped[secs] = 1; beep(880, 0.1); }
  if (s.kind === 'work' && s.side && !T.half && rem <= s.seconds * 500) {
    T.half = true; beep(990, 0.15); setTimeout(() => beep(990, 0.15), 200); buzz([100, 80, 100]);
    const b = $('#tSide'); if (b) { b.hidden = false; setTimeout(() => { b.hidden = true; }, 3000); }
  }
  const tm = $('#tTime'); if (tm) tm.textContent = fmtTime(secs);
  const ring = $('#tRing'); if (ring) ring.style.strokeDashoffset = String(565.5 * (1 - rem / (s.seconds * 1000)));
  const pg = $('#tProg'); if (pg) pg.style.width = ((T.cum[T.i] + s.seconds - rem / 1000) / T.total * 100) + '%';
}
function pauseToggle() {
  if (!T.running) return;
  const now = Date.now();
  if (!T.paused) { T.paused = true; T.pauseAt = now; T.remain = T.endAt - now; }
  else { T.paused = false; T.pausedAcc += now - T.pauseAt; T.endAt = now + T.remain; }
  const b = $('#tPause'); if (b) b.textContent = T.paused ? '▶ Weiter' : '⏸ Pause';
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
  const kgx = x => x.kgText ? ' (' + esc(x.kgText) + ')' : '';
  if (s.kind === 'prep') { badge = 'Bereit machen'; title = 'Los geht’s in Kürze'; meta = 'Erste Übung: ' + esc(nxt.name) + kgx(nxt); desc = esc(nxt.desc); }
  else if (s.kind === 'rest') { badge = 'Pause'; title = 'Durchatmen'; meta = 'Als Nächstes: <b>' + esc(nxt.name) + '</b>' + kgx(nxt); desc = esc(nxt.desc); }
  else {
    badge = PHASE_NAME[s.phase]; title = esc(s.name);
    const hint = s.reps ? 'ca. ' + Math.max(4, Math.round(s.reps * s.seconds / 40)) + ' Wdh.' + (s.side ? ' pro Seite' : '') : (s.side ? 'pro Seite, Wechsel zur Halbzeit' : '');
    meta = `Übung ${s.n}/${s.nTotal} · ${s.circuit ? 'Runde' : 'Satz'} ${s.setNo}/${s.setOf}${hint ? ' · ' + hint : ''}${s.kgText ? ' · Kettlebell ' + esc(s.kgText) : ''}`;
    desc = esc(s.desc);
  }
  $('#timer').className = 'timer k-' + s.kind;
  $('#timer').innerHTML = `
    <div class="t-top"><div class="t-prog"><i id="tProg"></i></div>
      <div class="t-bar"><span class="badge">${badge}</span><button class="btn small" data-act="tEnd">Beenden</button></div></div>
    <div class="t-main">
      <div class="ringwrap"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90" class="r-bg"/><circle id="tRing" cx="100" cy="100" r="90" class="r-fg" stroke-dasharray="565.5" stroke-dashoffset="0"/></svg>
        <div class="t-time" id="tTime">${fmtTime(s.seconds)}</div></div>
      <h2 class="t-title">${title}</h2>
      <p class="t-meta">${meta}</p>
      <div id="tSide" class="side-alert" hidden>Seite wechseln!</div>
      <div id="tPaused" class="side-alert paused" ${T.paused ? '' : 'hidden'}>Pausiert</div>
      <p class="t-desc">${desc}</p></div>
    <div class="t-ctl"><button class="btn big" data-act="tBack" aria-label="Zurück">⏮</button><button class="btn primary big" id="tPause" data-act="tPause">${T.paused ? '▶ Weiter' : '⏸ Pause'}</button><button class="btn big" data-act="tSkip" aria-label="Überspringen">⏭</button></div>`;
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
  const payload = { app: 'home-workout', version: 1, exportedAt: new Date().toISOString(), data: { equipment: state.equipment, kettlebells: state.kettlebells, sessions: state.sessions, history: state.history, gen: state.gen, settings: state.settings } };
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
        <p>Datei enthält ${(d.sessions || []).length} Einheiten und ${(d.history || []).length} Verlaufseinträge.</p>
        <div class="row"><button class="btn primary" value="m" data-act="impMerge">Zusammenführen</button><button class="btn danger" value="r" data-act="impReplace">Ersetzen</button><button class="btn ghost" value="c">Abbrechen</button></div>
        <p class="muted small">Zusammenführen ergänzt fehlende Einheiten, Verlauf und Geräte. Ersetzen überschreibt alle lokalen Daten.</p></form>`);
    } catch (e) { toast('Ungültige Datei. Bitte einen Export dieser App wählen.'); }
  };
  r.readAsText(file);
}
function applyImport(mode) {
  const d = pendingImport; if (!d) return;
  const arr = v => Array.isArray(v) ? v : [];
  if (mode === 'replace') {
    state = Object.assign(defaults(), { equipment: d.equipment || {}, kettlebells: arr(d.kettlebells), sessions: arr(d.sessions), history: arr(d.history) });
    if (d.gen) state.gen = Object.assign(defaults().gen, d.gen);
    if (d.settings) state.settings = Object.assign(defaults().settings, d.settings);
  } else {
    Object.entries(d.equipment || {}).forEach(([k, v]) => { if (v) state.equipment[k] = true; });
    arr(d.kettlebells).forEach(r => { const cur = state.kettlebells.find(x => x.kg === r.kg); if (cur) cur.n = Math.max(cur.n, r.n); else state.kettlebells.push({ kg: Number(r.kg) || 0, n: clamp(Math.floor(r.n) || 1, 1, 10) }); });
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
    else state.gen[k] = v;
    save(); render();
  },
  genv(el) {
    const [f, d] = [el.dataset.op.slice(0, -1), el.dataset.op.endsWith('+') ? 1 : -1];
    const lim = { sets: [1, 10, 1], work: [10, 180, 5], rest: [0, 120, 5] }[f];
    state.gen[f] = clamp(state.gen[f] + d * lim[2], lim[0], lim[1]); save(); render();
  },
  allv(el) {
    const p = state.draft; if (!p) return;
    const f = el.dataset.op.slice(0, -1), d = el.dataset.op.endsWith('+') ? 1 : -1;
    const lim = { sets: [1, 10, 1], work: [10, 180, 5], rest: [0, 120, 5] }[f];
    p.blocks.forEach(b => { if (b.phase === 'main') b[f] = clamp(b[f] + d * lim[2], lim[0], lim[1]); });
    save(); render();
  },
  kbAdd() { state.kettlebells.push({ kg: 0, n: 1 }); save(); render(); },
  kbDel(el) { state.kettlebells.splice(Number(el.dataset.i), 1); save(); render(); },
  generate() {
    const p = generate(state.gen);
    if (!p) {
      toast(state.gen.onlyChecked ? 'Mit „Nur geprüfte“ gibt es dafür keine passenden Übungen. Filter ausschalten oder Schwerpunkt ändern.'
        : state.gen.focus === 'pilates' && !state.equipment.matte ? 'Pilates-Übungen brauchen die Yogamatte. Bitte unter Profil auswählen.'
        : 'Mit den gewählten Geräten gibt es dafür keine Übungen. Bitte Geräte oder Schwerpunkt ändern.');
      return;
    }
    state.draft = p; save(); render();
    setTimeout(() => { const d = $('.summary'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
  },
  newEmpty() { state.draft = { title: 'Meine Einheit', focus: state.gen.focus, intensity: state.gen.intensity, layout: state.gen.layout, blocks: [], created: new Date().toISOString() }; save(); render(); },
  blk(el) { blockOp(el.dataset.op, Number(el.dataset.i)); },
  addEx(el) { openPicker(el.dataset.ph); },
  pickEx(el) {
    const e = EX[el.dataset.id]; if (!e || !state.draft) return;
    const d = defaultsFor(P.ph);
    const blk = { phase: P.ph, exId: e.id, sets: d.sets, work: d.work, rest: d.rest, kg: P.ph === 'main' ? pickKg(e) : null };
    // hinter dem letzten Block derselben Phase einfügen
    let idx = state.draft.blocks.reduce((a, b, i) => b.phase === P.ph ? i : a, -1);
    if (idx < 0) { const order = PHASES.map(p => p[0]); idx = state.draft.blocks.reduce((a, b, i) => order.indexOf(b.phase) < order.indexOf(P.ph) ? i : a, -1); }
    state.draft.blocks.splice(idx + 1, 0, blk);
    save(); render(); closeDialog(); toast(e.name + ' hinzugefügt.');
  },
  startDraft() { if (state.draft) startWorkout(state.draft); },
  saveDraft() {
    const p = state.draft; if (!p) return;
    if (!p.blocks.length) { toast('Die Einheit ist noch leer.'); return; }
    const copy = JSON.parse(JSON.stringify(p));
    if (p.sid) { const i = state.sessions.findIndex(s => s.id === p.sid); copy.id = p.sid; delete copy.sid; if (i >= 0) state.sessions[i] = copy; else state.sessions.push(copy); }
    else { copy.id = uid(); delete copy.sid; state.sessions.push(copy); p.sid = copy.id; }
    save(); render(); toast('Gespeichert unter „Einheiten“.');
  },
  discardDraft() { if (confirm('Aktuelle Einheit verwerfen?')) { state.draft = null; save(); render(); } },
  sessStart(el) { const s = state.sessions.find(x => x.id === el.dataset.id); if (s) startWorkout(s); },
  sessEdit(el) { const s = state.sessions.find(x => x.id === el.dataset.id); if (!s) return; state.draft = Object.assign(JSON.parse(JSON.stringify(s)), { sid: s.id }); save(); location.hash = '#plan'; },
  sessDup(el) { const s = state.sessions.find(x => x.id === el.dataset.id); if (!s) return; const c = JSON.parse(JSON.stringify(s)); c.id = uid(); c.title += ' (Kopie)'; state.sessions.push(c); save(); render(); },
  sessDel(el) { if (confirm('Einheit löschen?')) { state.sessions = state.sessions.filter(x => x.id !== el.dataset.id); if (state.draft && state.draft.sid === el.dataset.id) delete state.draft.sid; save(); render(); } },
  histDel(el) { if (confirm('Eintrag löschen?')) { state.history = state.history.filter(x => x.id !== el.dataset.id); save(); render(); } },
  export: exportData,
  importPick() { $('#importFile').click(); },
  reset() { if (confirm('Wirklich ALLE lokalen Daten löschen? Ein vorheriger Export wird empfohlen.')) { state = defaults(); save(); render(); toast('Alle Daten gelöscht.'); } },
  impMerge() { applyImport('merge'); },
  impReplace() { applyImport('replace'); },
  tPause: pauseToggle, tSkip() { advance(1); }, tBack: backStep,
  tEnd() { if (confirm('Einheit beenden?')) finishWorkout(false); },
  rpe(el) { T.result.rpe = Number(el.dataset.v); document.querySelectorAll('#rpeSeg button').forEach(b => b.classList.toggle('on', b === el)); },
  resSave() { const r = T.result; if (r) { r.note = ($('#resNote') || {}).value || ''; state.history.push(r); T.result = null; save(); render(); toast('Im Verlauf gespeichert.'); } },
  resDiscard() { T.result = null; },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = actions[el.dataset.act];
  if (!fn) return;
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
    P[el.dataset.pk] = el.value; $('#pkList').innerHTML = pickerList();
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
dlg().addEventListener('close', () => { T.result = null; });

// ---------------------------------------------------------------- Start
render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* offline-Modus optional */ });
}

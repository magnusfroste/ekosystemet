'use strict';
// Ekosystemet – ecology for the most able pupils in åk 7–9.
// core.js (stations, stars, sound, result) stays as it is. This file holds the content: a task engine with
// levels (Nivå 1–3 and Kluring), hints in three steps, repetition of missed tasks, and a live model per
// station. Every number shown is computed here from the same model the pupil plays with, so the answers,
// the graphs and the explanations agree.

// ---------- small helpers ----------
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const nf = (x) => fmt(Math.round(x));
const d1 = (x) => fmt(x, Number.isInteger(x) ? 0 : (Number.isInteger(x * 10) ? 1 : 2));
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SVGNS = 'http://www.w3.org/2000/svg';

// ---------- levels ----------
const LV = [null, ['Nivå 1', 'åk 7'], ['Nivå 2', 'åk 8'], ['Nivå 3', 'åk 9'], ['Kluring', 'gymnasiet']];
const lvName = (l) => `${LV[l][0]} · ${LV[l][1]}`;

// =========================================================================================
// The models (pure functions, used by the pictures and by the tasks)
// =========================================================================================

// Predator and prey: Lotka–Volterra with a carrying capacity for the prey (hares eat food that runs out).
//   dH/dt = r·H·(1 − H/K) − a·H·L      dL/dt = e·a·H·L − m·L
// with a = 0,01 and e = 0,1 fixed. In equilibrium H* = m/(e·a) = 1000·m and L* = r·(1 − H*/K)/a.
const PA = 0.01, PE = 0.1, POP_YEARS = 60, H0 = 200, L0 = 10;
function popSim({ r, K, m, lynx = true }, years = POP_YEARS) {
  const f = (H, L) => [r * H * (1 - H / K) - PA * H * L, lynx ? PE * PA * H * L - m * L : 0];
  let H = H0, L = lynx ? L0 : 0; const out = [[H, L]]; const dt = 0.02, steps = 50;
  for (let y = 0; y < years; y++) {
    for (let s = 0; s < steps; s++) {
      const k1 = f(H, L), k2 = f(H + dt / 2 * k1[0], L + dt / 2 * k1[1]), k3 = f(H + dt / 2 * k2[0], L + dt / 2 * k2[1]), k4 = f(H + dt * k3[0], L + dt * k3[1]);
      H += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); L += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    }
    out.push([Math.max(0, H), Math.max(0, L)]);
  }
  return out;
}
const peaks = (a) => { const p = []; for (let i = 1; i < a.length - 1; i++) if (a[i] > a[i - 1] && a[i] >= a[i + 1]) p.push(i); return p; };
const eqH = (p) => 1000 * p.m;
const eqL = (p) => Math.max(0, p.r * (1 - eqH(p) / p.K) / PA);

// Growth: logistic, year by year.  N(next) = N + r·N·(1 − N/K)   (without a limit: N + r·N)
const GROW_YEARS = 30;
function growSim({ r, K, N0, free = false }, years = GROW_YEARS) {
  const out = [N0]; let N = N0;
  for (let y = 0; y < years; y++) { N = free ? N + r * N : N + r * N * (1 - N / K); N = Math.max(0, N); out.push(N); }
  return out;
}

// Food chains (each step is a real "who eats whom" in Sweden)
const CHAINS = {
  sjo: { name: 'Östersjön', list: ['Växtplankton', 'Djurplankton', 'Strömming', 'Gråsäl'], def: ['växtplanktonen', 'djurplanktonen', 'strömmingen', 'gråsälen'] },
  ang: { name: 'Ängen', list: ['Gräs', 'Gräshoppa', 'Groda', 'Snok'], def: ['gräset', 'gräshoppan', 'grodan', 'snoken'] },
  skog: { name: 'Skogen', list: ['Björklöv', 'Fjärilslarv', 'Talgoxe', 'Sparvhök'], def: ['björklöven', 'fjärilslarven', 'talgoxen', 'sparvhöken'] },
};

// The food web (a simplified Swedish forest). eats: what each species eats in this model.
const WEB = {
  busk: { n: 'Buskar och träd', s: ['Buskar', 'och träd'], x: 120, y: 352, prod: true },
  gras: { n: 'Gräs och örter', s: ['Gräs', 'och örter'], x: 320, y: 352, prod: true },
  radj: { n: 'Rådjur', x: 52, y: 252, eats: ['busk', 'gras'] },
  hare: { n: 'Hare', x: 156, y: 252, eats: ['gras', 'busk'] },
  sork: { n: 'Sork', x: 262, y: 252, eats: ['gras'] },
  larv: { n: 'Fjärilslarver', s: ['Fjärils-', 'larver'], x: 380, y: 252, eats: ['busk'] },
  herm: { n: 'Hermelin', x: 172, y: 148, eats: ['sork'] },
  mard: { n: 'Mårdhund', x: 282, y: 148, eats: ['sork', 'fagl'], extra: true },
  fagl: { n: 'Småfåglar', x: 388, y: 148, eats: ['larv'] },
  lodj: { n: 'Lodjur', x: 60, y: 44, eats: ['radj', 'hare'] },
  rav: { n: 'Räv', x: 220, y: 44, eats: ['sork', 'hare', 'fagl'] },
  duvh: { n: 'Duvhök', x: 380, y: 44, eats: ['fagl'] },
};
const WEB_IDS = Object.keys(WEB);
const wn = (id) => WEB[id].n;
const wlist = (ids) => ids.map((i) => (i === ids[0] ? wn(i) : wn(i).toLowerCase())).join(', ').replace(/, ([^,]*)$/, ' och $1');
const eatersOf = (id, present) => WEB_IDS.filter((k) => present.has(k) && (WEB[k].eats || []).includes(id));
// The consequences of removing species: who loses all food (and goes, step by step), who loses some, who loses an enemy
function webEffect(removed, withNew = false) {
  const present = new Set(WEB_IDS.filter((k) => (withNew || !WEB[k].extra) && !removed.includes(k)));
  const gone = [];
  for (let changed = true; changed;) {
    changed = false;
    for (const k of [...present]) {
      const e = WEB[k].eats; if (!e) continue;
      if (!e.some((f) => present.has(f))) { present.delete(k); gone.push(k); changed = true; }
    }
  }
  const out = new Set([...removed, ...gone]);
  const less = [...present].filter((k) => (WEB[k].eats || []).some((f) => out.has(f)));
  const freer = [...present].filter((k) => WEB_IDS.some((p) => out.has(p) && (WEB[p].eats || []).includes(k)));
  return { present, gone, less, freer };
}

// =========================================================================================
// The number pad (touch first; digits, Backspace and Enter work on a keyboard too)
// =========================================================================================
let activePad = null;
document.addEventListener('keydown', (e) => {
  if (!activePad || activePad.off || !activePad.host.isConnected) return;
  if (/^[0-9]$/.test(e.key)) activePad.press(e.key);
  else if (e.key === 'Backspace') activePad.press('del');
  else if (e.key === 'Enter') { e.preventDefault(); activePad.press('ok'); }
});
function numpad(host, { onSubmit, maxLen = 8, unit = '' }) {
  let val = '';
  host.innerHTML = `<div class="pad"><div class="padrow"><output class="padout">?</output>${unit ? `<span class="unit">${unit}</span>` : ''}</div>
    <div class="keys">${['1', '2', '3', '4', '5', 'del', '6', '7', '8', '9', '0', 'ok'].map((k) => `<button type="button" class="key${k === 'ok' ? ' ok' : ''}" data-k="${k}" aria-label="${k === 'del' ? 'Sudda' : k === 'ok' ? 'Svara' : k}">${k === 'del' ? '⌫' : k === 'ok' ? 'Svara' : k}</button>`).join('')}</div></div>`;
  const out = host.querySelector('.padout');
  const show = () => { out.textContent = val ? nf(+val) : '?'; };
  const pad = { host, off: false,
    press(k) {
      if (pad.off) return;
      if (k === 'del') val = val.slice(0, -1);
      else if (k === 'ok') { if (val !== '') onSubmit(+val); return; }
      else if (val.length < maxLen) val = (val === '0' ? '' : val) + k;
      show();
    },
    clear() { val = ''; show(); },
    lock() { pad.off = true; host.querySelectorAll('button').forEach((b) => { b.disabled = true; }); },
  };
  host.querySelector('.pad').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) pad.press(b.dataset.k); });
  activePad = pad; show();
  return pad;
}

// =========================================================================================
// Screens
// =========================================================================================
const myStore = makeStore('ekosystemet:');
const reached = myStore.get('reached', {});
const klar = myStore.get('klar', {});
for (const s of document.querySelectorAll('section.st')) {
  s.innerHTML = `<div class="head"><h2>${s.dataset.title}</h2><span class="lvl" id="${s.id}-lvl"></span></div>
    <div class="prog" id="${s.id}-prog"></div>
    <div class="split"><div class="taskbox card" id="${s.id}-task"></div>${s.classList.contains('nomodel') ? '' : `<div class="model card" id="${s.id}-model"></div>`}</div>`;
}
function showReach() {
  for (const id of ['pop', 'grow', 'energy', 'web', 'quiz']) {
    const el = $('reach-' + id); if (!el) continue;
    el.textContent = reached[id] ? `Högsta nivå: ${LV[reached[id]][0]}${klar[id] ? ' · klar ✓' : ''}` : '';
  }
}

// =========================================================================================
// The round: explore first, then six tasks that climb
// =========================================================================================
function round({ sid, gens, n = 6, model = null, explore = null, learned = '', discuss = '' }) {
  const box = $(sid + '-task'), prog = $(sid + '-prog'), badge = $(sid + '-lvl');
  const startLevel = Math.max(1, Math.min(3, (reached[sid] || 1) - 1));
  let level = sid === 'quiz' ? Math.max(2, startLevel) : startLevel;
  let top = level, got = 0, hintsAll = 0, streak = 0, bestStreak = 0, idx = 0, extras = 0, lastGen = null, alive = true, misses = 0;
  const plan = Array.from({ length: n }, () => ({ scored: true, res: null }));
  G.cleanups.push(() => { alive = false; activePad = null; model?.free(); });
  const setBadge = (l) => { badge.textContent = lvName(l); badge.classList.toggle('kluring', l === 4); };
  function drawProg() {
    const sym = { first: '✓', late: '↻', shown: '–' };
    prog.innerHTML = plan.map((s, k) => {
      const cls = s.res || (k === idx ? 'cur' : 'todo');
      const label = `${s.scored ? 'Uppgift' : 'Repetition'} ${k + 1}: ${s.res === 'first' ? 'rätt på första försöket' : s.res === 'late' ? 'rätt efter flera försök' : s.res === 'shown' ? 'lösningen visades' : k === idx ? 'nu' : 'kommer'}`;
      return `<span class="dot ${cls}${s.scored ? '' : ' rep'}" role="img" aria-label="${label}">${s.res ? sym[s.res] : k === idx ? '▸' : '·'}</span>`;
    }).join('') + (streak >= 2 ? `<span class="streak">🔥 ${streak} i rad</span>` : '');
  }
  function pickGen(lv) { const list = gens[lv]; let g = pick(list); if (list.length > 1 && g === lastGen) g = pick(list.filter((x) => x !== lastGen)); return g; }

  function showTask() {
    if (!alive) return;
    const slot = plan[idx];
    if (!slot.level) slot.level = level;
    if (!slot.gen) slot.gen = pickGen(slot.level);
    lastGen = slot.gen;
    const lv = slot.level; const t = slot.gen(lv);
    if (window.__ekoDebug) window.__ekoDebug.t = t;   // read only by the automated test run
    top = Math.max(top, lv); setBadge(lv); drawProg();
    if (model) { model.lock(!t.free); if (t.model) t.model(model); else model.idle(); }
    const no = plan.slice(0, idx + 1).filter((s) => s.scored).length;
    box.innerHTML = `<p class="kicker">${slot.scored ? `Uppgift ${no} av ${n}` : '↻ Repetition: en liknande uppgift igen (räknas inte)'}${lv === 4 ? ' · <span class="klu">Kluring</span>' : ''}${t.utm ? ' · <span class="klu">Utmaning</span>' : ''}</p>
      <div class="prompt">${t.prompt}</div><div class="answer"></div><div class="hints"></div>
      <p class="feedback" aria-live="polite"></p>
      <div class="row actions"><button type="button" class="ghost hintbtn"></button><button type="button" class="primary next" hidden>Nästa</button></div>`;
    const ans = box.querySelector('.answer'), fb = box.querySelector('.feedback'), hb = box.querySelector('.hintbtn'), nx = box.querySelector('.next'), hl = box.querySelector('.hints');
    let attempts = 0, hints = 0, over = false, pad = null;
    const tries = t.tries || 2;
    const H = (h) => (typeof h === 'function' ? h() : h);
    const hintLabel = () => { hb.textContent = `💡 Ledtråd ${hints + 1} av ${t.hints.length}`; hb.hidden = hints >= t.hints.length; };
    hintLabel();
    hb.onclick = () => { if (over) return; hl.insertAdjacentHTML('beforeend', `<p class="hint"><b>Ledtråd ${hints + 1}:</b> ${H(t.hints[hints])}</p>`); hints++; hintsAll++; sk('hint'); hintLabel(); };
    function lockAll() { over = true; hb.hidden = true; pad?.lock(); ans.querySelectorAll('button').forEach((b) => { b.disabled = true; }); }
    function right(extra = '') { if (over) return; lockAll(); G.feedback(fb, true, `<b>✓ Rätt!</b> ${extra}${H(t.why)}`); end(attempts === 0 ? 'first' : 'late'); }
    function wrong(msg) {
      if (over) return; attempts++; sk('hint');
      if (attempts >= tries) {
        lockAll(); t.reveal?.(ans);
        G.feedback(fb, false, `<b>✗ ${msg || 'Inte riktigt.'}</b><br><b>Så här är det:</b> ${H(t.solution) || ''} ${H(t.why)}`);
        end('shown');
      } else G.feedback(fb, false, `<b>✗ ${msg || 'Inte riktigt.'}</b> Prova igen – eller ta en ledtråd.`);
      pad?.clear();
    }
    function end(res) {
      slot.res = res;
      if (slot.scored && res === 'first') got++;
      if (res === 'first') { streak++; bestStreak = Math.max(bestStreak, streak); misses = 0; } else streak = 0;
      if (res === 'first' && hints <= 1) level = Math.min(4, lv + 1);
      else if (res === 'shown' || attempts >= 2) { misses++; level = Math.max(1, lv - 1); }
      else level = lv;
      if (slot.scored && res !== 'first' && extras < 2) { plan.push({ scored: false, level: lv, gen: slot.gen, res: null }); extras++; }
      if (model && t.after) { model.lock(false); t.after(model); }
      drawProg();
      nx.hidden = false; nx.textContent = idx < plan.length - 1 ? 'Nästa uppgift →' : 'Se resultatet';
      nx.onclick = () => { idx++; if (idx < plan.length) showTask(); else done(); };
    }
    const checkNum = (v) => { const r = t.check(v); return r === true ? right() : wrong(r); };
    if (t.kind === 'num') pad = numpad(ans, { maxLen: t.maxLen || 8, unit: t.unit || '', onSubmit: checkNum });
    else if (t.kind === 'choice') {
      ans.innerHTML = '<div class="choices"></div>'; const c = ans.firstChild;
      const opts = t.options.map((o, k) => ({ ...(typeof o === 'string' ? { t: o } : o), ok: k === 0 }));
      for (const o of shuffle(opts)) {
        const b = document.createElement('button'); b.type = 'button'; b.innerHTML = o.t; b.dataset.ok = o.ok ? '1' : '';
        b.onclick = () => {
          if (over || b.classList.contains('wrong')) return;
          if (o.ok) { b.classList.add('right'); right(); } else { b.classList.add('wrong'); wrong(o.miss); if (over) c.querySelector('[data-ok="1"]').classList.add('right'); }
        };
        c.append(b);
      }
    } else if (t.kind === 'chips') {
      ans.innerHTML = `<div class="chips">${t.items.map((x, k) => `<button type="button" class="chip tog" data-k="${k}" aria-pressed="false">${x}</button>`).join('')}</div><button type="button" class="primary submit">Svara</button>`;
      ans.querySelectorAll('.tog').forEach((b) => { b.onclick = () => { if (!over) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); }; });
      ans.querySelector('.submit').onclick = () => {
        if (over) return;
        const sel = [...ans.querySelectorAll('.tog[aria-pressed="true"]')].map((b) => t.items[+b.dataset.k]);
        if (!sel.length && !t.allowNone) { G.feedback(fb, false, 'Markera minst en art först.'); return; }
        const r = t.check(sel); r === true ? right() : wrong(r);
      };
      t.reveal = () => ans.querySelectorAll('.tog').forEach((b) => b.setAttribute('aria-pressed', String(t.right.includes(t.items[+b.dataset.k]))));
    } else if (t.kind === 'order') {
      // tap the pieces in order; the chain grows; Ångra takes the last one back
      let seq = [];
      ans.innerHTML = '<ol class="chain" aria-live="polite"></ol><div class="chips pieces"></div><div class="row"><button type="button" class="ghost undo">↶ Ångra</button><button type="button" class="primary submit">Svara</button></div>';
      const ol = ans.querySelector('.chain'), pc = ans.querySelector('.pieces');
      const draw = () => {
        ol.innerHTML = seq.length ? seq.map((x) => `<li>${x}</li>`).join('') : `<li class="empty">Tryck på ${t.first || 'den första'}</li>`;
        pc.innerHTML = t.items.filter((x) => !seq.includes(x)).map((x) => `<button type="button" class="chip piece">${x}</button>`).join('');
      };
      pc.onclick = (e) => { const b = e.target.closest('.piece'); if (!b || over) return; seq.push(b.textContent); draw(); };
      ans.querySelector('.undo').onclick = () => { if (!over) { seq.pop(); draw(); } };
      ans.querySelector('.submit').onclick = () => {
        if (over) return;
        if (seq.length < t.items.length) { G.feedback(fb, false, `Lägg alla ${t.items.length} i kedjan först.`); return; }
        const r = t.check(seq); if (r === true) right(); else { wrong(r); if (!over) { seq = []; draw(); } }
      };
      t.reveal = () => { seq = [...t.right]; draw(); };
      draw();
    } else if (t.kind === 'live') {
      // the answer is what the pupil builds in the model; the button checks it
      ans.innerHTML = `<p class="tip">${t.tip}</p><button type="button" class="primary submit">${t.checkLabel || 'Kolla'}</button>`;
      ans.querySelector('.submit').onclick = () => { if (over) return; const r = t.check(model); if (r === true) right(t.praise ? H(t.praise) + ' ' : ''); else wrong(r); };
    } else if (t.kind === 'steps') {
      let k = 0, miss = 0, helped = false;
      ans.innerHTML = '<div class="lines"></div><div class="steppad"></div>';
      const lines = ans.querySelector('.lines');
      const draw = () => { lines.innerHTML = t.steps.map((s, j) => (j < k ? `<p class="line done">✓ ${s.done}</p>` : j === k ? `<p class="line cur">${s.ask}</p>` : '')).join(''); };
      const step = () => {
        k++; miss = 0; draw(); pad.clear();
        if (k < t.steps.length) return;
        if (helped) { lockAll(); G.feedback(fb, false, `<b>Klart – men några steg fick du hjälp med.</b> ${H(t.why)}`); end('shown'); } else right();
      };
      draw();
      pad = numpad(ans.querySelector('.steppad'), { maxLen: 9, onSubmit: (v) => {
        if (over) return; const s = t.steps[k];
        if (v === s.answer) { fb.className = 'feedback'; fb.innerHTML = ''; G.tone(700, 0.1, 0.12); step(); return; }
        attempts++; miss++; sk('hint');
        if (miss >= 2) { helped = true; G.feedback(fb, false, `<b>✗ ${s.miss(v)}</b> Rätt svar är ${nf(s.answer)} – vi fortsätter.`); step(); } else { G.feedback(fb, false, `<b>✗ ${s.miss(v)}</b> Prova igen.`); pad.clear(); }
      } });
    }
  }

  function done() {
    const bonus = hintsAll === 0 && got >= n - 2 ? 1 : 0;
    reached[sid] = Math.max(reached[sid] || 0, top); myStore.set('reached', reached);
    if (bestStreak >= 4) { klar[sid] = true; myStore.set('klar', klar); }
    badge.textContent = `Högsta nivå: ${LV[top][0]}`; badge.classList.toggle('kluring', top === 4); drawProg();
    model?.lock(false);
    G.finish(sid, got + bonus, n + 1, box, `stjärnor<br><span class="sub">${got} av ${n} rätt på första försöket${bonus ? ' + 1 ⭐ för att du klarade dig utan ledtrådar' : hintsAll ? ` · ${hintsAll} ${hintsAll === 1 ? 'ledtråd' : 'ledtrådar'}` : ''}. Högsta nivå: <b>${lvName(top)}</b>.${bestStreak >= 4 ? ' Stationen är klar ✓ (minst fyra rätt i rad).' : ' Fyra rätt i rad gör stationen klar.'}</span>
      <p class="learned"><b>Det här kan du nu:</b> ${learned}</p>${discuss ? `<p class="discuss"><b>Diskutera – vad tycker du, och varför?</b> ${discuss}</p>` : ''}`);
    showReach();
  }

  function startExplore() {
    model.lock(false); model.reset(); badge.textContent = 'Utforska'; badge.classList.remove('kluring'); prog.innerHTML = '';
    box.innerHTML = `<p class="kicker">Utforska först</p><div class="prompt">${explore.text}</div>
      <div class="predict"><p class="pq"><b>Förutsäg:</b> ${explore.q}</p><div class="choices"></div><p class="feedback" aria-live="polite"></p></div>
      <button type="button" class="primary go">Starta utmaningen →</button>`;
    const c = box.querySelector('.choices'), fb = box.querySelector('.feedback'); let said = false;
    explore.options.forEach((o, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = o; b.dataset.ok = k ? '' : '1';
      b.onclick = () => {
        if (said) return; said = true;
        c.querySelectorAll('button').forEach((x) => { x.disabled = true; if (x.dataset.ok) x.classList.add('right'); });
        if (k) b.classList.add('wrong');
        fb.className = 'feedback ' + (k ? 'no' : 'ok');
        fb.innerHTML = `${k ? '<b>Inte riktigt – men bra att du gissade först.</b>' : '<b>✓ Bra förutsägelse!</b>'} ${explore.why}`;
        explore.after?.(model);
      };
      c.append(b);
    });
    shuffle([...c.children]).forEach((b) => c.append(b));
    box.querySelector('.go').onclick = () => showTask();
  }
  if (explore && model) startExplore(); else showTask();
}

// =========================================================================================
// A line chart in SVG (shared by two models); a year slider reads values off it
// =========================================================================================
const CW = 420, CH = 250, CL = 46, CR = 46, CT = 14, CB = 34;
const cx = (t, years) => CL + (t / years) * (CW - CL - CR);
const cy = (v, max) => CT + (1 - Math.min(v, max) / max) * (CH - CT - CB);
function niceMax(v) { const p = 10 ** Math.floor(Math.log10(Math.max(v, 1))); for (const s of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (s * p >= v) return s * p; return 10 * p; }
function drawChart(svg, { years, series, hline = null, cur = null, xlab = 'år' }) {
  let h = `<rect x="${CL}" y="${CT}" width="${CW - CL - CR}" height="${CH - CT - CB}" class="plot"/>`;
  for (let t = 0; t <= years; t += 10) h += `<line x1="${cx(t, years)}" x2="${cx(t, years)}" y1="${CT}" y2="${CH - CB}" class="grid"/><text x="${cx(t, years)}" y="${CH - CB + 17}" class="tick" text-anchor="middle">${t}</text>`;
  h += `<text x="${CW - CR}" y="${CH - 2}" class="tick" text-anchor="end">${xlab}</text>`;
  series.forEach((s, k) => {
    const side = k === 0 ? 'l' : 'r';
    for (const f of [0, 0.5, 1]) {
      const y = cy(s.max * f, s.max);
      if (k === 0) h += `<line x1="${CL}" x2="${CW - CR}" y1="${y}" y2="${y}" class="grid"/>`;
      h += `<text x="${side === 'l' ? CL - 5 : CW - CR + 5}" y="${y + 4}" class="tick ${s.cls}" text-anchor="${side === 'l' ? 'end' : 'start'}">${nf(s.max * f)}</text>`;
    }
  });
  if (hline) h += `<line x1="${CL}" x2="${CW - CR}" y1="${cy(hline.v, hline.max)}" y2="${cy(hline.v, hline.max)}" class="kline"/><text x="${CL + 6}" y="${cy(hline.v, hline.max) - 6}" class="klab">${hline.label}</text>`;
  for (const s of series) {
    const pts = s.v.map((v, t) => `${cx(t, years).toFixed(1)},${cy(v, s.max).toFixed(1)}`).join(' ');
    h += `<polyline points="${pts}" class="ln ${s.cls}"/>`;
    if (s.clip) { const t = s.v.findIndex((v) => v > s.max); if (t >= 0) h += `<text x="${cx(t, years)}" y="${CT + 14}" class="klab ${s.cls}" text-anchor="middle">↑</text>`; }
  }
  if (cur !== null) {
    h += `<line x1="${cx(cur, years)}" x2="${cx(cur, years)}" y1="${CT}" y2="${CH - CB}" class="cur"/>`;
    for (const s of series) h += `<circle cx="${cx(cur, years)}" cy="${cy(s.v[cur], s.max)}" r="5" class="pt ${s.cls}"/>`;
  }
  svg.innerHTML = h;
}
// tap or drag on the chart moves the year slider
function chartScrub(svg, slider, years) {
  const set = (e) => {
    const r = svg.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * CW;
    const t = Math.round((x - CL) / (CW - CL - CR) * years); slider.value = String(Math.max(0, Math.min(years, t))); slider.dispatchEvent(new Event('input'));
  };
  let down = false;
  svg.addEventListener('pointerdown', (e) => { if (slider.disabled) return; down = true; svg.setPointerCapture?.(e.pointerId); set(e); });
  svg.addEventListener('pointermove', (e) => { if (down) set(e); });
  svg.addEventListener('pointerup', () => { down = false; }); svg.addEventListener('pointercancel', () => { down = false; });
}
function slider(id, label, min, max, step, val, show) {
  return `<label class="sl" for="${id}"><span>${label}: <b id="${id}-v">${show(val)}</b></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
}

// =========================================================================================
// Model 1: hares and lynx over 60 years
// =========================================================================================
function PopModel(el) {
  const DEF = { r: 1, K: 2000, m: 0.35, lynx: true };
  let p = { ...DEF }, cur = 0, run = null;
  el.innerHTML = `<p class="tlabel">Modell: skogsharar och lodjur i ett skogsområde</p>
    <div class="legend"><span><svg viewBox="0 0 30 10" aria-hidden="true"><line x1="0" x2="30" y1="5" y2="5" class="ln hare"/></svg> harar (vänster skala)</span><span><svg viewBox="0 0 30 10" aria-hidden="true"><line x1="0" x2="30" y1="5" y2="5" class="ln lynx"/></svg> lodjur (höger skala)</span></div>
    <svg class="chart" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="Diagram: antal harar och lodjur år för år"></svg>
    <p class="readout" aria-live="polite"></p>
    ${slider('pop-t', 'Läs av år', 0, POP_YEARS, 1, 0, (v) => v)}
    <div class="sliders">
      ${slider('pop-r', 'Harens tillväxt r', 0.5, 2, 0.1, DEF.r, (v) => d1(+v))}
      ${slider('pop-K', 'Bärförmåga K (mat för harar)', 500, 2000, 100, DEF.K, (v) => nf(+v))}
      ${slider('pop-m', 'Lodjurens dödlighet m', 0.2, 0.9, 0.05, DEF.m, (v) => d1(+v))}
    </div>
    <div class="row tools"><button type="button" class="tog lynxbtn" aria-pressed="true">Lodjur finns: ja</button><button type="button" class="ghost resetbtn">Återställ</button></div>
    <p class="mnote lock" hidden>Reglagen är låsta i den här uppgiften – år-reglaget går att använda.</p>`;
  const svg = el.querySelector('svg.chart'), ro = el.querySelector('.readout'), ts = el.querySelector('#pop-t'), lb = el.querySelector('.lynxbtn'), ln = el.querySelector('.lock');
  const ctl = { r: el.querySelector('#pop-r'), K: el.querySelector('#pop-K'), m: el.querySelector('#pop-m') };
  chartScrub(svg, ts, POP_YEARS);
  function render() {
    run = popSim(p);
    const H = run.map((x) => x[0]), L = run.map((x) => x[1]);
    const hm = niceMax(Math.max(...H) * 1.05), lm = niceMax(Math.max(10, ...L) * 1.05);
    drawChart(svg, { years: POP_YEARS, series: [{ v: H, max: hm, cls: 'hare' }, { v: L, max: lm, cls: 'lynx' }], cur });
    ro.innerHTML = `År <b>${cur}</b>: <b>${nf(H[cur])}</b> harar · <b>${nf(L[cur])}</b> lodjur`;
    for (const k of ['r', 'K', 'm']) { ctl[k].value = String(p[k]); el.querySelector(`#pop-${k}-v`).textContent = k === 'K' ? nf(p.K) : d1(p[k]); }
    lb.setAttribute('aria-pressed', String(p.lynx)); lb.textContent = `Lodjur finns: ${p.lynx ? 'ja' : 'nej'}`;
    api.onChange?.();
  }
  for (const k of ['r', 'K', 'm']) ctl[k].addEventListener('input', () => { p[k] = +ctl[k].value; render(); });
  ts.addEventListener('input', () => { cur = +ts.value; el.querySelector('#pop-t-v').textContent = cur; render(); });
  lb.onclick = () => { p.lynx = !p.lynx; render(); };
  el.querySelector('.resetbtn').onclick = () => { p = { ...DEF }; render(); };
  const api = {
    get p() { return { ...p }; }, get run() { return run; },
    set(q) { p = { ...DEF, ...q }; render(); },
    reset() { p = { ...DEF }; cur = 0; ts.value = '0'; el.querySelector('#pop-t-v').textContent = 0; render(); },
    lock(on) { for (const c of Object.values(ctl)) c.disabled = on; lb.disabled = on; el.querySelector('.resetbtn').disabled = on; ln.hidden = !on; el.querySelector('.sliders').hidden = on; el.querySelector('.tools').hidden = on; },
    idle() { this.set({}); }, free() { api.onChange = null; }, onChange: null,
  };
  render();
  return api;
}

// =========================================================================================
// Model 2: logistic growth year by year
// =========================================================================================
function GrowModel(el) {
  const DEF = { r: 0.5, K: 1000, N0: 20, free: false };
  let p = { ...DEF }, cur = 0, run = null;
  el.innerHTML = `<p class="tlabel">Modell: en population år för år</p>
    <div class="legend"><span><svg viewBox="0 0 30 10" aria-hidden="true"><line x1="0" x2="30" y1="5" y2="5" class="ln hare"/></svg> antal individer</span><span><svg viewBox="0 0 30 10" aria-hidden="true"><line x1="0" x2="30" y1="5" y2="5" class="kline"/></svg> bärförmågan K</span></div>
    <svg class="chart" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="Diagram: populationens storlek år för år"></svg>
    <p class="readout" aria-live="polite"></p>
    ${slider('gr-t', 'Läs av år', 0, GROW_YEARS, 1, 0, (v) => v)}
    <div class="sliders">
      ${slider('gr-r', 'Tillväxt r', 0.1, 2.8, 0.1, DEF.r, (v) => d1(+v))}
      ${slider('gr-K', 'Bärförmåga K', 200, 2000, 100, DEF.K, (v) => nf(+v))}
      ${slider('gr-N0', 'Antal från början', 10, 400, 10, DEF.N0, (v) => nf(+v))}
    </div>
    <div class="row tools"><button type="button" class="tog freebtn" aria-pressed="false">Utan gräns: nej</button><button type="button" class="ghost resetbtn">Återställ</button></div>
    <p class="mnote">Varje år: <b>nya = r · N · (1 − N/K)</b>. Andelen <b>(1 − N/K)</b> är det som finns "ledigt" av maten och platsen.</p>
    <p class="mnote lock" hidden>Reglagen är låsta i den här uppgiften – år-reglaget går att använda.</p>`;
  const svg = el.querySelector('svg.chart'), ro = el.querySelector('.readout'), ts = el.querySelector('#gr-t'), fb = el.querySelector('.freebtn'), ln = el.querySelector('.lock');
  const ctl = { r: el.querySelector('#gr-r'), K: el.querySelector('#gr-K'), N0: el.querySelector('#gr-N0') };
  chartScrub(svg, ts, GROW_YEARS);
  function render() {
    run = growSim(p);
    const max = p.free ? niceMax(p.K * 1.6) : niceMax(Math.max(p.K * 1.15, ...run));
    drawChart(svg, { years: GROW_YEARS, series: [{ v: run, max, cls: 'hare', clip: true }], hline: { v: p.K, max, label: `K = ${nf(p.K)}` }, cur });
    const N = run[cur], gain = cur < GROW_YEARS ? run[cur + 1] - N : null;
    ro.innerHTML = `År <b>${cur}</b>: <b>${nf(N)}</b> individer${gain !== null ? ` · året därpå ${gain >= 0 ? '+' : '−'}${nf(Math.abs(gain))}` : ''}`;
    for (const k of ['r', 'K', 'N0']) { ctl[k].value = String(p[k]); el.querySelector(`#gr-${k}-v`).textContent = k === 'r' ? d1(p.r) : nf(p[k]); }
    fb.setAttribute('aria-pressed', String(p.free)); fb.textContent = `Utan gräns: ${p.free ? 'ja' : 'nej'}`;
  }
  for (const k of ['r', 'K', 'N0']) ctl[k].addEventListener('input', () => { p[k] = +ctl[k].value; render(); });
  ts.addEventListener('input', () => { cur = +ts.value; el.querySelector('#gr-t-v').textContent = cur; render(); });
  fb.onclick = () => { p.free = !p.free; render(); };
  el.querySelector('.resetbtn').onclick = () => { p = { ...DEF }; render(); };
  const api = {
    get p() { return { ...p }; }, get run() { return run; },
    set(q) { p = { ...DEF, ...q }; render(); },
    reset() { p = { ...DEF }; cur = 0; ts.value = '0'; el.querySelector('#gr-t-v').textContent = 0; render(); },
    lock(on) { for (const c of Object.values(ctl)) c.disabled = on; fb.disabled = on; el.querySelector('.resetbtn').disabled = on; ln.hidden = !on; el.querySelector('.sliders').hidden = on; el.querySelector('.tools').hidden = on; },
    idle() { this.set({}); }, free() {},
  };
  render();
  return api;
}

// =========================================================================================
// Model 3: the energy pyramid
// =========================================================================================
const E_STOPS = [1000, 10000, 100000, 1000000];
function PyramidModel(el) {
  const DEF = { chain: 'ang', E: 100000, eff: 10, hide: false };
  let p = { ...DEF };
  el.innerHTML = `<p class="tlabel">Modell: energin i en näringskedja</p>
    <div class="tabs" role="tablist">${Object.entries(CHAINS).map(([k, c]) => `<button type="button" class="tab" role="tab" data-c="${k}" aria-selected="false">${c.name}</button>`).join('')}</div>
    <div class="pyr" aria-live="polite"></div>
    <div class="sliders">
      ${slider('en-E', 'Energi hos producenterna', 0, 3, 1, 2, (v) => nf(E_STOPS[+v]) + ' kJ')}
      ${slider('en-f', 'Andel som går vidare', 5, 20, 1, 10, (v) => v + ' %')}
    </div>
    <p class="mnote">Resten av energin i varje steg blir till största delen <b>värme</b> (cellandning), och en del äts aldrig eller smälts inte – den går till nedbrytarna.</p>
    <p class="mnote lock" hidden>Reglagen är låsta i den här uppgiften.</p>`;
  const pyr = el.querySelector('.pyr'), ln = el.querySelector('.lock');
  const cE = el.querySelector('#en-E'), cf = el.querySelector('#en-f');
  function render() {
    const list = CHAINS[p.chain].list; const f = p.eff / 100;
    const vals = list.map((_, i) => p.E * f ** i);
    pyr.innerHTML = list.map((name, i) => ({ name, i })).reverse().map(({ name, i }) => {
      const w = Math.max(1.5, 100 * vals[i] / p.E);
      return `${i < list.length - 1 ? `<p class="heat">↑ ${p.eff} % går vidare · ${100 - p.eff} % blir värme m.m.</p>` : ''}<div class="lvrow"><span class="lvname">${p.hide ? `Nivå ${i + 1}` : `<b>${name}</b> · nivå ${i + 1}`}</span><span class="lvval">${p.hide && i > 0 ? '? kJ' : `${d1(Math.round(vals[i] * 100) / 100)} kJ`}</span><div class="barwrap"><div class="ebar l${i}" style="width:${w}%"></div></div></div>`;
    }).join('');
    el.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.c === p.chain)));
    if (E_STOPS.includes(p.E)) cE.value = String(E_STOPS.indexOf(p.E)); el.querySelector('#en-E-v').textContent = nf(p.E) + ' kJ';
    cf.value = String(p.eff); el.querySelector('#en-f-v').textContent = p.eff + ' %';
  }
  el.querySelectorAll('.tab').forEach((b) => { b.onclick = () => { if (b.disabled) return; p.chain = b.dataset.c; render(); }; });
  cE.addEventListener('input', () => { p.E = E_STOPS[+cE.value]; render(); });
  cf.addEventListener('input', () => { p.eff = +cf.value; render(); });
  const api = {
    get p() { return { ...p }; },
    set(q) { p = { ...DEF, ...q }; render(); },
    reset() { p = { ...DEF }; render(); },
    lock(on) { cE.disabled = on; cf.disabled = on; el.querySelectorAll('.tab').forEach((b) => { b.disabled = on; }); ln.hidden = !on; el.querySelector('.sliders').hidden = on; el.querySelector('.tabs').hidden = on; },
    idle() { this.set({ hide: true }); }, free() {},
  };
  render();
  return api;
}

// =========================================================================================
// Model 4: the food web – tap a species to take it away; a new species can move in
// =========================================================================================
function WebModel(el) {
  let removed = [], withNew = false, locked = false;
  el.innerHTML = `<p class="tlabel">Modell: en förenklad näringsväv i en svensk skog</p>
    <svg class="web" viewBox="0 0 440 390" aria-label="Näringsväv. Tryck på en art för att ta bort den eller ta tillbaka den."></svg>
    <div class="legend wl"><span><b>✗</b> borttagen / försvinner</span><span><b>−</b> mindre mat</span><span><b>+</b> färre som äter den</span><span>pil: från maten till den som äter</span></div>
    <div class="row tools"><button type="button" class="tog newbtn" aria-pressed="false">Ny art: mårdhund</button><button type="button" class="ghost resetbtn">Återställ</button></div>
    <div class="rnote" aria-live="polite"></div>
    <p class="mnote lock" hidden>Väven är låst i den här uppgiften.</p>`;
  const svg = el.querySelector('svg.web'), note = el.querySelector('.rnote'), nb = el.querySelector('.newbtn'), ln = el.querySelector('.lock');
  const BW = 92, BH = 42;
  function render() {
    const fx = webEffect(removed, withNew);
    const out = new Set([...removed, ...fx.gone]);
    const shown = WEB_IDS.filter((k) => withNew || !WEB[k].extra);
    let h = `<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" class="arh"/></marker></defs>`;
    for (const k of shown) for (const f of WEB[k].eats || []) {
      const a = WEB[f], b = WEB[k]; const dead = out.has(k) || out.has(f);
      const y1 = a.y - (a.prod ? 24 : BH / 2), y2 = b.y + BH / 2 + 2;
      h += `<line x1="${a.x}" y1="${y1}" x2="${b.x}" y2="${y2}" class="edge${dead ? ' dead' : ''}" marker-end="url(#ar)"/>`;
    }
    for (const k of shown) {
      const s = WEB[k]; const hgt = s.prod ? 48 : BH;
      const st = removed.includes(k) ? 'rem' : fx.gone.includes(k) ? 'gone' : fx.less.includes(k) ? 'less' : fx.freer.includes(k) ? 'freer' : '';
      const mark = st === 'rem' || st === 'gone' ? '✗ ' : st === 'less' ? '− ' : st === 'freer' ? '+ ' : '';
      const lines = s.s || [s.n];
      const label = `${s.n}${st === 'rem' ? ', borttagen' : st === 'gone' ? ', försvinner' : st === 'less' ? ', mindre mat' : st === 'freer' ? ', färre som äter den' : ''}`;
      h += `<g class="nd ${st}${s.prod ? ' prod' : ''}${s.extra ? ' extra' : ''}" data-id="${k}" tabindex="0" role="button" aria-label="${label}">
        <rect class="hit" x="${s.x - 50}" y="${s.y - hgt / 2 - 8}" width="100" height="${hgt + 16}"/>
        <rect class="box" x="${s.x - BW / 2 - (lines.length > 1 ? 4 : 0)}" y="${s.y - hgt / 2}" width="${BW + (lines.length > 1 ? 8 : 0)}" height="${hgt}" rx="10"/>
        ${lines.map((t, i) => `<text x="${s.x}" y="${s.y + (lines.length > 1 ? (i ? 16 : -3) : 6)}">${i === 0 ? mark : ''}${t}</text>`).join('')}</g>`;
    }
    svg.innerHTML = h;
    const txt = [];
    if (removed.length) txt.push(`<p><b>Borttagen:</b> ${wlist(removed)}</p>`);
    if (fx.gone.length) txt.push(`<p><b>✗ Försvinner, ingen mat kvar:</b> ${wlist(fx.gone)}</p>`);
    if (fx.less.length) txt.push(`<p><b>− Mindre mat:</b> ${wlist(fx.less)}</p>`);
    if (fx.freer.length) txt.push(`<p><b>+ Färre som äter dem:</b> ${wlist(fx.freer)}</p>`);
    if (withNew) txt.push('<p><b>Mårdhunden</b> kommer från Östasien och har spridit sig i Europa. Här äter den sork och småfåglar – samma mat som flera andra arter.</p>');
    note.innerHTML = txt.join('') || '<p>Tryck på en art för att ta bort den. Tryck igen för att ta tillbaka den.</p>';
    nb.setAttribute('aria-pressed', String(withNew)); nb.textContent = `Ny art: mårdhund${withNew ? ' ✓' : ''}`;
    api.onChange?.();
  }
  const toggle = (id) => { if (locked) return; removed = removed.includes(id) ? removed.filter((x) => x !== id) : [...removed, id]; render(); };
  svg.addEventListener('click', (e) => { const g = e.target.closest('.nd'); if (g) toggle(g.dataset.id); });
  svg.addEventListener('keydown', (e) => { const g = e.target.closest('.nd'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(g.dataset.id); } });
  nb.onclick = () => { if (locked) return; withNew = !withNew; if (!withNew) removed = removed.filter((x) => x !== 'mard'); render(); };
  el.querySelector('.resetbtn').onclick = () => { if (locked) return; removed = []; render(); };
  const api = {
    get removed() { return [...removed]; }, get withNew() { return withNew; }, effect() { return webEffect(removed, withNew); },
    set({ rem = [], nw = false } = {}) { removed = [...rem]; withNew = nw; render(); },
    reset() { removed = []; withNew = false; render(); },
    lock(on) { locked = on; nb.disabled = on; el.querySelector('.resetbtn').disabled = on; ln.hidden = !on; el.classList.toggle('locked', on); el.querySelector('.tools').hidden = on; },
    idle() { this.set({}); }, free() { api.onChange = null; }, onChange: null,
  };
  render();
  return api;
}

// =========================================================================================
// Station 1: Rovdjur och byten
// =========================================================================================
// cyclic: clear swings with at least two hare peaks; calm: the curves have settled by year 60
function popCase(calm = false) {
  for (let tries = 0; ; tries++) {
    const p = calm ? { r: pick([1, 1.2, 1.5]), K: pick([1000, 1200, 1500]), m: pick([0.5, 0.6]), lynx: true }
      : { r: pick([0.8, 1, 1.2]), K: pick([1600, 1800, 2000]), m: pick([0.3, 0.35, 0.4]), lynx: true };
    const run = popSim(p); const H = run.map((x) => x[0]); const hp = peaks(H), lp = peaks(run.map((x) => x[1]));
    if (!(hp.length >= 2 && lp.length >= 1 && lp[0] > hp[0] && eqL(p) > 5)) continue;
    if (calm) { const tail = H.slice(50); if (Math.max(...tail) - Math.min(...tail) > 0.03 * eqH(p) && tries < 50) continue; }
    else if (H[hp[1]] - Math.min(...H.slice(hp[0], hp[1])) < 0.2 * eqH(p) && tries < 50) continue;
    return { p, run, hp, lp };
  }
}
const POP_HINT_READ = 'Dra i år-reglaget (eller på grafen) och läs av siffrorna under grafen.';
function gPeakFirst() {
  const { p, hp, lp } = popCase();
  return { kind: 'choice', model: (m) => m.set(p),
    prompt: 'Grafen visar harar (heldragen linje) och lodjur (streckad). Vilken art når sin <b>första topp</b> först?',
    options: [`Haren – lodjuren toppar några år senare`, { t: 'Lodjuret – harana toppar senare', miss: `Läs av: harana toppar år ${hp[0]}, lodjuren år ${lp[0]}.` }, { t: 'Båda samma år', miss: 'Dra i år-reglaget och jämför åren för topparna.' }],
    hints: [POP_HINT_READ, 'Vad behöver lodjuren för att kunna föda många ungar?', `Harana har sin topp år ${hp[0]}. Kolla lodjuren.`],
    why: `Harana toppar år ${hp[0]} och lodjuren år ${lp[0]}. Lodjuren behöver gott om harar för att överleva och få ungar – därför ökar de <i>efter</i> harana, och de fortsätter att äta när harana redan minskar.` };
}
function gReadLynxPeak() {
  const { p, lp } = popCase();
  return { kind: 'num', unit: 'år', model: (m) => m.set(p),
    prompt: 'Vilket år når <b>lodjuren</b> sin första topp? Läs av i modellen.',
    check: (v) => (Math.abs(v - lp[0]) <= 1 ? true : v < lp[0] ? 'För tidigt – lodjuren ökar fortfarande då.' : 'För sent – då har lodjuren redan börjat minska.'),
    hints: [POP_HINT_READ, 'En topp är året då kurvan slutar gå uppåt och börjar gå nedåt.', `Titta mellan år ${Math.max(0, lp[0] - 4)} och ${lp[0] + 4}.`],
    solution: `Lodjuren toppar år ${lp[0]}.`, why: 'Lodjuren fortsätter att öka så länge det finns fler harar än de behöver – sedan minskar de.' };
}
function gAfterPeak() {
  const { p } = popCase();
  return { kind: 'choice', model: (m) => m.set(p),
    prompt: 'Harana har just nått sin högsta topp. Vad händer de närmaste åren?',
    options: ['Lodjuren fortsätter att öka en tid, och harana minskar', { t: 'Båda arterna minskar direkt', miss: 'Följ den streckade linjen efter harens topp – vad gör den?' }, { t: 'Harana fortsätter att öka eftersom de är så många', miss: 'Många harar betyder mycket mat för lodjuren – och mindre mat per hare.' }, { t: 'Inget händer – de har nått jämvikt', miss: 'Jämvikt syns som platta kurvor. Här svänger de fortfarande.' }],
    hints: [POP_HINT_READ, 'Många harar = mycket mat för lodjuren.', 'Fler lodjur äter fler harar.'],
    why: 'Med många harar får lodjuren gott om mat och fler ungar. Fler lodjur äter fler harar – och samtidigt räcker harens egen mat sämre. Harana minskar, och efter ett tag minskar lodjuren också.' };
}
function gNoLynx() {
  const K = pick([1000, 1200, 1500, 1800]); const p = { r: 1, K, m: 0.5, lynx: true };
  return { kind: 'choice', model: (m) => m.set(p), after: (m) => m.set({ ...p, lynx: false }),
    prompt: `Förutsäg först, testa sedan: alla lodjur försvinner. Harens bärförmåga är <b>${nf(K)}</b>. Vad händer med harana på lång sikt?`,
    options: [`De ökar tills de når ungefär ${nf(K)} och stannar där`, { t: 'De ökar utan slut', miss: 'Utan rovdjur finns det ändå en broms: maten.' }, { t: 'De minskar – ingen håller ordning på dem', miss: 'Rovdjuren håller nere antalet; utan dem blir det fler, inte färre.' }, { t: 'De svänger upp och ner precis som förut', miss: 'Svängningarna kommer av samspelet med lodjuren.' }],
    hints: ['Vad är det som bromsar harana när det inte finns några rovdjur?', 'Bärförmågan är hur många som maten räcker till.', `Slå av lodjuren i modellen och dra år-reglaget till slutet.`],
    why: `Utan rovdjur bromsas harana bara av maten. Ju närmare bärförmågan ${nf(K)} de kommer, desto mindre ledig mat finns och desto långsammare växer de – grafen planar ut.` };
}
function gEqH() {
  const { p, run } = popCase(true); const H = run[POP_YEARS][0];
  return { kind: 'num', unit: 'harar', model: (m) => m.set(p),
    prompt: 'Efter många år svänger kurvorna allt mindre och stannar till slut. Kring vilket antal <b>harar</b> stannar de? (Svara med ett ungefärligt tal.)',
    check: (v) => (Math.abs(v - H) <= Math.max(15, H * 0.05) ? true : 'Läs av i slutet av grafen, år 50–60.'),
    hints: [POP_HINT_READ, 'Dra år-reglaget till år 60.', `Svaret ligger mellan ${nf(H - 60)} och ${nf(H + 60)}.`],
    solution: `Ungefär ${nf(H)} harar.`, why: `Svängningarna dämpas och båda arterna stannar i en jämvikt: ungefär ${nf(H)} harar och ${nf(run[POP_YEARS][1])} lodjur. Där föds lika många som dör av varje art.` };
}
function gHunt() {
  const base = { r: 1, K: 1500, m: 0.4, lynx: true }, hi = { ...base, m: 0.7 };
  return { kind: 'choice', model: (m) => m.set(base), after: (m) => m.set(hi), free: false,
    prompt: 'Människor börjar jaga lodjur, så att fler lodjur dör varje år (dödligheten <i>m</i> ökar från 0,4 till 0,7). Vad händer på lång sikt i modellen?',
    options: ['Fler harar och färre lodjur', { t: 'Färre harar och färre lodjur', miss: 'Färre lodjur äter färre harar.' }, { t: 'Inget ändras – det jämnar ut sig', miss: 'Testa i modellen efteråt: jämvikten flyttas.' }, { t: 'Lodjuren dör alltid ut', miss: 'Inte här: med 0,7 räcker harana fortfarande till några lodjur.' }],
    hints: ['Vad händer med harana om färre av dem blir uppätna?', 'Ett lodjur som riskerar att dö oftare behöver mer mat för att arten ska klara sig.', 'Jämförelse: med m = 0,4 blir det 400 harar, med m = 0,7 blir det …'],
    why: `I modellen blir det ${nf(eqH(base))} → ${nf(eqH(hi))} harar och ${nf(eqL(base))} → ${nf(eqL(hi))} lodjur. När lodjur dör oftare krävs det fler harar för att lodjuren ska kunna ersätta dem som dör – och färre lodjur hinner äta upp harana.` };
}
function gMoreFood() {
  const K = pick([800, 1000]); const a = { r: 1, K, m: 0.5, lynx: true }, b = { ...a, K: 2 * K };
  return { kind: 'choice', model: (m) => m.set(a), after: (m) => m.set(b),
    prompt: `Harana får dubbelt så mycket mat (bärförmågan ökar från ${nf(K)} till ${nf(2 * K)}). Vad händer på lång sikt i modellen? Förutsäg först – modellen visar svaret efteråt.`,
    options: ['Lika många harar som förut, men fler lodjur', { t: 'Dubbelt så många harar', miss: 'Det vore sant utan lodjur. Men vem äter upp de extra harana?' }, { t: 'Fler harar och lika många lodjur', miss: 'Mer mat för harar blir mer mat för lodjur.' }, { t: 'Färre lodjur, eftersom harana springer ifrån', miss: 'Det finns ingen sådan effekt i modellen.' }],
    hints: ['Vem drar nytta av de extra harana?', 'Lodjuren blir fler så länge det finns fler harar än de behöver.', 'Antalet harar i jämvikt bestäms av vad lodjuren behöver för att klara sig.'],
    why: `I modellen stannar harana vid ${nf(eqH(a))} båda gångerna, medan lodjuren ökar från ${nf(eqL(a))} till ${nf(eqL(b))}. Den extra maten blir till fler lodjur. Ett överraskande resultat – i verkligheten finns fler faktorer, men tanken att rovdjuren "tar" överskottet är viktig.` };
}
function gPropM() {
  const m1 = pick([0.4, 0.5]), m2 = pick([0.6, 0.7, 0.8]);
  return { kind: 'num', unit: 'harar', free: true, model: (m) => m.set({ r: 1, K: 2000, m: m1 }),
    prompt: `I modellen stannar harana vid <b>${nf(1000 * m1)}</b> när lodjurens dödlighet är ${d1(m1)}. Hur många harar blir det i jämvikt om dödligheten blir <b>${d1(m2)}</b>? Inget annat ändras.`,
    check: (v) => (v === 1000 * m2 ? true : v === 1000 * m1 ? 'Antalet ändras – testa med reglaget.' : 'Testa i modellen eller leta efter ett mönster.'),
    hints: ['Testa några olika dödligheter i modellen och läs av i slutet.', `Jämför ${d1(m1)} och ${nf(1000 * m1)}. Ser du ett samband?`, 'Antalet harar i jämvikt är 1 000 · m.'],
    solution: `${nf(1000 * m2)} harar.`, why: `Jämvikten för harana är proportionell mot lodjurens dödlighet: H = 1 000 · m. Ett lodjur som riskerar att dö oftare behöver fler harar omkring sig för att arten ska gå jämnt ut.` };
}
function gPeriod() {
  const { p, hp } = popCase(); const per = hp[1] - hp[0];
  return { kind: 'num', unit: 'år', model: (m) => m.set(p),
    prompt: 'Hur många år går det mellan harens <b>första och andra topp</b>?',
    check: (v) => (Math.abs(v - per) <= 1 ? true : 'Leta upp båda topparna och räkna skillnaden mellan åren.'),
    hints: [POP_HINT_READ, `Den första toppen är år ${hp[0]}.`, `Den andra toppen ligger mellan år ${hp[1] - 3} och ${hp[1] + 3}.`],
    solution: `Topparna är år ${hp[0]} och år ${hp[1]}: ${per} år.`, why: `Tiden mellan topparna kallas periodtid. Verkliga harar och lodjur i Kanada svänger med ungefär tio år – modellen får liknande rytmer, men dess svängningar dämpas medan de verkliga fortsätter.` };
}
function gLynxSteps() {
  for (;;) {
    const p = { r: pick([1, 1.5, 2]), K: pick([1000, 1500, 2000]), m: pick([0.3, 0.4, 0.5, 0.6, 0.75]) };
    const H = eqH(p), L = Math.round(eqL(p) * 1000) / 1000;
    if (H >= p.K || !Number.isInteger(L) || L < 5) continue;
    return { kind: 'steps', model: (m) => m.set(p),
      prompt: `I modellen gäller i jämvikt:<br><b>harar H = 1 000 · m</b> och <b>lodjur L = 100 · r · (1 − H/K)</b>.<br>Räkna ut jämvikten för r = ${d1(p.r)}, K = ${nf(p.K)} och m = ${d1(p.m)}. Kolla sedan mot grafen.`,
      steps: [{ ask: 'Harar H = ?', answer: H, done: `H = 1 000 · ${d1(p.m)} = ${nf(H)}`, miss: () => 'Multiplicera dödligheten med 1 000.' },
        { ask: 'Lodjur L = ?', answer: L, done: `L = 100 · ${d1(p.r)} · (1 − ${nf(H)}/${nf(p.K)}) = ${nf(L)}`, miss: () => `Räkna först 1 − ${nf(H)}/${nf(p.K)}, sedan gånger 100 · ${d1(p.r)}.` }],
      hints: ['Börja med harana – de beror bara på m.', `1 − ${nf(H)}/${nf(p.K)} = ${d1(Math.round((1 - H / p.K) * 1000) / 1000)}`, `100 · ${d1(p.r)} = ${nf(100 * p.r)}`],
      why: `Grafen slutar vid ${nf(H)} harar och ${nf(L)} lodjur. Formlerna fås av att ingen av arterna ökar eller minskar i jämvikt. Att harana inte beror på K är modellens överraskning: mer mat blir fler lodjur.` };
  }
}
function gPopChallenge() {
  const T = pick([60, 80, 100]);
  const test = (m) => { const run = m.run; const minH = Math.min(...run.map((x) => x[0])); const Lend = run[POP_YEARS][1]; return { minH, Lend }; };
  return { kind: 'live', free: true, utm: true, tries: 3, model: (m) => m.set({ r: 1, K: 1000, m: 0.5 }),
    prompt: `<b>Utmaning:</b> ställ in reglagen så att det finns minst <b>${T} lodjur</b> år 60 – och harana <b>aldrig blir färre än 150</b> under de 60 åren. Det finns flera vägar.`,
    tip: 'Ändra reglagen, titta på grafen och tryck på Kolla när du tror att det håller.',
    check: (m) => {
      const p = m.p; if (!p.lynx) return 'Lodjuren måste finnas med.';
      const { minH, Lend } = test(m);
      if (Lend < T) return `Det blir ${nf(Lend)} lodjur år 60 – för få.`;
      if (minH < 150) return `Harana går ned till ${nf(minH)} någon gång – för få.`;
      return true;
    },
    praise: () => 'Du hittade en väg.',
    hints: ['Vad ger lodjuren mer mat på lång sikt?', 'Högre bärförmåga K och snabbare tillväxt r ger fler lodjur i jämvikt.', 'Om dödligheten m blir för låg blir harana väldigt få i svackorna. Prova m runt 0,4–0,5 och K = 2 000.'],
    solution: `Till exempel r = 2, K = 2 000 och m = 0,5 ger ${nf(eqL({ r: 2, K: 2000, m: 0.5 }))} lodjur. Andra vägar: höj r eller K, och håll m kring 0,4–0,6.`,
    why: 'Lodjuren blir fler när harana växer snabbare eller har mer mat (L = 100 · r · (1 − H/K)). Men en låg dödlighet för lodjuren pressar harana långt ned i svackorna – ett exempel på att två mål kan dra åt olika håll.' };
}
const POP_GENS = { 1: [gPeakFirst, gReadLynxPeak, gAfterPeak], 2: [gNoLynx, gEqH, gHunt], 3: [gMoreFood, gPropM, gPeriod], 4: [gLynxSteps, gPopChallenge] };

// =========================================================================================
// Station 2: Bärförmåga
// =========================================================================================
function gDouble() {
  const N0 = pick([20, 25, 30, 40, 50, 60]), y = ri(3, 5);
  return { kind: 'num', model: (m) => m.set({ r: 1, K: 2000, N0, free: true }),
    prompt: `Ett par råttor sprids till en ö utan fiender. Populationen är ${N0} och <b>fördubblas varje år</b>. Hur många är de efter ${y} år, om inget bromsar?`,
    check: (v) => (v === N0 * 2 ** y ? true : v === N0 * 2 * y ? `Det där är ${N0} + ${N0} · ${2 * y - 1} … fördubbling betyder gånger 2 varje år, inte plus.` : 'Räkna år för år.'),
    hints: ['Fördubbla år för år.', `År 1: ${N0 * 2}, år 2: ${N0 * 4} …`, `${N0} · 2<sup>${y}</sup>`],
    solution: `${N0} · 2<sup>${y}</sup> = ${nf(N0 * 2 ** y)}.`, why: `Fördubbling varje år är <b>exponentiell</b> tillväxt: ${N0} · 2<sup>${y}</sup> = ${nf(N0 * 2 ** y)}. Efter 20 år skulle det vara över 20 miljoner – det är därför ingen population kan växa så länge.` };
}
function gShape() {
  return { kind: 'choice', model: (m) => m.set({ r: 0.6, K: 1500, N0: 20 }),
    prompt: 'En population börjar liten i en miljö där maten räcker till högst ett visst antal (bärförmågan). Hur ser kurvan ut med tiden?',
    options: ['Långsamt först, sedan snabbt, sedan planar den ut (en S-kurva)', { t: 'Rak linje uppåt tills den slår i taket', miss: 'Tillväxten är inte lika stor varje år – den beror på hur många som finns och hur mycket ledigt det är.' }, { t: 'Allt snabbare för evigt (en J-kurva)', miss: 'Så är det bara utan begränsning – maten tar slut.' }, { t: 'Snabbt först, sedan rakt ned', miss: 'Den minskar inte bara för att den närmar sig taket.' }],
    hints: ['Hur många ungar föds när populationen är väldigt liten?', 'Hur mycket ledig mat finns nära bärförmågan?', 'Titta på grafen i modellen.'],
    why: 'I början är de få och ger få ungar, i mitten är de många och det finns ledig mat – snabbast tillväxt – och nära bärförmågan räcker maten inte till fler. Det blir en S-kurva (logistisk tillväxt).' };
}
function gWhyStop() {
  return { kind: 'choice', model: (m) => m.set({ r: 0.8, K: 1200, N0: 40 }),
    prompt: 'Varför slutar populationen att växa när den närmar sig bärförmågan?',
    options: ['Maten, platsen eller boplatserna räcker inte – fler dör eller färre ungar föds', { t: 'Djuren bestämmer sig för att få färre ungar', miss: 'Djur planerar inte så – men brist på mat ger färre och svagare ungar.' }, { t: 'Alla blir gamla samtidigt', miss: 'Åldern är blandad i en population.' }, { t: 'Bärförmågan är en lag som djuren måste följa', miss: 'Bärförmågan är inte en regel utan ett mått på hur mycket miljön räcker till.' }],
    hints: ['Vad är bärförmågan ett mått på?', 'Tänk på en skog med begränsat antal gömställen och begränsat med mat.', 'Födslar minus dödsfall …'],
    why: 'Bärförmågan beror på resurserna: mat, vatten, boplatser. När de inte räcker blir födslarna färre och dödsfallen fler, tills de tar ut varandra.' };
}
function growStepCase() {
  for (;;) {
    const K = pick([500, 1000, 2000]), f = pick([0.1, 0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8]), r = pick([0.5, 1, 0.2]);
    const N = K * f, free = Math.round((1 - f) * 100), dN = r * N * (1 - f);
    if (Number.isInteger(N) && Number.isInteger(dN) && dN > 0) return { K, f, r, N, free, dN };
  }
}
function gStep() {
  const { K, r, N, free, dN } = growStepCase();
  return { kind: 'steps', model: (m) => m.set({ r, K, N0: N }),
    prompt: `En population sorkar har <b>N = ${nf(N)}</b>, bärförmåga <b>K = ${nf(K)}</b> och tillväxt <b>r = ${d1(r)}</b>. Varje år: nya = r · N · (1 − N/K).`,
    steps: [{ ask: 'Hur många procent av bärförmågan är fortfarande ledigt?', answer: free, done: `Ledigt: 1 − ${nf(N)}/${nf(K)} = ${free} %`, miss: () => `${nf(N)} av ${nf(K)} är upptaget. Hur många procent är kvar?` },
      { ask: 'Hur många nya blir det i år?', answer: dN, done: `Nya: ${d1(r)} · ${nf(N)} · ${free} % = ${nf(dN)}`, miss: () => `Räkna ${d1(r)} · ${nf(N)} och ta sedan ${free} % av det.` },
      { ask: 'Hur många är de nästa år?', answer: N + dN, done: `Nästa år: ${nf(N)} + ${nf(dN)} = ${nf(N + dN)}`, miss: () => 'Lägg till de nya.' }],
    hints: [`Andelen upptaget är N/K = ${nf(N)}/${nf(K)}.`, `r · N = ${nf(r * N)}.`, `${free} % av ${nf(r * N)} = ${nf(dN)}.`],
    why: `Utan bärförmåga hade det blivit ${nf(r * N)} nya. Bromsen (1 − N/K) gör att bara ${free} % av det blir av. Läs av år 0 → år 1 i modellen: samma siffror.` };
}
function gOver() {
  const K = pick([500, 1000, 2000]), over = pick([1.1, 1.2, 1.4]), r = 0.5; const N = Math.round(K * over); const dN = r * N * (1 - N / K);
  return { kind: 'num', model: (m) => m.set({ r, K, N0: N }),
    prompt: `Ett år är populationen <b>${nf(N)}</b>, fast bärförmågan bara är <b>${nf(K)}</b> (r = 0,5). Hur stor blir den nästa år enligt formeln nya = r · N · (1 − N/K)?`,
    check: (v) => (v === Math.round(N + dN) ? true : v === Math.round(N - dN) ? 'Kolla tecknet: (1 − N/K) är negativt, så "nya" blir ett minus.' : 'Räkna (1 − N/K) först. Det blir negativt.'),
    hints: [`N/K = ${d1(N / K)}`, `1 − ${d1(N / K)} = −${d1(Math.round((N / K - 1) * 100) / 100)}: "nya" blir negativt.`, `0,5 · ${nf(N)} · (−${d1(Math.round((N / K - 1) * 100) / 100)}) = −${nf(-dN)}`],
    solution: `${nf(N)} − ${nf(-dN)} = ${nf(N + dN)}.`, why: 'Över bärförmågan blir (1 − N/K) negativt: fler dör än föds, och populationen minskar mot K. En population kan alltså tillfälligt vara större än bärförmågan.' };
}
function gFastest() {
  const K = pick([600, 800, 1000, 1200, 1600, 2000]);
  return { kind: 'num', free: true, model: (m) => m.set({ r: 0.5, K, N0: 20 }),
    prompt: `Bärförmågan är <b>${nf(K)}</b>. Vid vilken populationsstorlek <b>N</b> blir det flest nya individer på ett år? (nya = r · N · (1 − N/K))`,
    check: (v) => (v === K / 2 ? true : v === K ? 'Vid K blir det inga nya alls – (1 − N/K) = 0.' : v < K / 2 ? 'Prova att räkna nya för ett lite större N.' : 'Prova att räkna nya för ett lite mindre N.'),
    hints: ['Om N är litet finns det få som kan få ungar. Om N är nära K finns det lite ledig mat.', `Räkna N · (1 − N/K) för N = ${nf(K / 4)}, ${nf(K / 2)} och ${nf(3 * K / 4)}.`, `${nf(K / 4)} · 0,75 = ${nf(K / 4 * 0.75)}, ${nf(K / 2)} · 0,5 = ${nf(K / 4)}.`],
    solution: `N = K/2 = ${nf(K / 2)}.`, why: `Produkten N · (1 − N/K) är störst mitt emellan: vid K/2 = ${nf(K / 2)}. Därför är S-kurvan brantast på halva höjden. Det används i fiske och jakt: ett bestånd vid halva bärförmågan växer snabbast.` };
}
function gHalveK() {
  return { kind: 'choice', model: (m) => m.set({ r: 0.3, K: 1600, N0: 1600 }), after: (m) => m.set({ r: 0.3, K: 800, N0: 1600 }),
    prompt: 'En population lever vid sin bärförmåga 1 600. Sedan halveras maten för gott (en skog avverkas delvis). Vad visar modellen?',
    options: ['Den minskar, först snabbt och sedan långsammare, mot 800', { t: 'Den dör ut', miss: 'Det finns fortfarande mat för 800.' }, { t: 'Den ligger kvar på 1 600', miss: 'Maten räcker inte till 1 600 längre – (1 − N/K) blir negativt.' }, { t: 'Den halveras direkt nästa år', miss: 'Minskningen tar några år.' }],
    hints: ['Vad blir (1 − N/K) när N = 1 600 och K = 800?', '1 − 2 = −1: det blir en stor minskning första året (0,3 · 1 600 = 480 färre).', 'Ju närmare 800 de kommer, desto mindre blir minskningen.'],
    why: 'När bärförmågan sjunker blir det för lite mat för alla. Populationen minskar mot den nya bärförmågan – det är så förstörda livsmiljöer gör att arter minskar, utan att något djur dödas direkt.' };
}
function gMSY() {
  const r = pick([0.4, 0.5, 0.8]), K = pick([1000, 2000]); const y = Math.round(r * K / 4);
  return { kind: 'num', unit: 'ton', free: true, model: (m) => m.set({ r, K, N0: 20 }),
    prompt: `Ett fiskbestånd har bärförmåga <b>${nf(K)}</b> ton och tillväxt <b>r = ${d1(r)}</b>. Fiskarna håller beståndet vid den storlek där det växer snabbast och fångar exakt tillväxten varje år. Hur många ton kan de fånga per år – utan att beståndet minskar?`,
    check: (v) => (Math.round(v) === Math.round(y) ? true : v === K / 2 ? 'Det är beståndets storlek. Hur mycket växer det på ett år vid den storleken?' : 'Använd att beståndet växer snabbast vid K/2.'),
    hints: ['Var växer en population snabbast? (Stationens förra uppgifter.)', `Vid N = K/2 = ${nf(K / 2)}.`, `nya = ${d1(r)} · ${nf(K / 2)} · (1 − 1/2)`],
    solution: `${d1(r)} · ${nf(K / 2)} · 0,5 = ${nf(y)} ton.`, why: `Det kallas <b>maximal hållbar avkastning</b> = r · K / 4. Fångar man mer än ${nf(y)} ton om året krymper beståndet, och då växer det dessutom långsammare. I verkligheten vet man aldrig r och K exakt, och därför fiskar man helst mindre.` };
}
function gOvershootR() {
  return { kind: 'choice', free: true, model: (m) => m.set({ r: 0.5, K: 1000, N0: 20 }),
    prompt: 'Testa reglaget r i modellen. Från vilket värde börjar populationen <b>skjuta över</b> bärförmågan innan den lägger sig?',
    options: ['När r är större än 1', { t: 'Aldrig – den kan inte bli större än K', miss: 'Prova r = 1,5 och titta på kurvan.' }, { t: 'När r är större än 0,5', miss: 'Prova r = 0,8. Går den över linjen?' }, { t: 'Först när r är större än 2,5', miss: 'Prova r = 1,5 – den går redan över linjen.' }],
    hints: ['Dra r långsamt uppåt från 0,5 och titta på den streckade linjen.', 'Jämför r = 0,9 och r = 1,2.', 'Ett år nära K: med stort r blir "nya" så många att de går förbi K.'],
    why: 'Tillväxten räknas från förra årets antal – en sorts fördröjning. Med r över 1 kan ett år nära K ge så många nya att populationen går förbi K, och året därpå minskar den. Över r = 2 slutar den lägga sig, och runt r = 2,6 blir det kaos: oregelbundna svängningar fast inget i miljön ändras.' };
}
function gGrowChallenge() {
  return { kind: 'live', free: true, utm: true, tries: 3, model: (m) => m.set({ r: 0.5, K: 1000, N0: 20 }),
    prompt: '<b>Utmaning:</b> ställ in modellen så att populationen <b>är över bärförmågan minst ett år</b> – men ändå <b>lägger sig vid K</b> de sista fem åren (inom 1 %). Det finns många vägar.',
    tip: 'Ändra r, K och antalet från början. Tryck på Kolla när du tror att det stämmer.',
    check: (m) => {
      const p = m.p, run = m.run; if (p.free) return 'Slå av "Utan gräns" – då finns ingen bärförmåga.';
      const over = run.some((v) => v > p.K * 1.005); const settled = run.slice(-5).every((v) => Math.abs(v - p.K) <= p.K * 0.01);
      if (!over) return 'Populationen går aldrig över K. Vad får den att skjuta över?';
      if (!settled) return 'Den lägger sig inte vid K i slutet – den svänger för mycket. Prova ett lite mindre r.';
      return true;
    },
    praise: () => 'Snyggt.',
    hints: ['Vad får en population att skjuta över K? (Tänk på r.)', 'r mellan 1 och 2 ger svängningar som dämpas.', 'Eller: börja över K – sätt antalet från början högre än bärförmågan.'],
    solution: 'Till exempel r = 1,5 med vilket K som helst, eller r = 0,5 med antalet från början över K.',
    why: 'Två helt olika vägar fungerar: ett r mellan 1 och 2 gör att populationen skjuter över och svänger in mot K, och en population som börjar över K (t.ex. efter en flytt) minskar ned mot K. Båda slutar vid bärförmågan.' };
}
function gChaos() {
  return { kind: 'choice', free: true, model: (m) => m.set({ r: 2.7, K: 1000, N0: 100 }),
    prompt: 'Med r = 2,7 hoppar populationen upp och ned år efter år utan att lugna sig – fast bärförmågan är densamma hela tiden. Vad visar det?',
    options: ['Att stora svängningar kan uppstå inne i populationen själv, utan att något ändras utanför', { t: 'Att modellen är trasig', miss: 'Modellen räknar rätt – det är ett känt fenomen, deterministiskt kaos.' }, { t: 'Att bärförmågan egentligen svänger', miss: 'K är konstant: titta på den streckade linjen.' }, { t: 'Att populationer alltid är kaotiska', miss: 'Med litet r lägger den sig lugnt vid K.' }],
    hints: ['Är det något i miljön som ändras?', 'Varje år räknas från förra årets antal.', 'Ett stort r ger överskjutning, som ger kraftig minskning, som ger …'],
    why: 'Det kallas <b>kaos</b>: en enkel regel utan slump kan ge oregelbundna svängningar. Därför kan man inte alltid skylla en svängning i naturen på väder eller sjukdom – den kan komma ur själva tillväxten. Biologen Robert May visade det på 1970-talet.' };
}
const GROW_GENS = { 1: [gDouble, gShape, gWhyStop], 2: [gStep, gOver, gHalveK], 3: [gFastest, gHalveK, gOvershootR], 4: [gMSY, gGrowChallenge, gChaos] };

// =========================================================================================
// Station 3: Energipyramiden
// =========================================================================================
const lvlName = ['producenten', 'första konsumenten', 'andra konsumenten', 'tredje konsumenten'];
function gTen() {
  const c = pick(Object.keys(CHAINS)), E = pick([10000, 20000, 50000, 80000, 100000, 300000]); const D = CHAINS[c].def;
  return { kind: 'num', unit: 'kJ', model: (m) => m.set({ chain: c, E, hide: true }), after: (m) => m.set({ chain: c, E }),
    prompt: `${cap(D[0])} har bundit <b>${nf(E)} kJ</b> energi med fotosyntesen. Ungefär hur mycket av den når ${D[1]} enligt 10 %-regeln?`,
    check: (v) => (v === E / 10 ? true : v === E * 0.9 ? 'Det är det som går förlorat – inte det som går vidare.' : 'Ta 10 % – en tiondel.'),
    hints: ['10 % är en tiondel.', `${nf(E)} / 10`, 'Flytta decimalkommat ett steg.'],
    solution: `${nf(E)} · 0,1 = ${nf(E / 10)} kJ.`, why: `Bara ungefär 10 % går vidare. Resten använder ${D[0]} själv (cellandning, som blir värme), och en del äts aldrig eller smälts inte.` };
}
function gOrder() {
  const c = pick(Object.keys(CHAINS)); const L = CHAINS[c].list;
  return { kind: 'order', items: shuffle(L), right: L, first: 'producenten', model: (m) => m.idle(), after: (m) => m.set({ chain: c }),
    prompt: `Bygg näringskedjan i <b>${CHAINS[c].name.toLowerCase()}</b>: börja med producenten och tryck sedan i tur och ordning på den som äter föregående.`,
    check: (seq) => (seq.every((x, i) => x === L[i]) ? true : seq[0] !== L[0] ? `En näringskedja börjar med producenten – den som gör sin egen näring med solljus.` : 'Ordningen stämmer inte hela vägen. Vem äter vem?'),
    hints: ['Producenten gör näring av solljus, koldioxid och vatten.', `${L[0]} är producenten.`, `${L[1]} äter ${L[0].toLowerCase()}.`],
    solution: L.join(' → '), why: `${L.join(' → ')}. Pilen i en näringskedja pekar dit energin går: från den som blir äten till den som äter.` };
}
function gHeat() {
  return { kind: 'choice', model: (m) => m.set({}),
    prompt: 'Bara ungefär 10 % av energin går vidare till nästa nivå. Vart tar de flesta av de andra 90 procenten vägen?',
    options: ['Djuret använder dem för att leva – cellandningen gör dem till värme som lämnar ekosystemet', { t: 'De försvinner helt – energi kan förbrukas till ingenting', miss: 'Energi kan inte förstöras, bara omvandlas. Men värmen går inte att använda som mat.' }, { t: 'De lagras i djuret tills det dör', miss: 'Det som lagras i djuret är just de 10 % som nästa nivå kan få.' }, { t: 'De blir syre', miss: 'Syre är ett ämne, inte energi.' }],
    hints: ['Vad gör ett djur med maten när det springer, håller värmen och växer?', 'Cellandning: socker + syre → koldioxid + vatten + energi.', 'Den energi som används blir till slut värme.'],
    why: 'Den största delen används i cellandningen för att röra sig, hålla värmen och reparera kroppen, och blir värme. En del äts aldrig (rötter, ben) eller smälts inte och går till nedbrytarna. Energin <b>flödar</b> genom ekosystemet – den går inte runt.' };
}
function gThree() {
  const c = pick(Object.keys(CHAINS)), E = pick([10000, 50000, 100000, 200000, 500000]); const L = CHAINS[c].list;
  const D = CHAINS[c].def;
  return { kind: 'steps', model: (m) => m.set({ chain: c, E, hide: true }), after: (m) => m.set({ chain: c, E }),
    prompt: `${cap(D[0])} har bundit <b>${nf(E)} kJ</b>. Följ energin uppåt i kedjan ${L.join(' → ')} med 10 %-regeln.`,
    steps: [1, 2, 3].map((i) => ({ ask: `${L[i]} (nivå ${i + 1}): hur många kJ?`, answer: E / 10 ** i, done: `${L[i]}: ${nf(E / 10 ** i)} kJ`, miss: () => 'Ta en tiondel av förra nivån.' })),
    hints: ['Varje steg: dela med 10.', `${L[1]}: ${nf(E / 10)} kJ.`, 'Tre steg = dela med 1 000.'],
    why: `Tre steg uppåt ger 10 % av 10 % av 10 % = 0,1 % av producenternas energi. Därför finns det få toppkonsumenter som ${D[3]}.` };
}
function gReverse() {
  const c = pick(Object.keys(CHAINS)), need = pick([20, 50, 100, 300, 500]); const L = CHAINS[c].list, D = CHAINS[c].def;
  return { kind: 'num', unit: 'kJ', model: (m) => m.set({ chain: c, E: 100000, hide: true }), after: (m) => m.set({ chain: c, E: need * 1000 }),
    prompt: `${cap(D[3])} behöver få i sig <b>${nf(need)} kJ</b>. Hur mycket energi måste ${D[0]} ha bundit för det, enligt 10 %-regeln?`,
    check: (v) => (v === need * 1000 ? true : v === need * 100 ? 'Räkna stegen: från nivå 4 ned till nivå 1 är tre steg.' : v * 1000 === need ? 'Baklänges blir det mer, inte mindre: gånger 10 för varje steg.' : 'Gå baklänges: gånger 10 för varje steg ned.'),
    hints: ['Baklänges i kedjan: varje steg nedåt kräver tio gånger mer.', `${cap(D[2])} måste innehålla ${nf(need * 10)} kJ.`, `Tre steg: ${nf(need)} · 1 000.`],
    solution: `${nf(need)} · 10 · 10 · 10 = ${nf(need * 1000)} kJ.`, why: `${L.join(' → ')}: för varje kJ hos ${D[3]} krävs ungefär 1 000 kJ hos ${D[0]}. En toppkonsument behöver ett stort område med producenter.` };
}
function gEff() {
  const e = pick([5, 15, 20]), E = pick([100000, 200000, 1000000]); const c = pick(Object.keys(CHAINS)); const D = CHAINS[c].def; const v3 = E * (e / 100) ** 2;
  return { kind: 'num', unit: 'kJ', free: true, model: (m) => m.set({ chain: c, E: 100000, eff: 10 }),
    prompt: `10 % är ett medelvärde. Säg att det i den här kedjan går <b>${e} %</b> vidare i varje steg. ${cap(D[0])} binder <b>${nf(E)} kJ</b>. Hur mycket når ${D[2]} (nivå 3)?`,
    check: (v) => (Math.round(v) === Math.round(v3) ? true : Math.round(v) === Math.round(E * e / 100) ? 'Det är nivå 2. Ett steg till.' : Math.round(v) === Math.round(E / 100) ? 'Det är med 10 %. Här är det ' + e + ' %.' : `Ta ${e} % två gånger.`),
    hints: [`${e} % = ${d1(e / 100)}.`, `Nivå 2: ${nf(E)} · ${d1(e / 100)} = ${nf(E * e / 100)}.`, `Nivå 3: ${nf(E * e / 100)} · ${d1(e / 100)}.`],
    solution: `${nf(E)} · ${d1(e / 100)} · ${d1(e / 100)} = ${nf(v3)} kJ.`, why: `Andelen som går vidare varierar: kallblodiga djur som insekter och fiskar gör av med mindre energi på värme än däggdjur och fåglar, så mer kan gå vidare – en av förklaringarna till att näringskedjor i havet ofta är längre än på land. Testa själv med reglaget "Andel som går vidare".` };
}
function gPeople() {
  return { kind: 'num', unit: 'gånger', model: (m) => m.set({ chain: 'ang', E: 1000000, eff: 10 }),
    prompt: 'En åker ger vete. Antingen äter människor vetet själva, eller så får grisar vetet och människor äter grisarna. Hur många gånger <b>fler människor</b> kan åkern ge energi åt om de äter vetet direkt? (Räkna med 10 %-regeln.)',
    check: (v) => (v === 10 ? true : v === 100 ? 'Grisen är bara ett extra steg – inte två.' : 'Jämför vete → människa med vete → gris → människa.'),
    hints: ['Vete → människa: människan är på nivå 2.', 'Vete → gris → människa: människan hamnar på nivå 3.', 'Ett extra steg ger en tiondel av energin.'],
    solution: '10 gånger fler.', why: 'Varje extra steg i kedjan tar bort ungefär 90 % av energin. Det är en anledning till att växtbaserad mat ger mer mat per åker – en fråga om hållbar utveckling. (I verkligheten äter grisar också sådant som människor inte äter, så det är en förenkling.)' };
}
function gMatter() {
  return { kind: 'choice', model: (m) => m.set({}),
    prompt: 'Ett kväveatom i en död sork kan hamna i gräset igen. Men energin i sorken kan aldrig komma tillbaka till gräset. Varför?',
    options: ['Nedbrytare återför ämnena till marken, men energin har blivit värme som växter inte kan använda', { t: 'Energin stannar i sorkens skelett', miss: 'Även den energin används till slut av nedbrytare – och blir värme.' }, { t: 'Gräset behöver ingen energi', miss: 'Gräset behöver energi – men den kommer från solen.' }, { t: 'Kväve är lättare än energi', miss: 'Energi har ingen vikt; det handlar om att materia går runt och energi flödar igenom.' }],
    hints: ['Vad gör nedbrytarna (svampar, bakterier)?', 'Var får gräset sin energi ifrån?', 'Materia går i kretslopp, energi flödar.'],
    why: '<b>Materien går i kretslopp</b>: nedbrytare gör om döda kroppar till koldioxid, vatten och näringsämnen som växter tar upp igen. <b>Energin flödar</b>: den kommer in som solljus, binds i fotosyntesen och lämnar till slut ekosystemet som värme.' };
}
function gEffDouble() {
  return { kind: 'num', unit: 'gånger', free: true, model: (m) => m.set({ chain: 'sjo', E: 100000, eff: 10 }),
    prompt: 'Om andelen som går vidare ökar från <b>10 % till 20 %</b> i varje steg – hur många gånger mer energi når då <b>nivå 4</b>?',
    check: (v) => (v === 8 ? true : v === 2 ? 'Det gäller för ett steg. Till nivå 4 är det tre steg.' : v === 6 ? 'Inte 2 + 2 + 2 – fördubblingarna multipliceras.' : 'Testa med reglaget i modellen, eller räkna steg för steg.'),
    hints: ['Hur många steg är det från nivå 1 till nivå 4?', 'Varje steg ger dubbelt så mycket som förut.', '2 · 2 · 2'],
    solution: '2³ = 8 gånger mer.', why: 'Tre steg, och varje steg dubblas: 2 · 2 · 2 = 8. Små skillnader i varje steg blir stora högst upp i kedjan.' };
}
function gFewLevels() {
  return { kind: 'choice', model: (m) => m.set({ chain: 'sjo', E: 1000000, eff: 10 }),
    prompt: 'Varför har näringskedjor sällan mer än fyra–fem nivåer?',
    options: ['Energin räcker inte: på nivå 5 finns bara cirka 0,01 % av producenternas energi kvar', { t: 'De största rovdjuren äter upp varandra', miss: 'Det händer, men förklarar inte varför det är så få nivåer överallt.' }, { t: 'Djur högt upp i kedjan har inga ungar', miss: 'De har ungar – men det finns för lite energi för att många ska kunna leva där.' }, { t: 'Det finns bara fyra sorters djur', miss: 'Det finns miljontals arter – nivåerna handlar om energi, inte om hur många arter det finns.' }],
    hints: ['Räkna: hur stor andel finns på nivå 5?', '10 % · 10 % · 10 % · 10 %', 'Ett rovdjur på nivå 5 skulle behöva jaga över ett enormt område.'],
    why: 'Fyra steg upp ger 0,1 · 0,1 · 0,1 · 0,1 = 0,0001 = 0,01 %. För att få tillräckligt med energi skulle ett djur där behöva ett jättelikt område – det går inte i längden.' };
}
function gMixedDiet() {
  const R = pick([1000, 2000, 400]);
  const a = R / 2 * 100, b = R / 2 * 1000;
  return { kind: 'steps',
    prompt: `En räv får i sig <b>${nf(R)} kJ</b>: hälften från sorkar som äter gräs, hälften från småfåglar som äter insekter som äter gräs. Hur mycket gräsenergi krävs? (10 %-regeln)`,
    steps: [{ ask: 'Sork-halvan: hur många kJ gräs?', answer: a, done: `Via sork: ${nf(R / 2)} · 100 = ${nf(a)} kJ gräs`, miss: () => `Räven → sork → gräs är två steg: ${nf(R / 2)} · 10 · 10.` },
      { ask: 'Fågel-halvan: hur många kJ gräs?', answer: b, done: `Via fåglar: ${nf(R / 2)} · 1 000 = ${nf(b)} kJ gräs`, miss: () => 'Räv → fågel → insekt → gräs är tre steg.' },
      { ask: 'Hur mycket gräs totalt?', answer: a + b, done: `Totalt: ${nf(a + b)} kJ`, miss: () => 'Lägg ihop de två.' }],
    hints: ['Dela upp: hälften = ' + nf(R / 2) + ' kJ på varje väg.', 'Räkna hur många steg varje väg har ned till gräset.', 'Den långa vägen kostar tio gånger mer.'],
    why: `Fågel-halvan kräver tio gånger mer gräs än sork-halvan, fast räven får lika mycket energi från båda. Ju längre ned i kedjan ett djur äter, desto mindre av ekosystemet behöver det.` };
}
const ENERGY_GENS = { 1: [gTen, gOrder, gHeat], 2: [gThree, gReverse, gOrder], 3: [gEff, gPeople, gMatter], 4: [gEffDouble, gFewLevels, gMixedDiet] };

// =========================================================================================
// Station 4: Näringsväven
// =========================================================================================
const ANIMALS = WEB_IDS.filter((k) => !WEB[k].prod && !WEB[k].extra);
const chipsFor = (ids) => ids.map(wn);
function chipTask({ prompt, right, items, after, hints, why, model }) {
  const R = right.map(wn);
  return { kind: 'chips', items: items.map(wn), right: R, model, after, prompt, hints, why,
    check: (sel) => {
      const miss = R.filter((x) => !sel.includes(x)), extra = sel.filter((x) => !R.includes(x));
      if (!miss.length && !extra.length) return true;
      if (extra.length) return `${extra.join(', ')} hör inte dit – titta på pilarna igen.`;
      return `Det saknas ${miss.length === 1 ? 'en art' : miss.length + ' arter'}.`;
    },
    solution: `${R.join(', ')}.` };
}
function gEaters() {
  const X = pick(['sork', 'hare', 'fagl', 'gras', 'larv', 'radj']); const eaters = eatersOf(X, new Set(WEB_IDS.filter((k) => !WEB[k].extra)));
  return chipTask({ model: (m) => m.set({}), after: (m) => m.set({ rem: [X] }),
    prompt: `<b>${wn(X)}</b> försvinner från skogen. Vilka arter förlorar hela eller en del av sin mat? Följ pilarna i väven.`,
    right: eaters, items: WEB_IDS.filter((k) => k !== X && !WEB[k].extra && !WEB[k].prod),
    hints: ['Pilarna går från maten till den som äter.', `Leta upp alla pilar som börjar i ${wn(X).toLowerCase()}.`, `Det är ${eaters.length} ${eaters.length === 1 ? 'art' : 'arter'}.`],
    why: `${wlist(eaters)} äter ${wn(X).toLowerCase()} i den här väven. Efteråt visar modellen vad som händer – tryck själv på fler arter.` });
}
function gGone() {
  const X = pick(['gras', 'busk', 'larv', 'sork', 'fagl']); const fx = webEffect([X]);
  return chipTask({ model: (m) => m.set({}), after: (m) => m.set({ rem: [X] }),
    prompt: `<b>${wn(X)}</b> försvinner. Vilka arter blir helt utan mat och <b>försvinner också</b> till slut? Tänk i flera steg.`,
    right: fx.gone, items: WEB_IDS.filter((k) => k !== X && !WEB[k].extra && !WEB[k].prod),
    hints: ['Leta efter arter som bara har en enda pil in.', 'Om en art försvinner – försvinner då någon som bara åt den?', `Det är ${fx.gone.length} ${fx.gone.length === 1 ? 'art' : 'arter'}.`],
    why: `${wlist(fx.gone)} har ingen annan mat i väven. En art som bara äter en sak (en <b>specialist</b>) är sårbar – och ett försvinnande kan sprida sig flera steg.` });
}
function gFewer() {
  const X = pick(['rav', 'lodj', 'herm', 'duvh']); const prey = WEB[X].eats;
  return chipTask({ model: (m) => m.set({}), after: (m) => m.set({ rem: [X] }),
    prompt: `<b>${wn(X)}</b> försvinner. Vilka arter får <b>färre fiender</b>?`,
    right: prey, items: WEB_IDS.filter((k) => k !== X && !WEB[k].extra && !WEB[k].prod),
    hints: ['Färre fiender = färre som äter dem.', `Vilka pilar går in till ${wn(X).toLowerCase()}?`, `Det är ${prey.length} ${prey.length === 1 ? 'art' : 'arter'}.`],
    why: `${wn(X)} åt ${wlist(prey).toLowerCase()}. De kan bli fler – men då äter de också mer av sin egen mat. Så sprider sig en förändring i väven.` });
}
function gArrow() {
  return { kind: 'choice', model: (m) => m.set({}),
    prompt: 'I väven går pilen <b>från sorken till räven</b>. Vad betyder pilen?',
    options: ['Energin (och näringen) går från sorken till räven, som äter den', { t: 'Sorken jagar räven', miss: 'Pilen pekar mot den som äter – inte mot bytet.' }, { t: 'Sorken är större än räven', miss: 'Pilarna säger inget om storlek.' }, { t: 'Räven och sorken konkurrerar om samma mat', miss: 'Konkurrens syns som två pilar från samma mat.' }],
    hints: ['Vem äter vem?', 'Pilen pekar dit energin går.', 'Räven äter sorken.'],
    why: 'I näringskedjor och näringsvävar pekar pilen i energins riktning – från den som blir äten till den som äter. Lätt att blanda ihop, men det gör att man kan följa energin hela vägen från solen.' };
}
function gLevel() {
  const cases = [
    ['Duvhöken tar en småfågel som har ätit fjärilslarver som ätit löv. På vilken trofinivå är duvhöken?', 4, 'Löv (1) → larv (2) → småfågel (3) → duvhök (4)'],
    ['Räven äter en sork som har ätit gräs. På vilken trofinivå är räven just då?', 3, 'Gräs (1) → sork (2) → räv (3)'],
    ['Räven äter en småfågel som ätit fjärilslarver som ätit löv. På vilken trofinivå är räven den gången?', 4, 'Löv (1) → larv (2) → småfågel (3) → räv (4)'],
    ['Lodjuret äter ett rådjur som ätit av buskarna. På vilken trofinivå är lodjuret?', 3, 'Buskar (1) → rådjur (2) → lodjur (3)'],
  ];
  const [q, a, path] = pick(cases);
  return { kind: 'num', model: (m) => m.set({}), maxLen: 1,
    prompt: `${q} (Producenterna är nivå 1.)`,
    check: (v) => (v === a ? true : v === a - 1 ? 'Glöm inte att producenten själv är nivå 1.' : 'Räkna stegen från producenten.'),
    hints: ['Producenterna är nivå 1, växtätarna nivå 2.', 'Räkna en nivå för varje steg i kedjan.', path.split('→').slice(0, 2).join('→') + ' → …'],
    solution: path + '.', why: `${path}. Samma djur kan hamna på olika nivåer beroende på vad det äter – räven är både på nivå 3 och 4. Därför är en näringsväv mer sann än en enda kedja.` };
}
function gCascade() {
  return { kind: 'choice', model: (m) => m.set({}), after: (m) => m.set({ rem: ['lodj'] }),
    prompt: 'Lodjuren försvinner från skogen. Vad kan hända med <b>buskar och träd</b> några år senare? Tänk i två steg.',
    options: ['De minskar – fler rådjur och harar betar på dem', { t: 'De ökar – lodjuren åt ju av dem', miss: 'Lodjur äter kött, inte växter.' }, { t: 'Inget – lodjuren har inget med buskarna att göra', miss: 'Inte direkt – men via rådjuren och harana.' }, { t: 'De försvinner helt direkt', miss: 'Det går inte så fort, och betningen tar inte allt.' }],
    hints: ['Steg 1: vilka arter får färre fiender?', 'Steg 2: vad äter de arterna?', 'Fler rådjur → …'],
    why: 'Det kallas en <b>trofisk kaskad</b>: ett rovdjur påverkar växterna via sina byten. Fler rådjur och harar betar mer på unga träd och buskar. Därför kan stora rovdjur vara viktiga för hela skogen.' };
}
function gGeneralist() {
  return { kind: 'choice', model: (m) => m.set({}), after: (m) => m.set({ rem: ['sork'] }),
    prompt: 'Ett år blir sorkarna väldigt få. Vem klarar sig bäst – hermelinen eller räven? Varför?',
    options: ['Räven – den kan äta harar och småfåglar i stället', { t: 'Hermelinen – den är mindre och behöver mindre mat', miss: 'Mindre kropp, men i väven äter den bara sork.' }, { t: 'Båda klarar sig lika bra', miss: 'Titta på hur många pilar som går in till var och en.' }, { t: 'Ingen av dem – båda äter bara sork', miss: 'Räkna pilarna in till räven.' }],
    hints: ['Räkna pilarna in till hermelinen och till räven.', 'Hermelinen har en pil, räven tre.', 'En art som kan byta mat kallas generalist.'],
    why: 'Räven är en <b>generalist</b> – den kan byta till annan mat. Hermelinen är i den här väven en <b>specialist</b> på sork. (I verkligheten äter hermeliner även annat, men smågnagare är deras viktigaste mat.)' };
}
function gNewcomer() {
  const ask = pick(['comp', 'prey']);
  const comp = WEB_IDS.filter((k) => !WEB[k].extra && (WEB[k].eats || []).some((f) => WEB.mard.eats.includes(f)));
  return chipTask({ model: (m) => m.set({ nw: true }), after: (m) => m.set({ nw: true }),
    prompt: ask === 'comp' ? 'En ny art, <b>mårdhunden</b>, flyttar in och äter sork och småfåglar. Vilka arter får <b>konkurrens</b> om sin mat?' : 'En ny art, <b>mårdhunden</b>, flyttar in. Vilka arter får en <b>ny fiende</b>?',
    right: ask === 'comp' ? comp : WEB.mard.eats, items: WEB_IDS.filter((k) => !WEB[k].prod && k !== 'mard'),
    hints: ask === 'comp' ? ['Konkurrens = två arter som äter samma mat.', 'Vilka andra arter äter sork? Vilka äter småfåglar?', `Det är ${comp.length} arter.`] : ['Fiende = något som äter dig.', 'Titta på pilarna till mårdhunden.', 'Det är två arter.'],
    why: ask === 'comp' ? `${wlist(comp)} äter också sork eller småfåglar. En ny art som sprids kan tränga undan arter som redan finns – därför försöker man i Sverige stoppa mårdhunden innan den etablerar sig.` : 'Sork och småfåglar får en fiende till. En art som kommer till ett nytt område, utan sina vanliga fiender och sjukdomar, kan öka snabbt och ändra hela väven.' });
}
function gMostImpact() {
  const v = pick(['prod', 'animal']);
  const cands = v === 'prod' ? ['busk', 'gras'] : ['larv', 'sork', 'fagl', 'hare', 'radj'];
  const score = (k) => webEffect([k]).gone.length; const best = cands.reduce((a, b) => (score(b) > score(a) ? b : a));
  const opts = shuffle(cands.filter((k) => k !== best)).slice(0, 3);
  return { kind: 'choice', model: (m) => m.set({}), after: (m) => m.set({ rem: [best] }),
    prompt: `Vilken ${v === 'prod' ? 'producent' : 'växtätare'} skulle få <b>flest andra arter att försvinna</b> om den försvann – i den här väven?`,
    options: [wn(best), ...opts.map((k) => ({ t: wn(k), miss: `Om ${wn(k).toLowerCase()} försvinner blir ${score(k) ? wlist(webEffect([k]).gone).toLowerCase() : 'ingen'} helt utan mat.` }))],
    hints: ['Testa i tanken: vilka arter har bara den som mat?', 'Glöm inte nästa steg: försvinner någon som åt dem?', v === 'prod' ? 'Följ kedjan buskar → larver → …' : 'Följ kedjan larver → småfåglar → …'],
    why: `Utan ${wn(best).toLowerCase()} försvinner ${wlist(webEffect([best]).gone).toLowerCase()}. Den som bär upp en lång kedja av specialister är viktigast – inte alltid den största eller mest synliga arten.` };
}
function gKeystone() {
  return { kind: 'choice', model: (m) => m.set({}),
    prompt: 'Vid Nordamerikas västkust äter havsuttrar sjöborrar, och sjöborrar betar på kelp (stora brunalger som bildar undervattensskogar). När uttrarna jagades för pälsens skull försvann mycket av kelpskogen. Varför?',
    options: ['Färre uttrar → fler sjöborrar → mer kelp blev uppäten', { t: 'Uttrarna gödslade kelpen', miss: 'Det är inte den viktiga länken – följ vem som äter vem.' }, { t: 'Jägarna skadade kelpen', miss: 'Kelpen kom tillbaka där uttrarna kom tillbaka – det pekar på uttrarna, inte på jägarna.' }, { t: 'Kelpen behövde uttrarnas skugga', miss: 'Kelp behöver ljus, inte skugga.' }],
    hints: ['Vem äter sjöborrarna?', 'Vad händer med sjöborrarna när uttrarna blir färre?', 'Vad äter sjöborrarna?'],
    why: 'Havsuttern är en <b>nyckelart</b>: den påverkar hela ekosystemet mycket mer än antalet uttrar antyder. Kelpskogarna ger i sin tur skydd och mat åt fiskar och många andra arter – biologisk mångfald hänger ihop.' };
}
function gIsolate() {
  const target = pick(['duvh', 'herm', 'rav']);
  const lim = target === 'rav' ? 2 : 1;
  return { kind: 'live', free: true, utm: true, tries: 3, model: (m) => m.set({}),
    prompt: `<b>Utmaning:</b> få <b>${wn(target).toLowerCase()}</b> att försvinna ur väven – utan att trycka på ${wn(target).toLowerCase()} själv – genom att ta bort högst <b>${lim}</b> ${lim === 1 ? 'art' : 'arter'}. ${target === 'rav' ? 'Fundera på varför det är svårare.' : 'Det finns mer än en väg.'}`,
    tip: 'Tryck på arter i väven för att ta bort dem, och tryck på Kolla.',
    check: (m) => {
      const rem = m.removed; if (rem.includes(target)) return `Du har tagit bort ${wn(target).toLowerCase()} själv – det räknas inte. Tryck på den igen.`;
      if (m.withNew) return 'Ta bort mårdhunden från väven först (knappen Ny art).';
      if (!m.effect().gone.includes(target)) return `${wn(target)} har fortfarande mat. Vilken mat har den?`;
      if (rem.length > lim) return `Det fungerar, men du har tagit bort ${rem.length}. Går det med ${lim}?`;
      return true;
    },
    praise: () => (target === 'rav' ? 'Det är den enda vägen med två.' : 'Det finns fler vägar – kan du hitta en till?'),
    hints: [`Vad äter ${wn(target).toLowerCase()}?`, 'Du kan också gå längre ned i kedjan: ta bort det som maten äter.', target === 'rav' ? 'Räven äter sork, hare och småfåglar. Vilka två producenter bär upp allt?' : target === 'duvh' ? 'Småfåglar, eller fjärilslarverna som småfåglarna äter, eller buskarna som larverna äter.' : 'Sorken – eller gräset som sorken äter.'],
    solution: target === 'rav' ? 'Ta bort båda producenterna (buskar och träd + gräs och örter).' : target === 'duvh' ? 'Ta bort småfåglar, fjärilslarver eller buskar och träd.' : 'Ta bort sork eller gräs och örter.',
    why: target === 'rav' ? 'Räven är generalist: den har tre byten, som tillsammans äter båda producenterna. Bara om hela basen försvinner blir räven utan mat i väven – generalister är tåliga.' : 'En specialist kan slås ut på flera sätt: direkt via sitt enda byte eller längre ned i kedjan. Det är därför förändringar långt ned i en väv kan märkas högst upp.' };
}
const WEB_GENS = { 1: [gEaters, gArrow, gFewer], 2: [gGone, gLevel, gFewer], 3: [gCascade, gGeneralist, gNewcomer], 4: [gMostImpact, gKeystone, gIsolate] };

// =========================================================================================
// The mixed challenge: tasks that need no model, from all stations, plus questions about models
// =========================================================================================
function gModelLimits() {
  return { kind: 'choice',
    prompt: 'I modellen med harar och lodjur dämpas svängningarna och lägger sig. Verkliga harar och lodjur i Kanada har svängt i ungefär tio år långa cykler så länge man har räknat dem. Vad är den bästa slutsatsen?',
    options: ['Modellen fångar en del av förklaringen men saknar något – t.ex. väder, sjukdomar eller fler arter', { t: 'Verkligheten har fel', miss: 'Mätningar går före modeller. Det är modellen som ska förbättras.' }, { t: 'Modellen är värdelös', miss: 'Den förklarar varför rovdjurens toppar kommer efter bytenas – det är värdefullt.' }, { t: 'Lodjuren räknade fel', miss: 'Siffrorna kommer från pälshandelns register.' }],
    hints: ['Vad är en modell till för?', 'En modell är alltid en förenkling.', 'Vad finns i en riktig skog som inte finns i modellen?'],
    why: 'En förklaringsmodell testas mot mätningar. Stämmer den delvis kan den förbättras – så har ekologin utvecklats sedan Lotka och Volterra på 1920-talet. Senare forskning visar att både harens mat och rovdjuren behövs för att förklara cyklerna.' };
}
function gServices() {
  return { kind: 'choice',
    prompt: 'Vilket av de här är en <b>ekosystemtjänst</b>?',
    options: ['Bin och andra insekter pollinerar äppelträd', { t: 'En fabrik tillverkar konstgödsel', miss: 'Det gör människor, inte ekosystemet.' }, { t: 'En bil transporterar äpplen', miss: 'Ekosystemtjänster är sådant naturen gör åt oss.' }, { t: 'En affär säljer frukt', miss: 'Ekosystemtjänster är sådant naturen gör åt oss.' }],
    hints: ['Ekosystem + tjänst: något naturen gör åt oss.', 'Vem eller vad gör arbetet?', 'Utan pollinering inga äpplen.'],
    why: 'Ekosystemtjänster är det naturen ger oss gratis: pollinering, rent vatten, bördig jord, syre, fisk. Biologisk mångfald gör att tjänsterna fungerar även när en art får problem.' };
}
function gDiversity() {
  return { kind: 'choice',
    prompt: 'Två ängar har lika mycket växtlighet. Den ena har 40 arter av pollinerare, den andra 3. En sjukdom slår ut en av arterna. Vilken äng klarar pollineringen bäst – och varför?',
    options: ['Den med 40 arter – andra arter kan ta över arbetet', { t: 'Den med 3 arter – färre arter som kan bli sjuka', miss: 'Med bara 3 arter blir förlusten av en art en tredjedel av alla pollinerare.' }, { t: 'Båda lika – växtligheten är lika stor', miss: 'Pollineringen hänger på pollinerarna, inte bara på växterna.' }, { t: 'Ingen – utan alla arter blir det ingen pollinering', miss: 'Andra arter kan ofta göra samma jobb.' }],
    hints: ['Vad händer om en av tre försvinner?', 'Vad händer om en av fyrtio försvinner?', 'Mångfald är en sorts försäkring.'],
    why: 'Biologisk mångfald fungerar som en försäkring: när flera arter gör samma jobb kan ekosystemet tåla att en försvinner. Därför är mångfald viktig även för arter som verkar "onödiga".' };
}
function gInvasive() {
  return { kind: 'choice',
    prompt: 'Varför kan en art som flyttas till en ny kontinent ibland öka mycket snabbare där än hemma?',
    options: ['Den saknar sina vanliga fiender, sjukdomar och konkurrenter', { t: 'Den blir större i det nya klimatet', miss: 'Storleken är inte förklaringen.' }, { t: 'Arter förökar sig alltid snabbare utomlands', miss: 'De flesta nya arter klarar sig inte alls – men några ökar snabbt.' }, { t: 'De nya arterna är alltid rovdjur', miss: 'Många invasiva arter är växter eller växtätare.' }],
    hints: ['Vad bromsar en population hemma?', 'Tänk på rovdjur och sjukdomar.', 'Vad händer med bromsarna när arten flyttar?'],
    why: 'Hemma hålls arten nere av fiender, parasiter och konkurrenter. I ett nytt område kan bromsarna saknas, och då kan populationen växa nästan exponentiellt tills den når en ny bärförmåga – på andra arters bekostnad.' };
}
function gPhotoResp() {
  return { kind: 'choice',
    prompt: 'Hur kommer energin in i ett ekosystem, och hur lämnar den?',
    options: ['In som solljus genom fotosyntesen – ut som värme från cellandningen', { t: 'In som värme – ut som solljus', miss: 'Det är tvärtom.' }, { t: 'In genom nedbrytarna – ut genom växterna', miss: 'Nedbrytarna återför ämnen, inte ny energi.' }, { t: 'Den kommer aldrig in eller ut – den går runt', miss: 'Det är materien som går runt. Energin flödar igenom.' }],
    hints: ['Var börjar alla näringskedjor?', 'Vad gör växterna med solljuset?', 'Vad blir energin till när den används?'],
    why: 'Fotosyntesen binder solenergi i socker. Cellandningen hos alla organismer – växter, djur och nedbrytare – frigör den, och till slut blir den värme. Därför behöver alla ekosystem ett ständigt flöde av solljus (eller, på havsbotten, kemisk energi).' };
}
function gAntiNo() {
  return { kind: 'choice',
    prompt: '"Om vi skjuter alla rovdjur blir det fler rådjur och harar – och det är alltid bra." Vad är det starkaste motargumentet?',
    options: ['Fler växtätare betar ned buskar och unga träd, och sedan kan maten ta slut även för dem', { t: 'Rovdjur är vackra', miss: 'Kan vara sant, men det säger inget om ekosystemet.' }, { t: 'Rådjur och harar behöver inga rovdjur', miss: 'Det stämmer delvis – men frågan gäller följderna för hela skogen.' }, { t: 'Det blir alltid färre rådjur utan rovdjur', miss: 'Det brukar bli fler, åtminstone först.' }],
    hints: ['Tänk i två steg: växtätare → deras mat.', 'Vad händer nära bärförmågan?', 'Kaskad.'],
    why: 'Utan rovdjur kan växtätarna öka tills de betar ned sin egen mat. Det skadar skogen, andra arter och till slut växtätarna själva. I Sverige styrs därför antalet rådjur och älgar delvis genom jakt.' };
}
const QUIZ_GENS = {
  2: [gThree, gReverse, gStep, gOver, gHunt, gLevel, gArrow, gServices, gPhotoResp],
  3: [gEff, gPeople, gFastest, gPropM, gMatter, gDiversity, gInvasive, gAntiNo, gCascade],
  4: [gMSY, gEffDouble, gMixedDiet, gLynxSteps, gKeystone, gModelLimits, gChaos, gFewLevels],
};
QUIZ_GENS[1] = QUIZ_GENS[2];

// =========================================================================================
// The stations
// =========================================================================================
let popM = null, growM = null, enM = null, webM = null;
const G = game({ id: 'ekosystemet', stations: [
  { id: 'pop', max: 7, start() {
    popM ||= PopModel($('pop-model'));
    round({ sid: 'pop', gens: POP_GENS, model: popM,
      explore: { text: 'Modellen räknar år för år hur många harar och lodjur som lever i ett skogsområde. Dra i reglagen och se hur kurvorna ändras. Dra i år-reglaget – eller på grafen – för att läsa av.',
        q: 'När harana blir många – vad gör lodjuren då?', options: ['De ökar, men några år efter harana', 'De ökar exakt samtidigt som harana', 'De minskar, för att de inte behövs'],
        why: 'Lodjuren behöver tid för att få ungar och föda upp dem. Därför kommer deras topp efter harens – titta på kurvorna.' },
      discuss: 'Ska man få jaga lodjur för att det ska bli fler harar och rådjur att jaga? Vad säger modellen – och vad tar den inte med?',
      learned: 'förklara hur populationer av rovdjur och byten påverkar varandra över tid, och hur resurser och jakt flyttar jämvikten (BI.7-9.1.3, 1.4).' });
  } },
  { id: 'grow', max: 7, start() {
    growM ||= GrowModel($('grow-model'));
    round({ sid: 'grow', gens: GROW_GENS, model: growM,
      explore: { text: 'Här växer en population år för år mot sin bärförmåga K – så många som maten och platsen räcker till. Prova reglagen, och slå på "Utan gräns".',
        q: 'Om det inte fanns någon gräns – hur skulle kurvan se ut?', options: ['Allt brantare uppåt (exponentiellt)', 'En rak linje', 'Den skulle plana ut ändå'],
        why: 'Utan gräns ger fler individer ännu fler ungar – kurvan blir allt brantare. Med en gräns blir den en S-kurva.', after: (m) => m.set({ free: true }) },
      discuss: 'Fiskare vill fånga mycket i dag, forskare säger "fånga mindre". Vem ska bestämma hur mycket torsk som får fiskas i Östersjön?',
      learned: 'beskriva sambandet mellan en population och de resurser som finns – bärförmåga, S-kurva och hållbart uttag (BI.7-9.1.3, 1.4).' });
  } },
  { id: 'energy', max: 7, start() {
    enM ||= PyramidModel($('energy-model'));
    round({ sid: 'energy', gens: ENERGY_GENS, model: enM,
      explore: { text: 'Pyramiden visar energin i varje nivå i en näringskedja. Byt ekosystem och ändra hur stor andel som går vidare i varje steg.',
        q: 'Ungefär hur stor del av gräsets energi hamnar i snoken, tre steg upp?', options: ['Ungefär 0,1 % – en tusendel', 'Ungefär 10 %', 'Ungefär 30 % – 10 % per steg', 'Ungefär 1 %'],
        why: '10 % av 10 % av 10 % = 0,1 %. Titta på pyramiden: snokens stapel är nästan osynlig.', after: (m) => m.set({ chain: 'ang' }) },
      discuss: 'Är det rimligt att äta mindre kött för att samma åkrar ska räcka åt fler? Vilka argument finns för och emot?',
      learned: 'följa energins flöde genom en näringskedja med 10 %-regeln och förklara varför energin flödar medan materien går i kretslopp (BI.7-9.1.3).' });
  } },
  { id: 'web', max: 7, start() {
    webM ||= WebModel($('web-model'));
    round({ sid: 'web', gens: WEB_GENS, model: webM,
      explore: { text: 'Tryck på en art i väven för att ta bort den – och se vem som får mindre mat, färre fiender eller försvinner. Prova också att låta en ny art flytta in.',
        q: 'Om sorkarna försvinner – vilken art får det svårast?', options: ['Hermelinen – den äter bara sork', 'Räven – den äter mest', 'Rådjuret – det är störst'],
        why: 'Hermelinen har bara en pil in: den blir helt utan mat. Räven har andra byten.', after: (m) => m.set({ rem: ['sork'] }) },
      discuss: 'Ska Sverige lägga pengar på att stoppa en ny art som mårdhunden? Vad kan hända om man inte gör det?',
      learned: 'förutsäga vad som händer i en näringsväv när en art försvinner eller en ny kommer, och förklara varför biologisk mångfald gör ekosystem tåligare (BI.7-9.1.3, 1.4).' });
  } },
  { id: 'quiz', max: 9, start() {
    round({ sid: 'quiz', gens: QUIZ_GENS, n: 8,
      learned: 'använda modeller för populationer, bärförmåga och energiflöde – och se vad en modell inte tar med (BI.7-9.1.3, 1.4, 3.2).' });
  } },
] });
showReach();

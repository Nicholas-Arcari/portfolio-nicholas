// src/pages/statistics/chartkit/kitText.js
// Il testo di cui parla una guida delle pagine di teoria: un riquadro di
// formule, una tabella, una sezione. Come le parti di un grafico, i suoi
// pezzi hanno un nome: la guida li accende (scuri su un fondo rosato, il
// resto resta leggibile), li copre finche' non si e' risposto, o chiede di
// trovarli e toccarli. Chi scrive la
// guida dice dove sta ogni pezzo:
//   formule   { line: 2 } una riga intera (dalla prima, che e' la 0),
//             { lines: [2, 4] } piu' righe, { line: 2, text: 'σ²/ε²' } un
//             pezzo di una riga ({ text } da solo: il primo che si trova),
//             con text [italiano, inglese] se cambia con la lingua, e nth
//             per il secondo, il terzo...
//   tabelle   { row: 1 } una riga del corpo, { col: 2 } una colonna con la
//             sua intestazione, { cell: [1, 2] } una casella, { rows: [...] }
//   sezioni   { block: 3 } un blocco (paragrafo, formule, tabella...), { blocks: [...] }
// La pagina segna i pezzi (data-piece, data-row, data-col, data-block), le
// parti pure di qui le dicono come; il resto, colori e attenuazione, e' del
// CSS (kitGuide.css).

const listOf = (v) => (v === null || v === undefined ? [] : Array.isArray(v) ? v : [v]);
const wordsOf = (text, lang) => (Array.isArray(text) ? text[lang === 'it' ? 0 : 1] : text);

/** Where every piece of a formula starts and ends in its lines: [{ names, from, to }] per line, the whole lines in `whole`, and the pieces not found. */
function placeFormula(lines, pieces, lang) {
  const whole = lines.map(() => []);
  const inside = lines.map(() => []);
  const missing = [];
  for (const [name, at] of Object.entries(pieces)) {
    const rows = at.lines ? listOf(at.lines) : at.line !== undefined ? [at.line] : null;
    if (at.text === undefined) {
      if (!rows || rows.some((r) => !lines[r] && lines[r] !== '')) missing.push(name);
      else rows.forEach((r) => whole[r].push(name));
      continue;
    }
    const text = wordsOf(at.text, lang);
    const nth = at.nth || 0;
    let found = false;
    for (const r of rows || lines.map((_, i) => i)) {
      let from = -1;
      for (let k = 0; k <= nth; k++) {
        from = (lines[r] || '').indexOf(text, from + 1);
        if (from < 0) break;
      }
      if (from >= 0) {
        inside[r].push({ names: [name], from, to: from + text.length });
        found = true;
        break;
      }
    }
    if (!found) missing.push(name);
  }
  // the same stretch for two names is one piece with both; two stretches that overlap otherwise cannot be both lit
  const merged = inside.map((row) => {
    const out = [];
    for (const p of [...row].sort((a, b) => a.from - b.from || b.to - a.to)) {
      const same = out.find((q) => q.from === p.from && q.to === p.to);
      if (same) same.names.push(...p.names);
      else if (out.some((q) => p.from < q.to && q.from < p.to)) missing.push(...p.names);
      else out.push(p);
    }
    return out;
  });
  return { whole, inside: merged, missing };
}

/**
 * A formula cut into its pieces, for the page that draws it: one entry per
 * line, { names (the pieces that are the whole line), parts: [text or {
 * names, text }] }, and `missing`, the names of the pieces that are not in
 * it (a guide that speaks of them would light nothing).
 */
export function formulaPieces(formula, pieces = {}, lang = 'en') {
  const lines = formula.split('\n');
  const { whole, inside, missing } = placeFormula(lines, pieces, lang);
  const out = lines.map((line, r) => {
    const parts = [];
    let at = 0;
    for (const p of inside[r]) {
      if (p.from > at) parts.push(line.slice(at, p.from));
      parts.push({ names: p.names, text: line.slice(p.from, p.to) });
      at = p.to;
    }
    if (at < line.length || !parts.length) parts.push(line.slice(at));
    return { names: whole[r], parts };
  });
  return { lines: out, missing };
}

/** The nodes of a piece of a table or of a section, as a CSS selector; for a formula, its marked spans. */
export function pieceSelector(name, at) {
  const any = (attr, values) => listOf(values).map((v) => `[${attr}="${v}"]`).join(', ');
  if (at.cell) return `[data-row="${at.cell[0]}"][data-col="${at.cell[1]}"]`;
  if (at.row !== undefined || at.rows) return any('data-row', at.rows || at.row);
  if (at.col !== undefined || at.cols) return any('data-col', at.cols || at.col);
  if (at.block !== undefined || at.blocks) return any('data-block', at.blocks || at.block);
  return `[data-piece~="${name}"]`;
}

/** How long a wrong piece, once touched, says so. */
const MISS_MS = 650;

/**
 * The text of a guide inside `root`. `pieces`: { name: where it is } as
 * above. `reveal(nodes)`, optional, brings the lit nodes into sight (a long
 * section). Returns:
 *   has(name)               whether the text has that piece
 *   setLight(names)         lights them (null or []: none)
 *   setVeil(names), unveil()  covers them until the reader has answered, and uncovers them
 *   spot(goal, found)       makes every piece something to touch (or reach with the keyboard), until
 *                           one of `goal` is touched: found(name); returns the function that ends it
 *   refresh()               the same pieces lit, covered and to touch, on the nodes the page has now
 *                           (drawn again in another language, a formula has new ones)
 *   destroy()
 * It remembers names, not nodes: what it does holds on whatever the page draws.
 */
export function createText(root, pieces = {}, { reveal = null } = {}) {
  const selectors = Object.fromEntries(Object.entries(pieces).map(([name, at]) => [name, pieceSelector(name, at)]));
  const nodesOf = (names) => [...new Set(listOf(names).flatMap((name) => (selectors[name] ? [...root.querySelectorAll(selectors[name])] : [])))];
  const all = () => nodesOf(Object.keys(selectors));
  // the names asked for, and the nodes that have them now
  let litNames = [];
  let lit = [];
  let veilNames = [];
  let veiled = [];
  // the touch asked for now: binds its listeners to the nodes of the moment, and unbinds them
  let spotting = null;

  const light = (names, { quiet = false } = {}) => {
    for (const node of lit) node.classList.remove('is-on');
    litNames = listOf(names);
    lit = nodesOf(litNames);
    for (const node of lit) node.classList.add('is-on');
    root.classList.toggle('is-lit', lit.length > 0);
    if (lit.length && reveal && !quiet) reveal(lit);
  };
  const setLight = (names) => light(names);
  const uncover = () => {
    for (const node of veiled) {
      node.classList.remove('is-veiled');
      node.removeAttribute('aria-hidden');
    }
    veiled = [];
  };
  const cover = (names) => {
    uncover();
    veilNames = listOf(names);
    veiled = nodesOf(veilNames);
    for (const node of veiled) {
      node.classList.add('is-veiled');
      node.setAttribute('aria-hidden', 'true');
    }
  };
  const unveil = () => {
    uncover();
    veilNames = [];
  };

  function spot(goal, found) {
    const wanted = new Set(listOf(goal));
    const timers = new Set();
    let nodes = [];
    // the names of the pieces a node belongs to: its own, and those around it (a piece inside a line is part of the line too)
    const namesAt = (node) => Object.keys(selectors).filter((name) => [...root.querySelectorAll(selectors[name])].some((n) => n === node || n.contains(node)));
    const press = (node) => {
      const hit = namesAt(node).find((name) => wanted.has(name));
      if (hit) {
        end();
        found(hit);
        return;
      }
      node.classList.add('is-miss');
      const timer = setTimeout(() => {
        node.classList.remove('is-miss');
        timers.delete(timer);
      }, MISS_MS);
      timers.add(timer);
    };
    // the innermost piece answers: the pieces around it do not hear the same touch again. A touch on
    // a guide inside a piece is for that guide, not an answer
    const onClick = (e) => {
      const other = e.target.closest && e.target.closest('.kit-guide');
      if (other && e.currentTarget.contains(other)) return;
      e.preventDefault();
      e.stopPropagation();
      press(e.currentTarget);
    };
    const onKey = (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      onClick(e);
    };
    // a piece may be reachable with the keyboard on its own (a box of formulas that scrolls): it gets back
    // its attributes when the touch ends
    const before = new Map();
    const restore = (node, name) => {
      const value = before.get(node)[name];
      if (value === null) node.removeAttribute(name);
      else node.setAttribute(name, value);
    };
    // a piece with smaller pieces inside (a line of a formula) answers the pointer, but it is not a button:
    // a button may not hold others, and from the keyboard its pieces, which count for it too, are enough
    const bind = () => {
      nodes = all();
      const holds = (node) => nodes.some((other) => other !== node && node.contains(other));
      for (const node of nodes) {
        before.set(node, { tabindex: node.getAttribute('tabindex'), role: node.getAttribute('role') });
        node.classList.add('is-spot');
        if (!holds(node)) {
          node.setAttribute('tabindex', '0');
          node.setAttribute('role', 'button');
        }
        node.addEventListener('click', onClick);
        node.addEventListener('keydown', onKey);
      }
      root.classList.add('is-spotting');
    };
    const unbind = () => {
      for (const node of nodes) {
        node.classList.remove('is-spot', 'is-miss');
        restore(node, 'tabindex');
        restore(node, 'role');
        node.removeEventListener('click', onClick);
        node.removeEventListener('keydown', onKey);
      }
      nodes = [];
      before.clear();
      root.classList.remove('is-spotting');
    };
    const me = {
      rebind: () => {
        unbind();
        bind();
      },
    };
    function end() {
      if (spotting !== me) return;
      unbind();
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
      spotting = null;
    }
    if (spotting) spotting.end();
    me.end = end;
    spotting = me;
    bind();
    return end;
  }

  return {
    has: (name) => !!selectors[name],
    setLight,
    setVeil: cover,
    unveil,
    spot,
    refresh() {
      light(litNames, { quiet: true });
      if (veilNames.length) cover(veilNames);
      if (spotting) spotting.rebind();
    },
    destroy() {
      if (spotting) spotting.end();
      light(null, { quiet: true });
      unveil();
    },
  };
}

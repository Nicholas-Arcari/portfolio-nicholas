// build/charts/agent.mjs
// Le funzioni che la prova dei grafici esegue dentro la pagina: dopo il
// caricamento il driver valuta agent() e la mette in window.__charts.
// Si appoggiano solo a quello che il kit mette nel DOM, uguale nel sito e
// negli zip: i canvas in .kit-plot (quello aria-hidden e' la
// sovrapposizione), .kit-tools con .is-zoomed e i suoi tre pulsanti (+, -,
// tutto il grafico), .kit-hint, .chart-tip, .kit-player con .kit-play e
// .kit-step, .kit-guide con la domanda (.kit-ask) e la scheda dei passi
// (.kit-card), e il cursore che il kit, o il canvas stesso, mette sopra una
// cosa da trascinare. Gli elementi che una prova segue hanno un nome in
// data-check; i grafici della pagina un numero in data-chart. Nelle pagine
// di teoria le guide hanno un nome in data-guide, e parlano del riquadro o
// della tabella accanto a loro (.th-guided), o della loro sezione.
// agent() passa alla pagina come sorgente: non usa niente fuori di se'.

export function agent() {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const frames = (n) => new Promise((resolve) => {
    const next = (k) => (k ? requestAnimationFrame(() => next(k - 1)) : resolve());
    next(n);
  });
  // test() finche' da' qualcosa, o finche' il tempo finisce
  const until = async (test, ms) => {
    const end = Date.now() + ms;
    for (;;) {
      const value = test();
      if (value || Date.now() > end) return value;
      await sleep(25);
    }
  };
  const named = (name) => document.querySelector(`[data-check="${name}"]`);
  const box = (el) => {
    const q = el.getBoundingClientRect();
    return { x: q.left, y: q.top, w: q.width, h: q.height };
  };
  const center = (el) => el.scrollIntoView({ block: 'center', behavior: 'instant' });
  const stage = (c) => c.closest('.kit-stage');
  const tools = (c) => {
    const t = stage(c) && stage(c).querySelector('.kit-tools');
    return t && !t.hidden ? t : null;
  };
  const zoomed = (c) => {
    const t = tools(c);
    return !!t && t.classList.contains('is-zoomed');
  };
  const tip = (c) => {
    const t = c.parentElement.querySelector('.chart-tip');
    return t && !t.hidden && t.textContent.trim() ? t.textContent.trim().slice(0, 80) : null;
  };
  const hint = (c) => {
    const h = stage(c) && stage(c).querySelector('.kit-hint');
    return !!h && !h.hidden;
  };
  // disegnato: finito di entrare in scena, e non tutto di un colore (basta un pixel ogni 97 per dirlo)
  const drawn = (c) => {
    if (!c.width || !c.height || c.classList.contains('is-entering')) return false;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let varied = 0;
    for (let i = 0; i < d.length; i += 4 * 97) if (d[i] !== d[0] || d[i + 1] !== d[1] || d[i + 2] !== d[2] || d[i + 3] !== d[3]) varied++;
    return varied >= 3;
  };
  // c'e' qualcosa di disegnato in tutte e due le meta' del canvas, quella di sinistra e quella di destra
  const whole = (c) => [0, 1].every((side) => {
    const w = Math.floor(c.width / 2);
    const d = c.getContext('2d').getImageData(side * w, 0, w, c.height).data;
    let varied = 0;
    for (let i = 0; i < d.length; i += 4 * 97) if (d[i] !== d[0] || d[i + 1] !== d[1] || d[i + 2] !== d[2] || d[i + 3] !== d[3]) varied++;
    return varied >= 3;
  });
  // il disegno di un grafico, sovrapposizione compresa, in un numero: cambia quando cambia il disegno
  const hash = (c) => {
    let h = 0;
    const over = c.nextElementSibling && c.nextElementSibling.tagName === 'CANVAS' ? c.nextElementSibling : null;
    for (const cv of [c, over]) {
      if (!cv || !cv.width || !cv.height) continue;
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      for (let i = 0; i < d.length; i += 4 * 37) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7 + d[i + 3] * 11) % 1000000007;
    }
    return h;
  };
  // eventi che vede solo la pagina: niente scorrimento, niente selezione, nessun effetto fuori del canvas
  const wheelOn = (c, x, y, ctrl) => c.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: x, clientY: y, deltaY: ctrl ? -300 : 120, deltaMode: 0, ctrlKey: ctrl }));
  const pointerOn = (c, type, x, y) => c.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerType: 'mouse', pointerId: 1, isPrimary: true }));
  // la parte di pagina che un titolo apre: fino al prossimo titolo dello stesso livello o piu' alto, oppure
  // il riquadro "Try it" in cui sta; un id che non e' un titolo e' la sua parte
  const section = (id) => {
    const h = document.getElementById(id);
    if (!h) return [];
    const tryBox = h.closest('.hw4-try, .try');
    if (tryBox) return [tryBox];
    if (!/^H[1-6]$/.test(h.tagName)) return [h];
    const level = Number(h.tagName[1]);
    const parts = [];
    for (let el = h.nextElementSibling; el && !(/^H[1-6]$/.test(el.tagName) && Number(el.tagName[1]) <= level); el = el.nextElementSibling) parts.push(el);
    return parts;
  };
  // il disegno di un grafico quando ha finito di muoversi: lo stesso numero per tre volte di fila
  const still = async (c) => {
    let [last, same] = [hash(c), 0];
    for (const end = Date.now() + 4000; same < 3 && Date.now() < end;) {
      await sleep(60);
      const now = hash(c);
      same = now === last ? same + 1 : 0;
      last = now;
    }
    return last;
  };
  // la guida di un grafico: il suo posto, e quello che la scheda mostra adesso
  const guideOf = (c) => (c.closest('.kit-figure') || c.closest('.kit-stage')).querySelector('.kit-guide');
  const seen = (el) => !!el && !el.hidden && el.offsetParent !== null;
  const said = (g, name) => {
    const el = g.querySelector(`.${name}`);
    return seen(el) ? el.textContent.trim() : '';
  };
  // parole che in una guida non devono comparire: vengono da un numero che manca, o sono trattini lunghi
  const BROKEN = /undefined|NaN|\bnull\b|n\/a|n\/d|\[object|[\u2010-\u2015\u2212]/;
  // quanti caratteri regge ogni testo prima che la scheda smetta di leggersi in un colpo d'occhio (quello
  // che viene dopo un passo fatto puo' cominciare con le parole dell'etichetta del grafico)
  const MOST = { question: 62, step: 235, answer: 60, after: 340 };
  // in un campo di testo si scrive una frase vera, poi una parola, poi una lettera
  const writeIn = (field, text) => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, text);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const SENTENCES = ['The bridge is open tonight, bring the map and wait for the signal', 'hello', 'e'];
  // il testo di cui parla la guida di una pagina di teoria: il riquadro o la tabella accanto a lei, o la sua sezione
  const textOf = (g) => {
    const box = g.closest('.th-guided');
    return box ? box.querySelector('pre, table') : g.parentElement;
  };
  // i modi di fare quello che un passo chiede, con eventi che vede solo la pagina
  const TASKS = {
    // un comando dentro la scheda: un cursore si prova ai due capi e poi valore per valore, un elenco e una
    // fila di pulsanti voce per voce, un campo di testo con frasi lunghe e corte, finche' il passo e' soddisfatto
    async move(g) {
      const node = g.querySelector('.kit-task [data-kind]');
      if (!node) return false;
      const { kind } = node.dataset;
      const over = () => said(g, 'kit-after') || !node.isConnected;
      const done = (ms) => until(over, ms);
      // un pulsante: se dopo averlo premuto dice un'altra cosa (pausa) ha avviato qualcosa, a cui si da' il suo
      // tempo e che poi si ferma; se dice ancora la stessa aggiunge un poco alla volta, e si preme di nuovo
      if (kind === 'action') {
        const button = () => node.querySelector('button');
        const label = button().textContent;
        const same = () => !button() || button().textContent === label;
        for (let i = 0; i < 30 && !over() && same(); i++) {
          button().click();
          await until(() => over() || !same(), i ? 700 : 1500);
        }
        const ok = over() || (!same() && (await done(60000)));
        if (!same()) button().click();
        return !!ok;
      }
      const put = (input, event, change) => () => {
        change(input);
        input.dispatchEvent(new Event(event, { bubbles: true }));
      };
      const input = node.querySelector('input');
      const list = node.querySelector('select');
      const field = node.querySelector('textarea');
      const values = input ? Array.from({ length: Number(input.max) - Number(input.min) + 1 }, (_, i) => Number(input.min) + i) : [];
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      const tries = field ? SENTENCES.map((text) => () => writeIn(field, text)) : input
        ? [values[values.length - 1], ...values].map((v) => put(input, 'input', () => set.call(input, String(v))))
        : list
          ? [...list.options].map((o, i) => put(list, 'change', () => {
            list.selectedIndex = i;
          }))
          : [...node.querySelectorAll('button')].map((b) => () => b.click());
      for (let i = 0; i < tries.length; i++) {
        tries[i]();
        if (await done(i < 2 ? 1200 : 500)) return true;
      }
      return false;
    },
    // un pezzo del testo da toccare: si toccano tutti, uno dopo l'altro, finche' la guida non dice di averlo
    // trovato (quelli sbagliati lo dicono, e il passo aspetta)
    async spot(g) {
      for (const piece of [...textOf(g).querySelectorAll('.is-spot')]) {
        if (!piece.classList.contains('is-spot')) continue;
        piece.click();
        if (await until(() => said(g, 'kit-after'), 300)) return true;
      }
      return false;
    },
    // una domanda: la prima risposta
    async pick(g) {
      g.querySelector('.kit-task .kit-answer').click();
      return !!(await until(() => said(g, 'kit-after'), 1500));
    },
    // una curva da disegnare da sinistra a destra, poi quella vera
    async sketch(g, c) {
      const main = () => g.querySelector('.kit-do .kit-main');
      const q = c.getBoundingClientRect();
      const y = (k) => q.top + q.height * (0.3 + 0.2 * k);
      pointerOn(c, 'pointerdown', q.left + q.width * 0.16, y(0));
      for (let k = 0; k <= 40; k++) pointerOn(c, 'pointermove', q.left + q.width * (0.16 + (0.8 * k) / 40), y(k / 40));
      pointerOn(c, 'pointerup', q.left + q.width * 0.96, y(1));
      if (!(await until(() => main() && !main().disabled, 1500))) return false;
      main().click();
      return !!(await until(() => /\d\s*%/.test(said(g, 'kit-after')), 2500));
    },
    // un'animazione da guardare fino in fondo, quattro volte piu' in fretta
    async watch(g, c) {
      const [fast, play] = [c.closest('.kit-figure').querySelector('.kit-player .kit-speed button:last-child'), g.querySelector('.kit-do .kit-step-button')];
      if (!play) return false;
      if (fast) fast.click();
      play.click();
      return !!(await until(() => said(g, 'kit-after'), 30000));
    },
    // un posto da trovare passando sopra il grafico, riga per riga, un fotogramma per punto (l'etichetta
    // legge il puntatore una volta per fotogramma): righe abbastanza fitte da non saltare un punto, in un
    // ordine che le sparge; per una barra basta la prima, con il passo piu' corto
    async find(g, c) {
      const q = c.getBoundingClientRect();
      const rows = Math.max(11, Math.ceil(q.height / 18));
      const order = Array.from({ length: rows }, (_, k) => k).sort((a, b) => ((a * 0.618034) % 1) - ((b * 0.618034) % 1));
      for (const [i, k] of order.entries()) {
        for (let x = q.width * 0.04; x < q.width; x += i ? 10 : 5) {
          pointerOn(c, 'pointermove', q.left + x, q.top + (q.height * (k + 0.5)) / rows);
          await frames(1);
          if (said(g, 'kit-after')) return true;
        }
      }
      return false;
    },
  };
  // che cosa chiede il passo che la scheda mostra: uno dei compiti, 'page' per qualcosa da fare sulla pagina, o niente
  const taskOf = (g) => {
    const { step } = g.querySelector('.kit-card').dataset;
    return step === 'page' || TASKS[step] ? step : null;
  };
  const find = (id, selector) => section(id).flatMap((e) => (e.matches(selector) ? [e] : []).concat([...e.querySelectorAll(selector)]));
  const CHARTS = '.kit-plot canvas:not([aria-hidden])';

  return {
    // l'ancora c'e' e nessun calcolo e' in corso
    ready(anchors, pending) {
      return anchors.some((a) => document.getElementById(a)) && !document.querySelector(pending) && !document.querySelector('.kit-busy:not([hidden])');
    },
    idle: () => until(() => !document.querySelector('.kit-busy:not([hidden])'), 30000).then(Boolean),
    overflow: () => document.documentElement.scrollWidth - document.documentElement.clientWidth,

    // i grafici della pagina, numerati: i loro titoli
    charts() {
      const list = [...document.querySelectorAll(CHARTS)];
      list.forEach((c, i) => {
        c.dataset.chart = String(i);
      });
      return list.map((c) => (c.getAttribute('aria-label') || c.className).slice(0, 60));
    },
    // il grafico i al centro dello schermo: disegnato? con lo zoom?
    // (le sezioni lontane hanno content-visibility: auto, e si disegnano solo vicino allo schermo)
    async visit(i) {
      const c = document.querySelector(`[data-chart="${i}"]`);
      center(c);
      await frames(2);
      return { drawn: !!(await until(() => drawn(c), 3000)), zoomable: !!tools(c), source: !!stage(c) && stage(c).classList.contains('kit-source') };
    },
    // la pagina va in stampa: i grafici sono tutti interi, anche quelli mai visti, che sullo schermo aspettano
    // di entrare in scena; e la tela trasparente non si stampa (non segue la larghezza del foglio)
    paper() {
      window.dispatchEvent(new Event('beforeprint'));
      const there = [...document.querySelectorAll(CHARTS)].filter((c) => c.offsetParent);
      const bad = there.filter((c) => !c.width || !c.height || c.classList.contains('is-entering') || !whole(c)).map((c) => (c.getAttribute('aria-label') || c.className).slice(0, 44));
      window.dispatchEvent(new Event('afterprint'));
      const onPaper = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).filter((r) => r.media && r.media.mediaText === 'print').flatMap((r) => [...r.cssRules]);
      return { count: there.length, bad, overlay: onPaper.some((r) => /\.kit-overlay/.test(r.selectorText) && r.style.display === 'none') };
    },
    // lo zoom del grafico i con eventi della pagina: Ctrl + rotella ingrandisce (nel primo punto del
    // disegno, fra alcuni), la rotella da sola mostra il suggerimento, il terzo pulsante torna indietro
    async sweep(i) {
      const c = document.querySelector(`[data-chart="${i}"]`);
      if (!tools(c)) return { zoomable: false };
      center(c);
      await frames(2);
      const q = c.getBoundingClientRect();
      let zoomedIn = false;
      for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.3], [0.4, 0.65], [0.6, 0.2], [0.5, 0.85]]) {
        wheelOn(c, q.left + q.width * fx, q.top + q.height * fy, true);
        zoomedIn = await until(() => zoomed(c), 500);
        if (zoomedIn) break;
      }
      wheelOn(c, q.left + q.width * 0.5, q.top + q.height * 0.5, false);
      const hinted = await until(() => hint(c), 800);
      const reset = tools(c) && tools(c).querySelectorAll('button')[2];
      if (reset) reset.click();
      const back = await until(() => !zoomed(c), 800);
      return { zoomable: true, zoomed: !!zoomedIn, hint: !!hinted, back: !!back };
    },
    // la guida del grafico i. Prima si legge da cima a fondo senza toccare niente: ogni passo ha le sue
    // parole, e chiusa la scheda il grafico e' quello di prima. Poi si fa quello che ogni passo chiede, e
    // a ogni domanda si danno anche le altre risposte. Un passo che si fa nella pagina (un pulsante, un
    // punto da trascinare) lo provano le prove dell'homework. `words`: tutto quello che la guida ha detto
    async guide(i) {
      const c = document.querySelector(`[data-chart="${i}"]`);
      center(c);
      const g = guideOf(c);
      const ask = g && g.querySelector('.kit-ask');
      if (!ask) return { question: null };
      const written = [...document.querySelectorAll('textarea[data-control], input[type=text][data-control]')].map((field) => [field, field.value]);
      await until(() => drawn(c), 3000);
      const out = { question: ask.textContent.trim(), steps: 0, wrong: [], tasks: [], words: [] };
      const check = (text, what, most) => {
        out.words.push(`${what}: ${text}`);
        if (!text || BROKEN.test(text)) out.wrong.push(`${what}: "${text}"`);
        else if (text.length > most) out.wrong.push(`${what}: ${text.length} caratteri, al massimo ${most}`);
      };
      check(out.question, 'domanda', MOST.question);
      const next = () => g.querySelector('.kit-next');
      const replies = () => [...g.querySelectorAll('.kit-task .kit-answer')];
      const close = () => g.querySelector('.kit-close').click();
      // le domande con le loro risposte: il passo e quante sono
      const picks = [];
      // una domanda, riaperta la scheda, si ritrova contando le domande: i passi prima di lei possono non
      // servire piu', se intanto e' gia' stato mosso il comando che chiedevano
      const reopenAt = async (nth) => {
        ask.click();
        for (let s = count(), met = 0; s > 0; s--) {
          await frames(1);
          if (taskOf(g) === 'pick' && met++ === nth) return true;
          if (s > 1) next().click();
        }
        return false;
      };
      const count = () => g.querySelectorAll('.kit-dots i').length;
      const before = await still(c);
      ask.click();
      out.steps = count();
      for (let k = 0; k < out.steps; k++) {
        await frames(3);
        check(said(g, 'kit-words'), `passo ${k + 1}`, MOST.step);
        if (k < out.steps - 1) next().click();
      }
      close();
      await frames(2);
      if (g.querySelector('.kit-card')) out.wrong.push('la scheda non si chiude');
      if ((await still(c)) !== before) out.wrong.push('chiusa la scheda il grafico non e\' quello di prima');
      ask.click();
      for (let k = 0; k < out.steps; k++) {
        await sleep(80);
        const task = taskOf(g);
        if (task && TASKS[task]) {
          out.tasks.push(task);
          if (task === 'pick') {
            picks.push([k, replies().length]);
            replies().forEach((b) => check(b.textContent.trim(), `passo ${k + 1}, risposta`, MOST.answer));
          }
          if (!(await TASKS[task](g, c))) out.wrong.push(`passo ${k + 1}, ${task}: non si riesce a farlo`);
          check(said(g, 'kit-after') || 'fatto', `passo ${k + 1}, dopo`, MOST.after);
          if (task === 'pick' && replies().filter((b) => b.classList.contains('is-right')).length !== 1) out.wrong.push(`passo ${k + 1}: le risposte giuste non sono una`);
        } else if (task) out.tasks.push(task);
        next().click();
      }
      await frames(2);
      if (g.querySelector('.kit-card')) out.wrong.push('dopo l\'ultimo passo la scheda resta aperta');
      else if (!ask.classList.contains('is-read')) out.wrong.push('la domanda non e\' segnata come letta');
      for (const [nth, [k, n]] of picks.entries()) {
        for (let j = 1; j < n; j++) {
          if (await reopenAt(nth)) {
            replies()[j].click();
            await until(() => said(g, 'kit-after'), 1500);
            check(said(g, 'kit-after'), `passo ${k + 1}, dopo la risposta ${j + 1}`, MOST.after);
          } else out.wrong.push(`passo ${k + 1}: riaperta la scheda la domanda non c'e' piu'`);
          close();
        }
      }
      // quello che c'era scritto nella pagina torna com'era: le verifiche ci contano
      for (const [field, text] of written) {
        if (field.value !== text) writeIn(field, text);
      }
      return out;
    },
    // le guide di una pagina di teoria, per nome: le sezioni, i riquadri di formule, le tabelle
    textGuides() {
      return [...document.querySelectorAll('.th-page [data-guide]')].map((g) => g.dataset.guide);
    },
    // la guida di teoria `name`, come guide(i): prima letta da cima a fondo, poi fatta, con tutte le risposte.
    // Aperta, il suo piccolo grafico si disegna e la pagina non si allarga; chiusa, il grafico se ne va e il
    // testo torna com'era, senza pezzi accesi, coperti o da toccare. Con axe, mentre la si legge, axe-core
    // (che la prova ha messo nella pagina) guarda a ogni passo la guida e il suo testo: access, le violazioni
    async textGuide(name, { axe = false } = {}) {
      const g = document.querySelector(`[data-guide="${name}"]`);
      const out = { question: null, steps: 0, wrong: [], tasks: [], words: [], access: [] };
      if (!g) return out;
      const fold = g.closest('details');
      if (fold && !fold.open) fold.open = true;
      await frames(2);
      center(g);
      const ask = g.querySelector('.kit-ask');
      if (!ask) return out;
      const text = textOf(g);
      const marked = () => [text, ...text.querySelectorAll('*')].filter((e) => e.matches('.is-lit, .is-on, .is-veiled, .is-spot, .is-spotting')).length;
      const check = (said, what, most) => {
        out.words.push(`${what}: ${said}`);
        if (!said || BROKEN.test(said)) out.wrong.push(`${what}: "${said}"`);
        else if (said.length > most) out.wrong.push(`${what}: ${said.length} caratteri, al massimo ${most}`);
      };
      out.question = ask.textContent.trim();
      check(out.question, 'domanda', MOST.question);
      const next = () => g.querySelector('.kit-next');
      const replies = () => [...g.querySelectorAll('.kit-task .kit-answer')];
      const close = () => g.querySelector('.kit-close').click();
      const count = () => g.querySelectorAll('.kit-dots i').length;
      const figure = () => g.querySelector('.kit-card canvas.hw1-canvas');
      const picks = [];
      const reopenAt = async (nth) => {
        ask.click();
        for (let s = count(), met = 0; s > 0; s--) {
          await frames(1);
          if (taskOf(g) === 'pick' && met++ === nth) return true;
          if (s > 1) next().click();
        }
        return false;
      };
      ask.click();
      out.steps = count();
      await frames(2);
      if (figure() && !(await until(() => drawn(figure()), 3000))) out.wrong.push('il grafico della guida non si disegna');
      const wider = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      if (wider > 0) out.wrong.push(`aperta la guida la pagina si allarga di ${wider} px`);
      const scope = g.closest('.th-guided') || g.parentElement;
      for (let k = 0; k < out.steps; k++) {
        await frames(3);
        check(said(g, 'kit-words'), `passo ${k + 1}`, MOST.step);
        if (axe && window.axe) {
          // a meta' della dissolvenza della scheda, o di un pulsante che cambia colore, il contrasto non e' quello vero
          const moving = scope.getAnimations({ subtree: true }).filter((a) => a.effect && Number.isFinite(a.effect.getComputedTiming().endTime));
          await Promise.all(moving.map((a) => a.finished.catch(() => null)));
          const result = await window.axe.run(scope, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
          for (const v of result.violations) out.access.push(`passo ${k + 1}: ${v.id} (${v.nodes[0].target.join(' ').slice(-60)})`);
        }
        if (k < out.steps - 1) next().click();
      }
      close();
      await frames(2);
      if (g.querySelector('.kit-card')) out.wrong.push('la scheda non si chiude');
      if (figure()) out.wrong.push('chiusa la guida il suo grafico resta');
      if (marked()) out.wrong.push('chiusa la guida il testo non torna com\'era');
      ask.click();
      for (let k = 0; k < out.steps; k++) {
        await sleep(80);
        const task = taskOf(g);
        if (task && TASKS[task]) {
          out.tasks.push(task);
          if (task === 'pick') {
            picks.push([k, replies().length]);
            replies().forEach((b) => check(b.textContent.trim(), `passo ${k + 1}, risposta`, MOST.answer));
          }
          if (!(await TASKS[task](g, figure()))) out.wrong.push(`passo ${k + 1}, ${task}: non si riesce a farlo`);
          check(said(g, 'kit-after') || 'fatto', `passo ${k + 1}, dopo`, MOST.after);
          if (task === 'pick' && replies().filter((b) => b.classList.contains('is-right')).length !== 1) out.wrong.push(`passo ${k + 1}: le risposte giuste non sono una`);
        } else if (task) out.tasks.push(task);
        next().click();
      }
      await frames(2);
      if (g.querySelector('.kit-card')) out.wrong.push('dopo l\'ultimo passo la scheda resta aperta');
      else if (!ask.classList.contains('is-read')) out.wrong.push('la domanda non e\' segnata come letta');
      if (marked()) out.wrong.push('dopo l\'ultimo passo il testo non torna com\'era');
      for (const [nth, [k, n]] of picks.entries()) {
        for (let j = 1; j < n; j++) {
          if (await reopenAt(nth)) {
            replies()[j].click();
            await until(() => said(g, 'kit-after'), 1500);
            check(said(g, 'kit-after'), `passo ${k + 1}, dopo la risposta ${j + 1}`, MOST.after);
          } else out.wrong.push(`passo ${k + 1}: riaperta la scheda la domanda non c'e' piu'`);
          close();
        }
      }
      await frames(2);
      if (marked()) out.wrong.push('alla fine il testo non torna com\'era');
      return out;
    },
    // il mouse sopra ogni voce della legenda del grafico i: il disegno cambia, e poi torna com'era
    async lights(i) {
      const c = document.querySelector(`[data-chart="${i}"]`);
      // dentro la figura, oppure subito dopo il riquadro di un canvas che disegna da se'
      const holder = c.closest('.kit-figure') || stage(c).nextElementSibling;
      const items = [...(holder ? holder.querySelectorAll('.hw-legend button, .series-legend button') : [])].filter((b) => seen(b) && b.getAttribute('aria-pressed') === 'true');
      if (items.length < 2) return { items: items.length, wrong: [] };
      center(c);
      await until(() => drawn(c), 3000);
      const before = await still(c);
      const wrong = [];
      // se le altre voci non hanno ancora niente di disegnato (un grafico che parte vuoto), accenderne una non cambia nulla
      const alone = async (b) => {
        if (!c.closest('.kit-figure')) return false;
        const others = items.filter((item) => item !== b);
        others.forEach((item) => item.click());
        await sleep(40);
        const same = (await still(c)) === before;
        others.forEach((item) => item.click());
        await sleep(40);
        await still(c);
        return same;
      };
      for (const b of items) {
        const over = (type) => b.dispatchEvent(new PointerEvent(type, { bubbles: !/enter|leave/.test(type), pointerType: 'mouse', relatedTarget: document.body }));
        ['pointerover', 'pointerenter', 'pointermove'].forEach(over);
        await sleep(40);
        const lit = await still(c);
        ['pointerout', 'pointerleave'].forEach(over);
        await sleep(40);
        const after = await still(c);
        if (lit === before && !(await alone(b))) wrong.push(`${b.textContent.trim()}: non si accende`);
        if (after !== before) wrong.push(`${b.textContent.trim()}: dopo non torna com'era`);
      }
      return { items: items.length, wrong };
    },
    // la guida di un grafico con un nome, aperta al primo passo che chiede `task`; dice dove sta il pulsante principale
    async openAt(name, task) {
      const c = named(name);
      const g = guideOf(c);
      await until(() => drawn(c), 3000);
      if (!g.querySelector('.kit-card')) g.querySelector('.kit-ask').click();
      const n = g.querySelectorAll('.kit-dots i').length;
      for (let k = 0; k < n; k++) {
        await sleep(60);
        if (taskOf(g) === task) {
          await still(c);
          return true;
        }
        if (k < n - 1) g.querySelector('.kit-next').click();
      }
      return false;
    },
    // quello che la scheda dice adesso, e dove sono i suoi pulsanti
    card(name) {
      const g = guideOf(named(name));
      return { open: !!g.querySelector('.kit-card'), text: said(g, 'kit-words'), after: said(g, 'kit-after'), main: seen(g.querySelector('.kit-do .kit-main')) ? { ...box(g.querySelector('.kit-do .kit-main')), disabled: g.querySelector('.kit-do .kit-main').disabled } : null };
    },
    // la scheda al centro dello schermo, per un clic vero su un suo pulsante
    async placeCard(name) {
      const card = guideOf(named(name)).querySelector('.kit-card');
      if (card) center(card);
      await frames(2);
    },
    closeCard(name) {
      const b = guideOf(named(name)).querySelector('.kit-close');
      if (b) b.click();
    },
    // le verifiche: quelle fallite, e i riepiloghi, che cominciano con "n of m", "n verifiche su m",
    // "n checks out of m"... (non "137,425 jumps of 16 kangaroos")
    checks(selector) {
      const all = [...document.querySelectorAll(selector)];
      const text = (e) => e.textContent.replace(/\s+/g, ' ').trim();
      const summary = /^(\d+)\s+(?:of|(?:checks|verifiche|controlli)(?:\s+superate)?\s+(?:su|out of))\s+(\d+)/i;
      const sums = all.map((e) => text(e).match(summary)).filter(Boolean).map((m) => ({ ok: Number(m[1]), total: Number(m[2]) }));
      return { bad: all.filter((e) => e.classList.contains('is-bad')).map((e) => text(e).slice(0, 100)), sums };
    },
    // tutte le animazioni del kit: partono e avanzano, poi si fermano. Il passo si guarda ogni 50 ms: una
    // animazione corta, che parte dall'inizio e arriva in fondo prima della fine della prova, avanza lo stesso
    async players() {
      const bars = [...document.querySelectorAll('.kit-player')].filter((p) => !p.hidden && p.querySelector('.kit-play'));
      const step = (p) => (p.querySelector('.kit-step') || {}).textContent || '';
      const before = bars.map(step);
      const seen = bars.map(() => new Set());
      bars.forEach((p) => p.querySelector('.kit-play').click());
      for (const end = Date.now() + 1500; Date.now() < end;) {
        bars.forEach((p, i) => seen[i].add(step(p)));
        await sleep(50);
      }
      bars.forEach((p) => {
        const play = p.querySelector('.kit-play');
        if (play.getAttribute('aria-pressed') === 'true') play.click();
      });
      return bars.map((p, i) => ({ moved: [...seen[i]].some((s) => s !== before[i]), from: before[i], steps: seen[i].size }));
    },

    // dare un nome al k-esimo elemento di una sezione (o della pagina, senza sezione), eventualmente fra quelli
    // con un titolo (aria-label) che corrisponde a label; lo porta al centro dello schermo
    mark(name, { section: id = null, selector = CHARTS, k = 0, label = null } = {}) {
      document.querySelectorAll(`[data-check="${name}"]`).forEach((e) => e.removeAttribute('data-check'));
      let list = id ? find(id, selector) : [...document.querySelectorAll(selector)];
      if (label) list = list.filter((e) => new RegExp(label, 'i').test(e.getAttribute('aria-label') || ''));
      const el = list[k];
      if (!el) return null;
      el.dataset.check = name;
      center(el);
      return box(el);
    },
    async place(name) {
      center(named(name));
      await frames(2);
      return box(named(name));
    },
    state(name) {
      const c = named(name);
      return { ...box(c), zoomed: zoomed(c), tools: !!tools(c), tip: tip(c), hint: hint(c), hash: hash(c), value: c.getAttribute('aria-valuetext') || '' };
    },
    // dove sono i pulsanti dello zoom di un grafico; sotto una mappa piu' alta della finestra si scorre
    // fino a loro, come farebbe chi legge
    async buttons(name) {
      const t = tools(named(name));
      if (!t) return [];
      const r = t.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) {
        center(t);
        await frames(2);
      }
      return [...t.querySelectorAll('button')].map((b) => ({ ...box(b), disabled: b.disabled }));
    },
    // le parole di una sezione, senza quello che cambia da se' (l'etichetta sotto il puntatore, i
    // suggerimenti, i lettori delle animazioni) e senza i pulsanti (Play che diventa Pause non e' un
    // risultato)
    words(id) {
      return section(id).map((e) => {
        const copy = e.cloneNode(true);
        copy.querySelectorAll('.chart-tip, .kit-hint, .kit-busy, .kit-player, .kit-tools, button').forEach((x) => x.remove());
        return copy.textContent;
      }).join(' ').replace(/\s+/g, ' ').trim();
    },
    // un punto del grafico dove il cursore diventa uno di cursors (una linea o un punto da trascinare),
    // cercato con movimenti del mouse che vede solo la pagina, lungo le righe rows e le colonne cols
    // (frazioni dell'altezza e della larghezza); poi il mouse esce. Il punto e' il centro della zona con
    // quel cursore, in orizzontale e in verticale: sul bordo basterebbe un decimo di pixel per mancarla
    findCursor(name, cursors, { rows = [0.5, 0.3, 0.7], cols = [0.5, 0.3, 0.7] } = {}) {
      const c = named(name);
      const q = c.getBoundingClientRect();
      const over = (x, y) => {
        pointerOn(c, 'pointermove', q.left + x, q.top + y);
        return cursors.includes(c.style.cursor) ? c.style.cursor : null;
      };
      // da (x, y) lungo un asse, finche' il cursore resta quello: il centro del tratto
      const middle = (x, y, dx, dy) => {
        let [a, b] = [0, 0];
        while (a < 400 && over(x - (a + 1) * dx, y - (a + 1) * dy)) a++;
        while (b < 400 && over(x + (b + 1) * dx, y + (b + 1) * dy)) b++;
        return [x + ((b - a) / 2) * dx, y + ((b - a) / 2) * dy];
      };
      const first = () => {
        for (const fy of rows) for (let x = 2; x < q.width - 2; x += 2) if (over(x, q.height * fy)) return [x, q.height * fy, 'row'];
        for (const fx of cols) for (let y = 2; y < q.height - 2; y += 2) if (over(q.width * fx, y)) return [q.width * fx, y, 'col'];
        return null;
      };
      let found = first();
      if (found) {
        let [x, y] = found;
        if (found[2] === 'row') {
          [x, y] = middle(x, y, 1, 0);
          [x, y] = middle(x, y, 0, 1);
        } else {
          [x, y] = middle(x, y, 0, 1);
          [x, y] = middle(x, y, 1, 0);
        }
        found = { x: q.left + x, y: q.top + y, cursor: over(x, y) };
      }
      pointerOn(c, 'pointerleave', q.left - 5, q.top - 5);
      return found && found.cursor ? found : null;
    },
    // il grafico ha finito di muoversi (lo zoom di prima torna indietro con calma)
    async settle(name) {
      await still(named(name));
    },
    // un punto del grafico dove compare l'etichetta sotto il puntatore; poi il mouse esce
    async findTip(name) {
      const c = named(name);
      const q = c.getBoundingClientRect();
      let found = null;
      for (const fy of [0.5, 0.4, 0.6, 0.3, 0.7]) {
        for (let fx = 0.2; fx <= 0.8 && !found; fx += 0.05) {
          const [x, y] = [q.left + q.width * fx, q.top + q.height * fy];
          pointerOn(c, 'pointermove', x, y);
          if (!tip(c)) await frames(1);
          if (tip(c)) found = { x, y };
        }
        if (found) break;
      }
      pointerOn(c, 'pointerleave', q.left - 5, q.top - 5);
      await frames(1);
      return found;
    },
    focus(name) {
      named(name).focus();
      return document.activeElement === named(name);
    },
    // uno slider di una sezione spostato di un passo verso il centro della sua corsa
    nudge(id, k = 0) {
      const s = find(id, 'input[type=range]').filter((x) => !x.classList.contains('kit-position'))[k];
      if (!s) return null;
      center(s);
      const [min, max, step] = [Number(s.min || 0), Number(s.max || 100), Number(s.step) || 1];
      const now = Number(s.value);
      const next = now < (min + max) / 2 ? Math.min(max, now + step) : Math.max(min, now - step);
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(s, String(next));
      s.dispatchEvent(new Event('input', { bubbles: true }));
      return { from: now, to: Number(s.value) };
    },
    // il pulsante di una sezione con le parole che corrispondono a pattern
    press(id, pattern) {
      const re = new RegExp(pattern, 'i');
      const b = find(id, 'button').find((x) => x.offsetParent !== null && re.test(x.textContent.trim()));
      if (b) b.click();
      return b ? b.textContent.trim() : null;
    },
  };
}

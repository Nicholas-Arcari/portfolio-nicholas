// build/check-charts.mjs
// La prova dei grafici di Statistics, in locale (npm run check:charts, che
// prima fa la build): serve dist con vite preview e apre ogni homework, la
// pagina del sito e il programma scaricabile, in Chromium e nel Firefox del
// sistema, con il mouse (una finestra di 1280x900) e con le dita (un
// telefono di 390x844).
// - Con il mouse: quanti grafici ci sono e se sono tutti disegnati, lo zoom
//   di ognuno (Ctrl + rotella, il suggerimento della rotella da sola, il
//   ritorno al grafico intero), le prove di ogni homework (un rettangolo,
//   l'etichetta sotto il mouse, le linee da trascinare, gli slider che non
//   perdono lo zoom, i canvas che disegnano da se'), le voci delle legende
//   che accendono la loro parte, le guide lette e fatte fino in fondo, le
//   animazioni e le verifiche.
// - Con le dita: l'etichetta con un tocco, il pizzico senza che la pagina si
//   muova, il pulsante del grafico intero, le linee trascinate e le curve
//   disegnate con un dito, e gli stessi canvas.
// - La pagina di teoria, se ha le guide (theory nella scheda), con il mouse
//   e con le dita (in tema scuro): ogni guida letta e fatta fino in fondo,
//   con il suo piccolo grafico che c'e' solo mentre e' aperta e il testo che
//   torna com'era; in Chromium anche axe a ogni passo, con la guida aperta
//   (check-site.mjs legge le pagine con le guide chiuse).
// - Sempre: nessun errore o avviso in console, nessuna pagina piu' larga
//   della finestra.
// Le schede degli homework sono in build/charts/homework.mjs, le prove in
// build/charts/scenarios.mjs, i due browser in build/browsers.mjs.
// Esce con errore se trova qualcosa. Gira in locale e non su GitHub Actions,
// che sul piano gratuito ha minuti contati. Se Firefox non c'e', lo salta e
// lo dice. La prima volta serve il Chromium di Playwright:
// npx playwright install chromium
// Opzioni: --only=hw3,hw7 (solo quegli homework), --site, --zip o --theory,
//          --chromium o --firefox, --mouse o --touch,
//          --live (il sito pubblicato invece di dist, senza build:
//          node build/check-charts.mjs --live), --verbose (anche le prove
//          riuscite).
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { agent } from './charts/agent.mjs';
import { firefoxVersion, launchChromium, launchFirefox } from './browsers.mjs';
import { HOMEWORK } from './charts/homework.mjs';
import { desktopChecks, theoryChecks, touchChecks } from './charts/scenarios.mjs';
import { UNPUBLISHED, folderOf } from './homework-standalone.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const LIVE = 'https://nicholas-arcari.github.io/portfolio-nicholas/';
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => (args.find((a) => a.startsWith(`--${name}=`)) || '').slice(name.length + 3);
// due opzioni che si escludono: tutte e due se non se ne sceglie una (o se si scelgono entrambe)
const pick = (a, b) => (flag(a) === flag(b) ? [a, b] : [flag(a) ? a : b]);

const VIEWS = { mouse: { width: 1280, height: 900 }, touch: { width: 390, height: 844, touch: true } };
const SELECTORS = {
  site: { pending: '.hw1-pending', check: '.hw2-check' },
  zip: { pending: '.pending', check: '.check' },
  theory: { pending: '.hw1-pending', check: null },
};
const NAMES = { site: 'pagina', zip: 'zip', theory: 'teoria', mouse: 'mouse', touch: 'dita' };
// la pagina di teoria di un homework si apre quando c'e' la sua prima sezione
const THEORY_ANCHORS = ['th-theory'];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// la prova legge i pixel dei canvas con getImageData: l'avviso di Chromium su willReadFrequently e' suo,
// non della pagina
const IGNORE = /willReadFrequently/;
// le funzioni di agent.mjs, messe nella pagina come window.__charts
const INSTALL = `() => { window.__charts = (${agent.toString()})(); return true; }`;
// axe-core, come in check-site.mjs, per le pagine di teoria con le guide aperte: in un browser solo, perche'
// legge il DOM
const AXE = `() => { ${readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')}\n; return typeof window.axe; }`;
const AXE_IN = 'Chromium';

/** Un homework, pagina o zip, in un browser, con il mouse o con le dita: le prove e il loro esito. */
async function job(browser, hw, variant, mode, base) {
  const results = [];
  const ok = (name, passed, detail = '') => results.push({ name, ok: !!passed, detail });
  const started = Date.now();
  // con le dita la teoria si legge in tema scuro: axe vede tutti e due i temi senza una prova in piu'
  const theory = variant === 'theory';
  const page = await browser.open({ ...VIEWS[mode], storage: theory && mode === 'touch' ? { theme: 'dark' } : null });
  const call = (name, ...list) => page.run((n, a) => window.__charts[n](...a), name, list);
  const axe = theory && browser.name === AXE_IN;
  try {
    // la pagina si apre in inglese; il programma si prova in italiano, cosi' le due lingue passano tutte e due
    const address = { site: `${base}#${hw.route}`, theory: `${base}#${hw.route}/theory`, zip: `${base}downloads/statistics/${hw.zip}/index.html?lang=it` };
    await page.goto(address[variant]);
    await page.run(INSTALL);
    if (axe) await page.run(AXE);
    const sel = SELECTORS[variant];
    let ready = false;
    for (const end = Date.now() + 180000; !ready && Date.now() < end;) {
      ready = await call('ready', variant === 'theory' ? THEORY_ANCHORS : hw.anchors, sel.pending);
      if (!ready) await sleep(300);
    }
    ok('si apre e finisce i calcoli', ready, `${((Date.now() - started) / 1000).toFixed(1)} s`);
    if (ready) {
      await sleep(800);
      const checks = theory ? theoryChecks : mode === 'mouse' ? desktopChecks : touchChecks;
      await checks({ page, hw, sel, variant, call, ok, sleep, axe });
    }
    const wider = await call('overflow');
    ok('la pagina non e\' piu\' larga della finestra', wider <= 0, wider > 0 ? `${wider} px in piu'` : '');
  } catch (error) {
    ok('la prova arriva in fondo', false, error.message.split('\n')[0]);
  } finally {
    const problems = page.problems();
    ok('nessun errore o avviso in console', !problems.length, problems.slice(0, 4).join(' | '));
    await page.close().catch(() => {});
  }
  return { results, seconds: (Date.now() - started) / 1000 };
}

/** Le prove di un browser, una dopo l'altra (Firefox: uno per il mouse e uno per le dita). */
async function runBrowser(kind, plan, base, report) {
  const each = async (browser, mode) => {
    for (const [hw, variant] of plan.jobs) report(browser.name, hw, variant, mode, await job(browser, hw, variant, mode, base));
  };
  if (kind === 'chromium') {
    const browser = await launchChromium({ ignore: IGNORE });
    try {
      for (const mode of plan.modes) await each(browser, mode);
    } finally {
      await browser.close();
    }
    return;
  }
  for (const mode of plan.modes) {
    const browser = await launchFirefox({ touch: mode === 'touch', ignore: IGNORE });
    try {
      await each(browser, mode);
    } finally {
      await browser.close();
    }
  }
}

/** L'ora dell'ultima modifica in una cartella, a qualunque profondita'. */
const newest = (folder) => Math.max(...readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => statSync(join(f.parentPath, f.name)).mtimeMs));

/** La build di adesso, non quella di ieri: provare una dist vecchia direbbe che va tutto bene senza aver guardato le modifiche. */
function assertFresh() {
  const built = `${ROOT}dist/index.html`;
  if (!existsSync(built)) throw new Error('manca dist: prima la build (npm run check:charts la fa da se\')');
  if (newest(`${ROOT}src`) > statSync(built).mtimeMs) throw new Error('dist e\' piu\' vecchia dei sorgenti: prima la build (npm run check:charts la fa da se\')');
}

async function main() {
  const live = flag('live');
  const verbose = flag('verbose');
  if (!live) assertFresh();
  const only = option('only') ? option('only').split(',') : null;
  const homework = HOMEWORK.filter((hw) => !only || only.includes(hw.id));
  if (!homework.length) throw new Error(`nessun homework con questi nomi: ${only.join(', ')} (ci sono ${HOMEWORK.map((hw) => hw.id).join(', ')})`);
  // i programmi non ancora pubblicati li serve solo vite preview: sul sito pubblicato si salta il loro zip
  const missing = live ? UNPUBLISHED.map(folderOf) : [];
  // le tre pagine di un homework: tutte, se non se ne sceglie nessuna; la teoria solo se ha le guide
  const chosen = ['site', 'zip', 'theory'].filter(flag);
  const variants = chosen.length ? chosen : ['site', 'zip', 'theory'];
  const wanted = (hw, variant) => (variant === 'zip' ? !missing.includes(hw.zip) : variant === 'theory' ? !!hw.theory : true);
  const plan = {
    jobs: homework.flatMap((hw) => variants.filter((variant) => wanted(hw, variant)).map((variant) => [hw, variant])),
    modes: pick('mouse', 'touch'),
  };
  let kinds = pick('chromium', 'firefox');
  if (kinds.includes('firefox') && !firefoxVersion()) {
    console.log('check-charts: Firefox non trovato, lo salto');
    kinds = kinds.filter((k) => k !== 'firefox');
  }
  if (!kinds.length) throw new Error('nessun browser da provare');

  const server = live ? null : await preview({ root: ROOT, logLevel: 'silent', preview: { port: 4318, strictPort: false } });
  const base = live ? LIVE : server.resolvedUrls.local[0];
  console.log(`check-charts: ${homework.map((hw) => hw.name).join(', ')} su ${base} (${kinds.join(' e ')})`);

  let total = 0;
  const failures = [];
  const report = (browser, hw, variant, mode, { results, seconds }) => {
    const bad = results.filter((r) => !r.ok);
    const head = `${browser.padEnd(8)} ${hw.name.padEnd(6)} ${NAMES[variant].padEnd(6)} ${NAMES[mode].padEnd(5)}`;
    total += results.length;
    console.log(`${bad.length ? 'FAIL' : 'ok  '} ${head} ${results.length - bad.length}/${results.length} (${seconds.toFixed(0)} s)`);
    for (const r of results) if (!r.ok || verbose) console.log(`       ${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
    for (const r of bad) failures.push(`${head.replace(/\s+/g, ' ')}: ${r.name}`);
  };
  const started = Date.now();
  try {
    await Promise.all(kinds.map((kind) => runBrowser(kind, plan, base, report)));
  } finally {
    if (server) await server.close();
  }
  const minutes = ((Date.now() - started) / 60000).toFixed(1);
  if (failures.length) {
    console.error(`\ncheck-charts: ${failures.length} prove su ${total} non vanno (${minutes} min)\n  ${failures.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`check-charts: nessun problema, ${total} prove (${minutes} min)`);
}

main().catch((error) => {
  console.error(`check-charts: ${error.message}`);
  process.exit(1);
});

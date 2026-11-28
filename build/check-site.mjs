// build/check-site.mjs
// Il controllo del sito costruito, in locale (npm run check, dopo lint e
// build): serve dist con vite preview e lo visita con Chromium (Playwright)
// e con il Firefox del sistema, insieme (build/browsers.mjs).
// - Tutte le pagine, in italiano e in inglese, nei due browser: errori e
//   avvisi di console, richieste fallite, chiavi di traduzione mostrate al
//   posto del testo, "undefined" o "NaN" nel testo, pagine quasi vuote.
// - axe-core sulle stesse pagine, in Chromium (legge il DOM: una volta
//   basta), regole WCAG 2.1 A e AA, in tema chiaro e scuro (contrasto, nomi
//   accessibili, riquadri raggiungibili da tastiera...).
// Le pagine girano con la loro Content Security Policy: una violazione e' un
// errore di console come gli altri.
// Esce con errore se trova qualcosa. Gira in locale e non su GitHub Actions,
// che sul piano gratuito ha minuti contati. Se Firefox non c'e', lo salta e
// lo dice. La prima volta serve il Chromium di Playwright:
// npx playwright install chromium
// Opzioni: --quick (solo Chromium, solo italiano, axe solo in tema chiaro),
//          --all (tutte le lezioni e gli esercizi, non solo i primi due),
//          --routes=/a,/b (solo quelle pagine),
//          --chromium o --firefox (un solo browser; axe gira solo in Chromium).
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { firefoxVersion, launchChromium, launchFirefox } from './browsers.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => (args.find((a) => a.startsWith(`--${name}=`)) || '').slice(name.length + 3);
// axe-core come funzione da eseguire nella pagina: lascia window.axe
const AXE = `() => { ${readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')}\n; return typeof window.axe; }`;
const AXE_IN = 'Chromium';
const LAUNCH = { Chromium: launchChromium, Firefox: launchFirefox };
const VIEW = { width: 1440, height: 900 };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// le pagine: i percorsi fissi di App.jsx, la 404, e per ogni elenco con
// :slug le pagine che l'elenco stesso linka
function staticRoutes() {
  const app = readFileSync(`${ROOT}src/App.jsx`, 'utf8');
  const paths = [...app.matchAll(/<Route path="([^"]+)"/g)].map((m) => m[1]);
  return {
    pages: paths.filter((p) => !p.includes(':') && p !== '*').concat('/pagina-che-non-esiste'),
    lists: paths.filter((p) => p.endsWith('/:slug')).map((p) => p.slice(0, -'/:slug'.length)),
  };
}

const sections = readdirSync(`${ROOT}src/i18n`).filter((f) => f.endsWith('.js') && f !== 'registry.js').map((f) => f.slice(0, -3));
const rawKey = new RegExp(`\\b(?:${sections.join('|')})\\.[A-Za-z][\\w.]*`, 'g');

const problems = [];
const report = (where, what) => problems.push(`${where}: ${what}`);

// Una pagina del sito, caricata da capo (con il solo # diverso il browser non
// ricaricherebbe niente) e ferma: quello che la console e la rete hanno detto
// nel frattempo.
async function visit(page, base, route) {
  const before = page.problems().length;
  await page.goto('about:blank');
  await page.goto(`${base}#${route}`, { idle: true });
  await sleep(400);
  return page.problems().slice(before);
}

async function routesOf(browser, base) {
  if (option('routes')) return option('routes').split(',');
  const { pages, lists } = staticRoutes();
  let routes = pages;
  const page = await browser.open({ ...VIEW, storage: { lang: 'it', theme: 'light' } });
  for (const list of lists) {
    await visit(page, base, list);
    const links = await page.run((l) => [...new Set([...document.querySelectorAll(`a[href^="#${l}/"]`)].map((a) => a.getAttribute('href').slice(1)))], list);
    routes = routes.concat(flag('all') ? links : links.slice(0, 2));
  }
  await page.close();
  return routes;
}

/** Le pagine in un browser: nelle lingue, e con axe nei temi dove tocca a lui. */
async function checkBrowser(browser, base, routes, { langs, themes }) {
  for (const lang of langs) {
    const page = await browser.open({ ...VIEW, storage: { lang, theme: 'light' } });
    for (const route of routes) {
      const where = `[${browser.name} ${lang}] ${route}`;
      (await visit(page, base, route)).forEach((line) => report(where, line));
      // senza gli appunti e il codice, dove "undefined" puo' essere una parola vera
      // (undefined behaviour), non un valore mancante
      const { text, prose } = await page.run(() => {
        const copy = document.body.cloneNode(true);
        copy.querySelectorAll('.ssa-doc, .ds-doc, .lab-doc, pre, code').forEach((e) => e.remove());
        return { text: document.body.innerText, prose: copy.textContent };
      });
      const keys = [...new Set(text.match(rawKey) || [])];
      if (keys.length) report(where, `chiavi al posto del testo: ${keys.slice(0, 5).join(', ')}`);
      for (const bad of ['undefined', 'NaN', '[object Object]']) {
        if (new RegExp(`(^|\\W)${bad.replace(/[[\]]/g, '\\$&')}(\\W|$)`).test(prose)) report(where, `"${bad}" nel testo`);
      }
      if (text.trim().length < 200) report(where, 'pagina quasi vuota');
    }
    await page.close();
    console.log(`[${browser.name} ${lang}] ${routes.length} pagine visitate`);
  }
  if (browser.name !== AXE_IN) return;

  // accessibilita'
  for (const theme of themes) {
    const page = await browser.open({ ...VIEW, storage: { lang: 'it', theme } });
    for (const route of routes) {
      await visit(page, base, route);
      await page.run(AXE);
      const violations = await page.run(async () => {
        const result = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        return result.violations.map((v) => `${v.id} x${v.nodes.length} (${v.nodes[0].target.join(' ').slice(-60)})`);
      });
      violations.forEach((v) => report(`[axe ${theme}] ${route}`, v));
    }
    await page.close();
    console.log(`[axe ${theme}] ${routes.length} pagine controllate`);
  }
}

async function main() {
  const quick = flag('quick');
  let kinds = flag('chromium') === flag('firefox') ? ['Chromium', 'Firefox'] : [flag('chromium') ? 'Chromium' : 'Firefox'];
  if (quick && !flag('firefox')) kinds = ['Chromium'];
  if (kinds.includes('Firefox') && !firefoxVersion()) {
    console.log('check-site: Firefox non trovato, lo salto');
    kinds = kinds.filter((k) => k !== 'Firefox');
  }
  if (!kinds.length) throw new Error('nessun browser da provare');
  const plan = { langs: quick ? ['it'] : ['it', 'en'], themes: quick ? ['light'] : ['light', 'dark'] };

  const server = await preview({ root: ROOT, logLevel: 'silent', preview: { port: 4317, strictPort: false } });
  const base = server.resolvedUrls.local[0];
  const browsers = [];
  try {
    for (const kind of kinds) browsers.push(await LAUNCH[kind]({ reducedMotion: true }));
    const routes = await routesOf(browsers[0], base);
    await Promise.all(browsers.map((browser) => checkBrowser(browser, base, routes, plan)));
  } finally {
    await Promise.all(browsers.map((browser) => browser.close().catch(() => {})));
    await server.close();
  }

  if (problems.length) {
    console.error(`\ncheck-site: ${problems.length} problemi\n  ${problems.slice(0, 60).join('\n  ')}${problems.length > 60 ? `\n  ... e altri ${problems.length - 60}` : ''}`);
    process.exit(1);
  }
  console.log('check-site: nessun problema');
}

main().catch((error) => {
  console.error(`check-site: ${error.message}`);
  process.exit(1);
});

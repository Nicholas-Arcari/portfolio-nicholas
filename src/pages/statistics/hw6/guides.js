// src/pages/statistics/hw6/guides.js
// Le guide dei grafici dell'Homework #6, per chi non conosce la statistica:
// sotto ogni grafico la domanda a cui risponde, e in pochi passi la risposta,
// con parole di tutti i giorni e qualcosa da fare con le proprie mani. Le
// parole con cui si scrivono sono in chartkit/kitSteps.js, quello che si legge
// dai dati in chartkit/kitRead.js. Ogni guida porta il nome del suo grafico,
// 'sezione/grafico', lo stesso nella pagina e nel programma.
//
// Le due variabili della sezione 1 le sceglie chi legge: una guida non puo'
// sapere in anticipo quali gruppi ci sono ne' quanto sono diversi, quindi lo
// legge dal grafico ogni volta.
import * as hw from './homework6.js';
import { highest, last, middleOf, valuesOf } from '../chartkit/kitRead.js';
import { HIGHEST_BAR } from '../chartkit/kitRecipes.js';
import { find, guide, light, look, move, moved, pick, sketch, so, tell } from '../chartkit/kitSteps.js';

/** Several places on the chart are as good as the best one when they come this close to it: the eye cannot tell them apart. */
const ALIKE = 0.9;
/** The places whose value is the largest, or nearly, the best one first. */
const foremost = (values) => {
  const top = Math.max(...values);
  return values.map((v, index) => ({ index, v })).filter(({ v }) => v >= ALIKE * top).sort((a, b) => b.v - a.v);
};
const largest = (values) => values.reduce((best, v, i) => (v > values[best] ? i : best), 0);

// ---------------------------------------------------------------------------
// 1. Le frequenze condizionate e le attese
// ---------------------------------------------------------------------------

/** The last bar holds all the connections; the others are the groups. */
const everybody = (c) => c.data.rows.length - 1;
/** How different every group is from everybody: the share of it that would have to change colour. */
const distances = (c) => {
  const all = c.data.rows[everybody(c)].values;
  return c.data.rows.slice(0, -1).map((row) => row.values.reduce((sum, v, j) => sum + Math.abs(v - all[j]), 0) / 2);
};
/** The best bet on the colour of a connection of the bar i, its name and how often it wins. */
const bet = (c, i) => {
  const { values } = c.data.rows[i];
  const j = largest(values);
  return { name: c.data.colours[j], wins: c.F.hundred(values[j]) };
};
const profiles = guide(
  ['Sapere una cosa aiuta a indovinare l\'altra?', 'Does knowing one thing help to guess the other?'],
  look(['Ogni barra è un gruppo di connessioni di rete, e i colori dicono di che cosa è fatto: più un colore è lungo, più connessioni sono così.', 'Each bar is a group of network connections, and the colours say what it is made of: the longer a colour, the more connections are like that.']),
  find((c) => ({ index: everybody(c) }), {
    quiet: true,
    text: ['L\'ultima barra, staccata dalle altre, le mette insieme tutte: è quello che vi aspettate quando non sapete niente. Passateci sopra, o toccatela.', 'The last bar, apart from the others, puts them all together: it is what you expect when you know nothing. Move over it, or tap it.'],
    after: (c) => {
      const { name, wins } = bet(c, everybody(c));
      return [`Se doveste scommettere alla cieca, scommettereste su «${name}»: ci prendereste ${wins} volte su 100.`, `If you had to bet blindly, you would bet on "${name}": you would be right ${wins} times out of 100.`];
    },
  }),
  find((c) => foremost(distances(c)), {
    quiet: true,
    text: ['Quale barra somiglia meno all\'ultima? Passateci sopra, o toccatela.', 'Which bar looks least like the last one? Move over it, or tap it.'],
    after: (c) => {
      const [now, before] = [bet(c, c.found.index), bet(c, everybody(c))];
      const { label } = c.data.rows[c.found.index];
      return now.name === before.name
        ? [`Sapendo che è «${label}» scommettereste ancora su «${now.name}», ma ci prendereste ${now.wins} volte su 100 invece di ${before.wins}.`, `Knowing it is "${label}" you would still bet on "${now.name}", but you would be right ${now.wins} times out of 100 instead of ${before.wins}.`]
        : [`Sapendo che è «${label}» cambiereste scommessa: su «${now.name}» ci prendereste ${now.wins} volte su 100.`, `Knowing it is "${label}" you would change your bet: on "${now.name}" you would be right ${now.wins} times out of 100.`];
    },
  }),
  pick(['E se i gruppi non c\'entrassero niente con i colori, come sarebbero le barre?', 'And if the groups had nothing to do with the colours, how would the bars look?'], [
    [['Tutte uguali all\'ultima', 'All equal to the last one'], true, ['Sapere il gruppo non cambierebbe la scommessa. È quello che si intende con «indipendenti».', 'Knowing the group would not change the bet. This is what "independent" means.']],
    [['Ognuna di un colore solo', 'Each of a single colour'], false, ['Sarebbe il contrario: sapendo il gruppo sapreste già il colore. Senza legame sarebbero tutte uguali all\'ultima.', 'It would be the opposite: knowing the group you would already know the colour. With no link they would all be equal to the last one.']],
    [['Tutte diverse fra loro', 'All different from one another'], false, ['Se cambiano da un gruppo all\'altro, il gruppo conta. Senza legame sarebbero tutte uguali all\'ultima.', 'If they change from group to group, the group matters. With no link they would all be equal to the last one.']],
  ]),
  so(['Sì, ogni volta che le barre sono diverse fra loro. Più lo sono, più le due cose sono legate.', 'Yes, whenever the bars differ from one another. The more they do, the more the two things are linked.']),
);

/** What was counted, what was expected, and how far apart they are, type by type. */
const counted = (c, j) => valuesOf(c, 0)[j];
const awaited = (c, j) => valuesOf(c, 1)[j];
const misses = (c) => valuesOf(c, 0).map((v, j) => Math.abs(v - awaited(c, j)));
/** The two numbers of a type in words. */
const against = (c, j) => {
  const [o, e] = [counted(c, j), awaited(c, j)].map(Math.round);
  const more = o >= e;
  const gap = c.F.int(Math.abs(o - e));
  return [`Se ne aspettavano ${c.F.int(e)} e ce ne sono ${c.F.int(o)}: ${gap} in ${more ? 'più' : 'meno'}.`, `There should be ${c.F.int(e)} and there are ${c.F.int(o)}: ${gap} ${more ? 'more' : 'fewer'}.`];
};
const expected = guide(
  ['Come sarebbero i numeri se le due cose non c\'entrassero?', 'What if the two things had nothing to do with each other?'],
  light('series:0', ['Qui c\'è un gruppo solo di connessioni, diviso per tipo. Queste barre sono quelle contate davvero.', 'Here is a single group of connections, split by type. These bars are the ones really counted.']),
  light('series:1', ['Queste invece sono quante dovrebbero essere se il gruppo fosse fatto come tutte le altre: stesse proporzioni, e basta.', 'These are how many there should be if the group were made like all the others: the same proportions, and nothing else.']),
  find((c) => foremost(misses(c)), {
    quiet: true,
    text: ['Dove sono più diverse le due barre? Passateci sopra, o toccatele.', 'Where do the two bars differ most? Move over them, or tap them.'],
    after: (c) => against(c, c.found.index),
  }),
  move('expected-row', moved('expected-row'), ['Guardate un altro gruppo: sceglietelo qui sotto.', 'Look at another group: choose it here below.'], {
    after: (c) => {
      const j = largest(misses(c));
      const name = c.data.categories[j];
      const [it, en] = against(c, j);
      return [`Qui la differenza più grande è su «${name}». ${it}`, `Here the largest difference is on "${name}". ${en}`];
    },
  }),
  so(['Le due barre sarebbero alte uguali, in ogni gruppo. Il chi quadrato mette tutte queste differenze in un numero solo: più è grande, più le due cose c\'entrano.', 'The two bars would be equally tall, in every group. The chi-square puts all these differences in a single number: the larger it is, the more the two things have to do with each other.']),
);

// ---------------------------------------------------------------------------
// 1.8 Il test di permutazione
// ---------------------------------------------------------------------------

/** Below this share of the shuffles, chance hardly ever gets there. */
const SELDOM = 0.05;
const shareOf = (c) => (c.data.done ? c.data.reached / c.data.done : 1);
/** How many shuffles look at least as linked as the true data. */
const reached = (c) => {
  const { reached: n, done } = c.data;
  const all = c.F.int(done);
  if (n === 0) return [`Su ${all} rimescolamenti non è successo mai.`, `In ${all} shuffles it never happened.`];
  return n === 1 ? [`Su ${all} rimescolamenti è successo una volta sola.`, `In ${all} shuffles it happened only once.`] : [`Su ${all} rimescolamenti è successo ${c.F.int(n)} volte.`, `In ${all} shuffles it happened ${c.F.int(n)} times.`];
};
const isFar = (c) => c.data.marker === null;
/** The sample that makes a link stand out from chance. */
const PLENTY = 300;
const shuffles = guide(
  ['Il legame è vero, o è solo un caso?', 'Is the link real, or just chance?'],
  look(['Qui si lascia fare al caso. Si rimescolano i tipi fra le connessioni, come un mazzo di carte, e si misura quanto sembrano legati lo stesso: ogni barra conta i rimescolamenti finiti lì.', 'Here chance is left to itself. The types are shuffled among the connections, like a deck of cards, and one measures how linked they look all the same: each bar counts the shuffles that ended there.'], {
    x: ['quanto sembrano legati', 'how linked they look'],
    y: ['quanti rimescolamenti', 'how many shuffles'],
  }),
  find('max', {
    part: 'bars',
    quiet: true,
    text: HIGHEST_BAR,
    after: (c) => [`Il caso, di solito, finisce intorno a ${c.F.sig(middleOf(highest(c)), 2)}. Più su ci arriva sempre più di rado.`, `Chance usually ends up around ${c.F.sig(middleOf(highest(c)), 2)}. Higher up, it gets there less and less often.`],
  }),
  light('marker', ['La linea tratteggiata è il legame misurato sui dati veri, senza rimescolare.', 'The dashed line is the link measured on the true data, without shuffling.'], { when: (c) => !isFar(c) }),
  tell((c) => [`Il legame misurato sui dati veri vale ${c.F.sig(c.data.observed, 2)}: così lontano che sul grafico non ci sta.`, `The link measured on the true data is ${c.F.sig(c.data.observed, 2)}: so far away that it does not fit on the chart.`], { when: isFar }),
  pick(['Il caso, da solo, arriva fin lì?', 'Does chance alone get that far?'], [
    [['Sì, spesso', 'Yes, often'], (c) => shareOf(c) >= SELDOM, reached],
    [['No, quasi mai', 'No, hardly ever'], (c) => shareOf(c) < SELDOM, reached],
  ]),
  move('perm-n', (p) => p['perm-n'] >= PLENTY, (c) => [`Prendete più connessioni: sceglietene almeno ${c.F.int(PLENTY)}.`, `Take more connections: choose at least ${c.F.int(PLENTY)}.`], {
    after: ['Più sono i dati, più un legame vero si allontana da quello che sa fare il caso. Uno finto resterebbe in mezzo alle barre.', 'The more the data, the further a real link moves away from what chance can do. A false one would stay among the bars.'],
  }),
  so(['Se il caso, da solo, non ci arriva quasi mai, è difficile credere che il legame sia solo un caso. Se ci arriva spesso, da questi dati non si può dire.', 'If chance alone hardly ever gets there, it is hard to believe that the link is just chance. If it gets there often, these data cannot tell.']),
);

// ---------------------------------------------------------------------------
// 3.3 Una dipendenza regolabile
// ---------------------------------------------------------------------------

/** The p-values are drawn as powers of ten: the values of the two lines are the exponents. */
const limitOf = (c) => valuesOf(c, 1)[0];
const isSeen = (c) => last(valuesOf(c, 0)) < limitOf(c);
/** From which number of logins on the line never goes back above the limit. */
const settled = (c) => valuesOf(c, 0).reduce((from, v, i) => (v < limitOf(c) ? from : i + 1), 0);
const dependence = guide(
  ['Quanti dati servono per vedere un legame?', 'How much data does it take to see a link?'],
  look(['Lo stesso legame, misurato con sempre più accessi. La linea dice quanto spesso il caso, da solo, farebbe altrettanto: più scende, meno sembra un caso.', 'The same link, measured on more and more logins. The line says how often chance alone would do as much: the lower it goes, the less it looks like chance.'], {
    x: ['quanti accessi', 'how many logins'],
    y: ['quanto spesso lo fa il caso', 'how often chance does it'],
  }),
  light('series:1', (c) => {
    const often = c.F.often(10 ** limitOf(c));
    return [`La linea orizzontale è il limite scelto. Sotto, il caso ci arriverebbe meno di ${often}: allora si dice che il legame c'è.`, `The horizontal line is the chosen limit. Below it, chance would get there less than ${often}: then one says that the link is there.`];
  }),
  sketch('series:0', ['Continuatela voi: aumentando i dati, la linea sale, scende o resta dov\'è?', 'Go on with it yourself: with more data, does the line go up, go down or stay where it is?'], {
    given: 0.25,
    after: (c) => {
      const n = c.F.int(last(c.data.x));
      return isSeen(c)
        ? [`Scende: con ${n} accessi il caso farebbe altrettanto ${c.F.often(10 ** last(valuesOf(c, 0)))}. Il legame è sempre quello, ma con più dati si vede meglio.`, `It goes down: with ${n} logins chance would do as much ${c.F.often(10 ** last(valuesOf(c, 0)))}. The link is still the same, but with more data it shows better.`]
        : [`Non scende davvero, nemmeno con ${n} accessi: qui il legame non si vede.`, `It does not really go down, not even with ${n} logins: here the link does not show.`];
    },
  }),
  find((c) => ({ index: settled(c) }), {
    when: isSeen,
    quiet: true,
    text: ['Trovate il punto da cui in poi la linea resta sempre sotto il limite: passateci sopra, o toccatelo.', 'Find the point from which the line always stays below the limit: move over it, or tap it.'],
    after: (c) => {
      const i = settled(c);
      const n = c.F.int(c.data.x[i]);
      return i === 0
        ? [`È il primo: un legame così forte si vede già con ${n} accessi.`, `It is the first one: a link this strong already shows with ${n} logins.`]
        : [`Da ${n} accessi in poi. Con meno è questione di fortuna: a volte il legame si vede, a volte no.`, `From ${n} logins on. With fewer it is a matter of luck: sometimes the link shows, sometimes it does not.`];
    },
  }),
  move('theta', (p) => p.theta === 0, ['Adesso togliete il legame del tutto: portate θ a 0.', 'Now take the link away completely: bring θ to 0.'], {
    after: ['La linea non scende più, nemmeno con tantissimi dati: adesso non c\'è niente da vedere.', 'The line no longer goes down, not even with lots of data: now there is nothing to see.'],
  }),
  so(['Dipende da quanto è forte: più è debole, più dati servono. Attenzione però, perché con tantissimi dati si vede anche un legame che non conta niente: la sua forza si misura a parte.', 'It depends on how strong it is: the weaker, the more data it takes. Beware, though: with lots of data even a link that does not matter shows, so its strength is measured separately.']),
);

// ---------------------------------------------------------------------------
// 4. Il paradosso di Simpson
// ---------------------------------------------------------------------------

/** The admission rates, the departments first and everybody last: [men, women]. */
const ratesAt = (c, i) => [valuesOf(c, 0)[i], valuesOf(c, 1)[i]];
const departments = (c) => c.data.categories.slice(0, -1);
const everyDepartment = (c) => c.data.categories.length - 1;
/** The departments where women were admitted more than men. */
const womenFirst = (c) => departments(c).map((name, index) => ({ index, gap: ratesAt(c, index)[1] - ratesAt(c, index)[0] })).filter(({ gap }) => gap > 0);
/** Who applied, row 0 the men and row 1 the women, to the given departments or to all. */
const applied = (row, only = hw.UCB.departments.map((name, d) => d)) => only.reduce((sum, d) => sum + hw.ucbTable(d)[row].reduce((a, v) => a + v, 0), 0);
/** The departments where more than half of those who applied were admitted. */
const easyOnes = (c) => departments(c).map((name, d) => d).filter((d) => (ratesAt(c, d)[0] + ratesAt(c, d)[1]) / 2 > 0.5);
const simpson = guide(
  ['Il totale può dire il contrario dei gruppi?', 'Can the total say the opposite of the groups?'],
  look(['Università di Berkeley, 1973. Ogni coppia di barre è un dipartimento, gli uomini e le donne: quanti ne sono stati ammessi, su 100 che avevano fatto domanda.', 'University of Berkeley, 1973. Each pair of bars is a department, men and women: how many were admitted, out of 100 who had applied.'], { y: ['ammessi su 100', 'admitted out of 100'] }),
  find((c) => ({ index: everyDepartment(c) }), {
    quiet: true,
    text: ['L\'ultima coppia mette insieme tutti i dipartimenti: passateci sopra, o toccatela.', 'The last pair puts all the departments together: move over it, or tap it.'],
    after: (c) => {
      const [men, women] = ratesAt(c, everyDepartment(c)).map(c.F.hundred);
      return [`${men} uomini ammessi su 100, e solo ${women} donne su 100. Sembra che le donne siano state sfavorite.`, `${men} men admitted out of 100, and only ${women} women out of 100. It looks as if women were treated unfairly.`];
    },
  }),
  find(womenFirst, {
    quiet: true,
    text: ['Adesso trovate un dipartimento dove le donne sono state ammesse più degli uomini.', 'Now find a department where women were admitted more than men.'],
    after: (c) => [`Succede in ${c.F.int(womenFirst(c).length)} dipartimenti su ${c.F.int(departments(c).length)}, e negli altri la differenza è piccola.`, `It happens in ${c.F.int(womenFirst(c).length)} departments out of ${c.F.int(departments(c).length)}, and in the others the difference is small.`],
  }),
  pick(['Allora perché il totale dice il contrario?', 'Then why does the total say the opposite?'], [
    [
      ['Molte donne avevano scelto i dipartimenti più difficili', 'Many women had chosen the harder departments'],
      true,
      (c) => {
        const easy = easyOnes(c);
        const [men, women] = [0, 1].map((row) => c.F.int((100 * applied(row, easy)) / applied(row)));
        return [`Nei ${c.F.int(easy.length)} dipartimenti più facili avevano fatto domanda ${men} uomini su 100, e solo ${women} donne su 100.`, `${men} men out of 100 had applied to the ${c.F.int(easy.length)} easiest departments, and only ${women} women out of 100.`];
      },
    ],
    [['Qualcuno ha sbagliato i conti', 'Somebody got the sums wrong'], false, ['I conti sono giusti, sia nei gruppi sia nel totale. È che molte donne avevano scelto i dipartimenti dove si entrava di meno.', 'The sums are right, in the groups and in the total. It is that many women had chosen the departments where fewer got in.']],
    [
      ['Avevano fatto domanda più donne che uomini', 'More women than men had applied'],
      false,
      (c) => [`Erano di meno: ${c.F.int(applied(1))} contro ${c.F.int(applied(0))}. Conta dove avevano fatto domanda: spesso nei dipartimenti dove si entrava di meno.`, `They were fewer: ${c.F.int(applied(1))} against ${c.F.int(applied(0))}. What counts is where they had applied: often to the departments where fewer got in.`],
    ],
  ]),
  so(['Sì, e si chiama paradosso di Simpson: mettendo insieme gruppi diversi, la risposta può ribaltarsi. Prima di credere a un totale, guardate di che cosa è fatto.', 'Yes, and it is called Simpson\'s paradox: putting different groups together can turn the answer around. Before believing a total, look at what it is made of.']),
);

/** The guides by the name of their chart. */
export const GUIDES = Object.freeze({
  'frequencies/profiles': profiles,
  'expected/bars': expected,
  'tryPermutation/hist': shuffles,
  'tryDependence/pvalues': dependence,
  'simpson/rates': simpson,
});

# Nicholas Arcari

Laureato in Scienze Informatiche all'Università di Parma, oggi studente della laurea magistrale in Cybersecurity alla Sapienza di Roma. Mi interesso soprattutto di sicurezza informatica: vulnerability assessment, sicurezza web, hardening di sistemi Linux e monitoraggio.

**Il portfolio:** [nicholas-arcari.github.io/portfolio-nicholas](https://nicholas-arcari.github.io/portfolio-nicholas/)

---

## Chi sono

Nel mio modo di vedere il mondo, righe di codice e cibo non sono affatto agli antipodi: entrambi richiedono struttura, pazienza e una cura quasi maniacale per i dettagli. Allestire laboratori di sicurezza, orchestrare macchine virtuali e configurare reti sicure mi dà la stessa soddisfazione di un impasto che prende forma sotto le dita.

E poi c'è l'attesa vigile del monitoraggio: posso passare ore sui log di un SIEM a cercare l'anomalia nascosta, con la stessa concentrazione con cui guardo una lievitazione complessa dietro il vetro del forno.

Vivo tra Salsomaggiore Terme (PR) e Roma, e cerco una posizione come **Junior Cybersecurity Analyst**.

## Percorso

| Periodo | |
|---|---|
| 2025 - in corso | Laurea magistrale in Cybersecurity (LM-66), Sapienza Università di Roma |
| 2022 - 2025 | Laurea triennale in Scienze Informatiche (L-31), Università di Parma |
| | Maturità scientifica, opzione scienze applicate, IISS Berenini |

**Certificazioni:** Cisco CCNA 200-301, CompTIA Security+ SY0-701.

## Esperienze

- **Freelance Fullstack Architect & Developer** (2025 - oggi): un sistema di gestione della produzione industriale a 14 microservizi Docker, nato per sostituire un vecchio sistema fatto di fogli Excel e macro VBA.
- Prima: guardia giurata (2023-2024), operaio stagionale (2023), magazziniere (2021-2022).

## Competenze

- **Cybersecurity:** vulnerability assessment, sicurezza web (OWASP Top 10), hardening Linux, analisi di rete con Nmap, Burp Suite e Wazuh.
- **Sviluppo fullstack:** PHP e Laravel, Python, React e Vite, MySQL e PostgreSQL.
- **DevOps e sistemi:** Docker, Kubernetes, Git, Bash, Linux (Ubuntu, Kali), networking TCP/IP.

## Cosa trovi nel portfolio

- **Progetti di cybersecurity:** un Security Home Lab su Raspberry Pi 5 con Wazuh e un honeypot, l'analisi della rete Tor, la ricerca sulla sicurezza hardware con Flipper Zero, **SOC Toolkit** (una suite per analisti SOC) e **Citizen Shield** (OPSEC e privacy per chi subisce cyberstalking o doxxing).
- **Altri progetti:** **FinanzMe** (finanze personali self-hosted con open banking), **ByteBulk** (tracker di macronutrienti) e **SeedCast** (lead generation B2B che gira in locale).
- **Università:** i piani di studio della triennale e della magistrale, il laboratorio di Reti di Calcolatori, gli homework di Statistics, ognuno con la sua pagina di teoria, e gli appunti delle lezioni di Distributed Systems e di Security in Software Applications.
- **Passioni:** le ricette di Mamma Niky e le pizze, i cocktail, le stampe 3D e una galleria con le mie foto di Roma (in arrivo).

## Com'è fatto il sito

React 19 e Vite, sul template Strongly Typed di HTML5 UP, pubblicato su GitHub Pages. Gli indirizzi delle pagine stanno dopo `#/`. Font, icone e script sono serviti dal sito stesso, senza richieste a servizi esterni, e una Content Security Policy ammette solo il sito (più i video delle release e la demo di The Anomaly Guard).

| Comando | Cosa fa |
|---|---|
| `npm ci` | installa i pacchetti esattamente come nel lockfile |
| `npm run dev` | il server di sviluppo |
| `npm run check` | lint, build e visita di tutte le pagine in italiano e in inglese, in Chromium e in Firefox, con il controllo di accessibilità (axe) nei due temi |
| `npm run check:charts` | build e prova dei grafici di Statistics: ogni homework, pagina e zip, in Chromium e in Firefox, con il mouse e con le dita; `node build/check-charts.mjs --live` prova il sito pubblicato |
| `npm run deploy` | pubblica su GitHub Pages; parte solo da un `main` uguale a `origin/main`, senza modifiche in sospeso e con i pacchetti del lockfile |
| `python3 build/fa-subset.py` | rigenera Font Awesome ridotto alle icone usate (serve fontTools con brotli); la build avvisa quando va rilanciato |

- `src/i18n/`: i testi in italiano e in inglese, un file per sezione. La build si ferma se le due lingue non hanno le stesse chiavi o se una chiave usata non esiste.
- `src/components/`: intestazione, menu (anche quello del telefono), piede e i pezzi comuni; `src/pages/product/` è il kit delle pagine dei prodotti.
- `src/pages/statistics/`: gli homework di Statistics. Ogni `hwN/` ha la libreria dei calcoli e dei grafici, i testi nelle due lingue e, in `standalone/`, il programma scaricabile, che `build/homework-standalone.js` genera a ogni build dagli stessi sorgenti della pagina: una cartella che si apre con un doppio clic, anche offline, o si usa da riga di comando con Node, e la stessa in uno zip. `chartkit/` è il kit dei grafici, uguale nella pagina e nel programma: zoom e spostamento, linee da trascinare, animazioni e controlli, con il mouse e con le dita; `npm run check:charts` li prova.
- `src/HackerTheme.css`: il tema scuro, i colori (contrasto WCAG AA) e le classi delle pagine; `public/assets/css/main.css` è il CSS del template.
- `build/`: i plugin della build (la Content Security Policy, i programmi scaricabili degli homework, i controlli su appunti, traduzioni e icone) e i controlli prima della pubblicazione.

## Contatti

- Email: [arcari.nicholas0@gmail.com](mailto:arcari.nicholas0@gmail.com)
- [LinkedIn](https://www.linkedin.com/in/nicholas-arcari-6245893a7/)
- [GitHub](https://github.com/Nicholas-Arcari)
- [TryHackMe](https://tryhackme.com/p/arcari.nicholas0)
- [HackerOne](https://hackerone.com/arcari)
- [Instagram](https://www.instagram.com/diokaneki_/)

PS: se non metti le patate lessate nella pasta al pesto, non penso possiamo diventare amici.

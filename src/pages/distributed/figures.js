// src/pages/distributed/figures.js
// Le figure delle lezioni di Distributed Systems: i file WebP in ./figures,
// uno per figura, e le loro misure in pagina (./figures/sizes.json, in pixel
// CSS). Ogni file e' largo il doppio della misura in pagina, cosi' resta
// nitido anche sugli schermi densi. Negli appunti una figura si cita per
// nome: ![descrizione](nome), vedi parseNotes.js.
//
// Per aggiungerne una: il file in ./figures, la sua voce in sizes.json e la
// riga nei due file della lezione. La build controlla che i tre pezzi ci
// siano e si corrispondano (build/distributed-notes.js).
import SIZES from './figures/sizes.json';

const FILES = import.meta.glob('./figures/*.webp', { eager: true, query: '?url', import: 'default' });

/** La figura `name`: indirizzo del file e misure in pagina, o null se manca. */
export function figure(name) {
  const src = FILES[`./figures/${name}.webp`];
  const size = SIZES[name];
  return src && size ? { src, width: size.w, height: size.h } : null;
}

// src/pages/statistics/theory/homework10.js
// La teoria dietro all'Homework #10: lo scheletro pronto prima della
// consegna, con le tre parti di ogni pagina di teoria (la teoria, la scaletta
// per presentarla, le domande probabili), in inglese e in italiano. Finche' la
// consegna non arriva l'elenco degli homework non la collega (theory: false
// in config/homework.js).

const en = {
  intro: [
    'This page will collect the theory behind Homework #10, so that it can be studied and explained at the desk. The assignment has not arrived yet: the page already has the three parts of the other theory pages.',
  ],
  sections: [
    { id: 'th-theory', level: 0, title: '1. Theory', blocks: ['The theory will come with the assignment: the definitions, the theorems with their proofs and the methods of computation.'] },
    { id: 'th-outline', level: 0, title: '2. Presentation outline (about 5 minutes)', blocks: ['The outline will follow the sections of the homework, with the time for each.'] },
    { id: 'th-questions', level: 0, title: '3. Likely questions', blocks: ['The questions will have short answers that stay closed: try first, then open them.'] },
  ],
};

const it = {
  intro: [
    "Questa pagina raccoglierà la teoria dietro all'Homework #10, per studiarla e spiegarla alla cattedra. La consegna non è ancora arrivata: la pagina ha già le tre parti delle altre pagine di teoria.",
  ],
  sections: [
    { id: 'th-theory', level: 0, title: '1. Teoria', blocks: ['La teoria arriverà con la consegna: le definizioni, i teoremi con le loro dimostrazioni e i metodi di calcolo.'] },
    { id: 'th-outline', level: 0, title: '2. Scaletta della presentazione (circa 5 minuti)', blocks: ["La scaletta seguirà le sezioni dell'homework, con il tempo di ognuna."] },
    { id: 'th-questions', level: 0, title: '3. Domande probabili', blocks: ['Le domande avranno risposte brevi che restano chiuse: provate prima a rispondere, poi apritele.'] },
  ],
};

const THEORY = { en, it };
export default THEORY;

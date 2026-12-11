// src/pages/statistics/chartkit/PageControls.jsx
// I comandi messi uno per uno nelle pagine degli homework: un cursore, una
// scelta fra pochi valori, un elenco, un pulsante. Ognuno porta il suo nome in
// data-control: la guida di un grafico (kitGuide.js) lo trova da li' e lo
// mostra anche nella sua scheda. I programmi scaricabili hanno gli stessi in
// kitPage.js; i comandi di una sezione con un modello sono in ChartControls.jsx.
import React from 'react';
import { controlName } from './kitControls';

/** A slider on the indices from 0 to max; its name is its id without the homework. */
export const Slider = ({ id, label, valueText = label, max, value, onChange, disabled = false }) => (
  <div className="hw3-slider">
    <label htmlFor={id}>{label}</label>
    <input id={id} data-control={controlName(id)} type="range" min={0} max={max} step={1} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={valueText} />
  </div>
);

/** A choice among a few values, [value, name]: the pressed button is the active one. */
export const Choices = ({ name = null, label, options, value, onChange }) => (
  <div className="hw3-choices" role="group" aria-label={label} data-control={name}>
    <span className="hw3-choices-label">{label}</span>
    {options.map(([key, text]) => (
      <button key={String(key)} type="button" className="button alt" data-value={key} aria-pressed={value === key} onClick={() => onChange(key)}>{text}</button>
    ))}
  </div>
);

/** A button that does something; its name is for the guide that asks to press it. */
export const Action = ({ name = null, onClick, children, disabled = false }) => (
  <button type="button" className="button alt small" data-control={name} onClick={onClick} disabled={disabled}>{children}</button>
);

/** A choice from a long list, [value, name]. */
export const Select = ({ id, label, options, value, onChange }) => (
  <div className="hw3-slider">
    <label htmlFor={id}>{label}</label>
    <select id={id} data-control={controlName(id)} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
    </select>
  </div>
);

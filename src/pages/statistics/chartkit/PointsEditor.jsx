// src/pages/statistics/chartkit/PointsEditor.jsx
// I punti da trascinare delle pagine sulla regressione (attachPointsEditor,
// nelle librerie degli Homework #8 e #9): una nuvola che si cambia con le
// mani, con le rette e le curve che la inseguono. Il canvas resta lo stesso;
// cambiano i punti, la tavolozza, i decimali, le parole e le parti nascoste.
import React, { useEffect, useRef } from 'react';
import { useHiddenParts } from '../legendState';
import { SourceCanvas } from './SourceCanvas';

const EDITOR = { tabIndex: 0, role: 'application' };

/**
 * points { xs, ys }, onChange(points) after every move; labels, the words of
 * the label and the names of the axes; legend, under the canvas; more, the
 * options of this editor alone (fits), and decorate, what is drawn around
 * the points.
 */
export const PointsEditor = ({ name, lib, points, onChange, palette, decimal, labels, label, legend, more = {}, decorate = undefined, className = '' }) => {
  const source = useRef(null);
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  }, [onChange]);
  const [off, toggle, hidden] = useHiddenParts(legend);
  const create = (canvas, requestDraw) => lib.attachPointsEditor(canvas, { xs: points.xs, ys: points.ys, onChange: (p) => change.current(p), palette, decimal, labels, hidden, decorate, requestDraw, ...more });
  // points typed or pasted (not those the editor itself sent): the editor takes them and fits its axes
  useEffect(() => {
    const editor = source.current;
    if (!editor) return;
    const now = editor.points();
    const same = now.xs.length === points.xs.length && now.xs.every((v, i) => v === points.xs[i] && now.ys[i] === points.ys[i]);
    if (!same) editor.setPoints(points.xs, points.ys);
  }, [points]);
  return (
    <SourceCanvas name={name} lib={lib} create={create} sourceRef={source} follow={{ setDecimal: decimal, setLabels: labels, setHidden: hidden, setDecorate: decorate }} palette={palette} label={label} className={`hw1-canvas hw7-editor${className ? ` ${className}` : ''}`} attrs={EDITOR} legend={legend} hidden={off} onToggle={toggle} />
  );
};

export default PointsEditor;

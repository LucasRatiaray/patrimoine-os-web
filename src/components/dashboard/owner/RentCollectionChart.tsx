import { useId, useRef, useState } from 'react';
import { axisTicks, formatTick, type MonthPoint } from './rentSeries';

interface RentCollectionChartProps {
  months: MonthPoint[];
  /** Titre du graphique (id de l'élément qui le nomme). */
  labelledBy: string;
}

const eur = (value: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value);

const describe = (m: MonthPoint) => {
  if (m.expected === 0 && m.collected === 0) return `${m.label} : aucune échéance`;
  const gap = m.expected - m.collected;
  return `${m.label} : ${eur(m.collected)} encaissés sur ${eur(m.expected)} attendus${
    gap > 0 ? `, ${eur(gap)} manquants` : ', complet'
  }`;
};

// Géométrie du graphique (unités du viewBox).
const W = 720;
const H = 260;
const LEFT = 56;
const RIGHT = 8;
const TOP = 16;
const BOTTOM = 28;
const PLOT_W = W - LEFT - RIGHT;
const PLOT_H = H - TOP - BOTTOM;
const BASE = TOP + PLOT_H;

/**
 * Encaissé (colonne pleine) dans l'attendu (contour) pour chaque mois.
 * Navigable au clavier : Tab entre dans le graphique, flèches pour les mois.
 * Une vue tableau donne les mêmes chiffres.
 */
export default function RentCollectionChart({ months, labelledBy }: RentCollectionChartProps) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [active, setActive] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState(months.length - 1);
  const hitRefs = useRef<(SVGRectElement | null)[]>([]);
  const helpId = useId();

  const ticks = axisTicks(Math.max(...months.map((m) => Math.max(m.expected, m.collected)), 0));
  const max = ticks[ticks.length - 1];
  const y = (v: number) => TOP + PLOT_H - (v / max) * PLOT_H;
  const band = PLOT_W / months.length;
  const outer = Math.min(28, band * 0.56);
  const inner = Math.max(outer - 10, 6);
  const last = months.length - 1;

  const moveFocus = (index: number) => {
    setFocusIndex(index);
    hitRefs.current[index]?.focus();
  };

  const bar = (x: number, width: number, top: number) => {
    const r = Math.min(4, width / 2, BASE - top);
    if (BASE - top <= 0) return '';
    return `M${x},${BASE} V${top + r} Q${x},${top} ${x + r},${top} H${x + width - r} Q${x + width},${top} ${x + width},${top + r} V${BASE} Z`;
  };

  const activeMonth = active !== null ? months[active] : null;

  return (
    <div className="rent-chart">
      <div className="rent-chart-toolbar">
        <div className="chart-legend" aria-hidden={view === 'table'}>
          <span>
            <i className="legend-collected" />
            Encaissé
          </span>
          <span>
            <i className="legend-expected" />
            Attendu
          </span>
        </div>
        <div className="segmented" role="group" aria-label="Affichage des encaissements">
          <button type="button" aria-pressed={view === 'chart'} onClick={() => setView('chart')}>
            Graphique
          </button>
          <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}>
            Tableau
          </button>
        </div>
      </div>

      {view === 'chart' ? (
        <div className="rent-chart-canvas">
          <p className="sr-only" id={helpId}>
            Graphique en colonnes. Tab pour entrer, puis flèches gauche et droite pour parcourir les
            mois.
          </p>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="group"
            aria-labelledby={labelledBy}
            aria-describedby={helpId}
          >
            <g className="chart-grid" aria-hidden="true">
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={LEFT} x2={W - RIGHT} y1={y(t)} y2={y(t)} />
                  <text x={LEFT - 10} y={y(t) + 4} textAnchor="end">
                    {formatTick(t)}
                  </text>
                </g>
              ))}
              {months.map((m, i) => (
                <text key={m.key} x={LEFT + band * i + band / 2} y={H - 8} textAnchor="middle">
                  {m.shortLabel}
                </text>
              ))}
            </g>

            {months.map((m, i) => {
              const cx = LEFT + band * i + band / 2;
              const dim = active !== null && active !== i;
              return (
                <g key={m.key} className={dim ? 'is-dim' : undefined} aria-hidden="true">
                  {m.expected > 0 && (
                    <path className="bar-expected" d={bar(cx - outer / 2, outer, y(m.expected))} />
                  )}
                  {m.collected > 0 && (
                    <path
                      className="bar-collected"
                      d={bar(cx - inner / 2, inner, y(m.collected))}
                    />
                  )}
                </g>
              );
            })}

            {months[last] && months[last].collected > 0 && (
              <text
                className="chart-value"
                aria-hidden="true"
                x={LEFT + band * last + band / 2}
                y={y(Math.max(months[last].collected, months[last].expected)) - 8}
                textAnchor="middle"
              >
                {eur(months[last].collected)}
              </text>
            )}

            {months.map((m, i) => (
              <rect
                key={m.key}
                ref={(el) => {
                  hitRefs.current[i] = el;
                }}
                className="bar-hit"
                x={LEFT + band * i}
                y={TOP}
                width={band}
                height={PLOT_H}
                role="img"
                aria-label={describe(m)}
                tabIndex={i === focusIndex ? 0 : -1}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => {
                  setActive(i);
                  setFocusIndex(i);
                }}
                onBlur={() => setActive(null)}
                onKeyDown={(e) => {
                  const next =
                    e.key === 'ArrowRight'
                      ? i + 1
                      : e.key === 'ArrowLeft'
                        ? i - 1
                        : e.key === 'Home'
                          ? 0
                          : e.key === 'End'
                            ? last
                            : null;
                  if (next === null || next < 0 || next > last) return;
                  e.preventDefault();
                  moveFocus(next);
                }}
              />
            ))}
            {active !== null && (
              <rect
                className="bar-focus-ring"
                aria-hidden="true"
                x={LEFT + band * active + 2}
                y={TOP - 4}
                width={band - 4}
                height={PLOT_H + 8}
                rx={6}
              />
            )}
          </svg>
          {activeMonth && (
            <div
              className="chart-tooltip"
              aria-hidden="true"
              style={{
                left: `${((LEFT + band * (active ?? 0) + band / 2) / W) * 100}%`,
                top: `${(y(Math.max(activeMonth.expected, activeMonth.collected)) / H) * 100}%`,
              }}
            >
              <b>{eur(activeMonth.collected)}</b>
              {activeMonth.label}
              {activeMonth.expected > 0 && ` · attendu ${eur(activeMonth.expected)}`}
            </div>
          )}
        </div>
      ) : (
        <table className="chart-table">
          <caption className="sr-only">Loyers encaissés et attendus par mois</caption>
          <thead>
            <tr>
              <th scope="col">Mois</th>
              <th scope="col">Encaissé</th>
              <th scope="col">Attendu</th>
              <th scope="col">Reste dû</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.key}>
                <th scope="row">{m.label}</th>
                <td className="num">{eur(m.collected)}</td>
                <td className="num">{eur(m.expected)}</td>
                <td className="num">
                  {m.expected > m.collected ? eur(m.expected - m.collected) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

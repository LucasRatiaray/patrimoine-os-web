import type { RentPayment } from '../../../types/rent';

export interface MonthPoint {
  /** AAAA-MM */
  key: string;
  /** « nov. » */
  shortLabel: string;
  /** « novembre 2026 » */
  label: string;
  /** Total des échéances du mois (loyer + charges) */
  expected: number;
  /** Montant effectivement encaissé sur ces échéances */
  collected: number;
}

const monthKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

/** Mois d'une échéance : `periodKey` si fourni, sinon la date d'échéance. */
const keyOf = (rent: RentPayment) => rent.periodKey ?? rent.dueDate.slice(0, 7);

/** Part encaissée d'une échéance : le montant versé, ou tout le loyer s'il est payé. */
export function collectedOf(rent: RentPayment): number {
  if (typeof rent.amountPaid === 'number') return rent.amountPaid;
  return rent.status === 'payé' ? rent.amount : 0;
}

/**
 * Encaissé et attendu pour chacun des `count` derniers mois, du plus ancien
 * au mois de `today` inclus.
 */
export function monthlySeries(rents: RentPayment[], today = new Date(), count = 12): MonthPoint[] {
  const months: MonthPoint[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
    months.push({
      key: monthKey(date),
      shortLabel: date.toLocaleDateString('fr-FR', { month: 'short' }),
      label: date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }),
      expected: 0,
      collected: 0,
    });
  }
  const byKey = new Map(months.map((m) => [m.key, m]));
  for (const rent of rents) {
    const month = byKey.get(keyOf(rent));
    if (!month) continue;
    month.expected += rent.amount;
    month.collected += collectedOf(rent);
  }
  return months;
}

/** Pas de graduation « rond » (1, 2, 2,5 ou 5 × 10ⁿ) donnant au plus `maxTicks` intervalles. */
export function axisTicks(value: number, maxTicks = 4): number[] {
  // Sans montant (aucune échéance), un axe de 0 à 1 000 € reste lisible.
  if (value <= 0) return [0, 250, 500, 750, 1000];
  const raw = value / maxTicks;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((candidate) => candidate >= raw) ??
    10 * magnitude;
  const top = Math.max(step, Math.ceil(value / step) * step);
  const ticks: number[] = [];
  for (let t = 0; t <= top + step / 2; t += step) ticks.push(t);
  return ticks;
}

/** Libellé d'axe : « 0 », « 500 € », « 1,5 k€ ». */
export function formatTick(value: number): string {
  if (value === 0) return '0';
  if (value >= 1000) return `${(value / 1000).toLocaleString('fr-FR')} k€`;
  return `${value.toLocaleString('fr-FR')} €`;
}

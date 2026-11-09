import { describe, it, expect } from 'vitest';
import { axisTicks, collectedOf, formatTick, monthlySeries } from './rentSeries';
import type { RentPayment } from '../../../types/rent';

const rent = (over: Partial<RentPayment>): RentPayment => ({
  id: Math.random().toString(),
  tenantId: 't',
  tenantName: 'T',
  propertyId: 'p',
  propertyName: 'P',
  propertyAddress: 'A',
  amount: 700,
  dueDate: '2026-11-05',
  status: 'à venir',
  period: 'Novembre 2026',
  ...over,
});

describe('rentSeries', () => {
  it('builds the last 12 months, oldest first, ending on the current month', () => {
    const months = monthlySeries([], new Date(2026, 10, 9));
    expect(months).toHaveLength(12);
    expect(months[0].key).toBe('2025-12');
    expect(months[11].key).toBe('2026-11');
    expect(months[11].label).toBe('novembre 2026');
  });

  it('sums expected and collected amounts per month', () => {
    const months = monthlySeries(
      [
        rent({ periodKey: '2026-11', amount: 700, status: 'payé' }),
        rent({ periodKey: '2026-11', amount: 730, status: 'en retard' }),
        rent({ periodKey: '2026-10', amount: 700, status: 'payé', amountPaid: 500 }),
        rent({ dueDate: '2026-09-05', amount: 650, status: 'payé' }),
        rent({ periodKey: '2024-01', amount: 999, status: 'payé' }),
      ],
      new Date(2026, 10, 9),
    );
    const byKey = Object.fromEntries(months.map((m) => [m.key, m]));
    expect(byKey['2026-11']).toMatchObject({ expected: 1430, collected: 700 });
    expect(byKey['2026-10']).toMatchObject({ expected: 700, collected: 500 });
    expect(byKey['2026-09']).toMatchObject({ expected: 650, collected: 650 });
    expect(months.reduce((sum, m) => sum + m.expected, 0)).toBe(2780);
  });

  it('counts a partial payment by the amount actually paid', () => {
    expect(collectedOf(rent({ status: 'en retard', amountPaid: 200 }))).toBe(200);
    expect(collectedOf(rent({ status: 'payé' }))).toBe(700);
    expect(collectedOf(rent({ status: 'impayé' }))).toBe(0);
  });

  it('uses round axis steps and French number formatting', () => {
    expect(axisTicks(2290)).toEqual([0, 1000, 2000, 3000]);
    expect(axisTicks(7150)).toEqual([0, 2000, 4000, 6000, 8000]);
    expect(axisTicks(0)).toEqual([0, 250, 500, 750, 1000]);
    expect(axisTicks(1900)).toEqual([0, 500, 1000, 1500, 2000]);
    expect(formatTick(0)).toBe('0');
    expect(formatTick(500)).toBe('500 €');
    expect(formatTick(2500)).toBe('2,5 k€');
  });
});

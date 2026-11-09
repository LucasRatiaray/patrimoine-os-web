// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import RentCollectionChart from './RentCollectionChart';
import { monthlySeries } from './rentSeries';

const months = monthlySeries(
  [
    {
      id: 'r',
      tenantId: 't',
      tenantName: 'T',
      propertyId: 'p',
      propertyName: 'P',
      propertyAddress: 'A',
      amount: 7150,
      amountPaid: 5700,
      dueDate: '2026-07-01',
      periodKey: '2026-07',
      status: 'en retard',
      period: 'Juillet 2026',
    },
  ],
  new Date(2026, 10, 9),
);

describe('RentCollectionChart', () => {
  afterEach(() => cleanup());

  it('describes each month and moves between them with the keyboard', () => {
    render(
      <>
        <h3 id="t">Loyers</h3>
        <RentCollectionChart months={months} labelledBy="t" />
      </>,
    );

    const current = screen.getByRole('img', { name: /novembre 2026 : aucune échéance/ });
    expect(current.getAttribute('tabindex')).toBe('0');
    current.focus();
    fireEvent.keyDown(current, { key: 'Home' });
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/décembre 2025/);

    const july = screen.getByRole('img', { name: /juillet 2026/ });
    expect(july.getAttribute('aria-label')).toMatch(/encaissés sur .* attendus, .* manquants/);
    expect(july.getAttribute('aria-label')).toMatch(/5\s?700/);
  });

  it('offers the same figures as a table', () => {
    render(<RentCollectionChart months={months} labelledBy="t" />);

    fireEvent.click(screen.getByRole('button', { name: 'Tableau' }));
    const row = screen.getByRole('row', { name: /juillet 2026/ });
    expect(row.textContent).toMatch(/5\s?700/);
    expect(row.textContent).toMatch(/1\s?450/);
    expect(screen.getAllByRole('row')).toHaveLength(13);
  });
});

// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import AdvisorPage from './AdvisorPage';

vi.mock('../../services/propertyService', () => ({
  fetchAllProperties: vi.fn().mockResolvedValue([
    {
      id: 'prop-1',
      name: 'Appartement T3 centre-ville',
      address: '24 Rue de la République, 75011 Paris',
      status: 'libre',
      monthlyRent: 1250,
      charges: 120,
      deposit: 1250,
      dpe: 'C',
      description: '',
      addedDate: '2026-01-15T08:00:00.000Z',
    },
  ]),
}));

/** Attend que la liste des biens soit chargée et le premier bien sélectionné. */
const renderLoaded = async () => {
  render(<AdvisorPage />);
  await screen.findAllByText('3.95 %');
};

describe('AdvisorPage Component', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders advisor dashboard header and property selector', async () => {
    await renderLoaded();

    expect(screen.getByText('Patrimoine Advisor')).toBeDefined();
    expect(screen.getByText(/Analysez en temps réel les rendements de vos biens/i)).toBeDefined();

    // Verify select exists
    const selectEl = screen.getByLabelText(/Sélectionner un Bien/i) as HTMLSelectElement;
    expect(selectEl).toBeDefined();
    expect(selectEl.options.length).toBeGreaterThan(0);
  });

  it('calculates and displays gross, net, and net-net yields correctly', async () => {
    await renderLoaded();

    // Default selected property is Appartement T3 centre-ville (1250 €/mois)
    // Annual rent = 15000 €. Default purchase price = 380,000 €
    // Gross Yield = (15000 / 380000) * 100 = 3.95%
    expect(screen.getAllByText('3.95 %').length).toBeGreaterThan(0);

    // Net Yield = ((15000 - 1440) / 380000) * 100 = 3.57%
    expect(screen.getAllByText('3.57 %').length).toBeGreaterThan(0);

    // Net-Net Yield calculations:
    // Taxable = 15000 - 1440 - 950 = 12610 €
    // Income tax = 12610 * 30% = 3783 €
    // Net Net Cash = 12610 - 3783 = 8827 €
    // Net Net Yield = (8827 / 380000) * 100 = 2.32%
    expect(screen.getAllByText('2.32 %').length).toBeGreaterThan(0);
  });

  it('displays anomaly alert indicator based on local market average', async () => {
    await renderLoaded();

    // Default surface for T3 Paris is 65m². Rent = 1250 € -> ~19.2 €/m²
    // Local market ref rate = 32 €/m². This is > 15% below market!
    // So anomaly alert should display "Loyer sous-évalué"
    expect(screen.getAllByText('Loyer sous-évalué').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/est inférieur de/i).length).toBeGreaterThan(0);
  });

  it('recalculates yields and changes anomaly text dynamically when sliders are updated', async () => {
    await renderLoaded();

    // Select input values
    const purchasePriceSlider = screen.getByLabelText(/acquisition/i) as HTMLInputElement;

    // Change purchase price to 200,000 €
    fireEvent.change(purchasePriceSlider, { target: { value: '200000' } });

    // New Gross Yield = (15000 / 200000) * 100 = 7.50%
    expect(screen.getAllByText('7.50 %').length).toBeGreaterThan(0);

    // Change Local market reference input to 19 €/m² (current rent is 1250 / 65 = 19.23 €/m² -> conforming)
    const marketRefInput = screen.getByLabelText(/Marché/i) as HTMLInputElement;
    fireEvent.change(marketRefInput, { target: { value: '19' } });

    expect(screen.getAllByText('Loyer conforme').length).toBeGreaterThan(0);
  });

  it('renders SVG performance yield bars and donut breakdown legend', async () => {
    await renderLoaded();

    // Verify SVG tags
    const svgElements = document.querySelectorAll('svg');
    expect(svgElements.length).toBeGreaterThanOrEqual(2);

    // Verify legend elements are rendered
    expect(screen.getAllByText(/Revenu Net-Net/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Impôt IR/i).length).toBeGreaterThan(0);
  });
});

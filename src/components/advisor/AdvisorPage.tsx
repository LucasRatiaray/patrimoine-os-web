import { useState, useEffect } from 'react';
import { Icon, type IconName } from '../ui/Icon';
import { fetchAllProperties } from '../../services/propertyService';
import type { Property } from '../../types/property';
import './AdvisorPage.css';

interface FinancialPreset {
  propertyId: string;
  surface: number; // m2
  purchasePrice: number; // €
  annualCharges: number; // €
  propertyTax: number; // €
  taxRate: number; // % (income tax bracket + social contributions)
  marketRefRate: number; // € / m2
}

const PROPERTY_FINANCIALS: Record<string, FinancialPreset> = {
  'prop-1': {
    propertyId: 'prop-1',
    surface: 65,
    purchasePrice: 380000,
    annualCharges: 1440,
    propertyTax: 950,
    taxRate: 30,
    marketRefRate: 32, // Paris T3 avg
  },
  'prop-2': {
    propertyId: 'prop-2',
    surface: 22,
    purchasePrice: 110000,
    annualCharges: 600,
    propertyTax: 450,
    taxRate: 20,
    marketRefRate: 18, // Lyon Studio avg
  },
  'prop-4': {
    propertyId: 'prop-4',
    surface: 110,
    purchasePrice: 310000,
    annualCharges: 1800,
    propertyTax: 1200,
    taxRate: 25,
    marketRefRate: 15, // Marseille House avg
  },
};

const DEFAULT_PRESET = {
  surface: 50,
  purchasePrice: 200000,
  annualCharges: 1200,
  propertyTax: 800,
  taxRate: 20,
  marketRefRate: 20,
};

export default function AdvisorPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');

  useEffect(() => {
    fetchAllProperties()
      .then((list) => {
        setProperties(list);
        setSelectedPropertyId((current) => current || list[0]?.id || '');
      })
      .catch(() => setProperties([]));
  }, []);

  // Form / Slider states
  const [purchasePrice, setPurchasePrice] = useState(250000);
  const [annualCharges, setAnnualCharges] = useState(1200);
  const [propertyTax, setPropertyTax] = useState(800);
  const [taxRate, setTaxRate] = useState(30);
  const [surface, setSurface] = useState(50);
  const [marketRefRate, setMarketRefRate] = useState(20);

  // Sync state when property selection changes
  useEffect(() => {
    if (!selectedPropertyId) return;
    const preset = PROPERTY_FINANCIALS[selectedPropertyId] || {
      ...DEFAULT_PRESET,
      propertyId: selectedPropertyId,
    };

    setPurchasePrice(preset.purchasePrice);
    setAnnualCharges(preset.annualCharges);
    setPropertyTax(preset.propertyTax);
    setTaxRate(preset.taxRate);
    setSurface(preset.surface);
    setMarketRefRate(preset.marketRefRate);
  }, [selectedPropertyId]);

  const selectedProperty = properties.find((p) => p.id === selectedPropertyId) || properties[0];
  const monthlyRent = selectedProperty ? selectedProperty.monthlyRent : 800;
  const annualRent = monthlyRent * 12;

  // Real-time Yield calculations
  const grossYield = purchasePrice > 0 ? (annualRent / purchasePrice) * 100 : 0;
  const netYield = purchasePrice > 0 ? ((annualRent - annualCharges) / purchasePrice) * 100 : 0;

  // Net-net calculations: deduct income taxes
  const netTaxableIncome = Math.max(0, annualRent - annualCharges - propertyTax);
  const incomeTaxPaid = netTaxableIncome * (taxRate / 100);
  const netNetCash = annualRent - annualCharges - propertyTax - incomeTaxPaid;
  const netNetYield = purchasePrice > 0 ? (netNetCash / purchasePrice) * 100 : 0;

  // Anomaly checking
  const rentPerSqm = surface > 0 ? monthlyRent / surface : 0;
  const priceDiffPercent =
    marketRefRate > 0 ? ((rentPerSqm - marketRefRate) / marketRefRate) * 100 : 0;

  let anomalyStatus: 'conforme' | 'sous_evalue' | 'sur_evalue' = 'conforme';
  let anomalyClass = 'anomaly-card--normal';
  let anomalyTitle = 'Loyer conforme';
  let anomalyIcon: IconName = 'check';
  let anomalyMessage = `Le loyer de cette propriété (${rentPerSqm.toFixed(1)} €/m²) est parfaitement aligné avec la moyenne du marché local (${marketRefRate} €/m²).`;

  if (priceDiffPercent < -15) {
    anomalyStatus = 'sous_evalue';
    anomalyClass = 'anomaly-card--warning-low';
    anomalyTitle = 'Loyer sous-évalué';
    anomalyIcon = 'alert';
    anomalyMessage = `Le loyer actuel de cette propriété (${rentPerSqm.toFixed(1)} €/m²) est inférieur de ${Math.abs(Math.round(priceDiffPercent))}% par rapport au prix du marché (${marketRefRate} €/m²). Vous disposez d'un potentiel d'optimisation lors du prochain bail.`;
  } else if (priceDiffPercent > 15) {
    anomalyStatus = 'sur_evalue';
    anomalyClass = 'anomaly-card--warning-high';
    anomalyTitle = 'Loyer sur-évalué';
    anomalyIcon = 'alert';
    anomalyMessage = `Le loyer actuel de cette propriété (${rentPerSqm.toFixed(1)} €/m²) est supérieur de ${Math.round(priceDiffPercent)}% par rapport au prix moyen du marché (${marketRefRate} €/m²). Attention au risque de vacance locative prolongée ou de turn-over excessif.`;
  }

  // Circular donut coordinates
  const radius = 50;
  const circumference = 2 * Math.PI * radius;

  // Percentages of components in the cashflow breakdown
  const netNetPercent = Math.max(0, (netNetCash / annualRent) * 100);
  const chargesPercent = (annualCharges / annualRent) * 100;
  const propTaxPercent = (propertyTax / annualRent) * 100;
  const incomeTaxPercent = (incomeTaxPaid / annualRent) * 100;

  return (
    <div className="advisor-container ui-page">
      {/* Description Header */}
      <div className="advisor-header-section ui-page-head">
        <h2 className="advisor-main-title sr-only">Patrimoine Advisor</h2>
        <p className="advisor-main-subtitle ui-page-intro">
          Analysez en temps réel les rendements de vos biens, simulez les charges et identifiez les
          loyers hors marché.
        </p>
      </div>

      {/* Main Grid Layout */}
      <div className="advisor-layout-grid">
        {/* Left Column: Property selector and Sliders simulation */}
        <div className="advisor-control-panel">
          <h2 className="advisor-panel-title">Simulateur de Rendement</h2>

          {/* Selector */}
          <div className="advisor-input-field">
            <label className="advisor-field-label" htmlFor="advisor-property-select">
              Sélectionner un Bien
            </label>
            <select
              id="advisor-property-select"
              className="advisor-select"
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.monthlyRent} €/mois)
                </option>
              ))}
            </select>
          </div>

          <div className="advisor-divider"></div>

          {/* Purchase Price slider */}
          <div className="advisor-slider-field">
            <div className="advisor-slider-header">
              <label htmlFor="price-slider" className="advisor-slider-label">
                Prix d'acquisition (€)
              </label>
              <span className="advisor-slider-value">{purchasePrice.toLocaleString()} €</span>
            </div>
            <input
              id="price-slider"
              type="range"
              min="50000"
              max="1000000"
              step="5000"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(Number(e.target.value))}
              className="advisor-range-slider"
            />
          </div>

          {/* Annual Charges slider */}
          <div className="advisor-slider-field">
            <div className="advisor-slider-header">
              <label htmlFor="charges-slider" className="advisor-slider-label">
                Charges de copropriété & Entretien annuel (€)
              </label>
              <span className="advisor-slider-value">{annualCharges.toLocaleString()} €</span>
            </div>
            <input
              id="charges-slider"
              type="range"
              min="0"
              max="10000"
              step="100"
              value={annualCharges}
              onChange={(e) => setAnnualCharges(Number(e.target.value))}
              className="advisor-range-slider"
            />
          </div>

          {/* Property Tax slider */}
          <div className="advisor-slider-field">
            <div className="advisor-slider-header">
              <label htmlFor="tax-slider" className="advisor-slider-label">
                Taxe Foncière annuelle (€)
              </label>
              <span className="advisor-slider-value">{propertyTax.toLocaleString()} €</span>
            </div>
            <input
              id="tax-slider"
              type="range"
              min="0"
              max="5000"
              step="50"
              value={propertyTax}
              onChange={(e) => setPropertyTax(Number(e.target.value))}
              className="advisor-range-slider"
            />
          </div>

          {/* Tax Rate slider */}
          <div className="advisor-slider-field">
            <div className="advisor-slider-header">
              <label htmlFor="rate-slider" className="advisor-slider-label">
                Tranche d'imposition globale (IR + PS) (%)
              </label>
              <span className="advisor-slider-value">{taxRate} %</span>
            </div>
            <input
              id="rate-slider"
              type="range"
              min="0"
              max="60"
              step="5"
              value={taxRate}
              onChange={(e) => setTaxRate(Number(e.target.value))}
              className="advisor-range-slider"
            />
          </div>

          <div className="advisor-divider"></div>

          {/* Surface & Market reference input fields */}
          <div className="advisor-inputs-row">
            <div className="advisor-input-field">
              <label className="advisor-field-label" htmlFor="surface-input">
                Surface (m²)
              </label>
              <input
                id="surface-input"
                type="number"
                value={surface}
                onChange={(e) => setSurface(Number(e.target.value))}
                className="advisor-text-input"
                min="9"
              />
            </div>
            <div className="advisor-input-field">
              <label className="advisor-field-label" htmlFor="market-ref-input">
                Marché Local (€/m²)
              </label>
              <input
                id="market-ref-input"
                type="number"
                value={marketRefRate}
                onChange={(e) => setMarketRefRate(Number(e.target.value))}
                className="advisor-text-input"
                min="5"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Display yields metrics & Charts */}
        <div className="advisor-report-panel">
          {/* Yields KPIs Cards */}
          <div className="advisor-yields-grid">
            <div className="advisor-yield-card advisor-yield-card--gross">
              <span className="yield-card-label">Rendement Brut</span>
              <span className="yield-card-value">{grossYield.toFixed(2)} %</span>
              <p className="yield-card-explanation">Loyer annuel / Prix d'acquisition</p>
            </div>

            <div className="advisor-yield-card advisor-yield-card--net">
              <span className="yield-card-label">Rendement Net</span>
              <span className="yield-card-value">{netYield.toFixed(2)} %</span>
              <p className="yield-card-explanation">Dépenses et charges déduites</p>
            </div>

            <div className="advisor-yield-card advisor-yield-card--netnet">
              <span className="yield-card-label">Rendement Net-Net</span>
              <span className="yield-card-value">{netNetYield.toFixed(2)} %</span>
              <p className="yield-card-explanation">Après impôts sur le revenu</p>
            </div>
          </div>

          {/* Anomaly Alerts (Loyer hors marché) */}
          <div className={`anomaly-card ${anomalyClass}`}>
            <div className="anomaly-card-header">
              <span className="anomaly-card-icon" aria-hidden="true">
                <Icon name={anomalyIcon} size={22} />
              </span>
              <h3 className="anomaly-card-title">{anomalyTitle}</h3>
            </div>
            <div className="anomaly-card-body">
              <p className="anomaly-card-text">{anomalyMessage}</p>
              <div className="anomaly-metrics">
                <div className="anomaly-metric-item">
                  <span className="anomaly-metric-label">Loyer actuel</span>
                  <span className="anomaly-metric-value">{rentPerSqm.toFixed(1)} €/m²</span>
                </div>
                <div className="anomaly-metric-item">
                  <span className="anomaly-metric-label">Moyenne marché</span>
                  <span className="anomaly-metric-value">{marketRefRate} €/m²</span>
                </div>
                <div className="anomaly-metric-item">
                  <span className="anomaly-metric-label">Écart</span>
                  <span className={`anomaly-deviation anomaly-deviation--${anomalyStatus}`}>
                    {priceDiffPercent >= 0 ? '+' : ''}
                    {Math.round(priceDiffPercent)}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Charts section */}
          <div className="advisor-charts-grid">
            {/* SVG Yield comparison chart */}
            <div className="advisor-chart-card">
              <h4 className="chart-card-title">Comparatif des Rendements</h4>
              <div className="chart-wrapper">
                <svg viewBox="0 0 200 120" className="yield-svg-chart">
                  {/* Grid Lines */}
                  <line x1="30" y1="20" x2="190" y2="20" stroke="#f3f4f6" strokeWidth="0.5" />
                  <line x1="30" y1="50" x2="190" y2="50" stroke="#f3f4f6" strokeWidth="0.5" />
                  <line x1="30" y1="80" x2="190" y2="80" stroke="#f3f4f6" strokeWidth="0.5" />
                  <line x1="30" y1="100" x2="190" y2="100" stroke="#e5e7eb" strokeWidth="1" />

                  {/* Bar 1: Gross */}
                  <rect
                    x="50"
                    y={100 - Math.min(80, grossYield * 10)}
                    width="20"
                    height={Math.min(80, grossYield * 10)}
                    fill="var(--color-brand)"
                    rx="2"
                    className="chart-bar"
                  />
                  <text
                    x="60"
                    y={95 - Math.min(80, grossYield * 10)}
                    fontSize="6"
                    fontWeight="bold"
                    textAnchor="middle"
                    fill="#4b5563"
                  >
                    {grossYield.toFixed(1)}%
                  </text>

                  {/* Bar 2: Net */}
                  <rect
                    x="95"
                    y={100 - Math.min(80, netYield * 10)}
                    width="20"
                    height={Math.min(80, netYield * 10)}
                    fill="#10b981"
                    rx="2"
                    className="chart-bar"
                  />
                  <text
                    x="105"
                    y={95 - Math.min(80, netYield * 10)}
                    fontSize="6"
                    fontWeight="bold"
                    textAnchor="middle"
                    fill="#4b5563"
                  >
                    {netYield.toFixed(1)}%
                  </text>

                  {/* Bar 3: Net-Net */}
                  <rect
                    x="140"
                    y={100 - Math.min(80, netNetYield * 10)}
                    width="20"
                    height={Math.min(80, netNetYield * 10)}
                    fill="#6366f1"
                    rx="2"
                    className="chart-bar"
                  />
                  <text
                    x="150"
                    y={95 - Math.min(80, netNetYield * 10)}
                    fontSize="6"
                    fontWeight="bold"
                    textAnchor="middle"
                    fill="#4b5563"
                  >
                    {netNetYield.toFixed(1)}%
                  </text>

                  {/* Axis labels */}
                  <text x="60" y="112" fontSize="5" textAnchor="middle" fill="#9ca3af">
                    Brut
                  </text>
                  <text x="105" y="112" fontSize="5" textAnchor="middle" fill="#9ca3af">
                    Net
                  </text>
                  <text x="150" y="112" fontSize="5" textAnchor="middle" fill="#9ca3af">
                    Net-Net
                  </text>
                </svg>
              </div>
            </div>

            {/* SVG Pie donut cashflow breakdown chart */}
            <div className="advisor-chart-card">
              <h4 className="chart-card-title">Répartition du Cashflow Annuel</h4>
              <div className="chart-wrapper donut-chart-wrapper">
                <svg viewBox="0 0 160 160" className="cashflow-svg-chart">
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="transparent"
                    stroke="#e5e7eb"
                    strokeWidth="15"
                  />

                  {/* Red/Amber/Blue slices using dashoffset. We can just overlap layers or draw simple segments */}
                  {/* For rendering simplicity and exactness, we can render a beautiful structured donut with segments */}
                  {/* Slice 1: Charges (chargesPercent) */}
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="transparent"
                    stroke="#ef4444"
                    strokeWidth="15"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference - (chargesPercent / 100) * circumference}
                    transform="rotate(-90 80 80)"
                  />

                  {/* Slice 2: Taxe Foncière (propTaxPercent) */}
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="transparent"
                    stroke="#f59e0b"
                    strokeWidth="15"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference - (propTaxPercent / 100) * circumference}
                    transform={`rotate(${-90 + (chargesPercent / 100) * 360} 80 80)`}
                  />

                  {/* Slice 3: Impôt sur le revenu (incomeTaxPercent) */}
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="transparent"
                    stroke="#6366f1"
                    strokeWidth="15"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference - (incomeTaxPercent / 100) * circumference}
                    transform={`rotate(${-90 + ((chargesPercent + propTaxPercent) / 100) * 360} 80 80)`}
                  />

                  {/* Slice 4: Net-Net Cash (netNetPercent) */}
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="transparent"
                    stroke="#10b981"
                    strokeWidth="15"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference - (netNetPercent / 100) * circumference}
                    transform={`rotate(${-90 + ((chargesPercent + propTaxPercent + incomeTaxPercent) / 100) * 360} 80 80)`}
                  />

                  {/* Text inside donut */}
                  <text
                    x="80"
                    y="78"
                    fontSize="8"
                    fontWeight="bold"
                    textAnchor="middle"
                    fill="#9ca3af"
                  >
                    Net annuel
                  </text>
                  <text
                    x="80"
                    y="93"
                    fontSize="11"
                    fontWeight="bold"
                    textAnchor="middle"
                    fill="#111827"
                  >
                    {Math.round(netNetCash).toLocaleString()} €
                  </text>
                </svg>

                {/* Donut Legend */}
                <div className="donut-legend">
                  <div className="legend-item">
                    <span className="legend-dot legend-dot--net"></span>
                    <span className="legend-label">
                      Revenu Net-Net ({Math.round(netNetPercent)}%) :
                    </span>
                    <span className="legend-amount">
                      {Math.round(netNetCash).toLocaleString()} €
                    </span>
                  </div>
                  <div className="legend-item">
                    <span className="legend-dot legend-dot--charges"></span>
                    <span className="legend-label">Charges ({Math.round(chargesPercent)}%) :</span>
                    <span className="legend-amount">{annualCharges.toLocaleString()} €</span>
                  </div>
                  <div className="legend-item">
                    <span className="legend-dot legend-dot--tax"></span>
                    <span className="legend-label">
                      Taxe Foncière ({Math.round(propTaxPercent)}%) :
                    </span>
                    <span className="legend-amount">{propertyTax.toLocaleString()} €</span>
                  </div>
                  <div className="legend-item">
                    <span className="legend-dot legend-dot--income-tax"></span>
                    <span className="legend-label">
                      Impôt IR ({Math.round(incomeTaxPercent)}%) :
                    </span>
                    <span className="legend-amount">
                      {Math.round(incomeTaxPaid).toLocaleString()} €
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

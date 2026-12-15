// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import L from 'leaflet';
import { buildPropertyPopup, setLocalMarkerIcons } from './propertyMap';

const options = {
  statusLabel: 'Libre',
  statusClass: 'property-badge--success',
  price: '700 €',
  onOpen: vi.fn(),
};

describe('carte des biens', () => {
  it('affiche le nom et l’adresse comme du texte, jamais comme du HTML', () => {
    const name = '<img src=x onerror="alert(1)">';
    const popup = buildPropertyPopup({ name, address: '<b>1 rue X</b>' }, options);

    expect(popup.querySelector('img, b')).toBeNull();
    expect(popup.querySelector('.map-popup-title')?.textContent).toBe(name);
    expect(popup.querySelector('.map-popup-address')?.textContent).toBe('<b>1 rue X</b>');
  });

  it('montre le statut et le loyer, et ouvre la fiche au clic', () => {
    const onOpen = vi.fn();
    const popup = buildPropertyPopup(
      { name: 'T2 Lyon', address: '1 rue X' },
      { ...options, onOpen },
    );

    expect(popup.querySelector('.property-badge--success')?.textContent).toBe('Libre');
    expect(popup.querySelector('.map-popup-price')?.textContent).toBe('700 €/mois');
    popup.querySelector('button')?.click();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('ne charge aucune icône depuis un autre site', () => {
    setLocalMarkerIcons();
    const { iconUrl, iconRetinaUrl, shadowUrl } = L.Icon.Default.prototype.options;
    for (const url of [iconUrl, iconRetinaUrl, shadowUrl]) {
      expect(url).toBeTruthy();
      expect(url).not.toMatch(/^https?:/);
    }
  });
});

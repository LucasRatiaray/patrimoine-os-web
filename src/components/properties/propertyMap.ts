import L from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import type { Property } from '../../types/property';

/** Icônes servies par le site : Leaflet ne trouve pas les siennes après le build Vite. */
export function setLocalMarkerIcons(): void {
  delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconUrl: markerIcon,
    iconRetinaUrl: markerIcon2x,
    shadowUrl: markerShadow,
  });
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text = '',
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

interface PopupOptions {
  statusLabel: string;
  statusClass: string;
  price: string;
  onOpen: () => void;
}

/**
 * Infobulle d'un bien. Construite avec le DOM et non avec une chaîne HTML : le
 * nom et l'adresse sont saisis librement et ne doivent jamais être interprétés.
 */
export function buildPropertyPopup(
  property: Pick<Property, 'name' | 'address'>,
  { statusLabel, statusClass, price, onOpen }: PopupOptions,
): HTMLElement {
  const details = element('div', 'map-popup-details');
  details.append(
    element('span', `map-popup-badge ${statusClass}`, statusLabel),
    element('span', 'map-popup-price', `${price}/mois`),
  );

  const button = element('button', 'map-popup-btn', 'Voir la fiche');
  button.type = 'button';
  button.addEventListener('click', onOpen);

  const card = element('div', 'map-popup-card');
  card.append(
    element('h4', 'map-popup-title', property.name),
    element('p', 'map-popup-address', property.address),
    details,
    button,
  );
  return card;
}

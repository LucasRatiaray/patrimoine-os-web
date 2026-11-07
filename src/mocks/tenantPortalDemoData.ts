/**
 * Données de démonstration du PORTAIL LOCATAIRE (tableau de bord locataire,
 * quittances, chat, incidents, candidatures). Ces écrans ne sont pas encore
 * reliés à l'API : les écrans propriétaire, eux, n'utilisent plus ces données.
 */
import type { Property } from '../types/property';
import type { RentPayment, RentReminder } from '../types/rent';
import type { Tenant } from '../types/tenant';

export const MOCK_PROPERTIES: Property[] = [
  {
    id: 'prop-1',
    name: 'Appartement T3 centre-ville',
    address: '24 Rue de la République, 75011 Paris',
    status: 'libre',
    monthlyRent: 1250,
    charges: 120,
    deposit: 1250,
    dpe: 'C (124 kWh/m².an)',
    addedDate: '2026-01-15T08:00:00.000Z',
    description:
      "Très bel appartement de 3 pièces situé au calme d'une cour intérieure dans le 11ème arrondissement. Séjour lumineux, deux chambres confortables, cuisine équipée et salle d'eau moderne.",
    imageUrl:
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80',
    photos: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80',
    ],
    documents: [
      {
        id: 'doc-1-1',
        name: 'Diagnostic_DPE_Republic.pdf',
        size: '1.2 MB',
        addedDate: '2026-01-16',
      },
      { id: 'doc-1-2', name: 'Reglement_Copropriete.pdf', size: '4.8 MB', addedDate: '2026-01-16' },
      {
        id: 'doc-1-3',
        name: 'Plan_Appartement_Republic.pdf',
        size: '850 KB',
        addedDate: '2026-01-15',
      },
    ],
    history: [
      {
        id: 'hist-1-1',
        date: '2026-01-20',
        type: 'repair',
        title: 'Remplacement de la serrure',
        description:
          'Changement du barillet suite à clé cassée dans la serrure. Effectué par Serrurier Paris 11.',
      },
      {
        id: 'hist-1-2',
        date: '2026-01-15',
        type: 'tenant',
        title: 'Mise en location',
        description:
          "Publication de l'annonce et début des visites pour l'appartement après rénovation.",
      },
      {
        id: 'hist-1-3',
        date: '2025-12-10',
        type: 'repair',
        title: "Rénovation de la salle d'eau",
        description: "Remplacement de la douche, pose de faïence neuve et installation d'une VMC.",
      },
    ],
    comparisons: [
      {
        id: 'comp-1-1',
        title: "Rénovation de la salle d'eau",
        category: 'Salle de bain',
        beforeUrl:
          'https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=800&q=80',
        afterUrl:
          'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80',
        date: '2025-12-10',
      },
      {
        id: 'comp-1-2',
        title: 'Modernisation de la cuisine',
        category: 'Cuisine',
        beforeUrl:
          'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=800&q=80',
        afterUrl:
          'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80',
        date: '2025-11-05',
      },
    ],
  },
  {
    id: 'prop-2',
    name: 'Studio meublé proche campus',
    address: '8 Avenue Victor Hugo, 69006 Lyon',
    status: 'occupé',
    monthlyRent: 580,
    charges: 50,
    deposit: 1160,
    dpe: 'D (185 kWh/m².an)',
    addedDate: '2025-09-10T10:30:00.000Z',
    description:
      'Studio idéal pour étudiant, entièrement équipé et meublé avec goût. Situé à deux pas du campus et des commerces. Chauffage collectif inclus dans les charges.',
    tenantName: 'Alice Martin',
    leaseStart: '2025-09-15',
    leaseDuration: '1 an (renouvelable)',
    imageUrl:
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80',
    photos: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80',
    ],
    documents: [
      { id: 'doc-2-1', name: 'Contrat_Bail_Martin.pdf', size: '2.1 MB', addedDate: '2025-09-15' },
      {
        id: 'doc-2-2',
        name: 'Etat_des_lieux_Entree_Martin.pdf',
        size: '3.4 MB',
        addedDate: '2025-09-15',
      },
      {
        id: 'doc-2-3',
        name: 'Attestation_Assurance_Martin.pdf',
        size: '420 KB',
        addedDate: '2025-09-15',
      },
    ],
    history: [
      {
        id: 'hist-2-1',
        date: '2025-09-15',
        type: 'tenant',
        title: 'Entrée dans les lieux (Alice Martin)',
        description:
          'Signature du bail meublé de 1 an renouvelable et remise des clés après état des lieux.',
      },
      {
        id: 'hist-2-2',
        date: '2025-07-20',
        type: 'repair',
        title: 'Peinture et rafraîchissement',
        description: 'Mise en peinture blanche des murs et nettoyage complet de la kitchenette.',
      },
      {
        id: 'hist-2-3',
        date: '2025-06-30',
        type: 'tenant',
        title: 'Départ du locataire précédent',
        description: 'Départ de Thomas Bernard, état des lieux de sortie sans anomalies.',
      },
    ],
    comparisons: [
      {
        id: 'comp-2-1',
        title: 'Peinture salon & kitchenette',
        category: 'Salon',
        beforeUrl:
          'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
        afterUrl:
          'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
        date: '2025-07-20',
      },
    ],
  },
  {
    id: 'prop-3',
    name: 'Local commercial Grand Boulevard',
    address: '15 Avenue Montaigne, 75008 Paris',
    status: 'travaux',
    monthlyRent: 3200,
    charges: 280,
    deposit: 6400,
    dpe: 'B (82 kWh/m².an)',
    addedDate: '2026-03-01T09:15:00.000Z',
    description:
      'Local commercial avec vitrine sur rue passante. Idéal pour profession libérale ou boutique haut de gamme. Rénovation de la façade et de la climatisation en cours.',
    imageUrl:
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80',
    photos: [
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=800&q=80',
    ],
    documents: [
      {
        id: 'doc-3-1',
        name: 'Bail_Commercial_Montaigne.pdf',
        size: '3.1 MB',
        addedDate: '2026-03-01',
      },
      { id: 'doc-3-2', name: 'Plan_Technique_Local.pdf', size: '1.8 MB', addedDate: '2026-03-01' },
    ],
    history: [
      {
        id: 'hist-3-1',
        date: '2026-03-10',
        type: 'repair',
        title: 'Ravalement de façade en cours',
        description:
          'Travaux votés en assemblée générale de copropriété pour la réfection de la façade.',
      },
      {
        id: 'hist-3-2',
        date: '2026-03-01',
        type: 'incident',
        title: 'Panne de climatisation résolue',
        description:
          "Remplacement du compresseur externe par l'entreprise ClimaFroid. Coût pris en charge par le bailleur.",
      },
      {
        id: 'hist-3-3',
        date: '2026-02-15',
        type: 'repair',
        title: 'Rénovation électrique',
        description:
          'Mise aux normes du tableau électrique général et installation de luminaires LED.',
      },
    ],
  },
  {
    id: 'prop-4',
    name: 'Maison individuelle avec jardin',
    address: '4 Chemin des Lilas, 13008 Marseille',
    status: 'occupé',
    monthlyRent: 1450,
    charges: 80,
    deposit: 1450,
    dpe: 'C (142 kWh/m².an)',
    addedDate: '2025-11-20T14:00:00.000Z',
    description:
      'Maison de plain-pied avec grand jardin arboré dans un quartier résidentiel très calme. 3 chambres, cuisine ouverte sur grand séjour, garage fermé et buanderie.',
    tenantName: 'Jean Valjean',
    leaseStart: '2025-12-01',
    leaseDuration: '3 ans (vide)',
  },
  {
    id: 'prop-5',
    name: 'Appartement T2 calme',
    address: '22 Cours Mirabeau, 13100 Aix-en-Provence',
    status: 'libre',
    monthlyRent: 720,
    charges: 60,
    deposit: 720,
    dpe: 'E (240 kWh/m².an)',
    addedDate: '2026-02-18T11:22:00.000Z',
    description:
      'T2 entièrement rénové, grand séjour avec poutres apparentes et hauteur sous plafond importante. Chambre séparée avec placard intégré, cuisine semi-équipée.',
  },
  {
    id: 'prop-6',
    name: 'Duplex de standing vue port',
    address: '8 Rue de la Paix, 06000 Nice',
    status: 'occupé',
    monthlyRent: 2100,
    charges: 180,
    deposit: 2100,
    dpe: 'B (90 kWh/m².an)',
    addedDate: '2025-07-05T16:45:00.000Z',
    description:
      'Duplex exceptionnel au dernier étage avec terrasse de 25m² offrant une vue panoramique sur le port. Prestations de standing, climatisation réversible, box fermé.',
    tenantName: 'Marc Lefebvre',
    leaseStart: '2025-08-01',
    leaseDuration: '3 ans (vide)',
  },
  {
    id: 'prop-7',
    name: 'Studio lumineux sous les toits',
    address: '14 Rue des Bahutiers, 33000 Bordeaux',
    status: 'libre',
    monthlyRent: 650,
    charges: 45,
    deposit: 650,
    dpe: 'D (198 kWh/m².an)',
    addedDate: '2026-04-12T10:00:00.000Z',
    description:
      "Charmant studio au 4ème et dernier étage, poutres apparentes, velux offrant une excellente luminosité. Cuisine équipée neuve, salle d'eau avec WC suspendus.",
  },
  {
    id: 'prop-8',
    name: 'Appartement T4 rénové',
    address: '3 Rue Saint-Hélier, 35000 Rennes',
    status: 'travaux',
    monthlyRent: 1100,
    charges: 95,
    deposit: 1100,
    dpe: 'C (112 kWh/m².an)',
    addedDate: '2026-05-01T08:30:00.000Z',
    description:
      "Grand appartement familial comprenant un salon double, 3 chambres, cuisine dînatoire séparée et loggia. Travaux de peinture et d'isolation thermique en cours.",
  },
  {
    id: 'prop-9',
    name: "Bureaux modernes d'affaires",
    address: '10 Place Rihour, 59000 Lille',
    status: 'occupé',
    monthlyRent: 4500,
    charges: 350,
    deposit: 9000,
    dpe: 'A (45 kWh/m².an)',
    addedDate: '2025-05-15T09:00:00.000Z',
    description:
      "Plateau de bureaux cloisonnés au sein d'un immeuble de standing avec gardien. Idéalement situé au centre de Lille, câblage RJ45 complet, fibre optique et salle de réunion.",
    tenantName: 'Société Innova',
    leaseStart: '2025-06-01',
    leaseDuration: '9 ans (commercial)',
  },
  {
    id: 'prop-10',
    name: 'Appartement T2 cosy',
    address: '12 Rue des Hallebardes, 67000 Strasbourg',
    status: 'occupé',
    monthlyRent: 680,
    charges: 55,
    deposit: 680,
    dpe: 'D (176 kWh/m².an)',
    addedDate: '2025-12-01T15:20:00.000Z',
    description:
      "Appartement chaleureux au sein d'un immeuble à colombages. Grand salon, kitchenette équipée, chambre avec literie neuve et salle de bain fonctionnelle.",
    tenantName: 'Sophie Moreau',
    leaseStart: '2025-12-15',
    leaseDuration: '1 an (meublé)',
  },
  {
    id: 'prop-11',
    name: 'Maison de ville contemporaine',
    address: '18 Place de la Comédie, 34000 Montpellier',
    status: 'libre',
    monthlyRent: 1650,
    charges: 90,
    deposit: 1650,
    dpe: 'B (78 kWh/m².an)',
    addedDate: '2026-02-10T14:10:00.000Z',
    description:
      "Maison d'architecte avec patio privé sans vis-à-vis. Grands volumes, séjour cathédrale, cuisine haut de gamme et 3 suites parentales. Prestations d'exception.",
  },
  {
    id: 'prop-12',
    name: 'Loft industriel grand volume',
    address: '5 Grand Rue, 38000 Grenoble',
    status: 'occupé',
    monthlyRent: 1800,
    charges: 110,
    deposit: 1800,
    dpe: 'D (210 kWh/m².an)',
    addedDate: '2025-10-15T11:00:00.000Z',
    description:
      "Ancien atelier réhabilité en loft spacieux. Verrière d'époque offrant une luminosité exceptionnelle, cuisine américaine avec îlot central, mezzanine et climatisation.",
    tenantName: 'Pierre Durand',
    leaseStart: '2025-11-01',
    leaseDuration: '3 ans (vide)',
  },
];

const COORDINATES_BY_CITY: Record<string, { lat: number; lng: number }> = {
  paris: { lat: 48.8566, lng: 2.3522 },
  lyon: { lat: 45.764, lng: 4.8357 },
  marseille: { lat: 43.2965, lng: 5.3698 },
  'aix-en-provence': { lat: 43.5297, lng: 5.4474 },
  nice: { lat: 43.7102, lng: 7.262 },
  bordeaux: { lat: 44.8378, lng: -0.5792 },
  rennes: { lat: 48.1173, lng: -1.6778 },
  lille: { lat: 50.6292, lng: 3.0573 },
  strasbourg: { lat: 48.5734, lng: 7.7521 },
  montpellier: { lat: 43.6108, lng: 3.8767 },
  grenoble: { lat: 45.1885, lng: 5.7245 },
};

// Assign coordinates dynamically to mock properties
MOCK_PROPERTIES.forEach((prop) => {
  if (!prop.coordinates) {
    const addr = prop.address.toLowerCase();
    const city = Object.keys(COORDINATES_BY_CITY).find((c) => addr.includes(c));
    if (city) {
      const offsetLat = (Math.random() - 0.5) * 0.015;
      const offsetLng = (Math.random() - 0.5) * 0.015;
      prop.coordinates = {
        lat: COORDINATES_BY_CITY[city].lat + offsetLat,
        lng: COORDINATES_BY_CITY[city].lng + offsetLng,
      };
    } else {
      prop.coordinates = {
        lat: 48.8566 + (Math.random() - 0.5) * 0.02,
        lng: 2.3522 + (Math.random() - 0.5) * 0.02,
      };
    }
  }
});

export const MOCK_TENANTS: Tenant[] = [
  {
    id: 'tenant-1',
    firstName: 'Alice',
    lastName: 'Martin',
    email: 'alice.martin@email.com',
    phone: '06 12 34 56 78',
    status: 'active',
    activeLease: {
      propertyId: 'prop-2',
      propertyName: 'Studio meublé proche campus',
      propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
      monthlyRent: 580,
      charges: 50,
      leaseStart: '2025-09-15',
      leaseDuration: '1 an (renouvelable)',
    },
    previousLeases: [],
  },
  {
    id: 'tenant-2',
    firstName: 'Jean',
    lastName: 'Valjean',
    email: 'jean.valjean@email.com',
    phone: '06 98 76 54 32',
    status: 'active',
    activeLease: {
      propertyId: 'prop-4',
      propertyName: 'Maison individuelle avec jardin',
      propertyAddress: '4 Chemin des Lilas, 13008 Marseille',
      monthlyRent: 1450,
      charges: 80,
      leaseStart: '2025-12-01',
      leaseDuration: '3 ans (vide)',
    },
    previousLeases: [
      {
        propertyId: 'prop-1',
        propertyName: 'Appartement T3 centre-ville',
        leaseStart: '2024-01-01',
        leaseEnd: '2025-11-30',
      },
    ],
  },
  {
    id: 'tenant-3',
    firstName: 'Marc',
    lastName: 'Lefebvre',
    email: 'marc.lefebvre@email.com',
    phone: '07 23 45 67 89',
    status: 'active',
    activeLease: {
      propertyId: 'prop-6',
      propertyName: 'Duplex de standing vue port',
      propertyAddress: '8 Rue de la Paix, 06000 Nice',
      monthlyRent: 2100,
      charges: 180,
      leaseStart: '2025-08-01',
      leaseDuration: '3 ans (vide)',
    },
    previousLeases: [],
  },
  {
    id: 'tenant-4',
    firstName: 'Sophie',
    lastName: 'Moreau',
    email: 'sophie.moreau@email.com',
    phone: '06 87 65 43 21',
    status: 'active',
    activeLease: {
      propertyId: 'prop-10',
      propertyName: 'Appartement T2 cosy',
      propertyAddress: '12 Rue des Hallebardes, 67000 Strasbourg',
      monthlyRent: 680,
      charges: 55,
      leaseStart: '2025-12-15',
      leaseDuration: '1 an (meublé)',
    },
    previousLeases: [],
  },
  {
    id: 'tenant-5',
    firstName: 'Pierre',
    lastName: 'Durand',
    email: 'pierre.durand@email.com',
    phone: '06 54 32 10 98',
    status: 'active',
    activeLease: {
      propertyId: 'prop-12',
      propertyName: 'Loft industriel grand volume',
      propertyAddress: '5 Grand Rue, 38000 Grenoble',
      monthlyRent: 1800,
      charges: 110,
      leaseStart: '2025-11-01',
      leaseDuration: '3 ans (vide)',
    },
    previousLeases: [],
  },
  {
    id: 'tenant-6',
    firstName: 'Marie',
    lastName: 'Dubois',
    email: 'marie.dubois@email.com',
    phone: '07 99 88 77 66',
    status: 'inactive',
    previousLeases: [
      {
        propertyId: 'prop-5',
        propertyName: 'Appartement T2 calme',
        leaseStart: '2023-05-01',
        leaseEnd: '2025-05-01',
      },
    ],
  },
];

export const MOCK_RENTS: RentPayment[] = [
  // Juin 2026
  {
    id: 'rent-juin-1',
    tenantId: 'tenant-1',
    tenantName: 'Alice Martin',
    propertyId: 'prop-2',
    propertyName: 'Studio meublé proche campus',
    propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
    amount: 630,
    dueDate: '2026-06-05',
    status: 'payé',
    period: 'Juin 2026',
    paymentDate: '2026-06-04',
  },
  {
    id: 'rent-juin-2',
    tenantId: 'tenant-2',
    tenantName: 'Jean Valjean',
    propertyId: 'prop-4',
    propertyName: 'Maison individuelle avec jardin',
    propertyAddress: '4 Chemin des Lilas, 13008 Marseille',
    amount: 1530,
    dueDate: '2026-06-05',
    status: 'en retard',
    period: 'Juin 2026',
  },
  {
    id: 'rent-juin-3',
    tenantId: 'tenant-3',
    tenantName: 'Marc Lefebvre',
    propertyId: 'prop-6',
    propertyName: 'Duplex de standing vue port',
    propertyAddress: '8 Rue de la Paix, 06000 Nice',
    amount: 2280,
    dueDate: '2026-06-05',
    status: 'impayé',
    period: 'Juin 2026',
  },
  {
    id: 'rent-juin-4',
    tenantId: 'tenant-4',
    tenantName: 'Sophie Moreau',
    propertyId: 'prop-10',
    propertyName: 'Appartement T2 cosy',
    propertyAddress: '12 Rue des Hallebardes, 67000 Strasbourg',
    amount: 735,
    dueDate: '2026-06-05',
    status: 'en retard',
    period: 'Juin 2026',
  },
  {
    id: 'rent-juin-5',
    tenantId: 'tenant-5',
    tenantName: 'Pierre Durand',
    propertyId: 'prop-12',
    propertyName: 'Loft industriel grand volume',
    propertyAddress: '5 Grand Rue, 38000 Grenoble',
    amount: 1910,
    dueDate: '2026-06-05',
    status: 'en retard',
    period: 'Juin 2026',
  },

  // Mai 2026
  {
    id: 'rent-mai-1',
    tenantId: 'tenant-1',
    tenantName: 'Alice Martin',
    propertyId: 'prop-2',
    propertyName: 'Studio meublé proche campus',
    propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
    amount: 630,
    dueDate: '2026-05-05',
    status: 'payé',
    period: 'Mai 2026',
    paymentDate: '2026-05-05',
  },
  {
    id: 'rent-mai-2',
    tenantId: 'tenant-2',
    tenantName: 'Jean Valjean',
    propertyId: 'prop-4',
    propertyName: 'Maison individuelle avec jardin',
    propertyAddress: '4 Chemin des Lilas, 13008 Marseille',
    amount: 1530,
    dueDate: '2026-05-05',
    status: 'payé',
    period: 'Mai 2026',
    paymentDate: '2026-05-03',
  },
  {
    id: 'rent-mai-3',
    tenantId: 'tenant-3',
    tenantName: 'Marc Lefebvre',
    propertyId: 'prop-6',
    propertyName: 'Duplex de standing vue port',
    propertyAddress: '8 Rue de la Paix, 06000 Nice',
    amount: 2280,
    dueDate: '2026-05-05',
    status: 'impayé',
    period: 'Mai 2026',
  },
  {
    id: 'rent-mai-4',
    tenantId: 'tenant-4',
    tenantName: 'Sophie Moreau',
    propertyId: 'prop-10',
    propertyName: 'Appartement T2 cosy',
    propertyAddress: '12 Rue des Hallebardes, 67000 Strasbourg',
    amount: 735,
    dueDate: '2026-05-05',
    status: 'payé',
    period: 'Mai 2026',
    paymentDate: '2026-05-05',
  },
  {
    id: 'rent-mai-5',
    tenantId: 'tenant-5',
    tenantName: 'Pierre Durand',
    propertyId: 'prop-12',
    propertyName: 'Loft industriel grand volume',
    propertyAddress: '5 Grand Rue, 38000 Grenoble',
    amount: 1910,
    dueDate: '2026-05-05',
    status: 'payé',
    period: 'Mai 2026',
    paymentDate: '2026-05-04',
  },

  // Avril 2026
  {
    id: 'rent-avril-1',
    tenantId: 'tenant-1',
    tenantName: 'Alice Martin',
    propertyId: 'prop-2',
    propertyName: 'Studio meublé proche campus',
    propertyAddress: '8 Avenue Victor Hugo, 69006 Lyon',
    amount: 630,
    dueDate: '2026-04-05',
    status: 'payé',
    period: 'Avril 2026',
    paymentDate: '2026-04-05',
  },
  {
    id: 'rent-avril-2',
    tenantId: 'tenant-2',
    tenantName: 'Jean Valjean',
    propertyId: 'prop-4',
    propertyName: 'Maison individuelle avec jardin',
    propertyAddress: '4 Chemin des Lilas, 13008 Marseille',
    amount: 1530,
    dueDate: '2026-04-05',
    status: 'payé',
    period: 'Avril 2026',
    paymentDate: '2026-04-05',
  },
  {
    id: 'rent-avril-3',
    tenantId: 'tenant-3',
    tenantName: 'Marc Lefebvre',
    propertyId: 'prop-6',
    propertyName: 'Duplex de standing vue port',
    propertyAddress: '8 Rue de la Paix, 06000 Nice',
    amount: 2280,
    dueDate: '2026-04-05',
    status: 'payé',
    period: 'Avril 2026',
    paymentDate: '2026-04-06',
  },
];

export const MOCK_REMINDERS: RentReminder[] = [
  {
    id: 'reminder-1',
    rentId: 'rent-juin-2', // Alice Martin, en retard
    type: 'simple',
    date: '2026-06-10',
    status: 'reçu',
  },
  {
    id: 'reminder-2',
    rentId: 'rent-mai-2', // Alice Martin, impayé
    type: 'simple',
    date: '2026-05-10',
    status: 'reçu',
  },
  {
    id: 'reminder-3',
    rentId: 'rent-mai-2', // Alice Martin, impayé
    type: 'mise_en_demeure',
    date: '2026-05-20',
    status: 'envoyé',
  },
];

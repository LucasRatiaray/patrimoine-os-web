import type { Incident, IncidentStatus } from '../types/incident';

export const MOCK_INCIDENTS: Incident[] = [
  {
    id: 'inc-1',
    tenantId: 'tenant-1',
    tenantName: 'Alice Martin',
    propertyId: 'prop-2',
    propertyName: 'Studio meublé proche campus',
    title: "Fuite d'eau sous l'évier de la cuisine",
    category: 'plomberie',
    urgency: 'haute',
    description:
      "Une fuite d'eau importante s'est déclarée au niveau du siphon sous l'évier de la cuisine. Le meuble bas est imbibé d'eau et nous avons dû couper le robinet d'arrêt.",
    status: 'en_cours',
    createdAt: '2026-06-15T08:30:00Z',
    attachments: [
      {
        id: 'att-1',
        name: 'fuite_evier_1.jpg',
        url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=400',
        size: '1.2 MB',
      },
    ],
    timeline: [
      {
        id: 'evt-1',
        date: '15/06/2026',
        status: 'nouveau',
        comment: 'Incident signalé par le locataire.',
        updatedBy: 'Alice Martin',
      },
      {
        id: 'evt-2',
        date: '16/06/2026',
        status: 'en_cours',
        comment: 'Plombier contacté (Plomberie Express). Passage prévu pour le diagnostic.',
        updatedBy: 'Jean Dupont',
      },
    ],
  },
  {
    id: 'inc-2',
    tenantId: 'tenant-2',
    tenantName: 'Jean Valjean',
    propertyId: 'prop-4',
    propertyName: 'Maison individuelle avec jardin',
    title: "Serrure de la porte d'entrée bloquée",
    category: 'serrurerie',
    urgency: 'moyenne',
    description:
      "La clé tourne difficilement dans le barillet de la porte principale. Nous avons peur de casser la clé à l'intérieur de la serrure.",
    status: 'résolu',
    createdAt: '2026-05-10T14:15:00Z',
    attachments: [],
    timeline: [
      {
        id: 'evt-3',
        date: '10/05/2026',
        status: 'nouveau',
        comment: 'Incident signalé par le locataire.',
        updatedBy: 'Jean Valjean',
      },
      {
        id: 'evt-4',
        date: '12/05/2026',
        status: 'résolu',
        comment: 'Remplacement du cylindre effectué par le serrurier.',
        updatedBy: 'Jean Dupont',
      },
    ],
  },
];

export function fetchIncidents(): Promise<Incident[]> {
  return Promise.resolve([...MOCK_INCIDENTS]);
}

export function createIncident(
  incidentData: Omit<Incident, 'id' | 'createdAt' | 'timeline'>,
): Promise<Incident> {
  const newIncident: Incident = {
    ...incidentData,
    id: `inc-${Date.now()}`,
    createdAt: new Date().toISOString(),
    timeline: [
      {
        id: `evt-${Date.now()}`,
        date: new Date().toLocaleDateString('fr-FR'),
        status: incidentData.status,
        comment: "Signalement initial de l'incident.",
        updatedBy: incidentData.tenantName,
      },
    ],
  };

  MOCK_INCIDENTS.unshift(newIncident);
  return Promise.resolve(newIncident);
}

export function updateIncidentStatus(
  incidentId: string,
  status: IncidentStatus,
  comment: string,
  updatedBy: string,
): Promise<Incident | null> {
  const incident = MOCK_INCIDENTS.find((inc) => inc.id === incidentId);
  if (!incident) return Promise.resolve(null);

  incident.status = status;
  incident.timeline.push({
    id: `evt-${Date.now()}`,
    date: new Date().toLocaleDateString('fr-FR'),
    status,
    comment,
    updatedBy,
  });

  return Promise.resolve({ ...incident });
}

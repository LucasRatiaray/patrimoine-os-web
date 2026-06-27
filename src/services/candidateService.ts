import type { CandidateApplication, CandidateStatus } from '../types/candidate';

const DEFAULT_APPLICATIONS: CandidateApplication[] = [
  {
    id: 'cand-1',
    tenantId: 'tenant-3', // Marc Lefebvre
    tenantName: 'Marc Lefebvre',
    tenantEmail: 'marc.lefebvre@email.com',
    propertyId: 'prop-1',
    propertyName: 'Appartement T3 centre-ville',
    monthlyIncome: 3500,
    occupation: 'Ingénieur Logiciel',
    status: 'pending',
    submittedAt: '2026-06-20T10:00:00Z',
    comment: 'Dossier complet. Je suis très intéressé par cet appartement proche de mon travail.',
    documents: [
      {
        id: 'doc-cand-1-1',
        category: 'identity',
        name: 'CNI_MarcLefebvre.pdf',
        size: '1.4 MB',
        uploadedAt: '2026-06-20T09:45:00Z',
      },
      {
        id: 'doc-cand-1-2',
        category: 'residence',
        name: 'Facture_EDF_MarcLefebvre.pdf',
        size: '850 KB',
        uploadedAt: '2026-06-20T09:47:00Z',
      },
      {
        id: 'doc-cand-1-3',
        category: 'professional',
        name: 'Contrat_Travail_MarcLefebvre.pdf',
        size: '2.1 MB',
        uploadedAt: '2026-06-20T09:50:00Z',
      },
      {
        id: 'doc-cand-1-4',
        category: 'tax',
        name: 'Avis_Imposition_2025.pdf',
        size: '1.8 MB',
        uploadedAt: '2026-06-20T09:55:00Z',
      },
    ],
  },
];

const LOCAL_STORAGE_KEY = 'patrimoineos_candidate_applications';

const loadApplicationsFromStorage = (): CandidateApplication[] => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const stored = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error('Failed to parse candidate applications', e);
      }
    }
  }
  return JSON.parse(JSON.stringify(DEFAULT_APPLICATIONS));
};

export const MOCK_APPLICATIONS: CandidateApplication[] = loadApplicationsFromStorage();

export const saveApplications = () => {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(MOCK_APPLICATIONS));
  }
};

export function resetMockApplications() {
  MOCK_APPLICATIONS.length = 0;
  MOCK_APPLICATIONS.push(...JSON.parse(JSON.stringify(DEFAULT_APPLICATIONS)));
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
  }
}

export function fetchApplications(): Promise<CandidateApplication[]> {
  return Promise.resolve([...MOCK_APPLICATIONS]);
}

export function submitApplication(
  appData: Omit<CandidateApplication, 'id' | 'status' | 'submittedAt'>,
): Promise<CandidateApplication> {
  const newApp: CandidateApplication = {
    ...appData,
    id: `cand-${Date.now()}`,
    status: 'pending',
    submittedAt: new Date().toISOString(),
  };
  MOCK_APPLICATIONS.push(newApp);
  saveApplications();
  return Promise.resolve(newApp);
}

export function updateApplicationStatus(
  applicationId: string,
  status: CandidateStatus,
): Promise<CandidateApplication | null> {
  const app = MOCK_APPLICATIONS.find((a) => a.id === applicationId);
  if (!app) return Promise.resolve(null);

  app.status = status;
  saveApplications();
  return Promise.resolve({ ...app });
}

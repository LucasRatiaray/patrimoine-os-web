export interface CandidateDocument {
  id: string;
  category: 'identity' | 'residence' | 'professional' | 'tax';
  name: string;
  size: string;
  uploadedAt: string;
}

export type CandidateStatus = 'pending' | 'accepted' | 'rejected';

export interface CandidateApplication {
  id: string;
  tenantId: string;
  tenantName: string;
  tenantEmail: string;
  propertyId: string;
  propertyName: string;
  monthlyIncome: number;
  occupation: string;
  status: CandidateStatus;
  documents: CandidateDocument[];
  submittedAt: string;
  comment?: string;
}

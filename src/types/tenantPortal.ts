export interface PortalProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface PortalLease {
  leaseId: string;
  propertyId: string;
  propertyName: string;
  propertyAddress: string;
  monthlyRent: number;
  charges: number;
  deposit: number;
  leaseStart: string;
  leaseEnd?: string;
  leaseDuration: string;
  status: 'active' | 'ended';
  terminatedAt?: string;
  /** Bailleur, imprimé sur les quittances */
  ownerName: string;
  ownerEmail: string;
}

export interface PortalOverview {
  /** Faux tant qu'aucun propriétaire n'a créé de fiche à l'e-mail du compte */
  linked: boolean;
  profile: PortalProfile;
  /** Baux en cours d'abord */
  leases: PortalLease[];
}

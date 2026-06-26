export interface TenantLease {
  propertyId: string;
  propertyName: string;
  propertyAddress: string;
  monthlyRent: number;
  charges: number;
  leaseStart: string;
  leaseDuration: string;
  leaseEnd?: string;
  securityDeposit?: number;
}

export interface PreviousLease {
  propertyId: string;
  propertyName: string;
  leaseStart: string;
  leaseEnd: string;
}

export interface Tenant {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
  activeLease?: TenantLease;
  previousLeases?: PreviousLease[];
}

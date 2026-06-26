import { apiClient } from './apiClient';
import { MOCK_PROPERTIES } from './propertyService';
import { MOCK_TENANTS } from './tenantService';

export interface CreateLeaseInput {
  propertyId: string;
  tenantId: string;
  monthlyRent: number;
  charges: number;
  deposit: number;
  leaseStart: string;
  leaseEnd?: string;
  leaseDuration: string;
}

export async function createLease(input: CreateLeaseInput): Promise<{ success: boolean }> {
  try {
    const response = await apiClient.post<{ success: boolean }>('/leases', input);
    return response.data;
  } catch {
    // Fallback: update local mock data
    const property = MOCK_PROPERTIES.find((p) => p.id === input.propertyId);
    const tenant = MOCK_TENANTS.find((t) => t.id === input.tenantId);

    if (!property) throw new Error('Bien non trouvé');
    if (!tenant) throw new Error('Locataire non trouvé');

    // Update property state
    property.status = 'occupé';
    property.tenantName = `${tenant.firstName} ${tenant.lastName}`;
    property.leaseStart = input.leaseStart;
    property.leaseDuration = input.leaseDuration;
    property.monthlyRent = input.monthlyRent;
    property.charges = input.charges;
    property.deposit = input.deposit;

    // Add event to property history log
    if (!property.history) {
      property.history = [];
    }
    property.history.unshift({
      id: `hist-lease-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      type: 'tenant',
      title: 'Signature du bail de location',
      description: `Nouveau bail actif pour ${tenant.firstName} ${tenant.lastName}. Début le ${input.leaseStart}. Loyer: ${input.monthlyRent}€/mois.`,
    });

    // Update tenant active lease details
    tenant.status = 'active';
    tenant.activeLease = {
      propertyId: property.id,
      propertyName: property.name,
      propertyAddress: property.address,
      monthlyRent: input.monthlyRent,
      charges: input.charges,
      leaseStart: input.leaseStart,
      leaseDuration: input.leaseDuration,
      leaseEnd: input.leaseEnd,
      securityDeposit: input.deposit,
    };

    // Simulate network latency
    await new Promise((resolve) => setTimeout(resolve, 300));

    return { success: true };
  }
}

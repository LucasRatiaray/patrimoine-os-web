export interface AdminOverview {
  users: {
    total: number;
    owners: number;
    tenants: number;
    admins: number;
    newLast30Days: number;
    activeLast30Days: number;
    verifiedRate: number;
    twoFactorRate: number;
    suspended: number;
    locked: number;
  };
  signups: { month: string; label: string; owners: number; tenants: number }[];
  activity: {
    properties: number;
    vacantProperties: number;
    occupiedProperties: number;
    propertiesUnderWorks: number;
    listedProperties: number;
    activeLeases: number;
    rentsCollectedThisMonth: number;
    overdueRents: number;
    overdueAmount: number;
    openIncidents: number;
    pendingApplications: number;
  };
  system: {
    database: 'up' | 'down';
    databaseLatencyMs: number | null;
    uptimeSeconds: number;
    nodeVersion: string;
    memoryRssMb: number;
    environment: string;
    checkedAt: string;
  };
}

export type AdminUserRole = 'admin' | 'owner' | 'tenant';
export type AdminUserStatus = 'active' | 'suspended' | 'blocked';

export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: AdminUserRole;
  status: AdminUserStatus;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  googleLinked: boolean;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export type AdminRoleFilter = 'all' | AdminUserRole;
export type AdminStatusFilter = 'all' | 'active' | 'suspended' | 'locked' | 'unverified';

export interface AdminUserQuery {
  search?: string;
  role?: AdminRoleFilter;
  status?: AdminStatusFilter;
  page?: number;
  pageSize?: number;
}

export interface AdminUserPage {
  items: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
}

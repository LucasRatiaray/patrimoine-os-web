export type UserRole = 'OWNER' | 'TENANT' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING';

export interface AccountSettings {
  language: string;
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
  theme: 'light' | 'dark';
}

export interface PropertyOwnerProfile {
  companyName?: string;
  siret?: string;
  billingAddress?: string;
  iban?: string;
}

export interface TenantProfile {
  dateOfBirth?: string;
  placeOfBirth?: string;
  nationality?: string;
  occupation?: string;
  monthlyIncome?: number;
  employerName?: string;
}

export interface AdminProfile {
  isSuperAdmin: boolean;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role: UserRole;
  status: UserStatus;
  isEmailVerified: boolean;
  twoFactorEnabled?: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  settings?: AccountSettings;
  ownerProfile?: PropertyOwnerProfile;
  tenantProfile?: TenantProfile;
  adminProfile?: AdminProfile;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface ApiError {
  status: number;
  message: string;
  details?: Record<string, unknown>;
}

// =====================================================================
// Dashboard types — Owner view
// =====================================================================

export interface OwnerKpis {
  /** Percentage 0–100 */
  occupancyRate: number;
  /** Total rent collected this month in € */
  totalMonthlyRent: number;
  /** Total overdue rent amount in € */
  overdueAmount: number;
  /** Number of tenants with overdue rent */
  overdueCount: number;
  /** Open maintenance/incident tickets */
  openIncidents: number;
  /** Total properties owned */
  totalProperties: number;
  /** Properties currently rented */
  rentedProperties: number;
}

export type AlertSeverity = 'high' | 'medium';

export interface RentAlert {
  id: string;
  tenantName: string;
  propertyAddress: string;
  amount: number;
  daysOverdue: number;
  severity: AlertSeverity;
}

export type ActivityType = 'payment' | 'lease' | 'incident' | 'document';

export interface ActivityItem {
  id: string;
  type: ActivityType;
  description: string;
  /** ISO 8601 string */
  timestamp: string;
  amount?: number;
}

export interface PropertySummary {
  total: number;
  rented: number;
  vacant: number;
  /** Biens en travaux */
  underWorks: number;
}

export interface TopProperty {
  id: string;
  address: string;
  monthlyRent: number;
  occupancyRate: number;
}

export interface OwnerSummary {
  kpis: OwnerKpis;
  alerts: RentAlert[];
  recentActivity: ActivityItem[];
  propertySummary: PropertySummary;
  topProperties: TopProperty[];
}

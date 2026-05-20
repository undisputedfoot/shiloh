export type ReadinessCheckStatus = "PASS" | "WARN" | "FAIL";
export type ReadinessOverallStatus = "ready" | "warning" | "blocked";

export interface ReadinessCheck {
  id: string;
  category: string;
  label: string;
  status: ReadinessCheckStatus;
  message: string;
  recommendation?: string | undefined;
}

export interface ReadinessSummary {
  total: number;
  passed: number;
  warnings: number;
  failed: number;
}

export interface ReadinessMetrics {
  activeUsers: number;
  activeSuperAdmins: number;
  pendingNotifications: number;
  pendingDonations: number;
}

export interface ProductionReadinessReport {
  status: ReadinessOverallStatus;
  generatedAt: string;
  environment: string;
  summary: ReadinessSummary;
  checks: ReadinessCheck[];
  manualChecks: ReadinessCheck[];
  metrics: ReadinessMetrics;
}

export interface HealthStatus {
  status: "ok";
  service: string;
  uptimeSeconds: number;
  timestamp: string;
}

export interface ReadinessStatus extends HealthStatus {
  database: "ok";
}

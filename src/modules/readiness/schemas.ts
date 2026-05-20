const checkStatusValues = ["PASS", "WARN", "FAIL"] as const;
const overallStatusValues = ["ready", "warning", "blocked"] as const;

const readinessCheckSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    category: { type: "string" },
    label: { type: "string" },
    status: { type: "string", enum: checkStatusValues },
    message: { type: "string" },
    recommendation: { type: "string" }
  },
  required: ["id", "category", "label", "status", "message"]
} as const;

export const readinessResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        status: { type: "string", enum: overallStatusValues },
        generatedAt: { type: "string", format: "date-time" },
        environment: { type: "string" },
        summary: {
          type: "object",
          properties: {
            total: { type: "integer" },
            passed: { type: "integer" },
            warnings: { type: "integer" },
            failed: { type: "integer" }
          },
          required: ["total", "passed", "warnings", "failed"]
        },
        checks: {
          type: "array",
          items: readinessCheckSchema
        },
        manualChecks: {
          type: "array",
          items: readinessCheckSchema
        },
        metrics: {
          type: "object",
          properties: {
            activeUsers: { type: "integer" },
            activeSuperAdmins: { type: "integer" },
            pendingNotifications: { type: "integer" },
            pendingDonations: { type: "integer" }
          },
          required: ["activeUsers", "activeSuperAdmins", "pendingNotifications", "pendingDonations"]
        }
      },
      required: ["status", "generatedAt", "environment", "summary", "checks", "manualChecks", "metrics"]
    }
  },
  required: ["data"]
} as const;

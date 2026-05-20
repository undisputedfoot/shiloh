export const healthResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["ok"] },
        service: { type: "string" },
        uptimeSeconds: { type: "number" },
        timestamp: { type: "string", format: "date-time" }
      },
      required: ["status", "service", "uptimeSeconds", "timestamp"]
    }
  },
  required: ["data"]
} as const;

export const readinessResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["ok"] },
        service: { type: "string" },
        uptimeSeconds: { type: "number" },
        timestamp: { type: "string", format: "date-time" },
        database: { type: "string", enum: ["ok"] }
      },
      required: ["status", "service", "uptimeSeconds", "timestamp", "database"]
    }
  },
  required: ["data"]
} as const;

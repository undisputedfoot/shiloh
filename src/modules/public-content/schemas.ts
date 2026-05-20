export const publicSiteResponseSchema = {
  type: "object",
  properties: {
    data: {
      type: "object",
      properties: {
        settings: { type: "object", additionalProperties: true },
        services: { type: "array", items: { type: "object", additionalProperties: true } },
        events: { type: "array", items: { type: "object", additionalProperties: true } },
        sermons: { type: "array", items: { type: "object", additionalProperties: true } },
        testimonials: { type: "array", items: { type: "object", additionalProperties: true } },
        leaders: { type: "array", items: { type: "object", additionalProperties: true } }
      },
      required: ["settings", "services", "events", "sermons", "testimonials", "leaders"]
    }
  },
  required: ["data"]
} as const;

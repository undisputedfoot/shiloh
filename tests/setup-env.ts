process.env.NODE_ENV = "test";
process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? "postgresql://shiloh:shiloh_password@localhost:5432/shiloh_test?schema=public";
process.env.SESSION_SECRET =
  process.env.SESSION_SECRET ?? "test-session-secret-with-at-least-thirty-two-characters";
process.env.SWAGGER_ENABLED = "false";

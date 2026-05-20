import type { FastifyReply } from "fastify";
import { env } from "../../config/env";

export const csrfCookieName = `${env.SESSION_COOKIE_NAME}_csrf`;

const secureCookie = env.NODE_ENV === "production";

export function setAuthCookies(reply: FastifyReply, sessionToken: string, csrfToken: string, expiresAt: Date): void {
  reply.setCookie(env.SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: secureCookie,
    sameSite: "strict",
    path: "/",
    expires: expiresAt
  });

  reply.setCookie(csrfCookieName, csrfToken, {
    httpOnly: false,
    secure: secureCookie,
    sameSite: "strict",
    path: "/",
    expires: expiresAt
  });
}

export function clearAuthCookies(reply: FastifyReply): void {
  reply.clearCookie(env.SESSION_COOKIE_NAME, {
    path: "/"
  });

  reply.clearCookie(csrfCookieName, {
    path: "/"
  });
}

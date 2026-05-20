import type { FastifyReply, FastifyRequest } from "fastify";
import { ApplicationError } from "../../common/errors/application-error";
import { ok } from "../../common/http/api-response";
import { clearAuthCookies, setAuthCookies } from "./cookies";
import type { AuthService } from "./service";
import {
  changePasswordValidator,
  loginValidator,
  passwordResetConfirmValidator,
  passwordResetRequestValidator
} from "./validators";

function requestContext(request: FastifyRequest) {
  return {
    requestId: request.id,
    ipAddress: request.ip,
    userAgent: request.headers["user-agent"]
  };
}

export class AuthController {
  public constructor(private readonly service: AuthService) {}

  public async login(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const input = loginValidator.parse(request.body);
    const result = await this.service.login(input, requestContext(request));

    setAuthCookies(reply, result.sessionToken, result.csrfToken, result.expiresAt);

    await reply.send(
      ok({
        user: result.user,
        csrfToken: result.csrfToken,
        expiresAt: result.expiresAt.toISOString()
      })
    );
  }

  public async logout(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    if (!request.authUser || !request.authSession) {
      throw new ApplicationError("Authentication is required", "UNAUTHORIZED", 401);
    }

    await this.service.logout(request.authUser, request.authSession, requestContext(request));
    clearAuthCookies(reply);

    await reply.send(ok({ message: "Logged out successfully" }));
  }

  public async me(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    if (!request.authUser) {
      throw new ApplicationError("Authentication is required", "UNAUTHORIZED", 401);
    }

    await reply.send(ok({ user: request.authUser }));
  }

  public async requestPasswordReset(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const input = passwordResetRequestValidator.parse(request.body);
    const result = await this.service.requestPasswordReset(input, requestContext(request));

    await reply.code(202).send(ok(result));
  }

  public async confirmPasswordReset(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const input = passwordResetConfirmValidator.parse(request.body);
    await this.service.confirmPasswordReset(input, requestContext(request));

    await reply.send(ok({ message: "Password reset successfully" }));
  }

  public async changePassword(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    if (!request.authUser || !request.authSession) {
      throw new ApplicationError("Authentication is required", "UNAUTHORIZED", 401);
    }

    const input = changePasswordValidator.parse(request.body);
    await this.service.changePassword(request.authUser, request.authSession, input, requestContext(request));

    await reply.send(ok({ message: "Password changed successfully" }));
  }
}

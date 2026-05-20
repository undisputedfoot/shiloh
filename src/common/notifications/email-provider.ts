import net from "node:net";
import tls from "node:tls";
import { env } from "../../config/env";

export interface EmailMessage {
  to: string;
  from: string;
  subject: string;
  text: string;
}

export interface EmailSendResult {
  provider: string;
  messageId?: string | undefined;
  response: Record<string, unknown>;
}

export interface EmailProvider {
  send(message: EmailMessage): Promise<EmailSendResult>;
}

function escapeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function smtpAddress(value: string): string {
  const match = value.match(/<([^>]+)>/);
  return (match?.[1] ?? value).trim();
}

export function buildEmailData(message: EmailMessage): string {
  const lines = [
    `From: ${escapeHeader(message.from)}`,
    `To: ${escapeHeader(message.to)}`,
    `Subject: ${escapeHeader(message.subject)}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    message.text.replace(/\r?\n/g, "\r\n")
  ];

  return `${lines.join("\r\n")}\r\n`;
}

export class LogEmailProvider implements EmailProvider {
  public async send(message: EmailMessage): Promise<EmailSendResult> {
    return {
      provider: "log",
      messageId: `log-${Date.now()}`,
      response: {
        to: message.to,
        subject: message.subject,
        delivered: false,
        reason: "SMTP is not configured; notification was marked through the log provider"
      }
    };
  }
}

class SmtpConnection {
  private socket: net.Socket | tls.TLSSocket | undefined;
  private buffer = "";

  public constructor(private readonly host: string, private readonly port: number, private readonly timeoutMs: number) {}

  public async connect(secure: boolean): Promise<void> {
    this.socket = secure
      ? tls.connect({ host: this.host, port: this.port, servername: this.host, timeout: this.timeoutMs })
      : net.connect({ host: this.host, port: this.port, timeout: this.timeoutMs });
    this.socket.setEncoding("utf8");
    this.socket.on("data", (chunk: string) => {
      this.buffer += chunk;
    });
    await new Promise<void>((resolve, reject) => {
      const socket = this.socket;
      if (!socket) return reject(new Error("SMTP socket was not initialized"));
      socket.once(secure ? "secureConnect" : "connect", () => resolve());
      socket.once("error", reject);
      socket.once("timeout", () => reject(new Error("SMTP connection timed out")));
    });
    await this.readResponse([220]);
  }

  public async upgradeToTls(): Promise<void> {
    const current = this.socket;
    if (!current) throw new Error("SMTP socket was not initialized");
    current.removeAllListeners("data");
    this.buffer = "";
    this.socket = tls.connect({ socket: current, servername: this.host, timeout: this.timeoutMs });
    this.socket.setEncoding("utf8");
    this.socket.on("data", (chunk: string) => {
      this.buffer += chunk;
    });
    await new Promise<void>((resolve, reject) => {
      const socket = this.socket;
      if (!socket) return reject(new Error("SMTP TLS socket was not initialized"));
      socket.once("secureConnect", () => resolve());
      socket.once("error", reject);
      socket.once("timeout", () => reject(new Error("SMTP TLS connection timed out")));
    });
  }

  public async command(command: string, expectedCodes: readonly number[]): Promise<string> {
    const socket = this.socket;
    if (!socket) throw new Error("SMTP socket was not initialized");
    socket.write(`${command}\r\n`);
    return this.readResponse(expectedCodes);
  }

  public async data(data: string): Promise<string> {
    const socket = this.socket;
    if (!socket) throw new Error("SMTP socket was not initialized");
    socket.write(`${data.replace(/\r?\n\./g, "\r\n..")}\r\n.\r\n`);
    return this.readResponse([250]);
  }

  public close(): void {
    this.socket?.end();
  }

  private async readResponse(expectedCodes: readonly number[]): Promise<string> {
    const startedAt = Date.now();
    while (Date.now() - startedAt < this.timeoutMs) {
      const response = this.completeResponse();
      if (response) {
        const code = Number(response.slice(0, 3));
        if (!expectedCodes.includes(code)) {
          throw new Error(`Unexpected SMTP response: ${response.trim()}`);
        }
        return response;
      }
      await new Promise((resolve) => setTimeout(resolve, 20));
    }

    throw new Error("Timed out waiting for SMTP response");
  }

  private completeResponse(): string | undefined {
    const lines = this.buffer.split(/\r?\n/).filter((line) => line.length > 0);
    const last = lines.at(-1);
    if (!last || !/^\d{3} /.test(last)) {
      return undefined;
    }

    const response = lines.join("\n");
    this.buffer = "";
    return response;
  }
}

export class SmtpEmailProvider implements EmailProvider {
  public async send(message: EmailMessage): Promise<EmailSendResult> {
    if (!env.SMTP_HOST) {
      return new LogEmailProvider().send(message);
    }

    const connection = new SmtpConnection(env.SMTP_HOST, env.SMTP_PORT, env.SMTP_TIMEOUT_MS);

    try {
      await connection.connect(env.SMTP_SECURE);
      let response = await connection.command(`EHLO ${env.API_BASE_URL.replace(/^https?:\/\//, "").split("/")[0]}`, [250]);

      if (!env.SMTP_SECURE && env.SMTP_REQUIRE_TLS) {
        await connection.command("STARTTLS", [220]);
        await connection.upgradeToTls();
        response = await connection.command(`EHLO ${env.API_BASE_URL.replace(/^https?:\/\//, "").split("/")[0]}`, [250]);
      }

      if (env.SMTP_USER && env.SMTP_PASS) {
        await connection.command("AUTH LOGIN", [334]);
        await connection.command(Buffer.from(env.SMTP_USER).toString("base64"), [334]);
        await connection.command(Buffer.from(env.SMTP_PASS).toString("base64"), [235]);
      }

      await connection.command(`MAIL FROM:<${smtpAddress(message.from)}>`, [250]);
      await connection.command(`RCPT TO:<${smtpAddress(message.to)}>`, [250, 251]);
      await connection.command("DATA", [354]);
      const finalResponse = await connection.data(buildEmailData(message));
      await connection.command("QUIT", [221]);

      return {
        provider: "smtp",
        response: { ehlo: response, final: finalResponse }
      };
    } finally {
      connection.close();
    }
  }
}

export function buildEmailProvider(): EmailProvider {
  return env.SMTP_HOST ? new SmtpEmailProvider() : new LogEmailProvider();
}

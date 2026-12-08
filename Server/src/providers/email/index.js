/**
 * EmailProvider interface:
 *   send({ to, subject, text }) -> Promise<{ driver, delivered }>
 *
 * Only a development driver exists. No real e-mail service has been chosen or
 * approved by the team; adding one means adding a driver here and allowing it
 * in config/env.js. The console driver does NOT deliver mail: it prints it, and
 * reports `delivered: "console"` so callers can never mistake it for real
 * delivery.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function assertMessage({ to, subject, text }) {
  if (typeof to !== "string" || !EMAIL_RE.test(to)) throw new Error("EmailProvider: invalid recipient");
  if (typeof subject !== "string" || subject.trim() === "") throw new Error("EmailProvider: subject is required");
  if (typeof text !== "string" || text.trim() === "") throw new Error("EmailProvider: text is required");
}

export function createConsoleEmailProvider({ nodeEnv, logger = console } = {}) {
  if (nodeEnv === "production") {
    throw new Error("The console e-mail driver is development-only and refuses to run in production");
  }
  const outbox = []; // inspected by tests; capped so it cannot grow forever
  return {
    driver: "console",
    outbox,
    async send(message) {
      assertMessage(message);
      logger.log(`[email:console] to=${message.to} subject="${message.subject}"\n${message.text}`);
      outbox.push({ ...message, at: new Date() });
      if (outbox.length > 100) outbox.shift();
      return { driver: "console", delivered: "console" };
    },
  };
}

export function createEmailProvider({ driver, nodeEnv, logger }) {
  switch (driver) {
    case "console":
      return createConsoleEmailProvider({ nodeEnv, logger });
    default:
      throw new Error(`Unsupported EMAIL_DRIVER: ${driver}`);
  }
}

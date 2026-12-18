import nodemailer from "nodemailer";

interface SendOtpOptions {
  to: string;
  name?: string | null;
  otp: string;
}

export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  simulated?: boolean;
  error?: string;
  errorCode?: string;
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

function cleanEnvValue(value: string | undefined): string {
  const trimmed = (value || "").trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function isProductionEmailRuntime(): boolean {
  const appUrl = cleanEnvValue(process.env.NEXT_PUBLIC_APP_URL).toLowerCase();
  const nextAuthUrl = cleanEnvValue(process.env.NEXTAUTH_URL).toLowerCase();
  return (
    process.env.NODE_ENV === "production" ||
    appUrl.startsWith("https://") ||
    nextAuthUrl.startsWith("https://")
  );
}

function getSmtpConfig(): SmtpConfig {
  const host = cleanEnvValue(process.env.SMTP_HOST) || "smtp.hostinger.com";
  const rawPort = Number(cleanEnvValue(process.env.SMTP_PORT) || "465");
  const port = Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 465;
  const rawSecure = cleanEnvValue(process.env.SMTP_SECURE).toLowerCase();
  const secure =
    rawSecure === "false" ? false : rawSecure === "true" ? true : port === 465;
  const user =
    cleanEnvValue(process.env.SMTP_USER) || "noreply@ameerperfumespk.com";
  const pass = cleanEnvValue(process.env.SMTP_PASS);
  const rawFrom = cleanEnvValue(process.env.SMTP_FROM);
  const from =
    rawFrom && rawFrom.includes("@") ? rawFrom : `Ameer Perfumes <${user}>`;

  return { host, port, secure, user, pass, from };
}

function createSmtpTransport(config: SmtpConfig, port: number, secure: boolean) {
  return nodemailer.createTransport({
    host: config.host,
    port,
    secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    tls: {
      minVersion: "TLSv1.2",
      rejectUnauthorized: isProductionEmailRuntime(),
    },
  });
}

function isRetryableConnectionError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; message?: string };
  const code = (err.code || "").toUpperCase();
  if (
    ["ETIMEDOUT", "ECONNECTION", "ECONNREFUSED", "ECONNRESET", "ESOCKET"].includes(
      code
    )
  ) {
    return true;
  }
  const msg = (err.message || "").toLowerCase();
  return (
    msg.includes("timeout") ||
    msg.includes("connection closed") ||
    msg.includes("greeting never received") ||
    msg.includes("socket")
  );
}

function classifySmtpError(error: unknown): { code: string; message: string } {
  const err = (error || {}) as {
    code?: string;
    responseCode?: number;
    message?: string;
  };
  const code = (err.code || "").toUpperCase();
  const responseCode = err.responseCode;
  const rawMsg = (err.message || "").toLowerCase();

  if (code === "EAUTH" || responseCode === 535 || rawMsg.includes("invalid login")) {
    return {
      code: "SMTP_AUTH_FAILED",
      message:
        "Verification email authentication failed. Please check SMTP_USER and SMTP_PASS on the server.",
    };
  }

  if (isRetryableConnectionError(error)) {
    return {
      code: "SMTP_CONNECTION_FAILED",
      message:
        "Could not reach the email server right now. Please try again shortly.",
    };
  }

  return {
    code: "EMAIL_SEND_FAILED",
    message:
      "Could not send the verification email. Please try again or contact support.",
  };
}

/**
 * Generates the luxury, responsive HTML email template for the 6-digit verification code.
 */
function generateOtpEmailHtml({
  name,
  otp,
  senderEmail,
}: {
  name?: string | null;
  otp: string;
  senderEmail: string;
}) {
  const recipientGreeting = name && name.trim() ? name.trim() : "Connoisseur";
  const storeUrl =
    cleanEnvValue(process.env.NEXT_PUBLIC_APP_URL) || "https://ameerperfumespk.com";
  const logoUrl = `${storeUrl}/images/logo.png`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ameer Perfumes Verification Code</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #080808;
      color: #e5e5e5;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .email-wrapper {
      width: 100%;
      background-color: #080808;
      padding: 36px 12px;
    }
    .email-container {
      max-width: 580px;
      margin: 0 auto;
      background-color: #121211;
      border: 1px solid rgba(201, 169, 110, 0.35);
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.7);
    }
    .header-banner {
      background: linear-gradient(180deg, #181816 0%, #121211 100%);
      padding: 36px 24px 20px 24px;
      text-align: center;
      border-bottom: 1px solid rgba(201, 169, 110, 0.2);
    }
    .brand-logo {
      height: 48px;
      width: auto;
      margin: 0 auto 12px auto;
      display: block;
    }
    .brand-subtitle {
      font-size: 10px;
      letter-spacing: 0.28em;
      text-transform: uppercase;
      color: #C9A96E;
      margin: 0;
      font-weight: 600;
    }
    .content-body {
      padding: 36px 32px;
      text-align: center;
    }
    .greeting {
      font-size: 18px;
      font-weight: 400;
      color: #ffffff;
      margin-bottom: 14px;
      letter-spacing: 0.04em;
    }
    .lead-text {
      font-size: 13.5px;
      line-height: 1.7;
      color: #b5b5b0;
      margin-bottom: 30px;
      font-weight: 300;
    }
    .otp-container {
      background: linear-gradient(135deg, rgba(201, 169, 110, 0.08) 0%, rgba(201, 169, 110, 0.03) 100%);
      border: 1.5px solid #C9A96E;
      border-radius: 14px;
      padding: 24px 16px;
      margin: 0 auto 30px auto;
      max-width: 360px;
      box-shadow: 0 4px 20px rgba(201, 169, 110, 0.15);
    }
    .otp-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.22em;
      color: #C9A96E;
      margin-bottom: 10px;
      font-weight: 600;
    }
    .otp-digits {
      font-size: 38px;
      font-weight: 700;
      letter-spacing: 12px;
      padding-left: 12px;
      color: #ffffff;
      font-family: 'Courier New', Courier, monospace, serif;
      margin: 0;
      text-shadow: 0 0 16px rgba(201, 169, 110, 0.4);
    }
    .expiry-badge {
      display: inline-block;
      margin-top: 10px;
      font-size: 11px;
      color: #a8a8a2;
      background: rgba(255, 255, 255, 0.05);
      padding: 4px 12px;
      border-radius: 20px;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .security-notice {
      font-size: 11.5px;
      color: #8c8c87;
      line-height: 1.6;
      border-top: 1px solid rgba(255, 255, 255, 0.07);
      padding-top: 24px;
      margin-top: 20px;
    }
    .footer-section {
      background-color: #0b0b0a;
      padding: 24px 28px;
      text-align: center;
      border-top: 1px solid rgba(201, 169, 110, 0.15);
      font-size: 10.5px;
      color: #6e6e6a;
      line-height: 1.6;
    }
    .footer-links a {
      color: #C9A96E;
      text-decoration: none;
      margin: 0 8px;
    }
    .footer-note {
      margin-top: 12px;
      font-size: 9.5px;
      color: #555552;
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <div class="email-container">
      <!-- HEADER -->
      <div class="header-banner">
        <a href="${storeUrl}" target="_blank" style="text-decoration: none;">
          <img src="${logoUrl}" alt="Ameer Perfumes" class="brand-logo" />
        </a>
        <p class="brand-subtitle">Haute Parfumerie &middot; Pakistan</p>
      </div>

      <!-- BODY CONTENT -->
      <div class="content-body">
        <h2 class="greeting">Dear ${recipientGreeting},</h2>
        <p class="lead-text">
          Welcome to Ameer Perfumes. To complete your account registration and unlock bespoke fragrance concierge privileges, please enter the following 6-digit verification code:
        </p>

        <!-- 6-DIGIT OTP BOX -->
        <div class="otp-container">
          <div class="otp-label">Verification Code</div>
          <div class="otp-digits">${otp}</div>
          <div class="expiry-badge">&#9201; Valid for 10 minutes</div>
        </div>

        <div class="security-notice">
          <strong>Security Note:</strong> Never share this code with anyone. Ameer Perfumes representatives will never ask for your verification code. If you did not create this account, please safely ignore this transmission.
        </div>
      </div>

      <!-- FOOTER -->
      <div class="footer-section">
        <p style="margin: 0 0 8px 0; color: #8e8e88;">
          <strong>Ameer Perfumes</strong> &middot; Artisanal Extrait de Parfum Formulations
        </p>
        <div class="footer-links">
          <a href="${storeUrl}">Visit Store</a> &bull;
          <a href="${storeUrl}/shop">Fragrance Catalog</a> &bull;
          <a href="${storeUrl}/contact">Concierge Support</a>
        </div>
        <p class="footer-note">
          Sent from <strong>${senderEmail}</strong>.<br/>
          This is an automated security transmission. Replies to this address are not monitored.
        </p>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Sends a luxury 6-digit OTP email from noreply@ameerperfumespk.com.
 * Gracefully falls back to simulated development mode if SMTP credentials are not yet entered.
 */
export async function sendVerificationOtpEmail({
  to,
  name,
  otp,
}: SendOtpOptions): Promise<EmailSendResult> {
  const config = getSmtpConfig();
  const isProduction = isProductionEmailRuntime();

  const subject = "Ameer Perfumes — Your Verification Code";
  const html = generateOtpEmailHtml({ name, otp, senderEmail: config.user });
  const text = `Welcome to Ameer Perfumes.\n\nYour 6-digit account verification code is: ${otp}\n\nThis code will expire in 10 minutes.\nNever share this code with anyone.\n\nAmeer Perfumes · Haute Parfumerie · Pakistan\nhttps://ameerperfumespk.com`;

  if (!config.pass) {
    if (isProduction) {
      console.error(
        "[EMAIL] SMTP_PASS is missing in production. Verification email was NOT sent.",
        { host: config.host, port: config.port, user: config.user }
      );
      return {
        success: false,
        errorCode: "SMTP_NOT_CONFIGURED",
        error:
          "Verification email service is not configured yet (missing SMTP_PASS). Please contact support.",
      };
    }

    console.log("=================================================");
    console.log("💎 [EMAIL SIMULATION — AMEER PERFUMES NO-REPLY]");
    console.log(`From:    ${config.from}`);
    console.log(`To:      ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`OTP:     ${otp}`);
    console.log("=================================================");

    return {
      success: true,
      simulated: true,
      messageId: `simulated-${Date.now()}`,
    };
  }

  const mailOptions = {
    from: config.from,
    to,
    replyTo: config.user,
    envelope: {
      from: config.user,
      to,
    },
    headers: {
      "X-Auto-Response-Suppress": "OOF, AutoReply",
    },
    subject,
    text,
    html,
  };

  const verifyAccepted = (info: {
    accepted?: unknown[];
    rejected?: unknown[];
    messageId?: string;
    response?: string;
  }): EmailSendResult => {
    const accepted = Array.isArray(info.accepted) ? info.accepted : [];
    const rejected = Array.isArray(info.rejected) ? info.rejected : [];

    console.info("[EMAIL] SMTP send result:", {
      host: config.host,
      user: config.user,
      to,
      messageId: info.messageId,
      accepted,
      rejected,
      response: info.response,
    });

    if (accepted.length === 0 || rejected.length > 0) {
      return {
        success: false,
        errorCode: "SMTP_RECIPIENT_REJECTED",
        error:
          "The email server rejected the recipient address. Please double-check your email and try again.",
      };
    }

    return {
      success: true,
      messageId: info.messageId,
      simulated: false,
    };
  };

  try {
    const primaryTransport = createSmtpTransport(
      config,
      config.port,
      config.secure
    );
    const info = await primaryTransport.sendMail(mailOptions);
    return verifyAccepted(info);
  } catch (error) {
    const errMeta = (error || {}) as {
      code?: string;
      responseCode?: number;
      command?: string;
      response?: string;
      message?: string;
    };
    console.error("Failed to send OTP email via primary SMTP:", {
      host: config.host,
      port: config.port,
      secure: config.secure,
      user: config.user,
      code: errMeta.code,
      responseCode: errMeta.responseCode,
      command: errMeta.command,
      response: errMeta.response,
      message: errMeta.message,
    });

    // If Hostinger blocks/times out on port 465 (SSL), retry once on port 587 (STARTTLS)
    if (isRetryableConnectionError(error) && config.port !== 587) {
      try {
        console.warn("Retrying OTP email via SMTP port 587 (STARTTLS)...");
        const fallbackTransport = createSmtpTransport(config, 587, false);
        const info = await fallbackTransport.sendMail(mailOptions);
        return verifyAccepted(info);
      } catch (fallbackError) {
        const fbMeta = (fallbackError || {}) as {
          code?: string;
          responseCode?: number;
          command?: string;
          response?: string;
          message?: string;
        };
        console.error("Fallback SMTP port 587 also failed:", {
          host: config.host,
          port: 587,
          user: config.user,
          code: fbMeta.code,
          responseCode: fbMeta.responseCode,
          command: fbMeta.command,
          response: fbMeta.response,
          message: fbMeta.message,
        });
        error = fallbackError;
      }
    }

    if (!isProduction) {
      console.log(`Fallback (dev only): OTP for ${to} is ${otp}`);
      return {
        success: true,
        simulated: true,
        error: errMeta.message || "SMTP transport failure",
      };
    }

    const classified = classifySmtpError(error);
    return {
      success: false,
      errorCode: classified.code,
      error: classified.message,
    };
  }
}

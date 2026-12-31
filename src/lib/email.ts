import nodemailer from "nodemailer";

interface SendOtpOptions {
  to: string;
  name?: string | null;
  otp: string;
}

interface SendSuperAdminOtpOptions {
  to: string;
  adminName?: string | null;
  adminEmail: string;
  deviceLabel: string;
  ipAddress: string;
  otp: string;
  requestedAt?: Date;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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

function generateSuperAdminOtpEmailHtml({
  adminName,
  adminEmail,
  deviceLabel,
  ipAddress,
  otp,
  requestedAt,
  senderEmail,
}: {
  adminName?: string | null;
  adminEmail: string;
  deviceLabel: string;
  ipAddress: string;
  otp: string;
  requestedAt: Date;
  senderEmail: string;
}) {
  const storeUrl =
    cleanEnvValue(process.env.NEXT_PUBLIC_APP_URL) || "https://ameerperfumespk.com";
  const logoUrl = `${storeUrl}/images/logo.png`;
  const formattedTime = new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  }).format(requestedAt);

  const safeAdminName = escapeHtml(adminName?.trim() || "Super Admin");
  const safeAdminEmail = escapeHtml(adminEmail);
  const safeDevice = escapeHtml(deviceLabel || "Unknown Device");
  const safeIp = escapeHtml(ipAddress || "Unknown");
  const safeOtp = escapeHtml(otp);
  const safeTime = escapeHtml(`${formattedTime} PKT`);
  const safeSender = escapeHtml(senderEmail);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Super Admin Access Verification Code</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #080808;
      color: #e5e5e5;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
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
      border: 1px solid rgba(201, 169, 110, 0.4);
      border-radius: 18px;
      overflow: hidden;
    }
    .header-banner {
      background: linear-gradient(180deg, #1b1710 0%, #121211 100%);
      padding: 32px 24px 20px 24px;
      text-align: center;
      border-bottom: 1px solid rgba(201, 169, 110, 0.22);
    }
    .brand-logo {
      height: 44px;
      width: auto;
      margin: 0 auto 12px auto;
      display: block;
    }
    .alert-pill {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      border: 1px solid rgba(245, 158, 11, 0.45);
      background: rgba(245, 158, 11, 0.12);
      color: #fbbf24;
      font-size: 10px;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      font-weight: 700;
    }
    .content-body {
      padding: 32px;
      text-align: center;
    }
    .title {
      font-size: 20px;
      font-weight: 600;
      color: #ffffff;
      margin: 0 0 12px 0;
    }
    .lead-text {
      font-size: 13.5px;
      line-height: 1.65;
      color: #b5b5b0;
      margin: 0 0 24px 0;
    }
    .otp-container {
      background: rgba(201, 169, 110, 0.08);
      border: 1.5px solid #C9A96E;
      border-radius: 14px;
      padding: 22px 16px;
      margin: 0 auto 24px auto;
      max-width: 360px;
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
      font-family: 'Courier New', Courier, monospace;
      margin: 0;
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
    .details-table {
      width: 100%;
      border-collapse: collapse;
      margin: 0 0 22px 0;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      overflow: hidden;
      text-align: left;
    }
    .details-table td {
      padding: 10px 14px;
      font-size: 12.5px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }
    .details-table tr:last-child td {
      border-bottom: none;
    }
    .details-key {
      color: #8f8f88;
      width: 34%;
      font-weight: 600;
    }
    .details-val {
      color: #f3f3f0;
      word-break: break-word;
    }
    .security-notice {
      font-size: 11.5px;
      color: #9b9b94;
      line-height: 1.6;
      border-top: 1px solid rgba(255, 255, 255, 0.07);
      padding-top: 18px;
    }
    .footer-section {
      background-color: #0b0b0a;
      padding: 20px 24px;
      text-align: center;
      border-top: 1px solid rgba(201, 169, 110, 0.15);
      font-size: 10.5px;
      color: #6e6e6a;
      line-height: 1.6;
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <div class="email-container">
      <div class="header-banner">
        <img src="${logoUrl}" alt="Ameer Perfumes" class="brand-logo" />
        <span class="alert-pill">Super Admin Security Gate</span>
      </div>
      <div class="content-body">
        <h2 class="title">Portal Verification Required</h2>
        <p class="lead-text">
          A new browser or device is attempting to open the <strong>Ameer Perfumes Super Admin Portal</strong>. Share this one-time code only if you authorize this device.
        </p>

        <div class="otp-container">
          <div class="otp-label">Super Admin Access Code</div>
          <div class="otp-digits">${safeOtp}</div>
          <div class="expiry-badge">&#9201; Valid for 10 minutes</div>
        </div>

        <table class="details-table">
          <tr>
            <td class="details-key">Admin User</td>
            <td class="details-val">${safeAdminName}</td>
          </tr>
          <tr>
            <td class="details-key">Admin Email</td>
            <td class="details-val">${safeAdminEmail}</td>
          </tr>
          <tr>
            <td class="details-key">Device / Browser</td>
            <td class="details-val">${safeDevice}</td>
          </tr>
          <tr>
            <td class="details-key">IP Address</td>
            <td class="details-val">${safeIp}</td>
          </tr>
          <tr>
            <td class="details-key">Request Time</td>
            <td class="details-val">${safeTime}</td>
          </tr>
        </table>

        <div class="security-notice">
          <strong>Once verified, this device will stay trusted</strong> until removed from <em>Admin Access</em> inside the Super Admin portal. If you did not recognize this attempt, do not share this code and change the Super Admin password immediately.
        </div>
      </div>
      <div class="footer-section">
        Sent from <strong>${safeSender}</strong> &middot; Automated Super Admin Security Alert<br/>
        Ameer Perfumes &middot; Haute Parfumerie &middot; Pakistan
      </div>
    </div>
  </div>
</body>
</html>`;
}

async function sendSmtpEmail({
  to,
  subject,
  text,
  html,
  logLabel,
  devOtpForLog,
}: {
  to: string;
  subject: string;
  text: string;
  html: string;
  logLabel: string;
  devOtpForLog?: string;
}): Promise<EmailSendResult> {
  const config = getSmtpConfig();
  const isProduction = isProductionEmailRuntime();

  if (!config.pass) {
    if (isProduction) {
      console.error(
        `[EMAIL] SMTP_PASS is missing in production. ${logLabel} was NOT sent.`,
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
    console.log(`💎 [EMAIL SIMULATION — ${logLabel}]`);
    console.log(`From:    ${config.from}`);
    console.log(`To:      ${to}`);
    console.log(`Subject: ${subject}`);
    if (devOtpForLog) {
      console.log(`OTP:     ${devOtpForLog}`);
    }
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
      label: logLabel,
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
    console.error(`Failed to send ${logLabel} via primary SMTP:`, {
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

    if (isRetryableConnectionError(error) && config.port !== 587) {
      try {
        console.warn(`Retrying ${logLabel} via SMTP port 587 (STARTTLS)...`);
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
        console.error(`Fallback SMTP port 587 also failed for ${logLabel}:`, {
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
      if (devOtpForLog) {
        console.log(`Fallback (dev only): ${logLabel} OTP for ${to} is ${devOtpForLog}`);
      }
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
  const subject = "Ameer Perfumes — Your Verification Code";
  const html = generateOtpEmailHtml({ name, otp, senderEmail: config.user });
  const text = `Welcome to Ameer Perfumes.\n\nYour 6-digit account verification code is: ${otp}\n\nThis code will expire in 10 minutes.\nNever share this code with anyone.\n\nAmeer Perfumes · Haute Parfumerie · Pakistan\nhttps://ameerperfumespk.com`;

  return sendSmtpEmail({
    to,
    subject,
    text,
    html,
    logLabel: "CUSTOMER OTP EMAIL",
    devOtpForLog: otp,
  });
}

/**
 * Sends a Super Admin portal access verification code to the configured owner alert email.
 */
export async function sendSuperAdminAccessOtpEmail({
  to,
  adminName,
  adminEmail,
  deviceLabel,
  ipAddress,
  otp,
  requestedAt = new Date(),
}: SendSuperAdminOtpOptions): Promise<EmailSendResult> {
  const config = getSmtpConfig();
  const subject = "Ameer Perfumes — Super Admin Portal Verification Code";
  const formattedTime = new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  }).format(requestedAt);

  const html = generateSuperAdminOtpEmailHtml({
    adminName,
    adminEmail,
    deviceLabel,
    ipAddress,
    otp,
    requestedAt,
    senderEmail: config.user,
  });

  const text = [
    "Ameer Perfumes — Super Admin Security Gate",
    "",
    "A new device is attempting to open the Super Admin portal.",
    "",
    `Verification Code: ${otp}`,
    "Valid for: 10 minutes",
    "",
    `Admin User: ${adminName || "Super Admin"}`,
    `Admin Email: ${adminEmail}`,
    `Device / Browser: ${deviceLabel}`,
    `IP Address: ${ipAddress}`,
    `Request Time: ${formattedTime} PKT`,
    "",
    "Once verified, this device stays trusted until removed from Admin Access inside the Super Admin portal.",
    "Do not share this code if you do not recognize this request.",
  ].join("\n");

  return sendSmtpEmail({
    to,
    subject,
    text,
    html,
    logLabel: "SUPER ADMIN ACCESS OTP",
    devOtpForLog: otp,
  });
}

export interface SendTeamPinApprovalOtpOptions {
  to: string;
  purpose: "create" | "reset";
  targetName: string;
  targetRole?: string | null;
  requestedByName?: string | null;
  requestedByEmail: string;
  deviceLabel: string;
  ipAddress: string;
  otp: string;
  requestedAt?: Date;
}

/**
 * Sends a 6-digit approval OTP to the developer/owner alert email before creating or resetting a T-PIN.
 * Never includes the plaintext T-PIN in the email body.
 */
export async function sendTeamPinApprovalOtpEmail({
  to,
  purpose,
  targetName,
  targetRole,
  requestedByName,
  requestedByEmail,
  deviceLabel,
  ipAddress,
  otp,
  requestedAt = new Date(),
}: SendTeamPinApprovalOtpOptions): Promise<EmailSendResult> {
  const config = getSmtpConfig();
  const isReset = purpose === "reset";
  const subject = isReset
    ? "Ameer Perfumes — OTP to Reset Team T-PIN"
    : "Ameer Perfumes — OTP to Create New Team T-PIN";

  const formattedTime = new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  }).format(requestedAt);

  const safeTargetName = escapeHtml(targetName || "Team Member");
  const safeTargetRole = escapeHtml(targetRole?.trim() || "Super Admin Team");
  const safeRequestedByName = escapeHtml(requestedByName?.trim() || "Super Admin");
  const safeRequestedByEmail = escapeHtml(requestedByEmail);
  const safeDevice = escapeHtml(deviceLabel || "Unknown Device");
  const safeIp = escapeHtml(ipAddress || "Unknown");
  const safeOtp = escapeHtml(otp);
  const safeTime = escapeHtml(`${formattedTime} PKT`);
  const safeSender = escapeHtml(config.user);
  const storeUrl =
    cleanEnvValue(process.env.NEXT_PUBLIC_APP_URL) || "https://ameerperfumespk.com";
  const logoUrl = `${storeUrl}/images/logo.png`;

  const actionHeading = isReset
    ? "Reset Personal T-PIN Request"
    : "Create New Personal T-PIN Request";
  const actionSummary = isReset
    ? `Someone requested to reset the personal T-PIN for <strong>${safeTargetName}</strong> (${safeTargetRole}).`
    : `Someone requested to create a new team member and personal T-PIN for <strong>${safeTargetName}</strong> (${safeTargetRole}).`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#080808;color:#e5e5e5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="width:100%;background-color:#080808;padding:36px 12px;">
    <div style="max-width:580px;margin:0 auto;background-color:#121211;border:1px solid rgba(201,169,110,0.4);border-radius:18px;overflow:hidden;">
      <div style="background:linear-gradient(180deg,#1b1710 0%,#121211 100%);padding:28px 24px 18px;text-align:center;border-bottom:1px solid rgba(201,169,110,0.22);">
        <img src="${logoUrl}" alt="Ameer Perfumes" style="height:40px;width:auto;margin:0 auto 12px;display:block;" />
        <span style="display:inline-block;padding:4px 12px;border-radius:999px;border:1px solid rgba(245,158,11,0.45);background:rgba(245,158,11,0.12);color:#fbbf24;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;font-weight:700;">
          T-PIN Security Approval
        </span>
      </div>
      <div style="padding:30px 28px;text-align:center;">
        <h2 style="font-size:20px;font-weight:600;color:#ffffff;margin:0 0 10px;">${actionHeading}</h2>
        <p style="font-size:14px;color:#b8b8b2;line-height:1.6;margin:0 0 22px;">${actionSummary}</p>
        <div style="background:#181816;border:1px solid rgba(201,169,110,0.45);border-radius:14px;padding:22px 16px;margin:0 auto 22px;">
          <div style="font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#c9a96e;font-weight:700;margin-bottom:8px;">Approval OTP Code</div>
          <div style="font-size:34px;font-weight:700;letter-spacing:0.28em;color:#ffffff;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;padding-left:0.28em;">${safeOtp}</div>
          <div style="font-size:12px;color:#a8a29e;margin-top:10px;">Valid for 10 minutes &middot; Single use</div>
        </div>
        <div style="text-align:left;background:#171715;border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px 16px;font-size:12px;color:#a8a29e;line-height:1.8;">
          <div><strong style="color:#e5e5e5;">Member:</strong> ${safeTargetName} (${safeTargetRole})</div>
          <div><strong style="color:#e5e5e5;">Requested By:</strong> ${safeRequestedByName} (${safeRequestedByEmail})</div>
          <div><strong style="color:#e5e5e5;">Device:</strong> ${safeDevice}</div>
          <div><strong style="color:#e5e5e5;">IP Address:</strong> ${safeIp}</div>
          <div><strong style="color:#e5e5e5;">Time:</strong> ${safeTime}</div>
        </div>
        <p style="font-size:12px;color:#8e8e88;line-height:1.6;margin:20px 0 0;">
          If you did not authorize this T-PIN change, do <strong>not</strong> share this code and immediately review <strong>Admin Access</strong> inside the Super Admin portal.
        </p>
      </div>
      <div style="padding:16px 24px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;font-size:11px;color:#737373;">
        Sent from ${safeSender} &middot; Ameer Perfumes Security
      </div>
    </div>
  </div>
</body>
</html>`;

  const text = [
    `Ameer Perfumes — ${actionHeading}`,
    "",
    isReset
      ? `Someone requested to RESET the personal T-PIN for: ${targetName} (${targetRole || "Super Admin Team"})`
      : `Someone requested to CREATE a new T-PIN for: ${targetName} (${targetRole || "Super Admin Team"})`,
    "",
    `Approval OTP Code: ${otp}`,
    "Valid for: 10 minutes (single use)",
    "",
    `Requested By: ${requestedByName || "Super Admin"} (${requestedByEmail})`,
    `Device / Browser: ${deviceLabel}`,
    `IP Address: ${ipAddress}`,
    `Request Time: ${formattedTime} PKT`,
    "",
    "Do NOT share this code if you did not request this T-PIN change.",
  ].join("\n");

  return sendSmtpEmail({
    to,
    subject,
    text,
    html,
    logLabel: isReset ? "TEAM T-PIN RESET OTP" : "TEAM T-PIN CREATE OTP",
    devOtpForLog: otp,
  });
}

export interface SendBankSettingsApprovalOtpOptions {
  to: string;
  requestedByName?: string | null;
  requestedByEmail: string;
  changes: { label: string; oldValue: string; newValue: string }[];
  deviceLabel: string;
  ipAddress: string;
  otp: string;
  requestedAt?: Date;
}

/**
 * Sends a 6-digit approval OTP to the developer/owner alert email before updating
 * Bank Transfer, JazzCash, or Easypaisa receiver accounts in Store Settings.
 */
export async function sendBankSettingsApprovalOtpEmail({
  to,
  requestedByName,
  requestedByEmail,
  changes,
  deviceLabel,
  ipAddress,
  otp,
  requestedAt = new Date(),
}: SendBankSettingsApprovalOtpOptions): Promise<EmailSendResult> {
  const config = getSmtpConfig();
  const subject = "Ameer Perfumes — OTP to Change Bank / Wallet Account Details";
  const formattedTime = new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  }).format(requestedAt);

  const safeRequestedByName = escapeHtml(requestedByName?.trim() || "Super Admin");
  const safeRequestedByEmail = escapeHtml(requestedByEmail);
  const safeDevice = escapeHtml(deviceLabel || "Unknown Device");
  const safeIp = escapeHtml(ipAddress || "Unknown");
  const safeOtp = escapeHtml(otp);
  const safeTime = escapeHtml(`${formattedTime} PKT`);
  const safeSender = escapeHtml(config.user);
  const storeUrl =
    cleanEnvValue(process.env.NEXT_PUBLIC_APP_URL) || "https://ameerperfumespk.com";
  const logoUrl = `${storeUrl}/images/logo.png`;

  const changeRowsHtml = changes
    .map(
      (c) => `
        <tr>
          <td style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.06);color:#e5e5e5;font-weight:600;vertical-align:top;">${escapeHtml(c.label)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.06);color:#a8a29e;vertical-align:top;word-break:break-word;">${escapeHtml(c.oldValue)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid rgba(255,255,255,0.06);color:#fbbf24;font-weight:600;vertical-align:top;word-break:break-word;">${escapeHtml(c.newValue)}</td>
        </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#080808;color:#e5e5e5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="width:100%;background-color:#080808;padding:36px 12px;">
    <div style="max-width:600px;margin:0 auto;background-color:#121211;border:1px solid rgba(245,158,11,0.45);border-radius:18px;overflow:hidden;">
      <div style="background:linear-gradient(180deg,#20170c 0%,#121211 100%);padding:28px 24px 18px;text-align:center;border-bottom:1px solid rgba(245,158,11,0.22);">
        <img src="${logoUrl}" alt="Ameer Perfumes" style="height:40px;width:auto;margin:0 auto 12px;display:block;" />
        <span style="display:inline-block;padding:4px 12px;border-radius:999px;border:1px solid rgba(239,68,68,0.45);background:rgba(239,68,68,0.12);color:#fca5a5;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;font-weight:700;">
          Payment Account Change Alert
        </span>
      </div>
      <div style="padding:28px 24px;text-align:center;">
        <h2 style="font-size:20px;font-weight:600;color:#ffffff;margin:0 0 10px;">Approve Bank / Wallet Update</h2>
        <p style="font-size:13.5px;color:#b8b8b2;line-height:1.6;margin:0 0 20px;">
          Someone requested to update receiver payment account details in <strong>Store Settings</strong>. Review the changes carefully before sharing this code.
        </p>
        <div style="background:#181816;border:1px solid rgba(201,169,110,0.45);border-radius:14px;padding:20px 16px;margin:0 auto 20px;">
          <div style="font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#c9a96e;font-weight:700;margin-bottom:8px;">Approval OTP Code</div>
          <div style="font-size:34px;font-weight:700;letter-spacing:0.28em;color:#ffffff;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;padding-left:0.28em;">${safeOtp}</div>
          <div style="font-size:12px;color:#a8a29e;margin-top:10px;">Valid for 10 minutes &middot; Single use</div>
        </div>
        <table style="width:100%;border-collapse:collapse;text-align:left;background:#171715;border:1px solid rgba(255,255,255,0.08);border-radius:10px;overflow:hidden;font-size:12px;margin-bottom:18px;">
          <thead>
            <tr style="background:rgba(255,255,255,0.04);">
              <th style="padding:8px 10px;color:#a8a29e;font-size:10px;text-transform:uppercase;">Field</th>
              <th style="padding:8px 10px;color:#a8a29e;font-size:10px;text-transform:uppercase;">Old Value</th>
              <th style="padding:8px 10px;color:#fbbf24;font-size:10px;text-transform:uppercase;">New Value</th>
            </tr>
          </thead>
          <tbody>${changeRowsHtml}</tbody>
        </table>
        <div style="text-align:left;background:#171715;border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:12px 14px;font-size:12px;color:#a8a29e;line-height:1.75;">
          <div><strong style="color:#e5e5e5;">Requested By:</strong> ${safeRequestedByName} (${safeRequestedByEmail})</div>
          <div><strong style="color:#e5e5e5;">Device:</strong> ${safeDevice}</div>
          <div><strong style="color:#e5e5e5;">IP Address:</strong> ${safeIp}</div>
          <div><strong style="color:#e5e5e5;">Time:</strong> ${safeTime}</div>
        </div>
        <p style="font-size:12px;color:#fca5a5;line-height:1.6;margin:18px 0 0;">
          If you did NOT authorize this bank/wallet change, do <strong>not</strong> share this OTP and revoke unknown devices under <strong>Admin Access</strong> immediately.
        </p>
      </div>
      <div style="padding:14px 24px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;font-size:11px;color:#737373;">
        Sent from ${safeSender} &middot; Ameer Perfumes Security
      </div>
    </div>
  </div>
</body>
</html>`;

  const changeLines = changes.map(
    (c) => `- ${c.label}: "${c.oldValue}" -> "${c.newValue}"`
  );

  const text = [
    "Ameer Perfumes — Payment Account Change Approval",
    "",
    "Someone requested to update Bank / JazzCash / Easypaisa details in Store Settings.",
    "",
    `Approval OTP Code: ${otp}`,
    "Valid for: 10 minutes (single use)",
    "",
    "Requested Changes:",
    ...changeLines,
    "",
    `Requested By: ${requestedByName || "Super Admin"} (${requestedByEmail})`,
    `Device / Browser: ${deviceLabel}`,
    `IP Address: ${ipAddress}`,
    `Request Time: ${formattedTime} PKT`,
    "",
    "Do NOT share this OTP if you did not authorize these payment account changes.",
  ].join("\n");

  return sendSmtpEmail({
    to,
    subject,
    text,
    html,
    logLabel: "BANK SETTINGS APPROVAL OTP",
    devOtpForLog: otp,
  });
}

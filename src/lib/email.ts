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
}

/**
 * Creates and configures the Nodemailer SMTP transport.
 * Supports Hostinger Business SMTP, custom domain SMTP, and development fallback.
 */
function getEmailTransporter() {
  const host = process.env.SMTP_HOST || "smtp.hostinger.com";
  const port = Number(process.env.SMTP_PORT || "465");
  const secure = process.env.SMTP_SECURE === "false" ? false : port === 465;
  const user = process.env.SMTP_USER || "noreply@ameerperfumespk.com";
  const pass = process.env.SMTP_PASS || "";

  // If no SMTP password is set in development, we fall back to simulated console delivery
  if (!pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === "production",
    },
  });
}

/**
 * Generates the luxury, responsive HTML email template for the 6-digit verification code.
 */
function generateOtpEmailHtml({ name, otp }: { name?: string | null; otp: string }) {
  const recipientGreeting = name && name.trim() ? name.trim() : "Connoisseur";
  const storeUrl = process.env.NEXT_PUBLIC_APP_URL || "https://ameerperfumespk.com";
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
          Sent from <strong>noreply@ameerperfumespk.com</strong>.<br/>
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
  const from =
    process.env.SMTP_FROM || '"Ameer Perfumes" <noreply@ameerperfumespk.com>';

  const subject = `Your Ameer Perfumes Verification Code: ${otp}`;
  const html = generateOtpEmailHtml({ name, otp });
  const text = `Welcome to Ameer Perfumes.\n\nYour 6-digit account verification code is: ${otp}\n\nThis code will expire in 10 minutes.\nNever share this code with anyone.\n\nAmeer Perfumes · Haute Parfumerie · Pakistan\nhttps://ameerperfumespk.com`;

  const transporter = getEmailTransporter();

  // If no SMTP configured, simulate in development and log prominently
  if (!transporter) {
    console.log("=================================================");
    console.log("💎 [EMAIL SIMULATION — AMEER PERFUMES NO-REPLY]");
    console.log(`From:    ${from}`);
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

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });

    return {
      success: true,
      messageId: info.messageId,
      simulated: false,
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : "SMTP transport failure";
    console.error("Failed to send OTP email via SMTP:", error);

    // Fail-safe: In development or during transitional config, do not block account creation
    if (process.env.NODE_ENV !== "production") {
      console.log(`Fallback: OTP for ${to} is ${otp}`);
      return {
        success: true,
        simulated: true,
        error: msg,
      };
    }

    return {
      success: false,
      error: msg,
    };
  }
}

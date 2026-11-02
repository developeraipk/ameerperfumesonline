# ENVIRONMENT_VARIABLES.md — Environment Configuration Reference

> **Project:** Ameer Perfumes  
> **Updated:** 2026-11-02  

---

## 1. Environment Variables Overview

| Variable Name | Required | Environment | Description | Example / Format |
|---|---|---|---|---|
| `NODE_ENV` | Yes | Both | Node execution environment | `development` / `production` |
| `DATABASE_URL` | Yes | Both | MariaDB / MySQL connection URI | `mysql://user:pass@127.0.0.1:3306/db` |
| `AUTH_SECRET` | Yes | Both | NextAuth v5 JWT session encryption key | 64-char base64 or hex string |
| `NEXTAUTH_URL` | Yes | Both | Canonical application root URL | `http://localhost:3000` / `https://ameerperfumes.pk` |
| `NEXT_PUBLIC_APP_URL` | Yes | Both | Publicly accessible URL for client fetch calls | `http://localhost:3000` / `https://ameerperfumes.pk` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Yes | Both | Cloudinary CDN Cloud Name | `ameer-perfumes` |
| `CLOUDINARY_API_KEY` | Yes | Both | Cloudinary API Key | `123456789012345` |
| `CLOUDINARY_API_SECRET` | Yes | Both | Cloudinary API Secret (server-only) | `abcde_SecretKey12345` |
| `INITIAL_ADMIN_EMAIL` | Optional | Development / Setup | Initial administrator setup email | `concierge@ameerperfumes.pk` |
| `INITIAL_ADMIN_PASSWORD` | Optional | Development / Setup | Initial administrator password | `StrongPassword2026!` |

---

## 2. Generating Secure Secrets

To generate a cryptographically strong `AUTH_SECRET`:

```bash
# Using OpenSSL (Terminal / Git Bash)
openssl rand -base64 32

# Or using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 3. Security Guidelines for Secrets

1. **Never commit `.env` or `.env.local` to Git.** Verify `.gitignore` contains `.env*`.
2. **Never expose `CLOUDINARY_API_SECRET` to the browser.** Only prefix client-safe variables with `NEXT_PUBLIC_`.
3. **Use unique database credentials for production.** Do not reuse local credentials on Hostinger.

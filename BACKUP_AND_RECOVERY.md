# BACKUP_AND_RECOVERY.md — Disaster Recovery & Backup Runbook

> **Project:** Ameer Perfumes  
> **Updated:** 2026-11-02  

---

## 1. Backup Strategy Overview

Ameer Perfumes requires regular snapshots of two core state repositories:
1. **MariaDB Relational Database:** Order history, customer accounts, product catalog, inventory movements, coupon records, and audit logs.
2. **Cloudinary Asset Storage:** Product flacon photographs and marketing banners.

---

## 2. MariaDB Backup Automation

### 2.1. Manual Database Dump (`mysqldump`)

To generate an instantaneous SQL snapshot:

```bash
# Windows / Local
mysqldump -u root -p ameer_perfumes > backups/ameer_perfumes_$(date +%Y%m%d_%H%M%S).sql

# Hostinger SSH (Linux)
mysqldump -u u123456789_admin -p u123456789_ameer > backups/backup_$(date +%Y%m%d_%H%M%S).sql
```

### 2.2. Automated Cron Job (Hostinger hPanel)

In **Hostinger hPanel &rarr; Advanced &rarr; Cron Jobs**, configure a daily backup:

```bash
0 3 * * * mysqldump -u u123456789_admin -p'YourStrongPassword' u123456789_ameer | gzip > /home/u123456789/backups/db_$(date +\%Y\%m\%d).sql.gz
```

---

## 3. Database Restoration Runbook

In the event of database corruption or disaster recovery:

```bash
# Decompress snapshot if gzipped
gunzip backups/backup_20261102.sql.gz

# Restore snapshot to MariaDB
mysql -u u123456789_admin -p u123456789_ameer < backups/backup_20261102.sql

# Re-run migrations to ensure schema alignment
npx prisma migrate deploy
```

---

## 4. Media Asset Recovery (Cloudinary)

- Cloudinary maintains high availability and multi-region replication by default.
- For off-site archival, periodic exports of all assets in the `ameer-perfumes/products` folder can be scheduled using the Cloudinary Backup add-on or CLI sync.

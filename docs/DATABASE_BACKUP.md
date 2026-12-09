# MongoDB Backup and Restore

These scripts use the official MongoDB Database Tools (`mongodump`, `mongorestore`, and `sha256sum`). Install the database tools on the machine where the commands will run.

## Create a backup

Run from the repository root:

```bash
MONGO_URI="mongodb://..." BACKUP_DIR="./backups" bash scripts/backup-db.sh
```

The script creates a timestamped compressed archive and a SHA-256 checksum file. Keep backups outside the application container and copy them to encrypted, access-controlled storage.

## Restore a backup

Restoring is destructive for collections included in the archive. First verify the target URI and backup checksum, then run:

```bash
MONGO_URI="mongodb://..." bash scripts/restore-db.sh ./backups/inventory-YYYYMMDDTHHMMSSZ.archive.gz
```

The script requires the operator to type `RESTORE` before invoking `mongorestore --drop`. Test restores against a separate staging database before using a production target.

## Operational recommendations

- Schedule backups according to the business recovery-point objective.
- Encrypt backup files at rest and during transfer.
- Restrict access to backup archives and MongoDB credentials.
- Retain multiple restore points in a separate storage location.
- Perform periodic restore drills and record the measured recovery time.
- Do not commit backup archives, checksums, credentials, or production connection strings to Git.

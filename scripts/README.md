# Scripts

Utility scripts for deployment, backup, and post-deploy verification.

| Script | Purpose | Usage |
|---|---|---|
| [`deploy.sh`](./deploy.sh) | Deploy to a chosen platform (vercel / netlify / railway / fly / docker / k8s) | `./deploy.sh vercel` |
| [`backup.sh`](./backup.sh) | Dump DB + mirror Storage to S3 with 14-day retention | `SUPABASE_DB_URL=… ./backup.sh` |
| [`health-check.sh`](./health-check.sh) | Smoke-test a deployment | `./health-check.sh https://app.example.com` |

All scripts are POSIX-bash, exit non-zero on any failure, and work in CI.

## Local install

```bash
chmod +x scripts/*.sh
```

## CI usage

```yaml
- name: Post-deploy smoke
  run: ./scripts/health-check.sh https://${{ steps.deploy.outputs.url }}
```

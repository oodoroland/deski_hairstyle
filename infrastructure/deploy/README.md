# Deploying Deski

Deski runs as its own Docker Compose project (`deski`) on a server shared with
other products. The server's nginx takes the two domains and forwards them to
the containers on 127.0.0.1; nothing else is published. Images are built and
scanned by GitHub Actions and pulled by the server, which never builds.

```
browser  ->  nginx (443, TLS)  ->  127.0.0.1:3010  web  ->  api:4000 (Docker network)
                               ->  127.0.0.1:4010  api  ->  db:5432 (internal network, no internet)
```

## One-time setup

### GitHub

1. Repository variable `NEXT_PUBLIC_API_URL` = `https://api.deski.oodoroland.com`
   (Settings, Secrets and variables, Actions, Variables). It is built into the web image.
2. A fine-grained token for the server with **read:packages** only, to pull images.

### DNS

A records for `deski` and `api.deski` (under oodoroland.com) to the server's IP.

### Server

Needs Docker Engine with the Compose plugin, nginx with certbot, and for backups
`age` and `rclone`. Docker commands run with `sudo`: the `docker` group would be
root without a password. `/opt/deski` and its secrets belong to root. On
Ubuntu's own Docker package, Compose is separate: `sudo apt install docker-compose-v2`.

```bash
sudo mkdir -p /opt/deski
# Copy this folder's files to /opt/deski (scp to your home, then sudo cp), then:
cd /opt/deski
sudo cp env.example .env
for f in db api web backup; do sudo cp "$f.env.example" "$f.env"; done
sudo chmod 600 *.env
echo "<token>" | sudo docker login ghcr.io -u <github user> --password-stdin
```

Edit the env files with `sudo nano <file>`.

Fill in the env files. Every secret is new, generated on the server:

| Value | Where | How |
|---|---|---|
| Postgres password | `db.env`, and inside `DATABASE_URL` in `api.env` | `openssl rand -hex 24` |
| `REVALIDATE_SECRET` | `api.env` and `web.env`, the same value | `openssl rand -hex 32` |
| Cloudinary keys | `api.env` | the production Cloudinary account |
| Backup key and remote | `backup.env` | see Backups |

Check `WEB_PORT` and `API_PORT` in `.env` are free: `sudo ss -tlnp | grep -E ':(3010|4010) '`.

### nginx and HTTPS

```bash
sudo cp nginx/deski.conf /etc/nginx/sites-available/deski.conf
# One certificate for both names; certbot uses nginx for the challenge.
sudo certbot certonly --nginx -d deski.oodoroland.com -d api.deski.oodoroland.com
sudo ln -s /etc/nginx/sites-available/deski.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

`nginx -t` must pass before the reload, so the other products are never affected
by a mistake here. Renewal is certbot's own timer (`systemctl list-timers | grep certbot`).

## Releasing

On your machine, from `main` once CI is green:

```bash
git tag v1.0.0 && git push origin v1.0.0
```

The Release workflow runs the tests, builds `deski-api`, `deski-api-migrate` and
`deski-web`, scans each and pushes them tagged `v1.0.0`. Then on the server:

```bash
cd /opt/deski && sudo ./deploy.sh v1.0.0
```

It pulls, backs up the database, applies migrations, starts the API and waits
until it is healthy, then the web. A failed step stops the release and the
running version keeps serving. Releases are listed in `releases.log`.

### First release only

```bash
sudo docker compose run --rm -it api node dist/scripts/create-owner.js
```

Then in the dashboard: Settings (shop details, WhatsApp, logo), and in
Cloudinary the notification URL `https://api.deski.oodoroland.com/webhooks/cloudinary`.

### Rolling back

`sudo ./deploy.sh <previous tag>` (see `releases.log`). Migrations only go forward,
so each must keep the previous release working: add columns and tables first,
remove old ones in a later release. If a migration itself was the problem,
restore the backup taken just before it (below).

## Backups

Nightly, an encrypted copy goes to Cloudflare R2; the last 7 stay on the server
too, and every release keeps one taken just before it.

1. On your own machine: `age-keygen -o deski-backup.key`. The private key goes
   in the password manager, never on the server; the public key (`age1...`) goes
   in `backup.env` as `BACKUP_AGE_RECIPIENT`.
2. R2: a bucket (e.g. `deski-backups`) with a lifecycle rule deleting objects
   after 30 days, and an API token limited to that bucket.
3. `sudo rclone config` (root's config, as cron runs as root): an S3 remote, provider Cloudflare, named `r2`. Set
   `BACKUP_REMOTE=r2:deski-backups`.
4. Cron (`sudo crontab -e`), 02:30 every night:
   `30 2 * * * /opt/deski/backup.sh >>/opt/deski/backups/backup.log 2>&1`
5. Optional: a healthchecks.io check as `BACKUP_HEARTBEAT_URL`, so a missed night alerts.

### Restoring

Practise this once before real orders, and after any change to the backup setup.

```bash
# From R2 (on a machine with the private key):
rclone copy r2:deski-backups/<file>.age . && age -d -i deski-backup.key -o deski.dump <file>.age
# Into the database (stops the app first, so nothing writes meanwhile):
sudo docker compose stop web api
sudo docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' < deski.dump
sudo docker compose start api web
```

## Monitoring

An uptime monitor (UptimeRobot, Better Stack or healthchecks.io, alerts to
email or Telegram) on:

- `https://deski.oodoroland.com/` (the shop answers)
- `https://api.deski.oodoroland.com/health/ready` (the API reaches its database)

Logs: `sudo docker compose logs -f api` (JSON, one line per request). Each container
keeps at most 50 MB of logs. Disk: alert above 80% (`df -h`), as Postgres stops
when the disk fills.

## Server checklist (shared with the other products: confirm, do not assume)

- SSH by key only (`PasswordAuthentication no`), no root login
- Firewall allows 22, 80 and 443 only (`sudo ufw status`). Docker publishes
  around ufw, which is why every port here is bound to 127.0.0.1
- Automatic security updates (`unattended-upgrades`)
- Nobody is in the `docker` group (`getent group docker`): it is root-equivalent

## Before real customers

- Demo products and AliExpress photos removed
- Owner account created; a test order recorded, paid and cancelled from the dashboard
- A shared style link opened on a phone (WhatsApp preview, photos, video)
- One backup restored somewhere else and checked

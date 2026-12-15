# Deploying to a VPS

One Ubuntu 24.04 server in Singapore runs everything: Caddy serves the shop (`dist/`) and the admin (`dist-admin/`), gets HTTPS certificates, and passes `/api` to the Node API on `127.0.0.1:3001`. Cloudflare sits in front for DNS and gates the admin host. The database is MongoDB Atlas (Singapore) or MongoDB on the same server (see the end).

Files in this folder:

- `Caddyfile`: goes to `/etc/caddy/Caddyfile`
- `gustavo-api.service`: goes to `/etc/systemd/system/`
- `api.env.example`: copy to `/etc/gustavo/api.env` and fill in

## 1. Server and DNS

1. Create the server: Ubuntu 24.04, Singapore region, at least 2 GB RAM (the build runs on it). Add your SSH key.
2. In Cloudflare DNS, add `A` records for `@`, `www` and `admin` pointing at the server's IP. Set them to **DNS only** (grey cloud) for now, so Caddy can get its certificates.
3. On the server, as root:

```bash
apt update && apt upgrade -y
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
adduser --system --group --home /srv/gustavo --shell /bin/bash gustavo
chmod 755 /srv/gustavo
```

## 2. Node, Caddy, git

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs git debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list
apt update && apt install -y caddy
node -v
```

`node -v` must print 22.12 or later.

## 3. Code

1. Make a read-only deploy key:

```bash
sudo -Hu gustavo ssh-keygen -t ed25519 -N "" -f /srv/gustavo/.ssh/id_ed25519
cat /srv/gustavo/.ssh/id_ed25519.pub
```

2. On GitHub: repo → Settings → Deploy keys → Add, paste the key, leave write access off.
3. Clone and build:

```bash
sudo -Hu gustavo git clone git@github.com:odessan/gustavo-coffee-roastery.git /srv/gustavo/app
cd /srv/gustavo/app
sudo -Hu gustavo npm ci
sudo -Hu gustavo npm ci --prefix server
sudo -Hu gustavo npm run build
```

## 4. Database (Atlas)

1. In Atlas, create a cluster in AWS Singapore (`ap-southeast-1`).
2. Database Access: add a user with read/write on the `gustavo` database.
3. Network Access: allow only the server's IP.
4. Copy the connection string and put the database name in the path: `mongodb+srv://USER:PASS@CLUSTER/gustavo?retryWrites=true&w=majority`.

## 5. Settings

```bash
mkdir -p /etc/gustavo
cp /srv/gustavo/app/deploy/api.env.example /etc/gustavo/api.env
chmod 600 /etc/gustavo/api.env
openssl rand -hex 32
nano /etc/gustavo/api.env
```

Fill in every empty value. `LINK_SECRET` is the output of `openssl rand -hex 32`. Keep `MIDTRANS_PRODUCTION=false` with sandbox keys until Midtrans approves the account. The API refuses to start in production while any required value is missing, and says which.

## 6. Start the API

```bash
cp /srv/gustavo/app/deploy/gustavo-api.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now gustavo-api
curl -s http://127.0.0.1:3001/api/health
```

If the health check fails, read the log: `journalctl -u gustavo-api -n 50`.

Create the first admin (asks for a password):

```bash
systemd-run --pty --uid=gustavo -p EnvironmentFile=/etc/gustavo/api.env -p WorkingDirectory=/srv/gustavo/app/server npm run add-admin -- name@example.com
```

Only if the shop should start with the sample catalogue, run the same command with `npm run seed` in place of `npm run add-admin -- …`.

## 7. Start Caddy

```bash
cp /srv/gustavo/app/deploy/Caddyfile /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile
systemctl reload caddy
```

Open https://gustavocoffeeroastery.com and https://admin.gustavocoffeeroastery.com. Both should load with a valid certificate. If not: `journalctl -u caddy -n 50`.

## 8. Cloudflare

1. DNS: switch `@`, `www` and `admin` to **Proxied** (orange cloud).
2. SSL/TLS → Overview: **Full (strict)**.
3. SSL/TLS → Edge Certificates: turn **Always Use HTTPS** off. Caddy already redirects to HTTPS, and certificate renewal needs plain HTTP to reach the server.
4. Zero Trust → Access → Applications → Add → Self-hosted: domain `admin.gustavocoffeeroastery.com`, policy Allow, Include → Emails → the staff addresses. Staff then sign in with a one-time code sent to their email.

The Caddyfile trusts Cloudflare's IP ranges to pass on each visitor's real address (`CF-Connecting-IP`), so rate limits work per visitor. Compare the list with https://www.cloudflare.com/ips/ about once a year.

## 9. Outside services

- Midtrans dashboard → Payment notification URL: `https://gustavocoffeeroastery.com/api/payments/midtrans/notification`.
- Brevo: add its SPF and DKIM records to the domain in Cloudflare DNS (DNS only), and verify the `MAIL_FROM` sender.
- Turn on the VPS provider's automatic backups.

## Updating

```bash
cd /srv/gustavo/app && sudo -Hu gustavo git pull && sudo -Hu gustavo npm ci && sudo -Hu gustavo npm ci --prefix server && sudo -Hu gustavo npm run build && systemctl restart gustavo-api
```

If the Caddyfile or service file changed, copy it again and run `systemctl reload caddy` or `systemctl daemon-reload` first.

## Option: MongoDB on the same server

The API needs no transactions or replica set, so a single MongoDB works. Use at least 4 GB RAM. You then own backups: without a copy off the server, a lost server means lost orders.

```bash
curl -fsSL https://www.mongodb.org/static/pgp/server-8.0.asc | gpg --dearmor -o /usr/share/keyrings/mongodb-server-8.0.gpg
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-8.0.gpg ] https://repo.mongodb.org/apt/ubuntu noble/mongodb-org/8.0 multiverse" | tee /etc/apt/sources.list.d/mongodb-org-8.0.list
apt update && apt install -y mongodb-org
systemctl enable --now mongod
```

MongoDB listens on `127.0.0.1` only by default. Keep it that way, and do not open port 27017 in the firewall. Set `MONGO_URL=mongodb://127.0.0.1:27017/gustavo`.

Nightly backup, kept for 14 days (add with `crontab -e` as root):

```
0 3 * * * mkdir -p /var/backups/gustavo && mongodump --uri=mongodb://127.0.0.1:27017/gustavo --gzip --archive=/var/backups/gustavo/$(date +\%F).gz && find /var/backups/gustavo -mtime +14 -delete
```

The provider's automatic backups copy these files off the server. Restore one with `mongorestore --gzip --archive=FILE --drop`.

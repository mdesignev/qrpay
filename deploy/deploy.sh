#!/bin/sh
# Builds and (re)starts QRPAY on the VPS. Runs inside the helper container defined in
# deploy/helper-compose.yml (docker CLI + the host's Docker socket). Idempotent.
set -eu
BRANCH="${BRANCH:-main}"
DIR=/opt/stacks/qrpay
apk add --no-cache git openssl >/dev/null

if [ ! -d "$DIR/src/.git" ]; then
  git clone -q --depth 1 -b "$BRANCH" https://github.com/mdesignev/qrpay.git "$DIR/src"
else
  git -C "$DIR/src" fetch -q --depth 1 origin "$BRANCH" && git -C "$DIR/src" reset -q --hard "origin/$BRANCH"
fi
echo "commit: $(git -C "$DIR/src" log --oneline -1)"

# First run only: generate the secrets file (kept on the server, never in Git).
if [ ! -f "$DIR/.env" ]; then
  umask 077
  cat > "$DIR/.env" <<ENV
DB_OWNER_PASSWORD=$(openssl rand -hex 24)
DB_APP_PASSWORD=$(openssl rand -hex 24)
SESSION_SECRET=$(openssl rand -hex 32)
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=c7d870001@smtp-brevo.com
SMTP_PASS=
MAIL_FROM=QRPAY <no-reply@qrpay.mohameddesign.com>
BILLING_INSTAPAY=mohamed35697@instapay
BILLING_WALLET=01022408200
BILLING_HOLDER=MOHAMED SALAH ABDELLATIF ELSAYED
ADMIN_EMAILS=
SHOWCASE_SLUG=
ENV
  echo "created $DIR/.env"
fi

docker build -q -t qrpay-web:latest -f "$DIR/src/deploy/Dockerfile" "$DIR/src" >/dev/null && echo "image built"
cp "$DIR/src/deploy/compose.yml" "$DIR/compose.yml"
docker compose -p qrpay -f "$DIR/compose.yml" --env-file "$DIR/.env" up -d 2>&1 | tail -5

# Route the subdomain through the shared Caddy once: back up, append, validate, reload; restore on failure.
CF=/opt/stacks/core/Caddyfile
if ! grep -q "qrpay.mohameddesign.com" "$CF"; then
  cp "$CF" "$CF.bak-qrpay-$(date +%Y%m%d%H%M%S)"
  cat >> "$CF" <<'CADDY'

qrpay.mohameddesign.com {
	encode zstd gzip
	reverse_proxy qrpay-web-1:3000
}
CADDY
  if docker exec core-caddy-1 caddy validate --config /etc/caddy/Caddyfile >/dev/null 2>&1; then
    docker exec core-caddy-1 caddy reload --config /etc/caddy/Caddyfile && echo "caddy reloaded"
  else
    echo "caddy config invalid, restoring backup"
    cp "$(ls -t "$CF".bak-qrpay-* | head -1)" "$CF"
    exit 1
  fi
fi
echo DEPLOY_DONE

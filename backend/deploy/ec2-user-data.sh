#!/bin/bash
# Script de arranque (user data) para una instancia EC2 con Amazon Linux 2023.
# Instala Node.js 24, descarga el repositorio y deja la API corriendo en el puerto 80
# como servicio de systemd (se reinicia sola si falla o si se reinicia la instancia).
set -euxo pipefail

REPO="https://github.com/noemihernandez5062-create/examenfinal_desarrollo_movil_Anayeli.git"
APP_DIR=/opt/inspecta
NODE_VERSION=v24.23.0

dnf install -y git tar xz

# Node.js 24 (incluye node:sqlite)
curl -fsSL "https://nodejs.org/dist/${NODE_VERSION}/node-${NODE_VERSION}-linux-x64.tar.xz" -o /tmp/node.tar.xz
mkdir -p /usr/local/lib/nodejs
tar -xJf /tmp/node.tar.xz -C /usr/local/lib/nodejs
ln -sf /usr/local/lib/nodejs/node-${NODE_VERSION}-linux-x64/bin/node /usr/local/bin/node
ln -sf /usr/local/lib/nodejs/node-${NODE_VERSION}-linux-x64/bin/npm /usr/local/bin/npm

# Código
git clone "$REPO" "$APP_DIR"
cd "$APP_DIR/backend"
npm ci --omit=dev

cat > .env <<EOF
PORT=80
JWT_SECRET=$(openssl rand -hex 32)
JWT_EXPIRES_IN=8h
CARNE=3508
EOF

chown -R ec2-user:ec2-user "$APP_DIR"

cat > /etc/systemd/system/inspecta.service <<'EOF'
[Unit]
Description=API InspectaApp
After=network-online.target
Wants=network-online.target

[Service]
User=ec2-user
WorkingDirectory=/opt/inspecta/backend
ExecStart=/usr/local/bin/node src/server.js
Restart=always
RestartSec=3
AmbientCapabilities=CAP_NET_BIND_SERVICE
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now inspecta

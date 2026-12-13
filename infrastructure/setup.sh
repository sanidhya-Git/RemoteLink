#!/bin/bash
# RemoteLink VPS Setup Script
# Run on a fresh Ubuntu 22.04/24.04 VPS as root
# Usage: curl -sL <url>/setup.sh | bash
# Or: chmod +x setup.sh && ./setup.sh

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[RemoteLink]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

[[ $EUID -ne 0 ]] && error "Run as root: sudo bash setup.sh"

SERVER_HOST=$(curl -s ifconfig.me || hostname -I | awk '{print $1}')
log "Detected server IP: $SERVER_HOST"

log "Updating system packages..."
apt-get update -qq
apt-get upgrade -y -qq

log "Installing Docker..."
if ! command -v docker &>/dev/null; then
    curl -fsSL https://get.docker.com | sh
    systemctl enable docker
    systemctl start docker
fi

log "Installing Docker Compose..."
if ! command -v docker-compose &>/dev/null; then
    apt-get install -y docker-compose-plugin
fi

log "Opening firewall ports..."
if command -v ufw &>/dev/null; then
    ufw allow 22/tcp
    ufw allow 3001/tcp   # RemoteLink backend
    ufw allow 21115/tcp  # RustDesk NAT test
    ufw allow 21116/tcp  # RustDesk ID server (TCP)
    ufw allow 21116/udp  # RustDesk ID server (UDP)
    ufw allow 21117/tcp  # RustDesk relay
    ufw allow 21118/tcp  # RustDesk websocket
    ufw allow 21119/tcp  # RustDesk websocket relay
    ufw --force enable
    log "UFW firewall configured"
fi

mkdir -p /opt/remotelink
cd /opt/remotelink

JWT_SECRET=$(openssl rand -hex 64)
log "Generated JWT secret"

cat > .env <<EOF
JWT_SECRET=${JWT_SECRET}
SERVER_HOST=${SERVER_HOST}
CORS_ORIGIN=*
EOF

log "Copying docker-compose..."
cp -f "$(dirname "$0")/docker-compose.yml" /opt/remotelink/docker-compose.yml

log "Starting services..."
docker compose up -d

sleep 5

if docker compose ps | grep -q "Up"; then
    log ""
    log "============================================="
    log "RemoteLink VPS Setup Complete!"
    log "============================================="
    log ""
    log "Server IP: $SERVER_HOST"
    log ""
    log "Services running:"
    log "  - RemoteLink Backend: http://$SERVER_HOST:3001"
    log "  - RustDesk hbbs (ID server): $SERVER_HOST:21116"
    log "  - RustDesk hbbr (relay):     $SERVER_HOST:21117"
    log ""
    log "Configure the desktop app:"
    log "  Backend URL:          http://$SERVER_HOST:3001"
    log "  RustDesk Server Host: $SERVER_HOST"
    log ""
    log "JWT Secret (save this!): $JWT_SECRET"
    log "Stored in: /opt/remotelink/.env"
else
    error "Some services failed to start. Check: docker compose logs"
fi

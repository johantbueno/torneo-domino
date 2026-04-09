# Coolify + Firebase + GitHub Integration Skill

## Overview
Complete guide for integrating Coolify deployment platform with Firebase backend services and GitHub repositories for automated, production-grade deployments with real-time synchronization.

## Prerequisites

### Required Accounts & Services
- **Coolify Instance**: Running on VPS with admin access (typically on ports 80/443)
- **Firebase Project**: Active project with:
  - Firebase Authentication enabled
  - Firestore database configured
  - Service Account credentials downloaded
- **GitHub Repository**: Monorepo with Docker configuration
- **Domain**: Configured DNS pointing to your VPS

### Required Credentials
1. **Coolify API Token**: Generate from Coolify Settings → API
2. **GitHub Personal Access Token**: With `repo`, `admin:repo_hook` scopes
3. **Firebase Service Account JSON**: Downloaded from Firebase Console → Project Settings → Service Accounts
4. **SSH Key Pair**: For Git deployment (optional but recommended)

---

## Part 1: Coolify Application Setup

### Step 1.1: Access Coolify Dashboard
```bash
# SSH into your VPS
ssh root@YOUR_VPS_IP

# Coolify runs on port 3000 (internal), accessible via reverse proxy on 443/80
# Navigate to: https://your-domain.com/admin or https://your-ip:3000
```

### Step 1.2: Create New Application in Coolify

1. **Dashboard → New Application**
2. **Select Deployment Type**: Docker Compose
3. **Name**: `fededomino-prod`
4. **Select Network**: Create new or use existing `fededomino-network`

### Step 1.3: Configure Git Source

1. **Source Type**: GitHub Repository
2. **Authentication**: 
   - Select "GitHub App" or "Personal Access Token"
   - Paste your GitHub PAT (requires `repo` + `admin:repo_hook` scopes)
3. **Repository**: `username/fededomino-repo`
4. **Branch**: `main` (or your production branch)
5. **Build Pack**: Docker Compose
6. **Docker Compose File Path**: `./docker-compose.yml`

### Step 1.4: Configure Environment Variables in Coolify

In Coolify Application Settings → Environment Variables, add:

```
# Frontend Build Arguments
VITE_FIREBASE_API_KEY=AIzaSyCI1FiuPt4bIVKZGN7sLfm-dMbKWgn0tBw
VITE_FIREBASE_AUTH_DOMAIN=fededomino.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=fededomino
VITE_FIREBASE_STORAGE_BUCKET=fededomino.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=36070337190
VITE_FIREBASE_APP_ID=1:36070337190:web:a870add454fc478ad37b00
VITE_SERVER_URL=https://fededomino.fededodo.org

# Backend Configuration
NODE_ENV=production
PORT=4000
CLIENT_URL=https://fededomino.fededodo.org
SERVER_URL=https://fededomino.fededodo.org
FIREBASE_PROJECT_ID=fededomino

# Firebase Service Account (complete JSON)
FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"fededomino",...}
```

⚠️ **CRITICAL**: The `FIREBASE_SERVICE_ACCOUNT` must be the complete JSON from Firebase Console, not truncated.

---

## Part 2: Domain & SSL Configuration

### Step 2.1: Configure Domain Routing in Coolify

1. **Application Settings → Domains**
2. **Add Domain**: `fededomino.fededodo.org`
3. **Path Routing** (if using single domain):
   - `/` → Port `5173` (Frontend)
   - `/api` → Port `4000` (Backend)
   - `/socket.io` → Port `4000` (Backend WebSocket)

### Step 2.2: Enable SSL/TLS

1. **Domains → SSL Settings**
2. **Certificate Type**: Let's Encrypt
3. **Auto-renewal**: Enabled
4. **Coolify will automatically**:
   - Generate certificate
   - Configure reverse proxy
   - Handle renewal 30 days before expiry

---

## Part 3: Firebase Integration

### Step 3.1: Download Service Account

1. **Firebase Console** → Your Project
2. **Settings (⚙️) → Service Accounts**
3. **Click "Generate New Private Key"**
4. Save the JSON file securely

### Step 3.2: Extract and Format Service Account

The JSON file contains fields like:
```json
{
  "type": "service_account",
  "project_id": "fededomino",
  "private_key_id": "...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-...",
  "client_id": "...",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/..."
}
```

### Step 3.3: Set Environment Variable

In Coolify, paste the entire JSON as `FIREBASE_SERVICE_ACCOUNT`:
```
FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"fededomino",...complete JSON...}
```

### Step 3.4: Verify Firebase Connectivity

After deployment, SSH into the backend container and check logs:
```bash
# Get container ID
docker ps | grep fededomino

# View logs
docker logs <container_id>

# Should show: "[Firebase] ✅ Admin SDK inicializado correctamente"
```

---

## Part 4: GitHub Webhook & Automated Deployment

### Step 4.1: Enable GitHub Webhook in Coolify

1. **Application Settings → Git Webhook**
2. **Webhook URL**: Coolify displays this automatically
3. **Secret**: Copy and verify matches GitHub

### Step 4.2: Configure GitHub Repository Webhook

1. **GitHub Repo → Settings → Webhooks**
2. **Add Webhook**
3. **Payload URL**: Copy from Coolify (step 4.1)
4. **Content Type**: `application/json`
5. **Events**: Push events only (for automatic deploys on main branch)
6. **Active**: ✓ Checked

### Step 4.3: Test Webhook

```bash
# Make a small commit to main branch
git add .
git commit -m "test: webhook trigger"
git push origin main

# Coolify automatically detects the push
# Within seconds: pulls latest code, rebuilds containers, deploys
# Check Coolify Dashboard → Application → Logs for build progress
```

---

## Part 5: Deployment Monitoring & Maintenance

### Step 5.1: Configure Alerts

In Coolify:
1. **Settings → Notifications**
2. **Add Webhook** (Discord, Slack, or custom)
3. **Events**: Container crash, deployment failed

### Step 5.2: Monitor Resources

```bash
# SSH to VPS
ssh root@YOUR_VPS_IP

# Check container status
docker ps | grep fededomino

# View real-time resource usage
docker stats $(docker ps --filter "name=fededomino" -q)

# Check application logs
docker logs --follow <container_id>
```

### Step 5.3: Automatic Database Backups

Coolify manages Docker volumes. To backup Firestore:
1. **Firebase Console → Backup & Restore**
2. **Set automatic daily backups**
3. **Retention**: 7 days minimum

### Step 5.4: Health Checks

Coolify automatically monitors:
- Container status (restart on failure)
- Memory/CPU limits
- Log output for errors

Configure in Application Settings:
- **Health Check URL** (if your app exposes `/health`): 
  ```
  https://fededomino.fededodo.org/health
  ```
- **Check Interval**: 30 seconds
- **Timeout**: 10 seconds
- **Retries**: 3

---

## Part 6: Troubleshooting

### Issue: "Service Unavailable" / 503 Error

**Causes**:
1. Container not running → Check `docker ps`
2. Port mismatch → Verify docker-compose.yml ports match Coolify routing
3. Firebase not initialized → Check logs for `[Firebase]` messages

**Fix**:
```bash
# Restart container
docker restart <container_id>

# Or trigger full redeploy from Coolify Dashboard
```

### Issue: Firebase "Invalid Service Account"

**Causes**:
1. Incomplete JSON in environment variable
2. Escaped newlines in `private_key` field
3. Missing fields (private_key_id, client_email)

**Fix**:
1. Re-download service account from Firebase Console
2. Ensure full, unescaped JSON in `FIREBASE_SERVICE_ACCOUNT`
3. Verify all required fields present: `type`, `project_id`, `private_key`, `client_email`

### Issue: WebSocket Connection Fails

**Causes**:
1. Socket.io routing not configured in Coolify
2. CORS headers missing

**Fix in Coolify**:
```
/socket.io → localhost:4000 (ensure WebSocket upgrade enabled)
```

In `nginx-http.conf`:
```nginx
location /socket.io {
    proxy_pass http://backend/socket.io;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "Upgrade";
}
```

### Issue: "Port 4000 already in use"

**Cause**: Multiple containers trying to use same port

**Fix**:
```bash
# Kill process on port 4000
lsof -ti:4000 | xargs kill -9

# Or change port in docker-compose.yml and Coolify routing
```

---

## Part 7: Production Checklist

Before going live:

- [ ] Coolify application created and configured
- [ ] All environment variables set (VITE_*, FIREBASE_*, NODE_ENV)
- [ ] Domain DNS points to VPS
- [ ] SSL certificate generated (Let's Encrypt)
- [ ] GitHub webhook configured
- [ ] Firebase service account credentials complete and verified
- [ ] First deployment successful (check Docker logs)
- [ ] Both frontend (5173) and backend (4000) running
- [ ] Reverse proxy routes correctly (test via domain)
- [ ] Firebase initialized: "[Firebase] ✅ Admin SDK inicializado correctamente"
- [ ] Socket.io connected: "[Server] Socket.io listo"
- [ ] Database accessible: "[DB] Conectado a Firebase"
- [ ] Health monitoring enabled in Coolify
- [ ] Backup strategy configured
- [ ] Team members have access to:
  - [ ] Coolify admin dashboard
  - [ ] GitHub repository
  - [ ] Firebase Console

---

## Quick Reference: Common Commands

```bash
# SSH to VPS
ssh root@YOUR_VPS_IP

# View Coolify dashboard
# Access: https://your-domain/admin or https://your-ip:3000

# Check container status
docker ps | grep fededomino

# View application logs
docker logs --follow <container_id> | grep -E "\[Server\]|\[Firebase\]|\[DB\]"

# Restart single container
docker restart <container_id>

# Trigger full redeploy (push to main branch)
git push origin main

# Verify domain routing
curl -I https://fededomino.fededodo.org
curl -I https://fededomino.fededodo.org/api/health
curl -I https://fededomino.fededodo.org/socket.io
```

---

## Support & Next Steps

1. **First Deployment**: 
   - Push code to GitHub main branch
   - Webhook triggers automatic deployment
   - Monitor Coolify logs for build progress

2. **Ongoing Maintenance**:
   - Coolify handles SSL renewal automatically
   - Docker containers auto-restart on failure
   - Firestore backups run daily

3. **Scaling**:
   - Monitor resource usage in Coolify
   - Increase container limits if needed
   - Consider database replication for high availability

4. **Security**:
   - Rotate Firebase service account keys quarterly
   - Use GitHub branch protection rules
   - Enable two-factor authentication on all accounts
   - Restrict Coolify API token scope to minimum required

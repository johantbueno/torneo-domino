# Quick Start: Deploy FEDEDOMINO with Coolify + Firebase + GitHub

**5-minute setup for production deployment with automated CI/CD**

## 1. Prepare Your Credentials

### Firebase Service Account (Backend)
```bash
# Download from: Firebase Console → Settings → Service Accounts → Generate Private Key
# Save as: firebase-key.json

# Convert to single-line JSON (for environment variable)
cat firebase-key.json | jq -c . > firebase-key-oneline.json
```

### GitHub Personal Access Token
```bash
# Create at: github.com/settings/tokens → Generate new token
# Scopes: repo, admin:repo_hook
# Copy token to clipboard
```

## 2. Deploy on Coolify

### Access Coolify
```
https://YOUR_VPS_IP:3000
# Or via Coolify proxy (if already configured)
```

### Create Application
1. **Dashboard** → **New Application**
2. **Name**: `fededomino-prod`
3. **Type**: Docker Compose
4. **Source**: GitHub
   - Paste your Personal Access Token
   - Select: `yourusername/fededomino-repo`
   - Branch: `main`
   - Docker Compose Path: `./docker-compose.yml`

### Set Environment Variables
Copy-paste into Coolify **Application Settings → Environment Variables**:

```
VITE_FIREBASE_API_KEY=AIzaSyCI1FiuPt4bIVKZGN7sLfm-dMbKWgn0tBw
VITE_FIREBASE_AUTH_DOMAIN=fededomino.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=fededomino
VITE_FIREBASE_STORAGE_BUCKET=fededomino.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=36070337190
VITE_FIREBASE_APP_ID=1:36070337190:web:a870add454fc478ad37b00
VITE_SERVER_URL=https://fededomino.fededodo.org

NODE_ENV=production
PORT=4000
CLIENT_URL=https://fededomino.fededodo.org
SERVER_URL=https://fededomino.fededodo.org
FIREBASE_PROJECT_ID=fededomino
FIREBASE_SERVICE_ACCOUNT=<PASTE_FULL_JSON_HERE>
```

### Configure Domain & SSL
1. **Application Settings → Domains**
2. Add: `fededomino.fededodo.org`
3. **SSL**: Enable (Let's Encrypt automatic)
4. **Path Routing**:
   ```
   / → Port 5173 (Frontend)
   /api → Port 4000 (Backend)
   /socket.io → Port 4000 (WebSocket)
   ```

### Enable GitHub Webhook
1. **Application Settings → Git Webhook**
2. Copy webhook URL
3. **GitHub Repo → Settings → Webhooks → Add Webhook**
4. Paste URL, select "Push events"

## 3. Deploy

### First Deploy
```bash
# Just click "Deploy" in Coolify Dashboard
# Or push to main branch (auto-triggers via webhook)
git push origin main
```

### Monitor Deployment
1. **Coolify Dashboard** → **Application → Logs**
2. Wait for: `✅ Admin SDK inicializado correctamente`
3. Wait for: `✅ Socket.io listo`

### Test Production URL
```bash
curl https://fededomino.fededodo.org
# Should return HTML from frontend

curl https://fededomino.fededodo.org/api/health
# Should return your API health response
```

## 4. Continuous Deployment

**Future deployments are automatic**:
```bash
# Make changes locally
git add .
git commit -m "feature: add new tournament feature"
git push origin main

# Coolify webhook automatically:
# 1. Pulls latest code
# 2. Rebuilds Docker images
# 3. Restarts containers
# 4. Checks health
```

## Troubleshooting

| Issue | Fix |
|-------|-----|
| 503 Service Unavailable | Check `docker ps` in Coolify, restart containers |
| Firebase "Invalid Service Account" | Re-paste complete JSON (not truncated) |
| WebSocket fails | Verify `/socket.io` routing in Coolify, check CORS |
| SSL not working | Wait 2 minutes for Let's Encrypt certificate generation |
| Build fails | Check `docker-compose.yml` syntax, verify all ARG values |

## Files Needed in GitHub Repo

```
fededomino/
├── docker-compose.yml
├── .env                          # Or paste vars in Coolify
├── packages/
│   ├── client/
│   │   └── Dockerfile.client
│   ├── server/
│   │   ├── Dockerfile.server
│   │   └── src/
│   │       ├── middleware/firebase.ts
│   │       └── server.ts
│   └── shared/
│       └── src/
└── nginx-http.conf              # (Optional reference)
```

## What Coolify Manages Automatically

✅ Port 80/443 reverse proxy  
✅ SSL/TLS certificates (Let's Encrypt)  
✅ Certificate renewal  
✅ Container restart on failure  
✅ Docker network creation  
✅ GitHub webhook integration  
✅ Build & deployment logs  
✅ Health monitoring  

## Production Checklist

- [ ] Firebase service account downloaded and configured
- [ ] GitHub Personal Access Token created (repo + webhook scopes)
- [ ] Coolify application created with all env vars
- [ ] Domain DNS points to VPS
- [ ] First deployment successful (check logs)
- [ ] Both frontend and backend responding
- [ ] Firebase initialization message in logs
- [ ] WebSocket connection working
- [ ] GitHub webhook tested (push to main = auto-deploy)
- [ ] SSL certificate active (HTTPS working)
- [ ] Backups enabled in Firebase Console

## Next Steps

1. **Monitor logs** in Coolify for errors
2. **Set up alerts** (Coolify → Settings → Notifications)
3. **Test features** across frontend, API, real-time updates
4. **Review security**: Firebase rules, GitHub branch protection
5. **Plan backups**: Firebase automatic daily backups

## Documentation

For detailed configuration, troubleshooting, and advanced options, see:
- `COOLIFY_FIREBASE_GITHUB_SKILL.md` — Complete integration guide
- `DEPLOYMENT_GUIDE.md` — Architecture and deployment details
- Coolify Docs: https://coolify.io/docs
- Firebase Docs: https://firebase.google.com/docs

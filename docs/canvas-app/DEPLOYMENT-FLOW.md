# 🚀 Canvas App Deployment Flow

> How user-built apps go from "Generate" to live subdomain

## Two Deployment Paths

```
User builds app in GenCraft Pro
         │
         ├── Static app? (HTML/CSS/JS/React)
         │        │
         │        ▼
         │   Files → /var/www/apps/{slug}/
         │   NGINX wildcard serves it
         │   ZERO ports, ZERO processes
         │   {slug}.apps.onelastai.co ✅
         │
         └── Dynamic app? (Express/FastAPI/DB)
                  │
                  ▼
             Docker container built
             Container port auto-assigned
             NGINX proxies subdomain → container
             {slug}.apps.onelastai.co ✅
```

## Static Deployment (Current — Working)

### Backend: `deployToOnelastai()` in canvas-deploy-routes.js

```javascript
// 1. Slugify the subdomain name
const slug = subdomain.toLowerCase().replace(/[^a-z0-9-]/g, '-');

// 2. Create directory
const projectDir = `/var/www/apps/${slug}`;
fs.mkdirSync(projectDir, { recursive: true });

// 3. Write all files
for (const file of files) {
  fs.writeFileSync(`${projectDir}/${file.path}`, file.content);
}

// 4. Result: https://{slug}.apps.onelastai.co
```

### NGINX Wildcard Config (To Add)

```nginx
server {
    listen 443 ssl;
    server_name *.apps.onelastai.co;

    # Extract subdomain
    set $subdomain "";
    if ($host ~ ^(.+)\.apps\.onelastai\.co$) {
        set $subdomain $1;
    }

    # Serve from user's folder
    root /var/www/apps/$subdomain;
    index index.html;
    try_files $uri $uri/ /index.html;

    # Wildcard SSL (Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/apps.onelastai.co/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/apps.onelastai.co/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

### DNS Setup

```
Type: A
Name: *.apps
Value: 47.130.228.100 (server IP)
TTL: 300

Type: A
Name: apps
Value: 47.130.228.100
TTL: 300
```

### SSL (Wildcard Certificate)

```bash
sudo certbot certonly --dns-cloudflare \
  --dns-cloudflare-credentials /etc/cloudflare/credentials \
  -d "*.apps.onelastai.co" -d "apps.onelastai.co"
```

## Subdomain Availability Check

### Endpoint: `GET /api/canvas-builder/subdomains/check?subdomain=my-app`

```
Rules:
  ✓ 3-30 characters
  ✓ Lowercase alphanumeric + hyphens only: /^[a-z0-9-]+$/
  ✓ Not in reserved list: www, api, app, admin, mail, ftp, static, cdn, assets
  ✓ Unique in database (Prisma: subdomain String? @unique)

Response if available:     { success: true, available: true }
Response if taken:         { success: true, available: false, suggestion: "my-app-x7f2" }
Response if reserved:      { success: true, available: false, suggestion: "admin-app" }
```

## Database Records

### CanvasProject (tracks ownership)
```
id, userId, name, subdomain (unique), deploymentUrl, status, files
```

### CanvasDeployment (tracks each deploy)
```
id, projectId, subdomain, url, status (pending/live/failed),
type (static/container/serverless), containerImage, containerPort,
requestCount, bandwidthUsed, deployedAt
```

## Scaling Path

| Scale | Storage | Hosting | Cost |
|-------|---------|---------|------|
| 1-100 users | Local disk `/var/www/apps/` | NGINX static | $0 extra |
| 100-1,000 | S3 bucket | CloudFront CDN | ~$5/month |
| 1,000-10,000 | S3 + versioning | CloudFront multi-region | ~$20/month |
| 10,000+ | S3 + Lambda@Edge | CloudFront global | ~$50/month |

## External Platform Deploys (Also Available)

Users can also deploy to their own accounts:

| Platform | Method | Token Required |
|----------|--------|---------------|
| Maula.ai (OneLast) | Files to disk | No |
| Vercel | Vercel API | Yes |
| Netlify | Netlify API | Yes |
| Railway | Railway GraphQL API | Yes |
| Cloudflare Pages | Cloudflare API | Yes + Account ID |

Credentials stored encrypted in `canvas_deploy_credentials` table.

## Deployment Flow Diagram

```
User clicks "Deploy" in GenCraft Pro
         │
         ▼
┌─────────────────────┐
│ Choose Platform      │
│ ☑ Maula.ai (free)   │
│ ☐ Vercel            │
│ ☐ Netlify           │
│ ☐ Railway           │
│ ☐ Cloudflare        │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ Choose Subdomain     │
│ [my-cool-app    ] ✓ │
│ "Available!"         │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐     ┌──────────────────────┐
│ POST /api/canvas/   │────▶│ deployToOnelastai()  │
│   deploy            │     │ Write files to disk  │
└─────────────────────┘     │ Create DB records    │
                            └──────────┬───────────┘
                                       │
                                       ▼
                            ┌──────────────────────┐
                            │ LIVE!                 │
                            │ my-cool-app           │
                            │   .apps.onelastai.co  │
                            └──────────────────────┘
```

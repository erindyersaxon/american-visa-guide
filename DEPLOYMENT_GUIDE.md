# Vercel Deployment Guide
**Last Updated:** 15 December 2026

On 15 December 2026 the site stopped sending any Supabase key to the browser. `public/js/env.js`, `public/config.json` and `scripts/generate-config.js` are gone. See `SUPABASE_SETUP.md` for the security rule.

---

## Pre-Deployment Checklist

### ✅ Configuration Files
- [x] `vercel.json` — Complete with security headers, caching, and redirects
- [x] Build command builds the workbook and search index only. It writes no credentials into `public/`.

### ✅ HTML Pages
- [x] All external links have `rel="noopener noreferrer"`
- [x] Images have width/height attributes (prevents layout shift)
- [x] Images use `loading="lazy"` or `loading="eager"` as appropriate

### ✅ Security
- [x] No hardcoded credentials in source code
- [x] No Supabase key in any file under `public/` or any page the browser loads
- [x] No personal data exposed in HTML
- [x] HTTPS enforced by Vercel
- [x] Security headers configured (X-Frame-Options, X-Content-Type-Options, etc.)
- [x] Referrer Policy configured for privacy

### ✅ GDPR & Privacy
- [x] Privacy policy page (`/privacy`)
- [x] Cookie notice on all pages
- [x] Worksheet data isolation (form fields only)
- [x] Microsoft Clarity loads asynchronously

### ✅ Accessibility (WCAG 2.1 AA)
- [x] Skip links on all pages
- [x] Focus indicators visible
- [x] Keyboard navigation supported
- [x] Reduced motion support

---

## Deployment Steps

### Step 1: Add Environment Variables to Vercel

1. Go to Vercel project settings
2. Navigate to **Settings → Environment Variables**
3. Add the following variables:

```
NEXT_PUBLIC_SUPABASE_URL = https://[your-project].supabase.co
SUPABASE_SERVICE_ROLE_KEY = [your-service-role-key]
SUBMIT_WEBHOOK_SECRET = [shared secret from the FillOut webhook]
```

Never commit these. Only the Vercel functions in `api/` read them. The service role key bypasses row-level security, so it must never reach the browser. Do not add the anon key back; nothing uses it.

### Step 2: Verify vercel.json Configuration

The build command builds the workbook download and the search index:

```json
"buildCommand": "node scripts/build-workbook.mjs && node scripts/build-search.mjs"
```

Do not add a step that writes environment variables into `public/`. Everything in `public/` is served to anyone.

### Step 3: Configure Security Headers

Already configured in `vercel.json`:

| Header | Value | Purpose |
|--------|-------|---------|
| X-Frame-Options | DENY | Prevent clickjacking |
| X-Content-Type-Options | nosniff | Prevent MIME sniffing |
| X-XSS-Protection | 1; mode=block | XSS attack prevention |
| Referrer-Policy | strict-origin-when-cross-origin | Privacy protection |
| Permissions-Policy | camera/microphone/geolocation denied | API access restriction |

### Step 4: Configure Asset Caching

Already configured for 1-year immutable caching:
- `/css/*` — 1 year (max-age=31536000)
- `/js/*` — 1 year (max-age=31536000)
- `/images/*` — 1 year (max-age=31536000)

### Step 5: Configure Clean URLs

Already configured:
- `cleanUrls: true` — Removes `.html` extensions
- `trailingSlash: false` — No trailing slashes
- Redirects configured for all .html files to clean URLs

---

## How Environment Variables Work

```
1. A visitor loads a page.
2. The page fetches /api/data or /api/dashboard.
3. The Vercel function reads NEXT_PUBLIC_SUPABASE_URL and
   SUPABASE_SERVICE_ROLE_KEY from its environment and queries Supabase.
4. The function returns aggregate figures to the page.
```

The browser never sees a Supabase URL or key. FillOut submissions go to `/api/submit`, which checks `SUBMIT_WEBHOOK_SECRET` before writing.

---

## URL Routing Configuration

### Clean URL Redirects

All `.html` files redirect to clean URLs (permanent 301):

| Source | Destination | Purpose |
|--------|---|---------|
| /index.html | / | Homepage |
| /guide.html | /guide | Guide page |
| /life.html | /life | Post-arrival guide |
| /worksheet-ds260.html | /worksheet-ds260 | DS-260 form |
| /worksheet-i864.html | /worksheet-i864 | I-864 form |
| /public-charge.html | /public-charge | Public charge statement |
| /workbook.html | /workbook | Immigration workbook |
| /checklist-*.html | /checklist-* | Checklists |

### Legacy GitHub Pages Redirects

Users on old GitHub Pages URLs are automatically redirected:

| Source | Destination |
|--------|---|
| /erindyersaxon.github.io/london-visa-tracker/* | americanvisaguide.com/* |
| /erindyersaxon.github.io/american-visa-guide/* | americanvisaguide.com/* |

---

## Post-Deployment Testing

### Test 1: URL Routing

**Test clean URLs:**
```bash
# All should work:
https://americanvisaguide.com/
https://americanvisaguide.com/guide
https://americanvisaguide.com/worksheet-ds260

# All should redirect to clean URLs:
https://americanvisaguide.com/index.html → /
https://americanvisaguide.com/guide.html → /guide
https://americanvisaguide.com/worksheet-ds260.html → /worksheet-ds260
```

**Test GitHub Pages redirects:**
```bash
# Should redirect to americanvisaguide.com:
https://americanvisaguide.com/erindyersaxon.github.io/london-visa-tracker/
→ https://americanvisaguide.com/
```

### Test 2: No Supabase key in the browser

```bash
# Both should print 0. Unknown URLs return the homepage, so a 200 status proves nothing.
curl -s "https://www.americanvisaguide.com/?cb=$(date +%s)" | grep -cE "SUPABASE|supabase\.co|eyJhbGci"
curl -s "https://www.americanvisaguide.com/js/env.js?cb=$(date +%s)" | grep -cE "SUPABASE|eyJhbGci"
```

Then check `/api/data` returns JSON with `meta.total_members`, and `/api/dashboard` returns an empty `errors` object.

### Test 3: Data Loading

**Verify Supabase connection on homepage:**
1. Open https://americanvisaguide.com
2. Check that community data loads (IL drop table, stats, etc.)
3. Check `/api/data` and `/api/dashboard` return data, not 503 or 502
4. Verify skeleton loaders appear while loading
5. Verify fallback data displays if Supabase is unavailable

### Test 4: Security Headers

**Check with curl:**
```bash
curl -I https://americanvisaguide.com

# Should show:
# X-Frame-Options: DENY
# X-Content-Type-Options: nosniff
# Referrer-Policy: strict-origin-when-cross-origin
# Permissions-Policy: camera=(), microphone=(), geolocation=()
# X-XSS-Protection: 1; mode=block
```

### Test 5: Browser Cache

**Test with Chrome DevTools:**
1. Open DevTools → Network tab
2. Reload page
3. Check CSS/JS files show `Cache-Control: public, max-age=31536000, immutable`
4. Reload again — files should load from browser cache (disk cache)

### Test 6: Mobile Testing

**Test on actual iPhone (not just DevTools):**
1. Open Safari on iPhone
2. Visit https://americanvisaguide.com
3. Test navigation (hamburger menu opens/closes)
4. Test data cards display correctly
5. Test worksheet form inputs
6. Test print functionality
7. Test copy-to-clipboard on worksheet

**Focus on:**
- Navigation menu works on iOS Safari
- Buttons are tappable (44px minimum)
- Form inputs don't zoom on focus
- Keyboard doesn't cover critical content
- Scrolling is smooth

### Test 7: Lighthouse Audit

**Run on live site:**
```bash
# Using PageSpeed Insights or Lighthouse CLI
lighthouse https://americanvisaguide.com
```

**Target scores:**
- ✅ Performance: 90+
- ✅ Accessibility: 100
- ✅ Best Practices: 95+
- ✅ SEO: 90+

**Common issues to watch:**
- Largest Contentful Paint (LCP) — should be < 2.5s
- Cumulative Layout Shift (CLS) — should be < 0.1
- First Input Delay (FID) — should be < 100ms

### Test 8: GDPR Features

1. **Cookie Notice:**
   - ✅ Appears on first visit
   - ✅ Dismissal persists in sessionStorage (clears on browser close)
   - ✅ Links to /privacy

2. **Privacy Policy:**
   - ✅ Accessible from footer on all pages
   - ✅ Contains UK GDPR compliance information
   - ✅ Contact email for privacy requests

3. **Worksheet Privacy:**
   - ✅ Refresh page — worksheet data gone
   - ✅ Close tab — worksheet data gone
   - ✅ No data in Network tab requests to backend

4. **Analytics:**
   - ✅ Microsoft Clarity script loads
   - ✅ No console errors from analytics
   - ✅ Session replays working in Clarity dashboard

---

## Rollback Procedure

If issues occur after deployment:

1. **Via Vercel Dashboard:**
   - Go to Deployments
   - Click on previous successful deployment
   - Click "Promote to Production"

2. **Via Git:**
   - Revert problematic commit: `git revert HEAD`
   - Push to main: `git push origin main`
   - Vercel auto-deploys from main branch

---

## Monitoring

### Set up alerts for:
1. Build failures (email from Vercel)
2. Performance degradation (Vercel Analytics)
3. High error rates (Vercel Function logs)
4. Supabase errors in the `/api/data` and `/api/dashboard` function logs

### Regular checks:
- Weekly: Lighthouse score monitoring
- Weekly: User traffic and page load times (Vercel Analytics)
- Monthly: GDPR compliance audit
- Monthly: Security header verification

---

## Troubleshooting

### Issue: Environment variables not loading
**Solution:**
1. Check Vercel project Settings → Environment Variables
2. Verify variable names are exact: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUBMIT_WEBHOOK_SECRET`
3. Trigger a new deployment from the Vercel dashboard
4. A 503 from `/api/data` or `/api/dashboard` names the missing variable

### Issue: Homepage shows "Data unavailable"
**Solution:**
1. Open `/api/data` and read the error
2. "permission denied for table" means `service_role` lacks a grant. Add one in a migration. Never grant the table to `anon` (see `SUPABASE_SETUP.md`)
3. Check the Supabase project is active and the service role key is current
4. Fallback data should display if Supabase is down

### Issue: Old GitHub Pages URLs not redirecting
**Solution:**
1. Verify redirects in vercel.json are correct
2. Ensure deployed version has latest vercel.json
3. Clear browser cache (Cmd+Shift+R on Mac, Ctrl+Shift+R on Windows)

### Issue: High Cumulative Layout Shift score
**Solution:**
1. Ensure all images have width/height attributes
2. Ensure images use `loading="lazy"` or `loading="eager"` appropriately
3. Use CSS `aspect-ratio` for dynamic content
4. Avoid inserting content above-the-fold after load

---

## Documentation

- **GDPR_COMPLIANCE.md** — Complete GDPR documentation
- **GDPR_IMPLEMENTATION_SUMMARY.md** — Privacy implementation details
- **This file** — Deployment and testing guide

---

**Status: ✅ READY FOR DEPLOYMENT**

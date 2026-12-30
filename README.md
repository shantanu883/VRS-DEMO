# VRCONSTRUCTS — 3D Visualization Demo

Standalone interactive **3D Flat Explorer** demo matching the **VRCONSTRUCTS** main website (*"Beyond the blueprint." — Architecture · Visualization · Technology*).

Built with **Next.js (App Router) + TypeScript + Tailwind CSS + Three.js / React Three Fiber / Drei + Zustand**.

## Routes
- `/` — Full-screen interactive **Skyline Residences** 3D flat explorer (demo project with sample layouts & pricing)
- `/projects/skyline-residences` — Same explorer route (handy if embedding or linking directly from your main website)
- `/api/enquiries` — `POST` endpoint for unit-specific enquiries (supports **Resend** email delivery + clean demo fallback)

## Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

## Connecting to Your Main Website
- **Option A — Host standalone (e.g. `demo.vrconstructs.com`):** Deploy this repo to Vercel and point your main website's *"Explore demo project ↗"* button to it. Set `NEXT_PUBLIC_MAIN_SITE_URL` so the sidebar shows a matching **"Main site ↗"** button back to your main website.
- **Option B — Copy into your main Next.js site:** Copy `src/components/explorer/`, `src/data/skyline.ts`, `src/lib/`, `src/store/useExplorerStore.ts`, and `src/app/api/enquiries/route.ts` into your main site's `src/` folder and mount `<ExplorerShell />` at `/demo` or `/projects/skyline-residences`.

## Environment Variables
Copy `.env.example` to `.env.local`:
```env
NEXT_PUBLIC_SITE_URL=https://demo.vrconstructs.com
NEXT_PUBLIC_MAIN_SITE_URL=https://vrconstructs.com
NEXT_PUBLIC_WHATSAPP_NUMBER=919876543210
RESEND_API_KEY=re_xxxxxxxxx
ENQUIRY_TO_EMAIL=you@yourdomain.com
ENQUIRY_FROM_EMAIL=onboarding@resend.dev
```

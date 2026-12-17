# NEEVEX — Digital Marketing & Web Development Agency Platform

Full-stack agency platform built with React, TypeScript, Tailwind CSS, Express, Drizzle ORM, Cloud SQL (PostgreSQL), and Firebase Authentication.

## Core Features

- **Public Agency Website**: Homepage, About, 7 Service Detail Pages (SEO, Social Media Marketing, Google Ads, Meta Ads, Website Development, Graphic Design & Branding, Content Marketing), Filterable Portfolio, SEO-Friendly Blog, and Contact/Consultation Page.
- **Lead Capture & CRM**: Database-backed inquiry forms with validation, honeypot spam protection, rate limiting, and status tracking (`New`, `Contacted`, `In Progress`, `Converted`, `Lost`).
- **Secure Admin Dashboard (`/admin` & `/admin/login`)**: Protected via Google Sign-In (Firebase Auth) and server-side role verification. Includes Overview Analytics, Lead Management + CSV export, Service Management, Portfolio Management, Blog Editor with SEO fields, Testimonials Manager, Messages Inbox, Site Settings, and Admin Profile.
- **Integrations**:
  - **PostgreSQL + Drizzle ORM**: Persistent relational storage via Cloud SQL Auth Proxy (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`).
  - **Resend Email Notifications**: Sends agency inquiry notifications and customer acknowledgments when `RESEND_API_KEY` is configured.
  - **Cloudinary / Local Image Uploads**: Validates image file signatures and uploads to Cloudinary when credentials are configured, or falls back to safe local `/uploads` storage.
  - **WhatsApp Click-to-Chat & Google Analytics 4**: Configurable directly from Admin → Site Settings or environment variables.
- **Technical SEO**: Dynamic `<title>` & meta descriptions, Open Graph tags, JSON-LD Schema.org markup, `/sitemap.xml`, and `/robots.txt`.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables by copying `.env.example` to `.env` and supplying your Cloud SQL credentials (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`) along with optional keys (`RESEND_API_KEY`, `ADMIN_EMAIL`, `CLOUDINARY_*`).
3. Push database schema changes using Drizzle Kit:
   ```bash
   npx drizzle-kit push --config=./src/db/drizzle.config.ts
   ```
4. Start the full-stack development server on port 3000:
   ```bash
   npm run dev
   ```

## Production Build & Hostinger Deployment

1. Build both the Vite frontend (`dist/`) and Express production bundle (`dist-server/server.mjs`):
   ```bash
   npm run build
   ```
2. Start the production server (`server.js` entry point):
   ```bash
   npm start
   ```

### Deploying on Hostinger (Node.js Web App or VPS)

1. **Hostinger Plan Requirements**: Because NEEVEX includes a full-stack Express backend (`/api/*`), PostgreSQL database layer, and server-side Gemini AI route, deploy using **Hostinger Node.js Web Apps (Business / Cloud)** or a **Hostinger VPS**. (A `.htaccess` file is also generated in `dist/` for LiteSpeed/Apache SPA routing.)
2. **hPanel Node.js Setup**:
   - **Node Version**: `20` or `22` (matching `"engines": { "node": ">=20.0.0" }`).
   - **Build Command**: `npm run build`
   - **Start Command / Entry File**: `npm start` (or entry file `server.js`).
   - **Health Check Endpoint**: `/api/health`
3. **Environment Variables (Hostinger hPanel → Environment Variables or `.env`)**:
   - `NODE_ENV=production`
   - `DATABASE_URL` (or `SQL_HOST`, `SQL_PORT`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_SSL=require`)
   - `APP_URL=https://yourdomain.com`
   - `ADMIN_EMAIL=choudharyneev5@gmail.com`
   - `GEMINI_API_KEY`, `RESEND_API_KEY`, `CLOUDINARY_*`, `VITE_GOOGLE_MAPS_API_KEY`, `VITE_WHATSAPP_NUMBER`
4. **Database Schema**: Run `npx drizzle-kit push --config=./src/db/drizzle.config.ts` once after connecting your PostgreSQL database.
5. **Firebase Authorized Domain**: In **Firebase Console → Authentication → Settings → Authorized domains**, add your Hostinger custom domain (e.g. `yourdomain.com`) so Admin Google Sign-In works in production.
6. **File Uploads Persistence**: Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` so uploaded images are stored in Cloudinary instead of container-local `/uploads` on redeploy.

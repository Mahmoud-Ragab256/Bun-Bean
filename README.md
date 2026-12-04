# Bun & Bean

An Arabic RTL restaurant and café portfolio application. Guests can customize a meal, order for pickup or delivery, and follow its status. Staff manage orders, products, categories, delivery fees, branch hours and the menu QR code.

## Run locally

Use Node.js 22, npm and PostgreSQL. Create a database for this project. From the repository root, run the following commands in PowerShell.

```powershell
npm.cmd ci
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env.local
```

In `apps/api/.env`, set `DATABASE_URL` to your PostgreSQL connection string. Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters. Set `WEB_ORIGIN` to the exact browser origin. The default development ports are 3000 for Next.js and 4000 for NestJS.

```powershell
npx.cmd prisma generate --schema apps/api/prisma/schema.prisma
npm.cmd run migrate
npm.cmd run seed
npm.cmd run dev
```

Open [the storefront](http://localhost:3000), [staff login](http://localhost:3000/admin/login), or [Swagger](http://localhost:4000/api/docs). Sign in with the credentials used for seeding. Re-running the seed preserves menu and settings edits and refreshes the development admin password.

## Configuration

- Brand colors, spacing and responsive layouts live in `apps/web/app/style.css`. Homepage copy and category previews live in `apps/web/app/catalog.tsx`.
- The development menu and initial branch settings live in `apps/api/prisma/seed.ts`. The 18 products, seven categories, branch contact details and delivery zones are demo data.
- Edit live settings at `/admin/settings`. Opening times use minutes after midnight. Equal start and end times close that day. An earlier end time carries into the next day. The seed opens the demo all day. The configured public URL determines the downloadable menu QR.
- Staff select product images from the local photo library in `apps/web/public/food`. The photographs come from Unsplash under the [Unsplash License](https://unsplash.com/license).
- Configure `API_URL` before building Next.js. For deployment, provide PostgreSQL, HTTPS, an exact `WEB_ORIGIN`, and `NODE_ENV=production` for the API's Secure session cookie. Serve browser API requests through the frontend's same-origin rewrite. Development seeding requires explicit credentials.

## Verify and build

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run start -w apps/api
# In a second terminal
npm.cmd run start -w apps/web
```

With a seeded local test database and the preview running, run `npm test` and `npm run test:browser`. Both suites exercise live APIs. Use a dedicated development instance because the API suite briefly pauses ordering and changes a product price before restoring it. The browser suite uses installed Chrome on Windows. Elsewhere, set `CHROME_PATH` or install Playwright Chromium. Browser screenshots are written under the ignored `.local/screens` directory.

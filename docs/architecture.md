# Al Dhafra Connect: Technical Architecture

**Project:** Al Dhafra Connect (Tatweer Hackathon – Al Dhafra, Community track)
**Document status:** Selected architecture for the MVP
**Last updated:** 15 December 2026

> **Main use case: the Liwa Festival.** The architecture is built so that a visitor can scan a festival QR code, open the Liwa Festival page, find local businesses and contact them directly, and so that every contact is counted with how the visitor arrived (festival page or festival QR code).

> **Demo-only MVP.** Al Dhafra Connect is being built as a hackathon demonstration and pilot. It is not a commercial production service. The hosting setup below is designed for a demo and a small pilot group of businesses, not for high traffic or guaranteed uptime.

> This document records the selected technology choices and architecture. Parts of it describe the **planned** design, so the table below shows what is built today. The README describes what works from a visitor's point of view.

### Implementation status (18 December 2026)

| Area | Status |
|---|---|
| Public API (lookups, businesses, tracked contact link, event page, product preview page, pilot statistics), health checks, Dockerfile | Built and deployed on Back4app |
| PostgreSQL on Neon (production database with real, consented listings; separate development database with labelled test data) | Built |
| Cloudinary images and one short video | Built |
| Website (Angular): home, business list and profile, gallery, Saved, Liwa Festival page, QR pages, pilot dashboard, English and Arabic | Built and deployed on Cloudflare Pages |
| xUnit tests (144) | Built |
| Sign-in with Amazon Cognito: visitor, business-owner and admin roles, owner account page, admin panel to link owners, saved items that follow a signed-in visitor, first-visit welcome card | Built and deployed (section 6) |
| Product likes and dislikes, reviews, most liked products on the dashboard, owner and admin figures, Sign in with Google, Privacy and Terms pages | Built and deployed (section 6) |
| Admin screens to create and edit businesses | **Not built.** Businesses are added by the project owner with the importer command. |
| GitHub Actions workflow (`ci-cd.yml`) and automated deployment | **Not built.** Builds and deployments are started by hand. Section 7 describes the planned pipeline. |
| Business self-registration, owner editing of their own profile, reviews | **Not built.** Planned as future work. |

---

## Guiding principles

- **Use tools the developer already knows well.** Build time is short and the developer is working alone, so learning new frameworks would cost days.
- **Keep it simple:** one web app, one API and one database. No microservices.
- **Use managed hosting with as little operations work as possible.** Deploy automatically from GitHub; no servers to maintain.
- **Build for phones first.** Visitors arriving from QR codes or WhatsApp links must be able to use the site without installing anything.
- **Separate the MVP from later improvements.** Build the smallest version that works, then test it with real businesses.

---

## 1. Frontend: Angular + Angular Material

| | |
|---|---|
| **Why** | Strong existing experience with Angular. Angular Material provides ready-made components that work well on phones and **can render right-to-left (RTL) for Arabic once the text direction is set explicitly** (see Language scope). |
| **Approach** | A responsive website rather than a native app, so there is nothing to install. |
| **Complexity** | Low |
| **Needed for MVP?** | Yes |
| **Later** | Install-to-home-screen (PWA) support, server-side rendering for better Google visibility, a Flutter app only if users ask for one |

**Language scope:**
- **MVP:** the interface is **English-first**. **ngx-translate and RTL foundations are established from day one**, so Arabic can be added without reworking screens.
- **Stretch goal:** full Arabic translation across every screen.

Foundations included in the MVP:
- all user-facing text goes through ngx-translate (`public/i18n/en.json` and `ar.json`); no hard-coded strings;
- **RTL directionality is implemented explicitly; it does not happen automatically.** A language switch sets `lang` and `dir="rtl"` on the document root and provides the direction to Angular Material through the CDK `Directionality`/`dir` attribute; layouts use direction-neutral CSS (logical properties such as `margin-inline-start`) and directional icons are mirrored where needed;
- business, product and category content has separate English and Arabic fields (see section 3), so Arabic content can be entered even before the interface is fully translated.

## 2. Backend: ASP.NET Core 10 Web API (single project, REST)

| | |
|---|---|
| **Why** | The developer's strongest skill. Fast, well documented, with built-in OpenAPI document generation. |
| **Platform version** | **.NET 10 (LTS)**, supported until November 2028. Projects target `net10.0`, and a `global.json` in `backend/` pins the .NET 10 SDK so local builds, CI and Docker use the same version. (.NET 8 reached end of support in November 2026.) |
| **Structure** | **One project organised by feature** (`Features/Businesses`, `Features/Products`, …). It can be split into more projects later if it grows. |
| **API style** | REST + JSON. The OpenAPI document is generated with `Microsoft.AspNetCore.OpenApi` (see the Swagger UI note below). Public endpoints need no login to read; account, owner and admin endpoints require a valid Cognito ID token. |
| **Packaging** | A multi-stage **Dockerfile** in `backend/`. Build image: `mcr.microsoft.com/dotnet/sdk:10.0`. Runtime image: `mcr.microsoft.com/dotnet/aspnet:10.0`. Docker is used because the API host (Back4app Containers) runs .NET applications as containers. |
| **Statelessness** | The API stores nothing on its own disk. Data goes to PostgreSQL and images go to Cloudinary, because the host's file system is reset on every restart. |
| **Complexity** | Low |
| **Needed for MVP?** | Yes |

**Swagger UI:** generating an OpenAPI document with `Microsoft.AspNetCore.OpenApi` (`app.MapOpenApi()`, served at `/openapi/v1.json`) does **not** by itself provide an interactive Swagger page. For an interactive page, the implementation plan adds the `Swashbuckle.AspNetCore.SwaggerUI` package and configures it to read the generated document, for example `app.UseSwaggerUI(o => o.SwaggerEndpoint("/openapi/v1.json", "v1"))`, enabled in the Development environment only. OpenAPI generation itself stays with `Microsoft.AspNetCore.OpenApi`.

**Pilot dashboard:** `GET /api/stats/pilot` (optionally `?days=7`, or `?today=true` for the time since midnight in the UAE, UTC+4) returns aggregated totals only: contacts by channel, business, arrival source (festival QR code, festival page, business QR code, website) and day, the top products, and a Liwa Festival block (taps from the festival page, taps from the festival QR code, and the festival QR taps for each listed business). It counts clicks of published businesses and stores or returns no personal data. The website shows it at `/dashboard`. A contact click is a potential customer contact, not proof of a message or a sale.

**Festival page, QR codes and offers:** `GET /api/events/{slug}` returns an event with its published businesses. Each business and event has a printable QR page in the website. A business QR opened from the festival page carries `?src=qr-liwa-festival`, so its scans count as festival QR; a business QR opened from the business itself carries `?src=qr`; the festival page's own QR uses `?src=qr-<event-slug>`; the site keeps that value for the visit and sends it as the `source` of the contact click, so QR visits can be counted separately from direct web visits. A business can show an optional one-line current offer, entered by the admin; no messages are sent. A command-line report (`--click-report`) prints clicks per business, product, channel, source and day for the pilot evidence, until the admin dashboard exists.

**Product enquiries:** a product's "Ask about this" button calls the same contact link with the product id. The WhatsApp message names the product and includes a link to `GET /api/share/product/{id}`, a small page with Open Graph tags (name, description, a resized photo) that redirects people to the business page; WhatsApp shows it as a link preview when the sender's phone has link previews turned on. Instagram cannot pre-fill a message, so the contact link opens the business's Instagram chat (`https://ig.me/m/<handle>`) and the website copies the message to the clipboard. On touch devices the contact links open in the same tab, which avoids pop-up blocking in Safari on iPhone.

**Measuring community benefit:** the contact button goes through the API first (`GET /api/go/contact/{businessId}`). The API records the click and then forwards the visitor to the business on WhatsApp, or to its Instagram profile when the business has no WhatsApp number. This gives a count of **contact clicks** (potential customer contacts) per business and per channel. The business's WhatsApp number is never returned in API responses.

> A click shows that a visitor opened WhatsApp or Instagram for that business. It does **not** prove that a message was sent, an enquiry was made or a sale occurred. Where outcomes are reported, click counts are combined with feedback from the participating business owners.

## 3. Database: PostgreSQL on Neon

| | |
|---|---|
| **Why** | Familiar and dependable. Its built-in text search is enough for search. Neon is managed Postgres that needs no server maintenance. |
| **Plan limits (verify before deployment)** | At the time of writing, Neon documents a storage limit per project (about 1 GB) and a monthly compute-hours allowance. These figures can change and are not guaranteed; check Neon's current documentation before deploying. The pilot's data is small because images are stored in Cloudinary, not in the database. |
| **Scale to zero** | The database compute suspends after about 5 minutes without queries and resumes on the next query, which adds a short delay. Enable Npgsql/EF Core **connection retry** (`EnableRetryOnFailure`) and use Neon's **pooled connection string**. |
| **Local development** | Postgres in Docker, or a normal local install |
| **Complexity** | Low |
| **Needed for MVP?** | Yes |

**Main tables for the MVP:**
- `Category`: `NameEn`, `NameAr`
- `Business`: `NameEn`, `NameAr`, optional **current offer** (`OfferEn`, `OfferAr`),  short URL name (slug), category, `DescriptionEn`, `DescriptionAr`, **town/area**, **service-area / delivery note** (`ServiceAreaEn`, `ServiceAreaAr`), optional WhatsApp number, optional Instagram handle (a published business needs at least one), published yes/no, **consent** (`ConsentDate`, `ConsentMethod`, optional `ConsentNote`)
- `Product`: `NameEn`, `NameAr`, `DescriptionEn`, `DescriptionAr`, optional "price from", customisable yes/no
- `Image`
- `Event` (for example Liwa Festival): `Slug`, `NameEn`/`NameAr`, `DescriptionEn`/`DescriptionAr`, a short note (`NoteEn`/`NoteAr`) that says what the listing means, and published yes/no. A join table `BusinessEvent` links businesses to events. **Listing a business on an event page is a pilot proposal, not a confirmed stall**, and the note says so.
- `WhatsAppClick` (the table records clicks on either channel): business, product, time, channel (`whatsapp` or `instagram`), where the visitor came from

**Bilingual content (MVP structure):** localized text is stored in simple paired columns: `NameEn`/`NameAr` and `DescriptionEn`/`DescriptionAr` (plus `ServiceAreaEn`/`ServiceAreaAr` on `Business`). English fields are required; Arabic fields are optional. The API returns the text for the requested language (for example `?lang=ar` or the `Accept-Language` header) and **falls back to English when the Arabic field is empty**. A separate translations table is not needed for the MVP. Town/area values are a fixed seeded list with English and Arabic names.

**Consent recording:** a business is published only after the owner's consent is recorded, with three simple fields:
- `ConsentDate`: when consent was given;
- `ConsentMethod`: how it was given: `WhatsApp`, `Written` (paper or email) or `InPerson`;
- `ConsentNote` (optional, short): for example "WhatsApp message confirming photos and details may be published".

No other consent-management features are planned for the MVP.

**Privacy:** many businesses are home-based. Store the **town or area** (Al Dhannah, Ghayathi, Mirfa, Liwa, Madinat Zayed…), **not an exact home address**, unless the owner chooses to share it. Publish a business only with the owner's consent.

## 4. Data access: Entity Framework Core 10 + Npgsql

| | |
|---|---|
| **Why** | Code-first migrations, very little boilerplate, familiar from .NET work. Dapper is not needed at this size. |
| **Packages** | `Microsoft.EntityFrameworkCore` 10.x with the matching PostgreSQL provider `Npgsql.EntityFrameworkCore.PostgreSQL` 10.x (latest 10.0.x patch), and the `dotnet-ef` tool 10.x for migrations. Provider and EF Core major versions are kept in step. |
| **Complexity** | Low |
| **Needed for MVP?** | Yes |

## 5. Image storage: Cloudinary

| | |
|---|---|
| **Why** | Product photos are central to the platform. Cloudinary **automatically resizes, compresses and serves images quickly**, which keeps the site fast on phones. |
| **Flow** | A photo is uploaded, the API checks the file type and size and sends it to Cloudinary, and only the image link is stored in Postgres. |
| **Usage policy** | A **limited set of demo images**: a few photos per pilot business, resized on upload (for example max 1600 px wide), with deliveries using automatic format and quality (`f_auto,q_auto`) at fixed sizes, to keep usage well within the account's monthly limits (verify current limits before deployment). |
| **Complexity** | Low |
| **Needed for MVP?** | Yes |

## 6. Login: Amazon Cognito (visitors, owners, admin)

| | |
|---|---|
| **Guests** | **No login needed.** Browsing and contacting businesses have no barriers. A first-visit welcome card offers *Sign in* or *Continue as guest*; the guest choice is kept in the browser for 30 days. |
| **Identity provider** | An **Amazon Cognito user pool** (sign-in by email, self-registration with email verification, password reset), with **Google** as an additional federated sign-in method. The website uses Cognito's hosted sign-in page with the **authorization code flow and PKCE** (`oidc-client-ts`); the site and API never see a password. |
| **API check** | ASP.NET Core JWT bearer validation of the Cognito **ID token** only: issuer, audience (the app client), lifetime and `token_use = id` are checked, and access tokens are refused. Authentication is switched on only when `AUTH__AUTHORITY` and `AUTH__CLIENTID` are set; without them the account endpoints do not exist (404) and the public API is unchanged. |
| **Roles** | **Admin:** the Cognito group `Admin`. **Business owner:** not a Cognito group. The admin links a verified email address to one business in the `BusinessOwners` table, and the owner endpoints use that link. **Visitor:** any other signed-in, email-verified user. |
| **Endpoints** | `GET /api/me`; `GET /api/owner/stats` (own business only); `GET/PUT/DELETE /api/me/saved`; admin: `GET /api/admin/businesses`, `GET/POST /api/admin/owners`, `DELETE /api/admin/owners/{id}`. 401 without a valid token, 403 for the wrong role or an unverified email. |
| **Likes and reviews** | `GET /api/products/{id}/feedback` (public: like count and reviews, no dislike figure) and `GET /api/stats/top-liked` (public: top three). Signed in: `PUT /api/me/products/{id}/vote` (1, -1 or 0), `PUT` and `DELETE /api/me/products/{id}/review`, `GET /api/me/products/{id}/feedback`. `GET /api/owner/feedback` returns likes, dislikes and reviews per product for the owner's own business, or for every product to the admin. `DELETE /api/admin/reviews/{id}` lets the admin remove a review. |
| **Stored data** | `BusinessOwners` (email, business), `SavedItems` (email, business, optional product), `ProductVotes` (email, product, +1 or -1; one per person per product) and `ProductReviews` (email, product, stars, comment, display name; one per person per product). Emails are stored lower-case and are never returned by the API. |
| **Google users** | A Google sign-in is a separate Cognito user from a password sign-in with the same email. Saved items, owner links, votes and reviews follow the verified email, so they are shared; the `Admin` group belongs to the Cognito user, so an admin who also signs in with Google needs that Google user added to the group. |
| **Saved items** | A guest's list stays in the browser. On sign-in the browser list is merged with the account list, which is then kept on the server; on sign-out the browser list is cleared. |
| **Pilot limits** | Cognito's default email sender allows a limited number of verification emails per day, which is enough for a small pilot. Businesses are still created by the project owner; owners are linked by the admin. |
| **Later** | Business self-registration and self-service editing, admin screens to create and edit businesses, review moderation (approval before publication), visitor account deletion |

## 7. Hosting and deployment

| Part | Service | How it deploys |
|---|---|---|
| Frontend | **Cloudflare Pages** | Planned: deployed by GitHub Actions (Direct Upload with Wrangler). **Today:** the production build output is uploaded by hand. Served at a `*.pages.dev` address. |
| API | **Back4app Containers** (Docker), **subject to compatibility testing** (see below) | Back4app is connected to this GitHub repository (branch `main`, root directory `backend`) and builds `backend/Dockerfile`. Each deployment is started from Back4app after the build, tests and database migrations have passed. Served at a `*.back4.app` address. |
| Database | **Neon** PostgreSQL | Managed; schema changes applied by GitHub Actions with EF Core migrations. |
| Images | **Cloudinary** | Managed; accessed through the API. |
| CI/CD | **GitHub Actions** | One workflow: builds and tests on every push and pull request; deploys on pushes to `main` only after the build/test job succeeds. |

### Deployment pipeline (GitHub Actions)

> **Planned, not built yet.** There is no `.github/workflows` folder in the repository. Builds and deployments are currently started by hand: the API is deployed from Back4app, and the website's build output is uploaded to Cloudflare Pages.

A **single workflow**, `.github/workflows/ci-cd.yml`, with separate jobs. The dependency between testing and deployment is **explicit**, using `needs:`; it is not assumed.

| Job | Runs when | `needs` | What it does |
|---|---|---|---|
| `build-test` | Every push and pull request | – | Backend: `actions/setup-dotnet` with .NET 10 (from `global.json`), `dotnet restore`, `dotnet build`, `dotnet test`. Frontend: `npm ci`, lint, `npm run build`. Uploads the Angular build output as an artifact. |
| `migrate-db` | Push to `main` only | `build-test` | Applies EF Core migrations to Neon (`dotnet ef database update` or a migration bundle). Migrations run here rather than at API start-up, so waking the API stays fast. |
| `deploy-api` | Push to `main` only | `migrate-db` | Marks the commit as ready for the API deployment: the job passes only after build, tests and migrations succeed. Back4app then builds the Docker image from `main` (the deployment is started from the Back4app dashboard, or by its GitHub integration if enabled). Only commits that passed `build-test` are deployed. |
| `deploy-frontend` | Push to `main` only | `build-test` | Downloads the build artifact and publishes it with `npx wrangler pages deploy <build-output-dir> --project-name=<pages-project>`. |
| `smoke-test` | Push to `main` only | `deploy-api`, `deploy-frontend` | Checks that (1) `GET /health` on the API returns a successful (2xx) response, (2) `GET /health/db` returns a successful response (the database is reachable), and (3) the frontend URL returns a successful response and serves the Angular application (the returned HTML contains the app's root element, for example `<app-root>`). The API checks retry to allow for the API's build and start-up time and the database's wake-up time. |

Implementation details:
- Deploy jobs use the condition `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`, so pull requests only run `build-test`.
- Because every deploy job depends (directly or indirectly) on `build-test` through `needs:`, **a failed build or test stops all deployment jobs**.
- A `concurrency` group (for example `deploy-main`, with `cancel-in-progress: false`) prevents two deployments from overlapping.
- Deployment secrets are attached to a GitHub **environment** (for example `production`) used only by the deploy jobs.
- A separate `workflow_run`-triggered workflow is not used, because a single workflow with `needs:` makes the order visible in one file and in one run.

**Migration safety (kept simple):**
- Migrations run **before** the new API version is deployed, so for a short time the currently deployed API runs against the new schema. Migrations should therefore be **backward-compatible with the currently deployed API wherever possible**: prefer adding new tables or nullable/defaulted columns; avoid renaming or dropping columns the running API still uses (do that in a later deployment, once no code uses them).
- Every migration is **tested before it is applied to Neon**: applied to the local PostgreSQL database first, with the API run and checked against it, and its generated SQL reviewed (`dotnet ef migrations script`).
- No further migration tooling is introduced; for a small hackathon MVP these two rules are enough.

**The Angular build output directory must be confirmed from the actual Angular project configuration** (`outputPath` in `angular.json`); with the current Angular application builder it is typically `dist/<project-name>/browser`, but this must not be assumed.

**GitHub Actions secrets required:**

| Secret | Used for |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Wrangler deploy to Cloudflare Pages (token limited to Pages edit permission) |
| `CLOUDFLARE_ACCOUNT_ID` | Wrangler deploy target |
| `NEON_CONNECTION_STRING` | Applying EF Core migrations |

**Back4app environment variables** (set in the Back4app dashboard, never in the repo): database connection string, Cloudinary credentials, the Cognito authority and app client ID (`AUTH__AUTHORITY`, `AUTH__CLIENTID`; public values, not secrets), allowed CORS origin, `ASPNETCORE_ENVIRONMENT=Production`. Back4app accepts upper-case variable names only, so the connection string is set as `CONNECTIONSTRINGS__DEFAULT`; ASP.NET Core reads configuration keys without regard to letter case, so this is read as `ConnectionStrings:Default`.

**API port:** the ASP.NET Core API **must listen on the port provided by the host** through the `PORT` environment variable when it is set, on all interfaces (`0.0.0.0`); otherwise it uses the container default (8080, matching the Dockerfile). Back4app detects the container port automatically and can also be given it explicitly. The host's health check path is set to `/health`, because the API has no page at `/`.

### One-time setup steps

1. **Neon:** create a project and database; copy the pooled connection string.
2. **Cloudinary:** create an account; note the cloud name, API key and API secret.
3. **Back4app:** create a Containers app from this repository (branch `main`, root directory `backend`, Dockerfile build), add the environment variables above, set the health check path to `/health`, and note the API address.
4. **Cloudflare:** create a Pages project for Direct Upload; create an API token with Pages edit permission; note the account ID.
5. **GitHub:** create a `production` environment under *Settings → Environments* and add the four secrets above to it.
6. Push to `main` and check that every job in the `ci-cd.yml` run passes, including the smoke test.

### API host compatibility testing

Back4app Containers is the selected API host **subject to a compatibility test**, using the API's `/health` endpoint (no database access) and `/health/db` endpoint (reads one row from Neon). The test passes when:

- the Docker image builds on the host and the API listens on the port the host provides;
- the API connects to Neon over SSL using the pooled connection string;
- the Cloudflare Pages frontend can call the API (CORS and HTTPS);
- start-up after idle time (cold start) is measured and is acceptable for a demo (target: under about a minute, with the frontend's wake-up message covering the wait);
- the API runs within the container's memory and CPU without crashing.

**Test status (first test, 10 December 2026):** a deployment of the API on Back4app built from `backend/Dockerfile` and started on the container's default resources (0.25 vCPU, 256 MB RAM). `GET /health` returned 200 in about 1 second, and `GET /health/db` returned 200 with a category row read from Neon over SSL (about 7 seconds for the first database call, while Neon woke from idle). **Update (15 December 2026):** the Cloudflare Pages website calls the API over HTTPS with CORS limited to the website's address, and the API is served at a stable address that is set in `environment.ts` at build time. **Still to measure:** behaviour after the API has been idle.

If any remaining check fails and cannot be fixed quickly, switch to the API fallback in the table below.

**Cloudflare Pages notes:**
- Angular routes work without extra configuration: when the deployment has no top-level `404.html`, Pages serves `index.html` for unknown paths (single-page application mode).
- The API address is set per environment in the Angular build (`src/environments/environment.ts` for production, `environment.development.ts` for `ng serve`).

**Back4app notes (important for the demo):**
- **Deployment address:** the API is served at a `*.back4.app` address. During early testing the address was temporary and stopped responding after a limited time, which broke the website for a tester. The API now has a stable address. The Angular build takes the API address from configuration (`environment.ts`), and the address and `GET /health` are **confirmed before every demo, judging session and user-testing session**.
- **Idle behaviour:** the API may be slow to answer after a period without traffic. The exact behaviour depends on the plan and must be measured (see the compatibility test).
- **Usage limits:** CPU, memory, data transfer and build usage are limited by the host. **Usage must be monitored** in the Back4app dashboard during development and the pilot. Keep responses small (images are served by Cloudinary, not the API).
- **Ephemeral file system:** anything written to disk is lost on restart. Nothing is stored locally (see section 2).
- **Possible restarts at any time:** the API must start cleanly and quickly.

**Mitigations:**
1. The frontend shows a friendly "Waking up the service…" message with automatic retry when the first API call is slow, instead of an error.
2. `GET /health/db` endpoint: open it (or the site) **2–3 minutes before** any demo, judging session or user-testing session so the API and the database are both awake. (`GET /health` answers without touching the database and is used for the host's health check.)
3. Public pages cache category and business lists in the browser for a short time, so repeat navigation does not wait on the API.
4. CORS on the API allows only the Cloudflare Pages address (and `localhost` in development).

**Secrets:** the repository is public, so connection strings and API keys are **never committed**. They are stored as **environment variables in Back4app**, as **GitHub Actions secrets**, and in .NET user-secrets on the development machine.

### Fallback options

| If this is unsuitable… | Fallback |
|---|---|
| **Back4app Containers** (address lifetime, idle delay or availability unacceptable) | Run the API on the development laptop during the demo and expose it with a **Cloudflare quick tunnel** (`cloudflared tunnel --url http://localhost:<port>`), pointing the frontend at the tunnel address. The database stays on Neon. |
| **Cloudflare Pages** | **GitHub Pages** from this public repository is a *possible* fallback, **not a guaranteed drop-in replacement**. It needs its own configuration: a copy of `index.html` saved as `404.html` for Angular routes, and the correct base path (`--base-href`) if the site is served from a repository sub-path. Angular routing and the GitHub Pages deployment must be **tested separately before relying on it**. |
| **Neon** (storage or compute allowance reached) | PostgreSQL in Docker on the development laptop, used together with the tunnel fallback above. EF Core migrations recreate the schema; a seed script reloads the demo data. |
| **Cloudinary** (usage allowance reached) | Serve the small set of demo images as static files from the frontend deployment, and disable uploads for the rest of the demo. |

## 8. UI/UX design tools

| Tool | Use | Needed for MVP? |
|---|---|---|
| Excalidraw or paper | Quick rough layouts of the screens | Yes |
| Figma | A polished design for the presentation | Optional |
| Google Lighthouse | Phone speed and accessibility checks | Yes |

**MVP screens** (screens 1 to 3 are built, together with a public pilot dashboard, a Saved page, the Liwa Festival page, printable QR pages, sign-in, the owner account page and an admin panel to link owners; screens 5 and 6 are planned):
1. Home page with categories and search
2. Business list with filters
3. Business profile with products and the WhatsApp button
4. Admin login (built: Cognito sign-in and an admin panel to link owners)
5. Admin: add/edit businesses and products
6. Admin: dashboard showing contact clicks

## 9. Development and testing tools

| Tool | Purpose | Needed for MVP? |
|---|---|---|
| **.NET 10 SDK** (pinned in `global.json`) + `dotnet-ef` 10.x | Building, running and migrating the API | Yes |
| **Visual Studio 2026** (Community edition) **or VS Code** with the C# Dev Kit extension | Writing code. Visual Studio 2026 is the Visual Studio version that officially supports .NET 10; Visual Studio 2022 is not used for this project. | Yes (one of the two) |
| Node.js LTS + Angular CLI | Building and running the frontend | Yes |
| Git + GitHub | Version control | Yes |
| Swagger UI + Bruno | Testing the API | Yes |
| Docker Desktop | Local Postgres and testing the API container | Optional |
| xUnit | A small set of tests on the core API logic | Yes |
| Manual test checklist + sessions with real business owners | Shows that real people used it | Yes |
| Angular unit tests / Playwright end-to-end tests | Fuller testing | Later |

---

## MVP vs later

| MVP (build now) | Later |
|---|---|
| Business profiles with area and service-area note (added by the admin with owner consent) | Business self-registration and self-service editing |
| Product showcase with photos | Customer reviews and ratings |
| Browse and filter by category and area; text search | Full Arabic translation across every screen (stretch goal) |
| Contact button (WhatsApp or Instagram) that records clicks | Map view |
| Admin login (Admin group) and an admin panel to link owners; screens to create and edit businesses come later | A wider events directory and visitor experiences beyond the Liwa Festival pilot page |
| Liwa Festival pilot page, printable QR pages (QR visits counted as a source), optional offer line | Visitor registration and notifications, location-based suggestions, personalised offers and recommendations (each would need consent, a privacy notice and enough real data) |
| Dashboard of contact clicks (potential customer contacts). **Built as a public pilot dashboard.** | Install-to-home-screen, Flutter app |
| Phone-friendly, English-first site with ngx-translate and explicit RTL foundations | Payments or delivery integration (deliberately left out) |

---

## Final recommended stack

This is the selected stack. Authentication and CI/CD in this table are not built yet (see the implementation status at the top).

| Layer | Choice |
|---|---|
| Frontend | Angular + Angular Material + ngx-translate (English-first; translation and RTL foundations from day one; full Arabic translation is a stretch goal) |
| Backend | ASP.NET Core 10 Web API on .NET 10 LTS, single project organised by feature, REST + OpenAPI (`Microsoft.AspNetCore.OpenApi`) with Swagger UI (`Swashbuckle.AspNetCore.SwaggerUI`, development only), packaged with Docker (`mcr.microsoft.com/dotnet/sdk:10.0` build, `mcr.microsoft.com/dotnet/aspnet:10.0` runtime) |
| Database | PostgreSQL on Neon |
| Data access | EF Core 10 + Npgsql.EntityFrameworkCore.PostgreSQL 10.x (code-first migrations, connection retry, paired En/Ar text columns) |
| Images | Cloudinary (limited demo image set) |
| Login | ASP.NET Core Identity + JWT (Admin login and Admin role only for the MVP; business-owner login deferred) |
| Customer contact | WhatsApp click-to-chat or Instagram profile, routed through the API to record contact clicks |
| Frontend hosting | Cloudflare Pages |
| API hosting | Back4app Containers (Docker), subject to compatibility testing |
| CI/CD | GitHub Actions, single `ci-cd.yml` workflow: `build-test` job, then deploy jobs chained with `needs:` (migrations, API deployment gate, Wrangler, smoke test) |
| Design | Excalidraw → Figma |
| Testing | xUnit, Swagger/Bruno, Lighthouse, testing sessions with real users |

---

## System architecture

```
   Visitors / Residents             Admin  ·  Business owners (later)
   (phone browser, QR, WhatsApp)              │
              │                                │
              ▼                                ▼
   ┌─────────────────────────────────────────────────────────┐
   │  Angular web app  (Cloudflare Pages · *.pages.dev)      │
   │  Public: home · browse · search · business profile      │
   │  Admin:  login · manage businesses/products · dashboard │
   └──────────────────────────┬──────────────────────────────┘
                              │ HTTPS / JSON (REST)
                              ▼
   ┌─────────────────────────────────────────────────────────┐
   │  ASP.NET Core 10 Web API (Back4app · Docker · *.back4)  │
   │  Businesses · Products · Categories · Auth (JWT)        │
   │  Contact clicks: /go/contact/{id} → log → redirect     │
   │  May be slow on the first request after idle time       │
   └───────┬──────────────────────┬──────────────────┬───────┘
           │ EF Core              │ Upload SDK       │ 302 redirect
           ▼                      ▼                  ▼
   ┌───────────────┐     ┌─────────────────┐   ┌──────────────┐
   │ PostgreSQL    │     │ Cloudinary      │   │ WhatsApp     │
   │ (Neon)        │     │ demo images     │   │ wa.me chat   │
   └───────────────┘     └─────────────────┘   └──────────────┘

   ┌─────────────┐    ┌───────────────────────────────────────────────┐
   │ GitHub repo │──► │ GitHub Actions · ci-cd.yml (one workflow)     │
   │ push / PR   │    │                                               │
   └─────────────┘    │ build-test  (every push and PR)               │
                      │   │ needs (main only)                         │
                      │   ├──► migrate-db ──► deploy-api ─┐ (Back4app)│
                      │   │      (Neon)                   ├──► smoke  │
                      │   └──► deploy-frontend ───────────┘     -test │
                      │          (Cloudflare Pages)                   │
                      └───────────────────────────────────────────────┘
```

---

## Project folder structure

Folders marked *(planned)* do not exist yet.

```
aldhafra-connect/
├── README.md
├── .gitignore                      # .NET + Node/Angular
├── .github/workflows/                 # (planned)
│   └── ci-cd.yml                   # build-test job; deploy jobs chained with needs:
├── docs/
│   ├── architecture.md
│   └── testing/testing-log.md      # testing sessions with real people
├── backend/
│   ├── Dockerfile                  # multi-stage: sdk:10.0 build, aspnet:10.0 runtime
│   ├── global.json                 # pins the .NET 10 SDK
│   ├── AlDhafraConnect.slnx        # solution file (format created by the .NET 10 SDK; .sln also works)
│   ├── src/AlDhafraConnect.Api/
│   │   ├── Program.cs
│   │   ├── Features/
│   │   │   ├── Businesses/         # endpoints, DTOs, service
│   │   │   ├── ContactClicks/      # tracked contact link (WhatsApp / Instagram)
│   │   │   ├── Events/             # event page endpoint (Liwa Festival pilot page)
│   │   │   ├── Health/             # /health (liveness) and /health/db (database check)
│   │   │   ├── Lookups/            # categories and areas
│   │   │   ├── Share/              # product preview page for WhatsApp enquiries
│   │   │   ├── Stats/              # pilot statistics for the dashboard
│   │   │   └── Auth/               # (planned) admin login
│   │   ├── Data/                   # AppDbContext, entities, migrations, seed data
│   │   ├── Infrastructure/
│   │   │   ├── Database/           # connection-string conversion, development-only sample data
│   │   │   ├── Import/             # operator command: load a real business and its photos (Cloudinary)
│   │   │   ├── Localization/       # English / Arabic text selection
│   │   │   └── Reports/            # operator command: contact-click report
│   │   └── appsettings.json        # no secrets here
│   └── tests/AlDhafraConnect.Api.Tests/
└── frontend/
    ├── angular.json
    ├── public/i18n/                # en.json, ar.json
    └── src/
        ├── environments/           # API base URL per environment
        └── app/
            ├── core/               # API, language, saved, source and enquiry services
            ├── shared/             # business card, gallery, heart button, loading
            └── features/
                ├── home/
                ├── businesses/     # list, detail, owner offers
                ├── events/         # event page (Liwa Festival pilot)
                ├── saved/          # saved businesses and products
                ├── dashboard/      # pilot dashboard, owner voices
                ├── poster/         # printable QR pages
                └── admin/          # (planned) login and forms
```

---

## Open points

1. **The MVP scope is not final.** Further business interviews are planned. This architecture can absorb small changes in scope (for example adding reviews or event links).
2. **Provider limits must be verified before deployment.** The limits mentioned in this document (Back4app resources, address lifetime and usage; Neon storage and compute; Cloudinary monthly usage; Cloudflare Pages builds) reflect each provider's documentation at the time of writing. They are **not guaranteed or permanent** and can change. Check each provider's current documentation and account usage pages before deploying and again before the demo.

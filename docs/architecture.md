# Al Dhafra Connect: Technical Architecture

**Project:** Al Dhafra Connect (Tatweer Hackathon – Al Dhafra, Community track)
**Document status:** Selected architecture for the MVP
**Last updated:** 8 December 2026

> **Demo-only MVP.** Al Dhafra Connect is being built as a hackathon demonstration and pilot. It is not a commercial production service. The hosting setup below is designed for a demo and a small pilot group of businesses, not for high traffic or guaranteed uptime.

> No application code has been written yet. This document records the technology choices selected before development begins.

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
- all user-facing text goes through ngx-translate (`assets/i18n/en.json`, with `ar.json` prepared); no hard-coded strings;
- **RTL directionality is implemented explicitly; it does not happen automatically.** A language switch sets `lang` and `dir="rtl"` on the document root and provides the direction to Angular Material through the CDK `Directionality`/`dir` attribute; layouts use direction-neutral CSS (logical properties such as `margin-inline-start`) and directional icons are mirrored where needed;
- business, product and category content has separate English and Arabic fields (see section 3), so Arabic content can be entered even before the interface is fully translated.

## 2. Backend: ASP.NET Core 10 Web API (single project, REST)

| | |
|---|---|
| **Why** | The developer's strongest skill. Fast, well documented, with built-in OpenAPI document generation. |
| **Platform version** | **.NET 10 (LTS)**, supported until November 2028. Projects target `net10.0`, and a `global.json` in `backend/` pins the .NET 10 SDK so local builds, CI and Docker use the same version. (.NET 8 reached end of support in November 2026.) |
| **Structure** | **One project organised by feature** (`Features/Businesses`, `Features/Products`, …). It can be split into more projects later if it grows. |
| **API style** | REST + JSON. The OpenAPI document is generated with `Microsoft.AspNetCore.OpenApi` (see the Swagger UI note below). Public endpoints need no login to read; admin endpoints are protected. |
| **Packaging** | A multi-stage **Dockerfile** in `backend/`. Build image: `mcr.microsoft.com/dotnet/sdk:10.0`. Runtime image: `mcr.microsoft.com/dotnet/aspnet:10.0`. Docker is used because the API host (Render) runs .NET applications as containers. |
| **Statelessness** | The API stores nothing on its own disk. Data goes to PostgreSQL and images go to Cloudinary, because the host's file system is reset on every restart. |
| **Complexity** | Low |
| **Needed for MVP?** | Yes |

**Swagger UI:** generating an OpenAPI document with `Microsoft.AspNetCore.OpenApi` (`app.MapOpenApi()`, served at `/openapi/v1.json`) does **not** by itself provide an interactive Swagger page. For an interactive page, the implementation plan adds the `Swashbuckle.AspNetCore.SwaggerUI` package and configures it to read the generated document, for example `app.UseSwaggerUI(o => o.SwaggerEndpoint("/openapi/v1.json", "v1"))`, enabled in the Development environment only. OpenAPI generation itself stays with `Microsoft.AspNetCore.OpenApi`.

**Measuring community benefit:** the WhatsApp button goes through the API first (for example `GET /api/go/whatsapp/{businessId}`). The API records the click and then forwards the visitor to WhatsApp. This gives a count of **WhatsApp contact clicks** (potential customer contacts) per business.

> A click shows that a visitor opened WhatsApp for that business. It does **not** prove that a message was sent, an enquiry was made or a sale occurred. Where outcomes are reported, click counts are combined with feedback from the participating business owners.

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
- `Business`: `NameEn`, `NameAr`, short URL name (slug), category, `DescriptionEn`, `DescriptionAr`, **town/area**, **service-area / delivery note** (`ServiceAreaEn`, `ServiceAreaAr`), WhatsApp number, Instagram, published yes/no, **consent** (`ConsentDate`, `ConsentMethod`, optional `ConsentNote`)
- `Product`: `NameEn`, `NameAr`, `DescriptionEn`, `DescriptionAr`, optional "price from", customisable yes/no
- `Image`
- `WhatsAppClick`: business, product, time, where the visitor came from

**Bilingual content (MVP structure):** localized text is stored in simple paired columns: `NameEn`/`NameAr` and `DescriptionEn`/`DescriptionAr` (plus `ServiceAreaEn`/`ServiceAreaAr` on `Business`). English fields are required; Arabic fields are optional. The API returns the text for the requested language (for example `?lang=ar` or the `Accept-Language` header) and **falls back to English when the Arabic field is empty**. A separate translations table is not needed for the MVP. Town/area values are a fixed seeded list with English and Arabic names.

**Consent recording:** a business is published only after the owner's consent is recorded, with three simple fields:
- `ConsentDate`: when consent was given;
- `ConsentMethod`: how it was given: `WhatsApp`, `Written` (paper or email) or `InPerson`;
- `ConsentNote` (optional, short): for example "WhatsApp message confirming photos and details may be published".

No other consent-management features are planned for the MVP.

**Privacy:** many businesses are home-based. Store the **town or area** (Ruwais, Ghayathi, Mirfa, Liwa, Madinat Zayed…), **not an exact home address**, unless the owner chooses to share it. Publish a business only with the owner's consent.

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

## 6. Login: ASP.NET Core Identity + JWT (admin first)

| | |
|---|---|
| **Visitors and residents** | **No login.** Browsing has no barriers. |
| **MVP** | **Admin login and the `Admin` role only.** The admin adds and manages business profiles **with each business owner's consent**. This suits a small pilot group who mainly use WhatsApp. |
| **Deferred** | `BusinessOwner` role, business-owner login and all self-service features (owners editing their own profiles). |
| **Complexity** | Medium |
| **Needed for MVP?** | Admin login only |
| **Later** | Business-owner login and self-service editing, phone/WhatsApp code login, reviews from verified customers |

## 7. Hosting and deployment

| Part | Service | How it deploys |
|---|---|---|
| Frontend | **Cloudflare Pages** | Deployed by GitHub Actions (Direct Upload with Wrangler). Served at a `*.pages.dev` address. |
| API | **Render** web service (Docker), **subject to compatibility testing** (see below) | Deployed by GitHub Actions, which triggers a Render deploy hook; Render builds `backend/Dockerfile`. Served at a `*.onrender.com` address. |
| Database | **Neon** PostgreSQL | Managed; schema changes applied by GitHub Actions with EF Core migrations. |
| Images | **Cloudinary** | Managed; accessed through the API. |
| CI/CD | **GitHub Actions** | One workflow: builds and tests on every push and pull request; deploys on pushes to `main` only after the build/test job succeeds. |

### Deployment pipeline (GitHub Actions)

A **single workflow**, `.github/workflows/ci-cd.yml`, with separate jobs. The dependency between testing and deployment is **explicit**, using `needs:`; it is not assumed.

| Job | Runs when | `needs` | What it does |
|---|---|---|---|
| `build-test` | Every push and pull request | – | Backend: `actions/setup-dotnet` with .NET 10 (from `global.json`), `dotnet restore`, `dotnet build`, `dotnet test`. Frontend: `npm ci`, lint, `npm run build`. Uploads the Angular build output as an artifact. |
| `migrate-db` | Push to `main` only | `build-test` | Applies EF Core migrations to Neon (`dotnet ef database update` or a migration bundle). Migrations run here rather than at API start-up, so waking the API stays fast. |
| `deploy-api` | Push to `main` only | `migrate-db` | Calls the Render **deploy hook** (`curl -fsS -X POST "$RENDER_DEPLOY_HOOK_URL"`). Render pulls the commit and builds the Docker image. Auto-deploy in Render is switched off, so only tested commits are deployed. |
| `deploy-frontend` | Push to `main` only | `build-test` | Downloads the build artifact and publishes it with `npx wrangler pages deploy <build-output-dir> --project-name=<pages-project>`. |
| `smoke-test` | Push to `main` only | `deploy-api`, `deploy-frontend` | Checks that (1) `GET /health` on the API returns a successful (2xx) response, and (2) the frontend URL returns a successful response and serves the Angular application (the returned HTML contains the app's root element, for example `<app-root>`). The API check retries to allow for Render's build and cold-start (wake-up) time. |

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
| `RENDER_DEPLOY_HOOK_URL` | Triggering the API deployment |
| `NEON_CONNECTION_STRING` | Applying EF Core migrations |

**Render environment variables** (set in the Render dashboard, never in the repo): database connection string, Cloudinary credentials, JWT signing key, allowed CORS origin, `ASPNETCORE_ENVIRONMENT=Production`.

**API port:** the ASP.NET Core API **must listen on the port provided by Render** through the `PORT` environment variable, on all interfaces (`0.0.0.0`). Configure Kestrel from `PORT` (for example `ASPNETCORE_HTTP_PORTS=$PORT` in the container start command) rather than relying on the .NET default port.

### One-time setup steps

1. **Neon:** create a project and database; copy the pooled connection string.
2. **Cloudinary:** create an account; note the cloud name, API key and API secret.
3. **Render:** create a web service from this repository using Docker (root `backend/`), turn off auto-deploy, add the environment variables above, and copy the deploy hook URL.
4. **Cloudflare:** create a Pages project for Direct Upload; create an API token with Pages edit permission; note the account ID.
5. **GitHub:** create a `production` environment under *Settings → Environments* and add the four secrets above to it.
6. Push to `main` and check that every job in the `ci-cd.yml` run passes, including the smoke test.

### Render compatibility testing

Render is the selected API host **subject to a compatibility test on day 1 of development**, using a minimal API that only exposes `/health` and reads one row from Neon. The test passes when:

- the Docker image builds on Render and the API listens on the port Render provides (the `PORT` environment variable, mapped through `ASPNETCORE_HTTP_PORTS` or `ASPNETCORE_URLS`);
- the API connects to Neon over SSL using the pooled connection string;
- the Cloudflare Pages frontend can call the API (CORS and HTTPS);
- start-up after sleep (cold start) is measured and is acceptable for a demo (target: under about a minute, with the frontend's wake-up message covering the wait);
- the API runs within the instance's memory and CPU without crashing.

If any check fails and cannot be fixed quickly, switch to the API fallback in the table below.

**Cloudflare Pages notes:**
- Angular routes work without extra configuration: when the deployment has no top-level `404.html`, Pages serves `index.html` for unknown paths (single-page application mode).
- The API address is set per environment in the Angular build (`environment.prod.ts`).

**Render notes (important for the demo):**
- **Sleep after inactivity:** the API instance stops after **15 minutes without traffic**, and the next request can take **up to about a minute** while it starts again.
- **Monthly instance-hours allowance:** about 750 hours per workspace per month at the time of writing, which is enough for **one** always-reachable service. Do not run extra services in the same workspace, and do not keep the API awake 24/7 with automated pings.
- **Other workspace usage limits:** instance hours are not the only limit. **Outbound bandwidth, build minutes and other workspace usage must be monitored** in the Render dashboard, because usage beyond what the workspace plan includes may result in additional charges. The instance-hour allowance alone does not guarantee that no charges apply. Keep responses small (images are served by Cloudinary, not the API) and check usage regularly during development and the pilot.
- **Ephemeral file system:** anything written to disk is lost on restart. Nothing is stored locally (see section 2).
- **Possible restarts at any time:** the API must start cleanly and quickly.

**Mitigations:**
1. The frontend shows a friendly "Waking up the service…" message with automatic retry when the first API call is slow, instead of an error.
2. `GET /health` endpoint: open it (or the site) **2–3 minutes before** any demo, judging session or user-testing session so the API and the database are both awake.
3. Public pages cache category and business lists in the browser for a short time, so repeat navigation does not wait on the API.
4. CORS on the API allows only the Cloudflare Pages address (and `localhost` in development).

**Secrets:** the repository is public, so connection strings and API keys are **never committed**. They are stored as **environment variables in Render**, as **GitHub Actions secrets**, and in .NET user-secrets on the development machine.

### Fallback options

| If this is unsuitable… | Fallback |
|---|---|
| **Render** (sleep delay unacceptable, or the service is unavailable) | Run the API on the development laptop during the demo and expose it with a **Cloudflare quick tunnel** (`cloudflared tunnel --url http://localhost:<port>`), pointing the frontend at the tunnel address. The database stays on Neon. |
| **Cloudflare Pages** | **GitHub Pages** from this public repository is a *possible* fallback, **not a guaranteed drop-in replacement**. It needs its own configuration: a copy of `index.html` saved as `404.html` for Angular routes, and the correct base path (`--base-href`) if the site is served from a repository sub-path. Angular routing and the GitHub Pages deployment must be **tested separately before relying on it**. |
| **Neon** (storage or compute allowance reached) | PostgreSQL in Docker on the development laptop, used together with the tunnel fallback above. EF Core migrations recreate the schema; a seed script reloads the demo data. |
| **Cloudinary** (usage allowance reached) | Serve the small set of demo images as static files from the frontend deployment, and disable uploads for the rest of the demo. |

## 8. UI/UX design tools

| Tool | Use | Needed for MVP? |
|---|---|---|
| Excalidraw or paper | Quick rough layouts of the screens | Yes |
| Figma | A polished design for the presentation | Optional |
| Google Lighthouse | Phone speed and accessibility checks | Yes |

**MVP screens:**
1. Home page with categories and search
2. Business list with filters
3. Business profile with products and the WhatsApp button
4. Admin login
5. Admin: add/edit businesses and products
6. Admin: dashboard showing WhatsApp contact clicks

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
| Business profiles with area and service-area note (added by the admin with owner consent) | Business-owner login and self-service editing |
| Product showcase with photos | Customer reviews and ratings |
| Browse and filter by category and area; text search | Full Arabic translation across every screen (stretch goal) |
| WhatsApp contact button that records clicks | Map view |
| Admin login (Admin role only) and admin screens | Links to events and visitor experiences (e.g. Liwa Festival guides) |
| Dashboard of WhatsApp contact clicks (potential customer contacts) | Install-to-home-screen, Flutter app |
| Phone-friendly, English-first site with ngx-translate and explicit RTL foundations | Payments or delivery integration (deliberately left out) |

---

## Final recommended stack

| Layer | Choice |
|---|---|
| Frontend | Angular + Angular Material + ngx-translate (English-first; translation and RTL foundations from day one; full Arabic translation is a stretch goal) |
| Backend | ASP.NET Core 10 Web API on .NET 10 LTS, single project organised by feature, REST + OpenAPI (`Microsoft.AspNetCore.OpenApi`) with Swagger UI (`Swashbuckle.AspNetCore.SwaggerUI`, development only), packaged with Docker (`mcr.microsoft.com/dotnet/sdk:10.0` build, `mcr.microsoft.com/dotnet/aspnet:10.0` runtime) |
| Database | PostgreSQL on Neon |
| Data access | EF Core 10 + Npgsql.EntityFrameworkCore.PostgreSQL 10.x (code-first migrations, connection retry, paired En/Ar text columns) |
| Images | Cloudinary (limited demo image set) |
| Login | ASP.NET Core Identity + JWT (Admin login and Admin role only for the MVP; business-owner login deferred) |
| Customer contact | WhatsApp click-to-chat, routed through the API to record WhatsApp contact clicks |
| Frontend hosting | Cloudflare Pages |
| API hosting | Render web service (Docker), subject to compatibility testing |
| CI/CD | GitHub Actions, single `ci-cd.yml` workflow: `build-test` job, then deploy jobs chained with `needs:` (migrations, Render deploy hook, Wrangler, smoke test) |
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
   │  ASP.NET Core 10 Web API (Render · Docker · *.onrender) │
   │  Businesses · Products · Categories · Auth (JWT)        │
   │  Contact clicks: /go/whatsapp/{id} → log → redirect     │
   │  Sleeps after 15 min idle; wakes on next request        │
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
                      │   ├──► migrate-db ──► deploy-api ─┐  (Render) │
                      │   │      (Neon)                   ├──► smoke  │
                      │   └──► deploy-frontend ───────────┘     -test │
                      │          (Cloudflare Pages)                   │
                      └───────────────────────────────────────────────┘
```

---

## Suggested project folder structure

```
aldhafra-connect/
├── README.md
├── LICENSE                         # consider MIT
├── .gitignore                      # .NET + Node/Angular
├── .github/workflows/
│   └── ci-cd.yml                   # build-test job; deploy jobs chained with needs:
├── docs/
│   ├── architecture.md
│   ├── research/                   # interview notes (anonymised)
│   └── wireframes/
├── docker-compose.yml              # local Postgres only
├── backend/
│   ├── Dockerfile                  # multi-stage: sdk:10.0 build, aspnet:10.0 runtime
│   ├── global.json                 # pins the .NET 10 SDK
│   ├── AlDhafraConnect.slnx        # solution file (format created by the .NET 10 SDK; .sln also works)
│   ├── src/AlDhafraConnect.Api/
│   │   ├── Program.cs
│   │   ├── Features/
│   │   │   ├── Businesses/         # endpoints, DTOs, service
│   │   │   ├── Products/
│   │   │   ├── Categories/
│   │   │   ├── ContactClicks/      # WhatsApp contact-click tracking + stats
│   │   │   ├── Health/             # /health for warm-up checks
│   │   │   └── Auth/
│   │   ├── Data/
│   │   │   ├── AppDbContext.cs
│   │   │   ├── Entities/
│   │   │   ├── Migrations/
│   │   │   └── Seed/               # categories, towns, demo data
│   │   ├── Infrastructure/
│   │   │   └── Images/             # Cloudinary wrapper
│   │   └── appsettings.json        # no secrets here
│   └── tests/AlDhafraConnect.Api.Tests/
└── frontend/
    ├── angular.json
    └── src/
        ├── app/
        │   ├── core/               # API services, auth, interceptors, wake-up retry
        │   ├── shared/             # reusable components, pipes
        │   └── features/
        │       ├── home/
        │       ├── businesses/     # list, detail
        │       └── admin/          # login, dashboard, forms
        ├── environments/           # API base URL per environment
        └── assets/i18n/            # en.json, ar.json
```

---

## Open points

1. **The MVP scope is not final.** Further business interviews are planned. This architecture can absorb small changes in scope (for example adding reviews or event links).
2. **Provider limits must be verified before deployment.** The limits mentioned in this document (Render instance hours, sleep behaviour, bandwidth and other workspace usage; Neon storage and compute; Cloudinary monthly usage; Cloudflare Pages builds) reflect each provider's documentation at the time of writing. They are **not guaranteed or permanent** and can change. Check each provider's current documentation and account usage pages before deploying and again before the demo.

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
| **Why** | Strong existing experience with Angular. Angular Material provides ready-made components that work well on phones and **support right-to-left (RTL) layout for Arabic**. |
| **Approach** | A responsive website rather than a native app, so there is nothing to install. |
| **Complexity** | Low |
| **Needed for MVP?** | Yes |
| **Later** | Install-to-home-screen (PWA) support, server-side rendering for better Google visibility, a Flutter app only if users ask for one |

**Arabic/English:** use a translation library (ngx-translate) from day one, even if only key screens are translated at first. Adding Arabic support later is much harder than starting with it.

## 2. Backend: ASP.NET Core 8 Web API (single project, REST)

| | |
|---|---|
| **Why** | The developer's strongest skill. Fast, well documented, and generates Swagger documentation automatically. |
| **Structure** | **One project organised by feature** (`Features/Businesses`, `Features/Products`, …). It can be split into more projects later if it grows. |
| **API style** | REST + JSON with an OpenAPI/Swagger page. Public endpoints need no login to read; admin and owner endpoints are protected. |
| **Packaging** | A **Dockerfile** in `backend/`, because the API host (Render) runs .NET applications as Docker containers. |
| **Statelessness** | The API stores nothing on its own disk. Data goes to PostgreSQL and images go to Cloudinary, because the host's file system is reset on every restart. |
| **Complexity** | Low |
| **Needed for MVP?** | Yes |

**Measuring community benefit:** the WhatsApp button goes through the API first (for example `GET /api/go/whatsapp/{businessId}`). The API records the click and then forwards the visitor to WhatsApp. This gives **real numbers on customer enquiries per business**.

## 3. Database: PostgreSQL on Neon

| | |
|---|---|
| **Why** | Familiar and dependable. Its built-in text search is enough for search. Neon is managed Postgres that needs no server maintenance. |
| **Plan limits to design for** | 1 GB storage per project and a monthly compute-hours allowance (check Neon's current limits). Ample for a pilot with a few dozen businesses, because images are stored in Cloudinary, not in the database. |
| **Scale to zero** | The database compute suspends after about 5 minutes without queries and resumes on the next query, which adds a short delay. Enable Npgsql/EF Core **connection retry** (`EnableRetryOnFailure`) and use Neon's **pooled connection string**. |
| **Local development** | Postgres in Docker, or a normal local install |
| **Complexity** | Low |
| **Needed for MVP?** | Yes |

**Main tables for the MVP:**
- `Category`
- `Business`: name, short URL name, category, description, **town/area**, **service-area / delivery note**, WhatsApp number, Instagram, published yes/no, owner
- `Product`: name, description, optional "price from", customisable yes/no
- `Image`
- `EnquiryClick`: business, product, time, where the visitor came from

**Privacy:** many businesses are home-based. Store the **town or area** (Ruwais, Ghayathi, Mirfa, Liwa, Madinat Zayed…), **not an exact home address**, unless the owner chooses to share it. Publish a business only with the owner's consent.

## 4. Data access: Entity Framework Core 8 + Npgsql

| | |
|---|---|
| **Why** | Code-first migrations, very little boilerplate, familiar from .NET work. Dapper is not needed at this size. |
| **Complexity** | Low |
| **Needed for MVP?** | Yes |

## 5. Image storage: Cloudinary

| | |
|---|---|
| **Why** | Product photos are central to the platform. Cloudinary **automatically resizes, compresses and serves images quickly**, which keeps the site fast on phones. |
| **Flow** | A photo is uploaded, the API checks the file type and size and sends it to Cloudinary, and only the image link is stored in Postgres. |
| **Usage policy** | A **limited set of demo images**: a few photos per pilot business, resized on upload (for example max 1600 px wide), with deliveries using automatic format and quality (`f_auto,q_auto`) at fixed sizes, so the monthly usage allowance is not exceeded. |
| **Complexity** | Low |
| **Needed for MVP?** | Yes |

## 6. Login: ASP.NET Core Identity + JWT (admin first)

| | |
|---|---|
| **Visitors and residents** | **No login.** Browsing has no barriers. |
| **MVP** | **The admin adds businesses on their behalf**, with their consent. This suits a small pilot group who mainly use WhatsApp. |
| **Roles** | `Admin` and `BusinessOwner` roles set up from the start. Owner self-service editing is a stretch goal. |
| **Complexity** | Medium |
| **Needed for MVP?** | Admin login only |
| **Later** | Owners editing their own profiles, phone/WhatsApp code login, reviews from verified customers |

## 7. Hosting and deployment

| Part | Service | How it deploys |
|---|---|---|
| Frontend | **Cloudflare Pages** | Connected to the GitHub repo; builds the Angular app and deploys on every push to `main`. Served at a `*.pages.dev` address. |
| API | **Render** (web service, Docker) | Connected to the GitHub repo; builds `backend/Dockerfile` and deploys on every push to `main`. Served at a `*.onrender.com` address. |
| Database | **Neon** | Managed; schema changes applied with EF Core migrations. |
| Images | **Cloudinary** | Managed; accessed through the API. |
| Continuous integration | **GitHub Actions** | Builds and tests the API and the Angular app on every push and pull request. Deployment itself is handled by Cloudflare Pages and Render. |

**Cloudflare Pages notes:**
- Build command `npm run build` in `frontend/`; output folder `dist/<project>/browser`.
- Angular routes work without extra configuration: when the project has no top-level `404.html`, Pages serves `index.html` for unknown paths (single-page application mode).
- The API address is set per environment in the Angular build.

**Render notes (important for the demo):**
- **Sleep after inactivity:** the API instance stops after **15 minutes without traffic**, and the next request can take **up to about a minute** while it starts again.
- **Monthly instance-hours allowance:** about 750 hours per workspace per month, which is enough for **one** always-reachable service. Do not run extra services in the same workspace, and do not keep the API awake 24/7 with automated pings.
- **Ephemeral file system:** anything written to disk is lost on restart. Nothing is stored locally (see section 2).
- **Possible restarts at any time:** the API must start cleanly and quickly.

**Mitigations:**
1. The frontend shows a friendly "Waking up the service…" message with automatic retry when the first API call is slow, instead of an error.
2. `GET /health` endpoint: open it (or the site) **2–3 minutes before** any demo, judging session or user-testing session so the API and the database are both awake.
3. Public pages cache category and business lists in the browser for a short time, so repeat navigation does not wait on the API.
4. CORS on the API allows only the Cloudflare Pages address (and `localhost` in development).

**Secrets:** the repository is public, so connection strings and API keys are **never committed**. They are stored as **environment variables in Render** (and as GitHub Actions secrets where needed), and in .NET user-secrets on the development machine.

### Fallback options

| If this is unsuitable… | Fallback |
|---|---|
| **Render** (sleep delay unacceptable, or the service is unavailable) | Run the API on the development laptop during the demo and expose it with a **Cloudflare quick tunnel** (`cloudflared tunnel --url http://localhost:<port>`), pointing the frontend at the tunnel address. The database stays on Neon. |
| **Cloudflare Pages** | **GitHub Pages** from this public repository, with a copy of `index.html` saved as `404.html` so Angular routes still work. |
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
6. Admin: dashboard showing enquiry clicks

## 9. Development and testing tools

| Tool | Purpose | Needed for MVP? |
|---|---|---|
| Visual Studio 2022 Community / VS Code | Writing code | Yes |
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
| Business profiles with area and service-area note | Owners editing their own profiles |
| Product showcase with photos | Customer reviews and ratings |
| Browse and filter by category and area; text search | Arabic for every screen (the setup from day one is in the MVP) |
| WhatsApp contact button that records clicks | Map view |
| Admin login and admin screens | Links to events and visitor experiences (e.g. Liwa Festival guides) |
| Enquiry-click dashboard to show impact | Install-to-home-screen, Flutter app |
| Phone-friendly English site, ready for Arabic | Payments or delivery integration (deliberately left out) |
| | Production hosting with always-on API and custom domain |

---

## Final recommended stack

| Layer | Choice |
|---|---|
| Frontend | Angular + Angular Material + ngx-translate (EN/AR ready) |
| Backend | ASP.NET Core 8 Web API, single project organised by feature, REST + Swagger, packaged with Docker |
| Database | PostgreSQL on Neon |
| Data access | EF Core 8 + Npgsql (code-first migrations, connection retry) |
| Images | Cloudinary (limited demo image set) |
| Login | ASP.NET Core Identity + JWT (Admin role; BusinessOwner role later) |
| Customer contact | WhatsApp click-to-chat, routed through the API to record clicks |
| Frontend hosting | Cloudflare Pages |
| API hosting | Render web service (Docker) |
| CI/CD | GitHub Actions for build and tests; automatic deploys from GitHub by Cloudflare Pages and Render |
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
   │  ASP.NET Core 8 Web API  (Render · Docker · *.onrender) │
   │  Businesses · Products · Categories · Auth (JWT)        │
   │  Enquiries: /go/whatsapp/{id} → log click → redirect    │
   │  Sleeps after 15 min idle; wakes on next request        │
   └───────┬──────────────────────┬──────────────────┬───────┘
           │ EF Core              │ Upload SDK       │ 302 redirect
           ▼                      ▼                  ▼
   ┌───────────────┐     ┌─────────────────┐   ┌──────────────┐
   │ PostgreSQL    │     │ Cloudinary      │   │ WhatsApp     │
   │ (Neon)        │     │ demo images     │   │ wa.me chat   │
   └───────────────┘     └─────────────────┘   └──────────────┘

   GitHub repo ──► GitHub Actions (build + test)
              ├──► Cloudflare Pages (auto-deploy frontend)
              └──► Render (auto-deploy API container)
```

---

## Suggested project folder structure

```
aldhafra-connect/
├── README.md
├── LICENSE                         # consider MIT
├── .gitignore                      # .NET + Node/Angular
├── .github/workflows/
│   └── ci.yml                      # build + test API and Angular
├── docs/
│   ├── architecture.md
│   ├── research/                   # interview notes (anonymised)
│   └── wireframes/
├── docker-compose.yml              # local Postgres only
├── backend/
│   ├── Dockerfile                  # container image for Render
│   ├── AlDhafraConnect.sln
│   ├── src/AlDhafraConnect.Api/
│   │   ├── Program.cs
│   │   ├── Features/
│   │   │   ├── Businesses/         # endpoints, DTOs, service
│   │   │   ├── Products/
│   │   │   ├── Categories/
│   │   │   ├── Enquiries/          # WhatsApp click tracking + stats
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
2. **Hosting plan limits** (Render instance hours and sleep behaviour, Neon storage and compute, Cloudinary monthly usage, Cloudflare Pages builds) should be re-checked against each provider's current documentation before the demo.

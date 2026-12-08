# Al Dhafra Connect: Technical Architecture

**Project:** Al Dhafra Connect (Tatweer Hackathon – Al Dhafra, Community track)
**Document status:** Recommended architecture for the MVP, pending final confirmation
**Last updated:** 8 December 2026

> No application code has been written yet. This document records the recommended technology choices before development begins.

---

## Guiding principles

- **Use tools the developer already knows well.** Build time is short and the developer is working alone, so learning new frameworks would cost days.
- **Keep it simple:** one web app, one API and one database. No microservices.
- **Use free hosted services** for images and hosting wherever possible.
- **Build for phones first.** Visitors arriving from QR codes or WhatsApp links must be able to use the site without installing anything.
- **Separate the MVP from later improvements.** Build the smallest version that works, then test it with real businesses.

---

## 1. Frontend: Angular + Angular Material

| | |
|---|---|
| **Why** | Strong existing experience with Angular. Angular Material provides ready-made components that work well on phones and **support right-to-left (RTL) layout for Arabic**. |
| **Approach** | A responsive website rather than a native app, so there is nothing to install. |
| **Complexity** | Low |
| **Cost** | Free |
| **Needed for MVP?** | Yes |
| **Later** | Install-to-home-screen (PWA) support, server-side rendering for better Google visibility, a Flutter app only if users ask for one |

**Arabic/English:** use a translation library (ngx-translate) from day one, even if only key screens are translated at first. Adding Arabic support later is much harder than starting with it.

## 2. Backend: ASP.NET Core 8 Web API (single project, REST)

| | |
|---|---|
| **Why** | The developer's strongest skill. Fast, well documented, and generates Swagger documentation automatically. |
| **Structure** | **One project organised by feature** (`Features/Businesses`, `Features/Products`, …). It can be split into more projects later if it grows. |
| **API style** | REST + JSON with an OpenAPI/Swagger page. Public endpoints need no login to read; admin and owner endpoints are protected. |
| **Complexity** | Low |
| **Cost** | Free |
| **Needed for MVP?** | Yes |

**Measuring community benefit:** the WhatsApp button goes through the API first (for example `GET /api/go/whatsapp/{businessId}`). The API records the click and then forwards the visitor to WhatsApp. This gives **real numbers on customer enquiries per business** at no cost.

## 3. Database: PostgreSQL

| | |
|---|---|
| **Why** | Familiar, free and dependable. Its built-in text search is enough for search. |
| **Hosting** | **Neon** (managed Postgres with a free tier). Alternative: Azure Database for PostgreSQL. |
| **Local development** | Postgres in Docker, or a normal local install |
| **Complexity** | Low |
| **Cost** | The free tier is enough for an MVP |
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
| **Cost** | Free |
| **Needed for MVP?** | Yes |

## 5. Image storage: Cloudinary

| | |
|---|---|
| **Why** | Product photos are central to the platform. Cloudinary **automatically resizes, compresses and serves images quickly**, which keeps the site fast on phones. |
| **Flow** | A photo is uploaded, the API checks the file type and size and sends it to Cloudinary, and only the image link is stored in Postgres. |
| **Complexity** | Low |
| **Cost** | The free tier is enough for an MVP |
| **Needed for MVP?** | Yes |
| **Alternative** | Azure Blob Storage (resizing would have to be handled manually) |

## 6. Login: ASP.NET Core Identity + JWT (admin first)

| | |
|---|---|
| **Visitors and residents** | **No login.** Browsing has no barriers. |
| **MVP** | **The admin adds businesses on their behalf**, with their consent. This suits a small pilot group who mainly use WhatsApp. |
| **Roles** | `Admin` and `BusinessOwner` roles set up from the start. Owner self-service editing is a stretch goal. |
| **Complexity** | Medium |
| **Cost** | Free |
| **Needed for MVP?** | Admin login only |
| **Later** | Owners editing their own profiles, phone/WhatsApp code login (codes sent by text have a cost), reviews from verified customers |

## 7. Hosting and deployment

| Part | Recommendation | Cost |
|---|---|---|
| Frontend | **Azure Static Web Apps** | Free tier |
| API | **Azure App Service** (Linux, .NET 8) | Free tier for development. The free tier goes to sleep and has CPU limits, so use a low-cost Basic tier for the demo period (check current pricing). |
| Database | Neon | Free tier |
| Images | Cloudinary | Free tier |
| Automatic deployment | **GitHub Actions**: build and deploy on every push to `main` | Free for public repositories |

Alternatives if needed: Render or Railway for the API.

**Security:** the repository is public, so connection strings and API keys must **never be committed**. Store them in **GitHub Secrets** and **App Service settings**, and use .NET user-secrets on the development machine.

## 8. UI/UX design tools

| Tool | Use | Needed for MVP? |
|---|---|---|
| Excalidraw or paper | Quick rough layouts of the screens | Yes |
| Figma (free) | A polished design for the presentation | Optional |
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
| Visual Studio 2022 / Rider + VS Code | Writing code | Yes |
| Git + GitHub | Version control | Yes |
| Swagger UI + Postman or Bruno | Testing the API | Yes |
| Docker Desktop | Local Postgres | Optional |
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

---

## Final recommended stack

| Layer | Choice |
|---|---|
| Frontend | Angular + Angular Material + ngx-translate (EN/AR ready) |
| Backend | ASP.NET Core 8 Web API, single project organised by feature, REST + Swagger |
| Database | PostgreSQL on Neon |
| Data access | EF Core 8 + Npgsql (code-first migrations) |
| Images | Cloudinary |
| Login | ASP.NET Core Identity + JWT (Admin role; BusinessOwner role later) |
| Customer contact | WhatsApp click-to-chat, routed through the API to record clicks |
| Hosting | Azure Static Web Apps (frontend) + Azure App Service (API) |
| Automatic deployment | GitHub Actions |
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
   │  Angular web app  (Azure Static Web Apps)               │
   │  Public: home · browse · search · business profile      │
   │  Admin:  login · manage businesses/products · dashboard │
   └──────────────────────────┬──────────────────────────────┘
                              │ HTTPS / JSON (REST)
                              ▼
   ┌─────────────────────────────────────────────────────────┐
   │  ASP.NET Core 8 Web API  (Azure App Service)            │
   │  Businesses · Products · Categories · Auth (JWT)        │
   │  Enquiries: /go/whatsapp/{id} → log click → redirect    │
   └───────┬──────────────────────┬──────────────────┬───────┘
           │ EF Core              │ Upload SDK       │ 302 redirect
           ▼                      ▼                  ▼
   ┌───────────────┐     ┌─────────────────┐   ┌──────────────┐
   │ PostgreSQL    │     │ Cloudinary      │   │ WhatsApp     │
   │ (Neon)        │     │ product images  │   │ wa.me chat   │
   └───────────────┘     └─────────────────┘   └──────────────┘

   GitHub repo ──► GitHub Actions ──► deploys frontend + API
```

---

## Suggested project folder structure

```
aldhafra-connect/
├── README.md
├── LICENSE                         # consider MIT
├── .gitignore                      # .NET + Node/Angular
├── .github/workflows/
│   ├── api.yml                     # build, test, deploy API
│   └── web.yml                     # build, deploy Angular
├── docs/
│   ├── architecture.md
│   ├── research/                   # interview notes (anonymised)
│   └── wireframes/
├── docker-compose.yml              # local Postgres only
├── backend/
│   ├── AlDhafraConnect.sln
│   ├── src/AlDhafraConnect.Api/
│   │   ├── Program.cs
│   │   ├── Features/
│   │   │   ├── Businesses/         # endpoints, DTOs, service
│   │   │   ├── Products/
│   │   │   ├── Categories/
│   │   │   ├── Enquiries/          # WhatsApp click tracking + stats
│   │   │   └── Auth/
│   │   ├── Data/
│   │   │   ├── AppDbContext.cs
│   │   │   ├── Entities/
│   │   │   ├── Migrations/
│   │   │   └── Seed/               # categories, towns
│   │   ├── Infrastructure/
│   │   │   └── Images/             # Cloudinary wrapper
│   │   └── appsettings.json        # no secrets here
│   └── tests/AlDhafraConnect.Api.Tests/
└── frontend/
    ├── angular.json
    └── src/
        ├── app/
        │   ├── core/               # API services, auth, interceptors
        │   ├── shared/             # reusable components, pipes
        │   └── features/
        │       ├── home/
        │       ├── businesses/     # list, detail
        │       └── admin/          # login, dashboard, forms
        └── assets/i18n/            # en.json, ar.json
```

---

## Open points

1. **The MVP scope is not final.** Further business interviews are planned. This architecture can absorb small changes in scope (for example adding reviews or event links).
2. **Pricing and free-tier limits** for Azure, Neon and Cloudinary should be checked against their current websites before deployment.

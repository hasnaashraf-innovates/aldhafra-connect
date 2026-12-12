# Al Dhafra Connect

> A digital platform connecting Al Dhafra's small businesses with residents and visitors by showcasing local products and services, improving business visibility, and creating new opportunities for local entrepreneurs.

**Competition:** Tatweer Hackathon – Al Dhafra
**Track:** Community: *"From visitors to opportunity"*
**Participation:** Individual entry
**Status:** 🟡 Architecture selected, MVP planned. Development has started: **the backend (public API and database schema) and a first version of the visitor-facing website run locally; the website has been uploaded to Cloudflare Pages but is not yet connected to a live API.**

> **Hackathon demo and small pilot.** Al Dhafra Connect is being built as a hackathon demonstration and a small pilot with local businesses. It is not a production-ready commercial service.

---

## Table of Contents

1. [Overview](#overview)
2. [Problem Being Addressed](#problem-being-addressed)
3. [Proposed Solution](#proposed-solution)
4. [MVP Features](#mvp-features)
5. [Technology Stack](#technology-stack)
6. [Language Support](#language-support)
7. [Privacy and Consent](#privacy-and-consent)
8. [Target Users and Beneficiaries](#target-users-and-beneficiaries)
9. [Project Status](#project-status)
10. [Repository Structure](#repository-structure)
11. [Development Roadmap](#development-roadmap)
12. [Research Limitations](#research-limitations)

---

## Overview

Al Dhafra Connect is a community platform for the **Community track** of the Tatweer Hackathon – Al Dhafra. The track's challenge, *"From visitors to opportunity"*, asks how the region can turn visitor interest into lasting benefit for local people, including by connecting visitors with local producers and family businesses.

The project starts from a local problem rather than from a particular technology. Before proposing anything, I interviewed small business owners in **Al Dhannah (Al Dhafra Region, UAE)** to learn how they find customers today and what limits their growth. The initial research and pilot focus on Al Dhannah; the longer-term aim is the wider Al Dhafra region.

---

## Problem Being Addressed

### Preliminary interviews

I held short interviews with three home-based or small local businesses in Al Dhannah:

| # | Business type | How customers find them | Where customers are | Main difficulties mentioned |
|---|---|---|---|---|
| 1 | Baker and gift-hamper maker | Word of mouth, WhatsApp, Instagram | Mainly Al Dhannah; some gift-hamper enquiries and orders from Ghayathi, Mirfa and the Ruwais camp areas | Customers sometimes question homemade cake prices and may not appreciate ingredient quality, time, effort, creativity and customisation; some supplies have to come from Abu Dhabi |
| 2 | Candle maker | WhatsApp community groups and social media (especially Instagram) | Mainly Al Dhannah; orders from outside Al Dhannah sometimes come in but are sometimes declined | Delivering outside the area is difficult; worry about scam orders; customers with limited budgets who bargain heavily |
| 3 | Cosmetics seller | WhatsApp | Only Al Dhannah | Limited local market: *"Small area Ruwais is"* |

**What the businesses said they want:**

- **Baker:** a wider audience, a place to show cake designs, a way to connect with customers, and the ability to receive reviews.
- **Candle maker:** more customers, including visitors to Al Dhafra.
- **Cosmetics seller:** interested in reaching more customers, including Al Dhafra visitors. When asked what an app should offer, the answer was *"lets see"*; no specific features have been named yet.

### Emerging problem statement

> Small businesses in Al Dhannah and Al Dhafra often depend on word of mouth, WhatsApp groups and social media to reach customers. This can limit their visibility beyond their immediate community, and some face further barriers such as limited delivery, concerns about customer trust, bargaining, or difficulty showing what their products are worth. As a result, they may not be well placed to benefit from the wider visitor opportunities across Al Dhafra.

This is an **emerging problem supported by three preliminary interviews**, not a proven region-wide finding. It will be refined through further interviews (see [Research Limitations](#research-limitations)).

---

## Proposed Solution

Al Dhafra Connect is a mobile-first website that helps small local businesses become easier for residents and visitors to find, and makes it easy to contact them through the channel they already use: **WhatsApp**, or **Instagram** for owners who prefer not to share a phone number.

**Design principles:**

- **Simple for business owners.** For the pilot, the admin sets up and updates each business profile on the owner's behalf, with the owner's consent. Owners do not need to learn a new system.
- **Honest about each business's limits.** Each profile states its service area or delivery note. The platform does not promise delivery or services a business cannot provide.
- **Additive, not a replacement.** Customers are sent to the business's existing WhatsApp or Instagram rather than to a new ordering system.
- **Focused on visitors.** Local offerings are presented so that visitors to the region can discover them, in line with the *"From visitors to opportunity"* challenge.

---

## MVP Features

> ⚠️ **Partly built.** The MVP scope below follows the selected architecture; [Project Status](#project-status) shows what exists today. It may be refined after further interviews.

**Public (no login needed):**
- **Business profiles:** name, category, description, town/area, service-area or delivery note, and a WhatsApp or Instagram contact.
- **Product showcase with photos:** product name, description, optional "price from", and whether it can be customised.
- **Browse and filter** businesses by category and area.
- **Text search** across businesses and products.
- **Contact button** (WhatsApp, or Instagram when a business has no WhatsApp number) that records a **contact click** before opening the chat or profile.
- **Liwa Festival pilot page:** a page that presents local businesses to festival visitors. It states plainly that the businesses shown are a pilot proposal (they could set up a stall) and are not confirmed festival vendors.
- **QR codes:** a printable QR page for each business and for the festival page. A scan opens the page, and the contact clicks that follow are counted as coming from a QR code.
- **Current offer** (optional): a short offer line on a business page, entered by the admin from what the owner says. No messages are sent.

**Admin:**
- **Admin login** (Admin role only).
- **Manage businesses and products:** add, edit, upload photos, publish and unpublish, with the owner's consent recorded.
- **Dashboard of contact clicks** per business. For the pilot, a command-line click report (per business, product, channel and source) is already available; the dashboard itself is still planned.

> A contact click shows that a visitor opened WhatsApp or Instagram for a business (a *potential customer contact*). It does **not** prove that a message was sent or a sale took place. Any reported outcomes will combine click counts with feedback from the participating businesses.

**Deferred beyond the MVP:** business-owner login and self-service editing, customer reviews and ratings, map view, a wider events directory and visitor experiences beyond the Liwa Festival pilot page, and an installable or native mobile app.
**Deliberately out of scope:** online payments and delivery integration.

---

## Technology Stack

Selected for the MVP. The full reasoning, system diagram, deployment pipeline, hosting limitations and fallbacks are in **[docs/architecture.md](docs/architecture.md)**, which is the source of truth for technical decisions.

| Layer | Choice |
|---|---|
| Frontend | Angular + Angular Material + ngx-translate, mobile-first |
| Backend | ASP.NET Core 10 Web API on .NET 10 (LTS): single project organised by feature, REST, OpenAPI |
| Data access | EF Core 10 + Npgsql (`Npgsql.EntityFrameworkCore.PostgreSQL` 10.x) |
| Database | PostgreSQL on Neon |
| Images | Cloudinary |
| Authentication | ASP.NET Core Identity + JWT, **Admin role only for the MVP**; visitors browse without an account |
| Customer contact | WhatsApp click-to-chat links (or the Instagram profile), routed through the API to record contact clicks |
| Hosting | Cloudflare Pages (frontend) + Back4app Containers (API, in Docker), **subject to compatibility testing** (see [docs/architecture.md](docs/architecture.md)) |
| CI/CD | GitHub Actions |

> The API host may sleep after a period of inactivity, so the first request after a quiet period can take up to about a minute.

---

## Language Support

- The MVP is **English-first**.
- **Translation (ngx-translate) and right-to-left (RTL) foundations are set up from day one**, so Arabic can be added without reworking screens. RTL layout is implemented explicitly, not assumed.
- Business, product and category content has separate English and Arabic fields; Arabic is optional and falls back to English.
- **Full Arabic translation of every screen is a stretch goal.**

---

## Privacy and Consent

- A business is **published only with the owner's consent**, recorded with the date and method (for example WhatsApp or written confirmation).
- Profiles show the **town or area by default, not an exact home address**, because many participating businesses are home-based. An exact location is shown only if the owner chooses to share it.
- Visitors do not need an account, and no visitor personal data is required to browse.
- Secrets such as connection strings and API keys are never committed to this public repository.

---

## Target Users and Beneficiaries

**Primary users**
- **Small and home-based businesses in Al Dhafra**, starting with categories like those interviewed (home bakers and gift-hamper makers, candle makers, cosmetics sellers).
- **Residents** of Al Dhannah and the wider Al Dhafra region looking for local products and services.
- **Visitors** to Al Dhafra, including people attending regional events such as the Liwa Festival.

**Wider beneficiaries**
- **Local entrepreneurs**, including people running businesses from home, who gain another way to be found.
- **The Al Dhafra community and visitor economy**, through more visible local offerings and reasons to return.

---

## Project Status

| Status | Item |
|---|---|
| ✅ Done | Registered for the Tatweer Hackathon – Al Dhafra (Community track) and reviewed the challenge brief |
| ✅ Done | Three preliminary business interviews and an emerging problem statement |
| ✅ Done | Project README |
| ✅ Done | Architecture selected and documented ([docs/architecture.md](docs/architecture.md)) |
| ⏳ Pending | Further interviews to validate the problem and refine the MVP scope |
| ⏳ Pending | UI wireframes |
| ✅ Done | Backend foundation: .NET 10 API project, `/health` endpoint, OpenAPI/Swagger UI and Dockerfile, tested locally (Docker image not yet built) |
| ✅ Done | Initial database schema (EF Core 10 migration with English/Arabic fields, consent fields, category and area seed data), applied to a development database on Neon, and a `/health/db` check |
| ✅ Done | Public API (lookups, business list with filters and text search, business detail with products and images, contact-click redirect to WhatsApp or Instagram) and automated tests, run locally |
| ✅ Done | Liwa Festival pilot page, printable QR-code pages (scans counted as a contact source), optional "current offer" line, a business importer (photos to Cloudinary) a contact-click report command, a public pilot dashboard (`/dashboard`) with a Liwa Festival section, a warm sand-and-teal redesign, and a heart to save businesses and products on the visitor's own device (no account needed); run locally |
| ✅ Done | Production database prepared on Neon, with one pilot business loaded with its owner's consent |
| ✅ Done | First version of the visitor-facing website (Angular): home, business list with filters and search, business profile with products and a contact button; English with Arabic translation and right-to-left layout in progress, run locally |
| ⏳ Pending | Remaining MVP features: admin login and management, image upload from an admin area (see [Development Roadmap](#development-roadmap)) |
| ⏳ Pending | Hosting compatibility test, deployment pipeline and service integrations |
| ⏳ Pending | Pilot testing with local businesses and potential customers |
| ⏳ Pending | Final demo |

**The API is not deployed yet, and there is no deployment pipeline or admin area.** The website has been uploaded to Cloudflare Pages but is not yet connected to a live API. Photos for the pilot business are uploaded to Cloudinary by an operator command. Development and testing use a separate development database with clearly labelled test data; the production database holds only real, consented listings. The technology choices above describe the selected architecture and planned MVP.

---

## Repository Structure

Current contents of this repository:

```
aldhafra-connect/
├── README.md                          # this file
├── .gitignore
├── docs/
│   └── architecture.md                # selected technical architecture (source of truth)
└── backend/
    ├── global.json                    # pins the .NET 10 SDK
    ├── AlDhafraConnect.slnx           # solution
    ├── Dockerfile                     # multi-stage image for the API (not yet built or deployed)
    ├── src/AlDhafraConnect.Api/       # ASP.NET Core 10 API
    │   ├── Program.cs                 # startup, database connection, OpenAPI and Swagger UI (Development)
    │   ├── Features/Health/           # /health and /health/db
    │   ├── Features/Businesses/       # public list, filters, search and detail endpoints
    │   ├── Features/ContactClicks/    # tracked contact link (WhatsApp or Instagram)
    │   ├── Features/Events/           # event page endpoint (for example the Liwa Festival pilot page)
    │   ├── Features/Lookups/          # categories and areas
    │   ├── Data/                      # entities, AppDbContext, seed data, EF Core migrations
    │   └── Infrastructure/            # Neon connection URL conversion, language selection, business importer (Cloudinary), click report, development-only test data
    └── tests/AlDhafraConnect.Api.Tests/   # xUnit tests
└── frontend/                          # Angular app (Angular Material, ngx-translate)
    └── src/app/                       # core services, shared components, home / business list / business profile / event page / QR pages
```

The planned `.github/workflows/` folder, and the remaining feature folders inside the API, are described in [docs/architecture.md](docs/architecture.md#suggested-project-folder-structure) and will be added as development continues.

**Run the API locally** (requires the .NET 10 SDK and a PostgreSQL connection string, for example from a Neon development branch):

```
cd backend/src/AlDhafraConnect.Api
dotnet user-secrets set "ConnectionStrings:Default" "<your PostgreSQL connection string>"
dotnet ef database update
dotnet run
```

Then open `http://localhost:5038/swagger`.

**Operator commands** (run from `backend/src/AlDhafraConnect.Api`): `dotnet run -- --seed-sample-data` adds clearly fake businesses (Development only); `dotnet run -- --import-business <file.json>` loads one real business from a local file kept outside the repository and uploads its photos (outside Development it needs `--allow-production`); `dotnet run -- --click-report [--days 7]` prints contact clicks per business, product, channel and source. The connection string is kept in .NET user-secrets on the developer's machine and is never committed. `dotnet ef` needs the `dotnet-ef` 10.x tool and `ASPNETCORE_ENVIRONMENT=Development`.

---

## Development Roadmap

1. **Backend foundation** *(in progress)*: .NET 10 Web API project, Docker setup and a `/health` endpoint are created and tested locally; a first hosting test of the API on Back4app passed its health and database checks (remaining checks are listed in the architecture document).
2. **Database** *(initial schema done)*: EF Core 10 data model (categories, areas, businesses, products, images, contact clicks) with a migration and seed data for categories and areas, applied to a development database on Neon. It has been applied to the production database, which holds one pilot business so far.
3. **Business features** *(public API done locally)*: public API endpoints for listing, filtering, searching and viewing businesses and products, and contact-click tracking (WhatsApp or Instagram). Also done locally: the Liwa Festival pilot page, optional offer line, QR sources and a business importer that uploads photos to Cloudinary. Still to come: image upload from an admin area.
4. **Frontend** *(first version done locally)*: Angular app with Angular Material: home, business list with filters and search, business profile with products and a contact button; ngx-translate and RTL foundations; the Liwa Festival page and printable QR pages. Still to come: more screens, polish and full Arabic translation (stretch goal).
5. **Admin functions:** admin login (Identity + JWT), business and product management with consent recording, and the contact-click dashboard.
6. **Testing:** automated API tests, manual test checklist, phone performance checks, and sessions with pilot businesses and potential customers.
7. **Deployment:** GitHub Actions pipeline deploying the frontend to Cloudflare Pages and the API to Back4app, with a smoke test; demo preparation.

Further business interviews continue alongside development and may refine the MVP scope.

---

## Research Limitations

The findings in this README come from **three interviews** with small businesses in Al Dhannah. They are early, qualitative insights, **not** statistically validated conclusions about all businesses in Al Dhafra. The interview results are reported as they were heard; the problem statement and features are proposals that will be revisited as more evidence is gathered.

---

## Author

Developed by **Hasna Ashraf** ([@hasnaashraf-innovates](https://github.com/hasnaashraf-innovates)) as an individual entry in the **Tatweer Hackathon – Al Dhafra**, Community track.

# Al Dhafra Connect

> A digital platform that helps visitors to Al Dhafra, starting with visitors to the **Liwa Festival**, discover small local businesses and contact them directly, so that a visit turns into lasting opportunity for local entrepreneurs.

**Competition:** Tatweer Hackathon – Al Dhafra
**Track:** Community: *"From visitors to opportunity"*
**Participation:** Individual entry
**Status:** 🟢 Working demo and small pilot, live. The website and the API are deployed, four real Al Dhannah businesses are listed with their owners' consent, and four real people have tested it (see [Testing](#testing)).

**Live demo:** https://aldhafra-connect.pages.dev (the Liwa Festival page is at `/events/liwa-festival`)

**Demo videos:** [website demo, with sign-in, admin, likes and reviews](https://youtu.be/W8SDe1u3pic) · [mobile demo, with QR scan](https://youtu.be/aMGX6QP8tJw) · [earlier browser walkthrough](https://youtu.be/SZWe1u4W5q0) · [earlier phone walkthrough](https://youtu.be/6UKyxnJyEW0) · [demo page](docs/demo.md)

> **Hackathon demo and small pilot.** Al Dhafra Connect is built as a hackathon demonstration and a small pilot with local businesses. It is not a production-ready commercial service.

---

## Table of Contents

1. [Overview](#overview)
2. [Problem Being Addressed](#problem-being-addressed)
3. [Proposed Solution](#proposed-solution)
4. [Liwa Festival: Who Gains and Proof It Works](#liwa-festival-who-gains-and-proof-it-works)
5. [What Works Today](#what-works-today)
6. [How Contact Counting Works](#how-contact-counting-works)
7. [Technology Stack](#technology-stack)
8. [Language Support](#language-support)
9. [Privacy and Consent](#privacy-and-consent)
10. [Testing](#testing)
11. [Target Users and Beneficiaries](#target-users-and-beneficiaries)
12. [Project Status](#project-status)
13. [Future Work](#future-work)
14. [Repository Structure](#repository-structure)
15. [Run It Locally](#run-it-locally)
16. [Research Limitations](#research-limitations)

---

## Overview

Al Dhafra Connect is a community platform for the **Community track** of the Tatweer Hackathon – Al Dhafra. The track's challenge, *"From visitors to opportunity"*, asks how the region can turn visitor interest into lasting benefit for local people, including by connecting visitors with local producers and family businesses.

The **Liwa Festival** is the region's premier visitor event, and it is the main setting for this project: it brings many visitors to Al Dhafra for a few days, and the question is how some of that interest can reach the small local businesses who live and work here, during the visit and after visitors go home.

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

- **Simple for business owners.** For the pilot, the project owner sets up and updates each business profile on the owner's behalf, with the owner's consent. Owners do not need to learn a new system.
- **Honest about each business's limits.** Each profile states its service area or delivery note. The platform does not promise delivery or services a business cannot provide.
- **Additive, not a replacement.** Customers are sent to the business's existing WhatsApp or Instagram rather than to a new ordering system.
- **Built around the Liwa Festival.** The festival page and QR codes are the main way a visitor meets the local businesses, and the contact counts show how much interest the festival brought.
- **Focused on visitors.** Local offerings are presented so that visitors to the region can discover them, in line with the *"From visitors to opportunity"* challenge.

---

## Liwa Festival: Who Gains and Proof It Works

The challenge, *"From visitors to opportunity"*, asks who in Al Dhafra gains, what they gain, and how we know it works.

| Who gains | What they gain |
|---|---|
| **Small and home-based business owners** in Al Dhannah | Visitors can find them, see their work and message them directly on WhatsApp or Instagram, at the festival and afterwards |
| **Festival visitors** | An easy way to discover local products and services during the visit and to keep in touch after going home, with nothing to install and no account |
| **The Al Dhafra community** | More of the visitor interest stays with local people |

**Proof that it works.** Every contact tap is counted with how the visitor arrived: from the festival page or from a festival QR code. The pilot dashboard shows these counts, including the festival QR taps for each business. Real testers have used the site and their findings led to fixes (see [Testing](#testing)). Two limits are stated plainly:
- A contact tap shows that a visitor pressed a contact button. It does not prove that a message was sent or that anything was sold.
- The contact taps recorded so far come from development tests and the first testers, not from public use at the festival.

The listed businesses are a **pilot proposal**: they could set up a stall at the festival. They are not confirmed festival vendors.

---

## What Works Today

The working core is a mobile-first website that a visitor can use without an account or an install.

**For visitors and residents (public, no login). The Liwa Festival page is the main entry point:**
- **Liwa Festival pilot page:** presents the local businesses to festival visitors. It states plainly that they are a **pilot proposal** (they could set up a stall) and are not confirmed festival vendors.
- **QR codes:** a printable festival QR code, and a printable QR for each business listed on the festival page. A visitor who scans a code and then taps a contact button is counted as coming from the festival QR code.
- **Business profiles:** name, category, description, area, a service-area or delivery note, and a **swipeable photo gallery** (swipe, arrows, thumbnails).
- **Products with photos:** product name, description, optional "price from", and whether it can be customised.
- **Browse and search:** filter by category and area (categories are alphabetical, with "Other" last), and search text across businesses and products.
- **Direct contact:** a button opens the business's **WhatsApp** chat, or its **Instagram** chat when it has no WhatsApp number. On phones the link opens in the same tab, so it works in Safari on iPhone.
- **Product enquiries:** "Ask about this" on a product starts a WhatsApp message that **names the product** and carries a link to a small preview page with the product's photo. Instagram cannot pre-fill text, so the message is copied for the visitor to paste into the chat.
- **Share with a friend:** each business page has a button that opens the phone's share menu (or copies the link on a computer), so a visitor can pass a business on to someone else. Nothing about the visitor is recorded.
- **Saved (heart):** save businesses and products. A guest's saved items stay on the visitor's own device. A signed-in visitor's saved items are stored against their account, so they follow the visitor to another phone.
- **Owner words, with permission:** a short "What I offer" note on a business page, and an *Owner voices* section on the dashboard with owners' comments and a short video. Each is shown only with the owner's approval.
- **English and Arabic:** a language switch with right-to-left layout (see [Language Support](#language-support)).

**Sign-in (optional for visitors):**
- **Welcome card:** on a first visit a card offers *Sign in* or *Continue as guest*. A guest can browse and contact every business exactly as before; the choice is remembered on that device for 30 days. The card is not shown on the printable QR pages.
- **Visitors** can create an account with an email address that Amazon Cognito verifies, or sign in with Google, to keep their saved items across devices and to like and review products.
- **Likes and reviews:** a signed-in visitor can like or dislike each product and write one review per product (1 to 5 stars, an optional comment and a display name they choose). Likes and reviews are public; **dislike counts are shown only to the business owner and the admin**. Reviews are published immediately, the reviewer can edit or delete their own, and the admin can remove any review. The pilot dashboard shows the **three most liked products**, and owners and the admin see a likes and reviews table on *My account*.
- **Business owners** see a private *My account* page with the contact counts for their own business only. Owners are linked to their business by the project owner (the admin) using the owner's verified email address.
- **Admin** (the project owner) has an admin panel on *My account* to link or unlink an owner's email address and a business.
- Passwords are typed only on Cognito's own sign-in page (or Google's, for Google sign-in); this site and its API never see them.
- **Privacy and Terms pages** (`/privacy`, `/terms`, English and Arabic, linked from the footer) say in plain words what the site records and the pilot's terms of use.

**Pilot dashboard (`/dashboard`, public):**
- Contact taps for **All time, Last 7 days and Today** (today means since midnight UAE time), by channel (WhatsApp or Instagram), business, product, how the visitor arrived, and day.
- A **Liwa Festival section:** businesses listed, contact taps that started from the festival page, taps that started from the festival QR code, and the festival QR taps for each business.
- A single line shows how many businesses and products are listed now (this does not change with the period).

**Operator tools (command line):** an importer that loads one real business from a local file and uploads its photos, a click report, and a sample-data command that works only in development.

> A **contact tap** shows that a visitor pressed a contact button (a *potential customer contact*). It does **not** prove that a message was sent or that anything was sold. No personal details are collected.

---

## How Contact Counting Works

1. The contact button points to the API, not directly to WhatsApp: `GET /api/go/contact/{businessId}` (with an optional product and a source).
2. The API records one row (business, optional product, channel, source, time) and then redirects the visitor to WhatsApp or Instagram. **The business's phone number is never returned in an API response.**
3. The *source* comes from how the visitor arrived: a festival QR code (`?src=qr-liwa-festival`), the festival page, a business QR code, or the website directly. The site remembers it for the visit.
4. `GET /api/stats/pilot` returns totals only, by period, so the dashboard holds no visitor data.

---

## Technology Stack

The reasoning, system diagram, deployment notes and fallbacks are in **[docs/architecture.md](docs/architecture.md)**.

| Layer | Choice |
|---|---|
| Frontend | Angular 22 (standalone components and signals) + Angular Material + ngx-translate, mobile-first |
| Backend | ASP.NET Core 10 Web API on .NET 10 (LTS): single project organised by feature, REST, OpenAPI |
| Data access | EF Core 10 + Npgsql (`Npgsql.EntityFrameworkCore.PostgreSQL` 10.x) |
| Database | PostgreSQL on Neon |
| Images and video | Cloudinary |
| Sign-in | Amazon Cognito user pool (hosted sign-in page, authorization code flow with PKCE; email and password, or Google as a federated provider); the API checks the Cognito ID token |
| Customer contact | WhatsApp click-to-chat links, or an Instagram chat link, routed through the API to record contact taps |
| Hosting | Cloudflare Pages (website) and Back4app Containers (API, in Docker, built from this repository's `main` branch) |
| Tests | xUnit (126 automated backend tests) |

Sign-in is described in [docs/architecture.md](docs/architecture.md). The automated build and deployment pipeline is **not built yet** (see [Future Work](#future-work)); builds and deployments are currently started by hand.

---

## Language Support

- The site is **English-first**, with an Arabic version and right-to-left (RTL) layout.
- Translation (ngx-translate) and RTL are in place for the main screens: navigation, home, categories, business pages, the festival page, Saved, the dashboard and QR pages.
- Business, product and category content has separate English and Arabic fields; Arabic is optional and falls back to English.
- **The Arabic text has not yet been reviewed by a native speaker**, and full Arabic coverage of every screen is a stretch goal.

---

## Privacy and Consent

- A business is **published only with the owner's consent**, recorded with the date and method.
- Owners' photos, comments, "What I offer" notes and videos are shown only with the owner's approval.
- Profiles show the **town or area, not an exact home address**, because many participating businesses are home-based.
- Visitors do not need an account. Browsing and contacting a business work as a guest. The only data recorded for a guest is a contact tap (business, product, channel, source, time). No name, phone number or other personal detail of a guest is collected.
- A guest's saved items stay on the visitor's own device.
- If a visitor chooses to sign in, Cognito holds the account and its verified email address. The API stores that email address only for the visitor's saved items and, for owners, the link to their business. It is never shown to other visitors or on any public page. Passwords are held by Cognito, not by this project.
- Likes, dislikes and reviews are stored against the visitor's email address, which is never shown. A review shows the display name the visitor typed, the rating, the comment and the date to everyone. Reviews are not approved before they appear; the reviewer or the admin can delete them.
- The API accepts only valid Cognito ID tokens issued for this app and ignores everything else; the owner and admin endpoints answer 401 without one and 403 to the wrong role.
- Business phone numbers are stored only in the database and are never returned by the API or committed to this repository.
- Real business data, photos and consent records are kept outside this public repository. Secrets such as connection strings and API keys are never committed; they are held in .NET user-secrets locally and in the host's environment variables.

---

## Testing

- **Automated:** 94 xUnit tests cover contact links, the click report, the pilot statistics (including the Liwa Festival figures and the UAE-midnight "Today" period), the health endpoints and the database connection-string conversion.
- **Real people:** testing sessions are recorded in **[docs/testing/testing-log.md](docs/testing/testing-log.md)**: who tried it (a role, no full names), what worked, what failed and what changed because of it. Failures are recorded as well as successes.
- **What testing changed so far:** a tester on an iPhone found that the contact button did not open WhatsApp in Safari and that a blank page appeared. This led to same-tab contact links on phones, a swipe photo gallery, a stable API address, and product-named WhatsApp enquiries. The same tester re-tested after the fixes and confirmed that it works.

---

## Target Users and Beneficiaries

**Primary users**
- **Small and home-based businesses in Al Dhafra**, starting with Al Dhannah (the pilot lists a candle maker, a calligraphy and henna artist with two pages, and a herbal care maker).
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
| ✅ Done | Architecture selected and documented ([docs/architecture.md](docs/architecture.md)) |
| ✅ Done | Backend: .NET 10 API, health checks, OpenAPI and Swagger UI (Development), Dockerfile; deployed on Back4app |
| ✅ Done | Database schema (EF Core 10 migrations, English and Arabic fields, consent fields, category and area seed data) on Neon, with a separate development database holding clearly labelled test data |
| ✅ Done | Public API: lookups, business list with filters and search, business detail, tracked contact link, event page, product preview page, pilot statistics |
| ✅ Done | Website (Angular), deployed on Cloudflare Pages: home, business list, business profile with gallery, Saved, Liwa Festival page, QR pages, pilot dashboard, English and Arabic |
| ✅ Done | Four real, consented businesses loaded, with photos on Cloudinary |
| ✅ Done | Owner comments and a short owner video, shown with permission |
| ✅ Done | Sign-in with Amazon Cognito: visitor, business-owner and admin roles, owner account page, admin panel to link owners, saved items that follow a signed-in visitor, first-visit welcome card (live) |
| ✅ Done | Product likes and dislikes, reviews with a chosen display name, the three most liked products on the dashboard, owner and admin likes table, Privacy and Terms pages, Sign in with Google (live) |
| ✅ Done | 144 automated backend tests, including checks on real signed tokens (wrong issuer, wrong app, expired, forged and wrong-type tokens are refused) |
| ✅ Done | Testing sessions with four real people, three of them in two rounds ([testing log](docs/testing/testing-log.md)) |
| ⏳ Pending | Native-speaker review of the Arabic text |
| ⏳ Pending | Admin screens to create and edit businesses, and the automated build and deployment pipeline (see [Future Work](#future-work)) |

---

## Future Work

Not built yet, in rough order:

1. **Self-registration and self-service for businesses.** Today the project owner creates each business on the owner's behalf, with consent, using the importer command, and links the owner's verified email address to it. A later version would let owners register their own business and edit their own profile.
2. **Admin screens to create and edit businesses.** The admin panel currently links owners and businesses only.
3. **Automated build and deployment** with GitHub Actions (build, test, deploy, smoke test), as described in [docs/architecture.md](docs/architecture.md).
4. **More from the festival idea:** visitor registration and notifications, location-based suggestions, birthday offers and personalised recommendations. Each would need visitor consent, a privacy notice and enough real data first.
5. **Review moderation** (approval before publication, owner notified first), **visitor account deletion, a map view, and an installable app.** Online payments and delivery integration are deliberately out of scope.

---

## Repository Structure

```
aldhafra-connect/
├── README.md                          # this file
├── .gitignore
├── docs/
│   ├── architecture.md                # selected architecture and deployment notes
│   ├── demo.md                        # live site, demo videos and how to try it
│   └── testing/testing-log.md         # testing sessions with real people
├── backend/
│   ├── global.json                    # pins the .NET 10 SDK
│   ├── AlDhafraConnect.slnx           # solution
│   ├── Dockerfile                     # multi-stage image for the API
│   ├── src/AlDhafraConnect.Api/       # ASP.NET Core 10 API
│   │   ├── Program.cs                 # startup, CORS, database, OpenAPI and Swagger UI (Development)
│   │   ├── Features/Health/           # /health and /health/db
│   │   ├── Features/Accounts/         # Cognito token check, roles, owner and admin endpoints, saved list
│   │   ├── Features/Feedback/         # product likes and dislikes, reviews, most liked products, owner and admin figures
│   │   ├── Features/Businesses/       # list, filters, search and detail
│   │   ├── Features/ContactClicks/    # tracked contact link (WhatsApp or Instagram)
│   │   ├── Features/Events/           # event page (the Liwa Festival pilot page)
│   │   ├── Features/Lookups/          # categories and areas
│   │   ├── Features/Share/            # product preview page used in WhatsApp enquiries
│   │   ├── Features/Stats/            # pilot statistics for the dashboard
│   │   ├── Data/                      # entities, AppDbContext, seed data, migrations
│   │   └── Infrastructure/            # connection-string conversion, language selection, importer (Cloudinary), click report, development-only sample data
│   └── tests/AlDhafraConnect.Api.Tests/   # xUnit tests
└── frontend/                          # Angular app
    ├── public/i18n/                   # en.json and ar.json
    └── src/
        ├── environments/              # API address per environment
        └── app/
            ├── core/                  # API, language, saved, source, enquiry, sign-in and welcome-card services
            ├── shared/                # business card, gallery, heart button, product likes and reviews, welcome card, loading
            └── features/              # home, businesses, events, saved, account, dashboard, poster (QR pages), privacy, terms
```

---

## Run It Locally

Requires the .NET 10 SDK, Node.js and a PostgreSQL connection string (for example a Neon development branch).

**API**

```
cd backend/src/AlDhafraConnect.Api
dotnet user-secrets set "ConnectionStrings:Default" "<your PostgreSQL connection string>"
dotnet ef database update
dotnet run
```

Then open `http://localhost:5038/swagger`. Run the tests with `dotnet test` from `backend/`.

**Website**

```
cd frontend
npm install
ng serve
```

Then open `http://localhost:4200`. The development build calls the API on `localhost:5038`. For a production build, set `apiUrl` in `frontend/src/environments/environment.ts` to the API's address and run `ng build`.

**Operator commands** (from `backend/src/AlDhafraConnect.Api`): `dotnet run -- --seed-sample-data` adds clearly fake businesses (Development only); `dotnet run -- --import-business <file.json>` loads one real business from a local file kept outside the repository and uploads its photos (outside Development it needs `--allow-production`); `dotnet run -- --click-report [--days 7]` prints contact taps per business, product, channel and source. The connection string is kept in .NET user-secrets on the developer's machine and is never committed. `dotnet ef` needs the `dotnet-ef` 10.x tool and `ASPNETCORE_ENVIRONMENT=Development`.

---

## Research Limitations

The findings in this README come from **three interviews** with small businesses in Al Dhannah. They are early, qualitative insights, **not** statistically validated conclusions about all businesses in Al Dhafra. The interview results are reported as they were heard; the problem statement and features are proposals that will be revisited as more evidence is gathered.

---

## Author

Developed by **Hasna Ashraf** ([@hasnaashraf-innovates](https://github.com/hasnaashraf-innovates)) as an individual entry in the **Tatweer Hackathon – Al Dhafra**, Community track.

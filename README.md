# Al Dhafra Connect

> A digital platform connecting Al Dhafra's small businesses with residents and visitors by showcasing local products and services, improving business visibility, and creating new opportunities for local entrepreneurs.

**Competition:** Tatweer Hackathon – Al Dhafra
**Track:** Community: *"From visitors to opportunity"*
**Participation:** Individual entry
**Status:** 🟡 Research and planning stage. No application has been built yet.

---

## Table of Contents

1. [Overview](#overview)
2. [Problem Statement](#problem-statement)
3. [Proposed Solution](#proposed-solution)
4. [Project Objectives](#project-objectives)
5. [Planned Features](#planned-features)
6. [Technology Stack](#technology-stack)
7. [Target Users and Beneficiaries](#target-users-and-beneficiaries)
8. [Current Project Status](#current-project-status)
9. [Future Development Plans](#future-development-plans)
10. [Research Limitations](#research-limitations)

---

## Overview

Al Dhafra Connect is a proposed community platform for the **Community track** of the Tatweer Hackathon – Al Dhafra. The track's challenge, *"From visitors to opportunity"*, asks how the region can turn visitor interest into lasting benefit for local people. Its themes include connecting visitors with local producers and family businesses, encouraging return visits outside the festival season, and showing real gains for the community.

This project starts from a local problem rather than from a particular technology. Before proposing anything, I interviewed small business owners in **Ruwais (Al Dhafra Region, UAE)** to learn how they find customers today and what stops them from growing. The proposed platform is shaped by what they said.

The initial research is in Ruwais. The longer-term aim is to cover the wider Al Dhafra region.

---

## Problem Statement

### Research approach

I held short interviews with three home-based or small local businesses in Ruwais:

| # | Business type | How customers find them | Where customers are | Main difficulties mentioned |
|---|---|---|---|---|
| 1 | Baker and gift-hamper maker | Word of mouth, WhatsApp, Instagram | Mainly Ruwais; some gift-hamper enquiries and orders from Ghayathi, Mirfa and the Ruwais camp areas | Customers sometimes question homemade cake prices and may not appreciate ingredient quality, time, effort, creativity and customisation; some supplies have to come from Abu Dhabi |
| 2 | Candle maker | WhatsApp community groups and social media (especially Instagram) | Mainly Ruwais; orders from outside Ruwais sometimes come in but are sometimes declined | Delivering outside the area is difficult; worry about scam orders; customers with limited budgets who bargain heavily |
| 3 | Cosmetics seller | WhatsApp | Only Ruwais | Limited local market: *"Small area Ruwais is"* |

**What the businesses said they want:**

- **Baker:** a wider audience, a place to show cake designs, a way to connect with customers, and the ability to receive reviews.
- **Candle maker:** more customers, including visitors to Al Dhafra.
- **Cosmetics seller:** interested in reaching more customers, including Al Dhafra visitors. When asked what an app should offer, the answer was *"lets see"*; no specific features have been named yet.

### Emerging themes

| Theme | What the interviews show |
|---|---|
| Finding customers | WhatsApp, word of mouth and Instagram are the main channels. |
| Geographic reach | All three businesses serve customers mainly within Ruwais. The baker has some reach beyond it. |
| Growth | All three want a wider audience or describe limited reach as a challenge. |
| Visitor opportunity | The candle maker and the cosmetics seller explicitly welcomed reaching Al Dhafra visitors. The baker wants a wider audience. |
| Operational and value barriers | Limits on delivery, concerns about scams, bargaining, and the difficulty of explaining what handmade products are worth. |

### Problem statement (draft)

> Small businesses in Ruwais and Al Dhafra often depend on personal networks, WhatsApp groups and social media to reach customers. Few people beyond their immediate community know about them, and some face further barriers such as limited delivery, concerns about customer trust, bargaining, or difficulty showing what their products are worth. As a result, they may not be well placed to benefit from the wider visitor opportunities across Al Dhafra.

This statement is an early finding and will be refined through further research (see [Research Limitations](#research-limitations)).

---

## Proposed Solution

**Al Dhafra Connect** is a proposed digital platform that helps small local businesses become easier for residents and visitors to find. It would:

- give each business a clear public profile that shows its products or services;
- help residents and visitors find local businesses by category and location;
- make it easy for an interested customer to contact a business directly, using the channels businesses already rely on, such as WhatsApp;
- help businesses explain the value behind handmade and customised products.

**Design principles:**

- **Simple to join.** Many owners run their business mainly through WhatsApp, so creating and updating a profile must be quick and easy.
- **Honest about each business's limits.** The platform will not promise delivery or services a business cannot provide. Each business decides what it offers and where.
- **Additive, not a replacement.** The platform should send customers to existing channels rather than force businesses to change how they work.
- **Focused on visitors.** It should link local offerings to people visiting the region, in line with the Community track's *"From visitors to opportunity"* challenge.

---

## Project Objectives

1. **Make businesses easier to find.** Help small Al Dhafra businesses reach customers beyond their immediate personal networks.
2. **Connect visitors with local businesses.** Give visitors to the region an easy way to discover local products and services.
3. **Build trust.** Present clear, consistent business information so customers can make informed decisions and enquire with confidence.
4. **Show the value of local work.** Help sellers communicate the quality, effort and customisation behind handmade products.
5. **Keep it simple.** Build the smallest useful version that real business owners can adopt with little effort.
6. **Measure community benefit.** Define and track simple indicators, such as businesses joining and customer enquiries, to show whether the platform helps.

---

## Planned Features

> ⚠️ **None of these features have been built.** They are early ideas drawn from the interviews and the challenge brief. The final scope of the first version (MVP) has **not** been decided yet and will be set after further research.

### Candidate MVP features

- **Business profiles:** name, category, description, location and contact details.
- **Product and service showcase:** photos, descriptions, prices where appropriate, and customisation options.
- **Discovery:** browse businesses and filter by category or location.
- **Direct contact:** a one-tap WhatsApp enquiry to the business.

### Under consideration

- **Customer feedback and reviews** to support trust (suggested by the baker's interest in reviews).
- **Discovery aimed at visitors**, potentially linking local offerings to regional events and visitor experiences.
- **Service-area information** so each business can state clearly where it can and cannot deliver or serve.

### Explicitly out of scope for now

- Online payments and delivery integration. The interviews do not show that sellers want these, and the platform must not promise services businesses cannot provide.

---

## Technology Stack

The technology stack has been selected for the MVP. The full reasoning, the system architecture diagram and the planned folder structure are in **[docs/architecture.md](docs/architecture.md)**.

| Layer | Choice |
|---|---|
| Frontend | Angular + Angular Material, mobile-first; English-first with Arabic translation and RTL foundations from day one (ngx-translate) |
| Backend | ASP.NET Core 8 Web API: a single project organised by feature, REST + Swagger |
| Database | PostgreSQL (hosted on Neon) |
| Data access | Entity Framework Core 8 + Npgsql |
| Image storage | Cloudinary (limited demo image set) |
| Authentication | ASP.NET Core Identity + JWT (admin login for the MVP; visitors browse without an account) |
| Customer contact | WhatsApp click-to-chat links, routed through the API to count enquiries |
| Hosting | Cloudflare Pages (frontend) + Render web service in Docker (API, subject to compatibility testing) |
| CI/CD | GitHub Actions: build, test and deploy (Render deploy hook for the API, Wrangler for Cloudflare Pages) |

Deliberately left out of the MVP: online payments, delivery integration and a native mobile app.

> **Demo-only MVP:** this project is a hackathon demonstration and pilot, not a commercial production service. The API host sleeps after a period of inactivity, so the first request after a quiet period can take up to about a minute.

---

## Target Users and Beneficiaries

### Primary users

- **Small and home-based businesses in Al Dhafra.** The initial research focused on businesses such as home bakers, gift-hamper makers, candle makers and cosmetics sellers. Other categories under consideration include tuition teachers and artists or creative businesses.
- **Residents** of Ruwais and the wider Al Dhafra region looking for local products and services.
- **Visitors** to Al Dhafra, including people attending regional events such as the Liwa Festival, who want to discover local businesses.

### Wider beneficiaries

- **Local entrepreneurs**, including people running businesses from home, who gain new ways to reach customers.
- **The Al Dhafra community**, through more local economic activity and a stronger sense of what the region offers.
- **The region's visitor economy**, through more local experiences and reasons to come back.

---

## Current Project Status

| Status | Item |
|---|---|
| ✅ Done | Registered for the Tatweer Hackathon – Al Dhafra (Community track) |
| ✅ Done | Reviewed the Community challenge brief |
| ✅ Done | Identified the local business problem area |
| ✅ Done | Conducted and recorded three business interviews |
| ✅ Done | Drafted emerging themes and an initial problem statement |
| ✅ Done | Chose the project name and created this repository |
| ✅ Done | Project documentation (this README) |
| ✅ Done | Technical architecture and technology stack ([docs/architecture.md](docs/architecture.md)) |
| ⏳ Pending | More interviews to validate the problem |
| ⏳ Pending | Final problem statement and MVP scope |
| ⏳ Pending | UI design (wireframes) |
| ⏳ Pending | MVP development |
| ⏳ Pending | Testing with local businesses and potential customers |
| ⏳ Pending | Measuring outcomes and preparing the final demo |

**No application code or working prototype exists yet.**

---

## Future Development Plans

### Phase 1: Research and validation
- Interview more local business owners, focusing on:
  - how visitors currently discover them, if at all;
  - their delivery and service-area limits;
  - how they handle customer enquiries;
  - what would make a platform worth their time.
- Refine the problem statement using the new evidence.

### Phase 2: Scoping and design
- Decide the smallest useful MVP.
- Create wireframes for the business profile, discovery and contact flows.
- ~~Confirm the technology stack and application architecture.~~ Done: see [docs/architecture.md](docs/architecture.md).

### Phase 3: MVP development
- Build the core features: business profiles, product showcase, discovery and WhatsApp contact.
- Onboard a small group of willing local businesses.

### Phase 4: Testing and iteration
- Test with participating businesses and potential customers, including visitors where possible.
- Collect feedback and improve the platform.
- Track simple indicators of impact, such as businesses joined and enquiries received.

### Longer term (beyond the hackathon)
- Expand from Ruwais to the wider Al Dhafra region.
- Explore links with regional events and visitor experiences to encourage visits outside the festival season.
- Consider reviews and other trust features based on user feedback.

---

## Research Limitations

The findings in this README come from **three interviews** with small businesses in Ruwais. They are early, qualitative insights, **not** statistically validated conclusions about all businesses in Al Dhafra. The interview results above are reported as they were heard. Interpretations, the problem statement and the planned features are clearly marked as proposals and will be revisited as more evidence is gathered.

---

## Author

Developed by **Hasna Ashraf** ([@hasnaashraf-innovates](https://github.com/hasnaashraf-innovates)) as an individual entry in the **Tatweer Hackathon – Al Dhafra**, Community track.

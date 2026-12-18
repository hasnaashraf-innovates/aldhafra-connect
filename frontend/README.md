# Al Dhafra Connect: website

The visitor-facing website, built with Angular (standalone components and signals), Angular Material and ngx-translate. It is mobile-first, English-first, and has an Arabic version with right-to-left layout. See the [project README](../README.md) for what the project does.

## Run it

```bash
npm install
ng serve
```

Open `http://localhost:4200`. The development build calls the API on `http://localhost:5038` (see `src/environments/environment.development.ts`), so start the API first as described in the project README.

## Build for production

Set `apiUrl` in `src/environments/environment.ts` to the API's address. The `auth` block in the same file holds the public Cognito authority and app client ID, and the sign-in address of the site must be allowed in the Cognito app client. Then run:

```bash
ng build
```

The output is in `dist/frontend/browser`. It includes a `_redirects` file so that page addresses such as `/businesses/some-business` open correctly on Cloudflare Pages. Upload the contents of that folder to the Pages project.

## Layout

- `src/app/core`: API, language, saved-items, source-tracking, enquiry, sign-in (`auth.service.ts`, token interceptor, route guard) and welcome-card services.
- `src/app/shared`: business card, photo gallery, heart button, product likes and reviews (`product-feedback.ts`), welcome card, loading, and a small helper that levels card rows (`equal-rows.directive.ts`).
- `src/app/features`: home, businesses, events (the Liwa Festival page), saved, account (owner stats, likes table and the admin panel), dashboard (including the most liked products), poster (printable QR pages), privacy and terms.
- `public/i18n`: `en.json` and `ar.json` text.

## Tests

The automated tests are in the backend (`dotnet test` from `backend/`).

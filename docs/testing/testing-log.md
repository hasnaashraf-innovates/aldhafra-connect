# Testing log: Al Dhafra Connect (Milestone 3)

This is a demo and small pilot. Testers used the live site, https://aldhafra-connect.pages.dev, on their own phone or computer. No login is needed to browse and contact businesses. These sessions took place before sign-in, likes and reviews were added, so they cover browsing, contact and Saved as a guest. Sign-in (password and Google), likes and reviews have been tested by the project owner and by automated tests, not yet by outside testers. Roles are listed instead of full names.

## How a session works
1. The tester opens the link on their own device.
2. They try the tasks below without help. I only watch and take notes.
3. I record what happened and what I learned, including anything that failed.

## Tasks given to each tester
1. Browse the businesses and open one.
2. Swipe or click through the photos.
3. Tap the contact button (WhatsApp or Instagram) and say whether it opened.
4. Save a business with the heart and find it on the Saved page.
5. Open the Liwa Festival page and the Dashboard.
6. Optional: switch to Arabic.

## Sessions

| # | Date | Tester role | Based in | Device and browser | What they tried | What worked | What failed or confused them | What I learned / changed |
|---|------|-------------|----------|--------------------|-----------------|-------------|------------------------------|--------------------------|
| 1 | 2026-12-13 | Senior engineer, refining industry | Al Dhannah, Abu Dhabi | iPhone, Safari | Used the live site on an iPhone, including the contact button | The site loaded | The contact button did not open WhatsApp in Safari and a blank page appeared (the temporary API address in use that evening had lapsed). He also wanted to swipe through the photos, and said a WhatsApp enquiry about a product should name the product so the owner knows what is being asked. | Contact buttons now open in the same tab on phones, a swipe photo gallery was added, the API moved to a stable address, and product enquiries now name the product and include a link with its photo. He re-tested on his iPhone in Safari after the fixes and confirmed that it works. |
| 2 | 2026-12-14 | Artist and entrepreneur (owner of a listed business) | Al Dhannah | Android phone, Chrome | Used the site on her own phone, including asking a business about a product on Instagram | Her overall feedback was good | An information request on Instagram should land directly in an Instagram message to the business, not on its profile page. | Instagram contact now opens the business's Instagram message chat directly. Instagram cannot pre-fill text, so the product message is copied for the visitor to paste into the chat. |
| 3 | 2026-12-15 | Software engineer | Abu Dhabi | iPhone, Safari | Used the live site on her iPhone | She said it is a neat and useful application | Nothing reported | No change needed from this session. |

## Summary for submission
To fill in after the sessions: how many people tried it, who they were (roles), what worked, what failed, and what changed because of them.

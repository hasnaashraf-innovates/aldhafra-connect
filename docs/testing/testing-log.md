# Testing log: Al Dhafra Connect (Milestone 3)

This is a demo and small pilot. Testers used the live site, https://aldhafra-connect.pages.dev, on their own phone or computer. No login is needed to browse and contact businesses. Sessions 1 to 3 took place before sign-in, likes and reviews were added, so they cover browsing, contact and Saved as a guest. Sessions 4 to 6 (19 December) were a second round on the updated live site with the same three testers. Session 7 (23 December) was a fourth tester. Roles are listed instead of full names.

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
| 4 | 2026-12-19 | Senior automation engineer (second session; tester 1 again) | Al Dhannah | Not recorded | Used the updated live site: liked an item, wrote a review, and signed up with Google | Everything worked. He found the site easy and user-friendly, and he appreciated the work. | Nothing reported | In the first round he had asked about signing in with Google, likes and dislikes, ratings and reviews. These were added for the next milestone, and he was very happy and impressed to see them. |
| 5 | 2026-12-19 | Software engineer (second session; tester 3 again) | Abu Dhabi | Not recorded | Used the updated live site | It worked well. What she liked most was how user-friendly the site is, and how relevant it is to the challenge it sets out to solve. | Nothing reported | No change needed from this session. |
| 6 | 2026-12-19 | Artist and entrepreneur (owner of a listed business; second session; tester 2 again) | Al Dhannah | Not recorded | Used the updated live site, including the reviews and ratings on her own products | Everything went well. She enjoyed using the site and was happy to see the reviews and ratings on her products. She felt that the site achieves its main aim, and she hopes that going live will bring her more customers. | Nothing reported | No change needed from this session. |
| 7 | 2026-12-23 | Senior engineer (tester 4, a new tester) | Not recorded | Not recorded | Looked at the pilot dashboard | Not recorded | The contact counts looked like buttons but did nothing, and clicking a business name under the Liwa Festival did not open its page. | Each set of counts is now one panel with dividers, and each business name opens that business's page, with a link back to the dashboard. |

## Summary for submission
Four people outside the project tested the live site in seven sessions. Three tested in two rounds: a senior automation engineer, an artist who owns one of the listed businesses, and a software engineer. The first round (13 to 15 December) found real problems: the contact button did not open WhatsApp in Safari on an iPhone, testers wanted to swipe through photos, product enquiries needed to name the product, and Instagram contact should open the message chat directly. Each was fixed, and the first tester confirmed the fixes on his iPhone. In the second round (19 December) all three tested the updated live site and reported that it works well and is user-friendly. One tester signed up with Google, liked an item and wrote a review without difficulty; the artist, whose products are listed, was happy to see the reviews and ratings on them. No new problem was reported in the second round. The testers are few and were reached personally, so this shows that real people could use the site, not how a wider public would. Likes and reviews were also tested by the project owner and by automated tests. On 23 December a fourth tester, a senior engineer, reported that the dashboard counts looked like buttons and that the business names did not open a page; both were changed.

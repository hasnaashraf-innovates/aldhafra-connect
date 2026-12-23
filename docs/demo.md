# Al Dhafra Connect: demo

This page collects the ways to see Al Dhafra Connect working. It is a hackathon demonstration and a small pilot (Tatweer Hackathon – Al Dhafra, Community track).

## Links

| What | Link |
|---|---|
| **Live website** | https://aldhafra-connect.pages.dev |
| **Liwa Festival page** | https://aldhafra-connect.pages.dev/events/liwa-festival |
| **Pilot dashboard** | https://aldhafra-connect.pages.dev/dashboard |
| **Video: website demo** (business sign-up, admin linking, visitor likes and reviews, owner view) | https://youtu.be/W8SDe1u3pic |
| **Video: mobile demo** (QR code scan, contact, sign-in, likes and reviews) | https://youtu.be/aMGX6QP8tJw |
| Earlier video: browser walkthrough (before sign-in was added) | https://youtu.be/SZWe1u4W5q0 |
| Earlier video: phone walkthrough (before sign-in was added) | https://youtu.be/6UKyxnJyEW0 |
| **Testing log (real testers)** | [docs/testing/testing-log.md](testing/testing-log.md) |

No account or install is needed to browse and contact businesses; a first-visit card offers *Sign in* or *Continue as guest*. The first request after a quiet period can take a little longer while the service wakes up.

## What the videos show

The two newest videos are the website demo, which follows a business owner, the admin and a visitor, and the mobile demo, which starts from scanning a festival QR code. The earlier two videos show the first version of the site.

The Liwa Festival brings many visitors to Al Dhafra. The project shows how those visitors can discover small local businesses and contact them directly.

1. **The Liwa Festival page:** the local businesses are listed as a **pilot proposal** (they could set up a stall; they are not confirmed festival vendors), and each has a QR code.
2. **A business page:** a swipeable photo gallery, the products and the owner's own words.
3. **Direct contact:** a button opens the owner on WhatsApp or Instagram, and a product enquiry names the product in the message.
4. **Saved:** a heart saves businesses on the visitor's own phone.
5. **The pilot dashboard:** contact taps by period (All time, Last 7 days, Today), by business and by how the visitor arrived, including a Liwa Festival section.

## Try it yourself

1. Open the live website and choose **Liwa Festival** in the menu.
2. Open a business, swipe the photos, and press the contact button.
3. Save a business with the heart and find it under **Saved**.
4. Open the **Dashboard** and switch between the time periods.
5. Optional: choose **Sign in**, then create a visitor account (Cognito sends a verification code to your email) or continue with Google, save a business, sign out and sign in again: your saved items come back. Owners and the admin see an extra **My account** page.
6. Signed in, open a business, press 👍 on a product and write a review under **Reviews**. The **Dashboard** lists the three most liked products.

## Honest notes

- A **contact tap** shows that a visitor pressed a contact button. It does not prove that a message was sent or that anything was sold.
- The contact taps shown on the dashboard include **development tests and the first testers**. They show how the counting works and are not results from public use at the festival.
- The businesses on the Liwa Festival page are a **pilot proposal**, not confirmed festival vendors.

## Who tested it

Four real people outside the project have used the live site, and their findings led to fixes. A fourth tester's findings on 23 December changed the dashboard. On 19 December all three tested the updated site again and reported that it works well; one of them also signed up with Google, liked an item and wrote a review. The sessions, with roles only, are in the [testing log](testing/testing-log.md). Likes and reviews were also tested by the project owner and by automated tests.

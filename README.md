# Ember & Sprigs shop

A mobile-first shop for Ember & Sprigs homemade simmer pot blends. It has a home page, a shop, a "Find Your Scent" quiz, an animated Simmer Pot cart with the bundle discount, and secure Stripe Checkout with local pickup or shipping and an optional gift note.

The site is plain HTML, CSS and JavaScript with no build step. The only server code is one small function that starts Stripe Checkout. Customers type their card on Stripe's own page, so card numbers never touch your site.

---

## 1. Run it on your computer

You need [Node.js](https://nodejs.org) version 20.6 or newer.

```bash
npm install
cp .env.example .env      # then put your Stripe test key in .env (see step 4)
npm run dev
```

Open http://localhost:3000. Everything works without a Stripe key except the final Checkout button, which shows a friendly "not set up yet" message until you add one.

To check the pricing rule and checkout setup still work after you change things, run `npm test`.

---

## 2. Change products and prices

**Everything lives in one file: `public/store.config.js`.** Open it in any text editor.

| What you want to change | Where in the file |
| --- | --- |
| Large or Mini price | `sizes` → `price` |
| Bundle prices (now $8.50 and $4) | `sizes` → `bundlePrice` |
| How many pots unlock the bundle (now 3) | `bundle` → `minPots` |
| Turn the bundle deal off | `bundle` → `enabled: false` |
| Scent names, descriptions, ingredients | `scents` |
| Gift set names, prices, descriptions, contents | `giftSets` (the Crockpot price is a placeholder) |
| Shipping price, free-shipping amount | `fulfillment` → `shipping` |
| Pickup location and instructions | `fulfillment` → `pickup` |
| Turn the gift note on or off | `giftNote` → `enabled` |

Rules:
- Prices are plain dollars: `8.5` means $8.50.
- Keep the quotes and commas as they are.
- Gift sets never count toward the bundle and are never discounted. That's built in.
- To add a scent, copy one whole `{ ... },` block in `scents`, then change it. Give it a new, unique `id` (lowercase with dashes).
- `art` picks the little illustrated ingredients for the placeholder picture and the cart pot. The choices are: `orange`, `cinnamon`, `cranberry`, `pine`, `anise`, `apple`, `clove`, `rosemary`, `ginger`.

The checkout server reads this same file, so prices charged always match the prices shown. Nobody can change a price from their browser.

Items still marked `PLACEHOLDER` in the file: the Crockpot gift set price and description, the pickup location, and the social media links.

---

## 3. Add product photos

1. Save your photos in `public/images/products/`. Landscape 4:3 works best, about 1200 × 900 pixels, as JPG or WebP (under ~300 KB each keeps the site fast).
2. In `public/store.config.js`, set that product's `image`:
   ```js
   image: "/images/products/sweater-weather.jpg",
   ```
3. Refresh. Any product without a photo keeps showing its illustrated placeholder.

The words of "Our story" are in `public/index.html`. Look for the `OUR STORY` comment.

---

## 4. Stripe setup (test mode first)

1. Create a free account at https://dashboard.stripe.com.
2. Make sure **Test mode** is switched on (toggle at the top of the dashboard).
3. Go to **Developers → API keys** and copy the **Secret key** (it starts with `sk_test_`).
4. Paste it into `.env`:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   ```
5. Restart `npm run dev`, add something to the cart and press **Checkout securely**.
6. Pay with Stripe's test card `4242 4242 4242 4242`, any future expiry date, any CVC and any ZIP code. No real money moves.
7. See the test order under **Payments** in your Stripe dashboard. The pickup or shipping choice is in the payment's metadata, the shipping address is on the payment, and the gift note shows as a custom field.

Only the secret key is needed. **Never** put it in any file inside `public/`, and never commit `.env` (it's already in `.gitignore`).

### Going live (taking real payments)

1. In Stripe, finish **Activate payments** (business and bank details).
2. Leave the sandbox (click your business name, top left, and pick the live account). Go to **Developers → API keys → Create secret key**, choose "building your own integration" with **Full access**, and copy the `sk_live_...` key. Stripe shows it only once.
3. On your host (Netlify or Vercel, below), change the `STRIPE_SECRET_KEY` environment variable to the live key, and set `SITE_URL` to your real address, like `https://emberandsprigs.com`.
4. Redeploy (Netlify: **Deploys → Trigger deploy → Deploy site**; any push to GitHub also redeploys). Place one small real order to confirm, then refund it from the Stripe dashboard.

To go back to testing, put the `sk_test_` key back.

Tip: under **Settings → Emails** in Stripe, turn on "Successful payments" so customers get an automatic receipt.

### On-site checkout

With `stripe.publishableKey` set in `public/store.config.js` (your `pk_live_...` key, which is public), Checkout opens `/checkout.html` on your own site with Stripe's secure form embedded. Clear the key (`""`) to go back to sending shoppers to Stripe's own page. If the form can't load, the page offers Stripe's page as a backup.

---

## 5. Put it online

The project is ready for both Netlify and Vercel. **Use Netlify for the shop:** its free plan allows business sites. Vercel's free "Hobby" plan is for non-commercial use only, so a store there needs its paid Pro plan.

### Netlify (recommended)

1. Put this folder in a GitHub repository.
2. At https://app.netlify.com, choose **Add new site → Import an existing project** and pick the repository. `netlify.toml` sets everything up.
3. Under **Site configuration → Environment variables**, add `STRIPE_SECRET_KEY` and `SITE_URL`.
4. Deploy. Checkout runs from `netlify/functions/checkout.js`.

### Vercel (paid Pro plan for a shop)

1. Put this folder in a GitHub repository.
2. At https://vercel.com, choose **Add New → Project** and import the repository. No build settings are needed (`vercel.json` handles it).
3. Under **Settings → Environment Variables**, add `STRIPE_SECRET_KEY` and `SITE_URL`.
4. Deploy. Checkout runs from `api/checkout.js`.

After you change `store.config.js` or add photos, push the change to GitHub and the site redeploys on its own.

---

## 6. Inventory (owner page)

Go to **yoursite.com/admin.html** to set how many Crockpot (per color) and Glass gift sets are ready. When a color has stock, the shop shows **"In stock · ready now"**. At 0 it shows **"Sold out"**, the Add button is disabled, and checkout refuses it. To track another product, add `trackStock: true` to it in `store.config.js`. The page is hidden from search engines and needs a password.

The same page shows **visitor numbers**: visitors and page views for today, the last 7 days and the last 30 days, and the most-viewed pages. It uses no cookies and stores nothing personal, only daily counts. Search-engine bots are skipped, and once you open the admin page on a phone or computer, that device stops counting as a visitor.

**One-time setup (Netlify):**

1. **Password:** in Netlify, go to **Site configuration → Environment variables → Add a variable** (sometimes labeled "Add key"). Key `ADMIN_PASSWORD`, value: a password only the owner knows. Redeploy.
2. **Automatic count updates after each sale:** in Stripe (live account), go to **Developers → Webhooks → Add endpoint** (it may be called "Add destination").
   - Endpoint URL: `https://emberandsprigs.com/api/stripe-webhook`
   - Events: `checkout.session.completed` and `checkout.session.async_payment_succeeded`
   - After saving, click **Reveal** under "Signing secret" and copy the `whsec_...` value.
   - In Netlify, add an environment variable `STRIPE_WEBHOOK_SECRET` with that value, then redeploy.

To check it's working: after a real order, Stripe's webhook page should show the event with a green 200, and the count on /admin.html should drop. Without step 2 the admin page still works; counts just won't go down on their own. Counts are stored in Netlify Blobs (free, built into Netlify). Running locally, they're saved in `.data/store.json`. (The inventory feature is Netlify-only; the Vercel version doesn't include it.)

---

## 7. Automatic thank-you email

Right after someone pays on the website, they get a personal thank-you email from your Gmail. It greets them by first name, lists what they ordered, gives the 5-7 day processing time, and says you'll email when it's **ready to be picked up** or when it **has shipped**, to match what they chose. It's signed by Keli, links to emberandsprigs.com, and replies go to info@emberandsprigs.com. Each one also shows in your Gmail **Sent** folder.

To change the wording, edit `thankYouEmail` in `public/store.config.js`. To turn it off, set `enabled: false` there.

**One-time setup (about 5 minutes):**

1. **Make an app password in Google.** Sign in to the Gmail account the emails should come from, then open https://myaccount.google.com/apppasswords. Type a name like `Website` and click **Create**. Copy the 16-letter password Google shows (you only see it once).
   - If that page says app passwords aren't available, turn on **2-Step Verification** first at https://myaccount.google.com/security, then try again.
2. **Add it to Netlify.** Go to **Site configuration → Environment variables → Add a variable** and add two:
   - `GMAIL_ADDRESS`: the Gmail address you just signed in with
   - `GMAIL_APP_PASSWORD`: the 16 letters (spaces are fine)
3. **Redeploy:** **Deploys → Trigger deploy → Deploy site**.

The email rides on the same Stripe webhook as the inventory counts (section 6, step 2). If counts already go down after a sale, there's nothing else to do.

To check it's working: place a small real order with your own email, then refund it in Stripe. In Stripe's webhook page, the event's response says `"email":"sent"`. If it says `failed`, the app password was probably copied wrong. A failed email never stops the order from being recorded.

---

## How it's organized

```
public/
  store.config.js     ← products, prices, bundle rule, shipping, pickup (edit me)
  index.html          home page: hero, featured scents, our story, how to simmer
  shop.html           all scents and gift sets
  quiz.html           Find Your Scent quiz (questions are at the top of js/quiz.js)
  success.html        thank-you page after paying
  css/styles.css      colors, fonts and layout (brand colors at the top)
  js/pricing.js       the bundle discount math (shared with the server)
  js/cart.js          the Simmer Pot cart and drawer
  js/art.js           the illustrated ingredients and pots
  images/products/    your product photos
lib/checkout.js       builds the Stripe Checkout session
lib/thank-you.js      the automatic thank-you email
api/checkout.js       Vercel function
netlify/functions/    Netlify function
server.js             local dev server
tests/                pricing and checkout tests (npm test)
```

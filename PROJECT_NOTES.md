# Chee-Best Collections — Project Notes

Paste this file at the start of every new chat so work continues without rebuilding.

**Stack:** plain HTML, CSS, vanilla JavaScript. Supabase from Stage 4. No npm, no Vite, no TypeScript.
**Preview:** VS Code → right-click `index.html` → "Open with Live Server" (or run `python -m http.server 5500` in this folder).
**Rule:** each stage only touches its own files. Commit to Git after every passing stage.

## Current status
- [x] Stage 0 — design tokens, settings file, sample data
- [x] Stage 1 — site shell and homepage (header, search, bag drawer, footer, mobile menu)
- [x] Stage 2 — shop page: categories, search, filters, sort
- [x] Stage 3 — product page with colour/design cards, size cards, gallery, add to bag
- [x] Bag page, sign-in/create account (browser-only for now), wholesale form, our story, delivery page
- [x] Stage 4 — Supabase: schema, security rules, receipt storage, delivery fees, admin role, storefront reads live data
- [x] Stage 5 — bag with delivery area picker (grouped by fee), delivery fee and total; remembered; checkout needs an area
- [ ] Stage 6 — (core sign-up/sign-in already done in Stage 7) password reset, order history, admin bootstrap (sign-in gate stays OFF during the build, see Stage 12)
- [x] Stage 7 — checkout: delivery details, place order, bank details, "I've paid", receipt upload, WhatsApp handoff (basic real sign-up/sign-in pulled forward from Stage 6)
- [x] Stage 8 — admin A: dashboard overview, products, variants, option cards, images, stock, prices
- [x] Stage 9 — admin B: orders + payment verification, receipts, customers, categories, delivery fees, wholesale enquiries
- [x] Stage 10 — notifications to admin email (new sign-up, new order, receipt uploaded, wholesale enquiry)
- [x] Stage 11 — wholesale page, polish, performance, SEO
- [ ] Stage 12 — security review, full test pass, deployment. **LAUNCH CHECKLIST: set `requireSignIn: true` in config.js to bring back compulsory sign-in, then test that signed-out visitors are sent to the account page.**

## File map (flat on purpose)
```
index.html  shop.html  product.html  bag.html  account.html  wholesale.html  story.html  help.html
supabase/set-admin.sql   how to choose the admin account (run in Supabase SQL Editor)
styles.css      colours, fonts, every component  <- change the look at the top of this file
script.js       header, search, bag drawer, footer, and the logic for every page
config.js       store name, bank details, WhatsApp number, delivery fees  <- REAL DETAILS GO HERE
products.js     sample catalogue, editable by hand
```

## Database (Supabase)
- Project: `pvfrnicwahjftbzbnacd` (org "Chee best collections"), URL `https://pvfrnicwahjftbzbnacd.supabase.co`. The publishable key is in `config.js` (safe to expose). The service_role key must never go in any file.
- Every database change is recorded in Supabase > Database > Migrations (stage4a to stage4d).
- Tables: categories, products, product_variants (colour/design cards), variant_images, product_sizes + inventory (size cards and stock per variant), delivery_locations, orders, order_items, profiles, wholesale_enquiries, roles/permissions/user_roles, admin_email_allowlist.
- Admin = the one email in `admin_email_allowlist` (set with `supabase/set-admin.sql`). Admin and staff rights come from roles and permissions checked in the database, never in JavaScript.
- Payment flow: `place_order` creates the order (server-side prices, delivery fee, stock held) with payment `pending`. The customer uploads a receipt to the PRIVATE `payment-receipts` bucket (path `userid/orderid/filename`) and calls `submit_payment_receipt`, which can only move payment to `awaiting_verification`. Only an admin can set `paid`; that stamps who verified it and confirms the order. Cancelling an order puts stock back.
- Signed-out visitors can browse, read delivery fees and send wholesale enquiries. Placing an order needs an account (place_order is not callable by signed-out visitors).
- Storefront stock comes from `storefront_stock()` (quantities capped at 20 so exact stock stays private). A size card exists for a variant only if it has an inventory row.
- The 7 sample products are marked `is_sample = true` so they can be removed in one go once real products are added (Stage 8 adds a button).
- `products.js` is now only a fallback: set `dataSource: "sample"` in config.js to use it instead of the database.
- Admin email chideborah321@gmail.com is set in the allowlist. The account becomes admin after that email signs up and confirms (Stage 6), then run STEP 3 in supabase/set-admin.sql.
- Admin/WhatsApp number 09056910692 is set as the WhatsApp order number in config.js (2349056910692).

## Decisions made
- Look: Figma Make design (ivory/gold, Cormorant Garamond + Manrope). Improvements allowed; no prototype wording anywhere.
- Sign-in is compulsory at launch (TEMPORARILY OFF while building so every page can be reached; re-enable in Stage 12): visitors must have an account to browse prices, add to bag and check out. Shop, product and bag pages redirect signed-out visitors to the account page (switch: `requireSignIn` in config.js). Home, story, wholesale and delivery pages stay public. Until Stage 6, accounts live only in the visitor's browser.
- Payment: bank transfer only. Customer pays, taps "I've Paid", uploads receipt (private storage), then WhatsApp opens with a pre-filled order message. Orders are NEVER auto-marked paid; only the admin can do that.
- WhatsApp cannot attach images through a link, so the receipt lives in the dashboard and the message only carries order details.
- Wholesale is an enquiry form only, no special pricing.
- Admin = one official email, recognised through an `admins` table + `is_admin()` database function (never a JavaScript email check).
- Admin notifications by email: new sign-up, new order, receipt uploaded, wholesale enquiry (Stage 10, Supabase Edge Function + email provider).
- Admin dashboard shows totals: customers signed up, orders by status, revenue from verified-paid orders, low stock.
- Delivery: Lagos only, 46 locations in 5 price bands (₦3,000 / ₦4,000 / ₦5,000 / ₦6,000 / ₦6,500), loaded in the database and mirrored in config.js. Spellings are as supplied (e.g. Faagba, Ishaga, GRA); confirm with the client.

## Placeholders still to replace (all in `config.js` unless stated)
- Bank name, account name, account number
- (WhatsApp number now set; confirm it is the number customers should message)
- Public contact phone/email, Instagram
- Real product photos and prices → replace `products.js` entries (until the admin dashboard exists)

## Editing option cards (until the admin dashboard exists)
Open `products.js`. Each product has `variants` (colour/design cards) and each variant has `options` (size cards). Add, delete or rename lines to change how many cards appear and what they say. Set `hideSoldOut: true` to hide sold-out sizes.

## Final product import (after all stages)
When the website is finished and edited, the client's folder is sent back to Claude to load the real catalogue.
- Put product photos in `assets/products/` (suggested names: `product-name-colour-1.jpg`) and list the products in `products.js` (name, category, price, description, colours, sizes, stock, photo paths like `assets/products/ada-black-1.jpg`).
- Claude then removes the 7 sample products (`is_sample = true`) and loads the real ones into the database. Photos stay in the site's `assets/products/` folder and are published with the site, so no separate image upload is needed.
- Products can also be added and edited by the client later in the admin dashboard (Stage 8).

## Final handover plan (after all stages)
When all stages are finished, the owner sends the finished project folder back for a content pass:
- Review and add the real products (names, prices, descriptions, colour/design cards, sizes, stock, photos)
- Enter the final delivery locations and fees (more than the current six)
- Replace placeholders in config.js (bank details, contact details) and remove the sample products
- Final check against the launch checklist in Stage 12 (including turning requireSignIn back on)

## Refinement pass (after Stage 5)
- Public WhatsApp/phone set to 09056910692 (config.js: whatsappNumber, contact.phone). Edit `whatsappGreeting` to change the default message.
- Floating WhatsApp button on every page (product pages pre-fill the piece, size and price), back-to-top button, rotating announcement bar (`announcements` in config.js).
- Saved pieces (heart on cards/product page, header link, `shop.html?saved=1`), recently viewed on product pages, "Ask about this piece on WhatsApp", "How ordering works" on the home page, WhatsApp strip in the footer, favicon + theme colour.
- Saved items and recently viewed live in the visitor's browser (localStorage), not the database.

## Stage 7 notes (checkout)
- Real Supabase email + password accounts (config dataSource "supabase"). Orders and receipt uploads need a signed-in customer; the database refuses anonymous orders.
- Flow: bag -> checkout.html (sign in if needed) -> place_order (server prices, stock held) -> bank details -> "I've paid" -> receipt to private `payment-receipts/<userid>/<orderid>/` -> submit_payment_receipt (status only becomes awaiting_verification) -> WhatsApp message with order details. Orders are never marked paid by the site.
- If Supabase Auth has "Confirm email" switched on, new customers are told to confirm their email, then sign in. (Supabase dashboard -> Authentication -> Providers -> Email.)
- An unpaid order is remembered on the device (cb_pending_order) so the customer returns to the payment screen. Order history on the account page arrives in Stage 6.
- Bank details are still placeholders in config.js; checkout shows a notice until they are replaced.

## Accounts switched OFF for review (restore in Stage 6)
- `accountsEnabled: false` in config.js hides every sign-in/sign-up/account link and sends account.html to the home page. All the sign-in code is still in script.js and account.html.
- With accounts off, checkout runs in TEST MODE: no order is created, nothing is saved or uploaded; the flow, bank details, receipt step and WhatsApp message can all be reviewed. A "Test mode" notice shows on those screens.
- Stage 6 restores it: set `accountsEnabled: true` (real orders and receipts need a signed-in customer), then add password reset, order history, admin bootstrap, and finally `requireSignIn: true` in Stage 12.

## Stage 8 notes (admin: dashboard + products)
- Open `admin.html` (not linked from the shop on purpose). It has its own sign-in, separate from customer accounts (which stay off).
- The admin account (chideborah321@gmail.com) was created directly in the database with admin access; sign in at admin.html. There is no sign-up on the admin page. Only the allowlisted email can ever hold the admin role. Change the temporary password in Stage 6 (password change/reset and Sign in with Google arrive then).
- Dashboard: clients signed up, orders, payments to verify, unpaid, verified revenue, active products, low/out of stock, recent orders, stock alerts.
- Products: list with search/status filter; editor for name, slug, category, price, old price, description, material, care, status, new/featured/hide-sold-out; editable option-card headings; sizes (add/remove); colour/design cards (name, swatch, SKU, own price, show/hide), stock per size (empty = not offered), photos (upload with auto-resize, reorder, delete).
- Deleting: a product/card/size that already appears in orders can't be deleted (archive or hide it instead). "Delete sample products" removes the sample catalogue when real products are ready.
- Database additions (Supabase migrations): claim_admin, admin_dashboard, admin_product_stock, admin_delete_variant/size/product. All check permissions inside the database.
- Orders, customers, delivery and wholesale admin screens are Stage 9 (shown as "Soon").

## Stage 8 addendum: period stats, clients, orders, product views
- Dashboard has a "Show" period selector (All time / Today / 7 days / 30 days / 6 months / year); the choice is remembered. Clients, orders, revenue and product views follow it.
- New admin pages: #/clients (search, CSV export) and #/orders (payment filter, search, CSV export; read-only until Stage 9).
- Product views: storefront records one row per product page view with an anonymous per-browser id (product_views table). Admin's own views are skipped. Counts are visitors/devices, not signed-in customers (accounts are still OFF).
- Products list shows views/visitors; the product editor has a Views panel.

## Stage 9 (done, awaiting owner test): orders, delivery, wholesale
- Admin pages: #/orders (list), #/orders/<id> (items, customer, receipt via signed link, Mark paid / Payment not received / Refunded, move status, cancel), #/views (views per product), #/delivery (edit fee/name/time/offered, reorder, add, delete), #/enquiries (status + call/WhatsApp/email).
- DB rules (migration stage9_order_rules_and_column_limits): staff can only update orders.status and orders.payment_status (and wholesale status); an order can't move to confirmed/processing/out for delivery/delivered until paid; cancelled orders can't be paid or re-opened; cancelling returns stock.
- Marking paid is always manual by admin. Dashboard cards: no "all time" text, "View list →", product views card links to #/views.
- Still to do: Stage 10 email notifications, 11 polish/SEO, 12 security review + deploy; Stage 6 (customer sign-in) on hold.

## Stage 10 (done): admin email notifications
- DB triggers (new order, receipt uploaded -> awaiting_verification, wholesale enquiry) call pg_net -> edge function `notify-admin` (verify_jwt off; protected by a Vault secret checked via check_notify_secret). Emails go to chideborah321@gmail.com via Resend (secret RESEND_API_KEY set in Supabase dashboard; never in files).
- Sender is onboarding@resend.dev (Resend test sender: only delivers to the Resend account email). Later: verify a real domain and set secret MAIL_FROM. Optional secret SITE_URL adds an "Open the order" button.
- Every attempt is recorded in table notification_log (sent / failed / no_api_key / error). Failures never block checkout.

## Stage 11 (done, awaiting owner test): polish + SEO
- Every public page: Open Graph + Twitter card tags, preconnect, canonical link (set by script from the real address, so no URL needed), skip-to-content link. bag/account/checkout/admin are noindex.
- Product pages set their own description, og tags and Product structured data (price in NGN, in/out of stock). Home has Organization + WebSite structured data.
- 404.html (Render serves it automatically), robots.txt, sitemap.xml, favicon.svg added.
- >>> AFTER DEPLOY: replace YOUR-SITE-URL in robots.txt and sitemap.xml with the real Render address. (The owner will send the URL.) Then submit sitemap in Google Search Console. Also set SITE_URL secret in Supabase (adds "Open the order" button to emails).
- Product pages are not in sitemap.xml (they come from the database); Google finds them from the shop page.

## Design pass (done): sleeker UI
- Same palette and fonts. Transparent glass header over a full-height hero (home), one orchestrated hero entrance, quieter eyebrows (gold rule, sentence case), refined cards/buttons/type, sticky "Add to bag" bar on phones (product page), WhatsApp float hidden on phone product pages (the page has its own WhatsApp button).
- Admin: compact sticky mobile header with scrolling nav; every table becomes stacked cards on phones (JS adds data-label to cells); period selector and buttons full width on small screens.
- All design overrides live in styles.css section 13 and the end of admin.css.

## Design pass, step 1-2 (done): ticker, favicon, navbar, menu
- Top strip is now a slow ticker (text from config.js `announcements`). Favicon (favicon.svg + favicon-32.png + apple-touch-icon.png) is linked statically on EVERY page incl. admin and 404.
- Navbar: Home added; pill-style nav with filled active pill; bag is the filled button. Mobile menu is a full-screen dark "curtain" sheet with large serif links, WhatsApp button and slogan.
- Still to do (owner's list): hero redesign, footer redesign (owner will send socials), admin responsive redesign (research), bolder site-wide visuals.

## Design pass, step 3 (done): sticky header, hero v3, band, admin phone layout
- Header is sticky on every page (#chrome display:contents). The old top strip now lives as a calm ticker band right under the home hero (text from config.js `announcements`).
- Hero v3 does not depend on a stock photo: gold/espresso atmosphere + 3 arched frames showing the newest products with real images from the catalogue (add product photos in admin and they appear automatically).
- Admin on phones: slim top bar, bottom tab bar (Home, Orders, Products, Clients, More), More sheet (Delivery, Wholesale, View store, Sign out). Desktop sidebar unchanged.

## Speed pass (done)
- Fonts moved from CSS @import to <link> + preconnect in every page head; scripts use defer.
- Catalogue cached in localStorage (cb_catalog_v1) for 2 minutes with background refresh; bag and checkout always fetch fresh stock; cache cleared after an order is placed.
- Hover/touch prefetch of internal pages, decoding="async" on images, lighter effects on phones (no blur glows animation, no grain, no header blur).
- Stage 12 TODO: Render cache headers for css/js/images and gzip.

## Stage 6 (done)
- Accounts ON (accountsEnabled, requireSignIn true). Sign up has name + phone; header says "Hi, Name"; welcome toast once per visit.
- Owner email (config adminEmail) signing in on account.html is sent to admin.html (session copied to cb_admin_session; server still checks permissions).
- Unique customer ID per client (profiles.customer_code, CBC-1001…) copied to orders.customer_code; admin search finds orders by it.
- Orders: expected_delivery_date, rider_name/phone, out_for_delivery_at, delivered_at, customer_confirmed_at, customer_issue; order_events timeline; RPC customer_confirm_delivery.
- Customer account: order tracker, "I've received it / haven't received it", change password, forgot/reset password. Google button appears when config googleSignIn true (needs Google provider set up in Supabase).
- Admin: red count on Orders for payments to verify (also in tab title), delivery panel, WhatsApp message buttons, timeline.
- Checkout: test-mode text removed, bank details set (First Bank), payment steps + amount card, done page shows customer ID.
- AFTER DEPLOY: in Supabase Authentication > URL Configuration set Site URL and Redirect URLs to the Render URL (needed for reset links + Google); replace YOUR-SITE-URL in robots.txt/sitemap.xml; add SITE_URL edge secret.

## Polish round: account, search, wordmark, welcome
- Search input removed from the navbar; search is an icon at every width. The popup is a centred panel with a large field, category chips and "Just in".
- Wordmark uses Montserrat (smaller) in store header, drawer, footer and admin (sidebar, mobile bar, login).
- Account page redesigned (Jumia/Konga style): sidebar with avatar + links, tabs (overview, orders, details, change password, saved items), mobile scrolling pills. Admin sees "Admin overview" only, with no customer ID or orders.
- Password change and reset forms have a "re-enter new password" field that must match.
- Welcome toast slides up after sign-in: "Welcome to Chee-Best, Name" (new), "Welcome back to Chee-Best, Name" (returning), "Welcome back, Chidinma" (admin, shown on the admin dashboard). Hero keeps "Welcome back" and now shows the slogan.
- Admin never gets a customer code (DB trigger skips the admin email).
- Known stale tests in adm.js: two dashboard assertions use old mock numbers; not a site bug.

## Why-shop section, shimmer card, sign-up, fonts, speed
- Home "Why shop with us": items come from `whyUs` in config.js (icon, title, text); circles pulse and fill gold in sequence. Shimmer wholesale card (#promo) sits above the footer.
- Sign-in/sign-up: CSS-built brand panel (no photo), perks list, card-style form.
- Fonts are self-hosted in assets/fonts with fonts.css (preloaded, metric-matched fallbacks). Google Fonts removed everywhere.
- Speed: same-page prefetch on hover (speculation rules), unsplash preconnect, content-visibility on below-fold home sections. No design or animation changes.
- SKU field removed from admin Colour/Design cards. Wholesale heading no longer breaks "Chee-Best".

## Stage 12: security and release
- Database: RLS on every table; anonymous visitors can only read active catalogue data, submit wholesale enquiries and record product views through a function. Trigger-only functions can no longer be called through the API; product_views has no direct write access; FK indexes added.
- Role tests run against the live database (rolled back): visitors, customers (own data only, cannot mark paid, cannot edit totals/customer code, cannot grant themselves admin, cannot call admin functions), other customers cannot see or act on someone else's order or receipt.
- Script-injection test: names, addresses, notes and product text containing HTML render as plain text on the store and the admin.
- render.yaml: security headers (CSP, HSTS, frame, referrer, permissions) and caching. The CSP was checked against every page with zero violations.
- Password rule is now 8+ characters everywhere (sign-in no longer length-checks).
- See DEPLOY_CHECKLIST.md for what happens after you deploy.

# Chee-Best deploy checklist

## 1. Put the site on Render
1. Upload this whole folder to a GitHub repository.
2. Render > New > Blueprint > pick the repo. `render.yaml` sets the security headers and caching for you.
   (Or New > Static Site: build command empty, publish directory `.`)
3. Open the Render address and note it down (for example https://chee-best.onrender.com).

## 2. Send the address to Claude, who will then
- (done) site address https://chee-best.onrender.com is in robots.txt, sitemap.xml and the page tags
- add the `SITE_URL` secret to the notify-admin edge function
- set Supabase Auth: Site URL and Redirect URLs (Authentication > URL Configuration)
- enable Google sign-in (Supabase Authentication > Providers > Google) and set `googleSignIn: true` in `config.js`
- submit the sitemap to Google Search Console

## 3. Things only you can do in dashboards
- Supabase > Authentication > Password security: turn on "Leaked password protection" (needs the Pro plan)
- Resend: verify your own domain so customers can get order emails (admin emails already work)
- `config.js`: replace `contact.email` (hello@example.com) and add Instagram/TikTok links
- Replace the about-us and product photos with your own brand photos

## 4. First live test (5 minutes)
1. Sign up with a second email, place a test order, upload a receipt.
2. Check the admin email arrives and the order shows in the admin dashboard.
3. Verify payment, mark processing / out for delivery / delivered; confirm the customer's tracker follows.
4. Delete the test order from the database afterwards if you don't want it in your numbers.

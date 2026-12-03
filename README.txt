RAIHAN RQR Portfolio — GitHub Pages + Supabase (completely free)

Files: index.html, admin.html, privacy.html, terms.html, 404.html, sitemap.xml, robots.txt, css/style.css,
js/config.js, theme.js, brand.js, bg.js, consent.js, app.js, admin.js, assets/ (hero, logo, og-image), favicons, supabase-setup.sql

Setup (one time)
1. Create a free account at supabase.com, then New project.
2. In SQL Editor, paste supabase-setup.sql and Run.
3. Authentication > Users > Add user: your email + password (turn on Auto confirm).
4. Authentication > Sign In / Providers: keep Email enabled, but turn OFF "Allow new users to sign up" (important, otherwise anyone can create an account and write).
5. Copy the Project URL and publishable key into js/config.js.
6. Create a GitHub repository, upload all files, then Settings > Pages > Branch: main / root > Save.
7. Log in at https://<username>.github.io/<repo>/admin.html and add your projects.

BEFORE YOU GO LIVE (launch checklist)
A. Replace the placeholder address  https://YOUR-USERNAME.github.io/YOUR-REPO/  with your real site address in these 3 places
   (GitHub: open each file > pencil icon > Ctrl+F to find and replace):
     - index.html  (social preview image: og:image, twitter:image and the JSON-LD block)
     - sitemap.xml (3 lines)
     - robots.txt  (the Sitemap line)
   If you later connect your own domain, use that address instead (keep the trailing /).
B. Settings > Pages > tick "Enforce HTTPS".
C. Analytics (optional): create a Google Analytics 4 property, copy the Measurement ID (G-XXXXXXXXXX),
   paste it in Admin > Website Content > "Google Analytics ID" and Save. It only runs for visitors who click Accept on the cookie banner.
D. Submit https://<your-address>/sitemap.xml in Google Search Console.
E. Read privacy.html and terms.html once and edit anything that is not true for you.
F. Test the 404 page (open any wrong address on your site) and the contact form.

Notes
- The free Supabase plan has storage and file size limits; compress big videos before uploading. Project images are compressed automatically.
- The publishable key is meant to be public; only the logged-in admin can write. Never put a "secret" / "service_role" key in any file.
- A free Supabase project may pause if unused for a while; restore it from the dashboard.

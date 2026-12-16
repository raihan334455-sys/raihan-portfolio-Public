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
7. If the projects table already existed before this update, run this once in Supabase SQL Editor: `alter table projects add column if not exists thumbnail_url text;`
8. Log in at https://<username>.github.io/<repo>/admin.html and add your projects. For media, either upload a file or paste a public media URL. For videos, an optional public thumbnail URL makes the preview image visible before playback.

BEFORE YOU GO LIVE (launch checklist)
A. Replace the placeholder address  https://YOUR-USERNAME.github.io/YOUR-REPO/  with your real site address in these 3 places
   (GitHub: open each file > pencil icon > Ctrl+F to find and replace):
     - index.html  (social preview image: og:image, twitter:image and the JSON-LD block)
     - sitemap.xml (4 lines)
     - robots.txt  (the Sitemap line)
   If you later connect your own domain, use that address instead (keep the trailing /).
B. Settings > Pages > tick "Enforce HTTPS".
C. Analytics (optional): create a Google Analytics 4 property, copy the Measurement ID (G-XXXXXXXXXX),
   paste it in Admin > Website Content > "Google Analytics ID" and Save. It only runs for visitors who click Accept on the cookie banner.
D. Submit https://<your-address>/sitemap.xml in Google Search Console.
E. Read privacy.html and terms.html once and edit anything that is not true for you.
F. Test the 404 page (open any wrong address on your site) and the contact form.

G. Show up on Google when people search your name (takes days to weeks, no one can promise a rank):
     1. Go to search.google.com/search-console > Add property > "URL prefix" > paste your site address.
     2. Verify with "HTML file": download the file Google gives you and upload it to the main folder next to index.html, then press Verify.
     3. Sitemaps > add  sitemap.xml  > Submit.
     4. URL inspection > paste your home address > "Request indexing".
     5. Put your site link in your Facebook / Instagram / YouTube bios and add those profile links in Admin so Google connects them to your name.
     6. Search  site:your-address  on Google to see whether the site is indexed.

H. Personal information (About section): Admin > Personal Info. Edit each line and use the "Show" tick to hide any line from the public site.
I. The home page hero is a 3D "constellation" (drag to rotate, click a light). It loads three.js from cdnjs; if WebGL or the script is unavailable the normal hero image is shown instead.

J. The admin panel (admin.html) is a dashboard with a side menu: Overview, Website Content, Projects, Hero Image, Theme Background, Personal Info, Site Color, Logo. It uses the same colours as the website, so Site Color and Logo change it too.

Notes
- The free Supabase plan has storage and file size limits; compress big videos before uploading. Project images are compressed automatically. For video links, use a public direct MP4/WebM URL or a YouTube/Vimeo page link; add a thumbnail URL in Admin for a custom preview image.
- The publishable key is meant to be public; only the logged-in admin can write. Never put a "secret" / "service_role" key in any file.
- A free Supabase project may pause if unused for a while; restore it from the dashboard.

Instagram Reel support
----------------------
In Admin > Projects, paste a public Instagram Reel URL into Media URL. The project card opens an embedded Instagram player in the site lightbox. The Reel must be public and embeddable; private/restricted content may not play. A custom thumbnail URL is optional.

UNIVERSAL MEDIA LINKS
In Admin Panel > Projects, paste a public media URL into the Media URL field.
Supported embeds: Facebook videos/Reels, YouTube videos/Shorts, Instagram Reels/posts, TikTok videos and Vimeo.
Direct MP4/WebM/OGG/MOV/M4V/M3U8 files and direct image URLs are also supported.
Optional Video thumbnail URL lets you set a custom cover image for any video platform.
Some platforms may block embeds for private, age-restricted, region-restricted or embed-disabled content; public links are required.

# Website refresh, October 2026

Work done from the "Pétros Biokinetics website: refresh brief" (14 October 2026), Parts 1–3. Part 4 (patient portal etc.) was not built.

Backup: git tag `backup-before-refresh-2026-10-14` points at the site exactly as it was before this work.

## Part 1: site-wide fixes
- **One shared header, footer and head** on every page (`partials/`, synced with `npm run build`). One desktop menu and one mobile menu; Book Now in the header and footer of every page. Nav order: Home · Method · Services · Fees · Medical Aid · FAQ · About · Contact · Book Now.
- **Leaked code/leftovers:** removed `loader.html` and its iframe, `gradient-test.html`, the stray About-page class text and the broken lightbox image. Canonical is now a real `<link rel="canonical">` (it was a `<meta name="canonical">`, which search engines ignore). `meta keywords` removed. `og:type` is `website` everywhere.
- **Analytics:** Google Analytics and Tag Manager now load only after a visitor clicks Accept on a new, simpler cookie banner ("Cookie settings" in the footer lets people change their mind). Before, they loaded for everyone, before consent.
- **Name and encoding:** "Pétros Biokinetics" everywhere, UTF-8, no `&amp;` in titles or alt text. Logo alt text fixed.
- **URL style:** the live server is Microsoft IIS, which ignores `.htaccess`. Pages therefore use `.html` addresses everywhere (`/contact.html`): links, canonicals, sitemap and structured data, with real `<link rel="canonical">` tags (the old site used a meta tag Google ignores). `web.config` gives IIS the custom 404 page, the .webp file type, security headers and hides source folders. When uploading, delete `loader.html` and `gradient-test.html` from the server.
- **Footer:** identical on every page, clean hours list, one phone format, practice number, new tagline, one Facebook link. The second WhatsApp number (+264 81 650 3103) is removed.
- **Images:** descriptive alt text (decorative hero photos use empty alt); Cloudinary images now use `f_auto,q_auto` with sized widths; `loading="lazy"` below the fold; the home page no longer repeats the clinic photo. `3d-render.png` (506 KB) is now `assets/img/anatomy-figure.webp` (18 KB). Logo and favicons regenerated from the Pétros logo (the old favicon was a different "P" mark).
- **Privacy:** the online Patient Assessment Form (medical history, allergies, medication…) is removed. Booking and contact forms collect only name, phone, email, preferred date and time, medical aid yes/no and a general reason. The "Website" field is a hidden spam trap (Formspree `_gotcha`), off-screen and out of the tab order.
- **Wording:** absolute or unsupported claims replaced per the brief's table (checked automatically by `npm run check`).
- **Structured data:** removed the made-up 5-star / 24-review rating; hours match the footer.
- **Server config (`.htaccess`):** removed a `<Directory>` block that is not allowed in `.htaccess` (on Apache it causes a 500 error) and the `Cross-Origin-Embedder-Policy: require-corp` header, which blocks Cloudinary images, Google Fonts and the map. The Content Security Policy now lists exactly the services the site uses (it previously blocked Google Analytics, Tag Manager and the map).

## Part 2: page copy
All pages use the brief's text, titles and meta descriptions: Home, Method, Services (three groups; neurological cards merged; "Helps with"), Fees (2026 schedule, 12-hour cancellation), **new Medical Aid page**, FAQ (12 answers, readable without JavaScript), About, Contact (email shown, map regenerated from the address), Book Now (correct "we'll contact you to confirm" message, no 13:00 slot, weekends blocked), plain-English Privacy Policy and Terms, house-style 404 and 500 pages.

## Part 3: new features
- Forms send to petrosbiokinetics@gmail.com via Formspree (`https://formspree.io/f/xbddjlny`, the endpoint the old site already used), with clear success and error messages.
- Floating WhatsApp button on every page with the pre-filled booking message.
- Accessibility: 17–18 px body text, 44–48 px buttons, contrast-checked colours (small green text uses `#566643`), skip link, keyboard-usable menu (Escape closes), labelled form fields, reduced-motion support.
- Performance: Tailwind is compiled (no 300 KB runtime CDN script), unused scripts removed, three.js is loaded only on Home and Method, and the 3D effects pause when off screen.
- New favicon set, web manifest, sitemap.xml and robots.txt.

## The 3D spine (Method page)
Kept and improved: tap a region on phones (there's no hover on touch), region buttons under the model (also keyboard accessible), "Drag to rotate" shows once, vertical swipes still scroll the page, it pauses off screen, respects reduced motion, and shows a still image if the device can't run 3D or JavaScript is off.

## Still to confirm with Jean-Pierre
Every item is also marked in the code as `TODO [CONFIRM]` (run `grep -rn "TODO \[CONFIRM" *.html partials`).
1. Opening hours: confirmed 22 Oct 2026 as Mon–Fri 06:30–18:00, closed 12:00–13:00.
2. Facebook: which page is current (now using `profile.php?id=61570341071678`).
3. The removed second WhatsApp number (+264 81 650 3103): whose is it?
4. Fees: all confirmed. Each assessment is charged separately (confirmed 22 Oct 2026). Karli will send a photo of the fee schedule to double-check.
5. OK to publish banking details? (PayToday is not accepted and is removed; no VAT is charged: both confirmed.)
6. Session tariff amount: decided not to show it on the site (22 Oct 2026).
7. "Short health questionnaire at your first visit" wording. (Referral wording and first-visit length confirmed.)
8. All FAQ answers.
9. About: HPCNA registration number (Karli will send); Jean-Pierre to approve the new bio; whether the pugs are at the practice during sessions.
10. Cloudinary file names (e.g. the rehab-area photo named "ChatGPT_Image_Jan_10_2026…") can only be renamed in the Cloudinary account. Years of experience ("8+") to confirm.
11. Aquatherapy: offered, and where?
12. Reply time: "We reply as soon as we can, often within minutes" (confirmed). Walk-ins welcome; usually given a booking.
13. Map pin location.
14. Privacy Policy and Terms: legal check, including Namibian data-protection requirements.
15. Hosting: the server is IIS. After uploading `web.config`, open a page: if it shows a 500 error, the host has locked a setting; delete `web.config` and check with the host. A `www.` to non-www redirect, if wanted, is set in the host's dashboard.

## Notes
- Fonts and colours stayed as on the current site (Playfair Display, Inter, sage/forest green) because the brief says to keep the visual style. The brand sheet's Belleza font and blue-grey #7E8DA4 can be swapped in through `tailwind.config.js` if wanted.
- Alt text for stock photos was written from their file names and context, because the images couldn't be viewed during the work. Worth a quick look.

## Hydrotherapy page (added 15 October 2026)
New page `hydrotherapy.html`, linked from Services, the home page and the footer (it highlights "Services" in the menu).
- Warm Scandinavian look used only on this page: linen and oat backgrounds, oak accents, the brand blue-grey as the water colour.
- Hero: a live water surface with soft sunlight patterns that ripples where you move or tap (`assets/js/hydrotherapy.js`, plain WebGL, about 8 KB, no library). It pauses off screen, shows a still frame for people who reduce motion, and falls back to a gradient.
- "How much does the water carry?": a slider with a figure that shows the approximate share of body weight carried at hip, waist, chest and neck depth.
- Sections: what hydrotherapy is, why water helps, who it can help, what a session looks like, "Is it right for me?", what to bring, fees, medical aid, a short FAQ, and a call to action.
- "Book hydrotherapy" opens the booking form with "Hydrotherapy (aquatherapy)" already selected (`/book-now.html?reason=hydrotherapy`).

Still to confirm with Jean-Pierre (all marked `TODO [CONFIRM]` on the page): which pool and where, water temperature, session length, one-on-one or group, fees, medical aid cover, the conditions list, the "please tell us first" list, the weight percentages, and the FAQ answers. A real photo of the pool would be a good addition.

## Going live (host: Namhost Plesk, Windows/IIS)
Findings from a check of the live site and Google Search Console (15 Oct 2026): 9 pages indexed, 13 not. The real problem is
4 × "Not found (404)" for `/terms`, `/privacy-policy`, `/faq` and `/contact`: the live pages point Google to those clean addresses,
but IIS can't serve them. This branch points every canonical to the working `/page.html` address, and `web.config` redirects
those old clean addresses to the `.html` pages using IIS's built-in HTTP Redirection (no URL Rewrite add-on needed).

1. Back up the current live files in Plesk (File Manager → select all → Archive, or download).
2. Upload the site files from this branch: the `.html` pages, `assets/`, `.well-known/`, `web.config`, `robots.txt`,
   `sitemap.xml`, `site.webmanifest`, `favicon.png`, `apple-touch-icon.png` and `googleb72ec79db06fb2cb.html`.
   Source files (`partials/`, `src/`, `tools/`, `docs/`, `node_modules/`, `package*.json`, `tailwind.config.js`,
   `CLAUDE.md`, `.htaccess`) are not needed on the server; `web.config` hides them if they are uploaded.
3. Delete from the server: `loader.html`, `gradient-test.html`, `3d-render.png`, `logo.png`, `og-image.jpg`, and the old
   scripts no longer used (`tilt.js`, `magnetic-button.js`, `smooth-scroll.js`, `effects.js`, `draw-animations.js`,
   `particles.js`, `spine.js`, `cookie-consent.js`, `cookie-consent.css`, `index.css`, `book-now.css`).
4. Check straight away: the home page loads (no "500" error), `/contact.html` loads, `/contact` redirects to it,
   `/does-not-exist` shows the house-style "Page not found", and the anatomy image (`.webp`) shows on the home page.
   If any page shows a 500 error: delete `web.config` and report the error code.
5. Google Search Console: submit `https://petrosbiokinetics.com/sitemap.xml`, open the "Not found (404)" reason and click
   "Validate fix", then "Request indexing" for the home page and `/services.html`.

## Overhaul (15 October 2026)
After comparing the branch with the live site and the brief:
- **Brand palette and fonts from brief section 5:** blue-grey primary, olive and deep green accents, warm off-white,
  Belleza headings, Barlow Condensed labels (free stand-in for Heartland Sans Condensed), Inter body text. The 3D spine,
  particles, favicons and theme colour follow the new palette.
- **Hand-drawn pen strokes** (as on the live site) on every page title and a few key headings; they draw themselves in on scroll.
- **Real practice photos** instead of stock: rehab area (home closing section, Method step 3, About), consultation room
  (Book Now hero, Method step 1), reception (About hero), practice exterior (Contact hero), and a new
  "Meet Jean-Pierre" section with his portrait on the home page.
- **Phones:** a Call button above the WhatsApp button.
- **About:** practice photos open full size when tapped.
- Virtual consultations added back to Fees (offered, paid by EFT; prices to confirm). Still left out until confirmed: PayToday.
- Still missing: the watercolour pug illustration (for About and the 404 page) and a pool photo for Hydrotherapy.

## Images added 15 October 2026
- `hero-namib*.webp`: AI-generated dunes-meeting-the-sea landscape (home hero, decorative).
- `exercise-band-*.webp`: stock photo of guided resistance-band exercise (home, "What is biokinetics").
- Ready for the next pages: `knee-assessment-*` (hands-on knee assessment), `skeleton-illustration-*` (AI anatomy
  illustration, accurate enough for the Method page), `knee-taping-*` (sports taping, for performance/sports injuries).
- Not used: a wrist-mobilisation photo showing another company's logo on the sleeve.

## Confirmed by the practice (15 October 2026)
- First visit takes 30 to 60 minutes.
- Movement and strength are tested and recorded in the patient's file; a re-evaluation is done when the practitioner judges it right.
- A report is sent to the referring doctor, even for patients seen only once.
- Virtual consultations are offered and paid by EFT.

## Updated brief (21 October 2026)
- Fees page: 2026 schedule confirmed; virtual consultations kept (30 to 60 minutes, same prices, EFT); "the monthly fee stays the same if sessions are missed"; PayToday removed (not accepted); no VAT confirmed.
- Fees page redesigned: assessment cards, monthly sessions with an Adult / Pensioner-Student switch (both shown without JavaScript), other services, "Good to know", and an EFT card with a copy button for the account number.
- About: qualification is "BA Honours (Biokinetics), University of Johannesburg, 2018". Note: 8+ years of experience would mean before graduation; check the "8+ years" figure with Jean-Pierre.
- To do later (brief, Cloudinary note): move the Cloudinary photos into the site's own image folder with sensible names, then close Cloudinary once every page is checked.

## 22 October 2026
- Experience: "In practice since 2018" (About) and "qualified since 2018" (home), instead of "8+ years".
- Fees: each assessment is charged separately; a full evaluation does not include all three.
- Medical Aid page redesigned: "Which medical aid do you have?" picker (claim directly / pay and claim back / private; all listed without JavaScript), an illustrated shared yearly benefit, a four-step benefit timeline, referral and what to bring, and claims tiles.
- Medical Aid: session tariff amount is not shown (decided); referral wording confirmed and made slightly warmer.
- FAQ redesigned: 15 questions in three topics (Getting started, Your visits, Medical aid and fees), a search box that shows and opens matching answers, topic chips; new answers on fitness, virtual consultations, reports to the doctor and missed sessions. Answers still to be checked by Jean-Pierre.
- About redesigned: bio written from what the practice shared (helps people reach their goals, patient, explains every step, sense of humour, loves his dogs), "In practice since 2018" badge on the portrait, a credentials card, three principles (Patient-centred, Every step explained, Results you can measure), and "Meet the team": the watercolour illustration of the pugs Peanut (rounder) and Lily (slim). The illustration is also on the 404 page. No real photos of the dogs for now.
- Contact redesigned: three glass quick-contact tiles (call, WhatsApp, email) with copy buttons; form with a "What is it about?" topic choice (booking, medical aid, fees, something else; sent with the message); opening hours with today highlighted and a live "Open now / Lunch / Closed" badge in Namibian time; "Get directions" button and map. If the hours change, update partials/footer.html, contact.html and the times in assets/js/site.js.
- Opening hours changed everywhere to 06:30 – 18:00, closed 12:00 – 13:00 (footer, Contact, live "Open now" badge, Google structured data, booking times).
- Contact: "We reply as soon as we can, often within minutes"; walk-ins welcome, usually given a booking for the assessment.
- Book Now redesigned as three steps (your details → day and time → how we can help) with a progress bar; time chips (no 12:00 slot; start times to confirm); optional "Where do you feel it?" body map (seen from behind) synced with a list. This replaces the old site's pain-area diagram, which was part of the removed health form: only the area is sent, no medical history. Without JavaScript the whole form shows at once.
- No water bottle or towel needed for the first visit (removed from Book Now and FAQ; the towel stays on Hydrotherapy for the pool).
- Privacy Policy updated (22 Oct 2026): "In short" summary and on-page contents; booking form's optional body area and contact topic; cookies explained (analytics only after Accept, the stored cookie choice, small conveniences like the spine hint); WhatsApp and call buttons (nothing is sent until you choose to); Google Maps, Google Fonts and Cloudinary.
- Terms updated: walk-ins, virtual consultations paid by EFT beforehand, each assessment charged separately, monthly fee unchanged for missed sessions, no VAT, the 3D spine is a simplified model, don't send medical details by WhatsApp or forms. Both still need a legal check before launch.
- Hydrotherapy polished: "Who it can help" folded into "Is it right for me?", cards get the pointer glow, water bottle removed from what to bring.

### Pre-launch additions (22 October 2026)
- Phones and tablets: the floating call and WhatsApp buttons appear only after the visitor scrolls past the first
  screen, so they no longer cover the hero text (`floats-on` class in `site.js`, styles in `src/site.css`).
- Medical Aid page: new "For doctors and therapists" section (`#doctors`): how to refer, what happens, practitioner
  contact. Footer links to it. TODO [CONFIRM] whether doctors may email referral letters, and "seen within a few days".
- Google reviews link in the footer and on the Contact page. It points to a Google Maps search for the practice until
  the Business Profile review link is supplied (TODO [CONFIRM]).
- Method page: "Where does it hurt?" whole-body figure (`assets/js/body.js`). Built from simple shapes with the
  three.js already on the page (no download), starts only when scrolled near, falls back to the area buttons without
  WebGL. Tapping an area shows plain-language text and links to `/book-now.html?area=Left%20knee`, which ticks that
  area on the booking body map. Nothing tapped is saved or sent. JP must approve the area wording.

### Practice details and photos (27 October 2026)
- HPCNA registration number BIO00113 (from the HPCNA practising card and the NAMAF practice record) added to the
  About credentials and the Medical Aid "For doctors" box. Official name: Health Professions Council of Namibia.
- Fees: bank, branch code and account number match the NAMAF record; account name now "Pétros Biokinetics CC".
  Publishing the banking details still needs the practice's OK.
- New photos from the practice, saved as compressed WebP without camera data: `practice-pool-*`,
  `practice-reception-*`, `practice-entrance-*`. Used on About (hero and gallery), Hydrotherapy (new pool photo,
  "Indoor, at the practice") and Services (hydrotherapy image).
- Never publish the HPCNA application form, receipts or the NAMAF sheet: they hold his ID number and bank details.

### Fee sheet check (28 October 2026)
- Every price on the Fees page matches the practice's printed 2026 fee sheet (assessments, re-evaluations, group and
  one-on-one sessions for both rates, facility use, home programmes). Virtual consultation prices come from the brief
  and are not on the sheet: confirm they are current.
- The 2026 NAMAF tariff sheet (codes 901–931; an exercise session is codes 926 + 931 = N$379.80) is not shown on the
  site, as decided. It is useful for the Phase 2 benefit tracker.

## Brief additions (13 December 2026)
The 27 November additions are written into `docs/PETROS_WEBSITE_BRIEF.md`. Sections 1–4 and the notice banner are
built; sections 5–8 (patient login, privacy, security, practice tools) need a server and are planned, not built.
- Fees page renamed "Fees and policies". New Pool hire card (N$ 100 per hour). "Good to know" replaced by "Our
  policies": private patients pay in advance at the start of each month, fee unchanged for missed sessions, pro rata
  for a part month or an early closure such as December (`#pro-rata`), 12 hours' notice to cancel (`#cancellations`),
  no VAT; medical aid patients: we claim directly and say before the benefit runs out. Payment reference is now the
  account number on the invoice or statement.
- Hydrotherapy: new "Pool hire" section (`#pool-hire`) with a WhatsApp button.
- Medical Aid: new "Medical aid questions" section (`#aid-faq`): January reset, NAMAF tariff changes, family amount and
  own limits, shared with physio, deducted when approved, continuing on the monthly private fee.
- New page `new-patients.html` ("Before your first visit"): three steps, the patient form, what to wear and bring,
  arrive 10 minutes early, what happens at the first assessment. The form is a download only, because website forms
  may not collect health information. The fillable 3-page PDF (details, agreement, first-visit page) is at
  `assets/forms/patient-form.pdf` (not `assets/docs/`, because web.config hides any `docs` path segment); a smaller
  link still asks for the form on WhatsApp. Linked from the footer, Book Now and the FAQ; added to the sitemap.
- Notice banner: `NOTICES` in `assets/js/site.js` fills `[data-notice-slot]` on Home and Contact between the `show`
  and `hide` dates (Namibian time). Add `?notice=preview` to the address to see it early. 2026 dates set: closes
  Fri 18 Dec at 12:00, reopens Mon 4 Jan 2027 at 06:30 (shows 1 Dec to 3 Jan); update each year.
- FAQ answers (and their Google structured data) updated for the medication list, arriving early, the monthly private
  fee and the payment reference.
- Built without `npm install`: the footer sync and CSS were done by hand (one new `.plain-list` rule added to both
  `src/site.css` and `assets/css/site.css`). Run `npm run build` and `node tools/check.js` once before going live.

## Next round: headers, photos and colours (planned 15 December 2026, not started)

Decisions so far, before showing JP:
- **Inner page headers:** remove the AI-generated rehab image (Book Now) and the practice photos used as headers
  (Contact: front yard, About: reception, Before your first visit: entrance). Practice photos move into the page body
  or the About gallery, shown clearly with no dark overlay.
- **Keep and build on:** the home page moving graphic and the Hydrotherapy water drop. Stock photos can stay in
  headers if they get the same kind of living treatment (soft gradient flowing from the header into the text, gentle
  movement), not a flat darkened photo. Option to compare: gradient only, or gradient with a small framed photo beside
  the title. Make a sample of one page in both styles.
- **Photo editing:** the practice edits all photos in Photoshop with our guidance (one consistent look: slightly
  warmer, softer light, straightened lines, same crop ratios), then sends them as files.
  - JP portrait (red shirt, at his desk): for "Meet Jean-Pierre" on Home and About. **Blur the framed certificates on
    the wall first** (the degree certificate shows his passport number).
  - Gym (wall bars, benches, wide angle): Method step 3, Home "How it works", About gallery.
  - Still to send as files: consultation room, rehab room with balls, other gym views.
- **Cloudinary:** move every image into the site (`assets/img`, WebP in three sizes, photo data removed) so Cloudinary
  is no longer needed. 11 images left there: 4 practice images (one AI-generated) and 7 Pexels photos.
- **About:** the two birds stay. They're mossies (Cape sparrows), which the practice is linked to. Add a short line in
  JP's own words about why he chose the name.
- **Colours:** JP finds the site too dark and says it looks faded and blends in, even though it uses his brand colours.
  Review brightness and contrast (lighter backgrounds, crisper blue, more contrast on text and buttons) after his
  feedback.
- **Next step:** the practice shows JP the Cloudflare preview and collects his notes; then this round starts.

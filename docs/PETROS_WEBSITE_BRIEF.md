# Pétros Biokinetics website brief

The original refresh brief (14 October 2026) was written outside this repository. Its parts were:

1. Site-wide fixes
2. Page copy
3. New public features
4. Later: patient portal and exercise-plan builder (replacing HEP2go)

Keep Jean-Pierre's current look. What was built from Parts 1 to 3, and every change since, is recorded in
`docs/website-refresh-2026-10.md`.

This repository is public. Patient names, ID numbers, medical details and other private records never go in it,
including in this brief.

---

## Additions (27 November 2026)

From the billing, claims and patient work done in November 2026.

### 1. Practice information updates
- **Opening hours:** Monday to Friday 06:30 – 18:00, closed 12:00 – 13:00. Weekends closed. Must match the patient form exactly.
- **Holiday closure:** show the festive closing date and reopening date each year.
- **Pool rental:** offer the pool for hire at N$100 per hour (already used by one regular hirer).

### 2. New patients
- Put the fillable **Patient Form** (patient details, medical history, agreement) on the site to download or complete online before the first visit.
- Add a **Before your first visit** page: what to wear, what to bring (medical aid card, ID, referral letter, scans, medication list), arrive 10 minutes early, what happens at the first assessment.

### 3. Fees and policies page
- Private patients: monthly fees payable in advance at the start of each month.
- Pro rata fee in months when the practice closes early (e.g. December).
- Cancellations: at least 12 hours' notice, otherwise the full fee is charged.
- Banking details, with the **account number as payment reference**.
- Medical aid patients: we claim directly and tell you before your benefit runs out.

### 4. Medical aid FAQ
Written in plain language, because this caused the most confusion with patients:
- Benefits reset every January (new benefit year).
- NAMAF tariffs (the price of a medical aid session) can change each year.
- There is a **family amount** (e.g. Auxiliary Services) and each person also has their **own limit** (e.g. biokinetics, or their own auxiliary cap). The lower one is what counts.
- Physiotherapy and other therapies come from the same family amount, so they reduce what is left for biokinetics.
- Claims are deducted when the medical aid approves them, even before they pay.
- When benefits run out, sessions continue on the monthly private fee.

### 5. Patient login: account history (all patients)
One login for **both medical aid and private patients**. Only the content differs.

**Documents by period**
- Documents grouped in periods, e.g. January – June 2026, July – December 2026.
- Each month: the statement or invoice as a PDF to view or download.
- Older periods move to an **archive** (still downloadable) so the site stays fast. Suggested: keep 12 months live, archive the rest.
- PDFs made from the existing templates (statement, invoice, overseas statement), so patients see the same layout they get by email.

**Monthly overview on screen**
- Per month: what was charged, what the medical aid paid, what the patient paid, what is still open.
- Each line has a simple status: Paid, Waiting for medical aid, Rejected, Patient to pay.
- Overseas medical aid patients: download the statement they need to claim back.

**Benefit summary (medical aid patients)**
- A page like the benefit summaries already made for patients by hand: benefit used, what is left, claims still waiting, a bar showing how much is used, with a "last checked on" date.
- Large print and plain wording for older patients.

**Family access**
- One parent or main member sees all family members on the account.
- Parent or guardian access for minors.
- Option to leave a member off, matching the invoice template's "Leave off" option.

**Other useful features**
- Notification (email or WhatsApp) when a new statement or invoice is uploaded.
- Upload proof of payment.
- Home exercise plans in the same login (already planned, replacing HEP2go).

### 6. Privacy and storage
- Statements, invoices and benefit summaries are medical and financial records.
- Store them on the website's secure storage or private cloud storage, **not** in shared Google Drive links.
- Each patient (or family main member) sees only their own documents.
- Keep within Namibia's data protection requirements; log who accessed what.

### 7. Security (medical data)
The patient area holds medical and financial records, so security is built in from the start, not added later.
- **Use a proven login service** (e.g. Supabase Auth, Auth0 or Clerk) instead of a hand-built login. JWTs are fine, but the service handles tokens, passwords and resets safely.
- **Two-step login (MFA):** a code by SMS, email or an authenticator app. Compulsory for practice staff, optional for patients.
- **Short sessions:** store sessions in secure, httpOnly cookies, not browser local storage. Log out automatically after inactivity.
- **Locked-away PDFs:** statements, invoices and benefit summaries in private storage. Each download link works only for that patient and expires after a few minutes.
- **Roles and access:** patients see only their own (or their family's) documents; only staff see everything. Keep a log of who opened what.
- **Store as little as possible:** no ID numbers or full diagnoses on the website unless really needed.
- **HTTPS everywhere, encrypted storage, encrypted backups** on a schedule; keep all website software and packages updated.
- **Limit login attempts** and alert staff to unusual activity.
- **Test before launch:** an independent security check (penetration test) before patients log in.
- Check Namibia's current data-protection requirements before going live.

### 8. Practice tools that save admin time
- **Online referrals for doctors:** a secure form where doctors upload the referral letter. ICD-10 code, practice number and patient details are required fields, so claims are never held up (a recent referral arrived without an ICD-10 code).
- **WhatsApp appointment reminders:** reminder the day before, with the 12-hour cancellation rule, to cut missed sessions.
- **Sessions left in the patient login:** medical aid patients see roughly how many sessions their benefit still covers, matching the Dagstaat, so running out is never a surprise.
- **Easy payment:** a pay-now link or a proof-of-payment upload, with the account number filled in as the payment reference.
- **Notice banner:** holiday closures, pro rata months and other practice notices on the home page.
- **Back-office page (later phase):** outstanding claims, double payments to reverse and queries waiting on medical aids in one place, like the Benefit Tracker but built into the site.

### Status of these additions (13 December 2026)
- Built on the website branch (public pages): sections 1 to 4 and the notice banner from section 8. See
  "Brief additions (13 December 2026)" in `docs/website-refresh-2026-10.md`.
- Not built yet: sections 5 to 8 (patient login, privacy and storage, security, practice tools). These need a
  server, a login service and private storage, which a static site on the current IIS host doesn't have. A phased
  plan is kept separately.
- The patient form is offered as a download only. The site's rule is that website forms never collect health
  information, and the form holds medical history. Completing it online belongs with the secure patient login.

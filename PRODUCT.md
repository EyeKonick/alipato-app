# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
The three founders of Alipato, a small web agency in the Philippines that sells business websites through outreach (alipatosolutions.com). There are no fixed roles: all three handle clients, money and building, so every member uses every part of the app. They mostly use it at a laptop, doing desk work such as quotes, billing and reports. A phone is for quick checks. No one outside the three has access; there is no client portal and no public sign-up.

## Product Purpose
Alipato Ops is the agency's private back office. It replaces scattered PDFs and memory with one tracked system for:
- the client pipeline, demo sites and live sites;
- quotes and service agreements, generated as PDFs;
- invoices, payments and monthly retainers;
- expenses and subscriptions, such as domains and hosting;
- reports on income, expenses and profit;
- tasks, notifications, and visitor and click stats for the client sites the agency runs.

Success means no payment, renewal or deadline is missed, the numbers can be trusted, and paperwork that goes to clients takes minutes.

## Positioning
It is built around how Alipato actually sells. Every deal is priced per client: a setup fee plus a monthly care retainer, or a custom build paid 50% upfront and 50% on launch. Retainers are due on the launch-date billing day, with a 7-day grace period. A quote becomes an agreement, the agreement sets up the payment schedule, and launching starts the retainer. That flow, and the Alipato-branded documents it produces, are the product. A generic CRM or invoicing tool would not match it.

## Operating Context
- **Pipeline stages:** Lead → Demo built → Quoted → Agreed → In development → Live → Paused or Cancelled.
- **Client documents:** Quotations and Service Agreements are sent as PDFs and must match the agency's existing documents. A monthly traffic and inquiry report is promised under the Corporate Care plan.
- **Payment methods:** GCash, bank transfer and cash.
- **Money and time:** all amounts are in Philippine pesos (₱), and dates are in Asia/Manila time.
- **Alerts:** these arrive in the app's bell and in a team Discord channel.
- **Client sites:** they are hosted on Vercel or elsewhere, so tracking is done with a small script added to each site.

## Capabilities and Constraints
- **Stack:** Next.js 16 (App Router), Supabase (Postgres, Auth, Row Level Security, Realtime) and Vercel, with a daily cron for billing and renewals.
- **Sign-in:** username and password, with accounts created by hand. Every row is visible only to team members.
- **PDFs:** generated in the app with @react-pdf/renderer.
- **Undecided:** whether clients will ever get read-only access to their own reports.

## Brand Commitments
- **Name and logo:** "Alipato", with the existing logo in `public/` and `src/assets/`.
- **Client documents:** they follow the format of the agency's existing quotation and agreement PDFs.
- **Language:** English, with ₱ formatting throughout (₱2,800, or ₱6,399.50 when there are centavos).

## Evidence on Hand
- Real quotation and agreement PDFs from current clients, kept outside the repo in `D:\AI Agency\`. Client names and contact details are never committed (`supabase/seed/` is git-ignored).
- Real plan prices, for example the Starter plan's ₱2,800 setup with ₱2,000 a month of Essential Care, and Corporate Care at ₱3,500 a month.
- No testimonials or metrics exist inside the app, and none are needed for an internal tool. Do not invent client data.

## Product Principles
1. **Money is exact.** Every peso, balance and profit figure must be correct and traceable to its payments and expenses. Never round silently or estimate.
2. **Nothing is missed.** Overdue invoices, renewals and task deadlines come to the founders on their own. No one should have to remember to check.
3. **Recording takes seconds.** Logging a payment, expense or status change must be quick, or it won't be done and the numbers drift.
4. **Anything a client sees represents Alipato.** PDFs and reports that leave the app must look professional and on-brand.
5. **It is built for three people who do everything.** There are no role-specific views. Every screen is equally usable by every founder, with a laptop as the main device.

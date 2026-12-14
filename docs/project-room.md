# Project room pilot

Open /scenarios. Change an assumption, review a source, and save a version. Without cloud configuration, saved versions stay in this browser profile in plain text across visits. Use sample data and remove versions after testing. The local version list is shared across sectors. There is no automatic upload when a hosted client is enabled.

## Maps and evidence

Site context is independent of private fixtures. Pressing Load USGS map sends the entered coordinates to The National Map for a centered image and elevation. Changes of layer or zoom request another image. The map width is approximate and the elevation refers to a single point. Check the returned acquisition date and coverage before relying on it. The viewer does not align local models, establish a buildable envelope or determine flood risk.

Find evidence uses an already available browser LanguageModel to select source row numbers, when supported. It never downloads a model or sends project contents to an external AI API. Other browsers use literal matching. The interface displays the selected original records and sources. Check relevance before acting on them.

## Optional cloud pilot

Use a separate development Supabase project with email confirmation enabled. Apply supabase/migrations/202612100001_review_rooms.sql once, then allow the exact /scenarios callback URL on an approved review origin in Auth. Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the preview build or client/.env.local. Use a publishable sb_publishable_ key only. VITE variables are visible in the client. Never place a service key in the browser.

Test with separate owner, reviewer and unrelated accounts. An owner creates a room, selects it, adds a signed-in reviewer's UUID, and saves an immutable version. Reviewers refresh to see changes and may add comments. Revoke membership and check access after refresh. The latest 30 versions appear. Local SQL tests use emulated auth.uid() and roles in PGlite. Run node tests/rooms.test.mjs. Hosted email delivery, session recovery, revocation across open tabs and tenant storage still require live acceptance testing.

The room policies govern only the four new tables. They do not authenticate existing Express routes, protect legacy CRM records or grant access to Willowbrook. Keep the Vercel review protected and use sample records only.

## Pilot intake

At /contact, download a sector-specific agenda. Optionally configure VITE_DEMO_BOOKING_URL with an approved HTTPS scheduling link. VITE_STRIPE_TEST_LINK accepts a Stripe-hosted test Payment Link under https://buy.stripe.com/test_ only. Configure a recurring test price in Stripe for subscription testing. This link does not create entitlements. Before any paid launch, verify signed webhooks, duplicate events, cancellations and failed renewals. No meeting, signup, payment or conversion is recorded by the agenda download.

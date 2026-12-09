# ARRE private staging

## First deployment

Use one Cloud Run service for the compiled web app and Express API. Both use the same origin, so this preserves the current relative API paths and avoids a second hosting bill for staging. Keep the service private using Cloud Run IAM and use the sample dataset. Production customer access and workspace isolation are separate milestones.

Cloud Run scales to zero with minimum instances set to zero. Set a small maximum during testing. Cloud Build, Artifact Registry, logs, network egress, and Supabase may still incur charges. Review regional pricing and funding requirements and set a billing budget with alerts. Alerts do not enforce a spending cap.

After selecting a Google Cloud project, use its authenticated CLI or equivalent console. Decide the region with the data location and pilot users in mind. Confirm billing, IAM, and enabled Cloud Run, Artifact Registry, and Cloud Build services. Create or designate one staging Artifact Registry repository. From this checkout, with a full image path already selected:

```sh
gcloud builds submit --project "$ARRE_CLOUD_PROJECT" --tag "$ARRE_STAGING_IMAGE" .
gcloud run deploy arre-staging \
  --project "$ARRE_CLOUD_PROJECT" \
  --region "$ARRE_CLOUD_REGION" \
  --image "$ARRE_STAGING_IMAGE" \
  --no-allow-unauthenticated \
  --min-instances 0 \
  --max-instances 2 \
  --set-env-vars ARRE_STAGING_DEMO=1
gcloud run services proxy arre-staging \
  --project "$ARRE_CLOUD_PROJECT" \
  --region "$ARRE_CLOUD_REGION"
```

Grant invocation to the intended tester accounts and verify that the service policy contains no public invoker grant. The signed-in CLI proxy provides browser access through IAM. Check a page, `/healthz`, and `/api/stats` through the proxy. Verify that an unauthenticated request is refused and that Willowbrook API routes return 404 through the authenticated proxy.

This image includes only source and build inputs selected by the Docker and Cloud Build allowlists. The Willowbrook fixture, source documents, local demo database and environment files are excluded. The hosted sample database is in memory and resets when an instance is recycled. Multiple instances do not share sample changes.

## Supabase and Vercel

Use a separate Supabase project for staging. ARRE supports standard PostgreSQL through `ARRE_DATABASE_DRIVER=postgres` and a server-side `DATABASE_URL`. Use the appropriate PostgreSQL connection or pooler URL and configure trusted CA roots if required. Keep certificate verification enabled. Store the URL in Secret Manager or the approved deployment secret store. Run the checked-in schema migrations against the dedicated staging database as a separate operation. The hosted sample mode rejects `DATABASE_URL`, so remove that mode before connecting a hosted database.

The driver change does not add customer authentication, scoped authorization, or hosted model storage. Before uploading a Willowbrook derivative, add and verify workspace membership enforcement, private storage and signed access, and negative tests from a second workspace. Keep original private documents out of deploy contexts and hosted sample data.

Use Vercel when the marketing site or frontend needs its own release cadence. Connect the reviewed GitHub branch and verify preview access controls at that time. The current checkout includes local changes that GitHub and Vercel cannot build until they are committed and pushed. The future frontend/API split will need a deliberate authenticated API origin or a compatible proxy.

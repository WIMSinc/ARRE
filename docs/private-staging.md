# ARRE private staging

## Current staging

| Setting | Value |
| --- | --- |
| Google Cloud project | `arre-blast-517222-n6` |
| Cloud Run | `arre-staging`, `us-east1`, authenticated invocation |
| Runtime | `ARRE_STAGING_DEMO=1`, port 8080, 1 GiB memory |
| Scaling | Zero minimum instances and two maximum instances |
| Artifact Registry | `us-east1-docker.pkg.dev/arre-blast-517222-n6/arre-staging/arre` |
| Review branch | `arre/staging-review` |
| Verified Cloud Run revision | `arre-staging-00006-p7x`, sample app from commit `2602de6` |

The protected Vercel review uses the [read-only staging proxy](vercel-cloud-run-review.md). IAM-authorized operators can use the full sample app through Cloud Shell. Hosted sample data is in memory and resets when an instance is recycled. Instances do not share sample changes. The Docker and Cloud Build allowlists exclude the private Willowbrook fixture, source documents, local database, and environment files.

## Deploy a reviewed update

Use an authenticated Google Cloud Shell with deploy access. Project billing and the Cloud Build, Artifact Registry, and Cloud Run APIs must be enabled. Run from a clean checkout of the intended commit. The existing Artifact Registry repository can be reused.

```sh
PROJECT=arre-blast-517222-n6
REGION=us-east1
TAG="$(git rev-parse --short HEAD)"
IMAGE="$REGION-docker.pkg.dev/$PROJECT/arre-staging/arre:$TAG"

gcloud builds submit . --project="$PROJECT" --region=global --tag="$IMAGE" --async
```

Wait for the build's `SUCCESS` status, then use the published immutable image reference (replace the example placeholder with the digest from the build results). Do not rebuild an image that was already published successfully.

```sh
gcloud builds describe BUILD_ID --project="$PROJECT" --region=global \
  --format='yaml(status,statusDetail,results.images)'

gcloud run deploy arre-staging \
  --project="$PROJECT" --region="$REGION" \
  --image="us-east1-docker.pkg.dev/arre-blast-517222-n6/arre-staging/arre@sha256:IMAGE_DIGEST" \
  --memory=1Gi --min-instances=0 --max-instances=2 \
  --no-allow-unauthenticated \
  --set-env-vars=ARRE_STAGING_DEMO=1
```

Cloud Run can scale to zero, while image storage, builds, logging and egress can still incur charges. Set a project budget alert to track development spend. An alert does not cap charges.

## Verify access and troubleshoot

1. Run `gcloud run services proxy arre-staging --project=arre-blast-517222-n6 --region=us-east1 --port=8080` in Cloud Shell. Keep it open and choose **Web Preview → Preview on port 8080**. From a second Cloud Shell terminal, test `curl -fsS http://127.0.0.1:8080/healthz` and `curl -fsS http://127.0.0.1:8080/api/stats`.
2. Verify the direct Cloud Run service denies unauthenticated requests. With authenticated access, the hosted Willowbrook API routes should return 404. Keep public invoker grants off.
3. With an authorized Vercel account, verify `/api/stats` returns sample JSON, and open `/properties` and `/properties/1`. If the frontend loads but sample data fails, read the Vercel runtime logs to distinguish token exchange, identity-token generation, and upstream API issues.

| Symptom | Where to check |
| --- | --- |
| Cloud Build reports missing billing | Confirm the project is linked to a billing account |
| Cloud Build reports missing `serviceusage.services.use` | Ask the project IAM administrator for the required permission, such as Service Usage Consumer, on the ARRE project |
| Cloud Shell disconnects during a build | Look up the existing build ID and status before submitting another build |
| Cloud Run says it did not listen on port 8080 | Read logs for the failed revision. The original 512 MiB revision ran out of memory during startup, and 1 GiB fixed it |
| Direct Cloud Run URL returns 403 | Expected without an authenticated invoker. If the authenticated proxy also gets 403, verify the account has service-level Cloud Run Invoker |

## Future Supabase staging

Use a separate Supabase project for staging. ARRE supports standard PostgreSQL through `ARRE_DATABASE_DRIVER=postgres` and a server-side `DATABASE_URL`. Use the appropriate PostgreSQL connection or pooler URL and configure trusted CA roots if required. Keep certificate verification enabled. Store the URL in Secret Manager or the approved deployment secret store. Run the checked-in schema migrations against the dedicated staging database as a separate operation. The hosted sample mode rejects `DATABASE_URL`, so remove that mode before connecting a hosted database.

The driver change does not add customer authentication, scoped authorization, or hosted model storage. Before uploading a Willowbrook derivative, add and verify workspace membership enforcement, private storage and signed access, and negative tests from a second workspace. Keep original private documents out of deploy contexts and hosted sample data.

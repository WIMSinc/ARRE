# Connect the protected ARRE review to Cloud Run

The Vercel preview proxies a limited set of read-only sample-data endpoints. Writes, asset downloads, and Willowbrook inputs are excluded. Keep Vercel deployment protection enabled for all deployments and keep Cloud Run IAM invocation required. Remove this sample proxy before using the Cloud Run service with real tenant data.

## One-time setup in authenticated Cloud Shell

Use this with the ARRE project selected, as an administrator authorized to configure these specific IAM resources. The Vercel app uses team OIDC and the provider trusts only the signed subjects for `arre-review` preview and production targets. Vercel treats the review branch as its production target inside the protected review project.

```bash
(
  set -e
  PROJECT=arre-blast-517222-n6
  NUMBER=782315468651
  REGION=us-east1
  TEAM=mikesimmons305-7317s-projects
  POOL=arre-vercel-review
  ACCOUNT=arre-vercel-review
  EMAIL="$ACCOUNT@$PROJECT.iam.gserviceaccount.com"
  PROD="owner:$TEAM:project:arre-review:environment:production"
  PREVIEW="owner:$TEAM:project:arre-review:environment:preview"

  gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --project="$PROJECT"

  gcloud iam service-accounts describe "$EMAIL" --project="$PROJECT" >/dev/null 2>&1 ||
    gcloud iam service-accounts create "$ACCOUNT" --project="$PROJECT" --display-name="ARRE Vercel review invoker"

  gcloud iam workload-identity-pools describe "$POOL" --location=global --project="$PROJECT" >/dev/null 2>&1 ||
    gcloud iam workload-identity-pools create "$POOL" --location=global --project="$PROJECT" --display-name="ARRE Vercel review"

  gcloud iam workload-identity-pools providers describe vercel \
    --location=global --workload-identity-pool="$POOL" --project="$PROJECT" >/dev/null 2>&1 ||
    gcloud iam workload-identity-pools providers create-oidc vercel \
      --location=global --workload-identity-pool="$POOL" --project="$PROJECT" \
      --issuer-uri="https://oidc.vercel.com/$TEAM" \
      --allowed-audiences="https://vercel.com/$TEAM" \
      --attribute-mapping="google.subject=assertion.sub" \
      --attribute-condition="assertion.sub == '$PROD' || assertion.sub == '$PREVIEW'"

  for SUBJECT in "$PROD" "$PREVIEW"; do
    gcloud iam service-accounts add-iam-policy-binding "$EMAIL" --project="$PROJECT" \
      --role=roles/iam.workloadIdentityUser \
      --member="principal://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/$POOL/subject/$SUBJECT" \
      --condition=None
  done

  gcloud run services add-iam-policy-binding arre-staging --region="$REGION" --project="$PROJECT" \
    --member="serviceAccount:$EMAIL" --role=roles/run.invoker
)
```

If the pool provider already exists, confirm its issuer, audience, subject mapping and exact attribute condition. Allow several minutes for IAM propagation, then open the protected Vercel deployment and request `/api/stats`. It should return sample JSON. Test Properties and an authenticated deep link. An anonymous request to the Cloud Run root should still be rejected.

The three deployment identifiers are public and have ARRE staging defaults in the proxy. Optional server-side Vercel overrides are `ARRE_REVIEW_API_ORIGIN`, `ARRE_REVIEW_WIF_AUDIENCE`, and `ARRE_REVIEW_INVOKER`. No service-account key or shared password is used.

## Direct browser access

An anonymous browser request to the Cloud Run URL is expected to return Forbidden. In authenticated Cloud Shell, run the Cloud Run services proxy and use Web Preview on port 8080. If the proxy also gets 403, use a second terminal in the same Cloud Shell and run `curl -i http://127.0.0.1:8080/api/stats`. If that returns 403, verify the active account and have the service administrator grant that specific user `roles/run.invoker` on the staging service. The Vercel identity is a separate principal.

# ARRE

ARRE is a commercial real-estate workspace for property and project records, development milestones, and authoring and publishing 3D property scenes. The current collaboration environment uses sample data.

## Team review

- [Protected Vercel review](https://arre-review-qi4lmj7al-mikesimmons305-7317s-projects.vercel.app/properties) opens the verified Properties preview. Sign in with a Vercel account that has access to the `arre-review` project. Use the [Vercel project dashboard](https://vercel.com/mikesimmons305-7317s-projects/arre-review) for newer deployments.
- [Client Portal](https://arre-review-qi4lmj7al-mikesimmons305-7317s-projects.vercel.app/operations) is the starting point for the dashboard, project timeline, CRM, and viewer. Vercel review supports read-only sample-data requests. Use local development or the authenticated Cloud Run proxy to test sample-data changes.
- The protected frontend calls a private Cloud Run service through a server-side proxy. Vercel OIDC and Google Cloud Workload Identity Federation supply short-lived credentials. Cloud Run rejects anonymous requests.

Share this README and the review URL with teammates. A Vercel project administrator manages reviewer access. GitHub access, Vercel review access, and direct Cloud Run invocation are separate permissions.

## Local development

Use Node.js 24 and npm. Clone the current review branch, install the lockfile dependencies, and start the demo.

```sh
git clone --branch arre/staging-review https://github.com/WIMSinc/ARRE.git
cd ARRE
GIT_CONFIG_COUNT=2 \
  GIT_CONFIG_KEY_0=url.https://github.com/.insteadOf \
  GIT_CONFIG_VALUE_0=ssh://git@github.com/ \
  GIT_CONFIG_KEY_1=url.https://github.com/.insteadOf \
  GIT_CONFIG_VALUE_1=git@github.com: \
  npm ci
npm run preview
```

Open `http://localhost:3000`. The command-scoped Git settings let npm fetch the pinned A-Frame dependency over HTTPS. Local demo mode creates the sample PGlite database in the ignored `.arre-preview/` directory and retains it across restarts. It needs no cloud credentials.

```sh
npm run build
npm run check
```

The build compiles Vite and Express. Run `npm run check` and `node tests/review.test.mjs` to verify types and site review calculations. Use a feature branch for new changes and review the deployment and affected routes before merging. **Do not commit** local environment files, tokens, database files, private source documents, or Willowbrook model and plan files.

## Where to go next

| Task | Guide |
| --- | --- |
| Rebuild, deploy, verify, or troubleshoot Cloud Run | [Private staging runbook](docs/private-staging.md) |
| Review Vercel routing, sign-in protection, and service identity | [Vercel–Cloud Run integration](docs/vercel-cloud-run-review.md) |
| Stage an authorized Willowbrook fixture for local development | [Willowbrook demo](docs/willowbrook-demo.md) |
| Apply the approved web branding | [Brand standards](docs/brand-standards.md) |
| Review the public demo and release criteria | [Prelaunch review](docs/launch-review.md) |

The frontend lives in `client/`, the Express API in `server/`, shared contracts in `shared/`, schema migrations in `migrations/`, and the Vercel function in `api/`. Deployment allowlists keep private local fixtures out of Cloud Build and Docker.

## Scenario reviews

In this feature branch, use `/scenarios` to compare assumptions in mixed use, commercial, industrial, city planning, mining, infrastructure, multifamily and insurance studies. For example, `/scenarios?sector=infrastructure` opens the corridor study. Settings are illustrative. Unsaved edits are scoped to the mounted page. See [Project room pilot](docs/project-room.md) for saved versions, permissions, opt-in maps and booking configuration. CSV includes figures and checklist state. Print includes notes. A URL selects a template and never transmits edited figures. Use only sample data in staging.

The private `/demos/willowbrook` workflow supports lot-level review files and optional parcel snapshots. See the [fixture and review instructions](docs/willowbrook-demo.md).

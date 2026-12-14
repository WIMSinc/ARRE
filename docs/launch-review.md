# ARRE prelaunch review

## Recommended first sale

Offer a facilitated site review to a mixed-use or multifamily developer preparing for a planning or investment meeting. Deliver two alternatives, a web model, a dated brief and a short list of unresolved questions. Ask the sponsor which decision changed and whether they would pay for the next revision. Invite a planner and an investor to test the same brief independently.

## What changed in the first visit

1. The earlier homepage led with a sales claim and called three portfolio APIs. Its primary action opened a directory. The new homepage opens a fictional project directly and loads the rest of the workspace on navigation. The existing homepage and sample records remain at /portfolio. This separation does not enforce authorization.
2. In Harbor Square, select a building, switch plans and inspect the geometry. The five additional residential floors add 36,400 ft². Removing two office floors subtracts 15,792 ft². Gross floor area changes from 187,384 to 207,992 ft². These figures describe simple envelope areas. No unit counts, returns or regulatory conclusions follow from them.
3. Choose Offices and print the brief. Confirm the active view, plan, both sets of floor counts and the parking question. Use the equivalent building controls below the model with a keyboard. Without WebGL the comparison and text brief remain available. Rotation is pointer-based. Test touch gestures on actual phones and tablets and check screen reader navigation before release.

## Release sequence

| Stage | Work | Exit test |
| --- | --- | --- |
| Public demo | Keep review protection on. Publish only approved sample content on a separate public surface with no workspace API proxy. Remove internal navigation from that build or point it to an authenticated portal. Supply a monitored booking destination, approved legal text and contact details. | An anonymous visitor can run the demo and request a review. Direct workspace URLs, records and draft assets remain inaccessible. Verify delivery with a test lead, keyboard navigation, mobile Safari and a low-power device. |
| First private pilot | Verify rights for one project. Version the baseline and proposal, link a dated official parcel and one zoning or permit record to each decision, record units, coordinate reference system and uncertainty. Keep Willowbrook private until explicit release and independent alignment checks. | A reviewer can retrace each figure, distinguish inferred geometry and open the exact revision after a change. |
| Customer accounts | Replace demo identities and sample storage with verified sign-in, organization membership, persistent PostgreSQL and private file storage. Enforce access on every server request. Resolve the type-check backlog, test backups, monitor errors and rehearse rollback. | Two unrelated organizations cannot access one another's records, files or printed links. Restore a revision from backup. |
| Paid rollout | Validate assisted pricing with paying design partners, then test Stripe checkout, entitlements, renewals and cancellation. | Replaying a billing event never creates duplicate access. A failed renewal follows an agreed grace policy. |
| Expansion | Add terrain and imagery after georeferencing. Evaluate Cesium against the same site. Use versioned scene data for tablet and Quest experiments. Run insurance and extraction pilots separately. | Each new layer answers a documented buyer question and has approved usage rights, an owner, freshness rules and a cost estimate. |

## Pilot measurement

Instrument demo start, plan change, brief print request and confirmed meeting separately after privacy review. A print request cannot prove that a PDF was saved. Avoid storing private scene details in analytics. Track qualified meetings per demo visitor, paid reviews per meeting and time to deliver a revision. Prioritize repeat paid reviews over adding connectors.

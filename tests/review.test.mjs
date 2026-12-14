import { test } from "node:test";
import assert from "node:assert/strict";
import { sectors } from "../client/src/features/scenarios/sectors.ts";
import {
  parseLots,
  compactLots,
} from "../client/src/features/digital-twin/phase.ts";
import { validateSnapshot } from "../shared/parcels.ts";

test("all sample outcomes use the stated units", () => {
  const expected = {
    "mixed-use": [72000, 63000],
    commercial: [100000, 127500],
    industrial: [208000, 261800],
    planning: [62.23, 78.41],
    mining: [256, 210],
    infrastructure: [77.58, 65.45],
    residential: [9.6, 12],
    insurance: [180, 120],
  };
  assert.equal(sectors.length, Object.keys(expected).length);
  for (const s of sectors) {
    assert.deepEqual(
      [1, 2].map((i) =>
        Number(s.calculate(s.inputs.map((x) => x[i])).toFixed(2)),
      ),
      expected[s.id],
      s.id,
    );
  }
});
test("phase selections deduplicate and validate the inventory", () => {
  const ids = new Set([1, 2, 3, 4, 7]);
  const parsed = parseLots("7, 1-3, 2, 3", ids);
  assert.equal(parsed.size, 4);
  assert.equal(compactLots(parsed), "1-3, 7");
  assert.deepEqual(parseLots(compactLots(parsed), ids), parsed);
  for (const invalid of ["4-1", "5", "1-7", "2.5", "1,", "1-9999999"])
    assert.equal(parseLots(invalid, ids), null);
});
test("private parcel adapter rejects partial, duplicate and wrong-CRS responses and strips other fields", () => {
  const feature = {
    attributes: {
      parno: "test",
      altparno: "12",
      cntyname: "Gaston",
      gisacres: 2,
      transfdate: 123,
      revisedate: null,
      ownname: "excluded",
    },
    geometry: {
      rings: [
        [
          [0, 0],
          [1, 1],
          [2, 0],
          [0, 0],
        ],
      ],
    },
  };
  const data = { spatialReference: { wkid: 32119 }, features: [feature] };
  assert(!("ownname" in validateSnapshot(data, "12").features[0].attributes));
  assert.throws(() => validateSnapshot(data, "12,13"));
  assert.throws(() =>
    validateSnapshot({ ...data, features: [feature, feature] }, "12,13"),
  );
  assert.throws(() =>
    validateSnapshot({ ...data, spatialReference: { wkid: 4326 } }, "12"),
  );
});

import { reviewFile } from "../client/src/features/digital-twin/review-file.ts";
test("review file is bound to a project revision, lot inventory and valid IDs", () => {
  const schema = reviewFile("Sample", "v1", new Set([1, 2]));
  const file = {
    format: "arre-review-v1",
    project: "Sample",
    revision: "v1",
    inventory: "1-2",
    phase: "2",
    notes: "Review",
    comments: [{ lot: 1, body: "Example" }],
  };
  assert.deepEqual(schema.parse(file), file);
  for (const mismatch of [
    { project: "Other" },
    { revision: "v2" },
    { phase: "3" },
    { comments: [{ lot: 3, body: "invalid" }] },
  ])
    assert.equal(schema.safeParse({ ...file, ...mismatch }).success, false);
});

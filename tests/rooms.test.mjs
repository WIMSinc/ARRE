import { PGlite } from "@electric-sql/pglite";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
test("room visibility, immutable snapshots, reviewer comments and revocation", async () => {
  const db = new PGlite();
  try {
    const users = [1, 2, 3].map(
      (n) => "00000000-0000-4000-8000-00000000000" + n,
    );
    await db.exec(`create role authenticated;create role anon;create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;
 grant usage on schema auth to authenticated;
 insert into auth.users values ${users.map((u) => "('" + u + "')")};`);
    await db.exec(
      await fs.readFile(
        "supabase/migrations/202612100001_review_rooms.sql",
        "utf8",
      ),
    );
    const as = (i) =>
      db.exec("set role authenticated;set test.uid='" + users[i] + "'");
    const rows = async (sql) => (await db.query(sql)).rows;
    await as(0);
    const [{ id: room }] = await rows(
      "insert into arre_rooms(name) values('District') returning id",
    );
    const [{ id: version }] = await rows(
      "insert into arre_versions(room_id,brief) values('" +
        room +
        "','Study') returning id",
    );
    await db.exec(
      "insert into arre_reviewers values('" + room + "','" + users[1] + "')",
    );
    await as(1);
    assert.equal((await rows("select * from arre_versions")).length, 1);
    await db.exec(
      "insert into arre_comments(version_id,body) values('" +
        version +
        "','Review')",
    );
    await assert.rejects(
      db.exec(
        "insert into arre_versions(room_id,brief) values('" +
          room +
          "','Other')",
      ),
    );
    await assert.rejects(db.exec("update arre_versions set brief='New'"));
    await as(2);
    for (const t of ["rooms", "versions", "reviewers", "comments"])
      assert.equal((await rows("select * from arre_" + t)).length, 0);
    await assert.rejects(
      db.exec(
        "insert into arre_comments(version_id,body) values('" +
          version +
          "','Other')",
      ),
    );
    await as(0);
    assert.equal((await rows("select * from arre_comments")).length, 1);
    await db.exec("delete from arre_reviewers");
    await as(1);
    assert.equal((await rows("select * from arre_versions")).length, 0);
    await db.exec("set role anon");
    await assert.rejects(rows("select * from arre_rooms"));
  } finally {
    await db.close();
  }
});

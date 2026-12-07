// Isolated PostgreSQL regression tests. No connection to the configured Supabase.
// Install the test runtime without changing project dependencies:
// npm install --prefix node_modules/.vyqora-test-db --no-save --package-lock=false @electric-sql/pglite@0.3.16
// Then: node --test scripts/test-order-access.mjs
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"

const { PGlite } =
  await import("../node_modules/.vyqora-test-db/node_modules/@electric-sql/pglite/dist/index.js")

test("checkout, order RLS, fulfillment, and consumer deletion", async () => {
  const db = new PGlite()
  const ids = {
    consumer: "10000000-0000-4000-8000-000000000001",
    stranger: "10000000-0000-4000-8000-000000000002",
    sellerA: "10000000-0000-4000-8000-000000000003",
    sellerB: "10000000-0000-4000-8000-000000000004",
    sellerC: "10000000-0000-4000-8000-000000000005",
    admin: "10000000-0000-4000-8000-000000000006",
  }
  const productA = "20000000-0000-4000-8000-000000000001"
  const productB = "20000000-0000-4000-8000-000000000002"

  async function login(id, role = "authenticated") {
    await db.exec("reset role")
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [
      id,
    ])
    await db.exec(`set role ${role}`)
  }
  async function count(table, where = "true") {
    const result = await db.query(
      `select count(*)::int as count from ${table} where ${where}`
    )
    return result.rows[0].count
  }
  try {
    // Mock only Supabase Auth's user table and identity function. All public
    // tables, RLS policies, triggers, and checkout logic use the real migrations.
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create table auth.users (
        id uuid primary key, email text,
        raw_user_meta_data jsonb not null default '{}'::jsonb
      );
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
      $$;
      grant usage on schema auth to anon, authenticated, service_role;
    `)
    for (const migration of [
      "001_initial_schema.sql",
      "002_grants_and_fk.sql",
      "003_order_visibility_and_consumer_deletion.sql",
    ]) {
      const sql = await readFile(
        new URL(`../supabase/migrations/${migration}`, import.meta.url),
        "utf8"
      )
      // PGlite already supplies gen_random_uuid; no pgcrypto extension is needed.
      await db.exec(
        sql.replace('create extension if not exists "pgcrypto";', "")
      )
    }
    for (const [name, id] of Object.entries(ids)) {
      await db.query(
        "insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)",
        [
          id,
          `${name}@example.test`,
          JSON.stringify({
            role: name.startsWith("seller") ? "seller" : "consumer",
            name,
          }),
        ]
      )
    }
    await db.query("update public.profiles set role = 'admin' where id = $1", [
      ids.admin,
    ])
    await db.query(
      "insert into public.products (id, seller_id, name, price, stock) values ($1, $2, 'Band', 10, 5), ($3, $4, 'Mat', 20, 5)",
      [productA, ids.sellerA, productB, ids.sellerB]
    )

    // Start with a legacy category shared by two shops, then verify backfill.
    const legacyCategory = (
      await db.query(
        "insert into public.categories (name, slug) values ('Equipment', 'equipment') returning id"
      )
    ).rows[0].id
    await db.query("update public.products set category_id = $1", [
      legacyCategory,
    ])
    await db.exec(
      await readFile(
        new URL(
          "../supabase/migrations/004_seller_categories.sql",
          import.meta.url
        ),
        "utf8"
      )
    )
    const assigned = (
      await db.query(
        "select p.seller_id, c.seller_id as category_owner, c.slug from public.products p join public.categories c on c.id = p.category_id"
      )
    ).rows
    assert.equal(assigned.length, 2)
    for (const row of assigned) {
      assert.equal(row.seller_id, row.category_owner)
      assert.equal(row.slug, "equipment")
    }
    await login(ids.sellerA)
    const ownCategory = (
      await db.query(
        "insert into public.categories (seller_id, name, slug) values ($1, 'Recovery', 'recovery') returning id",
        [ids.sellerA]
      )
    ).rows[0].id
    await db.query(
      "update public.categories set name = 'Recovery tools' where id = $1",
      [ownCategory]
    )
    await login(ids.sellerB)
    await db.query(
      "insert into public.categories (seller_id, name, slug) values ($1, 'Recovery', 'recovery')",
      [ids.sellerB]
    )
    assert.equal(
      (
        await db.query(
          "update public.categories set name = 'Stolen' where id = $1 returning id",
          [ownCategory]
        )
      ).rows.length,
      0
    )
    assert.equal(
      (
        await db.query(
          "delete from public.categories where id = $1 returning id",
          [ownCategory]
        )
      ).rows.length,
      0
    )
    await assert.rejects(
      db.query(
        "insert into public.categories (seller_id, name, slug) values ($1, 'Foreign', 'foreign')",
        [ids.sellerA]
      ),
      /row-level security/
    )
    await assert.rejects(
      db.query("update public.products set category_id = $1 where id = $2", [
        ownCategory,
        productB,
      ]),
      /belonging to this shop/
    )
    await login(ids.consumer)
    await assert.rejects(
      db.query(
        "insert into public.categories (name, slug) values ('Forbidden', 'forbidden')"
      ),
      /row-level security/
    )
    await login(ids.sellerA)
    await db.query(
      "update public.products set category_id = $1 where id = $2",
      [ownCategory, productA]
    )
    await db.query("delete from public.categories where id = $1", [ownCategory])
    assert.equal(
      (
        await db.query(
          "select category_id from public.products where id = $1",
          [productA]
        )
      ).rows[0].category_id,
      null,
      "deleting a category preserves its products"
    )
    assert.equal(await count("public.products"), 2)

    // Storage API tables/helpers are fixtures; apply the real bucket policies.
    await db.exec("reset role")
    await db.exec(`
      create schema storage;
      create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
      create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid references auth.users(id));
      alter table storage.objects enable row level security;
      create function storage.foldername(text) returns text[] language sql immutable as $$ select string_to_array(regexp_replace($1, '/[^/]*$', ''), '/'); $$;
      grant usage on schema storage to anon, authenticated;
      grant select, insert, delete on storage.objects to authenticated;
    `)
    await db.exec(
      await readFile(
        new URL(
          "../supabase/migrations/005_image_storage.sql",
          import.meta.url
        ),
        "utf8"
      )
    )
    assert.equal(
      (
        await db.query(
          "select file_size_limit from storage.buckets where id = 'marketplace-images'"
        )
      ).rows[0].file_size_limit,
      5242880
    )
    await login(ids.consumer)
    await db.query(
      "insert into storage.objects (bucket_id, name, owner) values ('marketplace-images', $1, $2)",
      [`${ids.consumer}/avatar.png`, ids.consumer]
    )
    await assert.rejects(
      db.query(
        "insert into storage.objects (bucket_id, name, owner) values ('marketplace-images', $1, $2)",
        [`${ids.sellerA}/foreign.png`, ids.consumer]
      ),
      /row-level security/
    )
    await login(ids.sellerA)
    assert.equal(await count("storage.objects"), 0)
    assert.equal(
      (await db.query("delete from storage.objects returning id")).rows.length,
      0
    )
    await login(ids.consumer)
    assert.equal(await count("storage.objects"), 1)
    await db.query("delete from storage.objects")

    await login(ids.consumer)
    await db.query(
      "insert into public.cart_items (consumer_id, product_id, quantity) values ($1, $2, 2), ($1, $3, 1)",
      [ids.consumer, productA, productB]
    )
    const checkout = await db.query(
      "select public.place_consumer_order('Test address', 'Test notes') as id"
    )
    const orderId = checkout.rows[0].id
    assert.equal(await count("public.orders"), 1)
    assert.equal(await count("public.order_items"), 2)
    assert.equal(await count("public.cart_items"), 0)
    const order = await db.query(
      "select total_amount from public.orders where id = $1",
      [orderId]
    )
    assert.equal(Number(order.rows[0].total_amount), 40)
    // Exercise the same parent/child join that the history pages request.
    assert.equal(
      (
        await db.query(
          "select oi.id from public.orders o join public.order_items oi on oi.order_id = o.id"
        )
      ).rows.length,
      2
    )

    for (const seller of [ids.sellerA, ids.sellerB]) {
      await login(seller)
      assert.equal(await count("public.orders"), 1)
      assert.equal(await count("public.order_items"), 1)
      assert.equal(
        (
          await db.query(
            "select o.shipping_address from public.order_items oi join public.orders o on o.id = oi.order_id"
          )
        ).rows[0].shipping_address,
        "Test address"
      )
      assert.equal(
        await count("public.order_items", `seller_id <> '${seller}'`),
        0
      )
      await assert.rejects(
        db.query("select public.delete_consumer_account()"),
        /Active consumer account required/
      )
    }
    await login(ids.sellerA)
    assert.equal(
      (
        await db.query(
          "update public.order_items set item_status = 'Shipped' where seller_id = $1 returning id",
          [ids.sellerB]
        )
      ).rows.length,
      0
    )
    await db.query(
      "update public.order_items set item_status = 'Processing' where seller_id = $1",
      [ids.sellerA]
    )
    await login(ids.consumer)
    assert.equal(
      (await db.query("select status from public.orders")).rows[0].status,
      "Processing"
    )

    for (const stranger of [ids.stranger, ids.sellerC]) {
      await login(stranger)
      assert.equal(await count("public.orders"), 0)
      assert.equal(await count("public.order_items"), 0)
    }
    await login(ids.admin)
    assert.equal(await count("public.orders"), 1)
    assert.equal(await count("public.order_items"), 2)
    await assert.rejects(
      db.query("select public.delete_consumer_account()"),
      /Active consumer account required/
    )

    await login("", "anon")
    await assert.rejects(
      db.query("select public.delete_consumer_account()"),
      /permission denied/
    )
    await login("")
    await assert.rejects(
      db.query("select public.delete_consumer_account()"),
      /Authentication required/
    )

    await db.exec("reset role")
    await db.query(
      "update public.profiles set status = 'suspended' where id = $1",
      [ids.consumer]
    )
    await login(ids.consumer)
    await assert.rejects(
      db.query("select public.delete_consumer_account()"),
      /Active consumer account required/
    )
    await db.exec("reset role")
    await db.query(
      "update public.profiles set status = 'active' where id = $1",
      [ids.consumer]
    )

    await login(ids.consumer)
    await db.query(
      "insert into public.tracker_entries (user_id, entry_type, label) values ($1, 'water', 'Test')",
      [ids.consumer]
    )
    await db.query(
      "insert into public.fitness_goals (user_id, title, category, target_value, unit) values ($1, 'Test', 'Workout', 1, 'session')",
      [ids.consumer]
    )
    await db.query(
      "insert into public.reports (reporter_id, target_type, subject, details) values ($1, 'support', 'Test', 'Delete my report')",
      [ids.consumer]
    )
    await db.query("select public.delete_consumer_account()")
    await db.exec("reset role")
    assert.equal(await count("auth.users", `id = '${ids.consumer}'`), 0)
    assert.equal(await count("public.profiles", `id = '${ids.consumer}'`), 0)
    for (const table of [
      "orders",
      "order_items",
      "tracker_entries",
      "fitness_goals",
      "reports",
    ]) {
      assert.equal(
        await count(`public.${table}`),
        0,
        `${table} removed with account`
      )
    }
    assert.equal(await count("auth.users"), 5, "other accounts are preserved")
    assert.equal(
      await count("public.products"),
      2,
      "seller products are preserved"
    )
    await login(ids.sellerA)
    assert.equal(await count("public.orders"), 0)
    assert.equal(await count("public.order_items"), 0)
  } finally {
    await db.close()
  }
})

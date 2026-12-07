// Isolated PostgreSQL and mocked Storage API; never uses configured Supabase.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { test } from "node:test"
import ts from "typescript"
import { PGlite } from "../node_modules/.vyqora-test-db/node_modules/@electric-sql/pglite/dist/index.js"

function loadModule(path, mocks) {
  const require = createRequire(import.meta.url)
  const { outputText } = ts.transpileModule(
    readFileSync(new URL(path, import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } }
  )
  const mod = { exports: {} }
  new Function("exports", "require", "module", outputText)(
    mod.exports,
    (id) => mocks[id] ?? require(id),
    mod
  )
  return mod.exports
}

test("server action validates before cleanup and reports partial failures", async () => {
  const admin = "10000000-0000-4000-8000-000000000001"
  const target = "10000000-0000-4000-8000-000000000002"
  for (const scenario of [
    "success",
    "admin",
    "missing",
    "cleanup",
    "rpc",
    "unauthorized",
  ]) {
    const calls = []
    const { deleteAccountAction } = loadModule("../app/actions/admin.ts", {
      "next/cache": { revalidatePath: (path) => calls.push(`refresh:${path}`) },
      "@/lib/auth": {
        requireRole: async (roles) => {
          assert.deepEqual(roles, ["admin"])
          if (scenario === "unauthorized") throw new Error("redirect")
          return { userId: admin }
        },
      },
      "@/lib/phone": { indianPhoneSchema: {} },
      "@/lib/supabase/images": {},
      "@/lib/supabase/account-files": {
        removeAccountFiles: async (_client, id) => {
          assert.equal(id, target)
          calls.push("cleanup")
          if (scenario === "cleanup") throw new Error("Storage failed")
        },
      },
      "@/lib/supabase/server": {
        createSupabaseServerClient: async () => ({
          from: () => ({
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data:
                    scenario === "missing"
                      ? null
                      : { role: scenario === "admin" ? "admin" : "seller" },
                }),
              }),
            }),
          }),
          rpc: async (name, args) => {
            assert.equal(name, "admin_delete_account")
            assert.deepEqual(args, {
              p_user_id: target,
              p_confirmation: "DELETE",
            })
            calls.push("rpc")
            return {
              error: scenario === "rpc" ? new Error("Database failed") : null,
            }
          },
        }),
      },
    })
    if (scenario === "unauthorized") {
      await assert.rejects(deleteAccountAction(target, "DELETE"), /redirect/)
      assert.deepEqual(calls, [])
      continue
    }
    assert.ok((await deleteAccountAction("invalid", "DELETE")).error)
    assert.ok((await deleteAccountAction(admin, "DELETE")).error)
    assert.ok((await deleteAccountAction(target, "delete")).error)
    assert.deepEqual(calls, [])
    const result = await deleteAccountAction(target, "DELETE")
    if (scenario === "success") {
      assert.equal(result.success, true)
      assert.deepEqual(calls, ["cleanup", "rpc", "refresh:/"])
    } else if (["admin", "missing"].includes(scenario)) {
      assert.ok(result.error)
      assert.deepEqual(calls, [])
    } else {
      assert.match(result.error, /Some files may already have been removed/)
      assert.deepEqual(
        calls,
        scenario === "cleanup" ? ["cleanup"] : ["cleanup", "rpc"]
      )
    }
  }
})

test("Storage cleanup covers pagination, nested documents, and failures", async () => {
  const { removeAccountFiles } = loadModule(
    "../lib/supabase/account-files.ts",
    {
      "@/lib/image-upload": { IMAGE_BUCKET: "marketplace-images" },
      "@/lib/seller-verification": {
        DOCUMENT_BUCKET: "seller-verification-documents",
      },
    }
  )
  for (const failure of [null, "list", "remove", "partial"]) {
    const removed = []
    const client = {
      storage: {
        from(bucket) {
          return {
            async list(folder, { offset, limit }) {
              if (failure === "list") return { error: new Error("unavailable") }
              assert.ok(folder === "user" || folder === "user/application")
              const entries =
                bucket === "marketplace-images"
                  ? Array.from({ length: 205 }, (_, i) => ({
                      name: `${i}.png`,
                      id: `${i}`,
                    }))
                  : folder === "user"
                    ? [{ name: "application", id: null }]
                    : [{ name: "proof.pdf", id: "document" }]
              return { data: entries.slice(offset, offset + limit) }
            },
            async remove(paths) {
              assert.ok(paths.length <= 100)
              if (failure === "remove")
                return { error: new Error("unavailable") }
              removed.push(...paths.map((path) => `${bucket}/${path}`))
              return {
                data:
                  failure === "partial" ? [] : paths.map((name) => ({ name })),
              }
            },
          }
        },
      },
    }
    if (failure) await assert.rejects(removeAccountFiles(client, "user"))
    else {
      await removeAccountFiles(client, "user")
      assert.equal(new Set(removed).size, 206)
      assert.ok(
        removed.includes(
          "seller-verification-documents/user/application/proof.pdf"
        )
      )
    }
  }
})

test("admin deletion enforces authorization, Storage policy, cascades, and atomic audit", async () => {
  const db = new PGlite()
  const ids = Array.from(
    { length: 6 },
    (_, i) => `10000000-0000-4000-8000-00000000000${i + 1}`
  )
  const [admin, consumer, seller, otherSeller, otherAdmin, stranger] = ids
  async function login(id, role = "authenticated") {
    await db.exec("reset role")
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [
      id,
    ])
    await db.exec(`set role ${role}`)
  }
  async function count(table, where = "true") {
    return (
      await db.query(`select count(*)::int as n from ${table} where ${where}`)
    ).rows[0].n
  }
  const remove = (id, confirmation = "DELETE") =>
    db.query("select public.admin_delete_account($1, $2)", [id, confirmation])
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth;
      create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb not null default '{}'::jsonb);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to anon,authenticated,service_role;
      create schema storage;
      create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner uuid,metadata jsonb default '{}'::jsonb);
      create function storage.foldername(text) returns text[] language sql immutable as $$ select string_to_array(regexp_replace($1,'/[^/]*$',''),'/') $$;
      alter table storage.objects enable row level security;
      grant usage on schema storage to authenticated,anon;
      grant select,insert,update,delete on storage.objects to authenticated;
    `)
    for (const migration of [
      "001_initial_schema.sql",
      "002_grants_and_fk.sql",
      "003_order_visibility_and_consumer_deletion.sql",
      "004_seller_categories.sql",
      "005_image_storage.sql",
      "006_seller_verification.sql",
      "007_admin_account_deletion.sql",
    ]) {
      await db.exec(
        readFileSync(
          new URL(`../supabase/migrations/${migration}`, import.meta.url),
          "utf8"
        ).replace('create extension if not exists "pgcrypto";', "")
      )
    }
    for (const id of ids) {
      await db.query(
        "insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)",
        [
          id,
          `${id}@example.test`,
          JSON.stringify({
            role: [seller, otherSeller].includes(id) ? "seller" : "consumer",
            name: "Test User",
          }),
        ]
      )
    }
    await db.query(
      "update public.profiles set role = 'admin' where id in ($1,$2)",
      [admin, otherAdmin]
    )
    await db.query(
      "update public.seller_profiles set shop_status = 'active' where user_id in ($1,$2)",
      [seller, otherSeller]
    )
    await db.query(
      "update public.seller_verifications set status = 'verified' where seller_id in ($1,$2)",
      [seller, otherSeller]
    )
    const product = (
      await db.query(
        "insert into public.products(seller_id,name,price,stock) values($1,'Band',10,5) returning id",
        [seller]
      )
    ).rows[0].id
    const order = (
      await db.query(
        "insert into public.orders(consumer_id,total_amount) values($1,30) returning id",
        [consumer]
      )
    ).rows[0].id
    await db.query(
      "insert into public.order_items(order_id,product_id,seller_id,product_name,unit_price,quantity) values($1,$2,$3,'Band',10,1),($1,null,$4,'Mat',20,1)",
      [order, product, seller, otherSeller]
    )
    await db.query(
      "insert into public.categories(name,slug,seller_id) values('Bands','bands',$1)",
      [seller]
    )
    const app = (
      await db.query(
        "insert into public.seller_verification_applications(seller_id,revision) values($1,1) returning id",
        [seller]
      )
    ).rows[0].id
    await db.query(
      "insert into public.seller_verification_documents(application_id,kind,storage_path,filename,mime_type,size_bytes) values($1,'pan',$2,'proof.pdf','application/pdf',100)",
      [app, `${seller}/${app}/proof.pdf`]
    )
    await db.query(
      "insert into public.reports(reporter_id,subject) values($1,'Help')",
      [consumer]
    )
    for (const [bucket, path] of [
      ["marketplace-images", `${seller}/photo.png`],
      ["seller-verification-documents", `${seller}/${app}/proof.pdf`],
      ["marketplace-images", `${stranger}/photo.png`],
      ["marketplace-images", `${otherAdmin}/photo.png`],
    ])
      await db.query(
        "insert into storage.objects(bucket_id,name) values($1,$2)",
        [bucket, path]
      )

    await login("", "anon")
    await assert.rejects(remove(consumer), /permission denied/)
    await login(consumer)
    await assert.rejects(remove(stranger), /Active administrator required/)
    assert.equal(await count("storage.objects", `name like '${seller}/%'`), 0)
    await login(admin)
    await db.exec("reset role")
    await db.query(
      "update public.profiles set status = 'suspended' where id = $1",
      [admin]
    )
    await login(admin)
    await assert.rejects(remove(consumer), /Active administrator required/)
    assert.equal(await count("storage.objects"), 0)
    await db.exec("reset role")
    await db.query(
      "update public.profiles set status = 'active' where id = $1",
      [admin]
    )
    await login(admin)
    await assert.rejects(
      remove(admin),
      /Administrator accounts cannot be deleted/
    )
    await assert.rejects(
      remove(otherAdmin),
      /Administrator accounts cannot be deleted/
    )
    await assert.rejects(remove(consumer, "delete"), /Type DELETE/)
    assert.equal(
      await count("storage.objects", `name like '${otherAdmin}/%'`),
      0
    )
    assert.equal(await count("storage.objects", `name like '${seller}/%'`), 2)
    await assert.rejects(remove(seller), /Remove account files/)
    await db.query("delete from storage.objects where name like $1", [
      `${seller}/%`,
    ])
    await remove(seller)
    await assert.rejects(remove(seller), /Account no longer exists/)
    assert.equal(await count("public.profiles", `id = '${seller}'`), 0)
    for (const table of [
      "products",
      "categories",
      "seller_verification_applications",
      "seller_verification_documents",
    ])
      assert.equal(await count(`public.${table}`), 0, table)
    assert.equal(
      await count("public.seller_profiles", `user_id = '${seller}'`),
      0
    )
    assert.equal(
      await count("public.seller_profiles", `user_id = '${otherSeller}'`),
      1
    )
    assert.equal(await count("public.orders"), 1)
    assert.equal(await count("public.order_items"), 1)
    assert.equal(
      await count("public.order_items", `seller_id = '${otherSeller}'`),
      1
    )
    assert.equal(await count("storage.objects", `name like '${stranger}/%'`), 1)

    // An audit failure must roll back the Auth/profile deletion too.
    await db.exec("reset role")
    await db.exec(
      "alter table public.admin_activity_logs add constraint reject_consumer_delete check (metadata->>'role' is distinct from 'consumer')"
    )
    await login(admin)
    await assert.rejects(remove(consumer), /reject_consumer_delete/)
    assert.equal(await count("public.profiles", `id = '${consumer}'`), 1)
    await db.exec("reset role")
    await db.exec(
      "alter table public.admin_activity_logs drop constraint reject_consumer_delete"
    )
    await db.query(
      "update public.profiles set status = 'suspended' where id = $1",
      [consumer]
    )
    await login(admin)
    await remove(consumer)
    assert.equal(await count("public.orders"), 0)
    assert.equal(await count("public.order_items"), 0)
    assert.equal(await count("public.reports", "reporter_id is null"), 1)
    assert.equal(
      await count("public.admin_activity_logs", "action = 'account_deleted'"),
      2
    )
    await db.exec("reset role")
    assert.equal(
      await count("auth.users", `id in ('${consumer}','${seller}')`),
      0
    )
    assert.equal(await count("auth.users"), 4)
  } finally {
    await db.close()
  }
})

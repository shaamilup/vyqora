// Runs against isolated PostgreSQL, never the configured Supabase project.
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"
import { createRequire } from "node:module"
import ts from "typescript"
import { PGlite } from "../node_modules/.vyqora-test-db/node_modules/@electric-sql/pglite/dist/index.js"
import {
  validateVerificationDocument,
  verificationDraftSchema,
  emptyVerificationDetails,
  verificationPath,
} from "../lib/seller-verification.ts"

test("seller routes fail closed for every unverified state", async () => {
  let status = "not_started"
  let unavailable = false
  const require = createRequire(import.meta.url)
  const source = await readFile(
    new URL("../lib/auth.ts", import.meta.url),
    "utf8"
  )
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText
  const loadedModule = { exports: {} }
  const mocks = {
    "next/navigation": {
      redirect: (path) => {
        throw new Error(`redirect:${path}`)
      },
    },
    "@/lib/seller-verification": { verificationPath },
    "@/lib/format": { formatCurrency: () => "" },
    "@/lib/supabase/server": {
      createSupabaseServerClient: async () => ({
        auth: { getUser: async () => ({ data: { user: { id: "seller" } } }) },
        from: (table) => {
          const query = {
            select: () => query,
            eq: () => query,
            single: async () => ({
              data: {
                id: "seller",
                name: "Seller",
                role: "seller",
                status: "active",
              },
            }),
            maybeSingle: async () =>
              table === "seller_profiles"
                ? { data: { user_id: "seller" } }
                : unavailable
                  ? { data: null, error: new Error("Missing migration") }
                  : { data: { status } },
          }
          return query
        },
      }),
    },
  }
  new Function("exports", "require", "module", output)(
    loadedModule.exports,
    (id) => mocks[id] ?? require(id),
    loadedModule
  )
  for (const value of ["not_started", "pending", "rejected"]) {
    status = value
    await assert.rejects(
      loadedModule.exports.requireVerifiedSeller(),
      new RegExp(`redirect:${verificationPath(value)}`)
    )
  }
  status = "verified"
  assert.equal(
    (await loadedModule.exports.requireVerifiedSeller()).verificationStatus,
    "verified"
  )
  unavailable = true
  await assert.rejects(
    loadedModule.exports.requireVerifiedSeller(),
    /redirect:\/seller\/verification$/
  )
})

test("verification routing and upload validation", async () => {
  assert.equal(verificationPath("not_started"), "/seller/verification")
  assert.equal(verificationPath("pending"), "/seller/verification/pending")
  assert.equal(verificationPath("rejected"), "/seller/verification/rejected")
  assert.equal(verificationPath("verified"), "/seller")
  assert.equal(
    verificationDraftSchema.parse({
      ...emptyVerificationDetails,
      pan: "abcde1234f",
    }).pan,
    "ABCDE1234F"
  )
  assert.equal(
    await validateVerificationDocument(
      new File(["%PDF-1.7\nexample"], "proof.pdf", { type: "application/pdf" })
    ),
    null
  )
  assert.equal(
    await validateVerificationDocument(
      new File(
        [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])],
        "proof.png",
        { type: "image/png" }
      )
    ),
    null
  )
  assert.ok(
    await validateVerificationDocument(
      new File(["fake"], "proof.pdf", { type: "application/pdf" })
    )
  )
  assert.ok(
    await validateVerificationDocument(
      new File([], "empty.pdf", { type: "application/pdf" })
    )
  )
  assert.ok(
    await validateVerificationDocument(
      new File([new Uint8Array(5242881)], "large.pdf", {
        type: "application/pdf",
      })
    )
  )
})

test("mandatory verification, private documents, review revisions, and marketplace enforcement", async () => {
  const db = new PGlite()
  const seller = "10000000-0000-4000-8000-000000000001"
  const other = "10000000-0000-4000-8000-000000000002"
  const admin = "10000000-0000-4000-8000-000000000003"
  const consumer = "10000000-0000-4000-8000-000000000004"
  const product = "20000000-0000-4000-8000-000000000001"
  const otherProduct = "20000000-0000-4000-8000-000000000002"
  const oldOrder = "30000000-0000-4000-8000-000000000001"
  const details = {
    ...emptyVerificationDetails,
    businessName: "Demo Fitness",
    businessType: "Sole proprietorship",
    ownerName: "Demo Owner",
    email: "owner@example.test",
    phone: "+919876543210",
    address: "12 Demo Street",
    city: "Kozhikode",
    state: "Kerala",
    pinCode: "673001",
    pan: "ABCDE1234F",
    gstRegistered: true,
    gstin: "32ABCDE1234F1Z5",
  }
  async function login(id, role = "authenticated") {
    await db.exec("reset role")
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      id ?? "",
    ])
    await db.exec(`set role ${role}`)
  }
  async function scalar(sql, params = []) {
    return Object.values((await db.query(sql, params)).rows[0])[0]
  }
  async function save(value = details) {
    return scalar("select public.save_seller_verification($1::jsonb)", [
      JSON.stringify(value),
    ])
  }
  async function upload(app, kind) {
    const object = `${seller}/${app}/${crypto.randomUUID()}.pdf`
    await db.query(
      "insert into storage.objects(bucket_id,name) values ('seller-verification-documents',$1)",
      [object]
    )
    await db.query(
      "select public.register_verification_document($1,$2,$3,'proof.pdf','application/pdf',100)",
      [app, kind, object]
    )
    return object
  }
  async function submit(app) {
    return db.query("select public.submit_seller_verification($1)", [app])
  }
  async function review(app, status, reason = "") {
    return db.query("select public.review_seller_verification($1,$2,$3)", [
      app,
      status,
      reason,
    ])
  }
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
    for (const name of [
      "001_initial_schema.sql",
      "002_grants_and_fk.sql",
      "003_order_visibility_and_consumer_deletion.sql",
      "004_seller_categories.sql",
      "005_image_storage.sql",
    ]) {
      const sql = await readFile(
        new URL(`../supabase/migrations/${name}`, import.meta.url),
        "utf8"
      )
      await db.exec(
        sql.replace('create extension if not exists "pgcrypto";', "")
      )
    }
    for (const [id, role] of [
      [seller, "seller"],
      [other, "seller"],
      [consumer, "consumer"],
      [admin, "consumer"],
    ]) {
      await db.query(
        "insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)",
        [id, `${id}@example.test`, JSON.stringify({ role, name: "Test User" })]
      )
    }
    await db.query("update public.profiles set role='admin' where id=$1", [
      admin,
    ])
    await db.query(
      "insert into public.products(id,seller_id,name,price,stock) values($1,$2,'Band',100,5),($3,$4,'Mat',200,5)",
      [product, seller, otherProduct, other]
    )
    await db.query(
      "insert into public.cart_items(consumer_id,product_id,quantity) values($1,$2,1),($1,$3,1)",
      [consumer, product, otherProduct]
    )
    await db.query(
      "insert into public.orders(id,consumer_id,total_amount) values($1,$2,100)",
      [oldOrder, consumer]
    )
    await db.query(
      "insert into public.order_items(order_id,seller_id,product_name,unit_price,quantity) values($1,$2,'Historical Band',100,1)",
      [oldOrder, seller]
    )
    await db.exec(
      await readFile(
        new URL(
          "../supabase/migrations/006_seller_verification.sql",
          import.meta.url
        ),
        "utf8"
      )
    )
    assert.equal(
      await scalar(
        "select count(*)::int from public.seller_verifications where status='not_started'"
      ),
      2,
      "existing sellers must verify"
    )
    assert.equal(
      await scalar(
        "select public from storage.buckets where id='seller-verification-documents'"
      ),
      false
    )
    await login(seller)
    assert.equal(await scalar("select count(*)::int from public.products"), 0)
    assert.equal(
      await scalar("select count(*)::int from public.order_items"),
      0
    )
    await assert.rejects(
      db.query(
        "update public.seller_verifications set status='verified' where seller_id=$1",
        [seller]
      )
    )
    await assert.rejects(
      db.query(
        "insert into public.products(seller_id,name,price,stock) values($1,'Bypass',10,1)",
        [seller]
      )
    )
    await assert.rejects(
      db.query(
        "insert into public.categories(seller_id,name,slug) values($1,'Bypass','bypass')",
        [seller]
      )
    )
    const app = await save()
    await assert.rejects(submit(app), /Upload all required/)
    const panPath = await upload(app, "pan")
    await upload(app, "address")
    await assert.rejects(submit(app), /Upload all required/)
    await upload(app, "gst")
    await assert.rejects(review(app, "verified"), /administrator required/)
    await login(other)
    assert.equal(
      await scalar(
        "select count(*)::int from public.seller_verification_documents"
      ),
      0
    )
    assert.equal(
      await scalar(
        "select count(*)::int from storage.objects where bucket_id='seller-verification-documents'"
      ),
      0
    )
    await assert.rejects(
      db.query(
        "insert into storage.objects(bucket_id,name) values('seller-verification-documents',$1)",
        [`${other}/${app}/foreign.pdf`]
      )
    )
    await assert.rejects(submit(app), /Draft application required/)
    await login(seller)
    await submit(app)
    await assert.rejects(save(), /cannot be edited/)
    await assert.rejects(upload(app, "pan"))
    assert.equal(
      (
        await db.query(
          "delete from storage.objects where name=$1 returning id",
          [panPath]
        )
      ).rows.length,
      0,
      "submitted documents cannot be deleted"
    )
    assert.equal(
      (
        await db.query(
          "update storage.objects set name='changed' where name=$1 returning id",
          [panPath]
        )
      ).rows.length,
      0,
      "documents cannot be overwritten"
    )
    await login(admin)
    assert.equal(
      await scalar(
        "select count(*)::int from public.seller_verification_documents"
      ),
      3
    )
    assert.equal(
      await scalar(
        "select count(*)::int from storage.objects where bucket_id='seller-verification-documents'"
      ),
      3
    )
    await assert.rejects(review(app, "rejected", "short"), /at least 10/)
    await review(app, "rejected", "Please upload a clearer PAN document.")
    await assert.rejects(review(app, "verified"), /already been reviewed/)
    await login(seller)
    const revision = await save({
      ...details,
      gstRegistered: false,
      gstin: "",
      exemptionReason: "Business is not GST registered.",
      exemptionDeclared: false,
    })
    assert.notEqual(revision, app)
    assert.equal(
      await scalar(
        "select count(*)::int from public.seller_verification_documents where application_id=$1",
        [revision]
      ),
      3,
      "rejected documents retained for correction"
    )
    await assert.rejects(submit(revision), /exemption reason/)
    await save({
      ...details,
      gstRegistered: false,
      gstin: "",
      exemptionReason: "Business is not GST registered.",
      exemptionDeclared: true,
    })
    await submit(revision)
    assert.equal(
      await scalar(
        "select count(*)::int from public.seller_verification_documents where application_id=$1",
        [revision]
      ),
      2
    )
    await login(admin)
    await review(revision, "verified")
    assert.equal(
      await scalar(
        "select count(*)::int from public.admin_activity_logs where action like 'seller_verification_%'"
      ),
      2
    )
    await assert.rejects(
      review(revision, "rejected", "Another administrator rejected."),
      /already been reviewed/
    )
    await login(consumer)
    assert.equal(await scalar("select count(*)::int from public.products"), 1)
    assert.equal(
      await scalar("select count(*)::int from public.seller_profiles"),
      1
    )
    assert.equal(
      await scalar(
        "select count(*)::int from public.seller_verification_applications"
      ),
      0
    )
    assert.equal(
      await scalar(
        "select count(*)::int from public.order_items where order_id=$1",
        [oldOrder]
      ),
      1,
      "history survives onboarding"
    )
    await assert.rejects(
      db.query("select public.place_consumer_order('Test address','')"),
      /unavailable or unverified/
    )
    await login(admin)
    assert.equal(
      await scalar("select stock from public.products where id=$1", [product]),
      5,
      "failed checkout is atomic"
    )
    await login(consumer)
    await db.query("delete from public.cart_items where product_id=$1", [
      otherProduct,
    ])
    const order = await scalar(
      "select public.place_consumer_order('Test address','')"
    )
    assert.ok(order)
    await login(seller)
    assert.equal(await scalar("select count(*)::int from public.orders"), 2)
    await db.query(
      "update public.order_items set item_status='Processing' where order_id=$1",
      [order]
    )
    await db.exec("reset role")
    const newSeller = "10000000-0000-4000-8000-000000000005"
    await db.query(
      "insert into auth.users(id,email,raw_user_meta_data) values($1,'new@example.test','{\"role\":\"seller\"}')",
      [newSeller]
    )
    assert.equal(
      await scalar(
        "select status from public.seller_verifications where seller_id=$1",
        [newSeller]
      ),
      "not_started",
      "future signups must verify"
    )
    await login(null, "anon")
    assert.equal(await scalar("select count(*)::int from public.products"), 1)
    await assert.rejects(
      db.query("select * from public.seller_verification_documents")
    )
  } finally {
    await db.close()
  }
})

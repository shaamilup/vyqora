# Next.js template

This is a Next.js template with shadcn/ui.

## Consumer dashboard, shops, and account settings

Before deploying these changes, apply
the remaining migrations to the same Supabase project used by the app, in order
after migrations 001 and 002:

- `003_order_visibility_and_consumer_deletion.sql`: fixes order RLS and adds consumer deletion.
- `004_seller_categories.sql`: adds category ownership and copies existing shared product categories into each shop.
- `005_image_storage.sql`: creates the public `marketplace-images` bucket and user-folder access policies.

Run them through your migration workflow or paste each file into the Supabase
SQL Editor. Existing orders and products do not need to be recreated.

Consumer fitness fields use the existing `profiles.preferences` JSON column;
there are no new required profile fields. The shop directory lists verified shops with
`shop_status = 'active'`. Selecting a shop uses `/consumer/shop?shop=<seller-id>`
and displays only that shop's categories. Selecting a category adds
`&category=<slug>` and displays its products. Deleted categories leave products
under the virtual Uncategorized category; products are preserved.

Sellers manage their own categories at `/seller/categories`. Slugs are unique
within a shop. Legacy admin categories remain templates; sellers cannot modify
another shop's categories or assign products to them.

Profile pictures, shop pictures, and product images use a file picker. JPEG,
PNG, and WebP files up to 5 MB upload when the form is saved, after validation.
Consumers and sellers edit their picture by clicking the picture on their
profile page. The dialog previews, replaces, or removes the image and saves it
independently of the other profile fields. Product images remain in the product form.
The server validates file signatures and uses a random filename inside the
authenticated user's folder. Existing image URLs remain visible until replaced;
there is no need to move legacy images before deploying. Replacing or removing
an image cleans up the previous owned file. Failed database saves clean up new
uploads. Account deletion removes owned images through the Storage API before
deleting the Auth account, as required by
[Supabase's account deletion rules](https://supabase.com/docs/guides/auth/managing-user-data).
The public bucket makes these display images readable by URL; uploads and
deletion are restricted to an active user's own folder. See
[Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control).

## Seller verification

Apply `supabase/migrations/006_seller_verification.sql` after migrations 001–005
and **before deploying** the verification UI. It creates private application
records, review RPCs, document storage policies, and marketplace access checks.
All existing and new sellers start unverified. Their listings and order records
remain stored, but their seller workspace and consumer shop visibility require
administrator approval. Seeded/demo sellers are not automatically approved.

Sellers are routed to `/seller/verification` after signing in. The three-step
form saves drafts, requires PAN proof and business-address proof, and requires
either GSTIN plus a GST certificate or a GST exemption reason and declaration.
Uploads accept PDF/JPEG/PNG files up to 5 MB each and are sent individually.
Documents are stored in the **private** `seller-verification-documents` bucket,
separate from public marketplace images. Only the owner and administrators can
download them through temporary, authenticated links. Submitted revisions are
immutable; rejected sellers can correct and resubmit with their history retained.

Administrators review applications under **Sellers → Review application**.
Approval unlocks the workspace and makes active shops available. Rejection
requires a reason visible to the seller. Shop active/paused status remains
independent and cannot bypass verification. Do not place PAN, GSTIN, or document
URLs in public profile fields, logs, or the public image bucket.

Verification regression tests run against isolated PostgreSQL using the same
optional PGlite runtime described below:

```bash
node --test scripts/test-seller-verification.mjs
```

Deleting a consumer account permanently removes its orders from both consumer
and seller history, together with its profile, cart, wellness data, chat data,
and submitted reports. The confirmation requires typing `DELETE`. The database
function only deletes the authenticated active consumer; it accepts no account ID
and requires no service role key in the application.

## Regression checks

Admin account deletion requires applying
`supabase/migrations/007_admin_account_deletion.sql` before deploying the app.
Admins can permanently delete consumer and seller accounts from Users or Sellers
after typing `DELETE`. Administrator accounts are protected. Files in both
account Storage folders are removed through the Storage API before the database
transaction deletes the login and related data and records the admin action.
Consumer orders are deleted; seller deletion removes their listings, categories,
verification records, and order items while retaining customer order headers and
other sellers' items. Reports remain with their reporter reference cleared.
Storage cleanup cannot be rolled back if the subsequent deletion fails; the
dialog explains partial cleanup and permits retry. No service-role key is needed.

Run the isolated admin deletion regression checks with:

```bash
node --test scripts/test-admin-account-deletion.mjs
```

Run the standard checks with `npm run typecheck`, `npm run lint`,
`npm run format`, and `npm run build`.

Profile validation tests use Node.js 22's TypeScript stripping:

```bash
node --experimental-strip-types --test scripts/test-consumer-profile.mjs scripts/test-image-upload.mjs
```

Order access and deletion tests run entirely in an isolated PostgreSQL instance,
using the actual public-schema migrations and a minimal Supabase Auth fixture.
They never connect to the configured Supabase project. Install the optional test
runtime under the ignored `node_modules` directory, then run:

```bash
npm install --prefix node_modules/.vyqora-test-db --no-save --package-lock=false @electric-sql/pglite@0.3.16
node --test scripts/test-order-access.mjs
```

These cover multi-seller checkout, consumer/seller/admin order visibility,
category backfill and ownership, deletion of populated categories, Storage folder
permissions, image validation and cleanup, fulfillment updates, and account
deletion. Supabase Auth sessions, actual Storage uploads, keyboard navigation in
dropdowns, and browser interactions should also be smoke-tested against the
deployed app after applying the migrations.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button"
```

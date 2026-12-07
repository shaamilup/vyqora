import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { test } from "node:test"
import ts from "typescript"

const require = createRequire(import.meta.url)
function loadModule(path, mocks = {}) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8")
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  })
  const mod = { exports: {} }
  new Function("exports", "require", "module", outputText)(
    mod.exports,
    (id) => mocks[id] ?? require(id),
    mod
  )
  return mod.exports
}
const validation = loadModule("../lib/image-upload.ts")
const images = loadModule("../lib/supabase/images.ts", {
  "@/lib/image-upload": validation,
  "@/lib/supabase/env": {
    getSupabaseEnv: () => ({ url: "https://storage.example.test" }),
  },
})

const png = () =>
  new File(
    [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0])],
    "picture.png",
    { type: "image/png" }
  )

test("picture updates use the authenticated account and change only its image", async () => {
  for (const role of ["consumer", "seller"]) {
    let updated
    let target
    let cleanedUp = false
    let verifiedSellerChecked = false
    const client = {
      from(table) {
        target = { table }
        return {
          update(payload) {
            updated = payload
            return {
              eq(column, value) {
                Object.assign(target, { column, value })
                return {
                  select() {
                    return {
                      async single() {
                        return { error: null }
                      },
                    }
                  },
                }
              },
            }
          },
        }
      },
    }
    const { updateProfilePictureAction } = loadModule(
      "../app/actions/profile-picture.ts",
      {
        "next/cache": { revalidatePath() {} },
        "@/lib/auth": {
          requireVerifiedSeller: async () => {
            verifiedSellerChecked = true
          },
          requireRole: async () => ({
            userId: "authenticated-user",
            profile: { role, avatar_url: "old-avatar" },
            sellerProfile: { logo_url: "old-logo" },
          }),
        },
        "@/lib/supabase/server": {
          createSupabaseServerClient: async () => client,
        },
        "@/lib/supabase/images": {
          prepareImage: async (_client, userId, _formData, existingUrl) => {
            assert.equal(userId, "authenticated-user")
            assert.equal(
              existingUrl,
              role === "seller" ? "old-logo" : "old-avatar"
            )
            return { url: "new-picture", uploadedPath: "new-file" }
          },
          finishImageSave: async (
            _client,
            _userId,
            _image,
            _existingUrl,
            failed
          ) => {
            assert.equal(failed, false)
            cleanedUp = true
          },
        },
      }
    )
    const data = new FormData()
    data.set("imageFile", png())
    data.set("userId", "another-user")
    data.set("name", "Do not save this name")
    assert.ok((await updateProfilePictureAction(data)).success)
    assert.deepEqual(
      updated,
      role === "seller"
        ? { logo_url: "new-picture" }
        : { avatar_url: "new-picture" }
    )
    assert.deepEqual(target, {
      table: role === "seller" ? "seller_profiles" : "profiles",
      column: role === "seller" ? "user_id" : "id",
      value: "authenticated-user",
    })
    assert.equal(cleanedUp, true)
    assert.equal(verifiedSellerChecked, role === "seller")
  }
})

test("unverified sellers cannot update shop pictures", async () => {
  const { updateProfilePictureAction } = loadModule(
    "../app/actions/profile-picture.ts",
    {
      "next/cache": { revalidatePath() {} },
      "@/lib/auth": {
        requireRole: async () => ({ profile: { role: "seller" } }),
        requireVerifiedSeller: async () => {
          throw new Error("Verification required")
        },
      },
      "@/lib/supabase/server": {
        createSupabaseServerClient: () =>
          assert.fail("Unverified seller must not access Storage"),
      },
      "@/lib/supabase/images": {},
    }
  )
  const data = new FormData()
  data.set("imageFile", png())
  await assert.rejects(
    updateProfilePictureAction(data),
    /Verification required/
  )
})

test("picture saves without a change do not access Storage or the database", async () => {
  const { updateProfilePictureAction } = loadModule(
    "../app/actions/profile-picture.ts",
    {
      "next/cache": { revalidatePath() {} },
      "@/lib/auth": {
        requireRole: async () => ({
          userId: "user",
          profile: { role: "consumer" },
        }),
      },
      "@/lib/supabase/server": {
        createSupabaseServerClient: () =>
          assert.fail("No database write expected"),
      },
      "@/lib/supabase/images": {},
    }
  )
  assert.ok((await updateProfilePictureAction(new FormData())).error)
})

test("image validation checks content signatures, MIME types, and size", async () => {
  assert.equal(await validation.validateImage(png()), null)
  assert.equal(
    await validation.validateImage(
      new File([new Uint8Array([255, 216, 255, 224])], "photo.jpg", {
        type: "image/jpeg",
      })
    ),
    null
  )
  assert.equal(
    await validation.validateImage(
      new File(["RIFF0000WEBP"], "photo.webp", { type: "image/webp" })
    ),
    null
  )
  for (const file of [
    new File(["<svg/>"], "photo.svg", { type: "image/svg+xml" }),
    new File(["not a png"], "photo.png", { type: "image/png" }),
    new File([], "empty.png", { type: "image/png" }),
    new File([new Uint8Array(validation.MAX_IMAGE_BYTES + 1)], "large.png", {
      type: "image/png",
    }),
  ]) {
    assert.equal(typeof (await validation.validateImage(file)), "string")
  }
})

test("image saving preserves existing URLs, uploads to the owner folder, and cleans up", async () => {
  const deleted = []
  const uploaded = []
  const bucket = {
    async upload(path, file, options) {
      uploaded.push({ path, file, options })
      return { error: null }
    },
    getPublicUrl(path) {
      return {
        data: {
          publicUrl: `https://storage.example.test/storage/v1/object/public/marketplace-images/${path}`,
        },
      }
    },
    async remove(paths) {
      deleted.push(...paths)
      return { error: null }
    },
  }
  const client = {
    storage: {
      from: (name) => {
        assert.equal(name, validation.IMAGE_BUCKET)
        return bucket
      },
    },
  }
  const old =
    "https://storage.example.test/storage/v1/object/public/marketplace-images/user/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.png"
  const data = new FormData()
  assert.equal((await images.prepareImage(client, "user", data, old)).url, old)
  data.set("removeImage", "true")
  assert.equal((await images.prepareImage(client, "user", data, old)).url, "")
  data.set("imageFile", png())
  const image = await images.prepareImage(client, "user", data, old)
  assert.match(image.uploadedPath, /^user\/[a-f0-9-]+\.png$/)
  assert.equal(uploaded[0].options.upsert, false)
  await images.finishImageSave(client, "user", image, old, true)
  assert.deepEqual(deleted, [image.uploadedPath])
  deleted.length = 0
  await images.finishImageSave(client, "user", image, old, false)
  assert.deepEqual(deleted, ["user/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.png"])
  deleted.length = 0
  await images.removeOwnedImage(
    client,
    "user",
    old.replace("/user/", "/other/")
  )
  await images.removeOwnedImage(
    client,
    "user",
    "https://external.example.test/legacy.png"
  )
  assert.deepEqual(deleted, [])
})

test("account cleanup deletes images in batches before returning", async () => {
  const files = Array.from({ length: 105 }, (_, i) => ({
    id: String(i),
    name: `${i}.png`,
  }))
  const removed = []
  const bucket = {
    async list(folder, { limit }) {
      assert.equal(folder, "user")
      return { data: files.slice(0, limit), error: null }
    },
    async remove(paths) {
      removed.push(...paths)
      files.splice(0, paths.length)
      return { error: null }
    },
  }
  assert.equal(
    await images.removeUserImages({ storage: { from: () => bucket } }, "user"),
    null
  )
  assert.equal(removed.length, 105)
  assert.ok(removed.every((path) => path.startsWith("user/")))
})

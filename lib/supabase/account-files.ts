import { IMAGE_BUCKET } from "@/lib/image-upload"
import { DOCUMENT_BUCKET } from "@/lib/seller-verification"
import type { createSupabaseServerClient } from "@/lib/supabase/server"

type SupabaseClient = NonNullable<
  Awaited<ReturnType<typeof createSupabaseServerClient>>
>

// Collect before deleting so offset pagination cannot skip shifted entries.
// Verification documents are nested under user/application folders.
export async function removeAccountFiles(
  supabase: SupabaseClient,
  userId: string
): Promise<void> {
  for (const bucket of [IMAGE_BUCKET, DOCUMENT_BUCKET]) {
    const storage = supabase.storage.from(bucket)
    const paths: string[] = []
    async function collect(folder: string, depth: number): Promise<void> {
      if (depth > 10) throw new Error("Unexpected account file nesting")
      for (let offset = 0; ; offset += 100) {
        const { data, error } = await storage.list(folder, {
          limit: 100,
          offset,
          sortBy: { column: "name", order: "asc" },
        })
        if (error) throw error
        if (!data) throw new Error("Account file listing unavailable")
        for (const entry of data) {
          if (
            !entry.name ||
            entry.name.includes("/") ||
            [".", ".."].includes(entry.name)
          )
            throw new Error("Unexpected account file path")
          const path = `${folder}/${entry.name}`
          if (entry.id) paths.push(path)
          else await collect(path, depth + 1)
        }
        if (data.length < 100) break
      }
    }
    await collect(userId, 0)
    for (let offset = 0; offset < paths.length; offset += 100) {
      const batch = paths.slice(offset, offset + 100)
      const { data, error } = await storage.remove(batch)
      if (error) throw error
      if (data?.length !== batch.length)
        throw new Error("Some account files could not be removed")
    }
  }
}

import {
  FitnessChat,
  type UiChatMessage,
} from "@/components/consumer/fitness-chat"
import { requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { ChatMessageRecord } from "@/lib/types/database"

export const dynamic = "force-dynamic"

export default async function ConsumerChatPage() {
  const session = await requireRole(["consumer"])
  const supabase = await createSupabaseServerClient()

  let initialMessages: UiChatMessage[] = []
  if (supabase) {
    const { data } = await supabase
      .from("chat_messages")
      .select("id, role, content, created_at")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: true })
      .limit(50)

    initialMessages = ((data as ChatMessageRecord[] | null) ?? []).map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
    }))
  }

  const hasLiveAiKey = Boolean(
    process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim()
  )

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Fitness Chat</h1>
        <p className="text-sm text-muted-foreground">
          Ask fitness-related questions and receive practical, safety-first
          guidance.
        </p>
      </div>

      <FitnessChat
        initialMessages={initialMessages}
        hasLiveAiKey={hasLiveAiKey}
      />
    </div>
  )
}

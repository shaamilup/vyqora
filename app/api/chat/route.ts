import { NextResponse } from "next/server"
import { z } from "zod"

import { generateFitnessFallbackReply } from "@/lib/ai/fitness-fallback"
import {
  appendSafetyNotes,
  evaluateFitnessPrompt,
  FITNESS_SYSTEM_PROMPT,
} from "@/lib/ai/fitness-guardrails"
import { getSessionContext } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"

const chatSchema = z.object({
  message: z.string().trim().min(1).max(1500),
})

async function callExternalProvider(
  message: string,
  history: Array<{ role: "user" | "assistant"; content: string }>
): Promise<string | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim()
  if (geminiKey) {
    try {
      const contents = [
        ...history.slice(-8).map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        { role: "user", parts: [{ text: message }] },
      ]

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: FITNESS_SYSTEM_PROMPT }] },
            contents,
            generationConfig: { temperature: 0.6, maxOutputTokens: 600 },
          }),
        }
      )

      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> }
          }>
        }
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
        if (text) return text
      }
    } catch {
      // Fall back cleanly if provider fails
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim()
  if (openaiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.6,
          max_tokens: 600,
          messages: [
            { role: "system", content: FITNESS_SYSTEM_PROMPT },
            ...history.slice(-8),
            { role: "user", content: message },
          ],
        }),
      })

      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>
        }
        const text = json.choices?.[0]?.message?.content?.trim()
        if (text) return text
      }
    } catch {
      // Fall back cleanly
    }
  }

  return null
}

async function getOrCreateSessionId(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  userId: string
): Promise<string> {
  const { data: existing } = await supabase
    .from("chat_sessions")
    .select("id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ id: string }>()

  if (existing?.id) return existing.id

  const { data: created, error } = await supabase
    .from("chat_sessions")
    .insert({ user_id: userId, title: "VYQORA Fitness Coach" })
    .select("id")
    .single<{ id: string }>()

  if (error || !created) {
    throw new Error("Could not create chat session.")
  }

  return created.id
}

export async function POST(request: Request) {
  const session = await getSessionContext()
  if (!session || session.profile.role !== "consumer") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const parsed = chatSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid message." },
      { status: 400 }
    )
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase not configured" },
      { status: 503 }
    )
  }

  const chatSessionId = await getOrCreateSessionId(supabase, session.userId)
  const { data: historyRows } = await supabase
    .from("chat_messages")
    .select("role, content")
    .eq("session_id", chatSessionId)
    .order("created_at", { ascending: true })
    .limit(20)

  const history =
    (historyRows as Array<{ role: "user" | "assistant"; content: string }>) ??
    []

  const guardrail = evaluateFitnessPrompt(parsed.data.message)
  let reply: string

  if (!guardrail.allowed) {
    reply = guardrail.reply
  } else {
    const providerReply = await callExternalProvider(
      parsed.data.message,
      history
    )
    reply = providerReply
      ? appendSafetyNotes(providerReply, {
          isFoodTopic: guardrail.isFoodTopic,
          hasCautionNote: guardrail.hasCautionNote,
        })
      : generateFitnessFallbackReply(parsed.data.message)
  }

  await supabase.from("chat_messages").insert([
    {
      session_id: chatSessionId,
      user_id: session.userId,
      role: "user",
      content: parsed.data.message,
    },
    {
      session_id: chatSessionId,
      user_id: session.userId,
      role: "assistant",
      content: reply,
    },
  ])

  return NextResponse.json({ reply })
}

export async function DELETE() {
  const session = await getSessionContext()
  if (!session || session.profile.role !== "consumer") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase not configured" },
      { status: 503 }
    )
  }

  await supabase.from("chat_messages").delete().eq("user_id", session.userId)

  return NextResponse.json({ cleared: true })
}

"use client"

import * as React from "react"
import { Bot, Loader2, Send, ShieldAlert, Trash2, User } from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export interface UiChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
}

const SUGGESTED_PROMPTS = [
  "Help me plan a beginner workout",
  "Suggest a meal from eggs, oats, and berries",
  "How do I stay consistent with hydration and habits?",
  "How do I use dumbbells and resistance bands safely?",
]

export function FitnessChat({
  initialMessages,
  hasLiveAiKey,
}: {
  initialMessages: UiChatMessage[]
  hasLiveAiKey: boolean
}) {
  const [messages, setMessages] =
    React.useState<UiChatMessage[]>(initialMessages)
  const [input, setInput] = React.useState("")
  const [sending, setSending] = React.useState(false)
  const scrollRef = React.useRef<HTMLDivElement | null>(null)
  const idCounterRef = React.useRef(0)

  React.useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [messages])

  async function sendMessage(text: string) {
    const trimmed = text.trim()
    if (!trimmed || sending) return

    idCounterRef.current += 1
    const optimisticId = `user-${idCounterRef.current}`
    setMessages((prev) => [
      ...prev,
      { id: optimisticId, role: "user", content: trimmed },
    ])
    setInput("")
    setSending(true)

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      })

      const data = (await res.json()) as { reply?: string; error?: string }
      if (!res.ok || !data.reply) {
        toast.error(data.error ?? "Unable to get response.")
        return
      }

      idCounterRef.current += 1
      const assistantId = `assistant-${idCounterRef.current}`
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", content: data.reply! },
      ])
    } catch {
      toast.error("Network error sending message.")
    } finally {
      setSending(false)
    }
  }

  async function clearChat() {
    try {
      const res = await fetch("/api/chat", { method: "DELETE" })
      if (!res.ok) {
        toast.error("Could not clear chat history.")
        return
      }
      setMessages([])
      toast.success("Chat cleared")
    } catch {
      toast.error("Network error clearing chat.")
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Alert className="border-primary/30 bg-card">
        <ShieldAlert className="size-4 text-primary" />
        <AlertTitle className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>Fitness-Only AI Guidance Disclaimer</span>
          <Badge variant="outline" className="text-[11px]">
            {hasLiveAiKey ? "Live AI Connected" : "Built-in Fitness Coach"}
          </Badge>
        </AlertTitle>
        <AlertDescription className="text-xs text-muted-foreground">
          VYQORA Coach stays strictly on fitness, beginner workouts, general
          meal ideas, equipment safety, and habits. It does not diagnose medical
          conditions or replace a qualified health professional.
        </AlertDescription>
      </Alert>

      <Card className="flex flex-col overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border py-3">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Bot className="size-4" />
            </div>
            <div>
              <p className="text-sm font-semibold">VYQORA Fitness Coach</p>
              <p className="text-[11px] text-muted-foreground">
                Supportive, safe & practical wellness guidance
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            onClick={clearChat}
            disabled={messages.length === 0 || sending}
          >
            <Trash2 className="me-1.5 size-3.5" />
            Clear chat
          </Button>
        </CardHeader>

        <CardContent
          ref={scrollRef}
          className="flex max-h-[52svh] min-h-[320px] flex-col gap-3 overflow-y-auto p-4"
        >
          {messages.length === 0 ? (
            <div className="my-auto flex flex-col items-center gap-4 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                <Bot className="size-6" />
              </div>
              <div className="space-y-1">
                <p className="font-semibold">
                  Ask a fitness or wellness question
                </p>
                <p className="max-w-md text-xs text-muted-foreground">
                  Try one of the starter prompts below or type your own question
                  about workouts, recipes, recovery, or equipment form.
                </p>
              </div>
              <div className="flex max-w-xl flex-wrap justify-center gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <Button
                    key={prompt}
                    type="button"
                    variant="outline"
                    onClick={() => sendMessage(prompt)}
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user"
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex gap-2.5",
                    isUser ? "justify-end" : "justify-start"
                  )}
                >
                  {!isUser ? (
                    <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                      <Bot className="size-3.5" />
                    </div>
                  ) : null}
                  <div
                    className={cn(
                      "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
                      isUser
                        ? "rounded-ee-sm bg-primary text-primary-foreground"
                        : "rounded-es-sm border border-border bg-muted/60 text-foreground"
                    )}
                  >
                    {msg.content}
                  </div>
                  {isUser ? (
                    <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                      <User className="size-3.5" />
                    </div>
                  ) : null}
                </div>
              )
            })
          )}
          {sending ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin text-primary" />
              VYQORA Coach is thinking...
            </div>
          ) : null}
        </CardContent>

        <CardFooter className="flex flex-col gap-2.5 border-t border-border p-3">
          {messages.length > 0 ? (
            <div className="flex w-full gap-1.5 overflow-x-auto pb-1">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <Button
                  key={prompt}
                  type="button"
                  variant="outline"
                  disabled={sending}
                  onClick={() => sendMessage(prompt)}
                  className="shrink-0"
                >
                  {prompt}
                </Button>
              ))}
            </div>
          ) : null}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void sendMessage(input)
            }}
            className="flex w-full gap-2"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about workouts, healthy meals, hydration, or equipment safety..."
              disabled={sending}
            />
            <Button
              type="submit"
              size="icon"
              disabled={sending || !input.trim()}
            >
              <Send className="size-4" />
              <span className="sr-only">Send</span>
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  )
}

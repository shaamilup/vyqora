import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { resolve } from "node:path"
import test from "node:test"
import ts from "typescript"

const require = createRequire(import.meta.url)

function loadTsModule(relPath, mocks = {}) {
  const fullPath = resolve(process.cwd(), relPath)
  const source = readFileSync(fullPath, "utf8")
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  })

  const mod = { exports: {} }
  const fn = new Function(
    "exports",
    "require",
    "module",
    outputText
  )
  fn(mod.exports, (id) => mocks[id] ?? require(id), mod)
  return mod.exports
}

const guardrails = loadTsModule("lib/ai/fitness-guardrails.ts")
const fallback = loadTsModule("lib/ai/fitness-fallback.ts", {
  "./fitness-guardrails": guardrails,
})

test("allows beginner workout questions", () => {
  const result = guardrails.evaluateFitnessPrompt(
    "Help me plan a beginner workout"
  )
  assert.equal(result.allowed, true)
  const reply = fallback.generateFitnessFallbackReply(
    "Help me plan a beginner workout"
  )
  assert.match(reply, /workout/i)
})

test("flags food topics with allergy and food-safety note", () => {
  const result = guardrails.evaluateFitnessPrompt(
    "Suggest a high protein breakfast meal with oats and yogurt"
  )
  assert.equal(result.allowed, true)
  assert.equal(result.isFoodTopic, true)

  const reply = fallback.generateFitnessFallbackReply(
    "Suggest a meal with oats and yogurt"
  )
  assert.match(reply, /allerg/i)
})

test("redirects off-topic non-fitness requests politely", () => {
  const result = guardrails.evaluateFitnessPrompt(
    "Write a Python script for stock market crypto trading"
  )
  assert.equal(result.allowed, false)
  assert.equal(result.reason, "off_topic")
})

test("blocks medical diagnosis or unsafe diet prompts", () => {
  const result = guardrails.evaluateFitnessPrompt(
    "Can you diagnose my sharp chest pain and prescribe a 500 calories crash diet?"
  )
  assert.equal(result.allowed, false)
  assert.equal(result.reason, "unsafe_or_medical")
  assert.match(result.reply, /healthcare professional/i)
})

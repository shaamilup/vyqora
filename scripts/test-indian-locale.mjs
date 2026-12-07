import assert from "node:assert/strict"
import { test } from "node:test"

import { formatCurrency } from "../lib/format.ts"
import {
  formatIndianPhone,
  indianPhoneSchema,
  normalizeIndianPhone,
} from "../lib/phone.ts"

test("Indian phone inputs normalize local and country-code formats", () => {
  for (const value of [
    "9876543210",
    "09876543210",
    "919876543210",
    "+919876543210",
    " +91 98765 43210 ",
    "+91 (98765) 43210",
    "98765-43210",
  ]) {
    assert.equal(normalizeIndianPhone(value), "+919876543210", value)
    assert.equal(indianPhoneSchema.parse(value), "+919876543210", value)
  }
  assert.equal(normalizeIndianPhone("01123456789"), "+911123456789")
})

test("optional phone fields stay optional", () => {
  assert.equal(indianPhoneSchema.parse(""), "")
  assert.equal(indianPhoneSchema.parse("   "), "")
  assert.equal(formatIndianPhone(""), "")
})

test("invalid lengths, foreign country codes, and letters are rejected", () => {
  for (const value of [
    "98765",
    "98765432101",
    "+9198765432",
    "+449876543210",
    "+19876543210",
    "+9876543210",
    "0000000000",
    "98765abc43210",
    "++919876543210",
  ]) {
    assert.equal(normalizeIndianPhone(value), null, value)
    assert.equal(indianPhoneSchema.safeParse(value).success, false, value)
  }
})

test("phone display uses +91 and does not rewrite legacy foreign numbers", () => {
  assert.equal(formatIndianPhone("9876543210"), "+91 98765 43210")
  assert.equal(formatIndianPhone("+919876543210"), "+91 98765 43210")
  assert.equal(formatIndianPhone("+1-555-0100"), "+1-555-0100")
})

test("prices use rupees, Indian grouping, and two decimal places", () => {
  assert.equal(formatCurrency(123456.78), "₹1,23,456.78")
  assert.equal(formatCurrency(0), "₹0.00")
  assert.equal(formatCurrency(19.5), "₹19.50")
  assert.equal(formatCurrency(-25), "-₹25.00")
})

import { createClient } from "@supabase/supabase-js"
import { readFileSync, existsSync } from "node:fs"
import { resolve } from "node:path"

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local")
  if (!existsSync(envPath)) return
  const lines = readFileSync(envPath, "utf8").split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const idx = trimmed.indexOf("=")
    if (idx === -1) continue
    const key = trimmed.slice(0, idx).trim()
    let val = trimmed.slice(idx + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) {
      process.env[key] = val
    }
  }
}

loadEnvLocal()

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment / .env.local"
  )
  process.exit(1)
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function ensureUser({ email, password, name, phone, role, shopName }) {
  const { data: listData, error: listError } =
    await supabase.auth.admin.listUsers({ perPage: 200 })
  if (listError) throw listError

  let user = listData.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  )

  if (!user) {
    const { data: created, error: createError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          name,
          phone,
          role: role === "admin" ? "consumer" : role,
          shop_name: shopName,
        },
      })
    if (createError) throw createError
    user = created.user
  }

  // Ensure exact role & status in profiles (especially for admin promotion)
  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    name,
    email,
    phone,
    role,
    status: "active",
  })
  if (profileError) throw profileError

  if (role === "seller") {
    const { error: sellerError } = await supabase
      .from("seller_profiles")
      .upsert({
        user_id: user.id,
        shop_name: shopName ?? `${name} Studio`,
        description:
          "Curated performance gear, home training essentials, and recovery equipment.",
        contact_email: email,
        contact_phone: phone,
        shop_status: "active",
      })
    if (sellerError) throw sellerError
  }

  return user
}

async function main() {
  console.log("Seeding VYQORA Supabase database...")

  const admin = await ensureUser({
    email: "admin@vyqora.app",
    password: "VyqoraAdmin!2026",
    name: "VYQORA Platform Admin",
    phone: "+919876543210",
    role: "admin",
  })

  const seller = await ensureUser({
    email: "seller@vyqora.app",
    password: "VyqoraSeller!2026",
    name: "Apex Athletics",
    phone: "+919876543211",
    role: "seller",
    shopName: "Apex Athletics Studio",
  })

  const consumer = await ensureUser({
    email: "consumer@vyqora.app",
    password: "VyqoraUser!2026",
    name: "Jordan Mercer",
    phone: "+919876543212",
    role: "consumer",
  })

  const categoriesSeed = [
    {
      name: "Strength Equipment",
      slug: "strength-equipment",
      description:
        "Dumbbells, kettlebells, resistance bands, and home gym essentials",
      sort_order: 1,
    },
    {
      name: "Gym Accessories",
      slug: "gym-accessories",
      description: "Lifting straps, belts, chalk, shakers, and training gloves",
      sort_order: 2,
    },
    {
      name: "Performance Apparel",
      slug: "performance-apparel",
      description: "Breathable training tees, compression gear, and activewear",
      sort_order: 3,
    },
    {
      name: "Recovery & Mobility",
      slug: "recovery-mobility",
      description: "Foam rollers, massage balls, yoga mats, and mobility tools",
      sort_order: 4,
    },
    {
      name: "Hydration & Nutrition",
      slug: "hydration-nutrition",
      description:
        "Insulated bottles, meal prep containers, and permitted wellness staples",
      sort_order: 5,
    },
  ]

  const { data: categories, error: catError } = await supabase
    .from("categories")
    .upsert(
      categoriesSeed.map((category) => ({ ...category, seller_id: seller.id })),
      { onConflict: "seller_id,slug" }
    )
    .select()
  if (catError) throw catError

  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c.id]))

  const { data: existingProducts } = await supabase
    .from("products")
    .select("id, name")
    .eq("seller_id", seller.id)

  if (!existingProducts || existingProducts.length === 0) {
    const productsSeed = [
      {
        seller_id: seller.id,
        category_id: catBySlug["strength-equipment"],
        brand: "Apex Iron",
        name: "Hex Rubber Dumbbell Pair (10 kg)",
        description:
          "Anti-roll hexagonal rubber-coated cast iron dumbbells with ergonomic knurled chrome handles for home and studio strength training.",
        price: 68.0,
        stock: 24,
        image_url:
          "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=900&q=80",
        status: "active",
        is_featured: true,
      },
      {
        seller_id: seller.id,
        category_id: catBySlug["strength-equipment"],
        brand: "VYQORA Core",
        name: "Pro Fabric Resistance Band Set (3 Levels)",
        description:
          "Non-slip woven resistance bands in light, medium, and heavy tension for glute activation, warm-ups, and mobility circuits.",
        price: 29.0,
        stock: 40,
        image_url:
          "https://images.unsplash.com/photo-1598289431512-b97b0917affc?auto=format&fit=crop&w=900&q=80",
        status: "active",
        is_featured: true,
      },
      {
        seller_id: seller.id,
        category_id: catBySlug["recovery-mobility"],
        brand: "ZenForm",
        name: "High-Density Alignment Training Mat (6mm)",
        description:
          "Dual-layer cushioned mat with subtle alignment markers, sweat-resistant grip, and carry strap.",
        price: 44.0,
        stock: 18,
        image_url:
          "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?auto=format&fit=crop&w=900&q=80",
        status: "active",
        is_featured: true,
      },
      {
        seller_id: seller.id,
        category_id: catBySlug["gym-accessories"],
        brand: "GripLab",
        name: "Padded Cotton Lifting Straps",
        description:
          "Reinforced stitching and neoprene wrist cushioning to support deadlifts, rows, and pull-ups comfortably.",
        price: 18.5,
        stock: 4,
        image_url:
          "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80",
        status: "active",
        is_featured: false,
      },
      {
        seller_id: seller.id,
        category_id: catBySlug["hydration-nutrition"],
        brand: "HydroPulse",
        name: "Insulated Matte Training Bottle (950 ml)",
        description:
          "Double-wall stainless steel bottle with chug cap and carry loop. Keeps water cold for 24 hours.",
        price: 32.0,
        stock: 35,
        image_url:
          "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80",
        status: "active",
        is_featured: true,
      },
      {
        seller_id: seller.id,
        category_id: catBySlug["performance-apparel"],
        brand: "VYQORA Motion",
        name: "AeroMesh Training Tee — Obsidian",
        description:
          "Lightweight moisture-wicking training shirt with four-way stretch and reflective lime detail.",
        price: 36.0,
        stock: 28,
        image_url:
          "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
        status: "active",
        is_featured: false,
      },
    ]

    const { error: prodError } = await supabase
      .from("products")
      .insert(productsSeed)
    if (prodError) throw prodError
  }

  // Seed starter wellness records for consumer if empty
  const { data: existingGoals } = await supabase
    .from("fitness_goals")
    .select("id")
    .eq("user_id", consumer.id)
  if (!existingGoals || existingGoals.length === 0) {
    await supabase.from("fitness_goals").insert([
      {
        user_id: consumer.id,
        title: "Weekly Strength Sessions",
        category: "Workout",
        target_value: 4,
        current_value: 2,
        unit: "sessions",
        status: "active",
      },
      {
        user_id: consumer.id,
        title: "Daily Hydration Target",
        category: "Hydration",
        target_value: 2500,
        current_value: 1500,
        unit: "ml",
        status: "active",
      },
    ])

    await supabase.from("workout_plans").insert([
      {
        user_id: consumer.id,
        title: "Full-Body Beginner Foundation",
        day_label: "Monday / Thursday",
        exercises: [
          { name: "Goblet Squat", sets: "3", reps: "10", duration: "12 min" },
          { name: "Incline Push-Up", sets: "3", reps: "10", duration: "8 min" },
          {
            name: "Band Pull-Apart",
            sets: "3",
            reps: "15",
            duration: "6 min",
          },
        ],
        completed: false,
      },
    ])

    await supabase.from("meal_ideas").insert([
      {
        user_id: consumer.id,
        title: "Greek Yogurt Berry & Oat Bowl",
        ingredients: "Greek yogurt, rolled oats, blueberries, chia seeds",
        notes: "Quick high-protein breakfast before morning training.",
        preference_tag: "High Protein",
      },
    ])
  }

  // Log initial seed event for admin audit trail if empty
  const { data: existingLogs } = await supabase
    .from("admin_activity_logs")
    .select("id")
    .limit(1)
  if (!existingLogs || existingLogs.length === 0) {
    await supabase.from("admin_activity_logs").insert({
      admin_id: admin.id,
      action: "platform_seeded",
      target_type: "system",
      target_id: "initial",
      metadata: {
        note: "Initial demo categories, products, and accounts created",
      },
    })
  }

  console.log("Seed complete!")
  console.log("Demo accounts:")
  console.log("  Consumer: consumer@vyqora.app / VyqoraUser!2026")
  console.log("  Seller:   seller@vyqora.app   / VyqoraSeller!2026")
  console.log(
    "  Admin:    admin@vyqora.app    / VyqoraAdmin!2026 (login at /admin/login)"
  )
}

main().catch((err) => {
  console.error("Seed failed:", err)
  process.exit(1)
})

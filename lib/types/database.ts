import type { ConsumerPreferences } from "@/lib/consumer-profile"

export type UserRole = "consumer" | "seller" | "admin"
export type AccountStatus = "active" | "suspended"
export type ShopStatus = "active" | "pending" | "paused"
export type ProductStatus = "active" | "hidden" | "removed" | "pending"
export type OrderStatus =
  "New" | "Processing" | "Shipped" | "Completed" | "Cancelled"
export type ReportStatus = "open" | "in_review" | "resolved" | "dismissed"
export type ReportTargetType = "product" | "seller" | "support" | "other"

export interface Profile {
  id: string
  name: string
  email: string
  phone: string | null
  role: UserRole
  status: AccountStatus
  avatar_url: string | null
  preferences: ConsumerPreferences
  created_at: string
  updated_at: string
}

export interface SellerProfile {
  user_id: string
  shop_name: string
  description: string
  contact_email: string | null
  contact_phone: string | null
  logo_url: string | null
  shop_status: ShopStatus
  created_at: string
  updated_at: string
}

export interface Category {
  id: string
  seller_id: string | null
  name: string
  slug: string
  description: string
  parent_id: string | null
  sort_order: number
  created_at: string
}

export interface Product {
  id: string
  seller_id: string
  category_id: string | null
  brand: string
  name: string
  description: string
  price: number
  stock: number
  image_url: string
  status: ProductStatus
  is_featured: boolean
  created_at: string
  updated_at: string
  categories?: { id: string; name: string; slug: string } | null
  seller_profiles?: { shop_name: string; shop_status: ShopStatus } | null
}

export interface CartItemWithProduct {
  id: string
  consumer_id: string
  product_id: string
  quantity: number
  created_at: string
  products: Product | null
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string | null
  seller_id: string
  product_name: string
  unit_price: number
  quantity: number
  item_status: OrderStatus
}

export interface Order {
  id: string
  consumer_id: string
  total_amount: number
  status: OrderStatus
  shipping_address: string
  notes: string
  created_at: string
  updated_at: string
  order_items?: OrderItem[]
}

export interface WorkoutExercise {
  name: string
  sets: string
  reps: string
  duration: string
}

export interface WorkoutPlan {
  id: string
  user_id: string
  title: string
  day_label: string
  exercises: WorkoutExercise[]
  completed: boolean
  created_at: string
}

export interface MealIdea {
  id: string
  user_id: string
  title: string
  ingredients: string
  notes: string
  preference_tag: string
  created_at: string
}

export interface TrackerEntry {
  id: string
  user_id: string
  entry_date: string
  entry_type: "water" | "meal"
  label: string
  amount_ml: number
  calories: number
  created_at: string
}

export interface FitnessGoal {
  id: string
  user_id: string
  title: string
  category: string
  target_value: number
  current_value: number
  unit: string
  target_date: string | null
  status: "active" | "completed"
  created_at: string
}

export interface ChatMessageRecord {
  id: string
  session_id: string
  user_id: string
  role: "user" | "assistant"
  content: string
  created_at: string
}

export interface ReportRecord {
  id: string
  reporter_id: string | null
  target_type: ReportTargetType
  target_id: string | null
  subject: string
  details: string
  status: ReportStatus
  created_at: string
}

export interface AdminActivityLog {
  id: string
  admin_id: string | null
  action: string
  target_type: string
  target_id: string | null
  metadata: Record<string, string | number | boolean | null>
  created_at: string
}

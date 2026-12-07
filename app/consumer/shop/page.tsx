import Link from "next/link"
import { Search, ShoppingBag, Store, Tags } from "lucide-react"

import { FormSelect } from "@/components/form-select"
import { VerifiedSellerBadge } from "@/components/shared/verified-seller-badge"
import { AddToCartButton } from "@/components/consumer/add-to-cart-button"
import { ProductImage } from "@/components/product-image"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { formatCurrency, requireRole } from "@/lib/auth"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { Category, Product, SellerProfile } from "@/lib/types/database"

export const dynamic = "force-dynamic"

export default async function ConsumerShopPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string
    category?: string
    sort?: string
    shop?: string
  }>
}) {
  await requireRole(["consumer"])
  const params = await searchParams
  const queryText = params.q?.trim() ?? ""
  const categorySlug = params.category?.trim() ?? ""
  const sort = params.sort ?? "newest"
  const shopId = params.shop?.trim() ?? ""
  const filters = new URLSearchParams()
  if (queryText) filters.set("q", queryText)
  if (sort !== "newest") filters.set("sort", sort)
  const directoryHref =
    "/consumer/shop" + (filters.size ? "?" + filters.toString() : "")

  const supabase = await createSupabaseServerClient()
  let categories: Category[] = []
  let products: Product[] = []
  let shops: SellerProfile[] = []
  let loadError = false
  let selectedShop: SellerProfile | undefined
  let selectedCategory: Category | undefined

  if (supabase) {
    const { data, error } = await supabase
      .from("seller_profiles")
      .select("*, seller_verifications!inner(status)")
      .eq("shop_status", "active")
      .eq("seller_verifications.status", "verified")
      .order("shop_name")
    shops = (data as SellerProfile[] | null) ?? []
    selectedShop = shops.find((shop) => shop.user_id === shopId)
    loadError = Boolean(error)
  } else {
    loadError = true
  }

  if (supabase && selectedShop) {
    const { data: catData, error: categoryError } = await supabase
      .from("categories")
      .select("*")
      .eq("seller_id", selectedShop.user_id)
      .order("sort_order")
    categories = (catData as Category[] | null) ?? []
    loadError = Boolean(categoryError)

    const uncategorized = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("seller_id", selectedShop.user_id)
      .eq("status", "active")
      .is("category_id", null)
    loadError = loadError || Boolean(uncategorized.error)
    if ((uncategorized.count ?? 0) > 0) {
      categories.push({
        id: "__uncategorized",
        seller_id: selectedShop.user_id,
        name: "Uncategorized",
        slug: "__uncategorized",
        description: "Products without a category",
        parent_id: null,
        sort_order: 2147483647,
        created_at: "",
      })
    }
    selectedCategory = categories.find(
      (category) => category.slug === categorySlug
    )

    if (selectedCategory) {
      let prodQuery = supabase
        .from("products")
        .select(
          "*, categories(id, name, slug), seller_profiles!products_seller_profile_fkey(shop_name, shop_status)"
        )
        .eq("status", "active")
        .eq("seller_id", selectedShop.user_id)

      prodQuery =
        selectedCategory.id === "__uncategorized"
          ? prodQuery.is("category_id", null)
          : prodQuery.eq("category_id", selectedCategory.id)

      if (queryText) {
        const safeQueryText = queryText.replace(/[,%.()_"\\]/g, " ").trim()
        prodQuery = prodQuery.or(
          `name.ilike.%${safeQueryText}%,brand.ilike.%${safeQueryText}%,description.ilike.%${safeQueryText}%`
        )
      }

      if (sort === "price-asc") {
        prodQuery = prodQuery.order("price", { ascending: true })
      } else if (sort === "price-desc") {
        prodQuery = prodQuery.order("price", { ascending: false })
      } else {
        prodQuery = prodQuery.order("created_at", { ascending: false })
      }

      const { data: prodData, error: productError } = await prodQuery
      products = (prodData as Product[] | null) ?? []
      loadError = loadError || Boolean(productError)
    }
  }

  if (!selectedShop) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Explore Shops</h1>
          <p className="text-sm text-muted-foreground">
            Choose a shop to browse its fitness products.
          </p>
        </div>
        {loadError ? (
          <Alert variant="destructive">
            <AlertDescription>
              Shops could not be loaded. Please refresh and try again.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {shopId ? (
              <Alert>
                <AlertDescription>
                  This shop is unavailable. Please choose another shop.
                </AlertDescription>
              </Alert>
            ) : null}
            {queryText || categorySlug ? (
              <p className="text-sm text-muted-foreground">
                Your product filters will apply after you choose a shop.
              </p>
            ) : null}
            {shops.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  No shops are available yet.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {shops.map((shop) => {
                  const shopParams = new URLSearchParams(filters)
                  shopParams.set("shop", shop.user_id)
                  return (
                    <Link
                      key={shop.user_id}
                      href={`/consumer/shop?${shopParams.toString()}`}
                      className="group rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <Card className="h-full transition-colors group-hover:border-primary/50">
                        <CardHeader className="gap-3">
                          <div className="flex size-14 items-center justify-center overflow-hidden rounded-lg bg-muted">
                            {shop.logo_url ? (
                              <ProductImage
                                src={shop.logo_url}
                                alt={shop.shop_name}
                                className="size-full object-contain"
                              />
                            ) : (
                              <Store className="size-6 text-primary" />
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <h2 className="font-semibold">{shop.shop_name}</h2>
                            <VerifiedSellerBadge />
                          </div>
                          <p className="line-clamp-3 text-sm text-muted-foreground">
                            {shop.description ||
                              "Browse this shop’s fitness products."}
                          </p>
                        </CardHeader>
                      </Card>
                    </Link>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    )
  }

  if (!selectedCategory) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {selectedShop.shop_name}
          </h1>
          <p className="text-sm text-muted-foreground">
            Choose a category to browse products from this shop.
          </p>
        </div>
        <Button asChild variant="outline" className="self-start">
          <Link href="/consumer/shop">Change shop</Link>
        </Button>
        {loadError ? (
          <Alert variant="destructive">
            <AlertDescription>
              Categories could not be loaded. Please refresh and try again.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {categorySlug ? (
              <Alert>
                <AlertDescription>
                  This category is unavailable in this shop. Please choose
                  another category.
                </AlertDescription>
              </Alert>
            ) : null}
            {categories.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  This shop has no categories yet.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((category) => {
                  const qs = new URLSearchParams({
                    shop: selectedShop.user_id,
                    category: category.slug,
                  })
                  if (queryText) qs.set("q", queryText)
                  if (sort !== "newest") qs.set("sort", sort)
                  return (
                    <Link
                      key={category.id}
                      href={`/consumer/shop?${qs.toString()}`}
                      className="group rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <Card className="h-full transition-colors group-hover:border-primary/50">
                        <CardHeader className="gap-3">
                          <Tags className="size-7 text-primary" />
                          <h2 className="font-semibold">{category.name}</h2>
                          <p className="text-sm text-muted-foreground">
                            {category.description ||
                              "Browse products in this category."}
                          </p>
                        </CardHeader>
                      </Card>
                    </Link>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {selectedCategory.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {selectedShop.shop_name} —{" "}
            {selectedCategory.description ||
              "Browse products in this category."}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/consumer/orders">View My Orders</Link>
        </Button>
      </div>

      <Button asChild variant="outline" className="self-start">
        <Link href={directoryHref}>Change shop</Link>
      </Button>

      {/* Search & Sort Controls */}
      <form
        action="/consumer/shop"
        method="get"
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row"
      >
        <input type="hidden" name="shop" value={selectedShop.user_id} />
        {categorySlug ? (
          <input type="hidden" name="category" value={categorySlug} />
        ) : null}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={queryText}
            placeholder="Search products or brands..."
            className="ps-9"
          />
        </div>
        <FormSelect
          name="sort"
          defaultValue={sort}
          aria-label="Sort products"
          options={[
            { value: "newest", label: "Newest first" },
            { value: "price-asc", label: "Price: Low to High" },
            { value: "price-desc", label: "Price: High to Low" },
          ]}
        />
        <Button type="submit">Apply</Button>
      </form>

      {/* Category Chips */}
      <div className="flex flex-wrap gap-2">
        <Link
          href={`/consumer/shop?${new URLSearchParams({ shop: selectedShop.user_id, ...(queryText ? { q: queryText } : {}), sort }).toString()}`}
        >
          <Badge
            variant={!categorySlug ? "default" : "outline"}
            className="cursor-pointer px-3 py-1"
          >
            All Categories
          </Badge>
        </Link>
        {categories.map((cat) => {
          const active = cat.slug === categorySlug
          const qs = new URLSearchParams()
          qs.set("shop", selectedShop.user_id)
          qs.set("category", cat.slug)
          if (queryText) qs.set("q", queryText)
          if (sort !== "newest") qs.set("sort", sort)
          return (
            <Link key={cat.id} href={`/consumer/shop?${qs.toString()}`}>
              <Badge
                variant={active ? "default" : "outline"}
                className="cursor-pointer px-3 py-1"
              >
                {cat.name}
              </Badge>
            </Link>
          )
        })}
      </div>

      {/* Product Grid */}
      {loadError ? (
        <Alert variant="destructive">
          <AlertDescription>
            Products could not be loaded. Please refresh and try again.
          </AlertDescription>
        </Alert>
      ) : products.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <ShoppingBag className="size-9 text-muted-foreground" />
            <p className="font-medium">No matching products found</p>
            <p className="text-xs text-muted-foreground">
              Try clearing filters or searching another keyword.
            </p>
            <Button asChild variant="outline" className="mt-2">
              <Link href={`/consumer/shop?shop=${selectedShop.user_id}`}>
                Reset filters
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <Card
              key={product.id}
              className="flex flex-col gap-0 overflow-hidden py-0"
            >
              <Link
                href={`/consumer/shop/${product.id}`}
                className="block aspect-4/3 overflow-hidden bg-muted"
              >
                <ProductImage
                  src={product.image_url}
                  alt={product.name}
                  className="size-full transition-transform duration-300 hover:scale-105"
                />
              </Link>
              <CardHeader className="flex-1 gap-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="text-[11px]">
                    {product.categories?.name ?? "Fitness"}
                  </Badge>
                  <span className="text-base font-bold text-primary">
                    {formatCurrency(Number(product.price))}
                  </span>
                </div>
                <Link
                  href={`/consumer/shop/${product.id}`}
                  className="line-clamp-1 font-semibold hover:text-primary"
                >
                  {product.name}
                </Link>
                <p className="text-xs text-muted-foreground">
                  by{" "}
                  <span className="font-medium text-foreground">
                    {product.seller_profiles?.shop_name ?? product.brand}
                  </span>{" "}
                  •{" "}
                  {product.stock > 0
                    ? `${product.stock} in stock`
                    : "Out of stock"}
                </p>
                <p className="line-clamp-2 pt-1 text-xs text-muted-foreground">
                  {product.description}
                </p>
              </CardHeader>
              <CardFooter className="flex-wrap gap-2">
                <AddToCartButton
                  productId={product.id}
                  stock={product.stock}
                  className="flex-1"
                />
                <Button asChild variant="outline">
                  <Link href={`/consumer/shop/${product.id}`}>Details</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

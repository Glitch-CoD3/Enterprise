const PRODUCT_FIELDS =
  "id,category_id,brand_id,product_name,url_slug,description,short_description,price,stock_quantity,status,created_at"
const VARIANT_FIELDS = "id,product_id,colors,sizes,price,stock_quantity"
const PRICING_FIELDS = "product_id,variant_id,base_price,final_price,discount_amount"
const PRICING_SCHEMA_ERRORS = new Set(["42P01", "42703", "PGRST204", "PGRST205"])
const STOP_WORDS = new Set([
  "a", "an", "and", "are", "for", "have", "i", "in", "is", "it", "me", "of",
  "on", "or", "please", "show", "the", "to", "with", "you", "your",
])
const QUERY_SYNONYMS = new Map([
  ["glasses", "sunglasses"],
  ["glass", "sunglasses"],
  ["fragrance", "perfume"],
  ["fragrances", "perfume"],
  ["scent", "perfume"],
  ["scents", "perfume"],
  ["timepiece", "watch"],
  ["timepieces", "watch"],
])

let cachedCatalog = null
let cacheExpiresAt = 0
let pendingCatalogRequest = null

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are required to search the live store catalog.",
    )
  }

  return { url: url.replace(/\/+$/, ""), key }
}

function parseOptions(value) {
  if (Array.isArray(value)) return value.map(String).filter(Boolean)
  if (value == null || value === "") return []
  if (typeof value !== "string") return [String(value)]

  try {
    const parsed = JSON.parse(value)
    if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean)
    if (typeof parsed === "string") return [parsed]
  } catch {
    return value.split(/[|,]/).map((option) => option.trim()).filter(Boolean)
  }
  return []
}

async function fetchRows(config, table, params) {
  const url = new URL(`${config.url}/rest/v1/${table}`)
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value)
  }

  const response = await fetch(url, {
    headers: {
      apikey: config.key,
      Authorization: `Bearer ${config.key}`,
      Accept: "application/json",
    },
  })
  const body = await response.text()
  let result
  try {
    result = body ? JSON.parse(body) : []
  } catch {
    throw new Error(`Supabase returned an invalid response while reading ${table}.`)
  }

  if (!response.ok) {
    const error = new Error(
      `Could not read the store catalog table "${table}" (HTTP ${response.status}): ${result.message || response.statusText}`,
    )
    error.code = result.code
    throw error
  }
  if (!Array.isArray(result)) {
    throw new Error(`Supabase returned an unexpected response while reading ${table}.`)
  }
  return result
}

async function fetchPricingRows(config) {
  try {
    return await fetchRows(config, "catalog_product_prices", {
      select: PRICING_FIELDS,
    })
  } catch (error) {
    if (PRICING_SCHEMA_ERRORS.has(error.code)) {
      console.warn("Catalog pricing table is unavailable; using product and variant prices.", error.message)
      return []
    }
    throw error
  }
}

async function fetchStockReservations(config) {
  const response = await fetch(`${config.url}/rest/v1/rpc/get_active_stock_reservations`, {
    method: "POST",
    headers: {
      apikey: config.key,
      Authorization: `Bearer ${config.key}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: "{}",
  })
  const body = await response.text()
  let result
  try {
    result = body ? JSON.parse(body) : []
  } catch {
    throw new Error("Supabase returned an invalid response while reading active stock reservations.")
  }
  if (!response.ok) {
    throw new Error(
      `Could not read active stock reservations (HTTP ${response.status}): ${result.message || response.statusText}`,
    )
  }
  if (!Array.isArray(result)) {
    throw new Error("Supabase returned an unexpected response for active stock reservations.")
  }
  return result
}

export function buildStoreCatalog({ products, categories, brands, variants, prices, reservations = [] }) {
  const categoriesById = new Map(categories.map((category) => [
    category.id,
    { name: category.category_name, slug: category.url_slug },
  ]))
  const brandsById = new Map(brands.map((brand) => [brand.id, brand.brand_name]))
  const reservedQuantityByStockId = new Map(
    reservations.map((reservation) => [
      `${reservation.product_id}:${reservation.product_variant_id ?? ""}`,
      Number(reservation.quantity),
    ]),
  )
  const pricesByProductId = new Map()
  const pricesByVariantId = new Map()
  for (const price of prices) {
    if (price.variant_id) pricesByVariantId.set(price.variant_id, price)
    else pricesByProductId.set(price.product_id, price)
  }

  const variantsByProductId = new Map()
  for (const variant of variants) {
    const productVariants = variantsByProductId.get(variant.product_id) || []
    const price = pricesByVariantId.get(variant.id)
    productVariants.push({
      colors: parseOptions(variant.colors),
      sizes: parseOptions(variant.sizes),
      price: Number(price?.final_price ?? variant.price ?? 0),
      stock: Math.max(
        0,
        Number(variant.stock_quantity || 0) -
          (reservedQuantityByStockId.get(`${variant.product_id}:${variant.id}`) || 0),
      ),
    })
    variantsByProductId.set(variant.product_id, productVariants)
  }

  return products
    .filter((product) => product.status === "active" && !product.deleted_at)
    .map((product) => {
      const productVariants = variantsByProductId.get(product.id) || []
      const productPrice = pricesByProductId.get(product.id)
      const variantPrices = productVariants.map((variant) => variant.price).filter((price) => price > 0)
      const price = Number(
        productPrice?.final_price ??
        (variantPrices.length ? Math.min(...variantPrices) : product.price ?? 0),
      )
      const stock = productVariants.length
        ? productVariants.reduce((total, variant) => total + variant.stock, 0)
        : Math.max(
            0,
            Number(product.stock_quantity || 0) -
              (reservedQuantityByStockId.get(`${product.id}:`) || 0),
          )

      return {
        id: product.id,
        name: product.product_name,
        slug: product.url_slug,
        description: product.short_description || product.description || "",
        category: categoriesById.get(product.category_id)?.name || "Essentials",
        categorySlug: categoriesById.get(product.category_id)?.slug || "",
        brand: brandsById.get(product.brand_id) || "",
        price,
        stock,
        variants: productVariants,
      }
    })
}

function tokenize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token))
    .map((token) => QUERY_SYNONYMS.get(token) || token)
}

function categorySearchText(category) {
  const normalized = String(category || "").toLowerCase()
  if (normalized.includes("glass") || normalized.includes("sunglass")) {
    return `${category} sunglasses eyewear glasses`
  }
  if (normalized.includes("perfume") || normalized.includes("fragrance")) {
    return `${category} fragrance scent`
  }
  return category
}

export function findRelevantProducts(products, question, { limit = 3, relatedLimit = 3 } = {}) {
  const query = String(question || "").toLowerCase()
  const queryTokens = [...new Set(tokenize(query))]
  if (!queryTokens.length) return { matches: [], related: [] }

  const ranked = products.map((product) => {
    const nameTokens = tokenize(product.name)
    const brandTokens = tokenize(product.brand)
    const categoryTokens = tokenize(categorySearchText(product.category))
    const descriptionTokens = tokenize(product.description)
    let score = 0
    let specificScore = 0
    for (const token of queryTokens) {
      if (nameTokens.includes(token)) {
        score += 5
        if (!categoryTokens.includes(token)) specificScore += 5
      }
      if (brandTokens.includes(token)) {
        score += 4
        specificScore += 4
      }
      if (categoryTokens.includes(token)) score += 4
      if (descriptionTokens.includes(token)) score += 1
    }

    const normalizedName = String(product.name || "").toLowerCase()
    if (normalizedName.length > 3 && query.includes(normalizedName)) score += 12

    return { product, score, specificScore }
  })
    .filter(({ score }) => score >= 4)
    .sort((left, right) => right.score - left.score)

  const specificMatches = ranked.filter(({ specificScore }) => specificScore > 0)
  const matchCandidates = specificMatches.length ? specificMatches : ranked
  const matches = matchCandidates.slice(0, limit).map(({ product }) => product)
  if (!matches.length) return { matches: [], related: [] }

  const selectedIds = new Set(matches.map((product) => product.id))
  const categories = new Set(matches.map((product) => product.category))
  const related = products
    .filter((product) =>
      !selectedIds.has(product.id) &&
      product.stock > 0 &&
      categories.has(product.category),
    )
    .slice(0, relatedLimit)

  return { matches, related }
}

export async function getStoreCatalog() {
  if (cachedCatalog && Date.now() < cacheExpiresAt) return cachedCatalog
  if (pendingCatalogRequest) return pendingCatalogRequest

  pendingCatalogRequest = (async () => {
    const config = getSupabaseConfig()
    const [products, categories, brands, variants, prices, reservations] = await Promise.all([
      fetchRows(config, "products", {
        select: PRODUCT_FIELDS,
        status: "eq.active",
        deleted_at: "is.null",
        order: "created_at.desc",
      }),
      fetchRows(config, "categories", {
        select: "id,category_name,url_slug",
        status: "eq.active",
        deleted_at: "is.null",
      }),
      fetchRows(config, "brands", { select: "id,brand_name" }),
      fetchRows(config, "product_variants", {
        select: VARIANT_FIELDS,
        deleted_at: "is.null",
      }),
      fetchPricingRows(config),
      fetchStockReservations(config),
    ])
    cachedCatalog = buildStoreCatalog({ products, categories, brands, variants, prices, reservations })
    cacheExpiresAt = Date.now() + 60_000
    return cachedCatalog
  })()

  try {
    return await pendingCatalogRequest
  } finally {
    pendingCatalogRequest = null
  }
}

import assert from "node:assert/strict"
import test from "node:test"
import { buildStoreCatalog, findRelevantProducts } from "../src/storeCatalog.js"

const catalog = [
  {
    id: "sunglasses",
    name: "Ray-Ban Classic Sunglasses",
    slug: "ray-ban-classic-sunglasses",
    description: "Black frame",
    category: "Sun-Glass",
    brand: "Ray-Ban",
    price: 700,
    stock: 5,
    variants: [],
  },
  {
    id: "similar-sunglasses",
    name: "Classic Black Frame Sunglasses",
    slug: "classic-black-frame-sunglasses",
    description: "",
    category: "Sun-Glass",
    brand: "Trend",
    price: 500,
    stock: 2,
    variants: [],
  },
  {
    id: "watch",
    name: "Classic Analog Watch",
    slug: "classic-analog-watch",
    description: "",
    category: "Watch",
    brand: "Casio",
    price: 1250,
    stock: 3,
    variants: [],
  },
]

test("matches products by name and returns related in-stock items in the same category", () => {
  const result = findRelevantProducts(catalog, "Do you have Ray-Ban sunglasses?")

  assert.equal(result.matches[0].id, "sunglasses")
  assert.deepEqual(result.related.map((product) => product.id), ["similar-sunglasses"])
})

test("matches category synonyms for product discovery", () => {
  const result = findRelevantProducts(catalog, "show me some glasses")

  assert.equal(result.matches[0].id, "sunglasses")
  assert.equal(result.matches[1].id, "similar-sunglasses")
})

test("does not produce product results for unrelated questions", () => {
  assert.deepEqual(findRelevantProducts(catalog, "What is the capital of France?"), {
    matches: [],
    related: [],
  })
})

test("builds live products using active catalog data and current variant pricing", () => {
  const products = buildStoreCatalog({
    products: [
      {
        id: "p1",
        category_id: "c1",
        brand_id: "b1",
        product_name: "Test Product",
        url_slug: "test-product",
        short_description: "Short details",
        price: 100,
        stock_quantity: 4,
        status: "active",
      },
      {
        id: "p2",
        product_name: "Deleted Product",
        status: "active",
        deleted_at: "2026-01-01",
      },
    ],
    categories: [{ id: "c1", category_name: "Watch", url_slug: "watch" }],
    brands: [{ id: "b1", brand_name: "Example" }],
    variants: [
      { id: "v1", product_id: "p1", price: 120, stock_quantity: 3 },
    ],
    prices: [
      { product_id: "p1", variant_id: "v1", final_price: 90 },
    ],
    reservations: [
      { product_id: "p1", product_variant_id: "v1", quantity: 1 },
    ],
  })

  assert.equal(products.length, 1)
  assert.equal(products[0].price, 90)
  assert.equal(products[0].stock, 2)
  assert.equal(products[0].brand, "Example")
  assert.equal(products[0].categorySlug, "watch")
})

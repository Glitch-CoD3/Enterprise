# E-commerce assistant

The assistant reads active products, categories, brands, stock, and current catalog prices from the shop's Supabase project. Copy the shop's `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` values into the RAG server `.env` as `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. `SUPABASE_ANON_KEY` is also accepted. Use the public/publishable key with the shop's existing public catalog read policies; never expose a service-role key in the browser.

The shop database must allow the public catalog reads already used by the storefront: `products`, `categories`, `brands`, `product_variants`, `get_active_stock_reservations`, and, when installed, `catalog_product_prices`. Product catalog results are cached in memory for up to one minute. Current variant prices, options, and stock reservations are included in product answers.

Keep the Pinecone index limited to store support material such as delivery, payment, returns, and order-help FAQs. Replace `data.pdf` with that store-support document and run `npm run index` to refresh Pinecone. Product names, live prices, and stock come from Supabase instead. The assistant is instructed to decline non-store questions and only recommend products returned by the live catalog search.

Run `npm test` from this folder to verify product catalog mapping and search behavior.

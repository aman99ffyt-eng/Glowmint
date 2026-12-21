-- =============================================================================
-- Optional Sample Seed Data for Kora Studio Storefront
-- Run AFTER 001_initial_schema.sql if you want starter products & reviews.
-- Replace placeholder images with your own ImageKit uploads via /admin.
-- =============================================================================

INSERT INTO public.products (title, slug, description, category, price, compare_price, stock, media_urls, is_live)
VALUES
  (
    'Handloom Mulmul Kurta Set',
    'handloom-mulmul-kurta-set',
    'Breathable 100% handloom cotton mulmul kurta paired with tapered palazzos. Tailored with delicate tonal embroidery, deep side pockets, and a relaxed silhouette crafted for warm Indian days and effortless evenings.',
    'Ethnic Wear',
    2499.00,
    3499.00,
    24,
    '[{"url":"https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=85","type":"image","name":"mulmul-kurta-1.jpg"},{"url":"https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=1000&q=85","type":"image","name":"mulmul-kurta-2.jpg"}]'::jsonb,
    TRUE
  ),
  (
    'Relaxed Linen Overshirt',
    'relaxed-linen-overshirt',
    'Woven from European flax linen and garment-washed for lived-in softness. Features corozo nut buttons, twin chest pockets, and a boxy modern drape that layers cleanly over tees or kurtas.',
    'Menswear',
    1899.00,
    2699.00,
    38,
    '[{"url":"https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1000&q=85","type":"image","name":"linen-overshirt-1.jpg"},{"url":"https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1000&q=85","type":"image","name":"linen-overshirt-2.jpg"}]'::jsonb,
    TRUE
  ),
  (
    'Ivory Chanderi Co-ord Set',
    'ivory-chanderi-co-ord-set',
    'Lightweight silk-cotton Chanderi co-ord set featuring a softly structured collar shirt and wide-leg trousers. Finished with natural sheen and pure cotton lining for all-day comfort.',
    'Co-ords',
    3299.00,
    4499.00,
    16,
    '[{"url":"https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1000&q=85","type":"image","name":"chanderi-coord-1.jpg"},{"url":"https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=85","type":"image","name":"chanderi-coord-2.jpg"}]'::jsonb,
    TRUE
  ),
  (
    'Structured Canvas Tote',
    'structured-canvas-tote',
    'Heavyweight 16oz organic cotton canvas tote reinforced with vegetable-tanned leather straps, magnetic snap closure, and a padded 15-inch laptop sleeve inside.',
    'Accessories',
    1499.00,
    1999.00,
    42,
    '[{"url":"https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=85","type":"image","name":"canvas-tote-1.jpg"}]'::jsonb,
    TRUE
  ),
  (
    'Indigo Block-Print Dress',
    'indigo-block-print-dress',
    'Hand block-printed by third-generation Jaipur artisans using natural indigo dyes. Tiered midi silhouette with adjustable tie waist and concealed pockets.',
    'Ethnic Wear',
    2199.00,
    2999.00,
    19,
    '[{"url":"https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1000&q=85","type":"image","name":"indigo-dress-1.jpg"}]'::jsonb,
    TRUE
  ),
  (
    'Merino Ribbed Knit Polo',
    'merino-ribbed-knit-polo',
    'Fine-gauge breathable knit polo crafted in a muted sandstone palette. Designed with a clean placket-less Johnny collar and tailored ribbed cuffs.',
    'Menswear',
    2099.00,
    2799.00,
    30,
    '[{"url":"https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=85","type":"image","name":"knit-polo-1.jpg"}]'::jsonb,
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

-- Sample admin-seeded social proof reviews
INSERT INTO public.reviews (product_id, user_id, reviewer_name, reviewer_location, rating, comment, media_urls, is_verified_purchase, is_admin_seeded)
SELECT p.id, NULL, 'Rahul Sharma', 'Mumbai', 5,
  'Fabric feels genuinely premium and breathable even in Mumbai humidity. Stitching and drape are much better than anything else at this price point.',
  '[]'::jsonb, TRUE, TRUE
FROM public.products p WHERE p.slug = 'relaxed-linen-overshirt'
AND NOT EXISTS (SELECT 1 FROM public.reviews r WHERE r.product_id = p.id AND r.reviewer_name = 'Rahul Sharma');

INSERT INTO public.reviews (product_id, user_id, reviewer_name, reviewer_location, rating, comment, media_urls, is_verified_purchase, is_admin_seeded)
SELECT p.id, NULL, 'Ananya Iyer', 'Bengaluru', 5,
  'Ordered for a family brunch and received so many compliments! The mulmul is feather-soft and the lining is super comfortable. Arrived neatly packed in 3 days.',
  '[{"url":"https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80","type":"image","name":"review-ananya.jpg"}]'::jsonb,
  TRUE, TRUE
FROM public.products p WHERE p.slug = 'handloom-mulmul-kurta-set'
AND NOT EXISTS (SELECT 1 FROM public.reviews r WHERE r.product_id = p.id AND r.reviewer_name = 'Ananya Iyer');

INSERT INTO public.reviews (product_id, user_id, reviewer_name, reviewer_location, rating, comment, media_urls, is_verified_purchase, is_admin_seeded)
SELECT p.id, NULL, 'Priya Mehta', 'Delhi', 5,
  'True to size with a gorgeous subtle sheen. Wore the Chanderi co-ord on a flight and it barely creased. Already eyeing another colour!',
  '[]'::jsonb, TRUE, TRUE
FROM public.products p WHERE p.slug = 'ivory-chanderi-co-ord-set'
AND NOT EXISTS (SELECT 1 FROM public.reviews r WHERE r.product_id = p.id AND r.reviewer_name = 'Priya Mehta');

INSERT INTO public.reviews (product_id, user_id, reviewer_name, reviewer_location, rating, comment, media_urls, is_verified_purchase, is_admin_seeded)
SELECT p.id, NULL, 'Vikram Nair', 'Kochi', 4,
  'Solid canvas weight and the leather handles feel built to last. Fits my 14-inch MacBook, charger, and water bottle comfortably.',
  '[]'::jsonb, TRUE, TRUE
FROM public.products p WHERE p.slug = 'structured-canvas-tote'
AND NOT EXISTS (SELECT 1 FROM public.reviews r WHERE r.product_id = p.id AND r.reviewer_name = 'Vikram Nair');

-- VYQORA Base Category Seed (safe to run directly in Supabase SQL Editor)
insert into public.categories (name, slug, description, sort_order)
values
  ('Strength Equipment', 'strength-equipment', 'Dumbbells, kettlebells, resistance bands, and home gym essentials', 1),
  ('Gym Accessories', 'gym-accessories', 'Lifting straps, belts, chalk, shakers, and training gloves', 2),
  ('Performance Apparel', 'performance-apparel', 'Breathable training tees, compression gear, and activewear', 3),
  ('Recovery & Mobility', 'recovery-mobility', 'Foam rollers, massage balls, yoga mats, and mobility tools', 4),
  ('Hydration & Nutrition', 'hydration-nutrition', 'Insulated bottles, meal prep containers, and permitted wellness staples', 5)
on conflict (seller_id, slug) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order;

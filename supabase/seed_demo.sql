-- Datos de ejemplo para desarrollo. NO es una migración: se ejecuta a mano con
--   npx supabase db query --remote -f supabase/seed_demo.sql
-- Es idempotente (se puede correr varias veces) y todo usa ids fijos que empiezan con d3.
-- Para borrarlo: delete from auth.users where id = 'd3000000-0000-4000-8000-000000000001';

-- Vendedor de prueba (sin login real; solo para tener una tienda ajena a tu usuario).
insert into auth.users (
  id, instance_id, aud, role, phone, phone_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  'd3000000-0000-4000-8000-000000000001',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', '51900000001', now(),
  '{"provider":"phone","providers":["phone"]}', '{"full_name":"Vivero Demo"}', now(), now()
) on conflict (id) do nothing;

insert into public.tiendas (id, dueno, nombre, descripcion, ciudad, whatsapp, estado)
values (
  'd3000000-0000-4000-8000-000000000010',
  'd3000000-0000-4000-8000-000000000001',
  'Vivero Demo',
  'Tienda de prueba de Mío 10. Aráceas, suculentas y rarezas.',
  'Lima',
  '+51900000001',
  'aprobada'
) on conflict (id) do nothing;

insert into public.productos (id, tienda, titulo, descripcion, categoria, tipo, precio, stock, estado)
values
  ('d3000000-0000-4000-8000-000000000101', 'd3000000-0000-4000-8000-000000000010',
   'Monstera Thai Constellation', 'Esqueje enraizado, 3 hojas. Variegación estable.',
   'Aráceas', 'fijo', 180.00, 1, 'publicado'),
  ('d3000000-0000-4000-8000-000000000102', 'd3000000-0000-4000-8000-000000000010',
   'Philodendron Pink Princess', 'Maceta de 12 cm, hojas con rosado marcado.',
   'Aráceas', 'fijo', 95.00, 3, 'publicado'),
  ('d3000000-0000-4000-8000-000000000103', 'd3000000-0000-4000-8000-000000000010',
   'Anthurium Clarinervium', 'Planta adulta, 5 hojas aterciopeladas.',
   'Aráceas', 'fijo', 120.00, 2, 'publicado'),
  ('d3000000-0000-4000-8000-000000000104', 'd3000000-0000-4000-8000-000000000010',
   'Echeveria Lola', 'Roseta de 8 cm, ideal para principiantes.',
   'Suculentas', 'fijo', 15.00, 10, 'publicado'),
  ('d3000000-0000-4000-8000-000000000105', 'd3000000-0000-4000-8000-000000000010',
   'Calathea Orbifolia', 'Maceta de 14 cm. Le gusta la humedad.',
   'Calatheas', 'fijo', 65.00, 4, 'publicado')
on conflict (id) do nothing;

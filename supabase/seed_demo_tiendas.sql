-- 4 tiendas ficticias más para ver cómo luce la app con varias tiendas. NO es una migración:
--   npx supabase db query --remote -f supabase/seed_demo_tiendas.sql
-- Idempotente; ids fijos que empiezan con d3 (dueños ...0002 a ...0005).
-- Para borrarlas: delete from auth.users where id in (
--   'd3000000-0000-4000-8000-000000000002', 'd3000000-0000-4000-8000-000000000003',
--   'd3000000-0000-4000-8000-000000000004', 'd3000000-0000-4000-8000-000000000005');

insert into auth.users (
  id, instance_id, aud, role, phone, phone_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
select v.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', v.tel, now(),
  '{"provider":"phone","providers":["phone"]}', jsonb_build_object('full_name', v.nombre), now(), now()
from (values
  ('d3000000-0000-4000-8000-000000000002', '51900000002', 'Rosa Quispe'),
  ('d3000000-0000-4000-8000-000000000003', '51900000003', 'Diego Salazar'),
  ('d3000000-0000-4000-8000-000000000004', '51900000004', 'Lucía Torres'),
  ('d3000000-0000-4000-8000-000000000005', '51900000005', 'Martín Huamán')
) as v(id, tel, nombre)
on conflict (id) do nothing;

insert into public.tiendas
  (id, dueno, nombre, descripcion, ciudad, whatsapp, estado, ruc_verificado, promo_texto, descuento_seguidores)
values
  ('d3000000-0000-4000-8000-000000000020', 'd3000000-0000-4000-8000-000000000002',
   'Begonias de la Rosa', 'Begonias maculata, rex y rarezas criadas en Miraflores.', 'Lima',
   '+51900000002', 'aprobada', true, '¡Síguenos y llévate 10% en tu primera compra! 🌸', 10),
  ('d3000000-0000-4000-8000-000000000030', 'd3000000-0000-4000-8000-000000000003',
   'Selva Urbana', 'Aráceas grandes para tu sala: monsteras, philodendros y más.', 'Arequipa',
   '+51900000003', 'aprobada', false, null, 0),
  ('d3000000-0000-4000-8000-000000000040', 'd3000000-0000-4000-8000-000000000004',
   'Carnívoras Perú', 'Dioneas, nepenthes y droseras. Envíos con cuidado a todo el Perú.', 'Cusco',
   '+51900000004', 'aprobada', true, 'Envíos a todo el Perú los martes y viernes 🪰', 0),
  ('d3000000-0000-4000-8000-000000000050', 'd3000000-0000-4000-8000-000000000005',
   'El Rincón Suculento', 'Suculentas y cactus para principiantes y coleccionistas.', 'Piura',
   '+51900000005', 'aprobada', false, '15% para seguidores en tu primer pedido 🌵', 15)
on conflict (id) do nothing;

-- Verificación aprobada (fotos ficticias: solo para que figure como verificada).
insert into public.verificaciones
  (tienda, nombre_completo, dni, ruc, dni_frente_path, dni_reverso_path, selfie_path, estado, consentimiento_en, revisado_en)
select t.id::uuid, t.nombre, t.dni, t.ruc, 'demo/dni_frente.jpg', 'demo/dni_reverso.jpg', 'demo/selfie.jpg',
  'aprobada', now(), now()
from (values
  ('d3000000-0000-4000-8000-000000000020', 'Rosa Quispe Mamani', '40000002', '10400000021'),
  ('d3000000-0000-4000-8000-000000000030', 'Diego Salazar Ríos', '40000003', null),
  ('d3000000-0000-4000-8000-000000000040', 'Lucía Torres Vega', '40000004', '10400000041'),
  ('d3000000-0000-4000-8000-000000000050', 'Martín Huamán Cruz', '40000005', null)
) as t(id, nombre, dni, ruc)
where not exists (select 1 from public.verificaciones v where v.tienda = t.id::uuid);

insert into public.productos (id, tienda, titulo, descripcion, categoria, tipo, precio, stock, estado, envios)
values
  ('d3000000-0000-4000-8000-000000000201', 'd3000000-0000-4000-8000-000000000020',
   'Begonia Maculata', 'Maceta de 14 cm, hojas con lunares plateados. Planta sana y enraizada.',
   'Begonias', 'fijo', 45.00, 3, 'publicado', '{motorizado,solo_lima}'),
  ('d3000000-0000-4000-8000-000000000301', 'd3000000-0000-4000-8000-000000000030',
   'Monstera Deliciosa XL', 'Planta adulta de 1 m con hojas fenestradas. Incluye tutor de musgo.',
   'Monsteras', 'fijo', 220.00, 1, 'publicado', '{auto,agencias_buses,todo_peru}'),
  ('d3000000-0000-4000-8000-000000000401', 'd3000000-0000-4000-8000-000000000040',
   'Dionaea Muscipula', 'Venus atrapamoscas adulta con 6 trampas. Va con instrucciones de riego.',
   'Carnívoras', 'fijo', 38.00, 5, 'publicado', '{olva,shalom,todo_peru}'),
  ('d3000000-0000-4000-8000-000000000501', 'd3000000-0000-4000-8000-000000000050',
   'Echeveria Perle von Nürnberg', 'Roseta lila de 10 cm. Ideal para principiantes.',
   'Suculentas', 'fijo', 18.00, 8, 'publicado', '{motorizado,olva,todo_peru}')
on conflict (id) do nothing;

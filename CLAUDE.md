# Mío 10

App móvil de marketplace de plantas para Perú, inspirada en Palmstreet (EE.UU.). Proveedores se registran y tienen su tienda virtual; los usuarios compran o pujan desde la app.

## Cómo trabajar conmigo

- Responde en español y de forma concisa.
- Prefiero ediciones directas y puntuales, no reescrituras completas de archivos.
- Si algo del alcance no está definido aquí, decide con criterio, di tu suposición en una línea y sigue; no te quedes bloqueado preguntando.

## Alcance

- **MVP sin lives.** El video en vivo queda para una fase posterior.
- La app es nativa (no una página web).
- Roles: comprador, vendedor, admin.
- Los vendedores verifican su identidad (DNI, selfie con DNI y RUC opcional) y un admin aprueba, rechaza o suspende la tienda desde pantallas admin en la app (`perfiles.rol = 'admin'`). Sin validación automática con RENIEC por ahora.
- La moderación de reportes se hace desde el panel admin de la app (Panel > Reportes).

## Stack

- **App:** React Native con Expo. Android primero, iOS después.
- **Backend:** Supabase (Auth con OTP por teléfono y Google, Postgres con RLS, Storage para fotos, Realtime, Edge Functions, `pg_cron`).
- **Notificaciones push:** Expo Notifications / FCM.

## Marca

- **Nombre:** Mío 10 (en tiendas y dominios, "Mio 10" sin tilde). Viene de los lives de TikTok: el primero que escribe "mío" más el precio se lleva la planta.
- **Logo:** concepto "1B Monstera": burbuja de comentario con forma de hoja de monstera, texto "Mío" en crema y una insignia con el "10" en contraste invertido (crema con borde y número verdes).
- **Ícono de la app:** versión invertida del logo: hoja crema sobre fondo verde, "Mío" en verde y la insignia "10" en verde oscuro. Fondo a sangre completa (las tiendas redondean las esquinas).
- **Lienzo de diseño con los conceptos:** https://claude.ai/artifact/2aijwGkpeWUxwearW2kPEE

### Paleta

| Uso | Color |
| --- | --- |
| Verde Mío (principal) | `#1FA34A` |
| Verde profundo (textos, fondos oscuros) | `#0F3D2E` |
| Degradado de la hoja | `#2FA85A` a `#0F5A3A` |
| Coral (botón de acción y precios) | `#FF5A36` |
| Crema (fondo) | `#FFF8EC` |
| Amarillo (ofertas, "últimas unidades") | `#FFD23F` |

Cuida el contraste: texto crema sobre verde o coral solo en tamaños grandes o en negrita.

### Tipografía y tono

- Plus Jakarta Sans (700/800) para títulos (antes Nunito, se cambió por verse muy informal); la sans del sistema para el texto. Tamaños contenidos: texto 13-15, títulos 17-22.
- Tono cercano y rápido, de comunidad coleccionista; tuteo, frases cortas.
- Frases de marca: "Di mío. Llévatela." / "Dile ¡Mío! a tu próxima planta."

## El botón ¡Mío!

Es la acción principal de la app y siempre es coral:

- En **venta directa** compra el producto.
- En **subasta** puja.
- Al tocarlo: vibración y una animación corta de confeti verde.
- Un producto de venta directa con stock 1 funciona como "drop relámpago": el primero que toca ¡Mío! se lo lleva.

## Pantallas del MVP

**Comprador**

1. Login (OTP por teléfono o Google)
2. Inicio: feed de plantas (venta directa y subastas), filtros por categoría, "terminan pronto"
3. Detalle de producto: fotos, precio, botón ¡Mío!, temporizador, historial de pujas, tienda
4. Tienda del vendedor: perfil, catálogo, reseñas
5. Checkout: dirección, pago con Yape/Plin con captura del voucher, un pedido por vendedor
6. Mis pedidos y seguimiento
7. Mis pujas (activas, ganadas, perdidas)
8. Notificaciones
9. Perfil y ajustes: reportar, bloquear, borrar cuenta

**Vendedor**

1. Registro de tienda y verificación (estado: pendiente, aprobada, suspendida)
2. Mis productos: crear y editar con fotos, stock y tipo (fijo o subasta)
3. Pedidos recibidos: confirmar pago, marcar enviado con código de seguimiento
4. Editar tienda

## Modelo de datos (Supabase)

- `perfiles`: id, nombre, teléfono, rol
- `tiendas`: dueño, nombre, logo, descripción, ciudad, WhatsApp, estado
- `productos`: tienda, título, descripción, categoría, fotos, tipo (`fijo` | `subasta`), precio, stock, estado
- `subastas`: producto, precio base, incremento, cierra_en, puja actual, postor actual, estado
- `pujas`: subasta, usuario, monto, fecha
- `ordenes`: comprador, tienda, total, estado (`pendiente_pago`, `en_validacion`, `pagado`, `enviado` = "En camino", `entregado`, `cancelado`, `anulado` por bloqueo), dirección, voucher, tracking
- `orden_items`: orden, producto, cantidad, precio unitario
- `verificaciones`: tienda, nombre completo, DNI, RUC, fotos (bucket privado `identidad`), estado (`pendiente`, `aprobada`, `rechazada`), motivo de rechazo
- `resenas`, `reportes`, `bloqueos`, `push_tokens`

## Reglas de negocio clave

- **¡Mío! en venta directa:** una función RPC resta el stock de forma atómica y crea la orden.
- **¡Mío! en subasta:** una función RPC valida que la puja supere la actual más el incremento y que la subasta siga abierta. Nada de validar pujas solo en el frontend.
- **Cierre de subasta:** `pg_cron` cierra la subasta y crea una orden `pendiente_pago` con plazo (por ejemplo, 24 horas). Si el ganador no paga, la orden pasa al siguiente postor.
- **RLS:** el vendedor solo ve su tienda y sus pedidos; el comprador solo sus órdenes y pujas.
- **Pagos (MVP):** Yape/Plin directo al vendedor con voucher, confirmado por el vendedor. Culqi o Niubiz con split de pagos queda para después.
- **Contacto comprador-vendedor:** botón que abre WhatsApp.
- **Push:** "te superaron en la puja", "ganaste", "nuevo pedido".

## Requisitos de las tiendas de apps

Por tener contenido de usuarios: reportar, bloquear, términos de uso y borrar cuenta desde la app.

## Fases

1. Tiendas y venta a precio fijo.
2. Pujas con temporizador (en pausa: por ahora la prioridad es pulir la compra y venta a precio fijo).
3. Pagos dentro de la app (con split) y reseñas.
4. Lives (video con LiveKit o Agora).

## Pendientes fuera del código

- Verificar disponibilidad de "Mio 10": Indecopi, Google Play, App Store, dominio (.pe y .com) y usuarios de Instagram y TikTok (por ejemplo, @mio10pe).
- Antes de manejar y repartir pagos entre vendedores, consultar el tema legal y de custodia de dinero de terceros.
- Revisar los requisitos de SENASA para el envío de plantas entre regiones.

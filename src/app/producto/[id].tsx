import { Link, router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BannerPromo } from '@/components/BannerPromo';
import { BotonFavorito } from '@/components/BotonFavorito';
import { BarraCabecera } from '@/components/BarraCabecera';
import { HojaAcciones, type Accion } from '@/components/HojaAcciones';
import { BotonMio } from '@/components/BotonMio';
import { lanzarConfeti } from '@/components/CapaConfeti';
import { Boton } from '@/components/Formulario';
import { Icono } from '@/components/Icono';
import { GaleriaFotos } from '@/components/GaleriaFotos';
import { HojaReporte } from '@/components/HojaReporte';
import { accionesAdmin } from '@/components/OpcionesAdmin';
import { compartir } from '@/lib/compartir';
import { useEsAdmin } from '@/hooks/useEsAdmin';
import { FotoProducto } from '@/components/FotoProducto';
import { EtiquetasEnvio } from '@/components/Envios';
import { Estrellas, BotonSeguirChico, Sellos, TarjetaResena } from '@/components/Social';
import { useAuth } from '@/lib/auth';
import { useSeguidos } from '@/lib/seguidos';
import { useCarrito } from '@/lib/carrito';
import { bloquear, claveReporte, misReportesAbiertos, type TipoReporte } from '@/lib/moderacion';
import { textoCuenta, useCuentaRegresiva } from '@/hooks/useCuentaRegresiva';
import { comprar, formatoPrecio, obtenerProducto, registrarVista, type ProductoDetalle } from '@/lib/productos';
import { opcionesEnvio } from '@/lib/envios';
import { descuentoUsado, listarResenas, type Resena } from '@/lib/social';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';
import { alerta } from '@/components/Dialogo';

const PESTANAS = { descripcion: 'Descripción', envio: 'Envío y políticas', resenas: 'Reseñas' } as const;
type Pestana = keyof typeof PESTANAS;

// TODO: temporizador e historial de pujas (fase 2).
export default function Producto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const carrito = useCarrito();
  // Android a borde completo: la barra de navegación se dibuja encima de la app.
  const { bottom } = useSafeAreaInsets();
  const [producto, setProducto] = useState<ProductoDetalle | null>(null);
  // Un admin no compra ni reporta: ve opciones de moderación.
  const esAdmin = useEsAdmin();
  const [cargando, setCargando] = useState(true);
  const [comprando, setComprando] = useState(false);
  const [reporte, setReporte] = useState<{ tipo: TipoReporte; id: string } | null>(null);
  const [reportados, setReportados] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState(false);
  // Para la promo de la tienda: si ya usó su descuento de seguidor (si la sigue, lo dice el store).
  const [usado, setUsado] = useState(false);
  const seguidos = useSeguidos();
  const [cantidad, setCantidad] = useState(1);
  const [pestana, setPestana] = useState<Pestana>('descripcion');
  const [resenas, setResenas] = useState<Resena[] | null>(null);

  useEffect(() => {
    obtenerProducto(id)
      .then((p) => {
        setProducto(p);
        const tiendaId = p?.tiendas?.id;
        if (session && tiendaId && p.tiendas!.descuento_seguidores > 0) {
          descuentoUsado(tiendaId).then(setUsado).catch(console.warn);
        }
      })
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
    if (session) misReportesAbiertos().then(setReportados);
  }, [id, session]);

  // Una vista por visita al detalle (para las estadísticas de la tienda).
  useEffect(() => {
    registrarVista(id);
  }, [id]);

  // Drop programado: borrador con fecha. Al llegar a cero se consulta hasta que el cron lo publique.
  const esDrop = producto?.estado === 'borrador' && !!producto.publica_en;
  const falta = useCuentaRegresiva(esDrop ? producto.publica_en : null);
  const esperandoDrop = esDrop && falta === 0;
  useEffect(() => {
    if (!esperandoDrop) return;
    const intervalo = setInterval(() => {
      obtenerProducto(id)
        .then((p) => {
          if (p && p.estado !== 'borrador') setProducto(p);
        })
        .catch(console.warn);
    }, 10000);
    return () => clearInterval(intervalo);
  }, [esperandoDrop, id]);

  if (cargando) {
    return <ActivityIndicator style={styles.centro} color={colors.verde} />;
  }
  if (!producto) {
    return <Text style={[styles.centro, styles.texto]}>Esta planta ya no está disponible.</Text>;
  }

  const esMio = producto.tiendas?.dueno === session?.user.id;
  const disponible = producto.estado === 'publicado' && producto.stock > 0 && !esMio && !esAdmin;
  // Si el stock bajó mientras miraba, la cantidad elegida se ajusta.
  const cant = Math.max(1, Math.min(cantidad, producto.stock));

  async function decirMio() {
    if (!session) {
      // Al iniciar sesión, el login se cierra y vuelve a este producto.
      router.push('/login');
      return;
    }
    setComprando(true);
    try {
      const ordenId = await comprar(producto!.id, cant);
      lanzarConfeti();
      router.replace(`/checkout/${ordenId}`);
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo completar la compra.');
      obtenerProducto(id).then(setProducto); // refresca el stock
    } finally {
      setComprando(false);
    }
  }

  function agregarAlCarrito() {
    const p = producto!;
    if (!p.tiendas) return;
    carrito.agregar({
      producto: p.id,
      tienda: p.tiendas.id,
      tiendaNombre: p.tiendas.nombre,
      titulo: p.titulo,
      precio: p.precio,
      foto: p.fotos[0],
      stock: p.stock,
      cantidad: cant,
    });
    alerta('Agregado al carrito', `${p.titulo} está en tu carrito.`, [
      { text: 'Seguir mirando', style: 'cancel' },
      { text: 'Ver carrito', onPress: () => router.push('/carrito') },
    ]);
  }

  function abrirPestana(p: Pestana) {
    setPestana(p);
    // Las reseñas de la tienda se piden recién al abrir su pestaña.
    if (p === 'resenas' && resenas === null && producto?.tiendas) {
      listarResenas(producto.tiendas.id, 10)
        .then(setResenas)
        .catch((e) => {
          console.warn(e);
          setResenas([]);
        });
    }
  }

  // Solo se ofrece lo que aún no reportó (un reporte abierto por objetivo).
  const productoReportado = reportados.has(claveReporte('producto', producto.id));
  const tiendaReportada = !producto.tiendas || reportados.has(claveReporte('tienda', producto.tiendas.id));

  function bloquearTienda() {
    const t = producto!.tiendas;
    if (!t) return;
    alerta(`¿Bloquear ${t.nombre}?`, 'No verás sus plantas y no podrán venderte. Puedes desbloquear desde tu perfil.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Bloquear',
        style: 'destructive',
        onPress: async () => {
          try {
            await bloquear(t.dueno);
            // Con el bloqueo, la RLS ya no muestra sus productos: se vuelve al feed.
            router.back();
          } catch (e) {
            alerta('Ups', e instanceof Error ? e.message : 'No se pudo bloquear.');
          }
        },
      },
    ]);
  }

  // Menú ⋯: la dueña edita, un admin modera y los demás reportan o bloquean.
  const p = producto;
  const acciones: Accion[] = [];
  if (esMio) {
    acciones.push({
      icono: 'editar',
      texto: 'Editar producto',
      onPress: () => router.push(`/vendedor/productos/${p.id}`),
    });
  } else if (esAdmin && p.tiendas) {
    acciones.push(
      ...accionesAdmin({
        tiendaId: p.tiendas.id,
        dueno: p.tiendas.dueno,
        producto: { id: p.id, visible: p.estado === 'publicado' || esDrop, oculto: p.oculto_por_admin },
        onOculto: () => setProducto({ ...p, estado: 'archivado', oculto_por_admin: true, publica_en: null }),
        onLiberado: () => setProducto({ ...p, estado: 'borrador', oculto_por_admin: false }),
      }),
    );
  } else if (session) {
    if (!productoReportado) {
      acciones.push({
        icono: 'reportar',
        texto: 'Reportar producto',
        peligro: true,
        onPress: () => setReporte({ tipo: 'producto', id: p.id }),
      });
    }
    if (!tiendaReportada && p.tiendas) {
      const tiendaId = p.tiendas.id;
      acciones.push({
        icono: 'reportar',
        texto: 'Reportar tienda',
        peligro: true,
        onPress: () => setReporte({ tipo: 'tienda', id: tiendaId }),
      });
    }
    if (p.tiendas)
      acciones.push({ icono: 'bloquear', texto: 'Bloquear tienda', peligro: true, onPress: bloquearTienda });
  }

  return (
    <View style={styles.pantalla}>
      <Stack.Screen
        options={{
          title: producto.titulo,
          headerRight: () => (
            <BarraCabecera
              onCompartir={() => compartir('producto', p.id, p.titulo)}
              onMas={acciones.length ? () => setMenu(true) : undefined}
            />
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.contenido}>
        <GaleriaFotos fotos={producto.fotos} />
        <View style={styles.info}>
          <View style={styles.filaTitulo}>
            <Text style={[styles.titulo, styles.flex]}>{producto.titulo}</Text>
            {!esMio && !esAdmin && <BotonFavorito producto={producto.id} tamano={26} />}
          </View>
          <Text style={styles.precio}>{formatoPrecio(producto.precio)}</Text>
          <Text style={styles.stock}>
            {producto.stock === 0
              ? 'Agotado'
              : producto.stock === 1
                ? '¡Solo queda 1! Toca ¡Mío! y es tuya.'
                : `${producto.stock} disponibles`}
          </Text>
          {producto.tiendas && (
            // Seguir va fuera del enlace, como hermano: dentro, el toque se lo lleva el enlace a la tienda.
            <View style={styles.tarjetaTienda}>
              <Link href={`/tienda/${producto.tiendas.id}`} asChild>
                <Pressable style={styles.enlaceTienda} accessibilityLabel={`Ver la tienda ${producto.tiendas.nombre}`}>
                  <FotoProducto ruta={producto.tiendas.logo_path ?? undefined} style={styles.logoTienda} />
                  <View style={styles.flex}>
                    <View style={styles.filaTienda}>
                      <Text style={styles.nombreTienda} numberOfLines={1}>
                        {producto.tiendas.nombre}
                      </Text>
                      <Sellos tienda={producto.tiendas} />
                    </View>
                    <View style={styles.filaTienda}>
                      <Text style={styles.pastilla}>
                        {producto.tiendas.calificacion != null ? producto.tiendas.calificacion.toFixed(1) : 'Nueva'}{' '}
                        <Text style={{ color: colors.amarillo }}>★</Text>
                      </Text>
                      <Text style={styles.pastilla}>
                        {producto.tiendas.num_ventas} {producto.tiendas.num_ventas === 1 ? 'venta' : 'ventas'}
                      </Text>
                    </View>
                  </View>
                  {(esMio || esAdmin) && <Icono nombre="siguiente" tamano={22} color={colors.textoTenue} />}
                </Pressable>
              </Link>
              {!esMio && !esAdmin && (
                <BotonSeguirChico
                  tienda={{
                    id: producto.tiendas.id,
                    nombre: producto.tiendas.nombre,
                    descuento: producto.tiendas.descuento_seguidores,
                    mensaje: producto.tiendas.promo_texto,
                  }}
                />
              )}
            </View>
          )}
          {producto.tiendas && (
            <BannerPromo
              compacto
              descuento={producto.tiendas.descuento_seguidores}
              texto={producto.tiendas.promo_texto}
              estado={
                esMio || esAdmin ? 'vista' : usado ? 'usado' : seguidos.has(producto.tiendas.id) ? 'listo' : 'invitar'
              }
            />
          )}
          <View style={styles.pestanas}>
            {(Object.keys(PESTANAS) as Pestana[]).map((p) => (
              <Pressable
                key={p}
                onPress={() => abrirPestana(p)}
                style={[styles.pestana, pestana === p && styles.pestanaActiva]}
                accessibilityRole="tab"
                accessibilityState={{ selected: pestana === p }}>
                <Text style={[styles.textoPestana, pestana === p && styles.textoPestanaActiva]}>{PESTANAS[p]}</Text>
              </Pressable>
            ))}
          </View>
          {pestana === 'descripcion' && (
            <Text style={styles.texto}>{producto.descripcion || 'La tienda no agregó una descripción.'}</Text>
          )}
          {pestana === 'envio' && (
            <View style={styles.resenas}>
              <EtiquetasEnvio opciones={opcionesEnvio(producto.envios)} />
              {producto.politicas_envio ? (
                <Text style={styles.texto}>{producto.politicas_envio}</Text>
              ) : (
                opcionesEnvio(producto.envios).length === 0 && (
                  <Text style={styles.texto}>
                    La tienda no detalló sus políticas de envío. Coordina con ella por WhatsApp desde tu pedido.
                  </Text>
                )
              )}
            </View>
          )}
          {pestana === 'resenas' &&
            (resenas === null ? (
              <ActivityIndicator color={colors.verde} />
            ) : resenas.length === 0 ? (
              <Text style={styles.texto}>Esta tienda aún no tiene reseñas.</Text>
            ) : (
              <View style={styles.resenas}>
                {producto.tiendas && (
                  <View style={styles.filaTienda}>
                    <Estrellas valor={producto.tiendas.calificacion ?? 0} tamano={18} />
                    <Text style={styles.texto}>
                      {producto.tiendas.calificacion?.toFixed(1)} · {producto.tiendas.num_resenas}{' '}
                      {producto.tiendas.num_resenas === 1 ? 'reseña' : 'reseñas'} de la tienda
                    </Text>
                  </View>
                )}
                {resenas.map((r) => (
                  <TarjetaResena key={r.id} resena={r} />
                ))}
              </View>
            ))}
        </View>
      </ScrollView>
      <View style={[styles.barra, { paddingBottom: 16 + bottom }]}>
        {esMio ? (
          <Text style={styles.texto}>Este producto es de tu tienda.</Text>
        ) : esAdmin ? (
          <Text style={styles.texto}>
            {producto.oculto_por_admin
              ? 'Producto oculto por un admin.'
              : esDrop
                ? `Drop programado: sale en ${textoCuenta(falta)}.`
                : producto.estado === 'publicado'
                  ? 'Vista de admin: esta cuenta no compra.'
                  : 'Producto no publicado.'}
          </Text>
        ) : esDrop ? (
          <View style={styles.drop}>
            <Text style={styles.cuentaDrop}>
              {esperandoDrop ? '🔥 ¡Está saliendo!' : `🔥 Sale en ${textoCuenta(falta)}`}
            </Text>
            <Text style={[styles.texto, styles.centrado]}>
              {esperandoDrop
                ? 'En unos segundos podrás decir ¡Mío!'
                : 'Guárdala con ❤️ y te avisamos 10 minutos antes. El primero que dice ¡Mío! se la lleva.'}
            </Text>
          </View>
        ) : comprando ? (
          <ActivityIndicator color={colors.coral} />
        ) : (
          <>
            {disponible && producto.stock > 1 && (
              <View style={styles.selector}>
                <Pressable
                  style={[styles.paso, cant <= 1 && styles.pasoInactivo]}
                  disabled={cant <= 1}
                  onPress={() => setCantidad(cant - 1)}
                  hitSlop={8}>
                  <Text style={styles.textoPaso}>−</Text>
                </Pressable>
                <Text style={styles.cantidad}>{cant}</Text>
                <Pressable
                  style={[styles.paso, cant >= producto.stock && styles.pasoInactivo]}
                  disabled={cant >= producto.stock}
                  onPress={() => setCantidad(cant + 1)}
                  hitSlop={8}>
                  <Text style={styles.textoPaso}>+</Text>
                </Pressable>
                {cant > 1 && <Text style={styles.total}>Total {formatoPrecio(producto.precio * cant)}</Text>}
              </View>
            )}
            <View style={styles.acciones}>
              <View style={styles.flex}>
                <Boton
                  texto="Al carrito"
                  icono="carrito"
                  variante="secundario"
                  onPress={agregarAlCarrito}
                  deshabilitado={!disponible}
                />
              </View>
              <View style={styles.flex}>
                <BotonMio onPress={decirMio} deshabilitado={!disponible} />
              </View>
            </View>
          </>
        )}
      </View>
      <HojaAcciones visible={menu} acciones={acciones} onCerrar={() => setMenu(false)} />
      <HojaReporte
        objetivo={reporte}
        onCerrar={() => setReporte(null)}
        onReportado={(clave) => setReportados((r) => new Set(r).add(clave))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.fondo },
  centro: { flex: 1, textAlign: 'center', textAlignVertical: 'center', backgroundColor: colors.fondo },
  drop: { alignItems: 'center', gap: 4 },
  centrado: { textAlign: 'center' },
  cuentaDrop: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    color: colors.coral,
    fontVariant: ['tabular-nums'],
  },
  contenido: { paddingBottom: 24 },
  info: { padding: 14, gap: 6 },
  filaTitulo: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  titulo: { ...tipografia.subtitulo, fontSize: 17, color: colors.texto },
  precio: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: colors.coral },
  stock: { fontSize: 13, fontWeight: '700', color: colors.texto },
  tienda: { fontSize: 14, fontWeight: '700', color: colors.verde },
  texto: { fontSize: 13, color: colors.texto, lineHeight: 18 },
  flex: { flex: 1, gap: 4 },
  enlaceTienda: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  tarjetaTienda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.superficie,
    borderWidth: 1,
    borderColor: colors.borde,
    borderRadius: 16,
    padding: 12,
    marginTop: 4,
  },
  logoTienda: { width: 40, height: 40, borderRadius: 20 },
  filaTienda: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  nombreTienda: { flexShrink: 1, fontFamily: 'PlusJakartaSans_700Bold', fontSize: 14, color: colors.texto },
  pastilla: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.texto,
    backgroundColor: colors.superficieAlta,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  pestanas: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.borde, marginTop: 8 },
  pestana: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  pestanaActiva: { borderBottomColor: colors.verde },
  textoPestana: { fontSize: 13, fontWeight: '700', color: colors.textoSuave },
  textoPestanaActiva: { color: colors.texto },
  resenas: { gap: 10 },
  insignias: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  insignia: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.texto,
    backgroundColor: colors.tinteVerde,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  selector: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 12 },
  paso: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.verde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pasoInactivo: { opacity: 0.3 },
  textoPaso: { fontSize: 18, fontWeight: '800', color: colors.verde, lineHeight: 23 },
  cantidad: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    color: colors.texto,
    minWidth: 28,
    textAlign: 'center',
  },
  total: { fontSize: 14, fontWeight: '800', color: colors.coral },
  acciones: { flexDirection: 'row', gap: 12, alignSelf: 'stretch', alignItems: 'center' },
  barra: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.borde,
    backgroundColor: colors.fondo,
    alignItems: 'center',
    minHeight: 88,
    justifyContent: 'center',
  },
});

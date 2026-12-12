import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Fondo } from '@/components/Fondo';
import { FotoProducto } from '@/components/FotoProducto';
import { HojaReporte } from '@/components/HojaReporte';
import { accionesAdmin } from '@/components/OpcionesAdmin';
import { BannerPromo } from '@/components/BannerPromo';
import { BarraCabecera } from '@/components/BarraCabecera';
import { HojaAcciones, type Accion } from '@/components/HojaAcciones';
import { compartir } from '@/lib/compartir';
import { useEsAdmin } from '@/hooks/useEsAdmin';
import { Icono } from '@/components/Icono';
import { BotonSeguir, esDestacada, Estadisticas, TarjetaResena } from '@/components/Social';
import { TarjetaProducto } from '@/components/TarjetaProducto';
import { useAuth } from '@/lib/auth';
import { useSeguidos } from '@/lib/seguidos';
import {
  hayBloqueo,
  listarProductosTienda,
  obtenerTienda,
  type ProductoFeed,
  type TiendaPublica,
} from '@/lib/productos';
import { bloquear, claveReporte, misReportesAbiertos, type TipoReporte } from '@/lib/moderacion';
import { descuentoUsado, listarResenas, type Resena } from '@/lib/social';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';
import { useMargenInferior } from '@/hooks/useMargenInferior';
import { alerta } from '@/components/Dialogo';

export default function Tienda() {
  const margen = useMargenInferior();
  // Ancho fijo de columna: la última planta, si queda sola, no ocupa toda la fila.
  const anchoCelda = (useWindowDimensions().width - 12 * 2 - 10) / 2;
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [tienda, setTienda] = useState<TiendaPublica | null>(null);
  const [productos, setProductos] = useState<ProductoFeed[]>([]);
  const [resenas, setResenas] = useState<Resena[]>([]);
  const siguiendo = useSeguidos().has(id);
  const [bloqueada, setBloqueada] = useState(false);
  // Un admin no sigue, reporta ni bloquea: ve opciones de moderación (y también tiendas no aprobadas).
  const esAdmin = useEsAdmin();
  const [reportada, setReportada] = useState(false);
  const [reporte, setReporte] = useState<{ tipo: TipoReporte; id: string } | null>(null);
  const [usado, setUsado] = useState(false);
  const [menu, setMenu] = useState(false);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const t = await obtenerTienda(id);
      setTienda(t);
      if (t) {
        // hay_bloqueo, reportes y descuento son solo para usuarios con sesión.
        const [lista, bloqueo, opiniones, reportes, yaUsado] = await Promise.all([
          listarProductosTienda(id),
          session ? hayBloqueo(t.dueno) : Promise.resolve(false),
          listarResenas(id),
          session ? misReportesAbiertos() : Promise.resolve(new Set<string>()),
          session ? descuentoUsado(id) : Promise.resolve(false),
        ]);
        setUsado(yaUsado);
        setReportada(reportes.has(claveReporte('tienda', id)));
        setProductos(lista);
        setBloqueada(bloqueo);
        setResenas(opiniones);
      }
    } catch (e) {
      console.warn(e);
    } finally {
      setCargando(false);
    }
  }, [id, session]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  if (cargando && !tienda) {
    return <ActivityIndicator style={styles.centro} color={colors.verde} />;
  }
  if (!tienda || bloqueada || (tienda.estado !== 'aprobada' && tienda.dueno !== session?.user.id && !esAdmin)) {
    return <Text style={[styles.centro, styles.textoVacio]}>Esta tienda no está disponible.</Text>;
  }

  const t = tienda;
  const esMia = t.dueno === session?.user.id;

  function cambiarSeguimiento(sigue: boolean) {
    // El contador lo actualiza la base; aquí se refleja al instante.
    setTienda((x) => (x ? { ...x, num_seguidores: Math.max(0, x.num_seguidores + (sigue ? 1 : -1)) } : x));
  }

  function bloquearTienda() {
    alerta(
      `¿Bloquear ${t.nombre}?`,
      'No verás sus plantas y no podrán venderte. Puedes desbloquear desde tu perfil.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Bloquear',
          style: 'destructive',
          onPress: async () => {
            try {
              await bloquear(t.dueno);
              // Con el bloqueo, la RLS ya no muestra la tienda: se vuelve atrás.
              router.back();
            } catch (e) {
              alerta('Ups', e instanceof Error ? e.message : 'No se pudo bloquear.');
            }
          },
        },
      ],
    );
  }

  // Menú ⋯: la dueña edita, un admin modera y los demás reportan o bloquean.
  const acciones: Accion[] = esMia
    ? [
        { icono: 'editar', texto: 'Editar tienda', onPress: () => router.push('/vendedor/editar-tienda') },
        { icono: 'promo', texto: 'Promociones', onPress: () => router.push('/vendedor/promociones') },
      ]
    : esAdmin
      ? accionesAdmin({ tiendaId: t.id, dueno: t.dueno })
      : session
        ? [
            ...(reportada
              ? []
              : [
                  {
                    icono: 'reportar',
                    texto: 'Reportar tienda',
                    peligro: true,
                    onPress: () => setReporte({ tipo: 'tienda', id: t.id }),
                  } satisfies Accion,
                ]),
            { icono: 'bloquear', texto: 'Bloquear tienda', peligro: true, onPress: bloquearTienda },
          ]
        : [];

  return (
    <Fondo>
      <Stack.Screen
        options={{
          title: t.nombre,
          headerRight: () => (
            <BarraCabecera
              onCompartir={() => compartir('tienda', t.id, t.nombre)}
              onMas={acciones.length ? () => setMenu(true) : undefined}
            />
          ),
        }}
      />
      <FlatList
        style={styles.lista}
        contentContainerStyle={[styles.contenido, margen]}
        data={productos}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperStyle={styles.fila}
        renderItem={({ item }) => (
          <View style={{ width: anchoCelda }}>
            <TarjetaProducto producto={item} />
          </View>
        )}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
        ListHeaderComponent={
          <View style={styles.cabecera}>
            <View style={styles.perfil}>
              <View style={styles.identidad}>
                <FotoProducto ruta={t.logo_path ?? undefined} style={styles.logo} />
                <View style={styles.flex}>
                  <Text style={styles.nombre}>{t.nombre}</Text>
                  <Text style={styles.detalle}>
                    {t.num_seguidores} {t.num_seguidores === 1 ? 'seguidor' : 'seguidores'}
                    {t.ciudad ? ` · ${t.ciudad}` : ''}
                  </Text>
                  <View style={styles.insignias}>
                    {t.ruc_verificado && (
                      <View style={styles.insignia}>
                        <Icono nombre="verificado" tamano={13} color={colors.textoTinteVerde} />
                        <Text style={styles.textoInsignia}>Negocio con RUC</Text>
                      </View>
                    )}
                    {esDestacada(t) && (
                      <View style={[styles.insignia, styles.destacada]}>
                        <Icono nombre="estrella" tamano={13} color={colors.amarillo} />
                        <Text style={[styles.textoInsignia, styles.textoDestacada]}>Destacada</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
              <Estadisticas calificacion={t.calificacion} resenas={t.num_resenas} ventas={t.num_ventas} />
              {/* Sin WhatsApp aquí: el contacto directo es solo por un pedido, para que la venta pase por la app. */}
              {!esMia && !esAdmin && (
                <View style={styles.acciones}>
                  <BotonSeguir
                    tienda={{ id: t.id, nombre: t.nombre, descuento: t.descuento_seguidores, mensaje: t.promo_texto }}
                    onCambio={cambiarSeguimiento}
                  />
                </View>
              )}
              <BannerPromo
                descuento={t.descuento_seguidores}
                texto={t.promo_texto}
                estado={esMia || esAdmin ? 'vista' : usado ? 'usado' : siguiendo ? 'listo' : 'invitar'}
              />
            </View>
            {t.descripcion && <Text style={styles.descripcion}>{t.descripcion}</Text>}
            <Text style={styles.seccion}>Tienda</Text>
            <Text style={styles.subtitulo}>
              {productos.length === 1 ? '1 planta disponible' : `${productos.length} plantas disponibles`}
            </Text>
          </View>
        }
        ListEmptyComponent={
          cargando ? undefined : <Text style={styles.textoVacio}>Esta tienda aún no tiene plantas publicadas.</Text>
        }
        ListFooterComponent={
          <View>
            <Text style={styles.seccion}>Reseñas</Text>
            {resenas.length === 0 ? (
              <Text style={styles.subtitulo}>Aún no tiene reseñas. Las dejan quienes recibieron su pedido.</Text>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.sangria}
                contentContainerStyle={styles.carrusel}>
                {resenas.map((r) => (
                  <TarjetaResena key={r.id} resena={r} ancho={280} />
                ))}
              </ScrollView>
            )}
          </View>
        }
      />
      <HojaAcciones visible={menu} acciones={acciones} onCerrar={() => setMenu(false)} />
      <HojaReporte objetivo={reporte} onCerrar={() => setReporte(null)} onReportado={() => setReportada(true)} />
    </Fondo>
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: 'transparent' },
  contenido: { padding: 12, gap: 10, paddingBottom: 48 },
  fila: { gap: 10 },
  flex: { flex: 1, gap: 4 },
  centro: { flex: 1, textAlign: 'center', textAlignVertical: 'center', backgroundColor: colors.fondo },
  cabecera: { gap: 8 },
  perfil: {
    backgroundColor: colors.superficie,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 12,
    gap: 12,
  },
  identidad: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: colors.verde },
  nombre: { ...tipografia.subtitulo, fontSize: 19, color: colors.texto },
  detalle: { fontSize: 13, color: colors.textoSuave },
  insignias: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  insignia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.tinteVerde,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  textoInsignia: { fontSize: 12, fontWeight: '800', color: colors.textoTinteVerde },
  destacada: { backgroundColor: colors.tinteAmarillo },
  textoDestacada: { color: colors.amarillo },
  acciones: { flexDirection: 'row', gap: 12 },
  descripcion: { fontSize: 14, color: colors.texto, lineHeight: 20, marginTop: 4 },
  seccion: { ...tipografia.subtitulo, fontSize: 17, color: colors.texto, marginTop: 8 },
  subtitulo: { fontSize: 13, color: colors.textoSuave, marginBottom: 4 },
  sangria: { marginHorizontal: -12, marginTop: 8 },
  carrusel: { paddingHorizontal: 12, gap: 12 },
  textoVacio: { color: colors.texto, textAlign: 'center', padding: 32 },
});

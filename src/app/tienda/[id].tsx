import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Fondo } from '@/components/Fondo';
import { FotoProducto } from '@/components/FotoProducto';
import { HojaReporte } from '@/components/HojaReporte';
import { OpcionesAdmin } from '@/components/OpcionesAdmin';
import { useEsAdmin } from '@/hooks/useEsAdmin';
import { Icono } from '@/components/Icono';
import { BotonSeguir, esDestacada, Estadisticas, TarjetaResena } from '@/components/Social';
import { TarjetaProducto } from '@/components/TarjetaProducto';
import { useAuth } from '@/lib/auth';
import {
  hayBloqueo,
  listarProductosTienda,
  obtenerTienda,
  type ProductoFeed,
  type TiendaPublica,
} from '@/lib/productos';
import { bloquear, claveReporte, misReportesAbiertos, type TipoReporte } from '@/lib/moderacion';
import { listarResenas, misSeguidos, type Resena } from '@/lib/social';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';
import { useMargenInferior } from '@/hooks/useMargenInferior';

export default function Tienda() {
  const margen = useMargenInferior();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [tienda, setTienda] = useState<TiendaPublica | null>(null);
  const [productos, setProductos] = useState<ProductoFeed[]>([]);
  const [resenas, setResenas] = useState<Resena[]>([]);
  const [siguiendo, setSiguiendo] = useState(false);
  const [bloqueada, setBloqueada] = useState(false);
  // Un admin no sigue, reporta ni bloquea: ve opciones de moderación (y también tiendas no aprobadas).
  const esAdmin = useEsAdmin();
  const [reportada, setReportada] = useState(false);
  const [reporte, setReporte] = useState<{ tipo: TipoReporte; id: string } | null>(null);
  const [bloqueando, setBloqueando] = useState(false);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const t = await obtenerTienda(id);
      setTienda(t);
      if (t) {
        // hay_bloqueo y seguidos son solo para usuarios con sesión.
        const [lista, bloqueo, opiniones, seguidos, reportes] = await Promise.all([
          listarProductosTienda(id),
          session ? hayBloqueo(t.dueno) : Promise.resolve(false),
          listarResenas(id),
          session ? misSeguidos() : Promise.resolve([] as string[]),
          session ? misReportesAbiertos() : Promise.resolve(new Set<string>()),
        ]);
        setReportada(reportes.has(claveReporte('tienda', id)));
        setProductos(lista);
        setBloqueada(bloqueo);
        setResenas(opiniones);
        setSiguiendo(seguidos.includes(id));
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
    setSiguiendo(sigue);
    // El contador lo actualiza la base; aquí se refleja al instante.
    setTienda((x) => (x ? { ...x, num_seguidores: Math.max(0, x.num_seguidores + (sigue ? 1 : -1)) } : x));
  }

  function bloquearTienda() {
    Alert.alert(
      `¿Bloquear ${t.nombre}?`,
      'No verás sus plantas y no podrán venderte. Puedes desbloquear desde tu perfil.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Bloquear',
          style: 'destructive',
          onPress: async () => {
            setBloqueando(true);
            try {
              await bloquear(t.dueno);
              // Con el bloqueo, la RLS ya no muestra la tienda: se vuelve atrás.
              router.back();
            } catch (e) {
              Alert.alert('Ups', e instanceof Error ? e.message : 'No se pudo bloquear.');
              setBloqueando(false);
            }
          },
        },
      ],
    );
  }

  return (
    <Fondo>
      <Stack.Screen options={{ title: t.nombre }} />
      <FlatList
        style={styles.lista}
        contentContainerStyle={[styles.contenido, margen]}
        data={productos}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperStyle={styles.fila}
        renderItem={({ item }) => <TarjetaProducto producto={item} />}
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
                  <BotonSeguir tienda={t.id} siguiendo={siguiendo} onCambio={cambiarSeguimiento} />
                </View>
              )}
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
            {esAdmin && <OpcionesAdmin tiendaId={t.id} dueno={t.dueno} />}
            {session && !esMia && !esAdmin && (
              <View style={styles.moderacion}>
                {reportada ? (
                  <Text style={styles.reportada}>Reportada ✓</Text>
                ) : (
                  <Pressable
                    onPress={() => setReporte({ tipo: 'tienda', id: t.id })}
                    hitSlop={8}
                    style={styles.conIcono}>
                    <Icono nombre="reportar" tamano={16} color={colors.textoSuave} />
                    <Text style={styles.enlaceModeracion}>Reportar tienda</Text>
                  </Pressable>
                )}
                <Pressable onPress={bloquearTienda} disabled={bloqueando} hitSlop={8} style={styles.conIcono}>
                  <Icono nombre="bloquear" tamano={16} color={colors.textoSuave} />
                  <Text style={styles.enlaceModeracion}>Bloquear tienda</Text>
                </Pressable>
              </View>
            )}
          </View>
        }
      />
      <HojaReporte objetivo={reporte} onCerrar={() => setReporte(null)} onReportado={() => setReportada(true)} />
    </Fondo>
  );
}

const styles = StyleSheet.create({
  moderacion: { flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 24 },
  conIcono: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  enlaceModeracion: { fontSize: 13, color: colors.textoSuave, textDecorationLine: 'underline' },
  reportada: { fontSize: 13, color: colors.textoTenue },
  lista: { backgroundColor: 'transparent' },
  contenido: { padding: 12, gap: 12, paddingBottom: 48 },
  fila: { gap: 12 },
  flex: { flex: 1, gap: 4 },
  centro: { flex: 1, textAlign: 'center', textAlignVertical: 'center', backgroundColor: colors.fondo },
  cabecera: { gap: 8 },
  perfil: {
    backgroundColor: colors.superficie,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 16,
    gap: 18,
  },
  identidad: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  logo: { width: 84, height: 84, borderRadius: 42, borderWidth: 2, borderColor: colors.verde },
  nombre: { ...tipografia.subtitulo, fontSize: 22, color: colors.texto },
  detalle: { fontSize: 14, color: colors.textoSuave },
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
  descripcion: { fontSize: 15, color: colors.texto, lineHeight: 22, marginTop: 8 },
  seccion: { ...tipografia.subtitulo, fontSize: 20, color: colors.texto, marginTop: 12 },
  subtitulo: { fontSize: 14, color: colors.textoSuave, marginBottom: 4 },
  sangria: { marginHorizontal: -12, marginTop: 8 },
  carrusel: { paddingHorizontal: 12, gap: 12 },
  textoVacio: { color: colors.texto, textAlign: 'center', padding: 32 },
});

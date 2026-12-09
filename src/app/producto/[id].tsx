import { Link, router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icono } from '@/components/Icono';
import { BotonMio } from '@/components/BotonMio';
import { GaleriaFotos } from '@/components/GaleriaFotos';
import { HojaReporte } from '@/components/HojaReporte';
import { useAuth } from '@/lib/auth';
import { bloquear, claveReporte, misReportesAbiertos, type TipoReporte } from '@/lib/moderacion';
import { comprar, formatoPrecio, obtenerProducto, type ProductoDetalle } from '@/lib/productos';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';

// TODO: temporizador e historial de pujas (fase 2).
export default function Producto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  // Android a borde completo: la barra de navegación se dibuja encima de la app.
  const { bottom } = useSafeAreaInsets();
  const [producto, setProducto] = useState<ProductoDetalle | null>(null);
  const [cargando, setCargando] = useState(true);
  const [comprando, setComprando] = useState(false);
  const [reporte, setReporte] = useState<{ tipo: TipoReporte; id: string } | null>(null);
  const [reportados, setReportados] = useState<Set<string>>(new Set());
  const [bloqueando, setBloqueando] = useState(false);
  const [cantidad, setCantidad] = useState(1);

  useEffect(() => {
    obtenerProducto(id)
      .then(setProducto)
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
    if (session) misReportesAbiertos().then(setReportados);
  }, [id, session]);

  if (cargando) {
    return <ActivityIndicator style={styles.centro} color={colors.verde} />;
  }
  if (!producto) {
    return <Text style={[styles.centro, styles.texto]}>Esta planta ya no está disponible.</Text>;
  }

  const esMio = producto.tiendas?.dueno === session?.user.id;
  const disponible = producto.estado === 'publicado' && producto.stock > 0 && !esMio;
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
      router.replace(`/checkout/${ordenId}`);
    } catch (e) {
      Alert.alert('Ups', e instanceof Error ? e.message : 'No se pudo completar la compra.');
      obtenerProducto(id).then(setProducto); // refresca el stock
    } finally {
      setComprando(false);
    }
  }

  // Solo se ofrece lo que aún no reportó (un reporte abierto por objetivo).
  const productoReportado = reportados.has(claveReporte('producto', producto.id));
  const tiendaReportada = !producto.tiendas || reportados.has(claveReporte('tienda', producto.tiendas.id));
  const todoReportado = productoReportado && tiendaReportada;

  function elegirReporte() {
    const p = producto!;
    const opciones = [];
    if (!tiendaReportada && p.tiendas) {
      const tiendaId = p.tiendas.id;
      opciones.push({ text: 'La tienda', onPress: () => setReporte({ tipo: 'tienda', id: tiendaId }) });
    }
    if (!productoReportado) {
      opciones.push({ text: 'Este producto', onPress: () => setReporte({ tipo: 'producto', id: p.id }) });
    }
    if (opciones.length === 1) {
      opciones[0].onPress();
      return;
    }
    Alert.alert('¿Qué quieres reportar?', undefined, [{ text: 'Cancelar', style: 'cancel' }, ...opciones]);
  }

  function bloquearTienda() {
    const t = producto!.tiendas;
    if (!t) return;
    Alert.alert(`¿Bloquear ${t.nombre}?`, 'No verás sus plantas y no podrán venderte. Puedes desbloquear desde tu perfil.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Bloquear',
        style: 'destructive',
        onPress: async () => {
          setBloqueando(true);
          try {
            await bloquear(t.dueno);
            // Con el bloqueo, la RLS ya no muestra sus productos: se vuelve al feed.
            router.back();
          } catch (e) {
            Alert.alert('Ups', e instanceof Error ? e.message : 'No se pudo bloquear.');
            setBloqueando(false);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.pantalla}>
      <Stack.Screen options={{ title: producto.titulo }} />
      <ScrollView contentContainerStyle={styles.contenido}>
        <GaleriaFotos fotos={producto.fotos} />
        <View style={styles.info}>
          <Text style={styles.titulo}>{producto.titulo}</Text>
          <Text style={styles.precio}>{formatoPrecio(producto.precio)}</Text>
          <Text style={styles.stock}>
            {producto.stock === 0
              ? 'Agotado'
              : producto.stock === 1
                ? '¡Solo queda 1! Toca ¡Mío! y es tuya.'
                : `${producto.stock} disponibles`}
          </Text>
          {producto.tiendas && (
            <Link href={`/tienda/${producto.tiendas.id}`} style={styles.tienda}>
              {producto.tiendas.nombre}
              {producto.tiendas.ciudad ? ` · ${producto.tiendas.ciudad}` : ''} ›
            </Link>
          )}
          {producto.tiendas && (
            // Solo las tiendas aprobadas (identidad verificada por un admin) muestran productos.
            <View style={styles.insignias}>
              <Text style={styles.insignia}>Vendedor verificado ✓</Text>
              {producto.tiendas.ruc_verificado && <Text style={styles.insignia}>Negocio con RUC</Text>}
            </View>
          )}
          {producto.descripcion && <Text style={styles.texto}>{producto.descripcion}</Text>}
          {!esMio && session && (
            <View style={styles.moderacion}>
              {todoReportado ? (
                <Text style={styles.reportado}>Reportado ✓</Text>
              ) : (
                <Pressable onPress={elegirReporte} hitSlop={8} style={styles.conIcono}>
                  <Icono nombre="reportar" tamano={16} color="#5B6F65" />
                  <Text style={styles.enlaceModeracion}>Reportar</Text>
                </Pressable>
              )}
              <Pressable onPress={bloquearTienda} disabled={bloqueando} hitSlop={8} style={styles.conIcono}>
                <Icono nombre="bloquear" tamano={16} color="#5B6F65" />
                <Text style={styles.enlaceModeracion}>Bloquear tienda</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
      <View style={[styles.barra, { paddingBottom: 16 + bottom }]}>
        {esMio ? (
          <Text style={styles.texto}>Este producto es de tu tienda.</Text>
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
            <BotonMio onPress={decirMio} deshabilitado={!disponible} />
          </>
        )}
      </View>
      <HojaReporte
        objetivo={reporte}
        onCerrar={() => setReporte(null)}
        onReportado={(clave) => setReportados((r) => new Set(r).add(clave))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.crema },
  centro: { flex: 1, textAlign: 'center', textAlignVertical: 'center', backgroundColor: colors.crema },
  contenido: { paddingBottom: 24 },
  info: { padding: 16, gap: 8 },
  titulo: { ...tipografia.subtitulo, fontSize: 24, color: colors.verdeProfundo },
  precio: { fontFamily: 'Nunito_900Black', fontSize: 28, color: colors.coral },
  stock: { fontSize: 15, fontWeight: '700', color: colors.verdeProfundo },
  tienda: { fontSize: 15, fontWeight: '700', color: colors.verde },
  texto: { fontSize: 15, color: colors.verdeProfundo, lineHeight: 22 },
  moderacion: { flexDirection: 'row', gap: 24, marginTop: 16 },
  conIcono: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  enlaceModeracion: { fontSize: 13, color: '#5B6F65', textDecorationLine: 'underline' },
  reportado: { fontSize: 13, color: '#8A9A92' },
  insignias: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  insignia: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.verdeProfundo,
    backgroundColor: '#D7F2DF',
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
  textoPaso: { fontSize: 22, fontWeight: '800', color: colors.verde, lineHeight: 26 },
  cantidad: { fontFamily: 'Nunito_900Black', fontSize: 22, color: colors.verdeProfundo, minWidth: 28, textAlign: 'center' },
  total: { fontSize: 15, fontWeight: '800', color: colors.coral },
  barra: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E8E0D0',
    backgroundColor: colors.crema,
    alignItems: 'center',
    minHeight: 88,
    justifyContent: 'center',
  },
});

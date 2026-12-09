import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { TarjetaProducto } from '@/components/TarjetaProducto';
import { useAuth } from '@/lib/auth';
import { enlaceWhatsApp } from '@/lib/ordenes';
import {
  hayBloqueo,
  listarProductosTienda,
  obtenerTienda,
  type ProductoFeed,
  type TiendaPublica,
} from '@/lib/productos';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';

// TODO (fase 3): reseñas.
export default function Tienda() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [tienda, setTienda] = useState<TiendaPublica | null>(null);
  const [productos, setProductos] = useState<ProductoFeed[]>([]);
  const [bloqueada, setBloqueada] = useState(false);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const t = await obtenerTienda(id);
      setTienda(t);
      if (t) {
        const [lista, bloqueo] = await Promise.all([listarProductosTienda(id), hayBloqueo(t.dueno)]);
        setProductos(lista);
        setBloqueada(bloqueo);
      }
    } catch (e) {
      console.warn(e);
    } finally {
      setCargando(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  if (cargando && !tienda) {
    return <ActivityIndicator style={styles.centro} color={colors.verde} />;
  }
  if (!tienda || bloqueada || (tienda.estado !== 'aprobada' && tienda.dueno !== session?.user.id)) {
    return <Text style={[styles.centro, styles.textoVacio]}>Esta tienda no está disponible.</Text>;
  }

  const esMia = tienda.dueno === session?.user.id;
  const t = tienda;

  return (
    <>
      <Stack.Screen options={{ title: t.nombre }} />
      <FlatList
        style={styles.lista}
        contentContainerStyle={styles.contenido}
        data={productos}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperStyle={styles.fila}
        renderItem={({ item }) => <TarjetaProducto producto={item} />}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
        ListHeaderComponent={
          <View style={styles.cabecera}>
            <FotoProducto ruta={t.logo_path ?? undefined} style={styles.logo} />
            <Text style={styles.nombre}>{t.nombre}</Text>
            {t.ciudad && <Text style={styles.ciudad}>📍 {t.ciudad}</Text>}
            <View style={styles.insignias}>
              {t.estado === 'aprobada' && <Text style={styles.insignia}>Vendedor verificado ✓</Text>}
              {t.ruc_verificado && <Text style={styles.insignia}>Negocio con RUC</Text>}
            </View>
            {t.descripcion && <Text style={styles.descripcion}>{t.descripcion}</Text>}
            {!esMia && t.whatsapp && (
              <Pressable
                style={styles.whatsapp}
                onPress={() => Linking.openURL(enlaceWhatsApp(t.whatsapp!, `Hola ${t.nombre}, te escribo desde Mío 10 🌿`))}>
                <Text style={styles.textoWhatsapp}>Escribir por WhatsApp</Text>
              </Pressable>
            )}
            <Text style={styles.seccion}>
              {productos.length === 1 ? '1 planta a la venta' : `${productos.length} plantas a la venta`}
            </Text>
          </View>
        }
        ListEmptyComponent={
          cargando ? undefined : <Text style={styles.textoVacio}>Esta tienda aún no tiene plantas publicadas.</Text>
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.crema },
  contenido: { padding: 12, gap: 12, paddingBottom: 48 },
  fila: { gap: 12 },
  centro: { flex: 1, textAlign: 'center', textAlignVertical: 'center', backgroundColor: colors.crema },
  cabecera: { alignItems: 'center', gap: 6, paddingVertical: 8 },
  logo: { width: 96, height: 96, borderRadius: 48 },
  nombre: { ...tipografia.subtitulo, fontSize: 24, color: colors.verdeProfundo, textAlign: 'center' },
  ciudad: { fontSize: 14, color: colors.verdeProfundo },
  insignias: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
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
  descripcion: { fontSize: 15, color: colors.verdeProfundo, lineHeight: 22, textAlign: 'center', marginTop: 4 },
  whatsapp: {
    marginTop: 8,
    backgroundColor: colors.verde,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  textoWhatsapp: { color: colors.crema, fontWeight: '800', fontSize: 15 },
  seccion: { ...tipografia.subtitulo, fontSize: 18, color: colors.verdeProfundo, alignSelf: 'flex-start', marginTop: 16 },
  textoVacio: { color: colors.verdeProfundo, textAlign: 'center', padding: 32 },
});

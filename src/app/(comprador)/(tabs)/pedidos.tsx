import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { useAuth } from '@/lib/auth';
import { ETIQUETA_ESTADO, listarMisOrdenes, type OrdenResumen } from '@/lib/ordenes';
import { formatoPrecio } from '@/lib/productos';
import { colors } from '@/theme/colors';

export default function Pedidos() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [ordenes, setOrdenes] = useState<OrdenResumen[]>([]);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(() => {
    if (!uid) return;
    setCargando(true);
    listarMisOrdenes(uid)
      .then(setOrdenes)
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
  }, [uid]);

  useFocusEffect(cargar);

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={styles.contenido}
      data={ordenes}
      keyExtractor={(o) => o.id}
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
      renderItem={({ item }) => {
        const producto = item.orden_items[0]?.productos;
        const pendiente = item.estado === 'pendiente_pago';
        const cerrado = item.estado === 'cancelado' || item.estado === 'anulado';
        return (
          <Link href={`/checkout/${item.id}`} asChild>
            <Pressable style={styles.fila}>
              <FotoProducto ruta={producto?.fotos[0]} style={styles.miniatura} />
              <View style={styles.flex}>
                <Text style={styles.titulo} numberOfLines={1}>
                  {producto?.titulo ?? 'Pedido'}
                </Text>
                <Text style={styles.tienda}>{item.tiendas?.nombre}</Text>
                <Text style={styles.precio}>{formatoPrecio(item.total)}</Text>
              </View>
              <Text style={[styles.estado, pendiente && styles.estadoPendiente, cerrado && styles.estadoCerrado]}>
                {ETIQUETA_ESTADO[item.estado]}
              </Text>
            </Pressable>
          </Link>
        );
      }}
      ListEmptyComponent={
        cargando ? undefined : <Text style={styles.vacio}>Aún no tienes pedidos. ¡Di mío a tu primera planta!</Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.crema },
  contenido: { padding: 12, gap: 10 },
  flex: { flex: 1 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 10,
  },
  miniatura: { width: 60, height: 60, borderRadius: 12 },
  titulo: { fontSize: 15, fontWeight: '700', color: colors.verdeProfundo },
  tienda: { fontSize: 12, color: '#5B6F65' },
  precio: { fontFamily: 'Nunito_900Black', fontSize: 16, color: colors.coral },
  estado: { fontSize: 12, fontWeight: '700', color: colors.verde },
  estadoPendiente: { color: colors.verdeProfundo, backgroundColor: colors.amarillo, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
  estadoCerrado: { color: '#8A9A92' },
  vacio: { textAlign: 'center', color: colors.verdeProfundo, padding: 32 },
});

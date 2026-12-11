import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { PedidosRecibidos } from '@/components/PedidosRecibidos';
import { PideSesion } from '@/components/PideSesion';
import { useMiTienda } from '@/hooks/useMiTienda';
import { useAuth } from '@/lib/auth';
import { ETIQUETA_ESTADO, listarMisOrdenes, type OrdenResumen } from '@/lib/ordenes';
import { formatoPrecio } from '@/lib/productos';
import { colors } from '@/theme/colors';

type Vista = 'recibidos' | 'realizados';

/**
 * Con tienda, la pestaña se divide en Recibidos (por defecto) y Realizados;
 * sin tienda, solo muestra las compras.
 */
export default function Pedidos() {
  const { session } = useAuth();
  if (!session) {
    return (
      <PideSesion
        icono="pedidos"
        titulo="Tus pedidos"
        texto="Inicia sesión para ver tus compras y seguir tus envíos."
      />
    );
  }
  return <PedidosConSesion />;
}

function PedidosConSesion() {
  const { tienda, cargando } = useMiTienda();
  const [vista, setVista] = useState<Vista | null>(null);

  if (cargando) return <View style={[styles.lista, styles.flex]} />;
  if (!tienda) return <PedidosRealizados />;

  const actual = vista ?? 'recibidos';
  return (
    <View style={[styles.lista, styles.flex]}>
      <View style={styles.segmento}>
        <Segmento texto="Recibidos" activo={actual === 'recibidos'} onPress={() => setVista('recibidos')} />
        <Segmento texto="Realizados" activo={actual === 'realizados'} onPress={() => setVista('realizados')} />
      </View>
      {actual === 'recibidos' ? <PedidosRecibidos tiendaId={tienda.id} /> : <PedidosRealizados />}
    </View>
  );
}

function Segmento({ texto, activo, onPress }: { texto: string; activo: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.opcionSegmento, activo && styles.opcionActiva]} onPress={onPress}>
      <Text style={[styles.textoSegmento, activo && styles.textoActivo]}>{texto}</Text>
    </Pressable>
  );
}

/** Mis compras. */
function PedidosRealizados() {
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
        const cerrado = ['cancelado', 'anulado', 'vencido'].includes(item.estado);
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
  segmento: {
    flexDirection: 'row',
    margin: 12,
    marginBottom: 0,
    padding: 4,
    borderRadius: 999,
    backgroundColor: '#EDE5D6',
  },
  opcionSegmento: { flex: 1, paddingVertical: 8, borderRadius: 999, alignItems: 'center' },
  opcionActiva: { backgroundColor: colors.verde },
  textoSegmento: { fontWeight: '800', color: colors.verdeProfundo },
  textoActivo: { color: colors.crema },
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

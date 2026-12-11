import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Burbuja } from '@/components/Burbuja';
import { FotoProducto } from '@/components/FotoProducto';
import { PedidosRecibidos } from '@/components/PedidosRecibidos';
import { PideSesion } from '@/components/PideSesion';
import { useMiTienda } from '@/hooks/useMiTienda';
import { usePorAtender } from '@/hooks/usePorAtender';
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
  const porAtender = usePorAtender();

  if (cargando) return <View style={[styles.lista, styles.flex]} />;
  if (!tienda) return <PedidosRealizados />;

  const actual = vista ?? 'recibidos';
  return (
    <View style={[styles.lista, styles.flex]}>
      <View style={styles.segmento}>
        <Segmento
          texto="Recibidos"
          pendientes={porAtender.ventas}
          activo={actual === 'recibidos'}
          onPress={() => setVista('recibidos')}
        />
        <Segmento
          texto="Realizados"
          pendientes={porAtender.compras}
          activo={actual === 'realizados'}
          onPress={() => setVista('realizados')}
        />
      </View>
      {actual === 'recibidos' ? <PedidosRecibidos tiendaId={tienda.id} /> : <PedidosRealizados />}
    </View>
  );
}

function Segmento({
  texto,
  pendientes,
  activo,
  onPress,
}: {
  texto: string;
  pendientes: number;
  activo: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={[styles.opcionSegmento, activo && styles.opcionActiva]} onPress={onPress}>
      <Text style={[styles.textoSegmento, activo && styles.textoActivo]}>{texto}</Text>
      <Burbuja cantidad={pendientes} tono="amarillo" />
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
        const otros = item.orden_items.length - 1;
        const unidades = item.orden_items.reduce((n, i) => n + i.cantidad, 0);
        const pendiente = item.estado === 'pendiente_pago';
        const cerrado = ['cancelado', 'anulado', 'vencido'].includes(item.estado);
        return (
          <Link href={`/checkout/${item.id}`} asChild>
            <Pressable style={styles.fila}>
              <View>
                <FotoProducto ruta={producto?.fotos[0]} style={styles.miniatura} />
                {otros > 0 && <Text style={styles.masFotos}>+{otros}</Text>}
              </View>
              <View style={styles.flex}>
                <Text style={styles.titulo} numberOfLines={1}>
                  {producto?.titulo ?? item.orden_items[0]?.titulo ?? 'Pedido'}
                  {otros > 0 && <Text style={styles.mas}>{` y ${otros} más`}</Text>}
                </Text>
                {unidades > 1 && (
                  <Text style={styles.tienda}>
                    {unidades} productos
                  </Text>
                )}
                <Text style={styles.tienda}>{item.tiendas?.nombre ?? item.tienda_nombre ?? 'Tienda cerrada'}</Text>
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
  lista: { backgroundColor: 'transparent' },
  contenido: { padding: 12, gap: 10 },
  flex: { flex: 1 },
  segmento: {
    flexDirection: 'row',
    margin: 12,
    marginBottom: 0,
    padding: 4,
    borderRadius: 999,
    backgroundColor: colors.superficieAlta,
  },
  opcionSegmento: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  opcionActiva: { backgroundColor: colors.verde },
  textoSegmento: { fontWeight: '800', color: colors.texto },
  textoActivo: { color: colors.crema },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.superficie,
    borderRadius: 16,
    padding: 10,
  },
  miniatura: { width: 50, height: 50, borderRadius: 10 },
  masFotos: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    backgroundColor: colors.verde,
    color: colors.crema,
    fontSize: 12,
    fontWeight: '900',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
    overflow: 'hidden',
  },
  mas: { fontWeight: '600', color: colors.textoSuave },
  titulo: { fontSize: 14, fontWeight: '700', color: colors.texto },
  tienda: { fontSize: 12, color: colors.textoSuave },
  precio: { fontFamily: 'Nunito_900Black', fontSize: 15, color: colors.coral },
  estado: { fontSize: 12, fontWeight: '700', color: colors.verde },
  estadoPendiente: { color: colors.verdeProfundo, backgroundColor: colors.amarillo, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
  estadoCerrado: { color: colors.textoTenue },
  vacio: { textAlign: 'center', color: colors.texto, padding: 32 },
});

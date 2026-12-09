import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Boton, Campo } from '@/components/Formulario';
import { useMiTienda } from '@/hooks/useMiTienda';
import { cancelarOrden, enlaceWhatsApp, ETIQUETA_ESTADO } from '@/lib/ordenes';
import { formatoPrecio } from '@/lib/productos';
import {
  confirmarPago,
  listarPedidosRecibidos,
  marcarEnviado,
  urlVoucher,
  type PedidoRecibido,
} from '@/lib/vendedor';
import { colors } from '@/theme/colors';

// TODO: push "nuevo pedido" y actualización en tiempo real.
export default function PedidosRecibidos() {
  const { tienda } = useMiTienda();
  const tiendaId = tienda?.id;
  const [pedidos, setPedidos] = useState<PedidoRecibido[]>([]);
  const [cargando, setCargando] = useState(false);
  const [voucher, setVoucher] = useState<string | null>(null);

  const cargar = useCallback(() => {
    if (!tiendaId) return;
    setCargando(true);
    listarPedidosRecibidos(tiendaId)
      .then(setPedidos)
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
  }, [tiendaId]);

  useFocusEffect(cargar);

  async function verVoucher(ruta: string) {
    try {
      setVoucher(await urlVoucher(ruta));
    } catch (e) {
      Alert.alert('Ups', e instanceof Error ? e.message : 'No se pudo abrir.');
    }
  }

  return (
    <>
      <FlatList
        style={styles.lista}
        contentContainerStyle={styles.contenido}
        data={pedidos}
        keyExtractor={(p) => p.id}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
        renderItem={({ item }) => <TarjetaPedido pedido={item} onCambio={cargar} onVerVoucher={verVoucher} />}
        ListEmptyComponent={
          cargando ? undefined : <Text style={styles.vacio}>Aún no tienes pedidos. ¡Ya llegarán!</Text>
        }
      />
      <Modal visible={!!voucher} transparent animationType="fade" onRequestClose={() => setVoucher(null)}>
        <Pressable style={styles.fondoModal} onPress={() => setVoucher(null)}>
          {voucher && <Image source={voucher} style={styles.imagenVoucher} contentFit="contain" />}
          <Text style={styles.cerrar}>Toca para cerrar</Text>
        </Pressable>
      </Modal>
    </>
  );
}

function TarjetaPedido({
  pedido,
  onCambio,
  onVerVoucher,
}: {
  pedido: PedidoRecibido;
  onCambio: () => void;
  onVerVoucher: (ruta: string) => void;
}) {
  const [tracking, setTracking] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const comprador = pedido.perfiles;
  const productos = pedido.orden_items.map((i) => `${i.cantidad} × ${i.productos?.titulo ?? 'Producto'}`).join(', ');

  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true);
    try {
      await accion();
      onCambio();
    } catch (e) {
      Alert.alert('Ups', e instanceof Error ? e.message : 'No se pudo completar.');
    } finally {
      setOcupado(false);
    }
  }

  function cancelar() {
    Alert.alert('¿Cancelar este pedido?', 'El stock vuelve a tu tienda.', [
      { text: 'No', style: 'cancel' },
      { text: 'Cancelar pedido', style: 'destructive', onPress: () => ejecutar(() => cancelarOrden(pedido.id)) },
    ]);
  }

  return (
    <View style={styles.tarjeta}>
      <View style={styles.filaTitulo}>
        <Text style={styles.productos} numberOfLines={2}>
          {productos}
        </Text>
        <Text style={styles.estado}>{ETIQUETA_ESTADO[pedido.estado]}</Text>
      </View>
      <Text style={styles.total}>{formatoPrecio(pedido.total)}</Text>
      <Text style={styles.texto}>
        {comprador?.nombre ?? 'Comprador'}
        {comprador?.telefono ? ` · ${comprador.telefono}` : ''}
      </Text>
      {pedido.direccion && <Text style={styles.texto}>📍 {pedido.direccion}</Text>}
      {pedido.tracking && <Text style={styles.texto}>🚚 {pedido.tracking}</Text>}

      {pedido.estado === 'pendiente_pago' && !pedido.voucher_path && (
        <Text style={styles.ayuda}>
          Esperando el pago
          {pedido.pagar_antes
            ? ` hasta ${new Date(pedido.pagar_antes).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })}`
            : ''}
          .
        </Text>
      )}

      {pedido.estado === 'pendiente_pago' && pedido.voucher_path && (
        <View style={styles.acciones}>
          <Boton texto="Ver voucher" variante="secundario" onPress={() => onVerVoucher(pedido.voucher_path!)} />
          <Boton
            texto="Confirmar pago"
            cargando={ocupado}
            onPress={() => ejecutar(() => confirmarPago(pedido.id))}
          />
        </View>
      )}

      {pedido.estado === 'pagado' && (
        <View style={styles.acciones}>
          <Campo
            etiqueta="Código de seguimiento"
            value={tracking}
            onChangeText={setTracking}
            placeholder="Shalom, Olva, courier…"
            maxLength={100}
            autoCorrect={false}
            spellCheck={false}
          />
          <Boton
            texto="Marcar enviado"
            deshabilitado={!tracking.trim()}
            cargando={ocupado}
            onPress={() => ejecutar(() => marcarEnviado(pedido.id, tracking))}
          />
        </View>
      )}

      <View style={styles.filaEnlaces}>
        {comprador?.telefono && (
          <Pressable
            onPress={() =>
              Linking.openURL(enlaceWhatsApp(comprador.telefono!, `Hola, te escribo por tu pedido en Mío 10.`))
            }>
            <Text style={styles.enlace}>WhatsApp</Text>
          </Pressable>
        )}
        {pedido.estado === 'pendiente_pago' && (
          <Pressable onPress={cancelar} disabled={ocupado}>
            <Text style={styles.cancelar}>Cancelar pedido</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.crema },
  contenido: { padding: 12, gap: 12 },
  tarjeta: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, gap: 6 },
  filaTitulo: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  productos: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.verdeProfundo },
  estado: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.verdeProfundo,
    backgroundColor: colors.amarillo,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  total: { fontFamily: 'Nunito_900Black', fontSize: 20, color: colors.coral },
  texto: { fontSize: 14, color: colors.verdeProfundo },
  ayuda: { fontSize: 13, color: '#5B6F65' },
  acciones: { gap: 8, marginTop: 6 },
  filaEnlaces: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  enlace: { color: colors.verde, fontWeight: '700' },
  cancelar: { color: '#C62828', fontWeight: '600' },
  vacio: { textAlign: 'center', color: colors.verdeProfundo, padding: 32 },
  fondoModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  imagenVoucher: { width: '100%', height: '80%' },
  cerrar: { color: '#FFFFFF', marginTop: 12 },
});

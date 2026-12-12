import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Linking, Modal, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Boton, Campo } from '@/components/Formulario';
import { Icono } from '@/components/Icono';
import { HojaReporte } from '@/components/HojaReporte';
import { bloquear, claveReporte, desbloquear, idsQueBloquee, misReportesAbiertos } from '@/lib/moderacion';
import { cancelarOrden, enlaceWhatsApp, ETIQUETA_ESTADO, mensajePedido, pedidoCerrado } from '@/lib/ordenes';
import { formatoPrecio } from '@/lib/productos';
import { confirmarPago, listarPedidosRecibidos, marcarEnviado, urlVoucher, type PedidoRecibido } from '@/lib/vendedor';
import { colors } from '@/theme/colors';
import { useMargenInferior } from '@/hooks/useMargenInferior';
import { alerta } from '@/components/Dialogo';

/** Pedidos que recibe la tienda: validar pago, marcar en camino, anular y moderar compradores. */
// TODO: push "nuevo pedido" y actualización en tiempo real.
export function PedidosRecibidos({ tiendaId }: { tiendaId: string | undefined }) {
  const margen = useMargenInferior();
  const [pedidos, setPedidos] = useState<PedidoRecibido[]>([]);
  const [cargando, setCargando] = useState(false);
  const [voucher, setVoucher] = useState<string | null>(null);
  const [aReportar, setAReportar] = useState<string | null>(null);
  const [reportados, setReportados] = useState<Set<string>>(new Set());
  const [bloqueados, setBloqueados] = useState<Set<string>>(new Set());

  const cargar = useCallback(() => {
    if (!tiendaId) return;
    setCargando(true);
    Promise.all([listarPedidosRecibidos(tiendaId), misReportesAbiertos(), idsQueBloquee()])
      .then(([p, r, b]) => {
        setPedidos(p);
        setReportados(r);
        setBloqueados(b);
      })
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
  }, [tiendaId]);

  useFocusEffect(cargar);

  // Misma regla que la base: no se bloquea a quien tiene pedidos en validación o pagados.
  const conPagoActivo = new Set(
    pedidos
      .filter((p) => p.comprador && (p.estado === 'en_validacion' || p.estado === 'pagado'))
      .map((p) => p.comprador!),
  );

  async function verVoucher(ruta: string) {
    try {
      setVoucher(await urlVoucher(ruta));
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo abrir.');
    }
  }

  return (
    <>
      <FlatList
        style={styles.lista}
        contentContainerStyle={[styles.contenido, margen]}
        data={pedidos}
        keyExtractor={(p) => p.id}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
        renderItem={({ item }) => (
          <TarjetaPedido
            pedido={item}
            reportado={!!item.comprador && reportados.has(claveReporte('usuario', item.comprador))}
            bloqueado={!!item.comprador && bloqueados.has(item.comprador)}
            puedeBloquear={!!item.comprador && !conPagoActivo.has(item.comprador)}
            onCambio={cargar}
            onVerVoucher={verVoucher}
            onReportar={setAReportar}
          />
        )}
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
      <HojaReporte
        objetivo={aReportar ? { tipo: 'usuario', id: aReportar } : null}
        onCerrar={() => setAReportar(null)}
        onReportado={(clave) => setReportados((r) => new Set(r).add(clave))}
      />
    </>
  );
}

function TarjetaPedido({
  pedido,
  reportado,
  bloqueado,
  puedeBloquear,
  onCambio,
  onVerVoucher,
  onReportar,
}: {
  pedido: PedidoRecibido;
  /** El vendedor ya tiene un reporte abierto sobre este comprador. */
  reportado: boolean;
  /** El vendedor bloqueó a este comprador. */
  bloqueado: boolean;
  /** False si el comprador tiene pedidos en validación o pagados con esta tienda. */
  puedeBloquear: boolean;
  onCambio: () => void;
  onVerVoucher: (ruta: string) => void;
  onReportar: (compradorId: string) => void;
}) {
  const [tracking, setTracking] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const comprador = pedido.perfiles;
  const productos = pedido.orden_items
    .map((i) => `${i.cantidad} × ${i.productos?.titulo ?? i.titulo ?? 'Producto'}`)
    .join(', ');

  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true);
    try {
      await accion();
      onCambio();
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo completar.');
    } finally {
      setOcupado(false);
    }
  }

  function anular() {
    const aviso =
      pedido.estado === 'en_validacion'
        ? 'Úsalo si el voucher no es válido. Si el comprador sí te pagó, devuélvele el dinero. El stock vuelve a tu tienda.'
        : 'El stock vuelve a tu tienda.';
    alerta('¿Anular este pedido?', aviso, [
      { text: 'No', style: 'cancel' },
      { text: 'Anular pedido', style: 'destructive', onPress: () => ejecutar(() => cancelarOrden(pedido.id)) },
    ]);
  }

  function bloquearComprador() {
    const id = pedido.comprador;
    if (!id) return;
    if (bloqueado) {
      alerta('¿Desbloquear a este comprador?', 'Podrá volver a ver tus plantas y comprarte.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Desbloquear', onPress: () => ejecutar(() => desbloquear(id)) },
      ]);
      return;
    }
    alerta(
      '¿Bloquear a este comprador?',
      'No podrá comprarte ni ver tus plantas. Sus pedidos que esperan pago se anularán.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Bloquear', style: 'destructive', onPress: () => ejecutar(() => bloquear(id)) },
      ],
    );
  }

  return (
    <View style={styles.tarjeta}>
      <View style={styles.filaTitulo}>
        <Text style={styles.productos} numberOfLines={2}>
          {productos}
        </Text>
        <Text style={styles.estado}>{ETIQUETA_ESTADO[pedido.estado]}</Text>
      </View>
      <Text style={styles.total}>
        {formatoPrecio(pedido.total)}
        {pedido.descuento > 0 && (
          <Text style={styles.descuento}> (incluye −{formatoPrecio(pedido.descuento)} por seguidor)</Text>
        )}
      </Text>
      <View style={styles.comprador}>
        <Avatar valor={comprador?.avatar} nombre={comprador?.nombre} tamano={32} />
        <Text style={[styles.texto, styles.flexTexto]}>
          {comprador?.nombre ?? 'Comprador'}
          {comprador?.telefono && !pedidoCerrado(pedido.estado) ? ` · ${comprador.telefono}` : ''}
        </Text>
      </View>
      {pedido.direccion && <Text style={styles.texto}>📍 {pedido.direccion}</Text>}
      {pedido.tracking && <Text style={styles.texto}>🚚 {pedido.tracking}</Text>}

      {pedido.estado === 'pendiente_pago' && (
        <Text style={styles.ayuda}>
          Esperando el pago
          {pedido.pagar_antes
            ? ` hasta ${new Date(pedido.pagar_antes).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })}`
            : ''}
          .
        </Text>
      )}

      {pedido.estado === 'en_validacion' && pedido.voucher_path && (
        <View style={styles.acciones}>
          <Boton
            texto="Ver voucher"
            icono="ver"
            variante="secundario"
            onPress={() => onVerVoucher(pedido.voucher_path!)}
          />
          <Boton
            texto="Validar pago"
            icono="ok"
            cargando={ocupado}
            onPress={() => ejecutar(() => confirmarPago(pedido.id))}
          />
        </View>
      )}

      {pedido.estado === 'pagado' && (
        <View style={styles.acciones}>
          <Campo
            etiqueta="Código de seguimiento (opcional)"
            value={tracking}
            onChangeText={setTracking}
            placeholder="Shalom, Olva, courier…"
            maxLength={100}
            autoCorrect={false}
            spellCheck={false}
          />
          <Boton
            texto="Marcar en camino"
            icono="envio"
            cargando={ocupado}
            onPress={() => ejecutar(() => marcarEnviado(pedido.id, tracking))}
          />
        </View>
      )}

      <View style={styles.filaEnlaces}>
        {comprador?.telefono && !pedidoCerrado(pedido.estado) && (
          <Pressable
            onPress={() =>
              Linking.openURL(
                enlaceWhatsApp(
                  comprador.telefono!,
                  mensajePedido({
                    saludo: `Hola${comprador.nombre ? ` ${comprador.nombre}` : ''}, te escribo por tu pedido.`,
                    ordenId: pedido.id,
                    items: pedido.orden_items,
                    total: pedido.total,
                    estado: pedido.estado,
                    direccion: pedido.direccion,
                  }),
                ),
              )
            }>
            <View style={styles.conIcono}>
              <Icono nombre="chat" tamano={18} color={colors.verde} />
              <Text style={styles.enlace}>WhatsApp</Text>
            </View>
          </Pressable>
        )}
        {(pedido.estado === 'pendiente_pago' || pedido.estado === 'en_validacion') && (
          <Pressable onPress={anular} disabled={ocupado}>
            <Text style={styles.cancelar}>
              {pedido.estado === 'en_validacion' ? 'Rechazar y anular' : 'Anular pedido'}
            </Text>
          </Pressable>
        )}
      </View>
      {pedido.comprador && (
        <View style={styles.filaEnlaces}>
          {reportado ? (
            <Text style={styles.reportado}>Comprador reportado ✓</Text>
          ) : (
            <Pressable onPress={() => onReportar(pedido.comprador!)} hitSlop={8}>
              <Text style={styles.moderacion}>Reportar comprador</Text>
            </Pressable>
          )}
          {bloqueado || puedeBloquear ? (
            <Pressable onPress={bloquearComprador} disabled={ocupado} hitSlop={8}>
              <Text style={styles.moderacion}>{bloqueado ? 'Desbloquear comprador' : 'Bloquear comprador'}</Text>
            </Pressable>
          ) : (
            <Pressable
              hitSlop={8}
              onPress={() =>
                alerta(
                  'No puedes bloquearlo aún',
                  'Tiene pedidos en validación o pagados. Envíalos, o cancélalos y devuélvele el dinero, antes de bloquearlo.',
                )
              }>
              <Text style={styles.reportado}>Bloqueo no disponible</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  comprador: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flexTexto: { flex: 1 },
  lista: { backgroundColor: 'transparent' },
  contenido: { padding: 12, gap: 12 },
  tarjeta: { backgroundColor: colors.superficie, borderRadius: 14, padding: 12, gap: 5 },
  filaTitulo: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  productos: { flex: 1, fontSize: 13, fontWeight: '700', color: colors.texto },
  estado: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.verdeProfundo,
    backgroundColor: colors.amarillo,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  total: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 15, color: colors.coral },
  descuento: { fontFamily: undefined, fontSize: 12, fontWeight: '700', color: colors.textoSuave },
  texto: { fontSize: 12, color: colors.texto },
  ayuda: { fontSize: 12, color: colors.textoSuave },
  acciones: { gap: 8, marginTop: 6 },
  filaEnlaces: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  enlace: { color: colors.verde, fontWeight: '700' },
  conIcono: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cancelar: { color: colors.error, fontWeight: '600' },
  moderacion: { fontSize: 11, color: colors.textoSuave, textDecorationLine: 'underline' },
  reportado: { fontSize: 11, color: colors.textoTenue },
  vacio: { textAlign: 'center', color: colors.texto, padding: 32 },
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

import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FotoProducto } from '@/components/FotoProducto';
import { elegirImagenes, type ImagenLocal } from '@/lib/archivos';
import {
  cancelarOrden,
  confirmarEntrega,
  enlaceWhatsApp,
  pedidoCerrado,
  mensajePedido,
  obtenerOrden,
  registrarPago,
  subirVoucher,
  type Orden,
} from '@/lib/ordenes';
import { useAuth } from '@/lib/auth';
import { miPerfil } from '@/lib/avatares';
import { formatoPrecio } from '@/lib/productos';
import { supabase } from '@/lib/supabase';
import { CalificarPedido } from '@/components/CalificarPedido';
import { Icono } from '@/components/Icono';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';
import { alerta } from '@/components/Dialogo';

// Pago Yape/Plin directo al vendedor (MVP).
// Suposición: el número de Yape/Plin de la tienda es su WhatsApp.
export default function Checkout() {
  const { ordenId } = useLocalSearchParams<{ ordenId: string }>();
  const [orden, setOrden] = useState<Orden | null>(null);
  const [cargando, setCargando] = useState(true);
  const [direccion, setDireccion] = useState('');
  const { session } = useAuth();
  const uid = session?.user.id;
  // Si su perfil no tiene nombre, se le pide aquí: es cuando la tienda lo necesita.
  const [pideNombre, setPideNombre] = useState(false);
  const [nombre, setNombre] = useState('');
  const [voucher, setVoucher] = useState<ImagenLocal | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [cambiandoVoucher, setCambiandoVoucher] = useState(false);
  const alturaHeader = useHeaderHeight();
  const { bottom } = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);

  const aplicar = useCallback((o: Orden | null) => {
    setOrden(o);
    if (o?.direccion) setDireccion(o.direccion);
  }, []);

  const cargar = useCallback(() => obtenerOrden(ordenId).then(aplicar), [ordenId, aplicar]);

  useEffect(() => {
    if (!uid) return;
    miPerfil(uid)
      .then((p) => setPideNombre(!p?.nombre?.trim()))
      .catch(console.warn);
  }, [uid]);

  useEffect(() => {
    obtenerOrden(ordenId)
      .then(aplicar)
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
  }, [ordenId, aplicar]);

  if (cargando) return <ActivityIndicator style={styles.centro} color={colors.verde} />;
  if (!orden) return <Text style={[styles.centro, styles.texto]}>No encontramos esta orden.</Text>;

  const tienda = orden.tiendas;
  // Mientras el vendedor no confirme, el comprador puede reemplazar el voucher.
  const puedeCambiarVoucher = orden.estado === 'en_validacion';
  const esperaPago = orden.estado === 'pendiente_pago' || (puedeCambiarVoucher && cambiandoVoucher);
  const listo = direccion.trim().length >= 10 && !!voucher && (!pideNombre || nombre.trim().length >= 3);

  async function elegirVoucher() {
    const [imagen] = await elegirImagenes(1);
    if (imagen) setVoucher(imagen);
  }

  async function enviar() {
    if (!voucher) return;
    setEnviando(true);
    try {
      if (pideNombre && uid) {
        const { error } = await supabase.from('perfiles').update({ nombre: nombre.trim() }).eq('id', uid);
        if (error) throw new Error('No pudimos guardar tu nombre.');
        setPideNombre(false);
      }
      const ruta = await subirVoucher(ordenId, voucher);
      await registrarPago(ordenId, direccion, ruta);
      await cargar();
      setCambiandoVoucher(false);
      setVoucher(null);
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo enviar.');
    } finally {
      setEnviando(false);
    }
  }

  function recibida() {
    alerta('¿Ya recibiste tu planta?', 'Confirma solo si llegó a tus manos.', [
      { text: 'Todavía no', style: 'cancel' },
      {
        text: 'Sí, la recibí',
        onPress: async () => {
          setEnviando(true);
          try {
            await confirmarEntrega(ordenId);
            await cargar();
          } catch (e) {
            alerta('Ups', e instanceof Error ? e.message : 'No se pudo confirmar.');
          } finally {
            setEnviando(false);
          }
        },
      },
    ]);
  }

  function cancelar() {
    alerta('¿Cancelar la compra?', 'La planta volverá a estar disponible para otros.', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Sí, cancelar',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelarOrden(ordenId);
            router.back();
          } catch (e) {
            alerta('Ups', e instanceof Error ? e.message : 'No se pudo cancelar.');
          }
        },
      },
    ]);
  }

  return (
    // Android a borde completo no achica la vista solo: se usa padding en ambas plataformas.
    <KeyboardAvoidingView style={styles.pantalla} behavior="padding" keyboardVerticalOffset={alturaHeader}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={[styles.contenido, { paddingBottom: 40 + bottom }]}
        keyboardShouldPersistTaps="handled">
        {orden.orden_items.map((item) => (
          <View key={item.id} style={styles.item}>
            <FotoProducto ruta={item.productos?.fotos[0]} style={styles.miniatura} />
            <View style={styles.flex}>
              <Text style={styles.tituloItem}>{item.productos?.titulo ?? item.titulo ?? 'Producto'}</Text>
              <Text style={styles.texto}>
                {item.cantidad} × {formatoPrecio(item.precio_unitario)}
              </Text>
            </View>
          </View>
        ))}
        {orden.descuento > 0 && (
          <View style={styles.filaTotal}>
            <Text style={styles.etiquetaDescuento}>Descuento por seguir a la tienda</Text>
            <Text style={styles.descuento}>−{formatoPrecio(orden.descuento)}</Text>
          </View>
        )}
        <View style={styles.filaTotal}>
          <Text style={styles.etiquetaTotal}>Total</Text>
          <Text style={styles.total}>{formatoPrecio(orden.total)}</Text>
        </View>

        {esperaPago ? (
          <>
            <Seccion titulo="1. Yapea o plinea">
              <Text style={styles.texto}>
                Envía {formatoPrecio(orden.total)} a {tienda?.nombre ?? 'la tienda'}
                {tienda?.whatsapp ? ' al número:' : '. Pídele su número por WhatsApp.'}
              </Text>
              {tienda?.whatsapp && (
                <Text style={styles.numero} selectable>
                  {tienda.whatsapp}
                </Text>
              )}
              {tienda?.whatsapp && tienda.yape_titular && (
                <Text style={styles.titular}>A nombre de {tienda.yape_titular}</Text>
              )}
              {orden.pagar_antes && (
                <Text style={styles.plazo}>
                  Tienes hasta{' '}
                  {new Date(orden.pagar_antes).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })}
                </Text>
              )}
            </Seccion>

            <Seccion titulo="2. Sube la captura del pago">
              <Pressable onPress={elegirVoucher} style={styles.cajaVoucher}>
                {voucher ? (
                  <Image source={voucher.uri} style={styles.voucher} contentFit="contain" />
                ) : (
                  <>
                    <Icono nombre="galeria" tamano={32} color={colors.verde} />
                    <Text style={styles.enlace}>Elegir captura de la galería</Text>
                  </>
                )}
              </Pressable>
            </Seccion>

            <Seccion titulo="3. ¿A dónde la enviamos?">
              {pideNombre && (
                <TextInput
                  style={styles.input}
                  value={nombre}
                  onChangeText={setNombre}
                  placeholder="Nombre de quien recibe"
                  placeholderTextColor={colors.textoTenue}
                  maxLength={80}
                  autoCapitalize="words"
                  autoComplete="name"
                  textContentType="name"
                />
              )}
              <TextInput
                style={styles.input}
                value={direccion}
                onChangeText={setDireccion}
                placeholder="Dirección, distrito, referencia"
                placeholderTextColor={colors.textoTenue}
                multiline
                maxLength={300}
                autoCorrect
                spellCheck
                autoCapitalize="sentences"
                autoComplete="street-address"
                textContentType="fullStreetAddress"
                onFocus={() => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 250)}
              />
            </Seccion>

            <Pressable
              onPress={enviar}
              disabled={!listo || enviando}
              style={[styles.boton, (!listo || enviando) && styles.inactivo]}>
              {enviando ? (
                <ActivityIndicator color={colors.crema} />
              ) : (
                <View style={styles.fila}>
                  <Icono nombre="enviar" tamano={20} color={colors.crema} />
                  <Text style={styles.textoBoton}>Enviar voucher</Text>
                </View>
              )}
            </Pressable>
            {orden.estado === 'pendiente_pago' ? (
              <Pressable onPress={cancelar} style={styles.centrado}>
                <Text style={styles.cancelar}>Cancelar compra</Text>
              </Pressable>
            ) : (
              <Pressable onPress={() => setCambiandoVoucher(false)} style={styles.centrado}>
                <Text style={styles.enlace}>Mantener el voucher anterior</Text>
              </Pressable>
            )}
          </>
        ) : (
          <Seccion titulo={tituloEstado(orden)}>
            <Text style={styles.texto}>{detalleEstado(orden)}</Text>
            {puedeCambiarVoucher && (
              <Pressable onPress={() => setCambiandoVoucher(true)}>
                <Text style={styles.enlace}>Cambiar voucher</Text>
              </Pressable>
            )}
            {orden.estado === 'enviado' && (
              <Pressable onPress={recibida} disabled={enviando} style={[styles.boton, enviando && styles.inactivo]}>
                <View style={styles.fila}>
                  <Icono nombre="ok" tamano={20} color={colors.crema} />
                  <Text style={styles.textoBoton}>Ya la recibí</Text>
                </View>
              </Pressable>
            )}
          </Seccion>
        )}

        {orden.estado === 'entregado' && tienda && <CalificarPedido ordenId={ordenId} tiendaNombre={tienda.nombre} />}

        {pedidoCerrado(orden.estado) ? (
          <Text style={styles.cerrado}>Este pedido está cerrado: ya no puedes escribir a la tienda desde aquí.</Text>
        ) : (
          tienda?.whatsapp && (
            <Pressable
              style={[styles.centrado, styles.fila]}
              onPress={() =>
                Linking.openURL(
                  enlaceWhatsApp(
                    tienda.whatsapp!,
                    mensajePedido({
                      saludo: `Hola ${tienda.nombre}, te escribo por mi pedido.`,
                      ordenId,
                      items: orden.orden_items,
                      total: orden.total,
                      estado: orden.estado,
                    }),
                  ),
                )
              }>
              <Icono nombre="chat" tamano={20} color={colors.verde} />
              <Text style={styles.enlace}>Escribir a la tienda por WhatsApp</Text>
            </Pressable>
          )
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function tituloEstado(o: Orden) {
  switch (o.estado) {
    case 'pendiente_pago':
      return 'Espera pago';
    case 'en_validacion':
      return 'En validación ⏳';
    case 'pagado':
      return 'Pago confirmado';
    case 'enviado':
      return 'En camino 🚚';
    case 'entregado':
      return 'Entregado';
    case 'cancelado':
      return 'Orden cancelada';
    case 'anulado':
      return 'Pedido anulado';
    case 'vencido':
      return 'Pedido vencido';
  }
}

function detalleEstado(o: Orden) {
  switch (o.estado) {
    case 'pendiente_pago':
      return 'Aún no envías tu voucher.';
    case 'en_validacion':
      return 'Recibimos tu voucher. La tienda lo está validando y te avisará cuando lo confirme.';
    case 'pagado':
      return 'La tienda está preparando tu planta.';
    case 'enviado':
      return o.tracking ? `Código de seguimiento: ${o.tracking}` : 'Tu planta ya salió.';
    case 'entregado':
      return '¡Disfruta tu planta!';
    case 'cancelado':
      return 'Esta compra se canceló y la planta volvió a estar disponible.';
    case 'vencido':
      return 'No enviaste tu voucher a tiempo y el pedido venció. La planta volvió a estar disponible.';
    case 'anulado':
      return 'La tienda anuló este pedido y ya no está activo. No tienes que pagar nada; si ya habías pagado, escríbele para coordinar la devolución.';
  }
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <View style={styles.seccion}>
      <Text style={styles.tituloSeccion}>{titulo}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.fondo },
  centro: { flex: 1, textAlign: 'center', textAlignVertical: 'center', backgroundColor: colors.fondo },
  contenido: { padding: 16, gap: 16, paddingBottom: 40 },
  flex: { flex: 1 },
  item: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  miniatura: { width: 64, height: 64, borderRadius: 12 },
  tituloItem: { fontSize: 15, fontWeight: '700', color: colors.texto },
  filaTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.borde,
    paddingTop: 12,
  },
  etiquetaTotal: { fontSize: 15, fontWeight: '700', color: colors.texto },
  total: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 21, color: colors.coral },
  etiquetaDescuento: { fontSize: 13, color: colors.textoSuave },
  descuento: { fontSize: 15, fontWeight: '800', color: colors.verde },
  seccion: { backgroundColor: colors.superficie, borderRadius: 16, padding: 16, gap: 10 },
  tituloSeccion: { ...tipografia.subtitulo, fontSize: 15, color: colors.texto },
  texto: { fontSize: 14, color: colors.texto, lineHeight: 18 },
  numero: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: colors.verde, letterSpacing: 1 },
  titular: { fontSize: 12, color: colors.textoTenue, marginTop: -4 },
  plazo: { fontSize: 12, color: colors.textoSuave },
  cajaVoucher: {
    gap: 6,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.verde,
    borderRadius: 12,
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  voucher: { width: '100%', height: 160 },
  input: {
    borderWidth: 1.5,
    borderColor: colors.borde,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
    color: colors.texto,
  },
  boton: { backgroundColor: colors.verde, borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  inactivo: { opacity: 0.5 },
  textoBoton: { color: colors.crema, fontWeight: '800', fontSize: 15 },
  centrado: { alignSelf: 'center', padding: 8 },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  enlace: { color: colors.verde, fontWeight: '700', fontSize: 14 },
  cerrado: { fontSize: 12, color: colors.textoSuave, textAlign: 'center' },
  cancelar: { color: colors.error, fontWeight: '600' },
});

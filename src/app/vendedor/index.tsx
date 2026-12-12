import { Link, Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { useMiTienda } from '@/hooks/useMiTienda';
import { cerrarMiTienda } from '@/lib/social';
import { escribirSoporteCorreo, escribirSoporteWhatsApp } from '@/lib/soporte';
import { obtenerMiVerificacion, type MiVerificacion } from '@/lib/verificacion';
import { Icono, type NombreIcono } from '@/components/Icono';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';
import { useMargenInferior } from '@/hooks/useMargenInferior';
import { alerta } from '@/components/Dialogo';

const ESTADO = {
  pendiente: {
    texto: 'Tu tienda aún no está visible. Mientras la aprobamos, ya puedes cargar productos.',
    fondo: colors.tinteAmarillo,
  },
  aprobada: { texto: 'Tu tienda está visible para todos.', fondo: colors.tinteVerde },
  suspendida: { texto: 'Tu tienda está suspendida. Escríbenos para revisarlo.', fondo: colors.tinteCoral },
} as const;

export default function PanelVendedor() {
  const margen = useMargenInferior();
  const { tienda, cargando } = useMiTienda();
  const tiendaId = tienda?.id;
  const [verificacion, setVerificacion] = useState<MiVerificacion | null | undefined>(undefined);
  const [cerrando, setCerrando] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!tiendaId) return;
      obtenerMiVerificacion(tiendaId)
        .then(setVerificacion)
        .catch((e) => console.warn(e));
    }, [tiendaId]),
  );

  if (cargando) return <ActivityIndicator style={styles.centro} color={colors.verde} />;
  if (!tienda) return <Redirect href="/vendedor/registro-tienda" />;

  const estado = ESTADO[tienda.estado];
  const id = tienda.id;

  function cerrar() {
    alerta(
      '¿Cerrar tu tienda?',
      'Se borran tu tienda, tus productos y fotos, tu verificación, reseñas y seguidores. Los pedidos que esperan pago se anulan. No se puede deshacer.\n\nSi tienes pedidos pagados, por validar o en camino, primero complétalos.',
      [
        { text: 'Volver', style: 'cancel' },
        {
          text: 'Cerrar tienda',
          style: 'destructive',
          onPress: async () => {
            setCerrando(true);
            try {
              await cerrarMiTienda(id);
              alerta('Tu tienda se cerró', 'Puedes abrir otra cuando quieras desde tu perfil.');
              router.dismissTo('/perfil');
            } catch (e) {
              alerta('No se pudo cerrar', e instanceof Error ? e.message : 'Inténtalo de nuevo.');
              setCerrando(false);
            }
          },
        },
      ],
    );
  }

  return (
    <ScrollView contentContainerStyle={[styles.contenido, margen]}>
      <View style={styles.cabecera}>
        <FotoProducto ruta={tienda.logo_path ?? undefined} style={styles.logo} />
        <Text style={styles.nombre}>{tienda.nombre}</Text>
        {tienda.ciudad && <Text style={styles.ciudad}>{tienda.ciudad}</Text>}
      </View>
      <View style={[styles.aviso, { backgroundColor: estado.fondo }]}>
        <Text style={styles.textoAviso}>{estado.texto}</Text>
        {tienda.estado === 'suspendida' && tienda.motivo_suspension && (
          <Text style={styles.textoAviso}>Motivo: {tienda.motivo_suspension}</Text>
        )}
      </View>
      {verificacion !== undefined && <AvisoVerificacion verificacion={verificacion} />}
      <Opcion
        icono="planta"
        href="/vendedor/productos"
        titulo="Mis productos"
        detalle="Crea, edita y publica tus plantas"
      />
      <Opcion
        icono="pedidos"
        href="/vendedor/pedidos"
        titulo="Pedidos recibidos"
        detalle="Confirma pagos y marca envíos"
      />
      <Opcion
        icono="estadisticas"
        href="/vendedor/estadisticas"
        titulo="Estadísticas"
        detalle="Ventas, vistas, seguidores y lo más vendido"
      />
      <Opcion
        icono="editar"
        href="/vendedor/editar-tienda"
        titulo="Editar tienda"
        detalle="Nombre, logo, WhatsApp y descripción"
      />
      <Opcion
        icono="promo"
        href="/vendedor/promociones"
        titulo="Promociones"
        detalle="Descuento para seguidores y mensaje destacado"
      />
      <Pressable onPress={cerrar} disabled={cerrando} style={styles.cerrar} accessibilityRole="button">
        {cerrando ? (
          <ActivityIndicator color={colors.error} />
        ) : (
          <>
            <Icono nombre="borrar" tamano={18} color={colors.error} />
            <Text style={styles.textoCerrar}>
              {tienda.estado === 'aprobada' ? 'Cerrar mi tienda' : 'Retirar mi solicitud de tienda'}
            </Text>
          </>
        )}
      </Pressable>
    </ScrollView>
  );
}

// Colores por estado de la verificación, distintos de las opciones blancas del menú.
const TEMAS = {
  accion: { fondo: colors.tinteAmarillo, borde: colors.amarillo, texto: colors.texto },
  espera: { fondo: colors.tinteAzul, borde: colors.bordeAzul, texto: colors.textoTinteAzul },
  error: { fondo: colors.tinteCoral, borde: '#E5533D', texto: colors.textoTinteCoral },
  ok: { fondo: colors.tinteVerde, borde: colors.verde, texto: colors.texto },
};

function AvisoVerificacion({ verificacion }: { verificacion: MiVerificacion | null }) {
  const contenido: { titulo: string; detalle: string; tema: (typeof TEMAS)[keyof typeof TEMAS]; icono: NombreIcono } =
    !verificacion
      ? {
          titulo: 'Verifica tu identidad',
          detalle: 'Sube tu DNI y una selfie para que aprobemos tu tienda.',
          tema: TEMAS.accion,
          icono: 'verificado',
        }
      : verificacion.estado === 'rechazada'
        ? {
            titulo: 'Verificación rechazada',
            detalle: `${verificacion.motivo_rechazo ?? 'Revisa tus datos.'} Toca para corregir y reenviar.`,
            tema: TEMAS.error,
            icono: 'alerta',
          }
        : verificacion.estado === 'pendiente'
          ? {
              titulo: 'Identidad en revisión',
              detalle: 'Un admin está revisando tus documentos.',
              tema: TEMAS.espera,
              icono: 'espera',
            }
          : {
              titulo: '¿Dudas o algún problema?',
              detalle: 'Comunícate con la administración de Mío 10 ante cualquier eventualidad o pregunta.',
              tema: TEMAS.ok,
              icono: 'ayuda',
            };

  // Con la identidad aprobada no hay nada que hacer en Verificación: el aviso ofrece contactar a la administración.
  if (verificacion?.estado === 'aprobada') {
    return (
      <View
        style={[
          styles.opcion,
          styles.conBorde,
          { backgroundColor: contenido.tema.fondo, borderColor: contenido.tema.borde },
        ]}>
        <Icono nombre={contenido.icono} tamano={26} color={contenido.tema.texto} />
        <View style={styles.flex}>
          <Text style={[styles.tituloOpcion, { color: contenido.tema.texto }]}>{contenido.titulo}</Text>
          <Text style={[styles.detalle, { color: contenido.tema.texto }]}>{contenido.detalle}</Text>
          <View style={styles.contactos}>
            <Pressable
              style={styles.contacto}
              onPress={() => escribirSoporteWhatsApp().catch(() => alerta('No pudimos abrir WhatsApp.'))}
              accessibilityRole="button">
              <Text style={styles.textoContacto}>WhatsApp</Text>
            </Pressable>
            <Pressable
              style={styles.contacto}
              onPress={() => escribirSoporteCorreo().catch(() => alerta('No pudimos abrir tu correo.'))}
              accessibilityRole="button">
              <Text style={styles.textoContacto}>Correo</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  return (
    <Link href="/vendedor/verificacion" asChild>
      {/* Link asChild no acepta arreglos de estilos: se aplanan. */}
      <Pressable
        style={StyleSheet.flatten([
          styles.opcion,
          styles.conBorde,
          { backgroundColor: contenido.tema.fondo, borderColor: contenido.tema.borde },
        ])}>
        <Icono nombre={contenido.icono} tamano={26} color={contenido.tema.texto} />
        <View style={styles.flex}>
          <Text style={[styles.tituloOpcion, { color: contenido.tema.texto }]}>{contenido.titulo}</Text>
          <Text style={[styles.detalle, { color: contenido.tema.texto }]}>{contenido.detalle}</Text>
        </View>
        <Icono nombre="siguiente" color={contenido.tema.texto} />
      </Pressable>
    </Link>
  );
}

function Opcion({
  icono,
  href,
  titulo,
  detalle,
}: {
  icono: NombreIcono;
  href:
    | '/vendedor/productos'
    | '/vendedor/pedidos'
    | '/vendedor/editar-tienda'
    | '/vendedor/promociones'
    | '/vendedor/estadisticas';
  titulo: string;
  detalle: string;
}) {
  return (
    <Link href={href} asChild>
      <Pressable style={styles.opcion}>
        <Icono nombre={icono} tamano={26} color={colors.verde} />
        <View style={styles.flex}>
          <Text style={styles.tituloOpcion}>{titulo}</Text>
          <Text style={styles.detalle}>{detalle}</Text>
        </View>
        <Icono nombre="siguiente" color={colors.verde} />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  cerrar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 16, marginTop: 24 },
  textoCerrar: { color: colors.error, fontWeight: '700', fontSize: 15 },
  centro: { flex: 1, backgroundColor: colors.fondo },
  contenido: { padding: 16, gap: 12 },
  flex: { flex: 1 },
  cabecera: { alignItems: 'center', gap: 4, marginBottom: 8 },
  logo: { width: 96, height: 96, borderRadius: 48 },
  nombre: { ...tipografia.titulo, fontSize: 26, color: colors.texto, marginTop: 8 },
  ciudad: { color: colors.textoSuave },
  aviso: { borderRadius: 12, padding: 12 },
  conBorde: { borderWidth: 1.5 },
  contactos: { flexDirection: 'row', gap: 8, marginTop: 8 },
  contacto: {
    borderWidth: 1.5,
    borderColor: colors.verde,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  textoContacto: { color: colors.textoTinteVerde, fontWeight: '800' },
  textoAviso: { color: colors.texto, fontWeight: '600' },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.superficie,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  tituloOpcion: { fontSize: 17, fontWeight: '800', color: colors.texto },
  detalle: { fontSize: 13, color: colors.textoSuave },
  flecha: { fontSize: 28, color: colors.verde },
});

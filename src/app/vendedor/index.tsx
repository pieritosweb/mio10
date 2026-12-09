import { Link, Redirect, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { useMiTienda } from '@/hooks/useMiTienda';
import { obtenerMiVerificacion, type MiVerificacion } from '@/lib/verificacion';
import { Icono, type NombreIcono } from '@/components/Icono';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';

const ESTADO = {
  pendiente: {
    texto: 'Tu tienda aún no está visible. Mientras la aprobamos, ya puedes cargar productos.',
    fondo: colors.amarillo,
  },
  aprobada: { texto: 'Tu tienda está visible para todos.', fondo: '#D7F2DF' },
  suspendida: { texto: 'Tu tienda está suspendida. Escríbenos para revisarlo.', fondo: '#FAD4CC' },
} as const;

export default function PanelVendedor() {
  const { tienda, cargando } = useMiTienda();
  const tiendaId = tienda?.id;
  const [verificacion, setVerificacion] = useState<MiVerificacion | null | undefined>(undefined);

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

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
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
        icono="editar"
        href="/vendedor/editar-tienda"
        titulo="Editar tienda"
        detalle="Nombre, logo, WhatsApp y descripción"
      />
    </ScrollView>
  );
}

// Colores por estado de la verificación, distintos de las opciones blancas del menú.
const TEMAS = {
  accion: { fondo: '#FFF1BF', borde: colors.amarillo, texto: colors.verdeProfundo },
  espera: { fondo: '#DCEBFA', borde: '#7FB0E3', texto: '#163A5F' },
  error: { fondo: '#FDE2DC', borde: '#E5533D', texto: '#8A1F11' },
  ok: { fondo: '#D7F2DF', borde: colors.verde, texto: colors.verdeProfundo },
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
              titulo: 'Identidad verificada',
              detalle: 'Los compradores te ven como vendedor verificado.',
              tema: TEMAS.ok,
              icono: 'ok',
            };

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
  href: '/vendedor/productos' | '/vendedor/pedidos' | '/vendedor/editar-tienda';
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
  centro: { flex: 1, backgroundColor: colors.crema },
  contenido: { padding: 16, gap: 12 },
  flex: { flex: 1 },
  cabecera: { alignItems: 'center', gap: 4, marginBottom: 8 },
  logo: { width: 96, height: 96, borderRadius: 48 },
  nombre: { ...tipografia.titulo, fontSize: 26, color: colors.verdeProfundo, marginTop: 8 },
  ciudad: { color: '#5B6F65' },
  aviso: { borderRadius: 12, padding: 12 },
  conBorde: { borderWidth: 1.5 },
  textoAviso: { color: colors.verdeProfundo, fontWeight: '600' },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  tituloOpcion: { fontSize: 17, fontWeight: '800', color: colors.verdeProfundo },
  detalle: { fontSize: 13, color: '#5B6F65' },
  flecha: { fontSize: 28, color: colors.verde },
});

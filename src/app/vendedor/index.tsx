import { Link, Redirect } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { useMiTienda } from '@/hooks/useMiTienda';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';

const ESTADO = {
  pendiente: {
    texto: 'En revisión: te avisaremos cuando tu tienda esté aprobada. Mientras, ya puedes cargar productos.',
    fondo: colors.amarillo,
  },
  aprobada: { texto: 'Tu tienda está visible para todos.', fondo: '#D7F2DF' },
  suspendida: { texto: 'Tu tienda está suspendida. Escríbenos para revisarlo.', fondo: '#FAD4CC' },
} as const;

export default function PanelVendedor() {
  const { tienda, cargando } = useMiTienda();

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
      </View>
      <Opcion href="/vendedor/productos" titulo="Mis productos" detalle="Crea, edita y publica tus plantas" />
      <Opcion href="/vendedor/pedidos" titulo="Pedidos recibidos" detalle="Confirma pagos y marca envíos" />
      <Opcion href="/vendedor/editar-tienda" titulo="Editar tienda" detalle="Nombre, logo, WhatsApp y descripción" />
    </ScrollView>
  );
}

function Opcion({
  href,
  titulo,
  detalle,
}: {
  href: '/vendedor/productos' | '/vendedor/pedidos' | '/vendedor/editar-tienda';
  titulo: string;
  detalle: string;
}) {
  return (
    <Link href={href} asChild>
      <Pressable style={styles.opcion}>
        <View style={styles.flex}>
          <Text style={styles.tituloOpcion}>{titulo}</Text>
          <Text style={styles.detalle}>{detalle}</Text>
        </View>
        <Text style={styles.flecha}>›</Text>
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
  textoAviso: { color: colors.verdeProfundo, fontWeight: '600' },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
  },
  tituloOpcion: { fontSize: 17, fontWeight: '800', color: colors.verdeProfundo },
  detalle: { fontSize: 13, color: '#5B6F65' },
  flecha: { fontSize: 28, color: colors.verde },
});

import { StyleSheet, Text, View } from 'react-native';

import { Icono } from '@/components/Icono';
import { colors } from '@/theme/colors';

/**
 * Promo de la tienda: su descuento para seguidores (si tiene) y su mensaje propio.
 * - "invitar": aún no la sigue → "Síguenos y llévate X%…"
 * - "listo": la sigue y no lo ha usado → "Tienes X% en tu primera compra"
 * - "usado" o "vista": no se ofrece el descuento (ya lo usó, o es la propia tienda/admin).
 */
export function BannerPromo({
  descuento,
  texto,
  estado,
  compacto,
}: {
  descuento: number;
  texto: string | null;
  estado: 'invitar' | 'listo' | 'usado' | 'vista';
  compacto?: boolean;
}) {
  const conDescuento = descuento > 0 && estado !== 'usado';
  const mensaje = texto?.trim();
  if (!conDescuento && !mensaje) return null;

  const lineaDescuento =
    estado === 'listo'
      ? `Tienes ${descuento}% de descuento en tu primera compra aquí ✓`
      : estado === 'vista'
        ? `${descuento}% de descuento para seguidores en su primera compra`
        : `Síguenos y llévate ${descuento}% en tu primera compra`;

  return (
    <View style={[styles.banner, estado === 'listo' && styles.listo, compacto && styles.compacto]}>
      <Icono nombre="promo" tamano={22} color={estado === 'listo' ? colors.verde : colors.amarillo} />
      <View style={styles.flex}>
        {conDescuento && <Text style={styles.descuento}>{lineaDescuento}</Text>}
        {mensaje && <Text style={[styles.mensaje, !conDescuento && styles.soloMensaje]}>{mensaje}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.superficieAlta,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  listo: { borderColor: colors.verde, backgroundColor: colors.tinteVerde },
  compacto: { padding: 10 },
  flex: { flex: 1, gap: 2 },
  descuento: { fontSize: 15, fontWeight: '800', color: colors.texto },
  mensaje: { fontSize: 14, color: colors.textoSuave },
  soloMensaje: { fontSize: 15, fontWeight: '700', color: colors.texto },
});

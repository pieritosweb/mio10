import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { formatoPrecio, type ProductoFeed } from '@/lib/productos';
import { colors } from '@/theme/colors';

export function TarjetaProducto({ producto }: { producto: ProductoFeed }) {
  return (
    <Link href={`/producto/${producto.id}`} asChild>
      <Pressable style={styles.tarjeta}>
        <FotoProducto ruta={producto.fotos[0]} style={styles.foto} />
        {producto.stock === 1 && (
          <View style={styles.insignia}>
            <Text style={styles.textoInsignia}>¡Solo 1!</Text>
          </View>
        )}
        <View style={styles.info}>
          <Text style={styles.titulo} numberOfLines={2}>
            {producto.titulo}
          </Text>
          <Text style={styles.precio}>{formatoPrecio(producto.precio)}</Text>
          <Text style={styles.tienda} numberOfLines={1}>
            {producto.tiendas?.nombre}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flex: 1,
    backgroundColor: colors.superficie,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borde,
  },
  foto: { aspectRatio: 1 },
  insignia: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: colors.amarillo,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  textoInsignia: { color: colors.verdeProfundo, fontWeight: '800', fontSize: 11 },
  info: { paddingHorizontal: 8, paddingVertical: 6, gap: 1 },
  titulo: { fontSize: 13, fontWeight: '600', color: colors.texto, minHeight: 32 },
  precio: { fontFamily: 'Nunito_900Black', fontSize: 16, color: colors.coral },
  tienda: { fontSize: 11, color: colors.textoSuave },
});

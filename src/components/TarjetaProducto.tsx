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
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borde,
  },
  foto: { aspectRatio: 1 },
  insignia: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: colors.amarillo,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  textoInsignia: { color: colors.verdeProfundo, fontWeight: '800', fontSize: 12 },
  info: { padding: 10, gap: 2 },
  titulo: { fontSize: 14, fontWeight: '600', color: colors.texto, minHeight: 36 },
  precio: { fontFamily: 'Nunito_900Black', fontSize: 18, color: colors.coral },
  tienda: { fontSize: 12, color: colors.textoSuave },
});

import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BotonFavorito } from '@/components/BotonFavorito';
import { FotoProducto } from '@/components/FotoProducto';
import { formatoPrecio, type ProductoFeed } from '@/lib/productos';
import { colors } from '@/theme/colors';

export function TarjetaProducto({ producto }: { producto: ProductoFeed }) {
  // El ❤️ va fuera del enlace (encima, como hermano): dentro, el toque se lo lleva la tarjeta.
  return (
    <View style={styles.contenedor}>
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
      <View style={styles.corazon}>
        <BotonFavorito producto={producto.id} tamano={18} flotante />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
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
  corazon: { position: 'absolute', top: 6, right: 6 },
  info: { paddingHorizontal: 8, paddingVertical: 6, gap: 1 },
  titulo: { fontSize: 12, fontWeight: '600', color: colors.texto, minHeight: 32 },
  precio: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 15, color: colors.coral },
  tienda: { fontSize: 11, color: colors.textoSuave },
});

import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BotonFavorito } from '@/components/BotonFavorito';
import { FotoProducto } from '@/components/FotoProducto';
import { textoCuenta, useCuentaRegresiva } from '@/hooks/useCuentaRegresiva';
import { formatoPrecio, type ProximoDrop } from '@/lib/productos';
import { colors } from '@/theme/colors';

/** Fila horizontal de drops programados con su cuenta regresiva. */
export function ProximosDrops({ drops }: { drops: ProximoDrop[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fila}>
      {drops.map((d) => (
        <TarjetaDrop key={d.id} drop={d} />
      ))}
    </ScrollView>
  );
}

function TarjetaDrop({ drop }: { drop: ProximoDrop }) {
  const falta = useCuentaRegresiva(drop.publica_en);
  return (
    <View style={styles.tarjeta}>
      <Link href={`/producto/${drop.id}`} asChild>
        <Pressable style={styles.contenido}>
          <View>
            <FotoProducto ruta={drop.fotos[0]} style={styles.foto} />
            <Text style={styles.cuenta}>{falta > 0 ? `⏰ ${textoCuenta(falta)}` : '🔥 ¡Ya sale!'}</Text>
          </View>
          <Text style={styles.titulo} numberOfLines={1}>
            {drop.titulo}
          </Text>
          <Text style={styles.tienda} numberOfLines={1}>
            {drop.tiendas.nombre}
          </Text>
          <Text style={styles.precio}>{formatoPrecio(drop.precio)}</Text>
        </Pressable>
      </Link>
      <View style={styles.corazon}>
        <BotonFavorito producto={drop.id} tamano={18} flotante />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { gap: 10 },
  tarjeta: { width: 140 },
  contenido: { backgroundColor: colors.superficie, borderRadius: 14, overflow: 'hidden', paddingBottom: 8 },
  foto: { width: 140, height: 140 },
  cuenta: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    backgroundColor: colors.coral,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    overflow: 'hidden',
    fontVariant: ['tabular-nums'],
  },
  titulo: { fontSize: 12, fontWeight: '700', color: colors.texto, paddingHorizontal: 8, paddingTop: 6 },
  tienda: { fontSize: 11, color: colors.textoSuave, paddingHorizontal: 8 },
  precio: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 13, color: colors.coral, paddingHorizontal: 8 },
  corazon: { position: 'absolute', top: 6, right: 6 },
});

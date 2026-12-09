import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TarjetaProducto } from '@/components/TarjetaProducto';
import { listarFeed, type ProductoFeed } from '@/lib/productos';
import { colors } from '@/theme/colors';

// TODO (fase 2): subastas y sección "terminan pronto".
export default function Inicio() {
  const [productos, setProductos] = useState<ProductoFeed[]>([]);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setProductos(await listarFeed());
      setError(null);
    } catch (e) {
      console.warn(e);
      setError('No pudimos cargar las plantas. Desliza para reintentar.');
    } finally {
      setCargando(false);
    }
  }, []);

  // Recarga al volver al feed (por ejemplo, después de comprar).
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  const categorias = [...new Set(productos.map((p) => p.categoria).filter((c): c is string => !!c))];
  const visibles = categoria ? productos.filter((p) => p.categoria === categoria) : productos;

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={styles.contenido}
      data={visibles}
      keyExtractor={(p) => p.id}
      numColumns={2}
      columnWrapperStyle={styles.fila}
      renderItem={({ item }) => <TarjetaProducto producto={item} />}
      refreshControl={
        <RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />
      }
      ListHeaderComponent={
        categorias.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Chip texto="Todas" activo={!categoria} onPress={() => setCategoria(null)} />
            {categorias.map((c) => (
              <Chip key={c} texto={c} activo={categoria === c} onPress={() => setCategoria(c)} />
            ))}
          </ScrollView>
        ) : undefined
      }
      ListEmptyComponent={
        cargando ? undefined : (
          <View style={styles.vacio}>
            <Text style={styles.textoVacio}>{error ?? 'Aún no hay plantas a la venta.'}</Text>
          </View>
        )
      }
    />
  );
}

function Chip({ texto, activo, onPress }: { texto: string; activo: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, activo && styles.chipActivo]}>
      <Text style={[styles.textoChip, activo && styles.textoChipActivo]}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.crema },
  contenido: { padding: 12, gap: 12 },
  fila: { gap: 12 },
  chips: { gap: 8, paddingBottom: 4 },
  chip: {
    borderWidth: 1.5,
    borderColor: colors.verde,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  chipActivo: { backgroundColor: colors.verde },
  textoChip: { color: colors.verde, fontWeight: '700' },
  textoChipActivo: { color: colors.crema },
  vacio: { padding: 32, alignItems: 'center' },
  textoVacio: { color: colors.verdeProfundo, textAlign: 'center' },
});

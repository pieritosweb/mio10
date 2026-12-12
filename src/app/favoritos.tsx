import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { TarjetaProducto } from '@/components/TarjetaProducto';
import { useMargenInferior } from '@/hooks/useMargenInferior';
import { listarFavoritos, useFavoritos, type ProductoFavorito } from '@/lib/favoritos';
import { colors } from '@/theme/colors';

/** Plantas guardadas con ❤️. Las agotadas o pausadas se ven atenuadas: avisamos si vuelven. */
export default function Favoritos() {
  const margen = useMargenInferior();
  const anchoCelda = (useWindowDimensions().width - 12 * 2 - 10) / 2;
  const guardados = useFavoritos();
  const [plantas, setPlantas] = useState<ProductoFavorito[]>([]);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    listarFavoritos()
      .then(setPlantas)
      .catch(console.warn)
      .finally(() => setCargando(false));
  }, []);

  useFocusEffect(cargar);

  // Al quitar el corazón aquí mismo, la planta sale de la lista sin recargar.
  const visibles = plantas.filter((p) => guardados.has(p.id));

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={[styles.contenido, margen]}
      data={visibles}
      keyExtractor={(p) => p.id}
      numColumns={2}
      columnWrapperStyle={styles.fila}
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
      ListHeaderComponent={
        visibles.length > 0 ? (
          <Text style={styles.ayuda}>
            Te avisamos si bajan de precio, si quedan pocas o si vuelven a estar disponibles.
          </Text>
        ) : undefined
      }
      renderItem={({ item }) => {
        const disponible = item.estado === 'publicado' && item.stock > 0;
        return (
          <View style={[{ width: anchoCelda }, !disponible && styles.apagada]}>
            <TarjetaProducto producto={item} />
            {!disponible && <Text style={styles.agotada}>No disponible</Text>}
          </View>
        );
      }}
      ListEmptyComponent={
        cargando ? undefined : (
          <Text style={styles.vacio}>
            Aún no guardas plantas. Toca el ❤️ en las que te gusten y te avisamos si bajan de precio.
          </Text>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  lista: { flex: 1, backgroundColor: colors.fondo },
  contenido: { padding: 12, gap: 10 },
  fila: { gap: 10 },
  ayuda: { fontSize: 12, color: colors.textoSuave },
  apagada: { opacity: 0.55 },
  agotada: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: colors.superficieAlta,
    color: colors.texto,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  vacio: { textAlign: 'center', color: colors.texto, padding: 32 },
});

import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { Boton } from '@/components/Formulario';
import { useMiTienda } from '@/hooks/useMiTienda';
import { formatoPrecio } from '@/lib/productos';
import { listarMisProductos, type MiProducto } from '@/lib/vendedor';
import { colors } from '@/theme/colors';
import { useMargenInferior } from '@/hooks/useMargenInferior';

const ETIQUETA = { publicado: 'Publicado', borrador: 'Borrador', agotado: 'Agotado', archivado: 'Archivado' };

export default function MisProductos() {
  const margen = useMargenInferior();
  const { tienda } = useMiTienda();
  const tiendaId = tienda?.id;
  const [productos, setProductos] = useState<MiProducto[]>([]);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(() => {
    if (!tiendaId) return;
    setCargando(true);
    listarMisProductos(tiendaId)
      .then(setProductos)
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
  }, [tiendaId]);

  useFocusEffect(cargar);

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={[styles.contenido, margen]}
      data={productos}
      keyExtractor={(p) => p.id}
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
      ListHeaderComponent={
        <Boton texto="Nuevo producto" icono="agregar" onPress={() => router.push('/vendedor/productos/nuevo')} />
      }
      renderItem={({ item }) => (
        <Link href={`/vendedor/productos/${item.id}`} asChild>
          <Pressable style={styles.fila}>
            <FotoProducto ruta={item.fotos[0]} style={styles.miniatura} />
            <View style={styles.flex}>
              <Text style={styles.titulo} numberOfLines={1}>
                {item.titulo}
              </Text>
              <Text style={styles.precio}>{formatoPrecio(item.precio)}</Text>
              <Text style={styles.detalle}>Stock: {item.stock}</Text>
            </View>
            <Text style={[styles.estado, item.estado === 'publicado' && styles.publicado]}>
              {ETIQUETA[item.estado]}
            </Text>
          </Pressable>
        </Link>
      )}
      ListEmptyComponent={
        cargando ? undefined : <Text style={styles.vacio}>Aún no tienes productos. ¡Sube tu primera planta!</Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.fondo },
  contenido: { padding: 12, gap: 10 },
  flex: { flex: 1 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.superficie,
    borderRadius: 16,
    padding: 10,
  },
  miniatura: { width: 60, height: 60, borderRadius: 12 },
  titulo: { fontSize: 15, fontWeight: '700', color: colors.texto },
  precio: { fontFamily: 'Nunito_900Black', fontSize: 16, color: colors.coral },
  detalle: { fontSize: 12, color: colors.textoSuave },
  estado: { fontSize: 12, fontWeight: '700', color: colors.textoSuave },
  publicado: { color: colors.verde },
  vacio: { textAlign: 'center', color: colors.texto, padding: 32 },
});

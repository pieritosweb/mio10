import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { Boton } from '@/components/Formulario';
import { textoFechaDrop } from '@/components/SelectorFecha';
import { useMiTienda } from '@/hooks/useMiTienda';
import { formatoPrecio } from '@/lib/productos';
import { listarMisProductos, type MiProducto } from '@/lib/vendedor';
import { colors } from '@/theme/colors';
import { useMargenInferior } from '@/hooks/useMargenInferior';

const ETIQUETA = { publicado: 'Publicado', borrador: 'Borrador', agotado: 'Agotado', archivado: 'Archivado' };

function etiqueta(p: MiProducto) {
  if (p.oculto_por_admin) return 'Oculto por admin';
  if (p.publica_en) return `🔥 Drop · ${textoFechaDrop(new Date(p.publica_en))}`;
  return ETIQUETA[p.estado];
}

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
        <View style={styles.botones}>
          <Boton texto="Nuevo producto" icono="agregar" onPress={() => router.push('/vendedor/productos/nuevo')} />
          <Boton
            texto="Crear varios a la vez"
            icono="copiar"
            variante="secundario"
            onPress={() => router.push('/vendedor/productos/lote')}
          />
        </View>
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
            <Text
              style={[
                styles.estado,
                item.estado === 'publicado' && styles.publicado,
                !!item.publica_en && styles.drop,
                item.oculto_por_admin && styles.oculto,
              ]}
              numberOfLines={2}>
              {etiqueta(item)}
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
  titulo: { fontSize: 14, fontWeight: '700', color: colors.texto },
  precio: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 15, color: colors.coral },
  detalle: { fontSize: 11, color: colors.textoSuave },
  botones: { gap: 8 },
  estado: { fontSize: 11, fontWeight: '700', color: colors.textoSuave, maxWidth: 110, textAlign: 'right' },
  publicado: { color: colors.verde },
  drop: { color: colors.coral },
  oculto: { color: colors.error },
  vacio: { textAlign: 'center', color: colors.texto, padding: 32 },
});

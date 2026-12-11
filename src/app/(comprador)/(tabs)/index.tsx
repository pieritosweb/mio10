import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icono } from '@/components/Icono';
import { TarjetaProducto } from '@/components/TarjetaProducto';
import { listarFeed, ORDENES_FEED, type OrdenFeed, type ProductoFeed } from '@/lib/productos';
import { colors } from '@/theme/colors';

// TODO (fase 2): subastas y sección "terminan pronto".
export default function Inicio() {
  const [productos, setProductos] = useState<ProductoFeed[]>([]);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [texto, setTexto] = useState('');
  const [orden, setOrden] = useState<OrdenFeed>('recientes');

  // Espera a que deje de escribir antes de consultar.
  useEffect(() => {
    const t = setTimeout(() => setTexto(busqueda.trim()), 350);
    return () => clearTimeout(t);
  }, [busqueda]);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setProductos(await listarFeed({ texto, orden }));
      setError(null);
    } catch (e) {
      console.warn(e);
      setError('No pudimos cargar las plantas. Desliza para reintentar.');
    } finally {
      setCargando(false);
    }
  }, [texto, orden]);

  // Recarga al volver al feed y al cambiar la búsqueda o el orden (por ejemplo, después de comprar).
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  const categorias = [...new Set(productos.map((p) => p.categoria).filter((c): c is string => !!c))];
  // Si la búsqueda deja fuera la categoría elegida, se vuelve a "Todas".
  const activa = categoria && categorias.includes(categoria) ? categoria : null;
  const visibles = activa ? productos.filter((p) => p.categoria === activa) : productos;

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
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListHeaderComponent={
        <View style={styles.cabecera}>
          <View style={styles.buscador}>
            <Icono nombre="buscar" tamano={20} color={colors.verdeProfundo} />
            <TextInput
              style={styles.entrada}
              value={busqueda}
              onChangeText={setBusqueda}
              placeholder="Busca tu próxima planta"
              placeholderTextColor="#8A9A92"
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel="Buscar plantas"
            />
            {busqueda.length > 0 && (
              <Pressable onPress={() => setBusqueda('')} hitSlop={10} accessibilityLabel="Borrar búsqueda">
                <Icono nombre="cerrar" tamano={18} color={colors.verdeProfundo} />
              </Pressable>
            )}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Icono nombre="ordenar" tamano={18} color={colors.verdeProfundo} />
            {(Object.keys(ORDENES_FEED) as OrdenFeed[]).map((o) => (
              <Chip key={o} texto={ORDENES_FEED[o]} activo={orden === o} onPress={() => setOrden(o)} chico />
            ))}
          </ScrollView>
          {categorias.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              <Chip texto="Todas" activo={!activa} onPress={() => setCategoria(null)} />
              {categorias.map((c) => (
                <Chip key={c} texto={c} activo={activa === c} onPress={() => setCategoria(c)} />
              ))}
            </ScrollView>
          )}
        </View>
      }
      ListEmptyComponent={
        cargando ? undefined : (
          <View style={styles.vacio}>
            <Text style={styles.textoVacio}>
              {error ?? (texto ? `No encontramos plantas con "${texto}".` : 'Aún no hay plantas a la venta.')}
            </Text>
          </View>
        )
      }
    />
  );
}

function Chip({
  texto,
  activo,
  onPress,
  chico,
}: {
  texto: string;
  activo: boolean;
  onPress: () => void;
  chico?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, chico && styles.chipChico, activo && styles.chipActivo]}
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}>
      <Text style={[styles.textoChip, chico && styles.textoChico, activo && styles.textoChipActivo]}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.crema },
  contenido: { padding: 12, gap: 12 },
  fila: { gap: 12 },
  cabecera: { gap: 10 },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E3DCCB',
    paddingHorizontal: 14,
    minHeight: 46,
  },
  entrada: { flex: 1, fontSize: 16, color: colors.verdeProfundo, paddingVertical: 10 },
  chips: { gap: 8, paddingBottom: 4, alignItems: 'center' },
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
  chipChico: { paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1 },
  textoChico: { fontSize: 13 },
  vacio: { padding: 32, alignItems: 'center' },
  textoVacio: { color: colors.verdeProfundo, textAlign: 'center' },
});

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icono } from '@/components/Icono';
import { TarjetaProducto } from '@/components/TarjetaProducto';
import { TarjetaTienda } from '@/components/TarjetaTienda';
import { useAuth } from '@/lib/auth';
import {
  listarFeed,
  listarTiendasDestacadas,
  ORDENES_FEED,
  type OrdenFeed,
  type ProductoFeed,
  type TiendaDestacada,
} from '@/lib/productos';
import { misSeguidos } from '@/lib/social';
import { tipografia } from '@/theme/typography';
import { colors } from '@/theme/colors';

// TODO (fase 2): subastas y sección "terminan pronto".
export default function Inicio() {
  const [productos, setProductos] = useState<ProductoFeed[]>([]);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tiendas, setTiendas] = useState<TiendaDestacada[]>([]);
  const [orden, setOrden] = useState<OrdenFeed>('recientes');
  const { session } = useAuth();
  const uid = session?.user.id;
  const [seguidos, setSeguidos] = useState<string[]>([]);
  // null: lo decide la app (si sigue tiendas, empieza por ellas).
  const [elegido, setElegido] = useState<'siguiendo' | 'todas' | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const ids = uid ? await misSeguidos() : [];
      const soloSeguidas = ids.length > 0 && (elegido ?? 'siguiendo') === 'siguiendo';
      const [plantas, destacadas] = await Promise.all([
        listarFeed({ orden, tiendas: soloSeguidas ? ids : undefined, excluirDueno: uid }),
        listarTiendasDestacadas(),
      ]);
      setSeguidos(ids);
      setProductos(plantas);
      setTiendas(destacadas);
      setError(null);
    } catch (e) {
      console.warn(e);
      setError('No pudimos cargar las plantas. Desliza para reintentar.');
    } finally {
      setCargando(false);
    }
  }, [orden, uid, elegido]);

  // Recarga al volver al feed y al cambiar el orden (por ejemplo, después de comprar).
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  const categorias = [...new Set(productos.map((p) => p.categoria).filter((c): c is string => !!c))];
  // Si al recargar ya no hay plantas de la categoría elegida, se vuelve a "Todas".
  const activa = categoria && categorias.includes(categoria) ? categoria : null;
  const visibles = activa ? productos.filter((p) => p.categoria === activa) : productos;
  const vista = seguidos.length > 0 ? (elegido ?? 'siguiendo') : 'todas';
  const tusTiendas = tiendas.filter((t) => seguidos.includes(t.id));
  // Con pocas tiendas seguidas, se sugieren otras (las que más venden primero).
  const sugeridas = seguidos.length < 3 ? tiendas.filter((t) => !seguidos.includes(t.id) && t.dueno !== uid) : [];

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={styles.contenido}
      data={visibles}
      keyExtractor={(p) => p.id}
      numColumns={2}
      columnWrapperStyle={styles.fila}
      renderItem={({ item }) => <TarjetaProducto producto={item} />}
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListHeaderComponent={
        <View style={styles.cabecera}>
          <Pressable
            style={styles.buscador}
            onPress={() => router.push('/buscar')}
            accessibilityRole="search"
            accessibilityLabel="Buscar tiendas y plantas">
            <Icono nombre="buscar" tamano={20} color={colors.textoSuave} />
            <Text style={styles.placeholder}>Busca tiendas y plantas</Text>
          </Pressable>
          {tusTiendas.length > 0 && <Carrusel titulo="Tiendas que sigues" tiendas={tusTiendas} />}
          {sugeridas.length > 0 && <Carrusel titulo={uid ? 'Tiendas sugeridas' : 'Tiendas'} tiendas={sugeridas} />}
          <Seccion icono="planta" texto="Plantas" />
          {seguidos.length > 0 && (
            <View style={styles.chips}>
              <Chip
                texto="De tiendas que sigues"
                activo={vista === 'siguiendo'}
                onPress={() => setElegido('siguiendo')}
              />
              <Chip texto="Todas" activo={vista === 'todas'} onPress={() => setElegido('todas')} />
            </View>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Icono nombre="ordenar" tamano={18} color={colors.texto} />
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
              {error ??
                (vista === 'siguiendo'
                  ? 'Las tiendas que sigues aún no tienen plantas a la venta. Mira "Todas".'
                  : 'Aún no hay plantas a la venta.')}
            </Text>
          </View>
        )
      }
    />
  );
}

function Carrusel({ titulo, tiendas }: { titulo: string; tiendas: TiendaDestacada[] }) {
  return (
    <>
      <Seccion icono="tienda" texto={titulo} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carrusel}
        style={styles.sangria}>
        {tiendas.map((t) => (
          <TarjetaTienda key={t.id} tienda={t} />
        ))}
      </ScrollView>
    </>
  );
}

function Seccion({ icono, texto }: { icono: 'tienda' | 'planta'; texto: string }) {
  return (
    <View style={styles.seccion}>
      <Icono nombre={icono} tamano={20} color={colors.verde} />
      <Text style={styles.tituloSeccion}>{texto}</Text>
    </View>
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
  lista: { backgroundColor: 'transparent' },
  contenido: { padding: 12, gap: 12 },
  fila: { gap: 12 },
  cabecera: { gap: 10 },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.superficieAlta,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  placeholder: { fontSize: 16, color: colors.textoTenue },
  seccion: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  tituloSeccion: { ...tipografia.subtitulo, fontSize: 20, color: colors.texto },
  // El carrusel llega hasta los bordes de la pantalla.
  sangria: { marginHorizontal: -12 },
  carrusel: { paddingHorizontal: 12, gap: 12 },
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
  textoVacio: { color: colors.texto, textAlign: 'center' },
});

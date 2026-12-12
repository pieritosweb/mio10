import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { HojaCategorias } from '@/components/HojaCategorias';
import { Icono } from '@/components/Icono';
import { ProximosDrops } from '@/components/ProximosDrops';
import { TarjetaProducto } from '@/components/TarjetaProducto';
import { TarjetaTienda } from '@/components/TarjetaTienda';
import { useAuth } from '@/lib/auth';
import { CATEGORIAS_PLANTAS } from '@/lib/categorias';
import {
  listarFeed,
  listarProximosDrops,
  listarTiendasDestacadas,
  ORDENES_FEED,
  type OrdenFeed,
  type ProductoFeed,
  type ProximoDrop,
  type TiendaDestacada,
} from '@/lib/productos';
import { useEsAdmin } from '@/hooks/useEsAdmin';
import { recargarSeguidos, useSeguidos } from '@/lib/seguidos';
import { colors } from '@/theme/colors';

// Cuántas se muestran al inicio y cuántas más con cada "Ver más".
const TIENDAS_INICIALES = 4;
const TIENDAS_MAS = 6;
const PLANTAS_INICIALES = 8;
const PLANTAS_MAS = 10;

const ORDENES_TIENDAS = { todas: 'Todas', populares: 'Populares', nuevas: 'Nuevas', sigo: 'Que sigo' } as const;
type OrdenTiendas = keyof typeof ORDENES_TIENDAS;

// Populares: seguidores y ventas pesan igual; a igualdad, la más nueva.
function puntaje(t: TiendaDestacada) {
  return t.num_seguidores + t.num_ventas;
}

// TODO (fase 2): subastas y sección "terminan pronto".
export default function Inicio() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [productos, setProductos] = useState<ProductoFeed[]>([]);
  const [tiendas, setTiendas] = useState<TiendaDestacada[]>([]);
  const [drops, setDrops] = useState<ProximoDrop[]>([]);
  const conjuntoSeguidos = useSeguidos();
  const seguidos = [...conjuntoSeguidos];
  // Un admin no sigue tiendas.
  const esAdmin = useEsAdmin();
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [ordenTiendas, setOrdenTiendas] = useState<OrdenTiendas>('todas');
  const [verTiendas, setVerTiendas] = useState(TIENDAS_INICIALES);
  const [orden, setOrden] = useState<OrdenFeed>('recientes');
  const [categoria, setCategoria] = useState<string | null>(null);
  const [soloSigo, setSoloSigo] = useState(false);
  // Con "Solo tiendas que sigo", las plantas dependen de a quién sigues: al seguir o dejar de seguir
  // (desde cualquier pantalla) cambia esta clave y el feed se vuelve a pedir solo.
  const filtroSeguidas = soloSigo && conjuntoSeguidos.size > 0 ? Array.from(conjuntoSeguidos).sort().join(',') : null;
  const [verPlantas, setVerPlantas] = useState(PLANTAS_INICIALES);
  const [verCategorias, setVerCategorias] = useState(false);
  // Ancho fijo de columna: así la última planta, si queda sola, no ocupa toda la fila.
  const anchoCelda = (useWindowDimensions().width - 12 * 2 - 10) / 2;

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      // Refresca a quién sigue (por si cambió en otro teléfono); si no cambió, la clave queda igual.
      if (uid) recargarSeguidos(uid).catch(console.warn);
      const [plantas, todas, proximos] = await Promise.all([
        listarFeed({ orden, categoria, tiendas: filtroSeguidas ? filtroSeguidas.split(',') : undefined }),
        listarTiendasDestacadas(),
        // Si fallan los drops, el feed igual se muestra.
        listarProximosDrops().catch((e) => {
          console.warn(e);
          return [];
        }),
      ]);
      setProductos(plantas);
      setTiendas(todas);
      setDrops(proximos);
      setError(null);
    } catch (e) {
      console.warn(e);
      setError('No pudimos cargar las plantas. Desliza para reintentar.');
    } finally {
      setCargando(false);
    }
  }, [orden, uid, filtroSeguidas, categoria]);

  // Recarga al volver al feed y al cambiar un filtro (por ejemplo, después de comprar o seguir).
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  // "Que sigo" solo tiene sentido si sigue alguna; si deja de seguirlas, vuelve a Todas.
  const ordenT: OrdenTiendas = ordenTiendas === 'sigo' && seguidos.length === 0 ? 'todas' : ordenTiendas;
  const listaTiendas =
    ordenT === 'sigo'
      ? tiendas.filter((t) => seguidos.includes(t.id))
      : ordenT === 'populares'
        ? [...tiendas].sort((a, b) => puntaje(b) - puntaje(a))
        : ordenT === 'todas'
          ? [...tiendas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
          : tiendas; // Nuevas: ya vienen de la más nueva a la más antigua
  const tiendasVisibles = listaTiendas.slice(0, verTiendas);
  const plantasVisibles = productos.slice(0, verPlantas);

  function elegirOrdenTiendas(o: OrdenTiendas) {
    setOrdenTiendas(o);
    setVerTiendas(TIENDAS_INICIALES);
  }
  // Al cambiar un filtro de plantas se vuelve a la primera tanda.
  function filtrarPlantas(cambio: () => void) {
    cambio();
    setVerPlantas(PLANTAS_INICIALES);
  }

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={styles.contenido}
      data={plantasVisibles}
      keyExtractor={(p) => p.id}
      numColumns={2}
      columnWrapperStyle={styles.fila}
      renderItem={({ item }) => (
        <View style={{ width: anchoCelda }}>
          <TarjetaProducto producto={item} />
        </View>
      )}
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
      ListHeaderComponent={
        <View style={styles.cabecera}>
          <Pressable
            style={styles.buscador}
            onPress={() => router.push('/buscar')}
            accessibilityRole="search"
            accessibilityLabel="Buscar tiendas y plantas">
            <Icono nombre="buscar" tamano={18} color={colors.textoSuave} />
            <Text style={styles.placeholder}>Busca tiendas y plantas</Text>
          </Pressable>

          {drops.length > 0 && (
            <>
              <Seccion icono="calendario" texto="Próximos drops" />
              <ProximosDrops drops={drops} />
            </>
          )}

          {tiendas.length > 0 && (
            <>
              <Seccion icono="tienda" texto="Tiendas" />
              <View style={styles.chips}>
                {(Object.keys(ORDENES_TIENDAS) as OrdenTiendas[])
                  .filter((o) => o !== 'sigo' || seguidos.length > 0)
                  .map((o) => (
                    <Chip
                      key={o}
                      texto={ORDENES_TIENDAS[o]}
                      activo={ordenT === o}
                      onPress={() => elegirOrdenTiendas(o)}
                    />
                  ))}
              </View>
              <View style={styles.cuadricula}>
                {pares(tiendasVisibles).map(([a, b]) => (
                  <View key={a.id} style={styles.fila}>
                    <TarjetaTienda tienda={a} sinSeguir={esAdmin} />
                    {b ? <TarjetaTienda tienda={b} sinSeguir={esAdmin} /> : <View style={styles.flex} />}
                  </View>
                ))}
              </View>
              {listaTiendas.length > verTiendas && <VerMas onPress={() => setVerTiendas(verTiendas + TIENDAS_MAS)} />}
            </>
          )}

          <Seccion icono="planta" texto="Plantas" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Icono nombre="ordenar" tamano={16} color={colors.textoSuave} />
            {(Object.keys(ORDENES_FEED) as OrdenFeed[]).map((o) => (
              <Chip
                key={o}
                texto={ORDENES_FEED[o]}
                activo={orden === o}
                onPress={() => filtrarPlantas(() => setOrden(o))}
              />
            ))}
            {seguidos.length > 0 && (
              <Chip
                texto="Solo tiendas que sigo"
                activo={soloSigo}
                onPress={() => filtrarPlantas(() => setSoloSigo(!soloSigo))}
              />
            )}
          </ScrollView>
          {/* Categorías como en las apps de colección: chips con emoji y un ⋯ con la lista completa. */}
          <View style={styles.filaCategorias}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
              style={styles.flex}>
              <ChipCategoria
                emoji="✨"
                texto="Todas"
                activo={!categoria}
                onPress={() => filtrarPlantas(() => setCategoria(null))}
              />
              {CATEGORIAS_PLANTAS.map((c) => (
                <ChipCategoria
                  key={c.nombre}
                  emoji={c.emoji}
                  texto={c.nombre}
                  activo={categoria === c.nombre}
                  onPress={() => filtrarPlantas(() => setCategoria(c.nombre))}
                />
              ))}
            </ScrollView>
            <Pressable
              style={styles.masCategorias}
              onPress={() => setVerCategorias(true)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Ver todas las categorías">
              <Icono nombre="mas" tamano={20} color={colors.texto} />
            </Pressable>
          </View>
          <HojaCategorias
            visible={verCategorias}
            activa={categoria}
            onElegir={(c) => filtrarPlantas(() => setCategoria(c))}
            onCerrar={() => setVerCategorias(false)}
          />
        </View>
      }
      ListFooterComponent={
        productos.length > verPlantas ? <VerMas onPress={() => setVerPlantas(verPlantas + PLANTAS_MAS)} /> : undefined
      }
      ListEmptyComponent={
        cargando ? undefined : (
          <View style={styles.vacio}>
            <Text style={styles.textoVacio}>
              {error ??
                (categoria
                  ? `Aún no hay ${categoria.toLowerCase()} a la venta.`
                  : soloSigo
                    ? 'Las tiendas que sigues aún no tienen plantas a la venta.'
                    : 'Aún no hay plantas a la venta.')}
            </Text>
          </View>
        )
      }
    />
  );
}

function pares<T>(lista: T[]): [T, T | undefined][] {
  const filas: [T, T | undefined][] = [];
  for (let i = 0; i < lista.length; i += 2) filas.push([lista[i], lista[i + 1]]);
  return filas;
}

function Seccion({ icono, texto }: { icono: 'tienda' | 'planta' | 'calendario'; texto: string }) {
  return (
    <View style={styles.seccion}>
      <Icono nombre={icono} tamano={18} color={colors.verde} />
      <Text style={styles.tituloSeccion}>{texto}</Text>
    </View>
  );
}

function VerMas({ onPress }: { onPress: () => void }) {
  return (
    <Pressable style={styles.verMas} onPress={onPress} accessibilityRole="button">
      <Text style={styles.textoVerMas}>Ver más</Text>
    </Pressable>
  );
}

function ChipCategoria({
  emoji,
  texto,
  activo,
  onPress,
}: {
  emoji: string;
  texto: string;
  activo: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chipCategoria, activo && styles.chipCategoriaActivo]}
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}>
      <Text style={styles.emojiChip}>{emoji}</Text>
      <Text style={[styles.textoChipCategoria, activo && styles.textoChipCategoriaActivo]}>{texto}</Text>
    </Pressable>
  );
}

function Chip({ texto, activo, onPress }: { texto: string; activo: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, activo && styles.chipActivo]}
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}>
      <Text style={[styles.textoChip, activo && styles.textoChipActivo]}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: 'transparent' },
  contenido: { padding: 12, gap: 10 },
  fila: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  cabecera: { gap: 8 },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.superficieAlta,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 42,
  },
  placeholder: { fontSize: 14, color: colors.textoTenue },
  seccion: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  tituloSeccion: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: colors.texto },
  cuadricula: { gap: 10 },
  chips: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  chip: {
    borderWidth: 1,
    borderColor: colors.verde,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  chipActivo: { backgroundColor: colors.verde },
  textoChip: { fontSize: 12, color: colors.verde, fontWeight: '700' },
  textoChipActivo: { color: colors.crema },
  filaCategorias: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipCategoria: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.superficieAlta,
    borderRadius: 999,
    paddingLeft: 8,
    paddingRight: 12,
    paddingVertical: 5,
  },
  chipCategoriaActivo: { backgroundColor: colors.crema },
  emojiChip: { fontSize: 14 },
  textoChipCategoria: { fontSize: 12, fontWeight: '700', color: colors.texto },
  textoChipCategoriaActivo: { color: colors.verdeProfundo },
  masCategorias: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.superficieAlta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verMas: {
    alignSelf: 'center',
    borderRadius: 999,
    backgroundColor: colors.superficieAlta,
    paddingHorizontal: 22,
    paddingVertical: 8,
    marginTop: 2,
  },
  textoVerMas: { fontSize: 13, fontWeight: '800', color: colors.texto },
  vacio: { padding: 32, alignItems: 'center' },
  textoVacio: { color: colors.texto, textAlign: 'center' },
});

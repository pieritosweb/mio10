import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Burbuja } from '@/components/Burbuja';
import { Icono } from '@/components/Icono';
import { estadoAdmin, listarTiendasAdmin, type EstadoAdmin, type TiendaAdmin } from '@/lib/verificacion';
import { colors } from '@/theme/colors';
import { useMargenInferior } from '@/hooks/useMargenInferior';

type Filtro = 'todas' | EstadoAdmin;

const FILTROS: { clave: Filtro; texto: string }[] = [
  { clave: 'todas', texto: 'Todas' },
  { clave: 'pendiente', texto: 'Por revisar' },
  { clave: 'aprobada', texto: 'Aprobadas' },
  { clave: 'rechazada', texto: 'Rechazadas' },
  { clave: 'suspendida', texto: 'Suspendidas' },
  { clave: 'sin_verificar', texto: 'Sin documentos' },
];

const ESTADOS: Record<EstadoAdmin, { texto: string; fondo: string; color: string }> = {
  pendiente: { texto: 'Por revisar', fondo: colors.tinteAzul, color: colors.textoTinteAzul },
  aprobada: { texto: 'Aprobada', fondo: colors.tinteVerde, color: colors.texto },
  rechazada: { texto: 'Rechazada', fondo: colors.tinteCoral, color: colors.textoTinteCoral },
  suspendida: { texto: 'Suspendida', fondo: colors.tinteRojo, color: colors.textoTinteRojo },
  sin_verificar: { texto: 'Sin documentos', fondo: colors.superficieAlta, color: colors.textoSuave },
};

export default function PanelAdmin() {
  const margen = useMargenInferior();
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [tiendas, setTiendas] = useState<TiendaAdmin[]>([]);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    listarTiendasAdmin()
      .then(setTiendas)
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
  }, []);

  useFocusEffect(cargar);

  const pendientes = tiendas.filter((t) => estadoAdmin(t) === 'pendiente').length;
  const visibles = filtro === 'todas' ? tiendas : tiendas.filter((t) => estadoAdmin(t) === filtro);

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={[styles.contenido, margen]}
      data={visibles}
      keyExtractor={(t) => t.id}
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
      ListHeaderComponent={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtros}>
          {FILTROS.map((f) => (
            <FiltroChip
              key={f.clave}
              texto={f.texto}
              activo={filtro === f.clave}
              burbuja={f.clave === 'pendiente' ? pendientes : 0}
              onPress={() => setFiltro(f.clave)}
            />
          ))}
        </ScrollView>
      }
      renderItem={({ item }) => {
        const estado = ESTADOS[estadoAdmin(item)];
        const v = item.verificaciones;
        return (
          <Link href={`/admin/${item.id}`} asChild>
            <Pressable style={styles.fila}>
              <View style={styles.flex}>
                <View style={styles.cabeceraFila}>
                  <Text style={styles.tienda} numberOfLines={1}>
                    {item.nombre}
                  </Text>
                  <Text style={[styles.estado, { backgroundColor: estado.fondo, color: estado.color }]}>
                    {estado.texto}
                  </Text>
                </View>
                <Text style={styles.detalle}>
                  {v?.nombre_completo ?? 'Aún no envía su verificación'}
                  {item.ciudad ? ` · ${item.ciudad}` : ''}
                </Text>
                <Text style={styles.detalle}>
                  {v
                    ? `Verificación enviada el ${new Date(v.creado_en).toLocaleDateString('es-PE')}`
                    : `Tienda creada el ${new Date(item.creado_en).toLocaleDateString('es-PE')}`}
                </Text>
              </View>
              <Icono nombre="siguiente" color={colors.verde} />
            </Pressable>
          </Link>
        );
      }}
      ListEmptyComponent={cargando ? undefined : <Text style={styles.vacio}>No hay tiendas aquí.</Text>}
    />
  );
}

function FiltroChip({
  texto,
  activo,
  burbuja,
  onPress,
}: {
  texto: string;
  activo: boolean;
  burbuja: number;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, activo && styles.chipActivo]}>
      <Text style={[styles.textoChip, activo && styles.textoChipActivo]}>{texto}</Text>
      <Burbuja cantidad={burbuja} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.fondo },
  contenido: { padding: 12, gap: 10 },
  flex: { flex: 1, gap: 2 },
  filtros: { gap: 8, paddingBottom: 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: colors.verde,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  chipActivo: { backgroundColor: colors.verde },
  textoChip: { color: colors.verde, fontWeight: '700' },
  textoChipActivo: { color: colors.crema },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.superficie,
    borderRadius: 16,
    padding: 14,
  },
  cabeceraFila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tienda: { flexShrink: 1, fontSize: 15, fontWeight: '800', color: colors.texto },
  estado: {
    fontSize: 11,
    fontWeight: '800',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  detalle: { fontSize: 12, color: colors.textoSuave },
  vacio: { textAlign: 'center', color: colors.texto, padding: 32 },
});

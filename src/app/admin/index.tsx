import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/Formulario';
import { listarSolicitudes, type EstadoVerificacion, type Solicitud } from '@/lib/verificacion';
import { colors } from '@/theme/colors';

const FILTROS: { estado: EstadoVerificacion; texto: string }[] = [
  { estado: 'pendiente', texto: 'Pendientes' },
  { estado: 'aprobada', texto: 'Aprobadas' },
  { estado: 'rechazada', texto: 'Rechazadas' },
];

export default function PanelAdmin() {
  const [estado, setEstado] = useState<EstadoVerificacion>('pendiente');
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    listarSolicitudes(estado)
      .then(setSolicitudes)
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
  }, [estado]);

  useFocusEffect(cargar);

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={styles.contenido}
      data={solicitudes}
      keyExtractor={(s) => s.tienda}
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
      ListHeaderComponent={
        <View style={styles.filtros}>
          {FILTROS.map((f) => (
            <Chip key={f.estado} texto={f.texto} activo={estado === f.estado} onPress={() => setEstado(f.estado)} />
          ))}
        </View>
      }
      renderItem={({ item }) => (
        <Link href={`/admin/${item.tienda}`} asChild>
          <Pressable style={styles.fila}>
            <View style={styles.flex}>
              <Text style={styles.tienda}>{item.tiendas?.nombre}</Text>
              <Text style={styles.detalle}>
                {item.nombre_completo}
                {item.tiendas?.ciudad ? ` · ${item.tiendas.ciudad}` : ''}
              </Text>
              <Text style={styles.detalle}>
                Enviada el {new Date(item.creado_en).toLocaleDateString('es-PE')}
                {item.tiendas?.estado === 'suspendida' ? ' · Tienda suspendida' : ''}
              </Text>
            </View>
            <Text style={styles.flecha}>›</Text>
          </Pressable>
        </Link>
      )}
      ListEmptyComponent={cargando ? undefined : <Text style={styles.vacio}>No hay solicitudes aquí.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.crema },
  contenido: { padding: 12, gap: 10 },
  flex: { flex: 1 },
  filtros: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
  },
  tienda: { fontSize: 16, fontWeight: '800', color: colors.verdeProfundo },
  detalle: { fontSize: 13, color: '#5B6F65' },
  flecha: { fontSize: 26, color: colors.verde },
  vacio: { textAlign: 'center', color: colors.verdeProfundo, padding: 32 },
});

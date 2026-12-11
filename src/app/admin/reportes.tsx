import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/Formulario';
import { Icono } from '@/components/Icono';
import { useMargenInferior } from '@/hooks/useMargenInferior';
import { ESTADO_REPORTE, TIPO_REPORTE, listarReportes, type EstadoReporte, type ReporteAdmin } from '@/lib/admin';
import { colors } from '@/theme/colors';

const FILTROS: { clave: EstadoReporte | 'todos'; texto: string }[] = [
  { clave: 'abierto', texto: 'Abiertos' },
  { clave: 'revisado', texto: 'Con acción' },
  { clave: 'descartado', texto: 'Descartados' },
  { clave: 'todos', texto: 'Todos' },
];

export default function ReportesAdmin() {
  const margen = useMargenInferior();
  const [filtro, setFiltro] = useState<EstadoReporte | 'todos'>('abierto');
  const [reportes, setReportes] = useState<ReporteAdmin[]>([]);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    listarReportes(filtro === 'todos' ? undefined : filtro)
      .then(setReportes)
      .catch(console.warn)
      .finally(() => setCargando(false));
  }, [filtro]);

  useFocusEffect(cargar);

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={[styles.contenido, margen]}
      data={reportes}
      keyExtractor={(r) => r.id}
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
      ListHeaderComponent={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtros}>
          {FILTROS.map((f) => (
            <Chip key={f.clave} texto={f.texto} activo={filtro === f.clave} onPress={() => setFiltro(f.clave)} />
          ))}
        </ScrollView>
      }
      renderItem={({ item }) => {
        const tipo = TIPO_REPORTE[item.tipo];
        const estado = ESTADO_REPORTE[item.estado];
        return (
          <Link href={`/admin/reporte/${item.id}`} asChild>
            <Pressable style={styles.fila}>
              <View style={styles.icono}>
                <Icono nombre={tipo.icono} color={colors.verde} />
              </View>
              <View style={styles.flex}>
                <View style={styles.cabeceraFila}>
                  <Text style={styles.objetivo} numberOfLines={1}>
                    {item.objetivo_nombre?.trim() || `${tipo.texto} eliminado`}
                  </Text>
                  <Text style={[styles.estado, { backgroundColor: estado.fondo, color: estado.color }]}>
                    {estado.texto}
                  </Text>
                </View>
                <Text style={styles.motivo} numberOfLines={2}>
                  {item.motivo}
                </Text>
                <Text style={styles.detalle}>
                  {tipo.texto} · {new Date(item.creado_en).toLocaleDateString('es-PE')}
                  {item.estado === 'abierto' && Number(item.abiertos_objetivo) > 1
                    ? ` · ${item.abiertos_objetivo} reportes abiertos`
                    : ''}
                </Text>
              </View>
              <Icono nombre="siguiente" color={colors.verde} />
            </Pressable>
          </Link>
        );
      }}
      ListEmptyComponent={
        cargando ? undefined : (
          <Text style={styles.vacio}>
            {filtro === 'abierto' ? 'No hay reportes por revisar. 🌿' : 'No hay reportes aquí.'}
          </Text>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.fondo },
  contenido: { padding: 12, gap: 10 },
  filtros: { gap: 8, paddingBottom: 4 },
  flex: { flex: 1, gap: 3 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.superficie,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 12,
  },
  icono: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.tinteVerde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cabeceraFila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  objetivo: { flex: 1, fontSize: 16, fontWeight: '800', color: colors.texto },
  estado: {
    fontSize: 11,
    fontWeight: '800',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  motivo: { fontSize: 14, color: colors.texto },
  detalle: { fontSize: 12, color: colors.textoSuave },
  vacio: { textAlign: 'center', color: colors.textoSuave, marginTop: 32 },
});

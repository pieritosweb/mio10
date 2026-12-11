import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Chip } from '@/components/Formulario';
import { Icono } from '@/components/Icono';
import { useMargenInferior } from '@/hooks/useMargenInferior';
import { listarUsuarios, type UsuarioAdmin } from '@/lib/admin';
import { palabrasBusqueda } from '@/lib/productos';
import { colors } from '@/theme/colors';

type Filtro = 'todos' | 'con_tienda' | 'sin_tienda' | 'admins';

const FILTROS: { clave: Filtro; texto: string }[] = [
  { clave: 'todos', texto: 'Todos' },
  { clave: 'con_tienda', texto: 'Con tienda' },
  { clave: 'sin_tienda', texto: 'Sin tienda' },
  { clave: 'admins', texto: 'Admins' },
];

const ESTADO_TIENDA = { pendiente: 'En revisión', aprobada: 'Aprobada', suspendida: 'Suspendida' } as const;

function pasaFiltro(u: UsuarioAdmin, filtro: Filtro) {
  if (filtro === 'con_tienda') return !!u.tienda_id;
  if (filtro === 'sin_tienda') return !u.tienda_id && u.rol !== 'admin';
  if (filtro === 'admins') return u.rol === 'admin';
  return true;
}

export default function UsuariosAdmin() {
  const margen = useMargenInferior();
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([]);
  const [cargando, setCargando] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [texto, setTexto] = useState('');

  const cargar = useCallback(() => {
    setCargando(true);
    listarUsuarios()
      .then(setUsuarios)
      .catch(console.warn)
      .finally(() => setCargando(false));
  }, []);

  useFocusEffect(cargar);

  const palabras = palabrasBusqueda(texto);
  const visibles = usuarios.filter((u) => {
    if (!pasaFiltro(u, filtro)) return false;
    const pajar = palabrasBusqueda(`${u.nombre ?? ''} ${u.telefono ?? ''} ${u.tienda_nombre ?? ''}`).join(' ');
    return palabras.every((p) => pajar.includes(p));
  });

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={[styles.contenido, margen]}
      data={visibles}
      keyExtractor={(u) => u.id}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
      ListHeaderComponent={
        <View style={styles.cabecera}>
          <View style={styles.buscador}>
            <Icono nombre="buscar" color={colors.textoTenue} tamano={20} />
            <TextInput
              style={styles.entrada}
              value={texto}
              onChangeText={setTexto}
              placeholder="Nombre, teléfono o tienda"
              placeholderTextColor={colors.textoTenue}
            />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtros}>
            {FILTROS.map((f) => (
              <Chip key={f.clave} texto={f.texto} activo={filtro === f.clave} onPress={() => setFiltro(f.clave)} />
            ))}
          </ScrollView>
          <Text style={styles.conteo}>
            {visibles.length} {visibles.length === 1 ? 'cuenta' : 'cuentas'}
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <Link href={`/admin/usuario/${item.id}`} asChild>
          <Pressable style={styles.fila}>
            <Avatar valor={item.avatar} nombre={item.nombre} tamano={44} />
            <View style={styles.flex}>
              <View style={styles.filaNombre}>
                <Text style={styles.nombre} numberOfLines={1}>
                  {item.nombre?.trim() || 'Sin nombre'}
                </Text>
                {item.rol === 'admin' && <Text style={[styles.etiqueta, styles.etiquetaAdmin]}>Admin</Text>}
              </View>
              <Text style={styles.detalle}>{item.telefono ? `+${item.telefono}` : 'Sin teléfono'}</Text>
              <Text style={styles.detalle} numberOfLines={1}>
                {item.tienda_id
                  ? `Tienda: ${item.tienda_nombre} · ${ESTADO_TIENDA[item.tienda_estado ?? 'pendiente']}`
                  : `Sin tienda · ${item.compras} ${Number(item.compras) === 1 ? 'compra' : 'compras'}`}
              </Text>
            </View>
            <Icono nombre="siguiente" color={colors.verde} />
          </Pressable>
        </Link>
      )}
      ListEmptyComponent={cargando ? undefined : <Text style={styles.vacio}>No hay cuentas aquí.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.fondo },
  contenido: { padding: 12, gap: 10 },
  cabecera: { gap: 10 },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.superficie,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borde,
    paddingHorizontal: 12,
  },
  entrada: { flex: 1, paddingVertical: 10, fontSize: 16, color: colors.texto },
  filtros: { gap: 8 },
  conteo: { fontSize: 13, color: colors.textoTenue },
  flex: { flex: 1, gap: 2 },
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
  filaNombre: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nombre: { flexShrink: 1, fontSize: 16, fontWeight: '800', color: colors.texto },
  etiqueta: {
    fontSize: 11,
    fontWeight: '800',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  etiquetaAdmin: { backgroundColor: colors.tinteAzul, color: colors.textoTinteAzul },
  detalle: { fontSize: 13, color: colors.textoSuave },
  vacio: { textAlign: 'center', color: colors.textoSuave, marginTop: 32 },
});

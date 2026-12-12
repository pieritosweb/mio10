import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { desbloquear, listarBloqueados, type Bloqueado } from '@/lib/moderacion';
import { colors } from '@/theme/colors';
import { useMargenInferior } from '@/hooks/useMargenInferior';
import { alerta } from '@/components/Dialogo';

export default function Bloqueados() {
  const margen = useMargenInferior();
  const [bloqueados, setBloqueados] = useState<Bloqueado[]>([]);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    listarBloqueados()
      .then(setBloqueados)
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
  }, []);

  useFocusEffect(cargar);

  async function quitar(b: Bloqueado) {
    try {
      await desbloquear(b.id);
      cargar();
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo desbloquear.');
    }
  }

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={[styles.contenido, margen]}
      data={bloqueados}
      keyExtractor={(b) => b.id}
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
      renderItem={({ item }) => (
        <View style={styles.fila}>
          <Text style={styles.nombre}>{item.nombre}</Text>
          <Pressable onPress={() => quitar(item)} hitSlop={8}>
            <Text style={styles.enlace}>Desbloquear</Text>
          </Pressable>
        </View>
      )}
      ListEmptyComponent={cargando ? undefined : <Text style={styles.vacio}>No has bloqueado a nadie.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.fondo },
  contenido: { padding: 12, gap: 10 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.superficie,
    borderRadius: 16,
    padding: 16,
  },
  nombre: { fontSize: 16, fontWeight: '600', color: colors.texto },
  enlace: { color: colors.verde, fontWeight: '700' },
  vacio: { textAlign: 'center', color: colors.texto, padding: 32 },
});

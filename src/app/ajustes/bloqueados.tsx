import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { desbloquear, listarBloqueados, type Bloqueado } from '@/lib/moderacion';
import { colors } from '@/theme/colors';

export default function Bloqueados() {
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
      Alert.alert('Ups', e instanceof Error ? e.message : 'No se pudo desbloquear.');
    }
  }

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={styles.contenido}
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
  lista: { backgroundColor: colors.crema },
  contenido: { padding: 12, gap: 10 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
  },
  nombre: { fontSize: 16, fontWeight: '600', color: colors.verdeProfundo },
  enlace: { color: colors.verde, fontWeight: '700' },
  vacio: { textAlign: 'center', color: colors.verdeProfundo, padding: 32 },
});

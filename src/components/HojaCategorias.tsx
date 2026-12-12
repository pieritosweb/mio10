import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icono } from '@/components/Icono';
import { CATEGORIAS_PLANTAS } from '@/lib/categorias';
import { colors } from '@/theme/colors';

/** Hoja con todas las categorías del feed (se abre desde el ⋯ de los chips). */
export function HojaCategorias({
  visible,
  activa,
  onElegir,
  onCerrar,
}: {
  visible: boolean;
  activa: string | null;
  onElegir: (categoria: string | null) => void;
  onCerrar: () => void;
}) {
  const { bottom } = useSafeAreaInsets();
  const filas = [
    { nombre: null, emoji: '✨', texto: 'Todas' },
    ...CATEGORIAS_PLANTAS.map((c) => ({ ...c, texto: c.nombre })),
  ];
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCerrar}>
      <Pressable style={styles.velo} onPress={onCerrar} accessibilityLabel="Cerrar">
        <Pressable style={[styles.hoja, { paddingBottom: 12 + bottom }]} onPress={() => {}}>
          <View style={styles.asa} />
          <Text style={styles.titulo}>Categorías</Text>
          <ScrollView>
            {filas.map((c) => {
              const elegida = c.nombre === activa;
              return (
                <Pressable
                  key={c.texto}
                  style={styles.fila}
                  accessibilityRole="button"
                  accessibilityState={{ selected: elegida }}
                  onPress={() => {
                    onElegir(c.nombre);
                    onCerrar();
                  }}>
                  <Text style={styles.emoji}>{c.emoji}</Text>
                  <Text style={[styles.texto, elegida && styles.textoElegido]}>{c.texto}</Text>
                  <Icono nombre={elegida ? 'ok' : 'siguiente'} color={elegida ? colors.verde : colors.textoSuave} />
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  velo: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' },
  hoja: {
    maxHeight: '75%',
    backgroundColor: colors.superficie,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
  },
  asa: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.borde },
  titulo: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    color: colors.texto,
    textAlign: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borde,
  },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14 },
  emoji: { fontSize: 21, width: 34, textAlign: 'center' },
  texto: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.texto },
  textoElegido: { color: colors.verde, fontWeight: '800' },
});

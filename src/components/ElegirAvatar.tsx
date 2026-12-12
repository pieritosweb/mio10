import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icono } from '@/components/Icono';
import { elegirImagenes, tomarFoto, type ImagenLocal } from '@/lib/archivos';
import { AVATARES, guardarAvatar, subirFotoAvatar, type NombreAvatar } from '@/lib/avatares';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';
import { alerta } from '@/components/Dialogo';

/** Hoja para elegir un avatar de plantas, subir una foto o quitar el avatar. */
export function ElegirAvatar({
  visible,
  uid,
  actual,
  onCerrar,
  onCambio,
}: {
  visible: boolean;
  uid: string;
  actual: string | null;
  onCerrar: () => void;
  onCambio: (avatar: string | null) => void;
}) {
  const { bottom } = useSafeAreaInsets();
  const [guardando, setGuardando] = useState(false);

  async function aplicar(obtener: () => Promise<string | null>) {
    setGuardando(true);
    try {
      const nuevo = await obtener();
      await guardarAvatar(uid, nuevo, actual);
      onCambio(nuevo);
      onCerrar();
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No pudimos cambiar tu avatar.');
    } finally {
      setGuardando(false);
    }
  }

  async function conFoto(origen: () => Promise<ImagenLocal | null>) {
    const imagen = await origen();
    if (imagen) aplicar(() => subirFotoAvatar(uid, imagen));
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCerrar}>
      <Pressable style={styles.fondo} onPress={onCerrar} accessibilityLabel="Cerrar" />
      <View style={[styles.hoja, { paddingBottom: 20 + bottom }]}>
        <Text style={styles.titulo}>Elige tu avatar</Text>
        {guardando ? (
          <ActivityIndicator color={colors.verde} style={styles.cargando} />
        ) : (
          <>
            <View style={styles.cuadricula}>
              {(Object.keys(AVATARES) as NombreAvatar[]).map((n) => {
                const valor = `preset:${n}`;
                return (
                  <Pressable
                    key={n}
                    onPress={() => aplicar(async () => valor)}
                    style={[styles.opcion, actual === valor && styles.elegido]}
                    accessibilityRole="button"
                    accessibilityLabel={`Avatar ${n}`}
                    accessibilityState={{ selected: actual === valor }}>
                    <Image source={AVATARES[n]} style={styles.imagen} />
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.acciones}>
              <Accion
                icono="galeria"
                texto="Subir foto"
                onPress={() => conFoto(async () => (await elegirImagenes(1))[0] ?? null)}
              />
              <Accion icono="camara" texto="Tomar foto" onPress={() => conFoto(() => tomarFoto({ frontal: true }))} />
              {actual && <Accion icono="borrar" texto="Quitar" onPress={() => aplicar(async () => null)} />}
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

function Accion({
  icono,
  texto,
  onPress,
}: {
  icono: 'galeria' | 'camara' | 'borrar';
  texto: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.accion} accessibilityRole="button">
      <Icono nombre={icono} tamano={22} color={icono === 'borrar' ? colors.error : colors.verde} />
      <Text style={[styles.textoAccion, icono === 'borrar' && { color: colors.error }]}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  hoja: {
    backgroundColor: colors.superficie,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 16,
  },
  titulo: { ...tipografia.subtitulo, fontSize: 20, color: colors.texto, textAlign: 'center' },
  cargando: { height: 200 },
  cuadricula: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  opcion: { borderRadius: 40, borderWidth: 3, borderColor: 'transparent', padding: 2 },
  elegido: { borderColor: colors.verde },
  imagen: { width: 64, height: 64, borderRadius: 32 },
  acciones: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  accion: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.superficieAlta,
  },
  textoAccion: { fontSize: 13, fontWeight: '700', color: colors.texto },
});

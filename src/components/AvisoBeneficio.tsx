import * as Haptics from 'expo-haptics';
import { router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { alMostrarBeneficio, type Beneficio } from '@/lib/seguidos';
import { colors } from '@/theme/colors';

/** Ventana emergente "¡Ya sigues a X! Tienes N% en tu primera compra". Va una vez en el layout raíz. */
export function AvisoBeneficio() {
  const [beneficio, setBeneficio] = useState<Beneficio | null>(null);
  const ruta = usePathname();

  useEffect(
    () =>
      alMostrarBeneficio((b) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setBeneficio(b);
      }),
    [],
  );

  if (!beneficio) return null;
  const enSuTienda = ruta === `/tienda/${beneficio.tienda}`;
  const cerrar = () => setBeneficio(null);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={cerrar} statusBarTranslucent>
      <Pressable style={styles.velo} onPress={cerrar} accessibilityLabel="Cerrar">
        <Pressable style={styles.tarjeta} onPress={() => {}}>
          <Text style={styles.emoji}>🎁</Text>
          <Text style={styles.titulo}>¡Ya sigues a {beneficio.nombre}!</Text>
          <View style={styles.cupon}>
            <Text style={styles.descuento}>{beneficio.descuento}% de descuento</Text>
            <Text style={styles.detalle}>en tu primera compra en esta tienda. Se aplica solo al pagar.</Text>
          </View>
          {beneficio.mensaje && <Text style={styles.mensaje}>“{beneficio.mensaje}”</Text>}
          {!enSuTienda && (
            <Pressable
              style={styles.boton}
              onPress={() => {
                cerrar();
                router.push(`/tienda/${beneficio.tienda}`);
              }}
              accessibilityRole="button">
              <Text style={styles.textoBoton}>Ver sus plantas</Text>
            </Pressable>
          )}
          <Pressable onPress={cerrar} hitSlop={8} accessibilityRole="button">
            <Text style={styles.seguir}>{enSuTienda ? '¡Genial!' : 'Seguir mirando'}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  velo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 28 },
  tarjeta: {
    backgroundColor: colors.superficie,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.verde,
    padding: 20,
    gap: 12,
    alignItems: 'center',
  },
  emoji: { fontSize: 34 },
  titulo: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 17, color: colors.texto, textAlign: 'center' },
  cupon: {
    alignSelf: 'stretch',
    backgroundColor: colors.amarillo,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    gap: 2,
  },
  descuento: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 18, color: colors.verdeProfundo },
  detalle: { fontSize: 12, fontWeight: '600', color: colors.verdeProfundo, textAlign: 'center' },
  mensaje: { fontSize: 13, fontStyle: 'italic', color: colors.textoSuave, textAlign: 'center' },
  boton: {
    alignSelf: 'stretch',
    backgroundColor: colors.coral,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  textoBoton: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 15, color: '#FFFFFF' },
  seguir: { fontSize: 13, fontWeight: '800', color: colors.verde, paddingVertical: 4 },
});

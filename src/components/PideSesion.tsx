import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/Formulario';
import { Icono, type NombreIcono } from '@/components/Icono';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';

/** Pantalla para invitados en secciones que necesitan cuenta (pedidos, perfil). */
export function PideSesion({ icono, titulo, texto }: { icono: NombreIcono; titulo: string; texto: string }) {
  return (
    <View style={styles.pantalla}>
      <Icono nombre={icono} tamano={48} color={colors.verde} />
      <Text style={styles.titulo}>{titulo}</Text>
      <Text style={styles.texto}>{texto}</Text>
      <View style={styles.boton}>
        <Boton texto="Iniciar sesión" onPress={() => router.push('/login')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 10,
  },
  titulo: { ...tipografia.subtitulo, fontSize: 18, color: colors.texto, textAlign: 'center' },
  texto: { fontSize: 14, color: colors.textoSuave, textAlign: 'center', lineHeight: 18 },
  boton: { alignSelf: 'stretch', marginTop: 12 },
});

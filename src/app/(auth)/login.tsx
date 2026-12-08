import { Pressable, StyleSheet, Text } from 'react-native';

import { Pantalla } from '@/components/Pantalla';
import { useAuth } from '@/lib/auth';
import { colors } from '@/theme/colors';

// TODO: OTP por teléfono y Google con Supabase Auth.
export default function Login() {
  const { entrarComoInvitadoDev } = useAuth();
  return (
    <Pantalla titulo="Mío 10">
      <Text style={styles.lema}>Di mío. Llévatela.</Text>
      {__DEV__ && (
        <Pressable style={styles.boton} onPress={entrarComoInvitadoDev}>
          <Text style={styles.textoBoton}>Entrar sin cuenta (dev)</Text>
        </Pressable>
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  lema: { fontSize: 18, color: colors.verdeProfundo },
  boton: { backgroundColor: colors.verde, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 20 },
  textoBoton: { color: colors.crema, fontWeight: '700', fontSize: 16 },
});

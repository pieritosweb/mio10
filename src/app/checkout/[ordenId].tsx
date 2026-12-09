import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Pantalla } from '@/components/Pantalla';
import { colors } from '@/theme/colors';

// TODO: dirección y voucher de Yape/Plin (RPC registrar_pago).
export default function Checkout() {
  const { ordenId } = useLocalSearchParams<{ ordenId: string }>();
  return (
    <Pantalla titulo="¡Es tuya! 🎉">
      <Text style={styles.texto}>Tienes 24 horas para pagar y enviar tu voucher.</Text>
      <Text style={styles.id}>Orden {ordenId.slice(0, 8)}</Text>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  texto: { fontSize: 16, color: colors.verdeProfundo, textAlign: 'center' },
  id: { fontSize: 13, color: '#5B6F65' },
});

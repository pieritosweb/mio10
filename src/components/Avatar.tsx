import { Image } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { fuenteAvatar } from '@/lib/avatares';
import { colors } from '@/theme/colors';

/** Avatar redondo del usuario; sin avatar, la inicial de su nombre. */
export function Avatar({
  valor,
  nombre,
  tamano = 40,
  style,
}: {
  valor: string | null | undefined;
  nombre?: string | null;
  tamano?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const fuente = fuenteAvatar(valor);
  const marco = { width: tamano, height: tamano, borderRadius: tamano / 2 };
  return (
    <View style={[styles.marco, marco, style]}>
      {fuente ? (
        <Image source={fuente} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} />
      ) : (
        <Text style={[styles.inicial, { fontSize: tamano * 0.45 }]}>
          {(nombre?.trim() || '?').charAt(0).toUpperCase()}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  marco: { backgroundColor: colors.tinteVerde, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  inicial: { fontFamily: 'PlusJakartaSans_800ExtraBold', color: colors.textoTinteVerde },
});

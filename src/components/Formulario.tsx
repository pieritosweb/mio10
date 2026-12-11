import { useHeaderHeight } from 'expo-router/react-navigation';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icono, type NombreIcono } from '@/components/Icono';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';

// Piezas de formulario compartidas por las pantallas del vendedor.

export function Campo({ etiqueta, ayuda, ...props }: TextInputProps & { etiqueta: string; ayuda?: string }) {
  return (
    <View style={estilos.campo}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <TextInput
        placeholderTextColor={colors.textoTenue}
        autoCorrect
        spellCheck
        {...props}
        style={[estilos.input, props.multiline && estilos.multilinea, props.style]}
      />
      {ayuda && <Text style={estilos.ayuda}>{ayuda}</Text>}
    </View>
  );
}

export function Boton({
  texto,
  onPress,
  deshabilitado,
  cargando,
  variante = 'principal',
  icono,
}: {
  texto: string;
  icono?: NombreIcono;
  onPress: () => void;
  deshabilitado?: boolean;
  cargando?: boolean;
  variante?: 'principal' | 'secundario' | 'peligro';
}) {
  const inactivo = deshabilitado || cargando;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={inactivo}
      style={[estilos.boton, estilos[variante], inactivo && estilos.inactivo]}>
      {cargando ? (
        <ActivityIndicator color={variante === 'principal' ? colors.crema : colors.verde} />
      ) : (
        <View style={estilos.filaBoton}>
          {icono && (
            <Icono
              nombre={icono}
              tamano={20}
              color={variante === 'principal' ? colors.crema : variante === 'peligro' ? colors.error : colors.verde}
            />
          )}
          <Text style={[estilos.textoBoton, variante !== 'principal' && estilos[`texto_${variante}`]]}>{texto}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Chip({ texto, activo, onPress }: { texto: string; activo: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[estilos.chip, activo && estilos.chipActivo]}>
      <Text style={[estilos.textoChip, activo && estilos.textoChipActivo]}>{texto}</Text>
    </Pressable>
  );
}

export function Tarjeta({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <View style={estilos.tarjeta}>
      {titulo && <Text style={estilos.tituloTarjeta}>{titulo}</Text>}
      {children}
    </View>
  );
}

export const estilos = StyleSheet.create({
  campo: { gap: 6 },
  etiqueta: { fontSize: 14, fontWeight: '700', color: colors.texto },
  ayuda: { fontSize: 12, color: colors.textoSuave },
  input: {
    backgroundColor: colors.superficie,
    borderWidth: 1.5,
    borderColor: colors.borde,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.texto,
  },
  multilinea: { minHeight: 90, textAlignVertical: 'top' },
  boton: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center' },
  principal: { backgroundColor: colors.verde },
  secundario: { borderWidth: 1.5, borderColor: colors.verde },
  peligro: {},
  inactivo: { opacity: 0.5 },
  // Crema sobre verde: en negrita.
  filaBoton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  textoBoton: { color: colors.crema, fontWeight: '800', fontSize: 15 },
  texto_secundario: { color: colors.verde },
  texto_peligro: { color: colors.error, fontWeight: '700' },
  chip: {
    borderWidth: 1.5,
    borderColor: colors.verde,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  chipActivo: { backgroundColor: colors.verde },
  textoChip: { color: colors.verde, fontWeight: '700' },
  textoChipActivo: { color: colors.crema },
  tarjeta: { backgroundColor: colors.superficie, borderRadius: 14, padding: 14, gap: 10 },
  tituloTarjeta: { ...tipografia.subtitulo, fontSize: 17, color: colors.texto },
});

/** Pantalla con scroll que no queda tapada por el teclado (Android a borde completo). */
export function PantallaFormulario({ children }: { children: ReactNode }) {
  const alturaHeader = useHeaderHeight();
  const { bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={estilosPantalla.flex} behavior="padding" keyboardVerticalOffset={alturaHeader}>
      <ScrollView
        contentContainerStyle={[estilosPantalla.contenido, { paddingBottom: 48 + bottom }]}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilosPantalla = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.fondo },
  contenido: { padding: 12, gap: 12, paddingBottom: 48 },
});

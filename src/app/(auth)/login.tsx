import { Link, router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Fondo } from '@/components/Fondo';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';

// Celulares de Perú: 9 dígitos que empiezan con 9.
function aE164(digitos: string) {
  return /^9\d{8}$/.test(digitos) ? `+51${digitos}` : null;
}

// Al verificar el código, onAuthStateChange actualiza la sesión y el layout raíz
// retira esta pantalla: se vuelve a donde estaba el usuario.
export default function Login() {
  const [paso, setPaso] = useState<'telefono' | 'codigo'>('telefono');
  const [digitos, setDigitos] = useState('');
  const [codigo, setCodigo] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const telefono = aE164(digitos);

  async function enviarCodigo() {
    if (!telefono) return;
    setCargando(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({ phone: telefono });
    setCargando(false);
    if (error) {
      setError('No pudimos enviar el código. Intenta de nuevo.');
      console.warn(error.message);
      return;
    }
    setCodigo('');
    setPaso('codigo');
  }

  async function verificar() {
    if (!telefono || codigo.length !== 6) return;
    setCargando(true);
    setError(null);
    const { error } = await supabase.auth.verifyOtp({ phone: telefono, token: codigo, type: 'sms' });
    setCargando(false);
    if (error) setError('Código incorrecto o vencido.');
  }

  return (
    <Fondo>
      <KeyboardAvoidingView style={styles.contenedor} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Text style={styles.logo}>Mío 10</Text>
        <Text style={styles.lema}>Dile ¡Mío! a tu próxima planta.</Text>

        {paso === 'telefono' ? (
          <View style={styles.formulario}>
            <Text style={styles.etiqueta}>Tu celular</Text>
            <View style={styles.filaTelefono}>
              <Text style={styles.prefijo}>+51</Text>
              <TextInput
                style={[styles.input, styles.inputTelefono]}
                value={digitos}
                onChangeText={(t) => setDigitos(t.replace(/\D/g, '').slice(0, 9))}
                keyboardType="phone-pad"
                autoComplete="tel"
                placeholder="987 654 321"
                placeholderTextColor={colors.textoTenue}
                maxLength={9}
              />
            </View>
            <BotonPrincipal
              texto="Envíame el código"
              onPress={enviarCodigo}
              deshabilitado={!telefono}
              cargando={cargando}
            />
          </View>
        ) : (
          <View style={styles.formulario}>
            <Text style={styles.etiqueta}>Código enviado a {telefono}</Text>
            <TextInput
              style={[styles.input, styles.inputCodigo]}
              value={codigo}
              onChangeText={(t) => setCodigo(t.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              autoComplete="sms-otp"
              textContentType="oneTimeCode"
              placeholder="······"
              placeholderTextColor={colors.textoTenue}
              maxLength={6}
              autoFocus
            />
            <BotonPrincipal
              texto="Entrar"
              onPress={verificar}
              deshabilitado={codigo.length !== 6}
              cargando={cargando}
            />
            <View style={styles.filaEnlaces}>
              <Pressable onPress={enviarCodigo} disabled={cargando}>
                <Text style={styles.enlace}>Reenviar código</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setPaso('telefono');
                  setError(null);
                }}>
                <Text style={styles.enlace}>Cambiar número</Text>
              </Pressable>
            </View>
          </View>
        )}

        {error && <Text style={styles.error}>{error}</Text>}

        <Text style={styles.legal}>
          Al continuar aceptas los{' '}
          <Link href="/legal" style={styles.enlaceLegal}>
            Términos y la Política de privacidad
          </Link>
          .
        </Text>

        {/* TODO: login con Google (fase 1, después del OTP). */}

        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.seguir}>
          <Text style={styles.enlace}>Seguir mirando sin cuenta</Text>
        </Pressable>
      </KeyboardAvoidingView>
    </Fondo>
  );
}

function BotonPrincipal(props: { texto: string; onPress: () => void; deshabilitado: boolean; cargando: boolean }) {
  const inactivo = props.deshabilitado || props.cargando;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={props.onPress}
      disabled={inactivo}
      style={[styles.boton, inactivo && styles.botonInactivo]}>
      {props.cargando ? (
        <ActivityIndicator color={colors.crema} />
      ) : (
        <Text style={styles.textoBoton}>{props.texto}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  logo: { ...tipografia.titulo, fontSize: 44, color: colors.verde, textAlign: 'center' },
  lema: { fontSize: 16, color: colors.texto, textAlign: 'center', marginBottom: 32 },
  formulario: { gap: 12 },
  etiqueta: { fontSize: 15, fontWeight: '600', color: colors.texto },
  filaTelefono: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  prefijo: { fontSize: 18, fontWeight: '700', color: colors.texto },
  input: {
    backgroundColor: colors.superficie,
    borderWidth: 1.5,
    borderColor: colors.borde,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 18,
    color: colors.texto,
  },
  inputTelefono: { flex: 1 },
  inputCodigo: { letterSpacing: 8, textAlign: 'center', fontSize: 24 },
  boton: {
    backgroundColor: colors.verde,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  botonInactivo: { opacity: 0.5 },
  // Crema sobre verde: en negrita.
  textoBoton: { color: colors.crema, fontSize: 17, fontWeight: '800' },
  filaEnlaces: { flexDirection: 'row', justifyContent: 'space-between' },
  enlace: { color: colors.verde, fontWeight: '700', fontSize: 15 },
  error: { color: colors.error, textAlign: 'center', marginTop: 8 },
  seguir: { alignSelf: 'center', marginTop: 32 },
  legal: { fontSize: 12, color: colors.textoSuave, textAlign: 'center', marginTop: 24 },
  enlaceLegal: { color: colors.verde, fontWeight: '700' },
});

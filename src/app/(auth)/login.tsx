import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Fondo } from '@/components/Fondo';
import { Icono } from '@/components/Icono';
import { entrarConGoogle } from '@/lib/acceso';
import { CATEGORIAS_PLANTAS } from '@/lib/categorias';
import { PREMIOS_RULETA } from '@/lib/cupones';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme/colors';

const LOGO = require('../../../assets/images/splash-icon.png');

// Celulares de Perú: 9 dígitos que empiezan con 9.
function aE164(digitos: string) {
  return /^9\d{8}$/.test(digitos) ? `+51${digitos}` : null;
}

const correoValido = (c: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.trim());

type Via = 'celular' | 'correo';

function salir() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

// Al entrar, onAuthStateChange actualiza la sesión y el layout raíz retira esta pantalla:
// se vuelve a donde estaba la persona.
export default function Login() {
  const { top, bottom } = useSafeAreaInsets();
  const [via, setVia] = useState<Via | null>(null);
  const [google, setGoogle] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function conGoogle() {
    setGoogle(true);
    setError(null);
    try {
      await entrarConGoogle();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos entrar con Google.');
    } finally {
      setGoogle(false);
    }
  }

  return (
    <Fondo>
      <KeyboardAvoidingView
        style={[styles.pantalla, { paddingTop: top + 8, paddingBottom: bottom + 16 }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.barra}>
          {via ? (
            <Pressable
              onPress={() => {
                setVia(null);
                setError(null);
              }}
              hitSlop={12}
              style={styles.volver}
              accessibilityRole="button"
              accessibilityLabel="Otras formas de entrar">
              <Icono nombre="atras" tamano={22} color={colors.texto} />
            </Pressable>
          ) : (
            <View />
          )}
          <Pressable onPress={salir} hitSlop={12} accessibilityRole="button">
            <Text style={styles.saltar}>{via ? 'Seguir sin cuenta' : 'Saltar'}</Text>
          </Pressable>
        </View>

        {via ? (
          <FormularioCodigo via={via} />
        ) : (
          <>
            <View style={styles.centro}>
              <Image source={LOGO} style={styles.logo} contentFit="contain" />
              <Text style={styles.lema}>Dile ¡Mío! a tu próxima planta.</Text>
              <Franja />
            </View>

            <View style={styles.banner}>
              <Text style={styles.emojiBanner}>🎁</Text>
              <Text style={styles.textoBanner}>
                Gana hasta <Text style={styles.negrita}>S/ {PREMIOS_RULETA[0]}</Text> en cupones al crear tu cuenta.
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [styles.botonGoogle, pressed && styles.presionado]}
              onPress={conGoogle}
              disabled={google}
              accessibilityRole="button">
              {google ? (
                <ActivityIndicator color={colors.verdeProfundo} />
              ) : (
                <>
                  <Text style={styles.g}>G</Text>
                  <Text style={styles.textoGoogle}>Continuar con Google</Text>
                </>
              )}
            </Pressable>

            <View style={styles.separador}>
              <View style={styles.linea} />
              <Text style={styles.textoSeparador}>o continúa con</Text>
              <View style={styles.linea} />
            </View>

            <View style={styles.filaVias}>
              <BotonVia icono="correo" texto="Correo" onPress={() => setVia('correo')} />
              <BotonVia icono="telefono" texto="Celular" onPress={() => setVia('celular')} />
            </View>

            {error && <Text style={styles.error}>{error}</Text>}

            <Text style={styles.legal}>
              Al continuar confirmas que eres mayor de 18 años y aceptas los{' '}
              <Link href="/legal" style={styles.enlaceLegal}>
                Términos y la Política de privacidad
              </Link>{' '}
              de Mío 10.
            </Text>
          </>
        )}
      </KeyboardAvoidingView>
    </Fondo>
  );
}

function BotonVia({ icono, texto, onPress }: { icono: 'correo' | 'telefono'; texto: string; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.botonVia, pressed && styles.presionado]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Entrar con ${texto.toLowerCase()}`}>
      <Icono nombre={icono} tamano={22} color={colors.texto} />
      <Text style={styles.textoVia}>{texto}</Text>
    </Pressable>
  );
}

/** Franja de categorías que se desliza sola, de borde a borde. */
function Franja() {
  const [ancho, setAncho] = useState(0);
  const [x] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!ancho) return;
    const loop = Animated.loop(
      Animated.timing(x, { toValue: -ancho, duration: ancho * 28, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [ancho, x]);

  const chips = (copia: number) =>
    CATEGORIAS_PLANTAS.filter((c) => c.nombre !== 'Otras').map((c) => (
      <View key={`${copia}-${c.nombre}`} style={styles.chip}>
        <Text style={styles.emojiChip}>{c.emoji}</Text>
        <Text style={styles.textoChip}>{c.nombre}</Text>
      </View>
    ));

  return (
    <View style={styles.franja} pointerEvents="none" aria-hidden>
      <Animated.View style={[styles.filaFranja, { transform: [{ translateX: x }] }]}>
        {/* Dos copias seguidas: al terminar la primera, el bucle vuelve al inicio sin salto. */}
        <View style={styles.filaFranja} onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
          {chips(0)}
        </View>
        <View style={styles.filaFranja}>{chips(1)}</View>
      </Animated.View>
    </View>
  );
}

/** Paso a paso con código de 6 dígitos, por SMS o por correo. */
function FormularioCodigo({ via }: { via: Via }) {
  const [paso, setPaso] = useState<'dato' | 'codigo'>('dato');
  const [dato, setDato] = useState('');
  const [codigo, setCodigo] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const esCelular = via === 'celular';
  const telefono = esCelular ? aE164(dato) : null;
  const correo = esCelular ? null : dato.trim().toLowerCase();
  const datoValido = esCelular ? !!telefono : correoValido(dato);

  async function enviarCodigo() {
    if (!datoValido) return;
    setCargando(true);
    setError(null);
    const { error } = telefono
      ? await supabase.auth.signInWithOtp({ phone: telefono })
      : await supabase.auth.signInWithOtp({ email: correo!, options: { shouldCreateUser: true } });
    setCargando(false);
    if (error) {
      console.warn(error.message);
      setError(
        error.status === 429
          ? 'Pediste muchos códigos seguidos. Espera unos minutos.'
          : 'No pudimos enviar el código. Intenta de nuevo.',
      );
      return;
    }
    setCodigo('');
    setPaso('codigo');
  }

  async function verificar() {
    if (codigo.length !== 6) return;
    setCargando(true);
    setError(null);
    const { error } = telefono
      ? await supabase.auth.verifyOtp({ phone: telefono, token: codigo, type: 'sms' })
      : await supabase.auth.verifyOtp({ email: correo!, token: codigo, type: 'email' });
    setCargando(false);
    if (error) setError('Código incorrecto o vencido.');
  }

  return (
    <ScrollView contentContainerStyle={styles.formulario} keyboardShouldPersistTaps="handled">
      <Image source={LOGO} style={styles.logoChico} contentFit="contain" />
      {paso === 'dato' ? (
        <>
          <Text style={styles.tituloForm}>{esCelular ? 'Entra con tu celular' : 'Entra con tu correo'}</Text>
          <Text style={styles.ayuda}>
            {esCelular ? 'Te enviaremos un código por SMS.' : 'Te enviaremos un código de 6 dígitos a tu correo.'}
          </Text>
          {esCelular ? (
            <View style={styles.filaTelefono}>
              <Text style={styles.prefijo}>🇵🇪 +51</Text>
              <TextInput
                style={[styles.input, styles.flex]}
                value={dato}
                onChangeText={(t) => setDato(t.replace(/\D/g, '').slice(0, 9))}
                keyboardType="phone-pad"
                autoComplete="tel"
                placeholder="987 654 321"
                placeholderTextColor={colors.textoTenue}
                maxLength={9}
                autoFocus
              />
            </View>
          ) : (
            <TextInput
              style={styles.input}
              value={dato}
              onChangeText={setDato}
              keyboardType="email-address"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="tu@correo.com"
              placeholderTextColor={colors.textoTenue}
              autoFocus
            />
          )}
          <BotonPrincipal
            texto="Envíame el código"
            onPress={enviarCodigo}
            deshabilitado={!datoValido}
            cargando={cargando}
          />
        </>
      ) : (
        <>
          <Text style={styles.tituloForm}>Escribe el código</Text>
          <Text style={styles.ayuda}>
            Lo enviamos a {telefono ?? correo}
            {esCelular ? '.' : '. Revisa también tu carpeta de spam.'}
          </Text>
          <TextInput
            style={[styles.input, styles.inputCodigo]}
            value={codigo}
            onChangeText={(t) => setCodigo(t.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            autoComplete={esCelular ? 'sms-otp' : 'one-time-code'}
            textContentType="oneTimeCode"
            placeholder="······"
            placeholderTextColor={colors.textoTenue}
            maxLength={6}
            autoFocus
          />
          <BotonPrincipal texto="Entrar" onPress={verificar} deshabilitado={codigo.length !== 6} cargando={cargando} />
          <View style={styles.filaEnlaces}>
            <Pressable onPress={enviarCodigo} disabled={cargando} hitSlop={8}>
              <Text style={styles.enlace}>Reenviar código</Text>
            </Pressable>
            <Pressable
              hitSlop={8}
              onPress={() => {
                setPaso('dato');
                setError(null);
              }}>
              <Text style={styles.enlace}>{esCelular ? 'Cambiar número' : 'Cambiar correo'}</Text>
            </Pressable>
          </View>
        </>
      )}
      {error && <Text style={styles.error}>{error}</Text>}
    </ScrollView>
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
  pantalla: { flex: 1, paddingHorizontal: 24, gap: 14 },
  flex: { flex: 1 },
  barra: { height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  volver: { width: 40, height: 40, justifyContent: 'center' },
  saltar: { fontSize: 15, fontWeight: '700', color: colors.textoSuave },
  centro: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  logo: { width: 190, height: 164 },
  lema: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17, color: colors.texto, textAlign: 'center' },
  franja: { alignSelf: 'stretch', marginHorizontal: -24, marginTop: 28, overflow: 'hidden' },
  filaFranja: { flexDirection: 'row' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.superficie,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginRight: 10,
  },
  emojiChip: { fontSize: 18 },
  textoChip: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 16, color: colors.texto },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.superficie,
    borderWidth: 1,
    borderColor: colors.borde,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  emojiBanner: { fontSize: 22 },
  textoBanner: { flex: 1, fontSize: 14, color: colors.texto, lineHeight: 18 },
  negrita: { fontWeight: '800', color: colors.amarillo },
  botonGoogle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.crema,
    borderRadius: 18,
    minHeight: 58,
  },
  presionado: { opacity: 0.75 },
  g: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: colors.verdeProfundo },
  textoGoogle: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 16, color: colors.verdeProfundo },
  separador: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  linea: { flex: 1, height: 1, backgroundColor: colors.borde },
  textoSeparador: { fontSize: 14, color: colors.textoSuave },
  filaVias: { flexDirection: 'row', gap: 12 },
  botonVia: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.superficie,
    borderWidth: 1,
    borderColor: colors.borde,
    borderRadius: 18,
    minHeight: 54,
  },
  textoVia: { fontSize: 15, fontWeight: '700', color: colors.texto },
  legal: { fontSize: 11, color: colors.textoSuave, textAlign: 'center', lineHeight: 16 },
  enlaceLegal: { color: colors.verde, fontWeight: '700' },
  error: { color: colors.error, textAlign: 'center' },
  formulario: { flexGrow: 1, justifyContent: 'center', gap: 14, paddingBottom: 40 },
  logoChico: { width: 96, height: 83, alignSelf: 'center', marginBottom: 8 },
  tituloForm: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 21, color: colors.texto },
  ayuda: { fontSize: 14, color: colors.textoSuave, lineHeight: 18 },
  filaTelefono: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prefijo: { fontSize: 16, fontWeight: '700', color: colors.texto },
  input: {
    backgroundColor: colors.superficie,
    borderWidth: 1.5,
    borderColor: colors.borde,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.texto,
  },
  inputCodigo: { letterSpacing: 10, textAlign: 'center', fontSize: 21 },
  boton: {
    backgroundColor: colors.verde,
    borderRadius: 16,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonInactivo: { opacity: 0.5 },
  // Crema sobre verde: en negrita.
  textoBoton: { color: colors.crema, fontSize: 15, fontWeight: '800' },
  filaEnlaces: { flexDirection: 'row', justifyContent: 'space-between' },
  enlace: { color: colors.verde, fontWeight: '700', fontSize: 14 },
});

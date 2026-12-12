import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Confeti } from '@/components/Confeti';
import { Icono } from '@/components/Icono';
import { useAuth } from '@/lib/auth';
import { debeVerRuleta, girarRuleta, PREMIOS_RULETA, type Cupon } from '@/lib/cupones';
import { colors } from '@/theme/colors';

// Orden del recorrido del resaltado en la cuadrícula 2×2 (sentido horario).
const RECORRIDO = [0, 1, 3, 2];
const VUELTAS = 3;

// "Saltar" la oculta solo hasta que se vuelva a abrir la app.
let saltadaEnEstaSesion = false;

type Fase = 'girar' | 'girando' | 'premio';

/**
 * Ruleta de bienvenida para cuentas nuevas: gira una vez y gana un cupón en soles.
 * El premio lo decide la base; aquí solo se anima hasta caer en él.
 */
export function RuletaBienvenida() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const { top, bottom } = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [fase, setFase] = useState<Fase>('girar');
  const [activa, setActiva] = useState<number | null>(null);
  const [cupon, setCupon] = useState<Cupon | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pulso] = useState(() => new Animated.Value(1));
  const [aparicion] = useState(() => new Animated.Value(0));
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!uid || saltadaEnEstaSesion) return;
    let vigente = true;
    debeVerRuleta(uid)
      .then((ver) => vigente && ver && setVisible(true))
      .catch(console.warn);
    return () => {
      vigente = false;
    };
  }, [uid]);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  // Fundido de entrada; el botón atrás de Android equivale a Saltar (o a cerrar el premio).
  useEffect(() => {
    if (!visible) return;
    Animated.timing(aparicion, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (fase === 'girar') saltar();
      else if (fase === 'premio') setVisible(false);
      return true;
    });
    return () => sub.remove();
  }, [visible, fase, aparicion]);

  function saltar() {
    saltadaEnEstaSesion = true;
    setVisible(false);
  }

  async function girar() {
    setError(null);
    setFase('girando');
    let premio: Cupon;
    try {
      premio = await girarRuleta();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos girar.');
      setFase('girar');
      return;
    }

    const destino = RECORRIDO.indexOf(PREMIOS_RULETA.indexOf(Number(premio.monto)));
    const pasos = VUELTAS * RECORRIDO.length + Math.max(destino, 0);
    let paso = 0;
    const avanzar = () => {
      setActiva(RECORRIDO[paso % RECORRIDO.length]);
      Haptics.selectionAsync().catch(() => {});
      if (paso >= pasos) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        Animated.sequence([
          Animated.spring(pulso, { toValue: 1.12, useNativeDriver: true, speed: 20 }),
          Animated.spring(pulso, { toValue: 1, useNativeDriver: true, speed: 12, bounciness: 14 }),
        ]).start();
        temporizador.current = setTimeout(() => {
          setCupon(premio);
          setFase('premio');
        }, 1100);
        return;
      }
      paso += 1;
      // Empieza rápido y se va frenando al acercarse al premio.
      const avance = paso / pasos;
      temporizador.current = setTimeout(avanzar, 60 + avance * avance * 380);
    };
    avanzar();
  }

  if (!visible) return null;

  return (
    // Capa dentro de la app (no Modal): tapa todo, bloquea los toques al fondo y responde al instante.
    <Animated.View style={[styles.capa, { opacity: aparicion }]}>
      <View style={[styles.velo, { paddingTop: top + 12, paddingBottom: bottom + 20 }]}>
        {fase !== 'premio' ? (
          <>
            <View style={styles.barraSuperior}>
              {fase === 'girar' && (
                <Pressable
                  onPress={saltar}
                  hitSlop={12}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.botonSaltar, pressed && styles.presionado]}>
                  <Text style={styles.saltar}>Saltar</Text>
                </Pressable>
              )}
            </View>
            <Text style={[styles.titulo, styles.arriba]}>¡Gira y gana!</Text>
            <Text style={styles.subtitulo}>Tu regalo de bienvenida a Mío 10</Text>
            <View style={styles.cuadricula}>
              {PREMIOS_RULETA.map((monto, i) => {
                const mayor = i === 0;
                const resaltada = activa === i;
                const apagada = fase === 'girando' && activa !== null && !resaltada;
                return (
                  <Animated.View
                    key={monto}
                    style={[
                      styles.carta,
                      mayor ? styles.cartaMayor : styles.cartaNormal,
                      resaltada && styles.cartaResaltada,
                      apagada && styles.cartaApagada,
                      resaltada && fase === 'girando' && { transform: [{ scale: pulso }] },
                    ]}>
                    <View style={styles.filaCarta}>
                      {mayor ? (
                        <View style={styles.insignia}>
                          <Text style={styles.textoInsignia}>Premio mayor</Text>
                        </View>
                      ) : (
                        <View />
                      )}
                      <Text style={[styles.chispa, mayor && styles.textoMayor]}>✦</Text>
                    </View>
                    <Text style={[styles.monto, mayor && styles.textoMayor]} numberOfLines={1} adjustsFontSizeToFit>
                      S/ {monto}
                    </Text>
                    <View style={styles.filaCarta}>
                      <Text style={[styles.off, mayor && styles.textoMayor]}>DSCTO</Text>
                      <View style={styles.ticket}>
                        <Icono nombre="promo" tamano={18} color={colors.coral} />
                      </View>
                    </View>
                  </Animated.View>
                );
              })}
            </View>
            <Text style={styles.condiciones}>Un solo giro · Compra mínima S/ 40 · Válido 30 días</Text>
            {error && <Text style={styles.error}>{error}</Text>}
            <Pressable
              style={[styles.boton, fase === 'girando' && styles.botonInactivo]}
              disabled={fase === 'girando'}
              onPress={girar}
              accessibilityRole="button">
              <Text style={styles.textoBoton}>{fase === 'girando' ? 'Girando…' : '¡Girar!'}</Text>
            </Pressable>
          </>
        ) : (
          cupon && <Premio cupon={cupon} onCerrar={() => setVisible(false)} />
        )}
      </View>
      {fase === 'premio' && <Confeti cantidad={90} />}
    </Animated.View>
  );
}

function Premio({ cupon, onCerrar }: { cupon: Cupon; onCerrar: () => void }) {
  const vence = new Date(cupon.vence_en).toLocaleDateString('es-PE');
  return (
    <View style={styles.premio}>
      <Text style={styles.emoji}>🎉</Text>
      <Text style={styles.titulo}>¡Ganaste!</Text>
      <View style={styles.cupon}>
        <View style={styles.flex}>
          <Text style={styles.montoCupon}>S/ {Number(cupon.monto)} de descuento</Text>
          <Text style={styles.detalleCupon}>
            En tu primera compra desde S/ {Number(cupon.pedido_minimo)} · Vence el {vence}
          </Text>
        </View>
        <Icono nombre="promo" tamano={36} color={colors.coral} />
      </View>
      <Text style={styles.nota}>
        Lo guardamos en tu perfil. Podrás usarlo cuando activemos los pagos dentro de la app: te avisaremos. 🌿
      </Text>
      <Pressable style={styles.boton} onPress={onCerrar} accessibilityRole="button">
        <Text style={styles.textoBoton}>Empezar a explorar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  capa: { ...StyleSheet.absoluteFill, zIndex: 500, elevation: 500 },
  // Capa translúcida: el Inicio se ve atenuado detrás.
  velo: { flex: 1, backgroundColor: 'rgba(5,14,10,0.82)', paddingHorizontal: 24, gap: 14 },
  barraSuperior: { height: 40, flexDirection: 'row', justifyContent: 'flex-end' },
  botonSaltar: {
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(255,248,236,0.35)',
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  presionado: { opacity: 0.5 },
  saltar: { fontSize: 14, fontWeight: '700', color: colors.crema },
  arriba: { marginTop: 'auto' },
  titulo: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 28, color: colors.crema, textAlign: 'center' },
  subtitulo: { fontSize: 15, fontWeight: '700', color: colors.textoSuave, textAlign: 'center', marginBottom: 8 },
  cuadricula: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center', marginTop: 12 },
  carta: {
    width: '46%',
    aspectRatio: 0.85,
    borderRadius: 22,
    padding: 12,
    justifyContent: 'space-between',
    borderWidth: 4,
    borderColor: 'transparent',
  },
  cartaMayor: { backgroundColor: colors.amarillo },
  cartaNormal: { backgroundColor: '#17703D' },
  cartaResaltada: { borderColor: colors.crema },
  cartaApagada: { opacity: 0.35 },
  filaCarta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  insignia: {
    backgroundColor: colors.verdeProfundo,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  textoInsignia: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 11, color: colors.amarillo },
  monto: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 32,
    color: colors.crema,
    lineHeight: 40,
    paddingHorizontal: 4,
  },
  off: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
    color: colors.crema,
    letterSpacing: 1,
    paddingLeft: 4,
  },
  textoMayor: { color: colors.verdeProfundo },
  chispa: { fontSize: 16, color: colors.amarillo },
  condiciones: { fontSize: 12, color: colors.textoSuave, textAlign: 'center', marginTop: 6, marginBottom: 'auto' },
  ticket: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.crema,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { color: colors.error, textAlign: 'center' },
  boton: {
    marginTop: 'auto',
    backgroundColor: colors.coral,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  botonInactivo: { opacity: 0.6 },
  textoBoton: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 18, color: '#FFFFFF' },
  premio: { flex: 1, justifyContent: 'center', gap: 18 },
  emoji: { fontSize: 48, textAlign: 'center' },
  cupon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.crema,
    borderRadius: 18,
    padding: 20,
  },
  flex: { flex: 1, gap: 4 },
  montoCupon: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: colors.verdeProfundo },
  detalleCupon: { fontSize: 13, fontWeight: '600', color: colors.verdeProfundo },
  nota: { fontSize: 14, color: colors.textoSuave, textAlign: 'center', lineHeight: 18 },
});

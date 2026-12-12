import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Boton, Campo, PantallaFormulario, Tarjeta } from '@/components/Formulario';
import { useMiTienda } from '@/hooks/useMiTienda';
import { elegirImagenes, tomarFoto, type ImagenLocal } from '@/lib/archivos';
import {
  dniValido,
  enviarVerificacion,
  obtenerMiVerificacion,
  rucValido,
  type MiVerificacion,
} from '@/lib/verificacion';
import { Icono } from '@/components/Icono';
import { colors } from '@/theme/colors';
import { alerta } from '@/components/Dialogo';

type Ranura = 'frente' | 'reverso' | 'selfie';

const RANURAS: { clave: Ranura; titulo: string; ayuda: string }[] = [
  { clave: 'frente', titulo: 'DNI (anverso)', ayuda: 'La cara con tu foto. Que se lean todos los datos.' },
  { clave: 'reverso', titulo: 'DNI (reverso)', ayuda: 'La parte de atrás completa.' },
  { clave: 'selfie', titulo: 'Selfie con tu DNI', ayuda: 'Tu cara y el DNI juntos, sin tapar los datos.' },
];

export default function Verificacion() {
  const { tienda, cargando: cargandoTienda } = useMiTienda();
  const tiendaId = tienda?.id;
  const [actual, setActual] = useState<MiVerificacion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [nombre, setNombre] = useState('');
  const [dni, setDni] = useState('');
  const [ruc, setRuc] = useState('');
  const [fotos, setFotos] = useState<Partial<Record<Ranura, ImagenLocal>>>({});
  const [acepta, setAcepta] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!tiendaId) return;
    obtenerMiVerificacion(tiendaId)
      .then((v) => {
        setActual(v);
        if (v) {
          setNombre(v.nombre_completo);
          setDni(v.dni);
          setRuc(v.ruc ?? '');
        }
      })
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
  }, [tiendaId]);

  if (cargandoTienda || (tiendaId && cargando)) {
    return <ActivityIndicator style={styles.centro} color={colors.verde} />;
  }

  // Ya enviada y esperando revisión, o aprobada: solo se informa.
  if (actual && actual.estado !== 'rechazada') {
    return (
      <PantallaFormulario>
        <Tarjeta titulo={actual.estado === 'aprobada' ? 'Identidad verificada ✓' : 'En revisión ⏳'}>
          <Text style={styles.texto}>
            {actual.estado === 'aprobada'
              ? 'Tu identidad está verificada. Los compradores verán tu tienda como vendedor verificado.'
              : 'Recibimos tus documentos. Un admin los revisará y te avisaremos cuando tu tienda esté aprobada.'}
          </Text>
        </Tarjeta>
      </PantallaFormulario>
    );
  }

  const completo =
    nombre.trim().length >= 5 &&
    dniValido(dni) &&
    (ruc === '' || rucValido(ruc)) &&
    !!fotos.frente &&
    !!fotos.reverso &&
    !!fotos.selfie &&
    acepta;

  function elegirFoto(ranura: Ranura) {
    const guardar = (img: ImagenLocal | null | undefined) => img && setFotos((f) => ({ ...f, [ranura]: img }));
    alerta('Agregar foto', undefined, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Galería', onPress: async () => guardar((await elegirImagenes(1))[0]) },
      { text: 'Cámara', onPress: async () => guardar(await tomarFoto({ frontal: ranura === 'selfie' })) },
    ]);
  }

  async function enviar() {
    if (!tiendaId || !fotos.frente || !fotos.reverso || !fotos.selfie) return;
    setEnviando(true);
    try {
      await enviarVerificacion(tiendaId, {
        nombreCompleto: nombre.trim(),
        dni,
        ruc,
        frente: fotos.frente,
        reverso: fotos.reverso,
        selfie: fotos.selfie,
      });
      alerta('¡Listo!', 'Enviamos tus documentos. Te avisaremos cuando tu tienda esté aprobada.');
      router.back();
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo enviar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <PantallaFormulario>
      {actual?.estado === 'rechazada' ? (
        <View style={styles.rechazo}>
          <Text style={styles.tituloRechazo}>Tu verificación fue rechazada</Text>
          <Text style={styles.texto}>{actual.motivo_rechazo}</Text>
          <Text style={styles.texto}>Corrige lo indicado y vuelve a enviar las fotos.</Text>
        </View>
      ) : (
        <Text style={styles.texto}>
          Para cuidar a los compradores, verificamos la identidad de cada vendedor antes de aprobar su tienda. Tus
          documentos solo los ve el equipo de Mío 10.
        </Text>
      )}

      <Campo
        etiqueta="Nombre completo (como en tu DNI)"
        value={nombre}
        onChangeText={setNombre}
        autoCapitalize="words"
        maxLength={120}
      />
      <Campo
        etiqueta="Número de DNI"
        value={dni}
        onChangeText={(t) => setDni(t.replace(/\D/g, '').slice(0, 8))}
        keyboardType="number-pad"
        autoCorrect={false}
        spellCheck={false}
        ayuda={dni && !dniValido(dni) ? 'Debe tener 8 dígitos.' : undefined}
      />
      <Campo
        etiqueta="RUC (opcional)"
        value={ruc}
        onChangeText={(t) => setRuc(t.replace(/\D/g, '').slice(0, 11))}
        keyboardType="number-pad"
        autoCorrect={false}
        spellCheck={false}
        ayuda={
          ruc && !rucValido(ruc)
            ? 'Debe tener 11 dígitos y empezar con 10 o 20.'
            : 'Si tu vivero es formal, tu tienda mostrará "Negocio con RUC".'
        }
      />

      {RANURAS.map((r) => (
        <Tarjeta key={r.clave} titulo={r.titulo}>
          <Text style={styles.ayuda}>{r.ayuda}</Text>
          <Pressable style={styles.ranura} onPress={() => elegirFoto(r.clave)}>
            {fotos[r.clave] ? (
              <Image source={fotos[r.clave]!.uri} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <>
                <Icono nombre="camara" tamano={32} color={colors.verde} />
                <Text style={styles.enlace}>Agregar foto</Text>
              </>
            )}
          </Pressable>
        </Tarjeta>
      ))}

      <Pressable style={styles.consentimiento} onPress={() => setAcepta((a) => !a)}>
        <View style={[styles.casilla, acepta && styles.casillaActiva]}>
          {acepta && <Text style={styles.check}>✓</Text>}
        </View>
        <Text style={[styles.texto, styles.flex]}>
          Autorizo a Mío 10 a usar mi DNI, mi selfie y mi RUC solo para verificar mi identidad como vendedor, según la
          Política de privacidad.
        </Text>
      </Pressable>

      <Boton
        texto="Enviar verificación"
        icono="enviar"
        onPress={enviar}
        deshabilitado={!completo}
        cargando={enviando}
      />
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, backgroundColor: colors.fondo },
  flex: { flex: 1 },
  texto: { fontSize: 14, lineHeight: 18, color: colors.texto },
  ayuda: { fontSize: 12, color: colors.textoSuave },
  enlace: { color: colors.verde, fontWeight: '700' },
  rechazo: { backgroundColor: colors.tinteCoral, borderRadius: 12, padding: 14, gap: 6 },
  tituloRechazo: { fontSize: 15, fontWeight: '800', color: colors.texto },
  ranura: {
    gap: 6,
    height: 160,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.verde,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  consentimiento: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  casilla: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.verde,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  casillaActiva: { backgroundColor: colors.verde },
  check: { color: colors.crema, fontWeight: '900' },
});

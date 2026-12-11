import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Icono } from '@/components/Icono';
import { useAuth } from '@/lib/auth';
import { dejarDeSeguir, seguir, type Resena } from '@/lib/social';
import { colors } from '@/theme/colors';

type NumerosTienda = { num_ventas: number; num_resenas: number; calificacion: number | null };

/** Destacada: se gana con buen servicio y se pierde si baja de estas cifras. */
export function esDestacada(t: NumerosTienda) {
  return t.num_ventas >= 10 && t.num_resenas >= 5 && (t.calificacion ?? 0) >= 4.5;
}

/**
 * Sellos junto al nombre de la tienda. Toda tienda visible ya tiene su identidad verificada,
 * así que el check significa otra cosa: negocio formal, con RUC revisado por un admin.
 */
export function Sellos({
  tienda,
  tamano = 15,
}: {
  tienda: NumerosTienda & { ruc_verificado: boolean };
  tamano?: number;
}) {
  return (
    <>
      {tienda.ruc_verificado && (
        <Icono nombre="verificado" tamano={tamano} color={colors.verde} accessibilityLabel="Negocio con RUC" />
      )}
      {esDestacada(tienda) && (
        <Icono nombre="estrella" tamano={tamano} color={colors.amarillo} accessibilityLabel="Tienda destacada" />
      )}
    </>
  );
}

/** Calificación de 0 a 5 en estrellas (redondeada a la estrella más cercana). */
export function Estrellas({ valor, tamano = 14 }: { valor: number; tamano?: number }) {
  const llenas = Math.round(valor);
  return (
    <Text style={{ fontSize: tamano, letterSpacing: 1 }} accessibilityLabel={`${valor} de 5 estrellas`}>
      <Text style={{ color: colors.amarillo }}>{'★'.repeat(llenas)}</Text>
      <Text style={{ color: colors.borde }}>{'★'.repeat(5 - llenas)}</Text>
    </Text>
  );
}

/** Para calificar: 5 estrellas grandes que se tocan. */
export function SelectorEstrellas({ valor, onCambiar }: { valor: number; onCambiar: (n: number) => void }) {
  return (
    <View style={styles.selector}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          onPress={() => onCambiar(n)}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
          accessibilityState={{ selected: n <= valor }}>
          <Text style={[styles.estrellaGrande, { color: n <= valor ? colors.amarillo : colors.borde }]}>★</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Calificación, reseñas y ventas de una tienda, en tres columnas. */
export function Estadisticas({
  calificacion,
  resenas,
  ventas,
}: {
  calificacion: number | null;
  resenas: number;
  ventas: number;
}) {
  return (
    <View style={styles.estadisticas}>
      <Dato
        valor={
          <>
            {calificacion != null ? calificacion.toFixed(1) : '—'} <Text style={{ color: colors.amarillo }}>★</Text>
          </>
        }
        etiqueta="Calificación"
      />
      <Dato valor={resenas} etiqueta={resenas === 1 ? 'Reseña' : 'Reseñas'} />
      <Dato valor={ventas} etiqueta={ventas === 1 ? 'Venta' : 'Ventas'} />
    </View>
  );
}

function Dato({ valor, etiqueta }: { valor: React.ReactNode; etiqueta: string }) {
  return (
    <View style={styles.dato}>
      <Text style={styles.valor}>{valor}</Text>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
    </View>
  );
}

export function TarjetaResena({ resena, ancho }: { resena: Resena; ancho?: number }) {
  return (
    <View style={[styles.resena, ancho ? { width: ancho } : null]}>
      <View style={styles.autor}>
        <Avatar valor={resena.autor_avatar} nombre={resena.autor_nombre} tamano={38} />
        <View style={styles.flex}>
          <Text style={styles.nombre} numberOfLines={1}>
            {resena.autor_nombre}
          </Text>
          <Estrellas valor={resena.estrellas} />
        </View>
      </View>
      {resena.comentario && (
        <Text style={styles.comentario} numberOfLines={ancho ? 4 : undefined}>
          {resena.comentario}
        </Text>
      )}
      <Text style={styles.fecha}>
        {new Date(resena.creado_en).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })}
      </Text>
    </View>
  );
}

/** Seguir o dejar de seguir una tienda; sin sesión, lleva al login. */
export function BotonSeguir({
  tienda,
  siguiendo,
  onCambio,
}: {
  tienda: string;
  siguiendo: boolean;
  onCambio: (siguiendo: boolean) => void;
}) {
  const { session } = useAuth();
  const [ocupado, setOcupado] = useState(false);

  async function alternar() {
    if (!session) {
      router.push('/login');
      return;
    }
    setOcupado(true);
    try {
      if (siguiendo) await dejarDeSeguir(tienda);
      else await seguir(tienda);
      onCambio(!siguiendo);
    } catch (e) {
      Alert.alert('Ups', e instanceof Error ? e.message : 'Inténtalo de nuevo.');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Pressable
      onPress={alternar}
      disabled={ocupado}
      style={[styles.seguir, siguiendo && styles.siguiendo]}
      accessibilityRole="button"
      accessibilityState={{ selected: siguiendo }}>
      {ocupado ? (
        <ActivityIndicator color={siguiendo ? colors.verde : colors.crema} />
      ) : (
        <>
          <Icono
            nombre={siguiendo ? 'siguiendo' : 'seguir'}
            tamano={20}
            color={siguiendo ? colors.verde : colors.crema}
          />
          <Text style={[styles.textoSeguir, siguiendo && styles.textoSiguiendo]}>
            {siguiendo ? 'Siguiendo' : 'Seguir'}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  selector: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  estrellaGrande: { fontSize: 40 },
  estadisticas: { flexDirection: 'row', justifyContent: 'space-around', alignSelf: 'stretch' },
  dato: { alignItems: 'center', gap: 2, minWidth: 80 },
  valor: { fontFamily: 'Nunito_900Black', fontSize: 20, color: colors.texto },
  etiqueta: { fontSize: 13, color: colors.textoSuave },
  resena: {
    backgroundColor: colors.superficie,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 14,
    gap: 8,
  },
  autor: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nombre: { fontSize: 15, fontWeight: '800', color: colors.texto },
  comentario: { fontSize: 14, color: colors.texto, lineHeight: 20 },
  fecha: { fontSize: 12, color: colors.textoTenue },
  seguir: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.verde,
    borderWidth: 2,
    borderColor: colors.verde,
  },
  siguiendo: { backgroundColor: 'transparent' },
  textoSeguir: { fontSize: 16, fontWeight: '800', color: colors.crema },
  textoSiguiendo: { color: colors.verde },
});

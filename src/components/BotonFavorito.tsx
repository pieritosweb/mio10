import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { Icono } from '@/components/Icono';
import { useAuth } from '@/lib/auth';
import { alternarFavorito, useFavoritos } from '@/lib/favoritos';
import { colors } from '@/theme/colors';
import { alerta } from '@/components/Dialogo';

/**
 * Corazón para guardar una planta. "flotante" va sobre una foto (fondo oscuro translúcido).
 * Sin sesión, lleva a iniciar sesión.
 */
export function BotonFavorito({
  producto,
  tamano = 20,
  flotante,
}: {
  producto: string;
  tamano?: number;
  flotante?: boolean;
}) {
  const { session } = useAuth();
  const guardado = useFavoritos().has(producto);

  function tocar() {
    if (!session) {
      router.push('/login');
      return;
    }
    Haptics.selectionAsync().catch(() => {});
    alternarFavorito(producto).catch(() => alerta('Ups', 'No pudimos guardar tu favorito. Intenta de nuevo.'));
  }

  return (
    <Pressable
      onPress={tocar}
      hitSlop={8}
      style={flotante && [styles.flotante, { width: tamano + 14, height: tamano + 14 }]}
      accessibilityRole="button"
      accessibilityState={{ selected: guardado }}
      accessibilityLabel={guardado ? 'Quitar de favoritos' : 'Guardar en favoritos'}>
      <Icono
        nombre={guardado ? 'favoritoLleno' : 'favorito'}
        tamano={tamano}
        color={guardado ? colors.coral : flotante ? colors.crema : colors.texto}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flotante: {
    borderRadius: 999,
    backgroundColor: 'rgba(5,14,10,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Espacio al final de una lista o scroll: Android dibuja la app de borde a borde y la
 * barra de navegación del sistema tapa lo último si no se deja este margen.
 */
export function useMargenInferior(extra = 24) {
  const { bottom } = useSafeAreaInsets();
  return { paddingBottom: extra + bottom };
}

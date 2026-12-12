import { PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';

// Fuentes a cargar en el layout raíz.
export const fuentes = { PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold };

// Plus Jakarta Sans para títulos; el texto usa la sans del sistema.
export const tipografia = {
  titulo: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20 },
  subtitulo: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 16 },
  cuerpo: { fontSize: 14 },
} as const;

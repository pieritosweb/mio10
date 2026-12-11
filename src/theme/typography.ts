import { Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';

// Fuentes a cargar en el layout raíz.
export const fuentes = { Nunito_800ExtraBold, Nunito_900Black };

// Nunito para títulos y logotipo; el texto usa la sans del sistema.
export const tipografia = {
  titulo: { fontFamily: 'Nunito_900Black', fontSize: 24 },
  subtitulo: { fontFamily: 'Nunito_800ExtraBold', fontSize: 18 },
  cuerpo: { fontSize: 15 },
} as const;

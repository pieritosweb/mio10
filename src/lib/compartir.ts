import * as Linking from 'expo-linking';
import { Share } from 'react-native';

/**
 * Compartir una tienda o una planta con el menú del sistema (WhatsApp, Instagram…).
 * El enlace abre la app (mio10://). Cuando haya dominio, se cambia por uno web (https://).
 */
export async function compartir(tipo: 'tienda' | 'producto', id: string, nombre: string) {
  const enlace = Linking.createURL(`/${tipo}/${id}`);
  const mensaje =
    tipo === 'tienda'
      ? `Mira la tienda ${nombre} en Mío 10 🌿 ${enlace}`
      : `Mira esta planta en Mío 10: ${nombre} 🌿 Di mío. Llévatela. ${enlace}`;
  try {
    await Share.share({ message: mensaje });
  } catch (e) {
    console.warn(e);
  }
}

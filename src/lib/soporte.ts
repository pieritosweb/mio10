import { Linking } from 'react-native';

// Contacto de la administración de Mío 10.
export const SOPORTE_WHATSAPP = '51956299339';
export const SOPORTE_CORREO = 'paskinho@gmail.com';

export function escribirSoporteWhatsApp(mensaje = 'Hola, tengo una consulta sobre Mío 10.') {
  return Linking.openURL(`https://wa.me/${SOPORTE_WHATSAPP}?text=${encodeURIComponent(mensaje)}`);
}

export function escribirSoporteCorreo(asunto = 'Consulta sobre Mío 10') {
  return Linking.openURL(`mailto:${SOPORTE_CORREO}?subject=${encodeURIComponent(asunto)}`);
}

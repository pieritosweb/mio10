import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

import { colors } from '@/theme/colors';

type Par = Extract<SymbolViewProps['name'], object>;

/**
 * Catálogo de íconos de la app: Material Symbols en Android y SF Symbols en iOS.
 * Usar siempre un nombre de aquí para que el mismo concepto tenga el mismo ícono en todas partes.
 */
const ICONOS = {
  inicio: { android: 'home', ios: 'house.fill' },
  pedidos: { android: 'receipt_long', ios: 'list.bullet.rectangle' },
  perfil: { android: 'person', ios: 'person.crop.circle' },
  tienda: { android: 'storefront', ios: 'storefront' },
  admin: { android: 'admin_panel_settings', ios: 'checkmark.shield' },
  bloquear: { android: 'block', ios: 'hand.raised' },
  legal: { android: 'policy', ios: 'doc.text' },
  salir: { android: 'logout', ios: 'rectangle.portrait.and.arrow.right' },
  borrar: { android: 'delete', ios: 'trash' },
  siguiente: { android: 'chevron_right', ios: 'chevron.right' },
  planta: { android: 'potted_plant', ios: 'leaf' },
  editar: { android: 'edit', ios: 'pencil' },
  verificado: { android: 'verified_user', ios: 'checkmark.seal' },
  chat: { android: 'chat', ios: 'bubble.left.and.bubble.right' },
  ampliar: { android: 'open_in_full', ios: 'arrow.up.left.and.arrow.down.right' },
  cerrar: { android: 'close', ios: 'xmark' },
  agregar: { android: 'add', ios: 'plus' },
  quitar: { android: 'remove', ios: 'minus' },
  camara: { android: 'photo_camera', ios: 'camera' },
  galeria: { android: 'photo_library', ios: 'photo.on.rectangle' },
  ok: { android: 'check_circle', ios: 'checkmark.circle' },
  envio: { android: 'local_shipping', ios: 'shippingbox' },
  ver: { android: 'visibility', ios: 'eye' },
  reportar: { android: 'flag', ios: 'flag' },
  enviar: { android: 'send', ios: 'paperplane' },
  guardar: { android: 'save', ios: 'square.and.arrow.down' },
  archivar: { android: 'archive', ios: 'archivebox' },
  espera: { android: 'pending', ios: 'clock' },
  alerta: { android: 'error', ios: 'exclamationmark.circle' },
  notificaciones: { android: 'notifications', ios: 'bell' },
  leidas: { android: 'done_all', ios: 'checkmark.circle' },
  carrito: { android: 'shopping_cart', ios: 'cart' },
  seguir: { android: 'person_add', ios: 'person.badge.plus' },
  siguiendo: { android: 'how_to_reg', ios: 'person.crop.circle.badge.checkmark' },
  estrella: { android: 'star', ios: 'star.fill' },
  moto: { android: 'two_wheeler', ios: 'scooter' },
  auto: { android: 'directions_car', ios: 'car.fill' },
  courier: { android: 'local_shipping', ios: 'shippingbox' },
  bus: { android: 'directions_bus', ios: 'bus' },
  ubicacion: { android: 'location_on', ios: 'mappin.and.ellipse' },
  peru: { android: 'public', ios: 'globe.americas' },
  buscar: { android: 'search', ios: 'magnifyingglass' },
  ordenar: { android: 'swap_vert', ios: 'arrow.up.arrow.down' },
  usuarios: { android: 'group', ios: 'person.2' },
  ventas: { android: 'bar_chart', ios: 'chart.bar' },
  calendario: { android: 'calendar_month', ios: 'calendar' },
  compartir: { android: 'share', ios: 'square.and.arrow.up' },
  mas: { android: 'more_horiz', ios: 'ellipsis' },
  promo: { android: 'sell', ios: 'tag' },
  ayuda: { android: 'support_agent', ios: 'questionmark.circle' },
  favorito: { android: 'favorite_border', ios: 'heart' },
  favoritoLleno: { android: 'favorite', ios: 'heart.fill' },
  estadisticas: { android: 'insights', ios: 'chart.line.uptrend.xyaxis' },
  correo: { android: 'mail', ios: 'envelope' },
  telefono: { android: 'call', ios: 'phone' },
  atras: { android: 'arrow_back', ios: 'chevron.left' },
  copiar: { android: 'content_copy', ios: 'doc.on.doc' },
} satisfies Record<string, Par>;

export type NombreIcono = keyof typeof ICONOS;

export function Icono({
  nombre,
  tamano = 22,
  color = colors.texto,
  style,
  accessibilityLabel,
}: {
  nombre: NombreIcono;
  tamano?: number;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
  /** Solo si el ícono dice algo por sí solo (un sello); si acompaña un texto, no hace falta. */
  accessibilityLabel?: string;
}) {
  return (
    <SymbolView
      name={ICONOS[nombre]}
      size={tamano}
      tintColor={color}
      style={style}
      accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
    />
  );
}

import { useLocalSearchParams } from 'expo-router';

import { Pantalla } from '@/components/Pantalla';

// TODO: dirección, pago Yape/Plin con captura del voucher. Un pedido por vendedor.
export default function Checkout() {
  const { tiendaId } = useLocalSearchParams<{ tiendaId: string }>();
  return <Pantalla titulo={`Checkout tienda ${tiendaId}`} />;
}

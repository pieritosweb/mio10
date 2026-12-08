import { Link, useLocalSearchParams } from 'expo-router';

import { BotonMio } from '@/components/BotonMio';
import { Pantalla } from '@/components/Pantalla';

// TODO: fotos, precio, temporizador, historial de pujas, RPC de compra atómica.
export default function Producto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Pantalla titulo={`Producto ${id}`}>
      <BotonMio onPress={() => {}} />
      <Link href="/checkout/demo">Ir al checkout</Link>
    </Pantalla>
  );
}

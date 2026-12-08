import { Link } from 'expo-router';

import { Pantalla } from '@/components/Pantalla';

// TODO: feed de plantas, filtros por categoría, "terminan pronto".
export default function Inicio() {
  return (
    <Pantalla titulo="Inicio">
      <Link href="/producto/demo">Ver producto de ejemplo</Link>
      <Link href="/tienda/demo">Ver tienda de ejemplo</Link>
    </Pantalla>
  );
}

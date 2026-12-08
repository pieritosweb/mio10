import { Link } from 'expo-router';

import { Pantalla } from '@/components/Pantalla';

// TODO: lista de productos de mi tienda.
export default function MisProductos() {
  return (
    <Pantalla titulo="Mis productos">
      <Link href="/vendedor/productos/nuevo">Crear producto</Link>
      <Link href="/vendedor/pedidos">Pedidos recibidos</Link>
      <Link href="/vendedor/editar-tienda">Editar tienda</Link>
      <Link href="/vendedor/registro-tienda">Registrar tienda</Link>
    </Pantalla>
  );
}

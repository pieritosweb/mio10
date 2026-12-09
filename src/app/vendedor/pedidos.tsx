import { PedidosRecibidos } from '@/components/PedidosRecibidos';
import { useMiTienda } from '@/hooks/useMiTienda';

export default function PantallaPedidosRecibidos() {
  const { tienda } = useMiTienda();
  return <PedidosRecibidos tiendaId={tienda?.id} />;
}

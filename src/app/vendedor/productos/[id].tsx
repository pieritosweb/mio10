import { useLocalSearchParams } from 'expo-router';

import { Pantalla } from '@/components/Pantalla';

// TODO: formulario con fotos, stock y tipo (fijo o subasta). id = "nuevo" para crear.
export default function EditarProducto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Pantalla titulo={id === 'nuevo' ? 'Nuevo producto' : `Editar ${id}`} />;
}

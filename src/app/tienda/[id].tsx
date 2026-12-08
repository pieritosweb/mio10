import { useLocalSearchParams } from 'expo-router';

import { Pantalla } from '@/components/Pantalla';

// TODO: perfil de la tienda, catálogo, reseñas, botón WhatsApp.
export default function Tienda() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Pantalla titulo={`Tienda ${id}`} />;
}

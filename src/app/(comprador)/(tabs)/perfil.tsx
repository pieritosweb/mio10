import { Link, type Href } from 'expo-router';
import { Button } from 'react-native';

import { Pantalla } from '@/components/Pantalla';
import { useAuth } from '@/lib/auth';

// TODO: ajustes, reportar, bloquear, términos y borrar cuenta.
export default function Perfil() {
  const { salir } = useAuth();
  return (
    <Pantalla titulo="Perfil">
      <Link href={'/vendedor' as Href}>Mi tienda (vendedor)</Link>
      <Button title="Cerrar sesión" onPress={salir} />
    </Pantalla>
  );
}

import type { NombreIcono } from '@/components/Icono';

/** Opciones de envío que la tienda marca en cada producto (mismas claves que la base). */
export const ENVIOS = {
  motorizado: { texto: 'Motorizado', icono: 'moto' },
  auto: { texto: 'Solo auto', icono: 'auto' },
  olva: { texto: 'Olva', icono: 'courier' },
  shalom: { texto: 'Shalom', icono: 'courier' },
  agencias_buses: { texto: 'Agencias de buses', icono: 'bus' },
  solo_lima: { texto: 'Solo Lima', icono: 'ubicacion' },
  todo_peru: { texto: 'Todo el Perú', icono: 'peru' },
} as const satisfies Record<string, { texto: string; icono: NombreIcono }>;

export type OpcionEnvio = keyof typeof ENVIOS;

/** Marca o desmarca una opción; "Solo Lima" y "Todo el Perú" se excluyen entre sí. */
export function alternarEnvio(lista: OpcionEnvio[], opcion: OpcionEnvio): OpcionEnvio[] {
  if (lista.includes(opcion)) return lista.filter((o) => o !== opcion);
  const opuesta: OpcionEnvio | null =
    opcion === 'solo_lima' ? 'todo_peru' : opcion === 'todo_peru' ? 'solo_lima' : null;
  return [...lista.filter((o) => o !== opuesta), opcion];
}

/** Las de la base, en el orden del catálogo y sin valores desconocidos. */
export function opcionesEnvio(valores: string[] | null | undefined): OpcionEnvio[] {
  return (Object.keys(ENVIOS) as OpcionEnvio[]).filter((o) => valores?.includes(o));
}

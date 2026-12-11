/** Categorías de plantas con su emoji (feed, hoja de categorías y formulario del vendedor). */
export const CATEGORIAS_PLANTAS = [
  { nombre: 'Alocasias', emoji: '🌿' },
  { nombre: 'Anthuriums', emoji: '🌺' },
  { nombre: 'Begonias', emoji: '🌸' },
  { nombre: 'Cactus', emoji: '🌵' },
  { nombre: 'Calatheas', emoji: '🍃' },
  { nombre: 'Carnívoras', emoji: '🪰' },
  { nombre: 'Helechos', emoji: '🌱' },
  { nombre: 'Hoyas', emoji: '💮' },
  { nombre: 'Monsteras', emoji: '🪴' },
  { nombre: 'Peperomias', emoji: '🍀' },
  { nombre: 'Philodendrons', emoji: '☘️' },
  { nombre: 'Pileas', emoji: '🪙' },
  { nombre: 'Singonios', emoji: '💚' },
  { nombre: 'Suculentas', emoji: '🪷' },
  { nombre: 'Otras', emoji: '🌳' },
] as const;

export function emojiCategoria(nombre: string) {
  return CATEGORIAS_PLANTAS.find((c) => c.nombre === nombre)?.emoji ?? '🌿';
}

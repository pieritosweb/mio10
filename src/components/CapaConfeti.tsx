import { useEffect, useState } from 'react';

import { Confeti } from '@/components/Confeti';
import { colors } from '@/theme/colors';

// Confeti verde de marca para el ¡Mío! (CLAUDE.md: "animación corta de confeti verde").
const VERDES = [colors.verde, '#2FA85A', '#0F5A3A', colors.crema];
const DURACION = 3500;

const oyentes = new Set<() => void>();

/** Lanza el confeti verde por encima de todas las pantallas (sigue aunque se navegue). */
export function lanzarConfeti() {
  oyentes.forEach((fn) => fn());
}

/** Va una vez en el layout raíz, después del Stack. */
export function CapaConfeti() {
  const [disparo, setDisparo] = useState(0);

  useEffect(() => {
    const fn = () => setDisparo(Date.now());
    oyentes.add(fn);
    return () => {
      oyentes.delete(fn);
    };
  }, []);

  useEffect(() => {
    if (!disparo) return;
    const t = setTimeout(() => setDisparo(0), DURACION);
    return () => clearTimeout(t);
  }, [disparo]);

  return disparo ? <Confeti key={disparo} colores={VERDES} /> : null;
}

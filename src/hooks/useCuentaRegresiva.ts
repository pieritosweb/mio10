import { useEffect, useState } from 'react';

/** Milisegundos que faltan para `fecha`, actualizados cada segundo (0 cuando ya pasó). */
export function useCuentaRegresiva(fecha: string | Date | null | undefined) {
  const objetivo = fecha ? new Date(fecha).getTime() : null;
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    if (objetivo === null) return;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [objetivo]);

  return objetivo === null ? 0 : Math.max(0, objetivo - ahora);
}

/** "2 d 4 h", "3:05:09" o "04:59". */
export function textoCuenta(ms: number) {
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = s % 60;
  const dos = (n: number) => String(n).padStart(2, '0');
  if (d > 0) return `${d} d ${h} h`;
  if (h > 0) return `${h}:${dos(m)}:${dos(seg)}`;
  return `${dos(m)}:${dos(seg)}`;
}

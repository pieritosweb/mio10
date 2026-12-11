import { supabase } from './supabase';

/** Montos de la ruleta, en el orden de las cartas (el primero es el premio mayor). */
export const PREMIOS_RULETA = [30, 15, 10, 5];

/** Cuentas creadas hace menos de esto ven la ruleta de bienvenida si aún no giraron. */
const DIAS_CUENTA_NUEVA = 7;

export type Cupon = { monto: number; pedido_minimo: number; vence_en: string };

export async function miCuponBienvenida(): Promise<Cupon | null> {
  const { data } = await supabase
    .from('cupones')
    .select('monto, pedido_minimo, vence_en')
    .eq('origen', 'bienvenida')
    .maybeSingle();
  return data;
}

/** Si esta cuenta debe ver la ruleta: nueva, no admin y sin haber girado. */
export async function debeVerRuleta(uid: string) {
  const { data: perfil } = await supabase.from('perfiles').select('rol, creado_en').eq('id', uid).maybeSingle();
  if (!perfil || perfil.rol === 'admin') return false;
  const dias = (Date.now() - new Date(perfil.creado_en).getTime()) / 86_400_000;
  if (dias > DIAS_CUENTA_NUEVA) return false;
  return !(await miCuponBienvenida());
}

/** El premio lo sortea la base; si ya giró, devuelve el mismo. */
export async function girarRuleta() {
  const { data, error } = await supabase.rpc('girar_ruleta');
  if (error || !data?.[0])
    throw new Error(error?.code === 'P0001' ? error.message : 'No pudimos girar. Intenta de nuevo.');
  return data[0];
}

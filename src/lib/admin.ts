import type { NombreIcono } from '@/components/Icono';
import { colors } from '@/theme/colors';

import { supabase } from './supabase';

// Todo pasa por RPC que validan es_admin() en la base.

function error(e: { code: string; message: string }) {
  return new Error(e.code === 'P0001' ? e.message : 'No se pudo completar la acción.');
}

export async function listarUsuarios() {
  const { data, error: e } = await supabase.rpc('admin_usuarios');
  if (e) throw error(e);
  return data;
}

export type UsuarioAdmin = Awaited<ReturnType<typeof listarUsuarios>>[number];

export type DetalleUsuario = {
  perfil: {
    id: string;
    nombre: string | null;
    telefono: string | null;
    avatar: string | null;
    rol: 'comprador' | 'vendedor' | 'admin';
    creado_en: string;
  };
  tienda: {
    id: string;
    nombre: string;
    estado: 'pendiente' | 'aprobada' | 'suspendida';
    ciudad: string | null;
    creado_en: string;
    num_ventas: number;
    calificacion: number | null;
    num_resenas: number;
    num_seguidores: number;
    verificacion: 'pendiente' | 'aprobada' | 'rechazada' | null;
    productos: number;
    vendido: number;
  } | null;
  compras: {
    pedidos: number;
    pagados: number;
    entregados: number;
    vencidos: number;
    cancelados: number;
    gastado: number;
    ultima: string | null;
  };
  sigue: number;
  resenas: number;
  reportes_recibidos: number;
  bloqueado_por: number;
};

export async function detalleUsuario(id: string) {
  const { data, error: e } = await supabase.rpc('admin_detalle_usuario', { p_usuario: id });
  if (e) throw error(e);
  return data as unknown as DetalleUsuario | null;
}

export async function cambiarAdmin(id: string, admin: boolean) {
  const { error: e } = await supabase.rpc('admin_cambiar_rol', { p_usuario: id, p_admin: admin });
  if (e) throw error(e);
}

export async function ventasPorTienda(desde: Date | null, hasta: Date | null) {
  const { data, error: e } = await supabase.rpc('admin_ventas', {
    // null = sin límite (los tipos generados no reflejan que el parámetro acepta null).
    p_desde: (desde?.toISOString() ?? null) as string,
    p_hasta: (hasta?.toISOString() ?? null) as string,
  });
  if (e) throw error(e);
  return data;
}

export type VentaTienda = Awaited<ReturnType<typeof ventasPorTienda>>[number];

// Rangos de fechas (hora del teléfono). "hasta" es exclusivo.

export type Rango = 'hoy' | '7d' | '30d' | 'mes' | 'mes_pasado' | 'trimestre' | 'anio' | 'historico' | 'fechas';

export const RANGOS: { clave: Rango; texto: string }[] = [
  { clave: 'hoy', texto: 'Hoy' },
  { clave: '7d', texto: '7 días' },
  { clave: '30d', texto: '30 días' },
  { clave: 'mes', texto: 'Este mes' },
  { clave: 'mes_pasado', texto: 'Mes pasado' },
  { clave: 'trimestre', texto: 'Trimestre' },
  { clave: 'anio', texto: 'Este año' },
  { clave: 'historico', texto: 'Histórico' },
  { clave: 'fechas', texto: 'Fechas…' },
];

export function limitesRango(rango: Exclude<Rango, 'fechas'>, ahora = new Date()): [Date | null, Date | null] {
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const dias = (n: number) => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n);
  switch (rango) {
    case 'hoy':
      return [hoy, null];
    case '7d':
      return [dias(-6), null];
    case '30d':
      return [dias(-29), null];
    case 'mes':
      return [new Date(hoy.getFullYear(), hoy.getMonth(), 1), null];
    case 'mes_pasado':
      return [new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1), new Date(hoy.getFullYear(), hoy.getMonth(), 1)];
    case 'trimestre':
      return [new Date(hoy.getFullYear(), Math.floor(hoy.getMonth() / 3) * 3, 1), null];
    case 'anio':
      return [new Date(hoy.getFullYear(), 0, 1), null];
    case 'historico':
      return [null, null];
  }
}

export const fechaCorta = (f: Date) =>
  f.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });

// Reportes ---------------------------------------------------------------------------

export type EstadoReporte = 'abierto' | 'revisado' | 'descartado';

export async function listarReportes(estado?: EstadoReporte) {
  const { data, error: e } = await supabase.rpc('admin_reportes', estado ? { p_estado: estado } : {});
  if (e) throw error(e);
  return data;
}

export type ReporteAdmin = Awaited<ReturnType<typeof listarReportes>>[number];

export async function resolverReporte(id: string, estado: 'revisado' | 'descartado', nota: string) {
  const { error: e } = await supabase.rpc('admin_resolver_reporte', { p_reporte: id, p_estado: estado, p_nota: nota });
  if (e) throw error(e);
}

export async function ocultarProducto(id: string) {
  const { error: e } = await supabase.rpc('admin_ocultar_producto', { p_producto: id });
  if (e) throw error(e);
}

/** Permite a la tienda volver a publicar un producto que un admin ocultó. */
export async function liberarProducto(id: string) {
  const { error: e } = await supabase.rpc('admin_liberar_producto', { p_producto: id });
  if (e) throw error(e);
}

export async function productosOcultos(tiendaId: string) {
  const { data, error: e } = await supabase.rpc('admin_productos_ocultos', { p_tienda: tiendaId });
  if (e) throw error(e);
  return data;
}

export const TIPO_REPORTE: Record<ReporteAdmin['tipo'], { texto: string; icono: NombreIcono }> = {
  producto: { texto: 'Producto', icono: 'planta' },
  tienda: { texto: 'Tienda', icono: 'tienda' },
  usuario: { texto: 'Usuario', icono: 'perfil' },
};

export const ESTADO_REPORTE: Record<EstadoReporte, { texto: string; fondo: string; color: string }> = {
  abierto: { texto: 'Abierto', fondo: colors.tinteCoral, color: colors.textoTinteCoral },
  revisado: { texto: 'Con acción', fondo: colors.tinteVerde, color: colors.texto },
  descartado: { texto: 'Descartado', fondo: colors.superficieAlta, color: colors.textoSuave },
};

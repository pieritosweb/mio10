export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      bloqueos: {
        Row: {
          bloqueado: string
          bloqueador: string
          creado_en: string
        }
        ComputedFields: never
        Insert: {
          bloqueado: string
          bloqueador?: string
          creado_en?: string
        }
        Update: {
          bloqueado?: string
          bloqueador?: string
          creado_en?: string
        }
        Relationships: [
          {
            foreignKeyName: "bloqueos_bloqueado_fkey"
            columns: ["bloqueado"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bloqueos_bloqueador_fkey"
            columns: ["bloqueador"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cupones: {
        Row: {
          creado_en: string
          id: string
          monto: number
          origen: string
          pedido_minimo: number
          usado_en: string | null
          usuario: string
          vence_en: string
        }
        ComputedFields: never
        Insert: {
          creado_en?: string
          id?: string
          monto: number
          origen: string
          pedido_minimo?: number
          usado_en?: string | null
          usuario: string
          vence_en: string
        }
        Update: {
          creado_en?: string
          id?: string
          monto?: number
          origen?: string
          pedido_minimo?: number
          usado_en?: string | null
          usuario?: string
          vence_en?: string
        }
        Relationships: [
          {
            foreignKeyName: "cupones_usuario_fkey"
            columns: ["usuario"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      descuentos_usados: {
        Row: {
          creado_en: string
          orden: string
          tienda: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          creado_en?: string
          orden: string
          tienda: string
          usuario: string
        }
        Update: {
          creado_en?: string
          orden?: string
          tienda?: string
          usuario?: string
        }
        Relationships: [
          {
            foreignKeyName: "descuentos_usados_orden_fkey"
            columns: ["orden"]
            isOneToOne: false
            referencedRelation: "ordenes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "descuentos_usados_tienda_fkey"
            columns: ["tienda"]
            isOneToOne: false
            referencedRelation: "tiendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "descuentos_usados_usuario_fkey"
            columns: ["usuario"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favoritos: {
        Row: {
          creado_en: string
          producto: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          creado_en?: string
          producto: string
          usuario?: string
        }
        Update: {
          creado_en?: string
          producto?: string
          usuario?: string
        }
        Relationships: [
          {
            foreignKeyName: "favoritos_producto_fkey"
            columns: ["producto"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favoritos_usuario_fkey"
            columns: ["usuario"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notificaciones: {
        Row: {
          creado_en: string
          cuerpo: string
          id: string
          leida: boolean
          ruta: string | null
          tipo: string
          titulo: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          creado_en?: string
          cuerpo: string
          id?: string
          leida?: boolean
          ruta?: string | null
          tipo: string
          titulo: string
          usuario: string
        }
        Update: {
          creado_en?: string
          cuerpo?: string
          id?: string
          leida?: boolean
          ruta?: string | null
          tipo?: string
          titulo?: string
          usuario?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificaciones_usuario_fkey"
            columns: ["usuario"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orden_items: {
        Row: {
          cantidad: number
          id: string
          orden: string
          precio_unitario: number
          producto: string | null
          titulo: string | null
        }
        ComputedFields: never
        Insert: {
          cantidad: number
          id?: string
          orden: string
          precio_unitario: number
          producto?: string | null
          titulo?: string | null
        }
        Update: {
          cantidad?: number
          id?: string
          orden?: string
          precio_unitario?: number
          producto?: string | null
          titulo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orden_items_orden_fkey"
            columns: ["orden"]
            isOneToOne: false
            referencedRelation: "ordenes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orden_items_producto_fkey"
            columns: ["producto"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["id"]
          },
        ]
      }
      ordenes: {
        Row: {
          actualizado_en: string
          comprador: string | null
          creado_en: string
          descuento: number
          direccion: string | null
          estado: Database["public"]["Enums"]["estado_orden"]
          id: string
          pagar_antes: string | null
          tienda: string | null
          tienda_nombre: string | null
          total: number
          tracking: string | null
          voucher_path: string | null
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          comprador?: string | null
          creado_en?: string
          descuento?: number
          direccion?: string | null
          estado?: Database["public"]["Enums"]["estado_orden"]
          id?: string
          pagar_antes?: string | null
          tienda?: string | null
          tienda_nombre?: string | null
          total: number
          tracking?: string | null
          voucher_path?: string | null
        }
        Update: {
          actualizado_en?: string
          comprador?: string | null
          creado_en?: string
          descuento?: number
          direccion?: string | null
          estado?: Database["public"]["Enums"]["estado_orden"]
          id?: string
          pagar_antes?: string | null
          tienda?: string | null
          tienda_nombre?: string | null
          total?: number
          tracking?: string | null
          voucher_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ordenes_comprador_fkey"
            columns: ["comprador"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_tienda_fkey"
            columns: ["tienda"]
            isOneToOne: false
            referencedRelation: "tiendas"
            referencedColumns: ["id"]
          },
        ]
      }
      perfiles: {
        Row: {
          avatar: string | null
          creado_en: string
          id: string
          nombre: string | null
          rol: Database["public"]["Enums"]["rol_usuario"]
          telefono: string | null
        }
        ComputedFields: never
        Insert: {
          avatar?: string | null
          creado_en?: string
          id: string
          nombre?: string | null
          rol?: Database["public"]["Enums"]["rol_usuario"]
          telefono?: string | null
        }
        Update: {
          avatar?: string | null
          creado_en?: string
          id?: string
          nombre?: string | null
          rol?: Database["public"]["Enums"]["rol_usuario"]
          telefono?: string | null
        }
        Relationships: []
      }
      productos: {
        Row: {
          actualizado_en: string
          busqueda: string | null
          categoria: string | null
          creado_en: string
          descripcion: string | null
          drop_avisado: boolean
          envios: string[]
          estado: Database["public"]["Enums"]["estado_producto"]
          fotos: string[]
          id: string
          oculto_por_admin: boolean
          politicas_envio: string | null
          precio: number
          publica_en: string | null
          stock: number
          tienda: string
          tipo: Database["public"]["Enums"]["tipo_producto"]
          titulo: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          busqueda?: never
          categoria?: string | null
          creado_en?: string
          descripcion?: string | null
          drop_avisado?: boolean
          envios?: string[]
          estado?: Database["public"]["Enums"]["estado_producto"]
          fotos?: string[]
          id?: string
          oculto_por_admin?: boolean
          politicas_envio?: string | null
          precio: number
          publica_en?: string | null
          stock?: number
          tienda: string
          tipo?: Database["public"]["Enums"]["tipo_producto"]
          titulo: string
        }
        Update: {
          actualizado_en?: string
          busqueda?: never
          categoria?: string | null
          creado_en?: string
          descripcion?: string | null
          drop_avisado?: boolean
          envios?: string[]
          estado?: Database["public"]["Enums"]["estado_producto"]
          fotos?: string[]
          id?: string
          oculto_por_admin?: boolean
          politicas_envio?: string | null
          precio?: number
          publica_en?: string | null
          stock?: number
          tienda?: string
          tipo?: Database["public"]["Enums"]["tipo_producto"]
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "productos_tienda_fkey"
            columns: ["tienda"]
            isOneToOne: false
            referencedRelation: "tiendas"
            referencedColumns: ["id"]
          },
        ]
      }
      push_tokens: {
        Row: {
          actualizado_en: string
          plataforma: string | null
          token: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          plataforma?: string | null
          token: string
          usuario: string
        }
        Update: {
          actualizado_en?: string
          plataforma?: string | null
          token?: string
          usuario?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_usuario_fkey"
            columns: ["usuario"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      recordatorios: {
        Row: {
          enviado_en: string
          id: number
          tipo: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          enviado_en?: string
          id?: never
          tipo: string
          usuario: string
        }
        Update: {
          enviado_en?: string
          id?: never
          tipo?: string
          usuario?: string
        }
        Relationships: [
          {
            foreignKeyName: "recordatorios_usuario_fkey"
            columns: ["usuario"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reportes: {
        Row: {
          creado_en: string
          estado: Database["public"]["Enums"]["estado_reporte"]
          id: string
          motivo: string
          nota: string | null
          objetivo: string
          reportante: string | null
          resuelto_en: string | null
          resuelto_por: string | null
          tipo: Database["public"]["Enums"]["tipo_reporte"]
        }
        ComputedFields: never
        Insert: {
          creado_en?: string
          estado?: Database["public"]["Enums"]["estado_reporte"]
          id?: string
          motivo: string
          nota?: string | null
          objetivo: string
          reportante?: string | null
          resuelto_en?: string | null
          resuelto_por?: string | null
          tipo: Database["public"]["Enums"]["tipo_reporte"]
        }
        Update: {
          creado_en?: string
          estado?: Database["public"]["Enums"]["estado_reporte"]
          id?: string
          motivo?: string
          nota?: string | null
          objetivo?: string
          reportante?: string | null
          resuelto_en?: string | null
          resuelto_por?: string | null
          tipo?: Database["public"]["Enums"]["tipo_reporte"]
        }
        Relationships: [
          {
            foreignKeyName: "reportes_reportante_fkey"
            columns: ["reportante"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reportes_resuelto_por_fkey"
            columns: ["resuelto_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      resenas: {
        Row: {
          actualizado_en: string
          autor: string | null
          autor_avatar: string | null
          autor_nombre: string
          comentario: string | null
          creado_en: string
          estrellas: number
          id: string
          orden: string
          tienda: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          autor?: string | null
          autor_avatar?: string | null
          autor_nombre: string
          comentario?: string | null
          creado_en?: string
          estrellas: number
          id?: string
          orden: string
          tienda: string
        }
        Update: {
          actualizado_en?: string
          autor?: string | null
          autor_avatar?: string | null
          autor_nombre?: string
          comentario?: string | null
          creado_en?: string
          estrellas?: number
          id?: string
          orden?: string
          tienda?: string
        }
        Relationships: [
          {
            foreignKeyName: "resenas_autor_fkey"
            columns: ["autor"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resenas_orden_fkey"
            columns: ["orden"]
            isOneToOne: true
            referencedRelation: "ordenes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resenas_tienda_fkey"
            columns: ["tienda"]
            isOneToOne: false
            referencedRelation: "tiendas"
            referencedColumns: ["id"]
          },
        ]
      }
      seguidos: {
        Row: {
          creado_en: string
          tienda: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          creado_en?: string
          tienda: string
          usuario?: string
        }
        Update: {
          creado_en?: string
          tienda?: string
          usuario?: string
        }
        Relationships: [
          {
            foreignKeyName: "seguidos_tienda_fkey"
            columns: ["tienda"]
            isOneToOne: false
            referencedRelation: "tiendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seguidos_usuario_fkey"
            columns: ["usuario"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tiendas: {
        Row: {
          actualizado_en: string
          busqueda: string | null
          calificacion: number | null
          ciudad: string | null
          creado_en: string
          descripcion: string | null
          descuento_seguidores: number
          dueno: string
          envios_defecto: string[]
          estado: Database["public"]["Enums"]["estado_tienda"]
          id: string
          logo_path: string | null
          motivo_suspension: string | null
          nombre: string
          num_resenas: number
          num_seguidores: number
          num_ventas: number
          politicas_defecto: string | null
          promo_texto: string | null
          ruc_verificado: boolean
          ultimo_aviso_seguidores: string | null
          whatsapp: string | null
          yape_titular: string | null
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          busqueda?: never
          calificacion?: number | null
          ciudad?: string | null
          creado_en?: string
          descripcion?: string | null
          descuento_seguidores?: number
          dueno?: string
          envios_defecto?: string[]
          estado?: Database["public"]["Enums"]["estado_tienda"]
          id?: string
          logo_path?: string | null
          motivo_suspension?: string | null
          nombre: string
          num_resenas?: number
          num_seguidores?: number
          num_ventas?: number
          politicas_defecto?: string | null
          promo_texto?: string | null
          ruc_verificado?: boolean
          ultimo_aviso_seguidores?: string | null
          whatsapp?: string | null
          yape_titular?: string | null
        }
        Update: {
          actualizado_en?: string
          busqueda?: never
          calificacion?: number | null
          ciudad?: string | null
          creado_en?: string
          descripcion?: string | null
          descuento_seguidores?: number
          dueno?: string
          envios_defecto?: string[]
          estado?: Database["public"]["Enums"]["estado_tienda"]
          id?: string
          logo_path?: string | null
          motivo_suspension?: string | null
          nombre?: string
          num_resenas?: number
          num_seguidores?: number
          num_ventas?: number
          politicas_defecto?: string | null
          promo_texto?: string | null
          ruc_verificado?: boolean
          ultimo_aviso_seguidores?: string | null
          whatsapp?: string | null
          yape_titular?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tiendas_dueno_fkey"
            columns: ["dueno"]
            isOneToOne: true
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      verificaciones: {
        Row: {
          actualizado_en: string
          consentimiento_en: string
          creado_en: string
          dni: string
          dni_frente_path: string
          dni_reverso_path: string
          estado: Database["public"]["Enums"]["estado_verificacion"]
          id: string
          motivo_rechazo: string | null
          nombre_completo: string
          revisado_en: string | null
          revisado_por: string | null
          ruc: string | null
          selfie_path: string
          tienda: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          consentimiento_en?: string
          creado_en?: string
          dni: string
          dni_frente_path: string
          dni_reverso_path: string
          estado?: Database["public"]["Enums"]["estado_verificacion"]
          id?: string
          motivo_rechazo?: string | null
          nombre_completo: string
          revisado_en?: string | null
          revisado_por?: string | null
          ruc?: string | null
          selfie_path: string
          tienda: string
        }
        Update: {
          actualizado_en?: string
          consentimiento_en?: string
          creado_en?: string
          dni?: string
          dni_frente_path?: string
          dni_reverso_path?: string
          estado?: Database["public"]["Enums"]["estado_verificacion"]
          id?: string
          motivo_rechazo?: string | null
          nombre_completo?: string
          revisado_en?: string | null
          revisado_por?: string | null
          ruc?: string | null
          selfie_path?: string
          tienda?: string
        }
        Relationships: [
          {
            foreignKeyName: "verificaciones_revisado_por_fkey"
            columns: ["revisado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verificaciones_tienda_fkey"
            columns: ["tienda"]
            isOneToOne: true
            referencedRelation: "tiendas"
            referencedColumns: ["id"]
          },
        ]
      }
      vistas_producto: {
        Row: {
          cantidad: number
          dia: string
          producto: string
        }
        ComputedFields: never
        Insert: {
          cantidad?: number
          dia: string
          producto: string
        }
        Update: {
          cantidad?: number
          dia?: string
          producto?: string
        }
        Relationships: [
          {
            foreignKeyName: "vistas_producto_producto_fkey"
            columns: ["producto"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_cambiar_rol: {
        Args: { p_admin: boolean; p_usuario: string }
        Returns: undefined
      }
      admin_detalle_usuario: { Args: { p_usuario: string }; Returns: Json }
      admin_liberar_producto: {
        Args: { p_producto: string }
        Returns: undefined
      }
      admin_ocultar_producto: {
        Args: { p_producto: string }
        Returns: undefined
      }
      admin_productos_ocultos: {
        Args: { p_tienda: string }
        Returns: {
          actualizado_en: string
          fotos: string[]
          id: string
          titulo: string
        }[]
      }
      admin_reportes: {
        Args: { p_estado?: Database["public"]["Enums"]["estado_reporte"] }
        Returns: {
          abiertos_objetivo: number
          creado_en: string
          estado: Database["public"]["Enums"]["estado_reporte"]
          id: string
          motivo: string
          nota: string
          objetivo: string
          objetivo_nombre: string
          objetivo_tienda: string
          objetivo_usuario: string
          reportante: string
          reportante_nombre: string
          resuelto_en: string
          tipo: Database["public"]["Enums"]["tipo_reporte"]
        }[]
      }
      admin_resolver_reporte: {
        Args: {
          p_estado: Database["public"]["Enums"]["estado_reporte"]
          p_nota: string
          p_reporte: string
        }
        Returns: undefined
      }
      admin_usuarios: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar: string
          compras: number
          creado_en: string
          id: string
          nombre: string
          rol: Database["public"]["Enums"]["rol_usuario"]
          telefono: string
          tienda_estado: Database["public"]["Enums"]["estado_tienda"]
          tienda_id: string
          tienda_nombre: string
        }[]
      }
      admin_ventas: {
        Args: { p_desde: string; p_hasta: string }
        Returns: {
          entregados: number
          estado: Database["public"]["Enums"]["estado_tienda"]
          nombre: string
          pedidos: number
          tienda: string
          total: number
          unidades: number
        }[]
      }
      aprobar_tienda: { Args: { p_tienda: string }; Returns: undefined }
      borrar_mi_cuenta: { Args: Record<PropertyKey, never>; Returns: undefined }
      cancelar_orden: { Args: { p_orden: string }; Returns: undefined }
      cancelar_ordenes_vencidas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cerrar_mi_tienda: {
        Args: { p_solo_validar?: boolean }
        Returns: undefined
      }
      comprar: {
        Args: { p_cantidad?: number; p_producto: string }
        Returns: string
      }
      comprar_carrito: { Args: { p_items: Json }; Returns: string }
      confirmar_entrega: { Args: { p_orden: string }; Returns: undefined }
      confirmar_pago: { Args: { p_orden: string }; Returns: undefined }
      contacto_tienda: {
        Args: { p_tienda: string }
        Returns: {
          whatsapp: string
          yape_titular: string
        }[]
      }
      devolver_stock: { Args: { p_orden: string }; Returns: undefined }
      enviar_recordatorios: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enviar_verificacion: {
        Args: {
          p_dni: string
          p_dni_frente_path: string
          p_dni_reverso_path: string
          p_nombre_completo: string
          p_ruc: string
          p_selfie_path: string
        }
        Returns: undefined
      }
      es_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      es_cliente_mio: { Args: { p_perfil: string }; Returns: boolean }
      es_dueno_tienda: { Args: { p_tienda: string }; Returns: boolean }
      girar_ruleta: {
        Args: Record<PropertyKey, never>
        Returns: {
          monto: number
          nuevo: boolean
          pedido_minimo: number
          vence_en: string
        }[]
      }
      hay_bloqueo: { Args: { p_otro: string }; Returns: boolean }
      marcar_enviado: {
        Args: { p_orden: string; p_tracking: string }
        Returns: undefined
      }
      mis_estadisticas: {
        Args: { p_desde: string; p_hasta: string }
        Returns: Json
      }
      nombre_de_pila: { Args: { p_nombre: string }; Returns: string }
      notificar: {
        Args: {
          p_cuerpo: string
          p_ruta: string
          p_tipo: string
          p_titulo: string
          p_usuario: string
        }
        Returns: undefined
      }
      procesar_drops: { Args: Record<PropertyKey, never>; Returns: undefined }
      push_directo: {
        Args: {
          p_cuerpo: string
          p_ruta: string
          p_titulo: string
          p_usuario: string
        }
        Returns: boolean
      }
      rechazar_verificacion: {
        Args: { p_motivo: string; p_tienda: string }
        Returns: undefined
      }
      registrar_pago: {
        Args: { p_direccion: string; p_orden: string; p_voucher_path: string }
        Returns: undefined
      }
      registrar_push_token: {
        Args: { p_plataforma: string; p_token: string }
        Returns: undefined
      }
      registrar_vista: { Args: { p_producto: string }; Returns: undefined }
      resenar_orden: {
        Args: { p_comentario?: string; p_estrellas: number; p_orden: string }
        Returns: undefined
      }
      sin_tildes: { Args: { p_texto: string }; Returns: string }
      suspender_tienda: {
        Args: { p_motivo: string; p_tienda: string }
        Returns: undefined
      }
    }
    Enums: {
      estado_orden:
        | "pendiente_pago"
        | "en_validacion"
        | "pagado"
        | "enviado"
        | "entregado"
        | "cancelado"
        | "anulado"
        | "vencido"
      estado_producto: "borrador" | "publicado" | "agotado" | "archivado"
      estado_reporte: "abierto" | "revisado" | "descartado"
      estado_tienda: "pendiente" | "aprobada" | "suspendida"
      estado_verificacion: "pendiente" | "aprobada" | "rechazada"
      rol_usuario: "comprador" | "vendedor" | "admin"
      tipo_producto: "fijo" | "subasta"
      tipo_reporte: "producto" | "tienda" | "usuario"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      estado_orden: [
        "pendiente_pago",
        "en_validacion",
        "pagado",
        "enviado",
        "entregado",
        "cancelado",
        "anulado",
        "vencido",
      ],
      estado_producto: ["borrador", "publicado", "agotado", "archivado"],
      estado_reporte: ["abierto", "revisado", "descartado"],
      estado_tienda: ["pendiente", "aprobada", "suspendida"],
      estado_verificacion: ["pendiente", "aprobada", "rechazada"],
      rol_usuario: ["comprador", "vendedor", "admin"],
      tipo_producto: ["fijo", "subasta"],
      tipo_reporte: ["producto", "tienda", "usuario"],
    },
  },
} as const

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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          actor_id: string | null
          actor_name: string
          created_at: string
          id: string
          new_status: string | null
          package_id: string | null
          package_ref: string
          previous_status: string | null
          property_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_name?: string
          created_at?: string
          id?: string
          new_status?: string | null
          package_id?: string | null
          package_ref?: string
          previous_status?: string | null
          property_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_name?: string
          created_at?: string
          id?: string
          new_status?: string | null
          package_id?: string | null
          package_ref?: string
          previous_status?: string | null
          property_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_logs_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          package_id: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          package_id?: string | null
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          package_id?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      package_events: {
        Row: {
          actor_id: string | null
          description: string
          event_type: string
          id: string
          occurred_at: string
          package_id: string
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          description?: string
          event_type: string
          id?: string
          occurred_at?: string
          package_id: string
          sort_order?: number
          title: string
        }
        Update: {
          actor_id?: string | null
          description?: string
          event_type?: string
          id?: string
          occurred_at?: string
          package_id?: string
          sort_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_events_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      package_photos: {
        Row: {
          created_at: string
          id: string
          package_id: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          package_id: string
          storage_path: string
        }
        Update: {
          created_at?: string
          id?: string
          package_id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_photos_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          collected_at: string | null
          condition: Database["public"]["Enums"]["package_condition"]
          courier: string
          created_at: string
          id: string
          notes: string
          package_type: string
          property_id: string
          received_at: string
          received_by: string | null
          received_by_name: string
          recipient_id: string
          room_id: string | null
          shelf_id: string | null
          size: Database["public"]["Enums"]["package_size"]
          status: Database["public"]["Enums"]["package_status"]
          tracking_number: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          collected_at?: string | null
          condition?: Database["public"]["Enums"]["package_condition"]
          courier: string
          created_at?: string
          id?: string
          notes?: string
          package_type: string
          property_id: string
          received_at?: string
          received_by?: string | null
          received_by_name?: string
          recipient_id: string
          room_id?: string | null
          shelf_id?: string | null
          size: Database["public"]["Enums"]["package_size"]
          status?: Database["public"]["Enums"]["package_status"]
          tracking_number: string
          updated_at?: string
        }
        Update: {
          collected_at?: string | null
          condition?: Database["public"]["Enums"]["package_condition"]
          courier?: string
          created_at?: string
          id?: string
          notes?: string
          package_type?: string
          property_id?: string
          received_at?: string
          received_by?: string | null
          received_by_name?: string
          recipient_id?: string
          room_id?: string | null
          shelf_id?: string | null
          size?: Database["public"]["Enums"]["package_size"]
          status?: Database["public"]["Enums"]["package_status"]
          tracking_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "packages_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_received_by_fkey"
            columns: ["received_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_shelf_id_fkey"
            columns: ["shelf_id"]
            isOneToOne: false
            referencedRelation: "storage_shelves"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          updated_at: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id: string
          updated_at?: string
          whatsapp?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          updated_at?: string
          whatsapp?: string
        }
        Relationships: []
      }
      properties: {
        Row: {
          address: string
          code: string
          created_at: string
          demo_seeded_at: string | null
          id: string
          is_demo: boolean
          name: string
          timezone: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          code: string
          created_at?: string
          demo_seeded_at?: string | null
          id?: string
          is_demo?: boolean
          name: string
          timezone?: string
        }
        Update: {
          address?: string
          code?: string
          created_at?: string
          demo_seeded_at?: string | null
          id?: string
          is_demo?: boolean
          name?: string
          timezone?: string
        }
        Relationships: []
      }
      property_memberships: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          property_id: string
          requested_room: string
          room_id: string | null
          status: Database["public"]["Enums"]["membership_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          property_id: string
          requested_room?: string
          room_id?: string | null
          status?: Database["public"]["Enums"]["membership_status"]
          user_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          property_id?: string
          requested_room?: string
          room_id?: string | null
          status?: Database["public"]["Enums"]["membership_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_memberships_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_memberships_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          created_at: string
          id: string
          number: string
          property_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          number: string
          property_id: string
        }
        Update: {
          created_at?: string
          id?: string
          number?: string
          property_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rooms_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          id: string
          invited_by: string | null
          property_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
          property_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
          property_id?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "staff_invitations_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      storage_shelves: {
        Row: {
          code: string
          created_at: string
          current_count: number
          id: string
          is_active: boolean
          max_capacity: number
          name: string
          property_id: string
          supported_sizes: Database["public"]["Enums"]["package_size"][]
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          current_count?: number
          id?: string
          is_active?: boolean
          max_capacity: number
          name: string
          property_id: string
          supported_sizes?: Database["public"]["Enums"]["package_size"][]
        }
        Update: {
          code?: string
          created_at?: string
          current_count?: number
          id?: string
          is_active?: boolean
          max_capacity?: number
          name?: string
          property_id?: string
          supported_sizes?: Database["public"]["Enums"]["package_size"][]
        }
        Relationships: [
          {
            foreignKeyName: "storage_shelves_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_property_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      check_property_code: { Args: { _code: string }; Returns: string }
      decide_membership: {
        Args: { _approve: boolean; _membership_id: string; _room: string }
        Returns: undefined
      }
      get_property_stats: { Args: { _property_id: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      invite_staff: {
        Args: {
          _email: string
          _property_id: string
          _role: Database["public"]["Enums"]["app_role"]
        }
        Returns: string
      }
      join_property: {
        Args: { _code: string; _room: string }
        Returns: undefined
      }
      list_property_members: {
        Args: { _property_id: string }
        Returns: {
          created_at: string
          email: string
          full_name: string
          membership_id: string
          requested_room: string
          role: string
          room_number: string
          status: Database["public"]["Enums"]["membership_status"]
          user_id: string
          whatsapp: string
        }[]
      }
      member_property_ids: {
        Args: { _approved_only: boolean }
        Returns: string[]
      }
      register_package: {
        Args: {
          _condition: Database["public"]["Enums"]["package_condition"]
          _courier: string
          _notes: string
          _package_type: string
          _photo_path: string
          _property_id: string
          _received_at: string
          _recipient_id: string
          _shelf_id: string
          _size: Database["public"]["Enums"]["package_size"]
          _tracking_number: string
        }
        Returns: string
      }
      remove_staff: {
        Args: { _property_id: string; _user_id: string }
        Returns: undefined
      }
      staff_property_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      update_package_status: {
        Args: {
          _new_status: Database["public"]["Enums"]["package_status"]
          _note: string
          _package_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "petugas" | "penghuni"
      membership_status: "pending" | "approved" | "rejected"
      package_condition:
        | "baik"
        | "rusak_ringan"
        | "kemasan_terbuka"
        | "perlu_pemeriksaan"
      package_size: "kecil" | "sedang" | "besar"
      package_status:
        | "diterima"
        | "menunggu_pengambilan"
        | "sudah_diambil"
        | "bermasalah"
        | "dikembalikan"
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
  public: {
    Enums: {
      app_role: ["admin", "petugas", "penghuni"],
      membership_status: ["pending", "approved", "rejected"],
      package_condition: [
        "baik",
        "rusak_ringan",
        "kemasan_terbuka",
        "perlu_pemeriksaan",
      ],
      package_size: ["kecil", "sedang", "besar"],
      package_status: [
        "diterima",
        "menunggu_pengambilan",
        "sudah_diambil",
        "bermasalah",
        "dikembalikan",
      ],
    },
  },
} as const

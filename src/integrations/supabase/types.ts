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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      access_keys: {
        Row: {
          activated_at: string | null
          code: string
          created_at: string
          created_by: string | null
          duration_hours: number
          expires_at: string | null
          id: string
          max_uses: number
          note: string | null
          plan: string
          status: string
          updated_at: string
          uses: number
        }
        Insert: {
          activated_at?: string | null
          code: string
          created_at?: string
          created_by?: string | null
          duration_hours?: number
          expires_at?: string | null
          id?: string
          max_uses?: number
          note?: string | null
          plan?: string
          status?: string
          updated_at?: string
          uses?: number
        }
        Update: {
          activated_at?: string | null
          code?: string
          created_at?: string
          created_by?: string | null
          duration_hours?: number
          expires_at?: string | null
          id?: string
          max_uses?: number
          note?: string | null
          plan?: string
          status?: string
          updated_at?: string
          uses?: number
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          engine_version: string
          id: boolean
          maintenance_mode: boolean
          site_name: string
          supported_currencies: string[]
          tagline: string
          updated_at: string
        }
        Insert: {
          engine_version?: string
          id?: boolean
          maintenance_mode?: boolean
          site_name?: string
          supported_currencies?: string[]
          tagline?: string
          updated_at?: string
        }
        Update: {
          engine_version?: string
          id?: boolean
          maintenance_mode?: boolean
          site_name?: string
          supported_currencies?: string[]
          tagline?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          admin_id: string | null
          created_at: string
          id: string
          metadata: Json
          target: string | null
        }
        Insert: {
          action: string
          admin_id?: string | null
          created_at?: string
          id?: string
          metadata?: Json
          target?: string | null
        }
        Update: {
          action?: string
          admin_id?: string | null
          created_at?: string
          id?: string
          metadata?: Json
          target?: string | null
        }
        Relationships: []
      }
      background_music: {
        Row: {
          file_name: string
          file_type: string
          file_url: string
          id: string
          is_active: boolean
          storage_path: string | null
          updated_at: string
          uploaded_at: string
          volume: number
        }
        Insert: {
          file_name: string
          file_type?: string
          file_url: string
          id?: string
          is_active?: boolean
          storage_path?: string | null
          updated_at?: string
          uploaded_at?: string
          volume?: number
        }
        Update: {
          file_name?: string
          file_type?: string
          file_url?: string
          id?: string
          is_active?: boolean
          storage_path?: string | null
          updated_at?: string
          uploaded_at?: string
          volume?: number
        }
        Relationships: []
      }
      calibrations: {
        Row: {
          access_key_id: string | null
          confidence: string
          confidence_score: number
          created_at: string
          data_source: string
          device_id: string | null
          device_query: string
          drs: number | null
          engine_version: string
          id: string
          normalized_key: string
          performance_class: string
          play_style: string
          profile: string
          result: Json
          user_id: string | null
        }
        Insert: {
          access_key_id?: string | null
          confidence: string
          confidence_score: number
          created_at?: string
          data_source: string
          device_id?: string | null
          device_query: string
          drs?: number | null
          engine_version: string
          id?: string
          normalized_key: string
          performance_class: string
          play_style: string
          profile: string
          result: Json
          user_id?: string | null
        }
        Update: {
          access_key_id?: string | null
          confidence?: string
          confidence_score?: number
          created_at?: string
          data_source?: string
          device_id?: string | null
          device_query?: string
          drs?: number | null
          engine_version?: string
          id?: string
          normalized_key?: string
          performance_class?: string
          play_style?: string
          profile?: string
          result?: Json
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "calibrations_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
        ]
      }
      device_lookups: {
        Row: {
          created_at: string
          error: string | null
          id: string
          normalized_key: string
          response_ms: number | null
          source: string
          success: boolean
        }
        Insert: {
          created_at?: string
          error?: string | null
          id?: string
          normalized_key: string
          response_ms?: number | null
          source: string
          success: boolean
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          normalized_key?: string
          response_ms?: number | null
          source?: string
          success?: boolean
        }
        Relationships: []
      }
      device_patterns: {
        Row: {
          created_at: string
          drs: number | null
          id: string
          normalized_key: string
          play_style: string
          samples: number
          sensitivity: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          drs?: number | null
          id?: string
          normalized_key: string
          play_style: string
          samples?: number
          sensitivity?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          drs?: number | null
          id?: string
          normalized_key?: string
          play_style?: string
          samples?: number
          sensitivity?: Json
          updated_at?: string
        }
        Relationships: []
      }
      devices: {
        Row: {
          brand: string | null
          calibration_count: number
          created_at: string
          fetched_at: string
          id: string
          model: string | null
          normalized_key: string
          source: string
          specs: Json
        }
        Insert: {
          brand?: string | null
          calibration_count?: number
          created_at?: string
          fetched_at?: string
          id?: string
          model?: string | null
          normalized_key: string
          source: string
          specs?: Json
        }
        Update: {
          brand?: string | null
          calibration_count?: number
          created_at?: string
          fetched_at?: string
          id?: string
          model?: string | null
          normalized_key?: string
          source?: string
          specs?: Json
        }
        Relationships: []
      }
      entitlements: {
        Row: {
          activated_at: string
          activated_by: string | null
          created_at: string
          expires_at: string
          id: string
          plan: string
          purchase_id: string | null
          status: string
          user_id: string
        }
        Insert: {
          activated_at?: string
          activated_by?: string | null
          created_at?: string
          expires_at: string
          id?: string
          plan: string
          purchase_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          activated_at?: string
          activated_by?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          plan?: string
          purchase_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entitlements_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          access_key_id: string | null
          aim_feel: string | null
          calibration_id: string | null
          comment: string | null
          created_at: string
          headshot: string | null
          id: string
          user_id: string | null
        }
        Insert: {
          access_key_id?: string | null
          aim_feel?: string | null
          calibration_id?: string | null
          comment?: string | null
          created_at?: string
          headshot?: string | null
          id?: string
          user_id?: string | null
        }
        Update: {
          access_key_id?: string | null
          aim_feel?: string | null
          calibration_id?: string | null
          comment?: string | null
          created_at?: string
          headshot?: string | null
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_calibration_id_fkey"
            columns: ["calibration_id"]
            isOneToOne: false
            referencedRelation: "calibrations"
            referencedColumns: ["id"]
          },
        ]
      }
      mobile_api_config: {
        Row: {
          api_key: string | null
          api_url: string | null
          auth_header: string
          auth_method: string
          id: boolean
          last_auth_method: string | null
          last_error: string | null
          last_error_at: string | null
          last_http_status: number | null
          last_response_body: string | null
          last_response_ms: number | null
          last_success_at: string | null
          provider: string
          status: string
          updated_at: string
        }
        Insert: {
          api_key?: string | null
          api_url?: string | null
          auth_header?: string
          auth_method?: string
          id?: boolean
          last_auth_method?: string | null
          last_error?: string | null
          last_error_at?: string | null
          last_http_status?: number | null
          last_response_body?: string | null
          last_response_ms?: number | null
          last_success_at?: string | null
          provider?: string
          status?: string
          updated_at?: string
        }
        Update: {
          api_key?: string | null
          api_url?: string | null
          auth_header?: string
          auth_method?: string
          id?: boolean
          last_auth_method?: string | null
          last_error?: string | null
          last_error_at?: string | null
          last_http_status?: number | null
          last_response_body?: string | null
          last_response_ms?: number | null
          last_success_at?: string | null
          provider?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_settings: {
        Row: {
          bank_details: string
          currency: string
          currency_symbol: string
          daily_price: number
          id: boolean
          monthly_price: number
          payment_instructions: string
          payment_links: string
          purchase_message: string
          updated_at: string
          weekly_price: number
          whatsapp_number: string
          whatsapp_secondary_number: string
        }
        Insert: {
          bank_details?: string
          currency?: string
          currency_symbol?: string
          daily_price?: number
          id?: boolean
          monthly_price?: number
          payment_instructions?: string
          payment_links?: string
          purchase_message?: string
          updated_at?: string
          weekly_price?: number
          whatsapp_number?: string
          whatsapp_secondary_number?: string
        }
        Update: {
          bank_details?: string
          currency?: string
          currency_symbol?: string
          daily_price?: number
          id?: boolean
          monthly_price?: number
          payment_instructions?: string
          payment_links?: string
          purchase_message?: string
          updated_at?: string
          weekly_price?: number
          whatsapp_number?: string
          whatsapp_secondary_number?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          last_login: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          last_login?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          last_login?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      purchases: {
        Row: {
          amount: number
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          currency: string
          id: string
          plan: string
          provider: string
          provider_reference: string | null
          status: string
          user_id: string
        }
        Insert: {
          amount: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          currency: string
          id?: string
          plan: string
          provider?: string
          provider_reference?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          currency?: string
          id?: string
          plan?: string
          provider?: string
          provider_reference?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          bucket: string
          created_at: string
          id: string
          identifier: string
        }
        Insert: {
          bucket: string
          created_at?: string
          id?: string
          identifier: string
        }
        Update: {
          bucket?: string
          created_at?: string
          id?: string
          identifier?: string
        }
        Relationships: []
      }
      social_links: {
        Row: {
          action_text: string | null
          active: boolean
          created_at: string
          id: string
          label: string | null
          platform: string
          sort_order: number
          updated_at: string
          url: string
        }
        Insert: {
          action_text?: string | null
          active?: boolean
          created_at?: string
          id?: string
          label?: string | null
          platform: string
          sort_order?: number
          updated_at?: string
          url: string
        }
        Update: {
          action_text?: string | null
          active?: boolean
          created_at?: string
          id?: string
          label?: string | null
          platform?: string
          sort_order?: number
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      has_active_premium: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const

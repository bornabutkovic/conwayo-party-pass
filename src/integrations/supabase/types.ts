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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      abstracts: {
        Row: {
          authors: string
          body: string
          created_at: string
          event_id: string
          id: string
          presentation_type: string
          presenter_email: string
          presenter_name: string
          privacy_accepted_at: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          authors: string
          body: string
          created_at?: string
          event_id: string
          id?: string
          presentation_type?: string
          presenter_email: string
          presenter_name: string
          privacy_accepted_at?: string
          status?: string
          title: string
        }
        Update: {
          authors?: string
          body?: string
          created_at?: string
          event_id?: string
          id?: string
          presentation_type?: string
          presenter_email?: string
          presenter_name?: string
          privacy_accepted_at?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "abstracts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abstracts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      acc_bookings: {
        Row: {
          attendee_id: string
          check_in: string
          check_out: string
          created_at: string
          id: string
          never_release: boolean
          nights: number | null
          order_id: string | null
          order_item_id: string | null
          pool_id: string
          price_per_night: number
          rate_id: string
          second_guest_name: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attendee_id: string
          check_in: string
          check_out: string
          created_at?: string
          id?: string
          never_release?: boolean
          nights?: never
          order_id?: string | null
          order_item_id?: string | null
          pool_id: string
          price_per_night: number
          rate_id: string
          second_guest_name?: string | null
          status?: string
        }
        Update: {
          attendee_id?: string
          check_in?: string
          check_out?: string
          created_at?: string
          id?: string
          never_release?: boolean
          nights?: never
          order_id?: string | null
          order_item_id?: string | null
          pool_id?: string
          price_per_night?: number
          rate_id?: string
          second_guest_name?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "acc_bookings_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendee_invoice_summary"
            referencedColumns: ["attendee_id"]
          },
          {
            foreignKeyName: "acc_bookings_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acc_bookings_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acc_bookings_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acc_bookings_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "acc_room_pools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acc_bookings_rate_id_fkey"
            columns: ["rate_id"]
            isOneToOne: false
            referencedRelation: "acc_rates"
            referencedColumns: ["id"]
          },
        ]
      }
      acc_hotels: {
        Row: {
          active: boolean
          address: string | null
          booking_deadline: string | null
          country_code: string
          display_order: number
          event_id: string
          id: string
          min_nights: number
          name: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string | null
          booking_deadline?: string | null
          country_code?: string
          display_order?: number
          event_id: string
          id?: string
          min_nights?: number
          name: string
        }
        Update: {
          active?: boolean
          address?: string | null
          booking_deadline?: string | null
          country_code?: string
          display_order?: number
          event_id?: string
          id?: string
          min_nights?: number
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "acc_hotels_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acc_hotels_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      acc_pool_nights: {
        Row: {
          blocked: number
          capacity: number
          night: string
          pool_id: string
        }
        ComputedFields: never
        Insert: {
          blocked?: number
          capacity: number
          night: string
          pool_id: string
        }
        Update: {
          blocked?: number
          capacity?: number
          night?: string
          pool_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "acc_pool_nights_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "acc_room_pools"
            referencedColumns: ["id"]
          },
        ]
      }
      acc_rates: {
        Row: {
          active: boolean
          board: string
          erp_code: string
          hotel_id: string
          id: string
          occupancy: number
          pool_id: string
          price_per_night: number
          translations: NonNullable<Json>
          vat_rate: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          board: string
          erp_code: string
          hotel_id: string
          id?: string
          occupancy: number
          pool_id: string
          price_per_night: number
          translations?: NonNullable<Json>
          vat_rate: number
        }
        Update: {
          active?: boolean
          board?: string
          erp_code?: string
          hotel_id?: string
          id?: string
          occupancy?: number
          pool_id?: string
          price_per_night?: number
          translations?: NonNullable<Json>
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "acc_rates_pool_id_hotel_id_fkey"
            columns: ["pool_id", "hotel_id"]
            isOneToOne: false
            referencedRelation: "acc_room_pools"
            referencedColumns: ["id", "hotel_id"]
          },
        ]
      }
      acc_room_pools: {
        Row: {
          hotel_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          hotel_id: string
          id?: string
          name: string
        }
        Update: {
          hotel_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "acc_room_pools_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "acc_hotels"
            referencedColumns: ["id"]
          },
        ]
      }
      acc_roommate_claims: {
        Row: {
          attendee_id: string
          booking_id: string | null
          confirmed_at: string | null
          event_id: string
          id: string
          stated_name: string
        }
        ComputedFields: never
        Insert: {
          attendee_id: string
          booking_id?: string | null
          confirmed_at?: string | null
          event_id: string
          id?: string
          stated_name: string
        }
        Update: {
          attendee_id?: string
          booking_id?: string | null
          confirmed_at?: string | null
          event_id?: string
          id?: string
          stated_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "acc_roommate_claims_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: true
            referencedRelation: "attendee_invoice_summary"
            referencedColumns: ["attendee_id"]
          },
          {
            foreignKeyName: "acc_roommate_claims_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: true
            referencedRelation: "attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acc_roommate_claims_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "acc_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acc_roommate_claims_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acc_roommate_claims_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      account_invites: {
        Row: {
          email: string
          first_sent_at: string
          last_sent_at: string
          send_count: number
        }
        ComputedFields: never
        Insert: {
          email: string
          first_sent_at?: string
          last_sent_at?: string
          send_count?: number
        }
        Update: {
          email?: string
          first_sent_at?: string
          last_sent_at?: string
          send_count?: number
        }
        Relationships: []
      }
      admin_notifications: {
        Row: {
          created_at: string | null
          created_by: string | null
          event_id: string | null
          id: string
          message: string
          read_by: string[] | null
          resolved_at: string | null
          resolved_by: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          event_id?: string | null
          id?: string
          message: string
          read_by?: string[] | null
          resolved_at?: string | null
          resolved_by?: string | null
          type: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          event_id?: string | null
          id?: string
          message?: string
          read_by?: string[] | null
          resolved_at?: string | null
          resolved_by?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_notifications_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_notifications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_notifications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_notifications_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_users: {
        Row: {
          created_at: string | null
          email: string
          full_name: string | null
          id: string
          institution_id: string | null
          invited_by: string | null
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email: string
          full_name?: string | null
          id: string
          institution_id?: string | null
          invited_by?: string | null
          role?: string
        }
        Update: {
          created_at?: string | null
          email?: string
          full_name?: string | null
          id?: string
          institution_id?: string | null
          invited_by?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_users_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_users_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions_public"
            referencedColumns: ["id"]
          },
        ]
      }
      app_config: {
        Row: {
          key: string
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      attendees: {
        Row: {
          admin_note: string | null
          az_confirmation_claimed_at: string | null
          az_confirmation_fail_reason: string | null
          az_confirmation_failed_at: string | null
          az_confirmation_sent_at: string | null
          badge_printed: boolean | null
          cancellation_email_claimed_at: string | null
          cancellation_email_sent_at: string | null
          checked_in: boolean | null
          checked_in_by_token: string | null
          checkin_override: boolean
          country_code: string | null
          created_at: string | null
          custom_fields: Json | null
          email: string | null
          erp_sku: string | null
          event_id: string | null
          first_name: string
          id: string
          institution: string | null
          invoice_sent_at: string | null
          last_name: string
          name: string | null
          oib: string | null
          payment_status: string | null
          phone: string | null
          price_paid: number | null
          profile_id: string | null
          reminder_claimed_at: string | null
          reminder_sent_at: string | null
          requires_invoice: boolean | null
          scanned_at: string | null
          specialty: string | null
          status: Database["public"]["Enums"]["registration_status"] | null
          ticket_send_claimed_at: string | null
          ticket_send_fail_reason: string | null
          ticket_send_failed_at: string | null
          ticket_sent_at: string | null
          ticket_tier_id: string | null
          whatsapp_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          az_confirmation_claimed_at?: string | null
          az_confirmation_fail_reason?: string | null
          az_confirmation_failed_at?: string | null
          az_confirmation_sent_at?: string | null
          badge_printed?: boolean | null
          cancellation_email_claimed_at?: string | null
          cancellation_email_sent_at?: string | null
          checked_in?: boolean | null
          checked_in_by_token?: string | null
          checkin_override?: boolean
          country_code?: string | null
          created_at?: string | null
          custom_fields?: Json | null
          email?: string | null
          erp_sku?: string | null
          event_id?: string | null
          first_name: string
          id?: string
          institution?: string | null
          invoice_sent_at?: string | null
          last_name: string
          name?: string | null
          oib?: string | null
          payment_status?: string | null
          phone?: string | null
          price_paid?: number | null
          profile_id?: string | null
          reminder_claimed_at?: string | null
          reminder_sent_at?: string | null
          requires_invoice?: boolean | null
          scanned_at?: string | null
          specialty?: string | null
          status?: Database["public"]["Enums"]["registration_status"] | null
          ticket_send_claimed_at?: string | null
          ticket_send_fail_reason?: string | null
          ticket_send_failed_at?: string | null
          ticket_sent_at?: string | null
          ticket_tier_id?: string | null
          whatsapp_id?: string | null
        }
        Update: {
          admin_note?: string | null
          az_confirmation_claimed_at?: string | null
          az_confirmation_fail_reason?: string | null
          az_confirmation_failed_at?: string | null
          az_confirmation_sent_at?: string | null
          badge_printed?: boolean | null
          cancellation_email_claimed_at?: string | null
          cancellation_email_sent_at?: string | null
          checked_in?: boolean | null
          checked_in_by_token?: string | null
          checkin_override?: boolean
          country_code?: string | null
          created_at?: string | null
          custom_fields?: Json | null
          email?: string | null
          erp_sku?: string | null
          event_id?: string | null
          first_name?: string
          id?: string
          institution?: string | null
          invoice_sent_at?: string | null
          last_name?: string
          name?: string | null
          oib?: string | null
          payment_status?: string | null
          phone?: string | null
          price_paid?: number | null
          profile_id?: string | null
          reminder_claimed_at?: string | null
          reminder_sent_at?: string | null
          requires_invoice?: boolean | null
          scanned_at?: string | null
          specialty?: string | null
          status?: Database["public"]["Enums"]["registration_status"] | null
          ticket_send_claimed_at?: string | null
          ticket_send_fail_reason?: string | null
          ticket_send_failed_at?: string | null
          ticket_sent_at?: string | null
          ticket_tier_id?: string | null
          whatsapp_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendees_checked_in_by_token_fkey"
            columns: ["checked_in_by_token"]
            isOneToOne: false
            referencedRelation: "scanner_tokens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendees_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendees_ticket_tier_id_fkey"
            columns: ["ticket_tier_id"]
            isOneToOne: false
            referencedRelation: "ticket_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      bc_customer_posting_groups: {
        Row: {
          code: string
          description: string
          id: number
          is_active: boolean | null
          receivables_account: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          description: string
          id?: number
          is_active?: boolean | null
          receivables_account?: string | null
        }
        Update: {
          code?: string
          description?: string
          id?: number
          is_active?: boolean | null
          receivables_account?: string | null
        }
        Relationships: []
      }
      bc_eu_countries: {
        Row: {
          country_code: string
          country_name: string
        }
        ComputedFields: never
        Insert: {
          country_code: string
          country_name: string
        }
        Update: {
          country_code?: string
          country_name?: string
        }
        Relationships: []
      }
      bc_gen_business_posting_groups: {
        Row: {
          code: string
          def_vat_bus_posting_group: string | null
          description: string
          id: number
          is_active: boolean | null
        }
        ComputedFields: never
        Insert: {
          code: string
          def_vat_bus_posting_group?: string | null
          description: string
          id?: number
          is_active?: boolean | null
        }
        Update: {
          code?: string
          def_vat_bus_posting_group?: string | null
          description?: string
          id?: number
          is_active?: boolean | null
        }
        Relationships: []
      }
      bc_items: {
        Row: {
          base_unit_of_measure: string | null
          blocked: boolean | null
          description: string
          description2: string | null
          gen_prod_posting_group: string | null
          id: number
          no: string
          synced_at: string | null
          type: string | null
          unit_price: number | null
          vat_prod_posting_group: string | null
        }
        ComputedFields: never
        Insert: {
          base_unit_of_measure?: string | null
          blocked?: boolean | null
          description: string
          description2?: string | null
          gen_prod_posting_group?: string | null
          id?: number
          no: string
          synced_at?: string | null
          type?: string | null
          unit_price?: number | null
          vat_prod_posting_group?: string | null
        }
        Update: {
          base_unit_of_measure?: string | null
          blocked?: boolean | null
          description?: string
          description2?: string | null
          gen_prod_posting_group?: string | null
          id?: number
          no?: string
          synced_at?: string | null
          type?: string | null
          unit_price?: number | null
          vat_prod_posting_group?: string | null
        }
        Relationships: []
      }
      bc_payment_terms: {
        Row: {
          code: string
          description: string
          due_date_calculation: string | null
          id: number
          is_active: boolean | null
        }
        ComputedFields: never
        Insert: {
          code: string
          description: string
          due_date_calculation?: string | null
          id?: number
          is_active?: boolean | null
        }
        Update: {
          code?: string
          description?: string
          due_date_calculation?: string | null
          id?: number
          is_active?: boolean | null
        }
        Relationships: []
      }
      bc_vat_business_posting_groups: {
        Row: {
          code: string
          description: string
          id: number
          is_active: boolean | null
        }
        ComputedFields: never
        Insert: {
          code: string
          description: string
          id?: number
          is_active?: boolean | null
        }
        Update: {
          code?: string
          description?: string
          id?: number
          is_active?: boolean | null
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          created_at: string | null
          event_id: string | null
          event_name: string | null
          id: string
          message: NonNullable<Json>
          Sender: Json | null
          sender_name: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          event_id?: string | null
          event_name?: string | null
          id?: string
          message: NonNullable<Json>
          Sender?: Json | null
          sender_name?: string | null
          session_id: string
        }
        Update: {
          created_at?: string | null
          event_id?: string | null
          event_name?: string | null
          id?: string
          message?: NonNullable<Json>
          Sender?: Json | null
          sender_name?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_fee_rules: {
        Row: {
          active: boolean
          applies_to_erp_code: string | null
          calc_type: string
          created_at: string
          customer_id: string
          erp_code: string | null
          fee_type: string
          id: string
          label: string | null
          value: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          applies_to_erp_code?: string | null
          calc_type: string
          created_at?: string
          customer_id: string
          erp_code?: string | null
          fee_type: string
          id?: string
          label?: string | null
          value: number
        }
        Update: {
          active?: boolean
          applies_to_erp_code?: string | null
          calc_type?: string
          created_at?: string
          customer_id?: string
          erp_code?: string | null
          fee_type?: string
          id?: string
          label?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "customer_fee_rules_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          active: boolean
          address: string | null
          bc_customer_no: string | null
          billing_email: string | null
          city: string | null
          contact_name: string | null
          contact_phone: string | null
          country_code: string
          country_name: string | null
          created_at: string
          id: string
          institution_uuid: string
          name: string
          notes: string | null
          oib: string | null
          payment_terms_code: string | null
          postal_code: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string | null
          bc_customer_no?: string | null
          billing_email?: string | null
          city?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          country_code?: string
          country_name?: string | null
          created_at?: string
          id?: string
          institution_uuid?: string
          name: string
          notes?: string | null
          oib?: string | null
          payment_terms_code?: string | null
          postal_code?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          address?: string | null
          bc_customer_no?: string | null
          billing_email?: string | null
          city?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          country_code?: string
          country_name?: string | null
          created_at?: string
          id?: string
          institution_uuid?: string
          name?: string
          notes?: string | null
          oib?: string | null
          payment_terms_code?: string | null
          postal_code?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_payment_terms_code_fkey"
            columns: ["payment_terms_code"]
            isOneToOne: false
            referencedRelation: "payment_terms"
            referencedColumns: ["code"]
          },
        ]
      }
      discount_code_targets: {
        Row: {
          created_at: string
          discount_code_id: string
          event_service_id: string | null
          id: string
          ticket_tier_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_code_id: string
          event_service_id?: string | null
          id?: string
          ticket_tier_id?: string | null
        }
        Update: {
          created_at?: string
          discount_code_id?: string
          event_service_id?: string | null
          id?: string
          ticket_tier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "discount_code_targets_discount_code_id_fkey"
            columns: ["discount_code_id"]
            isOneToOne: false
            referencedRelation: "discount_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_code_targets_event_service_id_fkey"
            columns: ["event_service_id"]
            isOneToOne: false
            referencedRelation: "event_services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_code_targets_ticket_tier_id_fkey"
            columns: ["ticket_tier_id"]
            isOneToOne: false
            referencedRelation: "ticket_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_codes: {
        Row: {
          accommodation_max_nights: number | null
          applies_to_accommodation: boolean
          applies_to_all_services: boolean
          applies_to_all_tickets: boolean
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          discount_type: string
          discount_value: number
          event_id: string
          id: string
          max_uses: number | null
          sales_end: string | null
          sales_start: string | null
          status: string
          times_used: number
        }
        ComputedFields: never
        Insert: {
          accommodation_max_nights?: number | null
          applies_to_accommodation?: boolean
          applies_to_all_services?: boolean
          applies_to_all_tickets?: boolean
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_type: string
          discount_value: number
          event_id: string
          id?: string
          max_uses?: number | null
          sales_end?: string | null
          sales_start?: string | null
          status?: string
          times_used?: number
        }
        Update: {
          accommodation_max_nights?: number | null
          applies_to_accommodation?: boolean
          applies_to_all_services?: boolean
          applies_to_all_tickets?: boolean
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_type?: string
          discount_value?: number
          event_id?: string
          id?: string
          max_uses?: number | null
          sales_end?: string | null
          sales_start?: string | null
          status?: string
          times_used?: number
        }
        Relationships: [
          {
            foreignKeyName: "discount_codes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_codes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      event_memberships: {
        Row: {
          created_at: string | null
          event_id: string | null
          id: string
          role: string | null
          ticket_tier_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          event_id?: string | null
          id?: string
          role?: string | null
          ticket_tier_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          event_id?: string | null
          id?: string
          role?: string | null
          ticket_tier_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_memberships_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_memberships_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_memberships_ticket_tier_id_fkey"
            columns: ["ticket_tier_id"]
            isOneToOne: false
            referencedRelation: "ticket_tiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_organizers: {
        Row: {
          created_at: string
          display_order: number
          event_id: string
          id: string
          institution_id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          event_id: string
          id?: string
          institution_id: string
          role?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          event_id?: string
          id?: string
          institution_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_organizers_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_organizers_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_organizers_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_organizers_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions_public"
            referencedColumns: ["id"]
          },
        ]
      }
      event_services: {
        Row: {
          approval_note: string | null
          approved_at: string | null
          approved_by: string | null
          capacity: number | null
          created_at: string | null
          currency: string | null
          description: string | null
          display_order: number
          erp_code: string | null
          event_code: string | null
          event_id: string | null
          fee_category: string | null
          id: string
          name: string
          price: number
          rejection_reason: string | null
          sales_end: string | null
          sales_start: string | null
          status: string | null
          translations: Json | null
          visibility: string
        }
        ComputedFields: never
        Insert: {
          approval_note?: string | null
          approved_at?: string | null
          approved_by?: string | null
          capacity?: number | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          display_order?: number
          erp_code?: string | null
          event_code?: string | null
          event_id?: string | null
          fee_category?: string | null
          id?: string
          name: string
          price?: number
          rejection_reason?: string | null
          sales_end?: string | null
          sales_start?: string | null
          status?: string | null
          translations?: Json | null
          visibility?: string
        }
        Update: {
          approval_note?: string | null
          approved_at?: string | null
          approved_by?: string | null
          capacity?: number | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          display_order?: number
          erp_code?: string | null
          event_code?: string | null
          event_id?: string | null
          fee_category?: string | null
          id?: string
          name?: string
          price?: number
          rejection_reason?: string | null
          sales_end?: string | null
          sales_start?: string | null
          status?: string | null
          translations?: Json | null
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_services_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_services_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_services_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      event_upload_tokens: {
        Row: {
          created_at: string
          created_by: string
          event_id: string
          expires_at: string
          file_url: string | null
          id: string
          kind: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          event_id: string
          expires_at: string
          file_url?: string | null
          id?: string
          kind: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          event_id?: string
          expires_at?: string
          file_url?: string | null
          id?: string
          kind?: string
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_upload_tokens_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_upload_tokens_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          additional_admins: string[] | null
          attendee_field_defs: Json | null
          bc_customer_posting_group: string | null
          bc_gen_bus_posting_group: string | null
          bc_payment_terms_code: string | null
          bc_position: string | null
          bc_reference: string | null
          bc_vat_bus_posting_group: string | null
          branding_banner_height: number | null
          branding_banner_mobile_url: string | null
          branding_banner_url: string | null
          branding_favicon_url: string | null
          branding_logo_height: number | null
          branding_logo_url: string | null
          branding_primary_color: string | null
          branding_secondary_color: string | null
          branding_text_color: string | null
          cancellation_policy: string | null
          created_at: string | null
          currency: string | null
          custom_consent_text: string | null
          default_lang: string | null
          description: string | null
          early_bird_deadline: string | null
          enabled_channels: string[]
          end_date: string | null
          event_id: string | null
          event_type: string | null
          hide_institution_organizer: boolean
          id: string
          institution_id: string | null
          institution_uuid: string | null
          is_unlisted: boolean
          location_address: string | null
          location_city: string | null
          location_country: string | null
          location_postal_code: string | null
          meeting_url: string | null
          name: string
          notification_sender_email: string | null
          notification_sender_name: string | null
          organizers_info: Json | null
          payment_due_days: number | null
          price: number | null
          program_file_name: string | null
          program_file_url: string | null
          program_text: string | null
          registration_options: NonNullable<Json>
          rejection_reason: string | null
          required_attendee_fields: string[] | null
          review_note: string | null
          review_submitted_at: string | null
          review_submitted_by: string | null
          short_name: string | null
          slug: string
          start_date: string | null
          status: string | null
          stripe_tax_rate_id: string | null
          support_phone: string | null
          supported_languages: string[] | null
          tax_location: string | null
          terms_url: string | null
          ticket_notes: string | null
          translations: Json | null
          vat_rate: number | null
          venue_name: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          additional_admins?: string[] | null
          attendee_field_defs?: Json | null
          bc_customer_posting_group?: string | null
          bc_gen_bus_posting_group?: string | null
          bc_payment_terms_code?: string | null
          bc_position?: string | null
          bc_reference?: string | null
          bc_vat_bus_posting_group?: string | null
          branding_banner_height?: number | null
          branding_banner_mobile_url?: string | null
          branding_banner_url?: string | null
          branding_favicon_url?: string | null
          branding_logo_height?: number | null
          branding_logo_url?: string | null
          branding_primary_color?: string | null
          branding_secondary_color?: string | null
          branding_text_color?: string | null
          cancellation_policy?: string | null
          created_at?: string | null
          currency?: string | null
          custom_consent_text?: string | null
          default_lang?: string | null
          description?: string | null
          early_bird_deadline?: string | null
          enabled_channels?: string[]
          end_date?: string | null
          event_id?: string | null
          event_type?: string | null
          hide_institution_organizer?: boolean
          id?: string
          institution_id?: string | null
          institution_uuid?: string | null
          is_unlisted?: boolean
          location_address?: string | null
          location_city?: string | null
          location_country?: string | null
          location_postal_code?: string | null
          meeting_url?: string | null
          name: string
          notification_sender_email?: string | null
          notification_sender_name?: string | null
          organizers_info?: Json | null
          payment_due_days?: number | null
          price?: number | null
          program_file_name?: string | null
          program_file_url?: string | null
          program_text?: string | null
          registration_options?: NonNullable<Json>
          rejection_reason?: string | null
          required_attendee_fields?: string[] | null
          review_note?: string | null
          review_submitted_at?: string | null
          review_submitted_by?: string | null
          short_name?: string | null
          slug: string
          start_date?: string | null
          status?: string | null
          stripe_tax_rate_id?: string | null
          support_phone?: string | null
          supported_languages?: string[] | null
          tax_location?: string | null
          terms_url?: string | null
          ticket_notes?: string | null
          translations?: Json | null
          vat_rate?: number | null
          venue_name?: string | null
          website_url?: string | null
        }
        Update: {
          additional_admins?: string[] | null
          attendee_field_defs?: Json | null
          bc_customer_posting_group?: string | null
          bc_gen_bus_posting_group?: string | null
          bc_payment_terms_code?: string | null
          bc_position?: string | null
          bc_reference?: string | null
          bc_vat_bus_posting_group?: string | null
          branding_banner_height?: number | null
          branding_banner_mobile_url?: string | null
          branding_banner_url?: string | null
          branding_favicon_url?: string | null
          branding_logo_height?: number | null
          branding_logo_url?: string | null
          branding_primary_color?: string | null
          branding_secondary_color?: string | null
          branding_text_color?: string | null
          cancellation_policy?: string | null
          created_at?: string | null
          currency?: string | null
          custom_consent_text?: string | null
          default_lang?: string | null
          description?: string | null
          early_bird_deadline?: string | null
          enabled_channels?: string[]
          end_date?: string | null
          event_id?: string | null
          event_type?: string | null
          hide_institution_organizer?: boolean
          id?: string
          institution_id?: string | null
          institution_uuid?: string | null
          is_unlisted?: boolean
          location_address?: string | null
          location_city?: string | null
          location_country?: string | null
          location_postal_code?: string | null
          meeting_url?: string | null
          name?: string
          notification_sender_email?: string | null
          notification_sender_name?: string | null
          organizers_info?: Json | null
          payment_due_days?: number | null
          price?: number | null
          program_file_name?: string | null
          program_file_url?: string | null
          program_text?: string | null
          registration_options?: NonNullable<Json>
          rejection_reason?: string | null
          required_attendee_fields?: string[] | null
          review_note?: string | null
          review_submitted_at?: string | null
          review_submitted_by?: string | null
          short_name?: string | null
          slug?: string
          start_date?: string | null
          status?: string | null
          stripe_tax_rate_id?: string | null
          support_phone?: string | null
          supported_languages?: string[] | null
          tax_location?: string | null
          terms_url?: string | null
          ticket_notes?: string | null
          translations?: Json | null
          vat_rate?: number | null
          venue_name?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_bc_customer_posting_group_fkey"
            columns: ["bc_customer_posting_group"]
            isOneToOne: false
            referencedRelation: "bc_customer_posting_groups"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "events_bc_gen_bus_posting_group_fkey"
            columns: ["bc_gen_bus_posting_group"]
            isOneToOne: false
            referencedRelation: "bc_gen_business_posting_groups"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "events_bc_payment_terms_code_fkey"
            columns: ["bc_payment_terms_code"]
            isOneToOne: false
            referencedRelation: "bc_payment_terms"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "events_bc_vat_bus_posting_group_fkey"
            columns: ["bc_vat_bus_posting_group"]
            isOneToOne: false
            referencedRelation: "bc_vat_business_posting_groups"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "events_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_institution_uuid_fkey"
            columns: ["institution_uuid"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_institution_uuid_fkey"
            columns: ["institution_uuid"]
            isOneToOne: false
            referencedRelation: "institutions_public"
            referencedColumns: ["id"]
          },
        ]
      }
      exhibitors: {
        Row: {
          company_name: string
          event_id: string | null
          id: string
          tier: string | null
        }
        ComputedFields: never
        Insert: {
          company_name: string
          event_id?: string | null
          id?: string
          tier?: string | null
        }
        Update: {
          company_name?: string
          event_id?: string | null
          id?: string
          tier?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exhibitors_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exhibitors_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_erp_map: {
        Row: {
          fee_erp_code: string
          note: string | null
          ticket_erp_code: string
        }
        ComputedFields: never
        Insert: {
          fee_erp_code: string
          note?: string | null
          ticket_erp_code: string
        }
        Update: {
          fee_erp_code?: string
          note?: string | null
          ticket_erp_code?: string
        }
        Relationships: []
      }
      gdpr_documents: {
        Row: {
          category: string
          counterparty: string | null
          created_at: string
          created_by: string | null
          effective_date: string | null
          external_url: string | null
          id: string
          is_current: boolean
          notes: string | null
          review_due: string | null
          storage_path: string | null
          title: string
          version: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          counterparty?: string | null
          created_at?: string
          created_by?: string | null
          effective_date?: string | null
          external_url?: string | null
          id?: string
          is_current?: boolean
          notes?: string | null
          review_due?: string | null
          storage_path?: string | null
          title: string
          version?: string | null
        }
        Update: {
          category?: string
          counterparty?: string | null
          created_at?: string
          created_by?: string | null
          effective_date?: string | null
          external_url?: string | null
          id?: string
          is_current?: boolean
          notes?: string | null
          review_due?: string | null
          storage_path?: string | null
          title?: string
          version?: string | null
        }
        Relationships: []
      }
      gdpr_incidents: {
        Row: {
          azop_notified_at: string | null
          controller_decision: string | null
          controller_notified_at: string | null
          created_at: string
          data_categories: string | null
          data_subjects_notified_at: string | null
          description: string
          detected_at: string
          evidence_of_misuse: string | null
          exposure_end: string | null
          exposure_start: string | null
          id: string
          records_affected: string | null
          remediated_at: string | null
          remediation: string | null
          risk_assessment: string | null
          title: string
          updated_at: string
          who_could_access: string | null
        }
        ComputedFields: never
        Insert: {
          azop_notified_at?: string | null
          controller_decision?: string | null
          controller_notified_at?: string | null
          created_at?: string
          data_categories?: string | null
          data_subjects_notified_at?: string | null
          description: string
          detected_at: string
          evidence_of_misuse?: string | null
          exposure_end?: string | null
          exposure_start?: string | null
          id: string
          records_affected?: string | null
          remediated_at?: string | null
          remediation?: string | null
          risk_assessment?: string | null
          title: string
          updated_at?: string
          who_could_access?: string | null
        }
        Update: {
          azop_notified_at?: string | null
          controller_decision?: string | null
          controller_notified_at?: string | null
          created_at?: string
          data_categories?: string | null
          data_subjects_notified_at?: string | null
          description?: string
          detected_at?: string
          evidence_of_misuse?: string | null
          exposure_end?: string | null
          exposure_start?: string | null
          id?: string
          records_affected?: string | null
          remediated_at?: string | null
          remediation?: string | null
          risk_assessment?: string | null
          title?: string
          updated_at?: string
          who_could_access?: string | null
        }
        Relationships: []
      }
      gdpr_subprocessors: {
        Row: {
          data_location: string | null
          dpa_document_id: string | null
          name: string
          role: string
          status: string
          transfer_mechanism: string | null
          verification_source: string | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          data_location?: string | null
          dpa_document_id?: string | null
          name: string
          role: string
          status?: string
          transfer_mechanism?: string | null
          verification_source?: string | null
          verified_at?: string | null
        }
        Update: {
          data_location?: string | null
          dpa_document_id?: string | null
          name?: string
          role?: string
          status?: string
          transfer_mechanism?: string | null
          verification_source?: string | null
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gdpr_subprocessors_dpa_document_id_fkey"
            columns: ["dpa_document_id"]
            isOneToOne: false
            referencedRelation: "gdpr_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      institutions: {
        Row: {
          address: string
          bc_enabled: boolean
          bc_generic_customer_id: string | null
          bc_payment_method_bank: string | null
          bc_payment_method_card: string | null
          billing_email: string | null
          city: string | null
          country: string | null
          created_at: string | null
          facebook_url: string | null
          id: string | null
          instagram_url: string | null
          invoice_email: string | null
          linkedin_url: string | null
          name: string
          oib: string
          phone: string | null
          postal_code: string | null
          stripe_connect_id: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          bc_enabled?: boolean
          bc_generic_customer_id?: string | null
          bc_payment_method_bank?: string | null
          bc_payment_method_card?: string | null
          billing_email?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          facebook_url?: string | null
          id?: string | null
          instagram_url?: string | null
          invoice_email?: string | null
          linkedin_url?: string | null
          name: string
          oib: string
          phone?: string | null
          postal_code?: string | null
          stripe_connect_id?: string | null
          website?: string | null
        }
        Update: {
          address?: string
          bc_enabled?: boolean
          bc_generic_customer_id?: string | null
          bc_payment_method_bank?: string | null
          bc_payment_method_card?: string | null
          billing_email?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          facebook_url?: string | null
          id?: string | null
          instagram_url?: string | null
          invoice_email?: string | null
          linkedin_url?: string | null
          name?: string
          oib?: string
          phone?: string | null
          postal_code?: string | null
          stripe_connect_id?: string | null
          website?: string | null
        }
        Relationships: []
      }
      known_companies: {
        Row: {
          address: string | null
          billing_email: string | null
          city: string | null
          country_code: string | null
          country_name: string | null
          created_at: string
          id: string
          institution_uuid: string
          name: string
          oib: string
          postal_code: string | null
          source: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          billing_email?: string | null
          city?: string | null
          country_code?: string | null
          country_name?: string | null
          created_at?: string
          id?: string
          institution_uuid: string
          name: string
          oib: string
          postal_code?: string | null
          source?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          billing_email?: string | null
          city?: string | null
          country_code?: string | null
          country_name?: string | null
          created_at?: string
          id?: string
          institution_uuid?: string
          name?: string
          oib?: string
          postal_code?: string | null
          source?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "known_companies_institution_uuid_fkey"
            columns: ["institution_uuid"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "known_companies_institution_uuid_fkey"
            columns: ["institution_uuid"]
            isOneToOne: false
            referencedRelation: "institutions_public"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          attendee_id: string | null
          exhibitor_id: string | null
          id: string
          notes: string | null
          scanned_at: string | null
        }
        ComputedFields: never
        Insert: {
          attendee_id?: string | null
          exhibitor_id?: string | null
          id?: string
          notes?: string | null
          scanned_at?: string | null
        }
        Update: {
          attendee_id?: string | null
          exhibitor_id?: string | null
          id?: string
          notes?: string | null
          scanned_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendee_invoice_summary"
            referencedColumns: ["attendee_id"]
          },
          {
            foreignKeyName: "leads_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_exhibitor_id_fkey"
            columns: ["exhibitor_id"]
            isOneToOne: false
            referencedRelation: "exhibitors"
            referencedColumns: ["id"]
          },
        ]
      }
      mcp_tool_calls: {
        Row: {
          args: Json | null
          client_id: string | null
          created_at: string
          duration_ms: number | null
          error: string | null
          id: number
          institution_uuid: string | null
          new_value: Json | null
          ok: boolean | null
          old_value: Json | null
          role: string | null
          tool: string
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          args?: Json | null
          client_id?: string | null
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          id?: never
          institution_uuid?: string | null
          new_value?: Json | null
          ok?: boolean | null
          old_value?: Json | null
          role?: string | null
          tool: string
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          args?: Json | null
          client_id?: string | null
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          id?: never
          institution_uuid?: string | null
          new_value?: Json | null
          ok?: boolean | null
          old_value?: Json | null
          role?: string | null
          tool?: string
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      order_item_cancellations: {
        Row: {
          attendee_id: string | null
          cancelled_by: string | null
          cancelled_by_email: string | null
          created_at: string
          description: string | null
          id: string
          institution_uuid: string | null
          item_type: string | null
          order_id: string | null
          order_item_id: string
          reason: string | null
          service_id: string | null
          snapshot: NonNullable<Json>
          total_price: number | null
          unit_price: number | null
          vat_amount: number | null
        }
        ComputedFields: never
        Insert: {
          attendee_id?: string | null
          cancelled_by?: string | null
          cancelled_by_email?: string | null
          created_at?: string
          description?: string | null
          id?: string
          institution_uuid?: string | null
          item_type?: string | null
          order_id?: string | null
          order_item_id: string
          reason?: string | null
          service_id?: string | null
          snapshot: NonNullable<Json>
          total_price?: number | null
          unit_price?: number | null
          vat_amount?: number | null
        }
        Update: {
          attendee_id?: string | null
          cancelled_by?: string | null
          cancelled_by_email?: string | null
          created_at?: string
          description?: string | null
          id?: string
          institution_uuid?: string | null
          item_type?: string | null
          order_id?: string | null
          order_item_id?: string
          reason?: string | null
          service_id?: string | null
          snapshot?: NonNullable<Json>
          total_price?: number | null
          unit_price?: number | null
          vat_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_item_cancellations_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendee_invoice_summary"
            referencedColumns: ["attendee_id"]
          },
          {
            foreignKeyName: "order_item_cancellations_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_item_cancellations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          attendee_id: string | null
          description: string
          discount_amount: number
          discount_code_id: string | null
          erp_code: string | null
          fee_for_item_id: string | null
          fee_rule_id: string | null
          id: string
          item_type: string | null
          order_id: string | null
          price_at_purchase: number | null
          quantity: number | null
          service_id: string | null
          ticket_type_id: string | null
          total_price: number
          unit_price: number
          vat_amount: number
        }
        ComputedFields: never
        Insert: {
          attendee_id?: string | null
          description: string
          discount_amount?: number
          discount_code_id?: string | null
          erp_code?: string | null
          fee_for_item_id?: string | null
          fee_rule_id?: string | null
          id?: string
          item_type?: string | null
          order_id?: string | null
          price_at_purchase?: number | null
          quantity?: number | null
          service_id?: string | null
          ticket_type_id?: string | null
          total_price: number
          unit_price: number
          vat_amount: number
        }
        Update: {
          attendee_id?: string | null
          description?: string
          discount_amount?: number
          discount_code_id?: string | null
          erp_code?: string | null
          fee_for_item_id?: string | null
          fee_rule_id?: string | null
          id?: string
          item_type?: string | null
          order_id?: string | null
          price_at_purchase?: number | null
          quantity?: number | null
          service_id?: string | null
          ticket_type_id?: string | null
          total_price?: number
          unit_price?: number
          vat_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_order_items_tiers"
            columns: ["ticket_type_id"]
            isOneToOne: false
            referencedRelation: "ticket_tiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendee_invoice_summary"
            referencedColumns: ["attendee_id"]
          },
          {
            foreignKeyName: "order_items_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_discount_code_id_fkey"
            columns: ["discount_code_id"]
            isOneToOne: false
            referencedRelation: "discount_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "event_services"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          attendee_id: string | null
          bc_customer_no: string | null
          bc_invoice_id: string | null
          bc_invoice_number: string | null
          bc_quote_created_at: string | null
          bc_quote_number: string | null
          bc_quote_number_history: NonNullable<Json>
          bc_quote_requested_at: string | null
          bc_quote_revision: number
          bc_quote_send_mode: string
          bc_quote_sent_at: string | null
          bc_quote_sent_number: string | null
          bc_quote_sent_revision: number | null
          bc_quote_source: string | null
          bc_quote_total: number | null
          bc_quote_verified_at: string | null
          bc_quote_verify_message: string | null
          bc_quote_verify_payload: Json | null
          bc_quote_verify_status: string | null
          billing_email: string | null
          card_brand: string | null
          card_country: string | null
          card_funding: string | null
          card_last4: string | null
          card_wallet: string | null
          company_name: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string | null
          credit_note_issued_at: string | null
          credit_note_number: string | null
          customer_id: string | null
          customer_posting_group: string | null
          due_date: string | null
          event_id: string | null
          fiscal_invoice_number: string | null
          fiscal_invoice_number_history: NonNullable<Json>
          gdpr_consent_at: string | null
          gdpr_consent_given: boolean | null
          gen_bus_posting_group: string | null
          id: string
          is_group_order: boolean | null
          lang: string
          notification_cc_email: string | null
          notify_ticket: boolean
          order_number: number
          paid_at: string | null
          payer_address: string | null
          payer_changed_at: string | null
          payer_city: string | null
          payer_country_code: string | null
          payer_country_name: string | null
          payer_name: string
          payer_oib: string | null
          payer_postal_code: string | null
          payer_type: Database["public"]["Enums"]["payer_type"]
          payment_method: string | null
          payment_terms_code: string | null
          pdf_url: string | null
          po_number: string | null
          profile_id: string | null
          source: string | null
          status: Database["public"]["Enums"]["payment_status"] | null
          stripe_session_expires_at: string | null
          stripe_session_id: string | null
          terms_accepted: boolean | null
          terms_accepted_at: string | null
          terms_ip: string | null
          total_amount: number | null
          vat_bus_posting_group: string | null
        }
        ComputedFields: never
        Insert: {
          attendee_id?: string | null
          bc_customer_no?: string | null
          bc_invoice_id?: string | null
          bc_invoice_number?: string | null
          bc_quote_created_at?: string | null
          bc_quote_number?: string | null
          bc_quote_number_history?: NonNullable<Json>
          bc_quote_requested_at?: string | null
          bc_quote_revision?: number
          bc_quote_send_mode?: string
          bc_quote_sent_at?: string | null
          bc_quote_sent_number?: string | null
          bc_quote_sent_revision?: number | null
          bc_quote_source?: string | null
          bc_quote_total?: number | null
          bc_quote_verified_at?: string | null
          bc_quote_verify_message?: string | null
          bc_quote_verify_payload?: Json | null
          bc_quote_verify_status?: string | null
          billing_email?: string | null
          card_brand?: string | null
          card_country?: string | null
          card_funding?: string | null
          card_last4?: string | null
          card_wallet?: string | null
          company_name?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string | null
          credit_note_issued_at?: string | null
          credit_note_number?: string | null
          customer_id?: string | null
          customer_posting_group?: string | null
          due_date?: string | null
          event_id?: string | null
          fiscal_invoice_number?: string | null
          fiscal_invoice_number_history?: NonNullable<Json>
          gdpr_consent_at?: string | null
          gdpr_consent_given?: boolean | null
          gen_bus_posting_group?: string | null
          id?: string
          is_group_order?: boolean | null
          lang?: string
          notification_cc_email?: string | null
          notify_ticket?: boolean
          order_number?: number
          paid_at?: string | null
          payer_address?: string | null
          payer_changed_at?: string | null
          payer_city?: string | null
          payer_country_code?: string | null
          payer_country_name?: string | null
          payer_name: string
          payer_oib?: string | null
          payer_postal_code?: string | null
          payer_type: Database["public"]["Enums"]["payer_type"]
          payment_method?: string | null
          payment_terms_code?: string | null
          pdf_url?: string | null
          po_number?: string | null
          profile_id?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["payment_status"] | null
          stripe_session_expires_at?: string | null
          stripe_session_id?: string | null
          terms_accepted?: boolean | null
          terms_accepted_at?: string | null
          terms_ip?: string | null
          total_amount?: number | null
          vat_bus_posting_group?: string | null
        }
        Update: {
          attendee_id?: string | null
          bc_customer_no?: string | null
          bc_invoice_id?: string | null
          bc_invoice_number?: string | null
          bc_quote_created_at?: string | null
          bc_quote_number?: string | null
          bc_quote_number_history?: NonNullable<Json>
          bc_quote_requested_at?: string | null
          bc_quote_revision?: number
          bc_quote_send_mode?: string
          bc_quote_sent_at?: string | null
          bc_quote_sent_number?: string | null
          bc_quote_sent_revision?: number | null
          bc_quote_source?: string | null
          bc_quote_total?: number | null
          bc_quote_verified_at?: string | null
          bc_quote_verify_message?: string | null
          bc_quote_verify_payload?: Json | null
          bc_quote_verify_status?: string | null
          billing_email?: string | null
          card_brand?: string | null
          card_country?: string | null
          card_funding?: string | null
          card_last4?: string | null
          card_wallet?: string | null
          company_name?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string | null
          credit_note_issued_at?: string | null
          credit_note_number?: string | null
          customer_id?: string | null
          customer_posting_group?: string | null
          due_date?: string | null
          event_id?: string | null
          fiscal_invoice_number?: string | null
          fiscal_invoice_number_history?: NonNullable<Json>
          gdpr_consent_at?: string | null
          gdpr_consent_given?: boolean | null
          gen_bus_posting_group?: string | null
          id?: string
          is_group_order?: boolean | null
          lang?: string
          notification_cc_email?: string | null
          notify_ticket?: boolean
          order_number?: number
          paid_at?: string | null
          payer_address?: string | null
          payer_changed_at?: string | null
          payer_city?: string | null
          payer_country_code?: string | null
          payer_country_name?: string | null
          payer_name?: string
          payer_oib?: string | null
          payer_postal_code?: string | null
          payer_type?: Database["public"]["Enums"]["payer_type"]
          payment_method?: string | null
          payment_terms_code?: string | null
          pdf_url?: string | null
          po_number?: string | null
          profile_id?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["payment_status"] | null
          stripe_session_expires_at?: string | null
          stripe_session_id?: string | null
          terms_accepted?: boolean | null
          terms_accepted_at?: string | null
          terms_ip?: string | null
          total_amount?: number | null
          vat_bus_posting_group?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendee_invoice_summary"
            referencedColumns: ["attendee_id"]
          },
          {
            foreignKeyName: "orders_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_method_mappings: {
        Row: {
          bc_code: string
          created_at: string
          description: string | null
          id: number
          internal_code: string | null
          is_active: boolean | null
          stripe_brand: string
        }
        ComputedFields: never
        Insert: {
          bc_code: string
          created_at?: string
          description?: string | null
          id?: number
          internal_code?: string | null
          is_active?: boolean | null
          stripe_brand: string
        }
        Update: {
          bc_code?: string
          created_at?: string
          description?: string | null
          id?: number
          internal_code?: string | null
          is_active?: boolean | null
          stripe_brand?: string
        }
        Relationships: []
      }
      payment_terms: {
        Row: {
          active: boolean
          code: string
          created_at: string
          description: string | null
          due_formula: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          description?: string | null
          due_formula: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          description?: string | null
          due_formula?: string
        }
        Relationships: []
      }
      pricing_leads: {
        Row: {
          company: string | null
          congress_name: string | null
          created_at: string | null
          duration: string | null
          email: string
          estimated_fee: string | null
          event_scale: string | null
          expected_participants: string | null
          first_name: string
          funding_source: string | null
          has_registration_fees: boolean | null
          id: string
          last_name: string
          services_needed: string[] | null
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          congress_name?: string | null
          created_at?: string | null
          duration?: string | null
          email: string
          estimated_fee?: string | null
          event_scale?: string | null
          expected_participants?: string | null
          first_name: string
          funding_source?: string | null
          has_registration_fees?: boolean | null
          id?: string
          last_name: string
          services_needed?: string[] | null
        }
        Update: {
          company?: string | null
          congress_name?: string | null
          created_at?: string | null
          duration?: string | null
          email?: string
          estimated_fee?: string | null
          event_scale?: string | null
          expected_participants?: string | null
          first_name?: string
          funding_source?: string | null
          has_registration_fees?: boolean | null
          id?: string
          last_name?: string
          services_needed?: string[] | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          billing_email: string | null
          city: string | null
          company_name: string | null
          company_oib: string | null
          country_code: string | null
          country_name: string | null
          created_at: string | null
          date_of_birth: string | null
          email: string | null
          first_name: string | null
          gender: string | null
          id: string
          institution: string | null
          institution_id: string | null
          institution_uuid: string | null
          last_name: string | null
          oib: string | null
          phone: string | null
          postal_code: string | null
          role: string | null
          telegram_id: string | null
          whatsapp_id: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          billing_email?: string | null
          city?: string | null
          company_name?: string | null
          company_oib?: string | null
          country_code?: string | null
          country_name?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          first_name?: string | null
          gender?: string | null
          id?: string
          institution?: string | null
          institution_id?: string | null
          institution_uuid?: string | null
          last_name?: string | null
          oib?: string | null
          phone?: string | null
          postal_code?: string | null
          role?: string | null
          telegram_id?: string | null
          whatsapp_id?: string | null
        }
        Update: {
          address?: string | null
          billing_email?: string | null
          city?: string | null
          company_name?: string | null
          company_oib?: string | null
          country_code?: string | null
          country_name?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          first_name?: string | null
          gender?: string | null
          id?: string
          institution?: string | null
          institution_id?: string | null
          institution_uuid?: string | null
          last_name?: string | null
          oib?: string | null
          phone?: string | null
          postal_code?: string | null
          role?: string | null
          telegram_id?: string | null
          whatsapp_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_institution_uuid_fkey"
            columns: ["institution_uuid"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_institution_uuid_fkey"
            columns: ["institution_uuid"]
            isOneToOne: false
            referencedRelation: "institutions_public"
            referencedColumns: ["id"]
          },
        ]
      }
      program_sessions: {
        Row: {
          ends_at: string | null
          event_id: string
          id: string
          room: string | null
          starts_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          ends_at?: string | null
          event_id: string
          id?: string
          room?: string | null
          starts_at?: string | null
          title: string
        }
        Update: {
          ends_at?: string | null
          event_id?: string
          id?: string
          room?: string | null
          starts_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_sessions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_sessions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      program_settings: {
        Row: {
          abstract_max_chars: number
          abstracts_deadline: string | null
          abstracts_open: boolean
          event_id: string
          uploads_deadline: string | null
        }
        ComputedFields: never
        Insert: {
          abstract_max_chars?: number
          abstracts_deadline?: string | null
          abstracts_open?: boolean
          event_id: string
          uploads_deadline?: string | null
        }
        Update: {
          abstract_max_chars?: number
          abstracts_deadline?: string | null
          abstracts_open?: boolean
          event_id?: string
          uploads_deadline?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "program_settings_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_settings_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      program_talks: {
        Row: {
          abstract_id: string | null
          event_id: string
          file_name: string | null
          file_path: string | null
          file_size: number | null
          id: string
          session_id: string | null
          speaker_email: string | null
          speaker_name: string
          starts_at: string | null
          title: string
          upload_token: string
          uploaded_at: string | null
        }
        ComputedFields: never
        Insert: {
          abstract_id?: string | null
          event_id: string
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          id?: string
          session_id?: string | null
          speaker_email?: string | null
          speaker_name: string
          starts_at?: string | null
          title: string
          upload_token?: string
          uploaded_at?: string | null
        }
        Update: {
          abstract_id?: string | null
          event_id?: string
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          id?: string
          session_id?: string | null
          speaker_email?: string | null
          speaker_name?: string
          starts_at?: string | null
          title?: string
          upload_token?: string
          uploaded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "program_talks_abstract_id_event_id_fkey"
            columns: ["abstract_id", "event_id"]
            isOneToOne: false
            referencedRelation: "abstracts"
            referencedColumns: ["id", "event_id"]
          },
          {
            foreignKeyName: "program_talks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_talks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_talks_session_id_event_id_fkey"
            columns: ["session_id", "event_id"]
            isOneToOne: false
            referencedRelation: "program_sessions"
            referencedColumns: ["id", "event_id"]
          },
        ]
      }
      refunds: {
        Row: {
          amount: number
          attendee_id: string | null
          created_at: string
          credit_note_issued_at: string | null
          credit_note_number: string | null
          id: string
          institution_uuid: string
          order_id: string
          order_item_id: string
          reason: string | null
          refunded_by: string | null
          stripe_refund_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          attendee_id?: string | null
          created_at?: string
          credit_note_issued_at?: string | null
          credit_note_number?: string | null
          id?: string
          institution_uuid: string
          order_id: string
          order_item_id: string
          reason?: string | null
          refunded_by?: string | null
          stripe_refund_id?: string | null
        }
        Update: {
          amount?: number
          attendee_id?: string | null
          created_at?: string
          credit_note_issued_at?: string | null
          credit_note_number?: string | null
          id?: string
          institution_uuid?: string
          order_id?: string
          order_item_id?: string
          reason?: string | null
          refunded_by?: string | null
          stripe_refund_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "refunds_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendee_invoice_summary"
            referencedColumns: ["attendee_id"]
          },
          {
            foreignKeyName: "refunds_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: true
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      retention_audit_log: {
        Row: {
          attendees_anonymized: number
          chat_deleted: number
          executed_at: string
          id: string
          profiles_anonymized: number
          voice_sessions_deleted: number
          wa_sessions_deleted: number
        }
        ComputedFields: never
        Insert: {
          attendees_anonymized?: number
          chat_deleted?: number
          executed_at?: string
          id?: string
          profiles_anonymized?: number
          voice_sessions_deleted?: number
          wa_sessions_deleted?: number
        }
        Update: {
          attendees_anonymized?: number
          chat_deleted?: number
          executed_at?: string
          id?: string
          profiles_anonymized?: number
          voice_sessions_deleted?: number
          wa_sessions_deleted?: number
        }
        Relationships: []
      }
      salespersons: {
        Row: {
          bc_code: string
          created_at: string | null
          email: string | null
          id: number
          is_active: boolean | null
          name: string
        }
        ComputedFields: never
        Insert: {
          bc_code: string
          created_at?: string | null
          email?: string | null
          id?: number
          is_active?: boolean | null
          name: string
        }
        Update: {
          bc_code?: string
          created_at?: string | null
          email?: string | null
          id?: number
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      scanner_tokens: {
        Row: {
          created_at: string
          event_id: string | null
          expires_at: string | null
          id: string
          is_active: boolean
          label: string | null
          last_used_at: string | null
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          label?: string | null
          last_used_at?: string | null
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          created_at?: string
          event_id?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          label?: string | null
          last_used_at?: string | null
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "scanner_tokens_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scanner_tokens_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      security_audit_log: {
        Row: {
          actor_email: string | null
          actor_uid: string | null
          created_at: string | null
          details: string | null
          event_type: string
          id: string
          ip_address: string | null
          new_value: Json | null
          old_value: Json | null
          severity: string
          target_id: string | null
          target_table: string | null
        }
        ComputedFields: never
        Insert: {
          actor_email?: string | null
          actor_uid?: string | null
          created_at?: string | null
          details?: string | null
          event_type: string
          id?: string
          ip_address?: string | null
          new_value?: Json | null
          old_value?: Json | null
          severity?: string
          target_id?: string | null
          target_table?: string | null
        }
        Update: {
          actor_email?: string | null
          actor_uid?: string | null
          created_at?: string | null
          details?: string | null
          event_type?: string
          id?: string
          ip_address?: string | null
          new_value?: Json | null
          old_value?: Json | null
          severity?: string
          target_id?: string | null
          target_table?: string | null
        }
        Relationships: []
      }
      sessions: {
        Row: {
          end_time: string | null
          event_id: string | null
          id: string
          location: string | null
          speaker_names: string | null
          start_time: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          end_time?: string | null
          event_id?: string | null
          id?: string
          location?: string | null
          speaker_names?: string | null
          start_time?: string | null
          title: string
        }
        Update: {
          end_time?: string | null
          event_id?: string | null
          id?: string
          location?: string | null
          speaker_names?: string | null
          start_time?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_processed_events: {
        Row: {
          event_id: string
          event_type: string | null
          order_id: string | null
          payload_summary: Json | null
          processed_at: string
          stripe_session_id: string | null
        }
        ComputedFields: never
        Insert: {
          event_id: string
          event_type?: string | null
          order_id?: string | null
          payload_summary?: Json | null
          processed_at?: string
          stripe_session_id?: string | null
        }
        Update: {
          event_id?: string
          event_type?: string | null
          order_id?: string | null
          payload_summary?: Json | null
          processed_at?: string
          stripe_session_id?: string | null
        }
        Relationships: []
      }
      ticket_tiers: {
        Row: {
          approval_note: string | null
          approved_at: string | null
          approved_by: string | null
          capacity: number | null
          created_at: string | null
          description: string | null
          display_order: number
          erp_code: string | null
          event_id: string | null
          id: string
          is_featured: boolean
          name: string
          price: number
          rejection_reason: string | null
          requires_tier_id: string | null
          sales_end: string | null
          sales_start: string | null
          short_name: string | null
          show_sales_end: boolean
          status: string | null
          translations: Json | null
        }
        ComputedFields: never
        Insert: {
          approval_note?: string | null
          approved_at?: string | null
          approved_by?: string | null
          capacity?: number | null
          created_at?: string | null
          description?: string | null
          display_order?: number
          erp_code?: string | null
          event_id?: string | null
          id?: string
          is_featured?: boolean
          name: string
          price?: number
          rejection_reason?: string | null
          requires_tier_id?: string | null
          sales_end?: string | null
          sales_start?: string | null
          short_name?: string | null
          show_sales_end?: boolean
          status?: string | null
          translations?: Json | null
        }
        Update: {
          approval_note?: string | null
          approved_at?: string | null
          approved_by?: string | null
          capacity?: number | null
          created_at?: string | null
          description?: string | null
          display_order?: number
          erp_code?: string | null
          event_id?: string | null
          id?: string
          is_featured?: boolean
          name?: string
          price?: number
          rejection_reason?: string | null
          requires_tier_id?: string | null
          sales_end?: string | null
          sales_start?: string | null
          short_name?: string | null
          show_sales_end?: boolean
          status?: string | null
          translations?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "ticket_tiers_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_tiers_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_tiers_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_tiers_requires_tier_id_fkey"
            columns: ["requires_tier_id"]
            isOneToOne: false
            referencedRelation: "ticket_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_access_requests: {
        Row: {
          created_at: string
          created_user_id: string | null
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          email: string
          first_name: string
          id: string
          institution_id: string
          last_name: string
          note: string | null
          requested_by: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_user_id?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          email: string
          first_name: string
          id?: string
          institution_id: string
          last_name: string
          note?: string | null
          requested_by: string
          status?: string
        }
        Update: {
          created_at?: string
          created_user_id?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          email?: string
          first_name?: string
          id?: string
          institution_id?: string
          last_name?: string
          note?: string | null
          requested_by?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_access_requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_access_requests_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_access_requests_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_access_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      verified_email_grants: {
        Row: {
          email: string
          granted_at: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email: string
          granted_at?: string
          reason: string
          user_id: string
        }
        Update: {
          email?: string
          granted_at?: string
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      voice_session: {
        Row: {
          billing_email: string | null
          call_duration_seconds: number | null
          cart_attendees: Json | null
          cart_services: Json | null
          code_attempts: number
          company_name: string | null
          company_oib: string | null
          created_at: string | null
          discount_code: string | null
          email: string | null
          ended_at: string | null
          event_id: string | null
          event_name: string | null
          event_slug: string | null
          first_name: string | null
          gdpr_consent_at: string | null
          gdpr_consent_given: boolean | null
          gdpr_disclosure_version: string | null
          id: string
          institution: string | null
          lang: string | null
          last_name: string | null
          oib: string | null
          order_id: string | null
          outcome: string | null
          payer_type: string | null
          payment_method: string | null
          payment_url: string | null
          profile_id: string | null
          retell_call_id: string | null
          specialty: string | null
          status: string | null
          submit_error: string | null
          submit_locked_at: string | null
          ticket_tier_id: string | null
          ticket_tier_name: string | null
          ui_request: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          billing_email?: string | null
          call_duration_seconds?: number | null
          cart_attendees?: Json | null
          cart_services?: Json | null
          code_attempts?: number
          company_name?: string | null
          company_oib?: string | null
          created_at?: string | null
          discount_code?: string | null
          email?: string | null
          ended_at?: string | null
          event_id?: string | null
          event_name?: string | null
          event_slug?: string | null
          first_name?: string | null
          gdpr_consent_at?: string | null
          gdpr_consent_given?: boolean | null
          gdpr_disclosure_version?: string | null
          id?: string
          institution?: string | null
          lang?: string | null
          last_name?: string | null
          oib?: string | null
          order_id?: string | null
          outcome?: string | null
          payer_type?: string | null
          payment_method?: string | null
          payment_url?: string | null
          profile_id?: string | null
          retell_call_id?: string | null
          specialty?: string | null
          status?: string | null
          submit_error?: string | null
          submit_locked_at?: string | null
          ticket_tier_id?: string | null
          ticket_tier_name?: string | null
          ui_request?: Json | null
          updated_at?: string | null
        }
        Update: {
          billing_email?: string | null
          call_duration_seconds?: number | null
          cart_attendees?: Json | null
          cart_services?: Json | null
          code_attempts?: number
          company_name?: string | null
          company_oib?: string | null
          created_at?: string | null
          discount_code?: string | null
          email?: string | null
          ended_at?: string | null
          event_id?: string | null
          event_name?: string | null
          event_slug?: string | null
          first_name?: string | null
          gdpr_consent_at?: string | null
          gdpr_consent_given?: boolean | null
          gdpr_disclosure_version?: string | null
          id?: string
          institution?: string | null
          lang?: string | null
          last_name?: string | null
          oib?: string | null
          order_id?: string | null
          outcome?: string | null
          payer_type?: string | null
          payment_method?: string | null
          payment_url?: string | null
          profile_id?: string | null
          retell_call_id?: string | null
          specialty?: string | null
          status?: string | null
          submit_error?: string | null
          submit_locked_at?: string | null
          ticket_tier_id?: string | null
          ticket_tier_name?: string | null
          ui_request?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "voice_session_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_session_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_session_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_session_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_session_ticket_tier_id_fkey"
            columns: ["ticket_tier_id"]
            isOneToOne: false
            referencedRelation: "ticket_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_processed_messages: {
        Row: {
          event_slug: string | null
          processed_at: string
          wa_id: string | null
          wa_message_id: string
        }
        ComputedFields: never
        Insert: {
          event_slug?: string | null
          processed_at?: string
          wa_id?: string | null
          wa_message_id: string
        }
        Update: {
          event_slug?: string | null
          processed_at?: string
          wa_id?: string | null
          wa_message_id?: string
        }
        Relationships: []
      }
      whatsapp_consents: {
        Row: {
          channel: string
          consent_message: string | null
          consent_text: string
          consent_version: string
          consented_at: string
          created_at: string
          event_id: string | null
          event_slug: string | null
          id: string
          ip_address: string | null
          privacy_policy_url: string
          user_agent: string | null
          wa_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          consent_message?: string | null
          consent_text: string
          consent_version: string
          consented_at?: string
          created_at?: string
          event_id?: string | null
          event_slug?: string | null
          id?: string
          ip_address?: string | null
          privacy_policy_url: string
          user_agent?: string | null
          wa_id: string
        }
        Update: {
          channel?: string
          consent_message?: string | null
          consent_text?: string
          consent_version?: string
          consented_at?: string
          created_at?: string
          event_id?: string | null
          event_slug?: string | null
          id?: string
          ip_address?: string | null
          privacy_policy_url?: string
          user_agent?: string | null
          wa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_consents_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_consents_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_session: {
        Row: {
          attendees_collected: number | null
          attendees_json: string | null
          billing_email: string | null
          cart_items: string | null
          cart_services: string | null
          cart_services_confirmed: boolean | null
          company_address: string | null
          company_name: string | null
          company_oib: string | null
          consent_given: boolean | null
          consent_given_at: string | null
          consent_version: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          conversation_mode: string | null
          created_at: string | null
          discount_code: string | null
          draft_order_id: string | null
          email: string | null
          event_id: string | null
          event_name: string | null
          event_slug: string | null
          first_name: string | null
          institution_field: string | null
          lang: string | null
          language: string | null
          last_ai_message: string | null
          last_human_message: string | null
          last_intent: string | null
          last_message_at: string | null
          last_message_id: string | null
          last_name: string | null
          last_user_message: string | null
          next_action: string | null
          oib: string | null
          participants_count: number | null
          payer_city: string | null
          payer_country_code: string | null
          payer_country_name: string | null
          payer_postal_code: string | null
          payer_type: string | null
          payment_method: string | null
          po_number: string | null
          registration_type: string | null
          specialty: string | null
          step: string | null
          submit_locked_at: string | null
          updated_at: string | null
          wa_id: string
        }
        ComputedFields: never
        Insert: {
          attendees_collected?: number | null
          attendees_json?: string | null
          billing_email?: string | null
          cart_items?: string | null
          cart_services?: string | null
          cart_services_confirmed?: boolean | null
          company_address?: string | null
          company_name?: string | null
          company_oib?: string | null
          consent_given?: boolean | null
          consent_given_at?: string | null
          consent_version?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          conversation_mode?: string | null
          created_at?: string | null
          discount_code?: string | null
          draft_order_id?: string | null
          email?: string | null
          event_id?: string | null
          event_name?: string | null
          event_slug?: string | null
          first_name?: string | null
          institution_field?: string | null
          lang?: string | null
          language?: string | null
          last_ai_message?: string | null
          last_human_message?: string | null
          last_intent?: string | null
          last_message_at?: string | null
          last_message_id?: string | null
          last_name?: string | null
          last_user_message?: string | null
          next_action?: string | null
          oib?: string | null
          participants_count?: number | null
          payer_city?: string | null
          payer_country_code?: string | null
          payer_country_name?: string | null
          payer_postal_code?: string | null
          payer_type?: string | null
          payment_method?: string | null
          po_number?: string | null
          registration_type?: string | null
          specialty?: string | null
          step?: string | null
          submit_locked_at?: string | null
          updated_at?: string | null
          wa_id: string
        }
        Update: {
          attendees_collected?: number | null
          attendees_json?: string | null
          billing_email?: string | null
          cart_items?: string | null
          cart_services?: string | null
          cart_services_confirmed?: boolean | null
          company_address?: string | null
          company_name?: string | null
          company_oib?: string | null
          consent_given?: boolean | null
          consent_given_at?: string | null
          consent_version?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          conversation_mode?: string | null
          created_at?: string | null
          discount_code?: string | null
          draft_order_id?: string | null
          email?: string | null
          event_id?: string | null
          event_name?: string | null
          event_slug?: string | null
          first_name?: string | null
          institution_field?: string | null
          lang?: string | null
          language?: string | null
          last_ai_message?: string | null
          last_human_message?: string | null
          last_intent?: string | null
          last_message_at?: string | null
          last_message_id?: string | null
          last_name?: string | null
          last_user_message?: string | null
          next_action?: string | null
          oib?: string | null
          participants_count?: number | null
          payer_city?: string | null
          payer_country_code?: string | null
          payer_country_name?: string | null
          payer_postal_code?: string | null
          payer_type?: string | null
          payment_method?: string | null
          po_number?: string | null
          registration_type?: string | null
          specialty?: string | null
          step?: string | null
          submit_locked_at?: string | null
          updated_at?: string | null
          wa_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      admin_chat_full_view: {
        Row: {
          created_at: string | null
          email: string | null
          event_id: string | null
          event_name: string | null
          id: string | null
          institution_name: string | null
          message_content: string | null
          phone_number: string | null
          role: string | null
          sender_name: string | null
          sender_type: string | null
          user_name: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "chat_messages_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_users_with_institutions: {
        Row: {
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string | null
          institution_id: string | null
          institution_name: string | null
          invited_by: string | null
          role: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "admin_users_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_users_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions_public"
            referencedColumns: ["id"]
          },
        ]
      }
      attendee_invoice_summary: {
        Row: {
          admin_note: string | null
          attendee_id: string | null
          bc_customer_no: string | null
          bc_invoice_id: string | null
          bc_quote_number: string | null
          bc_quote_number_history: Json | null
          card_brand: string | null
          card_last4: string | null
          card_wallet: string | null
          checked_in: boolean | null
          email: string | null
          event_id: string | null
          first_name: string | null
          fiscal_invoice_number: string | null
          institution: string | null
          is_group_order: boolean | null
          last_name: string | null
          oib: string | null
          order_id: string | null
          order_number: number | null
          order_status: Database["public"]["Enums"]["payment_status"] | null
          paid_at: string | null
          payer_name: string | null
          payer_type: Database["public"]["Enums"]["payer_type"] | null
          payment_due_days: number | null
          payment_method: string | null
          payment_status: string | null
          phone: string | null
          price_paid: number | null
          registered_at: string | null
          registration_status:
            | Database["public"]["Enums"]["registration_status"]
            | null
          requires_invoice: boolean | null
          specialty: string | null
          ticket_tier_id: string | null
          total_amount: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "attendees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "view_events_full"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendees_ticket_tier_id_fkey"
            columns: ["ticket_tier_id"]
            isOneToOne: false
            referencedRelation: "ticket_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      attendee_order_items_v: {
        Row: {
          attendee_id: string | null
          bc_quote_number: string | null
          discount_amount: number | null
          due_date: string | null
          event_id: string | null
          fiscal_invoice_number: string | null
          is_primary_order: boolean | null
          is_refunded: boolean | null
          item_status: string | null
          item_type: string | null
          name: string | null
          order_created_at: string | null
          order_id: string | null
          order_item_id: string | null
          order_number: number | null
          order_source: string | null
          order_status: string | null
          order_total_amount: number | null
          paid_at: string | null
          payer_name: string | null
          payer_type: string | null
          payment_method: string | null
          quantity: number | null
          removed_at: string | null
          removed_reason: string | null
          service_id: string | null
          ticket_type_id: string | null
          total_price: number | null
          unit_price: number | null
          vat_amount: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      institutions_public: {
        Row: {
          city: string | null
          facebook_url: string | null
          id: string | null
          instagram_url: string | null
          linkedin_url: string | null
          name: string | null
          phone: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          facebook_url?: string | null
          id?: string | null
          instagram_url?: string | null
          linkedin_url?: string | null
          name?: string | null
          phone?: string | null
          website?: string | null
        }
        Update: {
          city?: string | null
          facebook_url?: string | null
          id?: string | null
          instagram_url?: string | null
          linkedin_url?: string | null
          name?: string | null
          phone?: string | null
          website?: string | null
        }
        Relationships: []
      }
      view_events_full: {
        Row: {
          additional_admins: string[] | null
          available_services: Json | null
          bc_customer_posting_group: string | null
          bc_gen_bus_posting_group: string | null
          bc_payment_terms_code: string | null
          bc_position: string | null
          bc_reference: string | null
          bc_vat_bus_posting_group: string | null
          branding_banner_url: string | null
          branding_favicon_url: string | null
          branding_logo_url: string | null
          branding_primary_color: string | null
          branding_secondary_color: string | null
          branding_text_color: string | null
          cancellation_policy: string | null
          cancellation_policy_en: string | null
          created_at: string | null
          currency: string | null
          description: string | null
          description_en: string | null
          early_bird_deadline: string | null
          end_date: string | null
          event_id: string | null
          event_type: string | null
          id: string | null
          institution_id: string | null
          institution_uuid: string | null
          location_address: string | null
          location_city: string | null
          location_country: string | null
          location_postal_code: string | null
          name: string | null
          name_en: string | null
          notification_sender_email: string | null
          notification_sender_name: string | null
          payment_due_days: number | null
          price: number | null
          short_name: string | null
          slug: string | null
          start_date: string | null
          status: string | null
          stripe_tax_rate_id: string | null
          support_phone: string | null
          supported_languages: string[] | null
          tax_location: string | null
          terms_url: string | null
          ticket_options: Json | null
          vat_rate: number | null
          venue_name: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          additional_admins?: string[] | null
          available_services?: never
          bc_customer_posting_group?: string | null
          bc_gen_bus_posting_group?: string | null
          bc_payment_terms_code?: string | null
          bc_position?: string | null
          bc_reference?: string | null
          bc_vat_bus_posting_group?: string | null
          branding_banner_url?: string | null
          branding_favicon_url?: string | null
          branding_logo_url?: string | null
          branding_primary_color?: string | null
          branding_secondary_color?: string | null
          branding_text_color?: string | null
          cancellation_policy?: string | null
          cancellation_policy_en?: never
          created_at?: string | null
          currency?: string | null
          description?: string | null
          description_en?: never
          early_bird_deadline?: string | null
          end_date?: string | null
          event_id?: string | null
          event_type?: string | null
          id?: string | null
          institution_id?: string | null
          institution_uuid?: string | null
          location_address?: string | null
          location_city?: string | null
          location_country?: string | null
          location_postal_code?: string | null
          name?: string | null
          name_en?: never
          notification_sender_email?: string | null
          notification_sender_name?: string | null
          payment_due_days?: number | null
          price?: number | null
          short_name?: string | null
          slug?: string | null
          start_date?: string | null
          status?: string | null
          stripe_tax_rate_id?: string | null
          support_phone?: string | null
          supported_languages?: string[] | null
          tax_location?: string | null
          terms_url?: string | null
          ticket_options?: never
          vat_rate?: number | null
          venue_name?: string | null
          website_url?: string | null
        }
        Update: {
          additional_admins?: string[] | null
          available_services?: never
          bc_customer_posting_group?: string | null
          bc_gen_bus_posting_group?: string | null
          bc_payment_terms_code?: string | null
          bc_position?: string | null
          bc_reference?: string | null
          bc_vat_bus_posting_group?: string | null
          branding_banner_url?: string | null
          branding_favicon_url?: string | null
          branding_logo_url?: string | null
          branding_primary_color?: string | null
          branding_secondary_color?: string | null
          branding_text_color?: string | null
          cancellation_policy?: string | null
          cancellation_policy_en?: never
          created_at?: string | null
          currency?: string | null
          description?: string | null
          description_en?: never
          early_bird_deadline?: string | null
          end_date?: string | null
          event_id?: string | null
          event_type?: string | null
          id?: string | null
          institution_id?: string | null
          institution_uuid?: string | null
          location_address?: string | null
          location_city?: string | null
          location_country?: string | null
          location_postal_code?: string | null
          name?: string | null
          name_en?: never
          notification_sender_email?: string | null
          notification_sender_name?: string | null
          payment_due_days?: number | null
          price?: number | null
          short_name?: string | null
          slug?: string | null
          start_date?: string | null
          status?: string | null
          stripe_tax_rate_id?: string | null
          support_phone?: string | null
          supported_languages?: string[] | null
          tax_location?: string | null
          terms_url?: string | null
          ticket_options?: never
          vat_rate?: number | null
          venue_name?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_bc_customer_posting_group_fkey"
            columns: ["bc_customer_posting_group"]
            isOneToOne: false
            referencedRelation: "bc_customer_posting_groups"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "events_bc_gen_bus_posting_group_fkey"
            columns: ["bc_gen_bus_posting_group"]
            isOneToOne: false
            referencedRelation: "bc_gen_business_posting_groups"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "events_bc_payment_terms_code_fkey"
            columns: ["bc_payment_terms_code"]
            isOneToOne: false
            referencedRelation: "bc_payment_terms"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "events_bc_vat_bus_posting_group_fkey"
            columns: ["bc_vat_bus_posting_group"]
            isOneToOne: false
            referencedRelation: "bc_vat_business_posting_groups"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "events_institution_uuid_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_institution_uuid_fkey"
            columns: ["institution_uuid"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_institution_uuid_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_institution_uuid_fkey"
            columns: ["institution_uuid"]
            isOneToOne: false
            referencedRelation: "institutions_public"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_registration_log: {
        Row: {
          bc_quote_number: string | null
          call_duration_seconds: number | null
          cart_services: Json | null
          company_name: string | null
          duration_minutes: number | null
          email: string | null
          ended_at: string | null
          event_name: string | null
          event_slug: string | null
          fields_collected: number | null
          first_name: string | null
          gdpr_consent_given: boolean | null
          lang: string | null
          last_name: string | null
          oib: string | null
          order_amount: number | null
          order_id: string | null
          order_status: Database["public"]["Enums"]["payment_status"] | null
          outcome: string | null
          paid_at: string | null
          payer_type: string | null
          payment_method: string | null
          retell_call_id: string | null
          session_id: string | null
          started_at: string | null
          stripe_session_id: string | null
          submit_error: string | null
          ticket_tier_name: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "voice_session_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      acc_admin_book: {
        Args: {
          p_attendee_id: string
          p_check_in: string
          p_check_out: string
          p_complimentary?: boolean
          p_payer?: Json
          p_rate_id: string
          p_second_guest?: string
        }
        Returns: Json
      }
      acc_apply_discount: {
        Args: { p_code_id: string; p_order_id: string }
        Returns: number
      }
      acc_book_order: {
        Args: { p_items: Json; p_order_id: string }
        Returns: number
      }
      acc_cancel: { Args: { p_booking_id: string }; Returns: undefined }
      acc_code_coverage: {
        Args: { p_code: string; p_event_id: string }
        Returns: Json
      }
      acc_link_roommate: {
        Args: { p_booking_id: string; p_claim_id: string }
        Returns: Json
      }
      acc_public_offer: { Args: { p_event_id: string }; Returns: Json }
      acc_reserve: {
        Args: {
          p_attendee_id: string
          p_check_in: string
          p_check_out: string
          p_never_release?: boolean
          p_order_id?: string
          p_rate_id: string
          p_second_guest?: string
        }
        Returns: string
      }
      admin_add_attendee_services: {
        Args: {
          p_allow_over_capacity?: boolean
          p_attendee_id: string
          p_service_ids: string[]
        }
        Returns: Json
      }
      admin_add_attendee_to_order: {
        Args: {
          p_allow_over_capacity?: boolean
          p_discount_code?: string
          p_email: string
          p_first_name: string
          p_last_name: string
          p_order_id: string
          p_phone?: string
          p_price?: number
          p_service_ids?: string[]
          p_ticket_tier_id: string
        }
        Returns: Json
      }
      admin_apply_attendee_discount: {
        Args: {
          p_attendee_id: string
          p_code: string
          p_force?: boolean
          p_order_id: string
        }
        Returns: Json
      }
      admin_apply_order_discount: {
        Args: { p_code: string; p_force?: boolean; p_order_id: string }
        Returns: Json
      }
      admin_attendee_orders: { Args: { p_attendee_id: string }; Returns: Json }
      admin_attendee_service_options: {
        Args: { p_attendee_id: string }
        Returns: Json
      }
      admin_cancel_attendee_from_order: {
        Args: { p_notify?: boolean; p_order_item_id: string; p_reason?: string }
        Returns: Json
      }
      admin_cancel_attendee_service: {
        Args: {
          p_credit_note_number?: string
          p_order_item_id: string
          p_reason?: string
          p_refund?: boolean
          p_stripe_refund_id?: string
        }
        Returns: Json
      }
      admin_create_manual_order: {
        Args: {
          p_allow_over_capacity?: boolean
          p_bc_quote_number?: string
          p_discount_code?: string
          p_email: string
          p_event_id: string
          p_first_name: string
          p_lang?: string
          p_last_name: string
          p_mark_paid?: boolean
          p_payer?: Json
          p_payment_method?: string
          p_phone?: string
          p_price?: number
          p_service_ids?: string[]
          p_ticket_tier_id: string
        }
        Returns: Json
      }
      admin_get_order_quote_state: {
        Args: { p_order_id: string }
        Returns: Json
      }
      admin_link_registrations: {
        Args: { p_reason: string; p_user_id: string }
        Returns: Json
      }
      admin_mark_order_paid: {
        Args: {
          p_invoice_number?: string
          p_order_id: string
          p_paid_at?: string
          p_send_ticket?: boolean
        }
        Returns: Json
      }
      admin_override_order_item: {
        Args: {
          p_discount_amount?: number
          p_order_item_id: string
          p_reason?: string
          p_unit_price: number
        }
        Returns: Json
      }
      admin_recalculate_order_fees: {
        Args: { p_order_id: string }
        Returns: Json
      }
      admin_remove_attendee_service: {
        Args: {
          p_force?: boolean
          p_order_item_id: string
          p_reason?: string
          p_release_capacity?: boolean
        }
        Returns: Json
      }
      admin_replace_attendee_service: {
        Args: {
          p_allow_over_capacity?: boolean
          p_charge_mode?: string
          p_external_invoice_number?: string
          p_mark_paid?: boolean
          p_new_service_id: string
          p_notify_attendee?: boolean
          p_order_item_id: string
          p_reason?: string
        }
        Returns: Json
      }
      admin_replace_attendee_ticket: {
        Args: {
          p_allow_over_capacity?: boolean
          p_keep_discount?: boolean
          p_new_ticket_type_id: string
          p_order_item_id: string
          p_reason?: string
        }
        Returns: Json
      }
      admin_request_order_quote: {
        Args: { p_force_new?: boolean; p_order_id: string }
        Returns: Json
      }
      admin_resend_ticket: { Args: { p_attendee_id: string }; Returns: Json }
      admin_send_order_quote: { Args: { p_order_id: string }; Returns: Json }
      admin_set_order_customer: {
        Args: { p_customer_id: string; p_order_id: string }
        Returns: Json
      }
      admin_upsert_customer: { Args: { p: Json }; Returns: Json }
      apply_attendee_discount: {
        Args: { p_attendee_id: string; p_code: string; p_order_id: string }
        Returns: Json
      }
      apply_order_discount: {
        Args: { p_code: string; p_order_id: string }
        Returns: Json
      }
      apply_order_fees: { Args: { p_order_id: string }; Returns: Json }
      attendee_primary_order_id: {
        Args: { p_attendee_id: string }
        Returns: string
      }
      auth_user_id_by_email: { Args: { p_email: string }; Returns: string }
      auto_complete_past_events: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      bc_quote_verify_result: {
        Args: { p_http_status: number; p_order_id: string; p_payload: Json }
        Returns: Json
      }
      calc_due_date: {
        Args: { p_formula: string; p_from?: string }
        Returns: string
      }
      calculate_event_status: {
        Args: {
          p_current_status: string
          p_end_date: string
          p_start_date: string
        }
        Returns: string
      }
      cancel_expired_pending_orders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      check_tier_capacity: {
        Args: { p_tier_requests: Json }
        Returns: {
          remaining: number
          requested: number
          tier_id: string
          tier_name: string
        }[]
      }
      claim_event_reminders: {
        Args: { p_limit?: number }
        Returns: {
          attendee_id: string
          banner_url: string
          email: string
          end_date: string
          event_name: string
          first_name: string
          lang: string
          last_name: string
          location_address: string
          location_city: string
          sender_email: string
          sender_name: string
          start_date: string
          support_phone: string
          venue_name: string
        }[]
      }
      claim_whatsapp_submit:
        | { Args: { p_wa_id: string }; Returns: Json }
        | { Args: { p_ready: boolean; p_wa_id: string }; Returns: Json }
      close_abandoned_voice_sessions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      create_event_upload_link: {
        Args: { p_event_id: string; p_kind: string }
        Returns: Json
      }
      create_registration_items: {
        Args: {
          p_attendees: Json
          p_cart_services: Json
          p_company_name: string
          p_contact_phone: string
          p_event_id: string
          p_order_id: string
          p_payer_type: string
          p_requires_invoice: boolean
          p_ticket_tier_id: string
          p_tier_erp_code: string
          p_tier_name: string
          p_tier_price: number
        }
        Returns: Json
      }
      create_user_wizard: {
        Args: {
          email_input: string
          first_name_input: string
          institution_id_input: string
          last_name_input: string
          role_input: string
        }
        Returns: string
      }
      event_accepts_uploads: { Args: { p_folder: string }; Returns: boolean }
      event_review_checklist: { Args: { p_event_id: string }; Returns: Json }
      expire_stale_orders: { Args: Record<PropertyKey, never>; Returns: Json }
      find_active_registrations: {
        Args: { p_event_id: string; p_people: Json }
        Returns: {
          email: string
          first_name: string
          last_name: string
          order_number: number
          order_status: string
        }[]
      }
      fix_my_order_attendee_email: {
        Args: { p_attendee_id: string; p_new_email: string }
        Returns: Json
      }
      gdpr_export_package: { Args: Record<PropertyKey, never>; Returns: Json }
      get_admin_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          full_name: string
          id: string
          institution_id: string
          institution_name: string
          invited_by: string
          role: string
        }[]
      }
      get_bc_posting_groups: {
        Args: { p_country_code: string; p_payer_type: string }
        Returns: Json
      }
      get_dashboard_stats: { Args: { p_event_id?: string }; Returns: Json }
      get_event_gdpr_contact_email: {
        Args: { p_event_id: string }
        Returns: string
      }
      get_event_organizers_info: { Args: { p_event_id: string }; Returns: Json }
      get_event_revenue_stats: { Args: { p_event_id: string }; Returns: Json }
      get_event_service_availability: {
        Args: { p_event_id: string }
        Returns: {
          capacity: number
          is_sold_out: boolean
          paid: number
          remaining: number
          service_id: string
          service_name: string
          sold: number
        }[]
      }
      get_event_translations: { Args: { p_event_id: string }; Returns: Json }
      get_my_event_tickets: {
        Args: { p_event_id: string }
        Returns: {
          attendee_id: string
          email: string
          first_name: string
          last_name: string
          order_status: string
          ticket_tier_id: string
          tier_name: string
        }[]
      }
      get_my_orders: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_tickets: { Args: Record<PropertyKey, never>; Returns: Json }
      get_order_full_data: { Args: { p_order_id: string }; Returns: Json }
      get_public_ticket: { Args: { p_attendee_id: string }; Returns: Json }
      get_session_missing_fields: {
        Args: { p_wa_id: string }
        Returns: {
          is_ready: boolean
          missing_fields: string[]
          summary: string
        }[]
      }
      get_ticket_tier_availability: {
        Args: { p_event_id: string }
        Returns: {
          capacity: number
          is_sold_out: boolean
          remaining: number
          sold: number
          tier_id: string
          tier_name: string
        }[]
      }
      get_user_event_status: {
        Args: { p_event_id: string; p_phone: string }
        Returns: {
          attendee_id: string
          billing_email: string
          company_name: string
          company_oib: string
          email: string
          event_id: string
          first_name: string
          last_name: string
          payment_status: string
          phone: string
          profile_id: string
          ticket_tier_id: string
        }[]
      }
      get_webhook_secret: { Args: { p_secret_name: string }; Returns: string }
      increment_discount_code_usage: {
        Args: { p_discount_code_id: string }
        Returns: undefined
      }
      is_admin_user: { Args: { _user_id: string }; Returns: boolean }
      is_valid_hr_oib: { Args: { p: string }; Returns: boolean }
      jwt_can_view_event_stats: {
        Args: { p_event_id: string }
        Returns: boolean
      }
      jwt_can_write_event_object: {
        Args: { p_existing: boolean; p_name: string; p_owner: string }
        Returns: boolean
      }
      jwt_institution_uuid: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      jwt_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      jwt_is_coorganizer_of: { Args: { p_event_id: string }; Returns: boolean }
      jwt_is_coorganizer_of_order: {
        Args: { p_order_id: string }
        Returns: boolean
      }
      jwt_role: { Args: Record<PropertyKey, never>; Returns: string }
      link_registrations_for_user: {
        Args: { p_force?: boolean; p_reason?: string; p_user_id: string }
        Returns: Json
      }
      lookup_company_by_oib: {
        Args: { p_event_id: string; p_oib: string }
        Returns: Json
      }
      mark_reminder_sent: {
        Args: { p_attendee_id: string; p_ok: boolean }
        Returns: undefined
      }
      mcp_registrant_transcript: {
        Args: { p_attendee_id: string; p_limit?: number }
        Returns: Json
      }
      mcp_registration_stats: { Args: { p_event_id: string }; Returns: Json }
      mcp_reminder_candidates: {
        Args: { p_event_id: string; p_kind: string }
        Returns: Json
      }
      mcp_send_whatsapp_reminders: {
        Args: {
          p_event_id: string
          p_kind: string
          p_message: string
          p_wa_ids?: string[]
        }
        Returns: Json
      }
      mcp_session_check: { Args: Record<PropertyKey, never>; Returns: Json }
      normalize_phone_to_waid: { Args: { phone: string }; Returns: string }
      notify_held_orders: { Args: Record<PropertyKey, never>; Returns: number }
      organizer_daily_digest: {
        Args: Record<PropertyKey, never>
        Returns: {
          attendees_total: number
          days_to_event: number
          event_id: string
          event_name: string
          lang: string
          new_orders_24h: number
          open_unpaid_amount: number
          open_unpaid_count: number
          overdue_count: number
          paid_amount_24h: number
          paid_orders_24h: number
          recipient: string
          start_date: string
          tiers: Json
        }[]
      }
      portal_users_auth_info: {
        Args: Record<PropertyKey, never>
        Returns: {
          banned_until: string
          email: string
          id: string
          last_sign_in_at: string
        }[]
      }
      prepare_account_invite: { Args: { p_email: string }; Returns: Json }
      process_order_refund: {
        Args: {
          p_credit_note_issued_at?: string
          p_credit_note_number?: string
          p_order_id: string
          p_order_item_ids?: string[]
          p_reason?: string
          p_refunded_by?: string
          p_stripe_refund_id?: string
        }
        Returns: Json
      }
      program_can_manage: { Args: { p_event_id: string }; Returns: boolean }
      program_can_view: { Args: { p_event_id: string }; Returns: boolean }
      program_talk_links: {
        Args: { p_event_id: string }
        Returns: {
          talk_id: string
          upload_token: string
        }[]
      }
      record_bc_quote_history: {
        Args: { p_old_quote_number: string; p_order_id: string }
        Returns: undefined
      }
      record_fiscal_invoice_history: {
        Args: { p_old_invoice_number: string; p_order_id: string }
        Returns: undefined
      }
      record_whatsapp_consent: {
        Args: {
          p_consent_message: string
          p_consent_text: string
          p_consent_version: string
          p_event_id?: string
          p_event_slug?: string
          p_privacy_url: string
          p_wa_id: string
        }
        Returns: undefined
      }
      reminder_candidates_preview: {
        Args: Record<PropertyKey, never>
        Returns: {
          attendee_id: string
          email: string
          event_slug: string
          event_start: string
        }[]
      }
      resolve_owner_profile: { Args: { p_email: string }; Returns: string }
      run_data_retention_cleanup: { Args: { dry_run?: boolean }; Returns: Json }
      sanitize_rich_html: { Args: { p: string }; Returns: string }
      scanner_checkin: {
        Args: {
          p_attendee_id: string
          p_event_id: string
          p_override?: boolean
          p_token_id: string
        }
        Returns: Json
      }
      service_is_admin_only: {
        Args: { p_event_id: string; p_name: string; p_service_id: string }
        Returns: boolean
      }
      set_order_manual_bc_quote: {
        Args: { p_order_id: string; p_quote_number: string }
        Returns: Json
      }
      set_refund_credit_note: {
        Args: {
          p_credit_note_issued_at?: string
          p_credit_note_number: string
          p_refund_id: string
        }
        Returns: Json
      }
      submit_event_for_review: {
        Args: { p_event_id: string; p_note?: string }
        Returns: Json
      }
      unaccent: { Args: { "": string }; Returns: string }
      update_completed_events: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_my_attendee_contact: {
        Args: {
          p_attendee_id: string
          p_institution?: string
          p_phone?: string
          p_specialty?: string
        }
        Returns: Json
      }
      update_my_order_payer: {
        Args: {
          p_billing_email?: string
          p_order_id: string
          p_payer_address: string
          p_payer_city: string
          p_payer_country_code: string
          p_payer_country_name: string
          p_payer_name: string
          p_payer_oib: string
          p_payer_postal_code: string
          p_payer_type: string
          p_po_number?: string
        }
        Returns: Json
      }
      upsert_wa_session: {
        Args: { p_new_slug?: string; p_wa_id: string }
        Returns: {
          event_slug: string
          wa_id: string
        }[]
      }
      upsert_whatsapp_session: {
        Args: {
          p_event_slug?: string
          p_force_reset?: boolean
          p_lang?: string
          p_last_message?: string
          p_wa_id: string
        }
        Returns: Json
      }
      validate_discount_code: {
        Args: { p_code: string; p_event_id: string }
        Returns: {
          applies_to_all_services: boolean
          applies_to_all_tickets: boolean
          discount_code_id: string
          discount_type: string
          discount_value: number
          reason: string
          target_event_service_ids: string[]
          target_ticket_tier_ids: string[]
          valid: boolean
        }[]
      }
      validate_scanner_token: {
        Args: { p_token: string }
        Returns: {
          event_id: string
          token_id: string
          valid: boolean
        }[]
      }
      verified_account_id: { Args: { p_email: string }; Returns: string }
      voice_claim_code_attempt: {
        Args: { p_max?: number; p_session_id: string }
        Returns: number
      }
      whatsapp_active_orders: {
        Args: { p_event_id: string; p_wa_id: string }
        Returns: Json
      }
    }
    Enums: {
      payer_type: "individual" | "company" | "sponsor"
      payment_status:
        | "draft"
        | "issued"
        | "paid"
        | "overdue"
        | "refunded"
        | "cancelled"
        | "deferred"
      registration_status: "pending" | "approved" | "cancelled"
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
      payer_type: ["individual", "company", "sponsor"],
      payment_status: [
        "draft",
        "issued",
        "paid",
        "overdue",
        "refunded",
        "cancelled",
        "deferred",
      ],
      registration_status: ["pending", "approved", "cancelled"],
    },
  },
} as const

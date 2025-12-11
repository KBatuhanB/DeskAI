/**
 * Supabase Database Type Definitions
 * Auto-generated types that match the Supabase schema
 * This ensures type-safety when querying the database
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

/**
 * Main Database Schema Interface
 * Defines the structure of all tables in the public schema
 */
export interface Database {
  public: {
    Tables: {
      /**
       * Mail Table Schema
       * Stores all customer support tickets with AI analysis
       */
      Mail: {
        // Row type: What you get when reading from the database
        Row: {
          id: string
          customer_name: string
          customer_email: string | null
          message_text: string
          status: 'open' | 'in_progress' | 'closed'
          ai_sentiment: 'angry' | 'neutral' | 'satisfied' | 'potential'
          ai_priority: 'urgent' | 'high' | 'normal' | 'low'
          created_at: string
          updated_at: string
          resolved_at: string | null
          ai_suggested_reply: string | null
        }
        // Insert type: What you need to provide when inserting
        Insert: {
          id?: string // Optional: Auto-generated UUID
          customer_name: string
          customer_email?: string | null
          message_text: string
          status?: 'open' | 'in_progress' | 'closed' // Defaults to 'open'
          ai_sentiment?: 'angry' | 'neutral' | 'satisfied' | 'potential'
          ai_priority?: 'urgent' | 'high' | 'normal' | 'low'
          created_at?: string // Auto-generated timestamp
          updated_at?: string // Auto-generated timestamp
          resolved_at?: string | null
          ai_suggested_reply?: string | null
        }
        // Update type: What you can modify in existing records
        Update: {
          id?: string
          customer_name?: string
          customer_email?: string | null
          message_text?: string
          status?: 'open' | 'in_progress' | 'closed'
          ai_sentiment?: 'angry' | 'neutral' | 'satisfied' | 'potential'
          ai_priority?: 'urgent' | 'high' | 'normal' | 'low'
          created_at?: string
          updated_at?: string
          resolved_at?: string | null
          ai_suggested_reply?: string | null
        }
        // Relationships: Define foreign keys (for future expansion)
        Relationships: []
      }
    }
    // Views: Database views (can be added later for complex queries)
    Views: {}
    // Functions: Database functions (can be added for complex operations)
    Functions: {}
    // Enums: PostgreSQL enums (defined in schema)
    Enums: {
      ticket_status: 'open' | 'in_progress' | 'closed'
      sentiment_type: 'angry' | 'neutral' | 'satisfied' | 'potential'
      priority_level: 'urgent' | 'high' | 'normal' | 'low'
    }
  }
}

/**
 * Helper type for accessing table types
 */
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T]

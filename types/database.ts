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
       * Users Table Schema
       * Stores user accounts for authentication and authorization
       */
      users: {
        Row: {
          id: string
          email: string
          password_hash: string
          name: string
          role: 'admin' | 'agent'
          department: string
          phone: string | null
          avatar_url: string | null
          created_at: string
          last_active: string | null
        }
        Insert: {
          id?: string
          email: string
          password_hash: string
          name: string
          role?: 'admin' | 'agent'
          department: string
          phone?: string | null
          avatar_url?: string | null
          created_at?: string
          last_active?: string | null
        }
        Update: {
          id?: string
          email?: string
          password_hash?: string
          name?: string
          role?: 'admin' | 'agent'
          department?: string
          phone?: string | null
          avatar_url?: string | null
          created_at?: string
          last_active?: string | null
        }
        Relationships: []
      }
      /**
       * User Stats Table Schema
       * Stores performance metrics for each user
       */
      user_stats: {
        Row: {
          user_id: string
          tickets_resolved: number
          tickets_assigned: number
          avg_resolution_time_minutes: number | null
          first_response_time_minutes: number | null
          customer_satisfaction_avg: number | null
          updated_at: string
        }
        Insert: {
          user_id: string
          tickets_resolved?: number
          tickets_assigned?: number
          avg_resolution_time_minutes?: number | null
          first_response_time_minutes?: number | null
          customer_satisfaction_avg?: number | null
          updated_at?: string
        }
        Update: {
          user_id?: string
          tickets_resolved?: number
          tickets_assigned?: number
          avg_resolution_time_minutes?: number | null
          first_response_time_minutes?: number | null
          customer_satisfaction_avg?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'user_stats_user_id_fkey'
            columns: ['user_id']
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      /**
       * Sessions Table Schema
       * Stores user authentication sessions
       */
      sessions: {
        Row: {
          id: string
          token: string
          user_id: string
          expires_at: string
          created_at: string
          updated_at: string
          user_agent: string | null
          ip_address: string | null
        }
        Insert: {
          id?: string
          token: string
          user_id: string
          expires_at: string
          created_at?: string
          updated_at?: string
          user_agent?: string | null
          ip_address?: string | null
        }
        Update: {
          id?: string
          token?: string
          user_id?: string
          expires_at?: string
          created_at?: string
          updated_at?: string
          user_agent?: string | null
          ip_address?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'sessions_user_id_fkey'
            columns: ['user_id']
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      /**
       * Mail Table Schema
       * Stores all customer support tickets with AI analysis
       * 
       * Note: This schema matches the actual Supabase database structure.
       * The database does NOT have an 'updated_at' column.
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
          resolved_at?: string | null
          ai_suggested_reply?: string | null
        }
        // Relationships: Define foreign keys (for future expansion)
        Relationships: []
      }
      /**
       * Evaluation Runs Table Schema
       * Stores RAGAS evaluation run metadata
       */
      evaluation_runs: {
        Row: {
          id: string
          run_name: string
          run_type: 'full' | 'quick' | 'custom'
          status: 'pending' | 'running' | 'completed' | 'failed'
          total_samples: number
          completed_samples: number
          failed_samples: number
          avg_context_precision: number | null
          avg_context_recall: number | null
          avg_faithfulness: number | null
          avg_answer_relevancy: number | null
          avg_answer_correctness: number | null
          avg_overall_score: number | null
          processing_time_ms: number | null
          config: Json | null
          error_message: string | null
          created_by: string | null
          created_at: string
          updated_at: string
          started_at: string | null
          completed_at: string | null
        }
        Insert: {
          id?: string
          run_name: string
          run_type?: 'full' | 'quick' | 'custom'
          status?: 'pending' | 'running' | 'completed' | 'failed'
          total_samples?: number
          completed_samples?: number
          failed_samples?: number
          avg_context_precision?: number | null
          avg_context_recall?: number | null
          avg_faithfulness?: number | null
          avg_answer_relevancy?: number | null
          avg_answer_correctness?: number | null
          avg_overall_score?: number | null
          processing_time_ms?: number | null
          config?: Json | null
          error_message?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
          started_at?: string | null
          completed_at?: string | null
        }
        Update: {
          id?: string
          run_name?: string
          run_type?: 'full' | 'quick' | 'custom'
          status?: 'pending' | 'running' | 'completed' | 'failed'
          total_samples?: number
          completed_samples?: number
          failed_samples?: number
          avg_context_precision?: number | null
          avg_context_recall?: number | null
          avg_faithfulness?: number | null
          avg_answer_relevancy?: number | null
          avg_answer_correctness?: number | null
          avg_overall_score?: number | null
          processing_time_ms?: number | null
          config?: Json | null
          error_message?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
          started_at?: string | null
          completed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'evaluation_runs_created_by_fkey'
            columns: ['created_by']
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      /**
       * Evaluation Results Table Schema
       * Stores individual RAGAS evaluation results per sample
       */
      evaluation_results: {
        Row: {
          id: string
          run_id: string
          mail_id: string | null
          test_case_id: string | null
          question: string
          ground_truth: string
          rag_answer: string
          retrieved_contexts: Json | null
          context_precision: number
          context_recall: number
          faithfulness: number
          answer_relevancy: number
          answer_correctness: number
          overall_score: number
          rag_metadata: Json | null
          processing_time_ms: number | null
          error_message: string | null
          created_at: string
        }
        Insert: {
          id?: string
          run_id: string
          mail_id?: string | null
          test_case_id?: string | null
          question: string
          ground_truth: string
          rag_answer: string
          retrieved_contexts?: Json | null
          context_precision?: number
          context_recall?: number
          faithfulness?: number
          answer_relevancy?: number
          answer_correctness?: number
          overall_score?: number
          rag_metadata?: Json | null
          processing_time_ms?: number | null
          error_message?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          run_id?: string
          mail_id?: string | null
          test_case_id?: string | null
          question?: string
          ground_truth?: string
          rag_answer?: string
          retrieved_contexts?: Json | null
          context_precision?: number
          context_recall?: number
          faithfulness?: number
          answer_relevancy?: number
          answer_correctness?: number
          overall_score?: number
          rag_metadata?: Json | null
          processing_time_ms?: number | null
          error_message?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'evaluation_results_run_id_fkey'
            columns: ['run_id']
            referencedRelation: 'evaluation_runs'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'evaluation_results_mail_id_fkey'
            columns: ['mail_id']
            referencedRelation: 'Mail'
            referencedColumns: ['id']
          }
        ]
      }
      /**
       * Evaluation Test Cases Table Schema
       * Stores predefined and custom test cases for RAGAS evaluation
       */
      evaluation_test_cases: {
        Row: {
          id: string
          question: string
          ground_truth: string
          category: 'order_tracking' | 'policy' | 'combined' | 'general' | 'edge_case'
          order_id: string | null
          is_preset: boolean
          created_by: string | null
          description: string | null
          tags: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          question: string
          ground_truth: string
          category?: 'order_tracking' | 'policy' | 'combined' | 'general' | 'edge_case'
          order_id?: string | null
          is_preset?: boolean
          created_by?: string | null
          description?: string | null
          tags?: string[]
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          question?: string
          ground_truth?: string
          category?: 'order_tracking' | 'policy' | 'combined' | 'general' | 'edge_case'
          order_id?: string | null
          is_preset?: boolean
          created_by?: string | null
          description?: string | null
          tags?: string[]
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'evaluation_test_cases_created_by_fkey'
            columns: ['created_by']
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      /**
       * Orders Table Schema
       * Stores order information for RAG system lookups
       */
      orders: {
        Row: {
          order_id: string
          tracking_number: string | null
          status: string
          status_description: string | null
          customer_name: string | null
          customer_email: string | null
          delivery_address: string | null
          order_date: string | null
          estimated_delivery: string | null
          actual_delivery: string | null
          is_delayed: boolean | null
          delay_days: number | null
          delay_reason: string | null
          carrier: string | null
          urgency: string | null
          package_count: number | null
          order_total: number | null
          currency: string | null
        }
        Insert: {
          order_id: string
          tracking_number?: string | null
          status: string
          status_description?: string | null
          customer_name?: string | null
          customer_email?: string | null
          delivery_address?: string | null
          order_date?: string | null
          estimated_delivery?: string | null
          actual_delivery?: string | null
          is_delayed?: boolean | null
          delay_days?: number | null
          delay_reason?: string | null
          carrier?: string | null
          urgency?: string | null
          package_count?: number | null
          order_total?: number | null
          currency?: string | null
        }
        Update: {
          order_id?: string
          tracking_number?: string | null
          status?: string
          status_description?: string | null
          customer_name?: string | null
          customer_email?: string | null
          delivery_address?: string | null
          order_date?: string | null
          estimated_delivery?: string | null
          actual_delivery?: string | null
          is_delayed?: boolean | null
          delay_days?: number | null
          delay_reason?: string | null
          carrier?: string | null
          urgency?: string | null
          package_count?: number | null
          order_total?: number | null
          currency?: string | null
        }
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
      evaluation_run_type: 'full' | 'quick' | 'custom'
      evaluation_status: 'pending' | 'running' | 'completed' | 'failed'
    }
  }
}

/**
 * Helper type for accessing table types
 */
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T]

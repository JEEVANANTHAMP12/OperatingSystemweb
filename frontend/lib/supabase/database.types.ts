export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          avatar_url: string | null;
          welcome_email_sent_at: string | null;
          progress_started_email_sent_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          avatar_url?: string | null;
          welcome_email_sent_at?: string | null;
          progress_started_email_sent_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string | null;
          avatar_url?: string | null;
          welcome_email_sent_at?: string | null;
          progress_started_email_sent_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      modules: {
        Row: {
          id: string;
          title: string;
          slug: string;
          description: string;
          order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          description?: string;
          order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          slug?: string;
          description?: string;
          order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      lessons: {
        Row: {
          id: string;
          module_id: string;
          title: string;
          slug: string;
          content: string;
          description: string;
          duration: string;
          level: string;
          order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          module_id: string;
          title: string;
          slug: string;
          content?: string;
          description?: string;
          duration?: string;
          level?: string;
          order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          module_id?: string;
          title?: string;
          slug?: string;
          content?: string;
          description?: string;
          duration?: string;
          level?: string;
          order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lessons_module_id_fkey";
            columns: ["module_id"];
            isOneToOne: false;
            referencedRelation: "modules";
            referencedColumns: ["id"];
          },
        ];
      };
      progress: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          completed: boolean;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          completed?: boolean;
          completed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "progress_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "progress_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      challenges: {
        Row: {
          id: string;
          slug: string;
          module_id: string | null;
          lesson_id: string | null;
          title: string;
          description: string;
          type: "terminal" | "code" | "quiz" | "simulation";
          instructions: string;
          starter_code: string | null;
          solution: string | null;
          test_cases: Json;
          order_index: number;
          xp_points: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          module_id?: string | null;
          lesson_id?: string | null;
          title: string;
          description: string;
          type: "terminal" | "code" | "quiz" | "simulation";
          instructions: string;
          starter_code?: string | null;
          solution?: string | null;
          test_cases?: Json;
          order_index?: number;
          xp_points?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          module_id?: string | null;
          lesson_id?: string | null;
          title?: string;
          description?: string;
          type?: "terminal" | "code" | "quiz" | "simulation";
          instructions?: string;
          starter_code?: string | null;
          solution?: string | null;
          test_cases?: Json;
          order_index?: number;
          xp_points?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "challenges_module_id_fkey";
            columns: ["module_id"];
            isOneToOne: false;
            referencedRelation: "modules";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "challenges_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      user_challenge_progress: {
        Row: {
          id: string;
          user_id: string;
          challenge_id: string;
          completed: boolean;
          attempts: number;
          time_spent: number;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          challenge_id: string;
          completed?: boolean;
          attempts?: number;
          time_spent?: number;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          completed?: boolean;
          attempts?: number;
          time_spent?: number;
          completed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      certifications: {
        Row: {
          id: string;
          user_id: string;
          module_id: string;
          certificate_code: string;
          issued_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          module_id: string;
          certificate_code: string;
          issued_at?: string;
        };
        Update: {
          certificate_code?: string;
          issued_at?: string;
        };
        Relationships: [];
      };
      badges: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          icon: string;
          criteria: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description: string;
          icon: string;
          criteria?: Json;
          created_at?: string;
        };
        Update: {
          slug?: string;
          name?: string;
          description?: string;
          icon?: string;
          criteria?: Json;
        };
        Relationships: [];
      };
      user_badges: {
        Row: {
          id: string;
          user_id: string;
          badge_id: string;
          earned_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          badge_id: string;
          earned_at?: string;
        };
        Update: {
          earned_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      announcements: {
        Row: {
          created_at: string;
          created_by: string | null;
          ends_at: string;
          id: string;
          link_href: string | null;
          link_label: string | null;
          message: string;
          starts_at: string;
          tone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          ends_at: string;
          id?: string;
          link_href?: string | null;
          link_label?: string | null;
          message: string;
          starts_at?: string;
          tone?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          ends_at?: string;
          id?: string;
          link_href?: string | null;
          link_label?: string | null;
          message?: string;
          starts_at?: string;
          tone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      app_settings: {
        Row: {
          key: string;
          updated_at: string;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          key: string;
          updated_at?: string;
          value: NonNullable<Json>;
        };
        Update: {
          key?: string;
          updated_at?: string;
          value?: NonNullable<Json>;
        };
        Relationships: [];
      };
      applications: {
        Row: {
          channel: string;
          cover_letter: string | null;
          created_at: string;
          cv_document_id: string | null;
          drafts: Json | null;
          id: string;
          interview_at: string | null;
          interview_place: string | null;
          job_id: string | null;
          next_reminder_at: string | null;
          notes: string | null;
          recruiter_seen_at: string | null;
          recruiter_stage: string | null;
          reminded_at: string | null;
          sent_at: string | null;
          shared_at: string | null;
          status: string;
          status_changed_at: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          channel?: string;
          cover_letter?: string | null;
          created_at?: string;
          cv_document_id?: string | null;
          drafts?: Json | null;
          id?: string;
          interview_at?: string | null;
          interview_place?: string | null;
          job_id?: string | null;
          next_reminder_at?: string | null;
          notes?: string | null;
          recruiter_seen_at?: string | null;
          recruiter_stage?: string | null;
          reminded_at?: string | null;
          sent_at?: string | null;
          shared_at?: string | null;
          status?: string;
          status_changed_at?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          channel?: string;
          cover_letter?: string | null;
          created_at?: string;
          cv_document_id?: string | null;
          drafts?: Json | null;
          id?: string;
          interview_at?: string | null;
          interview_place?: string | null;
          job_id?: string | null;
          next_reminder_at?: string | null;
          notes?: string | null;
          recruiter_seen_at?: string | null;
          recruiter_stage?: string | null;
          reminded_at?: string | null;
          sent_at?: string | null;
          shared_at?: string | null;
          status?: string;
          status_changed_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "applications_cv_document_id_fkey";
            columns: ["cv_document_id"];
            isOneToOne: false;
            referencedRelation: "cv_documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "applications_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          id: string;
          meta: NonNullable<Json>;
          target: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          meta?: NonNullable<Json>;
          target?: string | null;
          updated_at?: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          meta?: NonNullable<Json>;
          target?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      companies: {
        Row: {
          benefits: string | null;
          city: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          last_job_rejected_at: string | null;
          logo_path: string | null;
          name: string;
          rccm: string | null;
          rejection_reason: string | null;
          sector: string | null;
          size: string | null;
          slug: string;
          status: string;
          updated_at: string;
          verified_at: string | null;
          verified_by: string | null;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          benefits?: string | null;
          city?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          last_job_rejected_at?: string | null;
          logo_path?: string | null;
          name: string;
          rccm?: string | null;
          rejection_reason?: string | null;
          sector?: string | null;
          size?: string | null;
          slug: string;
          status?: string;
          updated_at?: string;
          verified_at?: string | null;
          verified_by?: string | null;
          website?: string | null;
        };
        Update: {
          benefits?: string | null;
          city?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          last_job_rejected_at?: string | null;
          logo_path?: string | null;
          name?: string;
          rccm?: string | null;
          rejection_reason?: string | null;
          sector?: string | null;
          size?: string | null;
          slug?: string;
          status?: string;
          updated_at?: string;
          verified_at?: string | null;
          verified_by?: string | null;
          website?: string | null;
        };
        Relationships: [];
      };
      company_invitations: {
        Row: {
          accepted_at: string | null;
          company_id: string;
          created_at: string;
          email: string;
          expires_at: string;
          id: string;
          invited_by: string | null;
          role: string;
          token: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          company_id: string;
          created_at?: string;
          email: string;
          expires_at?: string;
          id?: string;
          invited_by?: string | null;
          role?: string;
          token?: string;
          updated_at?: string;
        };
        Update: {
          accepted_at?: string | null;
          company_id?: string;
          created_at?: string;
          email?: string;
          expires_at?: string;
          id?: string;
          invited_by?: string | null;
          role?: string;
          token?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "company_invitations_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      company_members: {
        Row: {
          company_id: string;
          created_at: string;
          id: string;
          job_title: string | null;
          role: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          id?: string;
          job_title?: string | null;
          role?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          id?: string;
          job_title?: string | null;
          role?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "company_members_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      contact_messages: {
        Row: {
          contact: string;
          created_at: string;
          id: string;
          message: string;
          name: string;
          status: string;
          topic: string;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          contact: string;
          created_at?: string;
          id?: string;
          message: string;
          name: string;
          status?: string;
          topic: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          contact?: string;
          created_at?: string;
          id?: string;
          message?: string;
          name?: string;
          status?: string;
          topic?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      conversations: {
        Row: {
          context: string;
          created_at: string;
          id: string;
          title: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          context?: string;
          created_at?: string;
          id?: string;
          title?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          context?: string;
          created_at?: string;
          id?: string;
          title?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      cv_documents: {
        Row: {
          analysis: Json | null;
          analyzed_at: string | null;
          answers: NonNullable<Json>;
          based_on: string | null;
          changes: Json | null;
          created_at: string;
          custom_sections: Json | null;
          extracted_text: string | null;
          hidden_sections: string[];
          id: string;
          job_id: string | null;
          kind: string;
          pdf_path: string | null;
          photo_path: string | null;
          score: number | null;
          section_order: string[] | null;
          share_expires_at: string | null;
          share_hide_contact: boolean;
          share_token: string | null;
          source_path: string | null;
          structured: Json | null;
          style: NonNullable<Json>;
          template: string | null;
          title: string | null;
          updated_at: string;
          user_edited: boolean;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          analysis?: Json | null;
          analyzed_at?: string | null;
          answers?: NonNullable<Json>;
          based_on?: string | null;
          changes?: Json | null;
          created_at?: string;
          custom_sections?: Json | null;
          extracted_text?: string | null;
          hidden_sections?: string[];
          id?: string;
          job_id?: string | null;
          kind: string;
          pdf_path?: string | null;
          photo_path?: string | null;
          score?: number | null;
          section_order?: string[] | null;
          share_expires_at?: string | null;
          share_hide_contact?: boolean;
          share_token?: string | null;
          source_path?: string | null;
          structured?: Json | null;
          style?: NonNullable<Json>;
          template?: string | null;
          title?: string | null;
          updated_at?: string;
          user_edited?: boolean;
          user_id: string;
          version?: number;
        };
        Update: {
          analysis?: Json | null;
          analyzed_at?: string | null;
          answers?: NonNullable<Json>;
          based_on?: string | null;
          changes?: Json | null;
          created_at?: string;
          custom_sections?: Json | null;
          extracted_text?: string | null;
          hidden_sections?: string[];
          id?: string;
          job_id?: string | null;
          kind?: string;
          pdf_path?: string | null;
          photo_path?: string | null;
          score?: number | null;
          section_order?: string[] | null;
          share_expires_at?: string | null;
          share_hide_contact?: boolean;
          share_token?: string | null;
          source_path?: string | null;
          structured?: Json | null;
          style?: NonNullable<Json>;
          template?: string | null;
          title?: string | null;
          updated_at?: string;
          user_edited?: boolean;
          user_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "cv_documents_based_on_fkey";
            columns: ["based_on"];
            isOneToOne: true;
            referencedRelation: "cv_documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cv_documents_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cv_documents_template_fkey";
            columns: ["template"];
            isOneToOne: false;
            referencedRelation: "cv_templates";
            referencedColumns: ["slug"];
          },
        ];
      };
      cv_templates: {
        Row: {
          active: boolean;
          ats_level: string;
          created_at: string;
          default_style: NonNullable<Json>;
          has_photo: boolean;
          id: string;
          layout: string;
          name: string;
          slug: string;
          sort: number;
          tier: string;
          updated_at: string;
          usage_count: number;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          ats_level: string;
          created_at?: string;
          default_style?: NonNullable<Json>;
          has_photo?: boolean;
          id?: string;
          layout: string;
          name: string;
          slug: string;
          sort?: number;
          tier?: string;
          updated_at?: string;
          usage_count?: number;
        };
        Update: {
          active?: boolean;
          ats_level?: string;
          created_at?: string;
          default_style?: NonNullable<Json>;
          has_photo?: boolean;
          id?: string;
          layout?: string;
          name?: string;
          slug?: string;
          sort?: number;
          tier?: string;
          updated_at?: string;
          usage_count?: number;
        };
        Relationships: [];
      };
      feature_flags: {
        Row: {
          created_at: string;
          description: string | null;
          enabled: boolean;
          key: string;
          label: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          enabled?: boolean;
          key: string;
          label: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          enabled?: boolean;
          key?: string;
          label?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      inbound_applications: {
        Row: {
          answers: NonNullable<Json>;
          application_id: string;
          candidate_city: string | null;
          candidate_email: string | null;
          candidate_id: string;
          candidate_name: string | null;
          candidate_phone: string | null;
          company_id: string;
          cover_letter: string | null;
          created_at: string;
          cv: NonNullable<Json>;
          cv_document_id: string | null;
          id: string;
          interview_at: string | null;
          interview_place: string | null;
          job_id: string;
          match_profile: NonNullable<Json>;
          note: string | null;
          seen_at: string | null;
          shared_at: string;
          similarity: number | null;
          status: string;
          status_changed_at: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          answers?: NonNullable<Json>;
          application_id: string;
          candidate_city?: string | null;
          candidate_email?: string | null;
          candidate_id: string;
          candidate_name?: string | null;
          candidate_phone?: string | null;
          company_id: string;
          cover_letter?: string | null;
          created_at?: string;
          cv: NonNullable<Json>;
          cv_document_id?: string | null;
          id?: string;
          interview_at?: string | null;
          interview_place?: string | null;
          job_id: string;
          match_profile?: NonNullable<Json>;
          note?: string | null;
          seen_at?: string | null;
          shared_at?: string;
          similarity?: number | null;
          status?: string;
          status_changed_at?: string;
          updated_at?: string;
        };
        Update: {
          answers?: NonNullable<Json>;
          application_id?: string;
          candidate_city?: string | null;
          candidate_email?: string | null;
          candidate_id?: string;
          candidate_name?: string | null;
          candidate_phone?: string | null;
          company_id?: string;
          cover_letter?: string | null;
          created_at?: string;
          cv?: NonNullable<Json>;
          cv_document_id?: string | null;
          id?: string;
          interview_at?: string | null;
          interview_place?: string | null;
          job_id?: string;
          match_profile?: NonNullable<Json>;
          note?: string | null;
          seen_at?: string | null;
          shared_at?: string;
          similarity?: number | null;
          status?: string;
          status_changed_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "inbound_applications_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: true;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inbound_applications_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inbound_applications_cv_document_id_fkey";
            columns: ["cv_document_id"];
            isOneToOne: false;
            referencedRelation: "cv_documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inbound_applications_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      job_matches: {
        Row: {
          created_at: string;
          dismiss_reason: string | null;
          dismissed_at: string | null;
          id: string;
          job_id: string;
          notified_at: string | null;
          reasons: NonNullable<Json>;
          score: number;
          seen_at: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          dismiss_reason?: string | null;
          dismissed_at?: string | null;
          id?: string;
          job_id: string;
          notified_at?: string | null;
          reasons?: NonNullable<Json>;
          score: number;
          seen_at?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          dismiss_reason?: string | null;
          dismissed_at?: string | null;
          id?: string;
          job_id?: string;
          notified_at?: string | null;
          reasons?: NonNullable<Json>;
          score?: number;
          seen_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "job_matches_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      job_sources: {
        Row: {
          created_at: string;
          id: string;
          kind: string;
          last_error: string | null;
          last_run_at: string | null;
          last_stats: Json | null;
          name: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind: string;
          last_error?: string | null;
          last_run_at?: string | null;
          last_stats?: Json | null;
          name: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: string;
          last_error?: string | null;
          last_run_at?: string | null;
          last_stats?: Json | null;
          name?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      jobs: {
        Row: {
          apply_email: string | null;
          apply_mode: string | null;
          apply_url: string | null;
          category: string | null;
          city: string | null;
          company: string | null;
          company_id: string | null;
          contact: string | null;
          contract_type: string | null;
          country: string;
          created_at: string;
          created_by: string | null;
          currency: string;
          description: string | null;
          embedding: string | null;
          enriched_at: string | null;
          experience_level: string | null;
          expires_at: string | null;
          external_id: string;
          fingerprint: string | null;
          id: string;
          is_suspicious: boolean;
          missions: string | null;
          owner_hidden_at: string | null;
          owner_id: string | null;
          published_at: string | null;
          questions: NonNullable<Json>;
          rejection_reason: string | null;
          requirements: string | null;
          salary_max: number | null;
          salary_min: number | null;
          scam_signals: string[];
          search: unknown;
          skills: string[];
          source_id: string;
          status: string;
          submitted_at: string | null;
          title: string;
          trust_score: number;
          updated_at: string;
          views_count: number;
          work_mode: string | null;
        };
        ComputedFields: never;
        Insert: {
          apply_email?: string | null;
          apply_mode?: string | null;
          apply_url?: string | null;
          category?: string | null;
          city?: string | null;
          company?: string | null;
          company_id?: string | null;
          contact?: string | null;
          contract_type?: string | null;
          country?: string;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          description?: string | null;
          embedding?: string | null;
          enriched_at?: string | null;
          experience_level?: string | null;
          expires_at?: string | null;
          external_id: string;
          fingerprint?: string | null;
          id?: string;
          is_suspicious?: boolean;
          missions?: string | null;
          owner_hidden_at?: string | null;
          owner_id?: string | null;
          published_at?: string | null;
          questions?: NonNullable<Json>;
          rejection_reason?: string | null;
          requirements?: string | null;
          salary_max?: number | null;
          salary_min?: number | null;
          scam_signals?: string[];
          search?: never;
          skills?: string[];
          source_id: string;
          status?: string;
          submitted_at?: string | null;
          title: string;
          trust_score?: number;
          updated_at?: string;
          views_count?: number;
          work_mode?: string | null;
        };
        Update: {
          apply_email?: string | null;
          apply_mode?: string | null;
          apply_url?: string | null;
          category?: string | null;
          city?: string | null;
          company?: string | null;
          company_id?: string | null;
          contact?: string | null;
          contract_type?: string | null;
          country?: string;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          description?: string | null;
          embedding?: string | null;
          enriched_at?: string | null;
          experience_level?: string | null;
          expires_at?: string | null;
          external_id?: string;
          fingerprint?: string | null;
          id?: string;
          is_suspicious?: boolean;
          missions?: string | null;
          owner_hidden_at?: string | null;
          owner_id?: string | null;
          published_at?: string | null;
          questions?: NonNullable<Json>;
          rejection_reason?: string | null;
          requirements?: string | null;
          salary_max?: number | null;
          salary_min?: number | null;
          scam_signals?: string[];
          search?: never;
          skills?: string[];
          source_id?: string;
          status?: string;
          submitted_at?: string | null;
          title?: string;
          trust_score?: number;
          updated_at?: string;
          views_count?: number;
          work_mode?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "jobs_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "jobs_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "job_sources";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          content: NonNullable<Json>;
          conversation_id: string;
          created_at: string;
          id: string;
          input_tokens: number | null;
          model: string | null;
          output_tokens: number | null;
          role: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          content: NonNullable<Json>;
          conversation_id: string;
          created_at?: string;
          id?: string;
          input_tokens?: number | null;
          model?: string | null;
          output_tokens?: number | null;
          role: string;
          updated_at?: string;
        };
        Update: {
          content?: NonNullable<Json>;
          conversation_id?: string;
          created_at?: string;
          id?: string;
          input_tokens?: number | null;
          model?: string | null;
          output_tokens?: number | null;
          role?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          dedupe_key: string | null;
          id: string;
          kind: string;
          read_at: string | null;
          title: string;
          updated_at: string;
          url: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          dedupe_key?: string | null;
          id?: string;
          kind: string;
          read_at?: string | null;
          title: string;
          updated_at?: string;
          url?: string | null;
          user_id: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          dedupe_key?: string | null;
          id?: string;
          kind?: string;
          read_at?: string | null;
          title?: string;
          updated_at?: string;
          url?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      payment_waitlist: {
        Row: {
          created_at: string;
          id: string;
          operator: string | null;
          plan: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          operator?: string | null;
          plan: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          operator?: string | null;
          plan?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payment_waitlist_plan_fkey";
            columns: ["plan"];
            isOneToOne: false;
            referencedRelation: "plans";
            referencedColumns: ["code"];
          },
        ];
      };
      payments: {
        Row: {
          amount_fcfa: number;
          created_at: string;
          id: string;
          operator: string | null;
          paid_at: string | null;
          plan: string;
          provider: string;
          provider_ref: string;
          raw: Json | null;
          receipt_number: number | null;
          status: string;
          subscription_id: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount_fcfa: number;
          created_at?: string;
          id?: string;
          operator?: string | null;
          paid_at?: string | null;
          plan: string;
          provider: string;
          provider_ref: string;
          raw?: Json | null;
          receipt_number?: number | null;
          status?: string;
          subscription_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount_fcfa?: number;
          created_at?: string;
          id?: string;
          operator?: string | null;
          paid_at?: string | null;
          plan?: string;
          provider?: string;
          provider_ref?: string;
          raw?: Json | null;
          receipt_number?: number | null;
          status?: string;
          subscription_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payments_plan_fkey";
            columns: ["plan"];
            isOneToOne: false;
            referencedRelation: "plans";
            referencedColumns: ["code"];
          },
          {
            foreignKeyName: "payments_subscription_id_fkey";
            columns: ["subscription_id"];
            isOneToOne: false;
            referencedRelation: "subscriptions";
            referencedColumns: ["id"];
          },
        ];
      };
      plans: {
        Row: {
          active: boolean;
          amount_fcfa: number;
          code: string;
          created_at: string;
          duration_days: number | null;
          features: NonNullable<Json>;
          highlight: boolean;
          id: string;
          limits: NonNullable<Json>;
          name: string;
          position: number;
          tagline: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          amount_fcfa: number;
          code: string;
          created_at?: string;
          duration_days?: number | null;
          features?: NonNullable<Json>;
          highlight?: boolean;
          id?: string;
          limits?: NonNullable<Json>;
          name: string;
          position?: number;
          tagline?: string | null;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          amount_fcfa?: number;
          code?: string;
          created_at?: string;
          duration_days?: number | null;
          features?: NonNullable<Json>;
          highlight?: boolean;
          id?: string;
          limits?: NonNullable<Json>;
          name?: string;
          position?: number;
          tagline?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      profile_items: {
        Row: {
          created_at: string;
          data: NonNullable<Json>;
          id: string;
          kind: string;
          position: number;
          profile_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          kind: string;
          position?: number;
          profile_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          kind?: string;
          position?: number;
          profile_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_items_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          availability: string | null;
          available_from: string | null;
          avatar_path: string | null;
          city: string | null;
          consent_ai_at: string | null;
          consent_visibility: boolean;
          contract_types: string[];
          created_at: string;
          education_level: string | null;
          embedding: string | null;
          full_name: string | null;
          id: string;
          is_test: boolean;
          matches_refreshed_at: string | null;
          mobility: string | null;
          notify_email: boolean;
          notify_new_jobs: boolean;
          notify_reminders: boolean;
          phone: string | null;
          prefs_updated_at: string | null;
          remote_ok: boolean;
          role: string;
          salary_expectation_fcfa: number | null;
          salary_max_fcfa: number | null;
          suspended_at: string | null;
          target_role: string | null;
          target_roles: string[];
          updated_at: string;
          user_id: string;
          years_experience: number | null;
        };
        ComputedFields: never;
        Insert: {
          availability?: string | null;
          available_from?: string | null;
          avatar_path?: string | null;
          city?: string | null;
          consent_ai_at?: string | null;
          consent_visibility?: boolean;
          contract_types?: string[];
          created_at?: string;
          education_level?: string | null;
          embedding?: string | null;
          full_name?: string | null;
          id?: string;
          is_test?: boolean;
          matches_refreshed_at?: string | null;
          mobility?: string | null;
          notify_email?: boolean;
          notify_new_jobs?: boolean;
          notify_reminders?: boolean;
          phone?: string | null;
          prefs_updated_at?: string | null;
          remote_ok?: boolean;
          role?: string;
          salary_expectation_fcfa?: number | null;
          salary_max_fcfa?: number | null;
          suspended_at?: string | null;
          target_role?: string | null;
          target_roles?: string[];
          updated_at?: string;
          user_id: string;
          years_experience?: number | null;
        };
        Update: {
          availability?: string | null;
          available_from?: string | null;
          avatar_path?: string | null;
          city?: string | null;
          consent_ai_at?: string | null;
          consent_visibility?: boolean;
          contract_types?: string[];
          created_at?: string;
          education_level?: string | null;
          embedding?: string | null;
          full_name?: string | null;
          id?: string;
          is_test?: boolean;
          matches_refreshed_at?: string | null;
          mobility?: string | null;
          notify_email?: boolean;
          notify_new_jobs?: boolean;
          notify_reminders?: boolean;
          phone?: string | null;
          prefs_updated_at?: string | null;
          remote_ok?: boolean;
          role?: string;
          salary_expectation_fcfa?: number | null;
          salary_max_fcfa?: number | null;
          suspended_at?: string | null;
          target_role?: string | null;
          target_roles?: string[];
          updated_at?: string;
          user_id?: string;
          years_experience?: number | null;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          auth: string;
          created_at: string;
          endpoint: string;
          id: string;
          p256dh: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          auth: string;
          created_at?: string;
          endpoint: string;
          id?: string;
          p256dh: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          auth?: string;
          created_at?: string;
          endpoint?: string;
          id?: string;
          p256dh?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      recruiter_messages: {
        Row: {
          application_id: string | null;
          body: string;
          created_at: string;
          id: string;
          inbound_id: string;
          read_at: string | null;
          sender_id: string | null;
          template: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          application_id?: string | null;
          body: string;
          created_at?: string;
          id?: string;
          inbound_id: string;
          read_at?: string | null;
          sender_id?: string | null;
          template?: string;
          updated_at?: string;
        };
        Update: {
          application_id?: string | null;
          body?: string;
          created_at?: string;
          id?: string;
          inbound_id?: string;
          read_at?: string | null;
          sender_id?: string | null;
          template?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recruiter_messages_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recruiter_messages_inbound_id_fkey";
            columns: ["inbound_id"];
            isOneToOne: false;
            referencedRelation: "inbound_applications";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_filters: {
        Row: {
          alert_checked_at: string | null;
          alert_email: boolean;
          alert_frequency: string;
          alert_push: boolean;
          created_at: string;
          filters: NonNullable<Json>;
          id: string;
          name: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          alert_checked_at?: string | null;
          alert_email?: boolean;
          alert_frequency?: string;
          alert_push?: boolean;
          created_at?: string;
          filters: NonNullable<Json>;
          id?: string;
          name: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          alert_checked_at?: string | null;
          alert_email?: boolean;
          alert_frequency?: string;
          alert_push?: boolean;
          created_at?: string;
          filters?: NonNullable<Json>;
          id?: string;
          name?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      saved_jobs: {
        Row: {
          created_at: string;
          id: string;
          job_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          job_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          job_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_jobs_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      subscriptions: {
        Row: {
          created_at: string;
          ends_at: string | null;
          expiry_notified_at: string | null;
          id: string;
          plan: string;
          starts_at: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ends_at?: string | null;
          expiry_notified_at?: string | null;
          id?: string;
          plan: string;
          starts_at?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          ends_at?: string | null;
          expiry_notified_at?: string | null;
          id?: string;
          plan?: string;
          starts_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_fkey";
            columns: ["plan"];
            isOneToOne: false;
            referencedRelation: "plans";
            referencedColumns: ["code"];
          },
        ];
      };
      testimonials: {
        Row: {
          city: string | null;
          consent_at: string;
          created_at: string;
          full_name: string;
          id: string;
          position: number;
          published: boolean;
          quote: string;
          role_label: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          city?: string | null;
          consent_at: string;
          created_at?: string;
          full_name: string;
          id?: string;
          position?: number;
          published?: boolean;
          quote: string;
          role_label?: string | null;
          updated_at?: string;
        };
        Update: {
          city?: string | null;
          consent_at?: string;
          created_at?: string;
          full_name?: string;
          id?: string;
          position?: number;
          published?: boolean;
          quote?: string;
          role_label?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      usage_counters: {
        Row: {
          agent_messages: number;
          cover_letters: number;
          created_at: string;
          cv_generations: number;
          external_offers: number;
          id: string;
          interview_feedback: number;
          matches_viewed: number;
          period_start: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          agent_messages?: number;
          cover_letters?: number;
          created_at?: string;
          cv_generations?: number;
          external_offers?: number;
          id?: string;
          interview_feedback?: number;
          matches_viewed?: number;
          period_start: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          agent_messages?: number;
          cover_letters?: number;
          created_at?: string;
          cv_generations?: number;
          external_offers?: number;
          id?: string;
          interview_feedback?: number;
          matches_viewed?: number;
          period_start?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_company_invitation: { Args: { p_token: string }; Returns: string };
      activate_payment: {
        Args: { p_check: Json; p_provider_ref: string };
        Returns: string;
      };
      admin_compliance: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_dashboard: {
        Args: { p_from: string; p_to: string };
        Returns: Json;
      };
      admin_overview: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_payments: {
        Args: { p_limit?: number; p_status?: string };
        Returns: {
          amount_fcfa: number;
          created_at: string;
          full_name: string;
          id: string;
          operator: string;
          paid_at: string;
          plan: string;
          provider: string;
          provider_ref: string;
          receipt_number: number;
          status: string;
        }[];
      };
      admin_set_company_status: {
        Args: { p_company_id: string; p_reason?: string; p_status: string };
        Returns: undefined;
      };
      admin_set_job_status: {
        Args: { p_job_id: string; p_reason?: string; p_status: string };
        Returns: undefined;
      };
      admin_set_role: {
        Args: { p_role: string; p_user_id: string };
        Returns: undefined;
      };
      admin_set_role_by_email: {
        Args: { p_email: string; p_role: string };
        Returns: undefined;
      };
      admin_set_suspended: {
        Args: { p_suspend: boolean; p_user_id: string };
        Returns: undefined;
      };
      admin_system: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_team: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          email: string;
          full_name: string;
          has_mfa: boolean;
          role: string;
          suspended_at: string;
          user_id: string;
        }[];
      };
      admin_update_plan: {
        Args: {
          p_active: boolean;
          p_amount_fcfa: number;
          p_code: string;
          p_duration_days: number;
          p_features: Json;
          p_highlight: boolean;
          p_limits: Json;
          p_name: string;
          p_position: number;
          p_tagline: string;
        };
        Returns: undefined;
      };
      admin_users: {
        Args: { p_limit?: number; p_search?: string };
        Returns: {
          applications: number;
          city: string;
          created_at: string;
          full_name: string;
          has_cv: boolean;
          plan: string;
          role: string;
          suspended_at: string;
          user_id: string;
        }[];
      };
      admin_waitlist: {
        Args: Record<PropertyKey, never>;
        Returns: {
          city: string;
          created_at: string;
          full_name: string;
          operator: string;
          plan: string;
        }[];
      };
      apply_via_jobradar: {
        Args: { p_answers?: string[]; p_job_id: string };
        Returns: string;
      };
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      fail_payment: {
        Args: { p_check: Json; p_provider_ref: string };
        Returns: string;
      };
      hit_rate_limit: {
        Args: { p_action: string; p_max: number; p_window_seconds: number };
        Returns: boolean;
      };
      job_applicant_counts: {
        Args: { p_job_ids: string[] };
        Returns: {
          applicants: number;
          job_id: string;
        }[];
      };
      log_admin_action: {
        Args: { p_action: string; p_meta?: Json; p_target: string };
        Returns: undefined;
      };
      match_jobs: {
        Args: { p_job_ids?: string[]; p_limit?: number; p_user_id: string };
        Returns: {
          job_id: string;
          similarity: number;
        }[];
      };
      record_data_export: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      record_job_view: { Args: { p_job_id: string }; Returns: undefined };
      recruiter_job_action: {
        Args: { p_action: string; p_days?: number; p_job_id: string };
        Returns: undefined;
      };
      register_company: {
        Args: {
          p_city: string;
          p_full_name: string;
          p_job_title: string;
          p_name: string;
          p_phone: string;
          p_rccm: string;
          p_sector: string;
          p_size: string;
          p_website: string;
        };
        Returns: string;
      };
      save_push_subscription: {
        Args: { p_auth: string; p_endpoint: string; p_p256dh: string };
        Returns: undefined;
      };
      shared_cv: { Args: { p_token: string }; Returns: Json };
      start_payment: {
        Args: { p_operator: string; p_plan: string; p_provider: string };
        Returns: {
          amount_fcfa: number;
          id: string;
          provider_ref: string;
        }[];
      };
      submit_job: { Args: { p_job_id: string }; Returns: string };
      use_quota: {
        Args: { p_dry_run?: boolean; p_kind: string };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Relationship = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne?: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

export type AppRole = "employee" | "employer_admin" | "care_coordinator";
export type ProjectStatus = "Idea" | "Building" | "Launched";
export type MembershipStatus = "active" | "invited" | "suspended";
export type BenefitPlanStatus = "draft" | "active" | "retired";
export type EnrollmentStatus = "pending" | "active" | "terminated";
export type AppointmentStatus = "scheduled" | "completed" | "cancelled" | "no_show";
export type ClaimStatus = "draft" | "submitted" | "in_review" | "approved" | "denied" | "paid";

export type Database = {
  public: {
    Tables: {
      projects: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          status: ProjectStatus;
          progress: number;
          owner_id: string | null;
          owner_name: string | null;
          is_demo: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          status?: ProjectStatus;
          progress?: number;
          owner_id?: string | null;
          owner_name?: string | null;
          is_demo?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string | null;
          status?: ProjectStatus;
          progress?: number;
          owner_id?: string | null;
          owner_name?: string | null;
          is_demo?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "projects_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      project_updates: {
        Row: {
          id: string;
          project_id: string;
          event: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          event: string;
          created_at?: string;
        };
        Update: {
          project_id?: string;
          event?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "project_updates_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organizations_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      memberships: {
        Row: {
          id: string;
          organization_id: string;
          profile_id: string;
          role: AppRole;
          status: MembershipStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          profile_id: string;
          role: AppRole;
          status?: MembershipStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          role?: AppRole;
          status?: MembershipStatus;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "memberships_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "memberships_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      employee_profiles: {
        Row: {
          id: string;
          organization_id: string;
          profile_id: string;
          employee_number: string;
          date_of_birth: string | null;
          phone: string | null;
          department: string | null;
          job_title: string | null;
          hire_date: string | null;
          eligibility_status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          profile_id: string;
          employee_number: string;
          date_of_birth?: string | null;
          phone?: string | null;
          department?: string | null;
          job_title?: string | null;
          hire_date?: string | null;
          eligibility_status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          employee_number?: string;
          date_of_birth?: string | null;
          phone?: string | null;
          department?: string | null;
          job_title?: string | null;
          hire_date?: string | null;
          eligibility_status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "employee_profiles_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "employee_profiles_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      providers: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          provider_type: string;
          specialty: string | null;
          email: string | null;
          phone: string | null;
          city: string | null;
          state: string | null;
          accepting_new_patients: boolean;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          provider_type: string;
          specialty?: string | null;
          email?: string | null;
          phone?: string | null;
          city?: string | null;
          state?: string | null;
          accepting_new_patients?: boolean;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          provider_type?: string;
          specialty?: string | null;
          email?: string | null;
          phone?: string | null;
          city?: string | null;
          state?: string | null;
          accepting_new_patients?: boolean;
          metadata?: Json;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "providers_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      benefit_plans: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          plan_code: string | null;
          plan_type: string;
          carrier_name: string;
          status: BenefitPlanStatus;
          coverage_start_date: string;
          coverage_end_date: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          plan_code?: string | null;
          plan_type: string;
          carrier_name: string;
          status?: BenefitPlanStatus;
          coverage_start_date: string;
          coverage_end_date?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          plan_code?: string | null;
          plan_type?: string;
          carrier_name?: string;
          status?: BenefitPlanStatus;
          coverage_start_date?: string;
          coverage_end_date?: string | null;
          metadata?: Json;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "benefit_plans_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      benefit_enrollments: {
        Row: {
          id: string;
          benefit_plan_id: string;
          employee_profile_id: string;
          status: EnrollmentStatus;
          coverage_level: string;
          effective_date: string;
          termination_date: string | null;
          member_number: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          benefit_plan_id: string;
          employee_profile_id: string;
          status?: EnrollmentStatus;
          coverage_level?: string;
          effective_date: string;
          termination_date?: string | null;
          member_number?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: EnrollmentStatus;
          coverage_level?: string;
          effective_date?: string;
          termination_date?: string | null;
          member_number?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "benefit_enrollments_benefit_plan_id_fkey";
            columns: ["benefit_plan_id"];
            isOneToOne: false;
            referencedRelation: "benefit_plans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "benefit_enrollments_employee_profile_id_fkey";
            columns: ["employee_profile_id"];
            isOneToOne: false;
            referencedRelation: "employee_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      appointments: {
        Row: {
          id: string;
          employee_profile_id: string;
          provider_id: string;
          care_coordinator_membership_id: string | null;
          created_by: string;
          appointment_type: string;
          scheduled_at: string;
          ends_at: string | null;
          status: AppointmentStatus;
          location: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_profile_id: string;
          provider_id: string;
          care_coordinator_membership_id?: string | null;
          created_by: string;
          appointment_type: string;
          scheduled_at: string;
          ends_at?: string | null;
          status?: AppointmentStatus;
          location?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          employee_profile_id?: string;
          provider_id?: string;
          care_coordinator_membership_id?: string | null;
          appointment_type?: string;
          scheduled_at?: string;
          ends_at?: string | null;
          status?: AppointmentStatus;
          location?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "appointments_care_coordinator_membership_id_fkey";
            columns: ["care_coordinator_membership_id"];
            isOneToOne: false;
            referencedRelation: "memberships";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_employee_profile_id_fkey";
            columns: ["employee_profile_id"];
            isOneToOne: false;
            referencedRelation: "employee_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      claims: {
        Row: {
          id: string;
          employee_profile_id: string;
          benefit_enrollment_id: string | null;
          provider_id: string | null;
          appointment_id: string | null;
          created_by: string;
          claim_number: string;
          status: ClaimStatus;
          service_date: string;
          submitted_at: string | null;
          amount_cents: number;
          approved_amount_cents: number;
          currency: string;
          diagnosis_code: string | null;
          procedure_code: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_profile_id: string;
          benefit_enrollment_id?: string | null;
          provider_id?: string | null;
          appointment_id?: string | null;
          created_by: string;
          claim_number: string;
          status?: ClaimStatus;
          service_date: string;
          submitted_at?: string | null;
          amount_cents: number;
          approved_amount_cents?: number;
          currency?: string;
          diagnosis_code?: string | null;
          procedure_code?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          benefit_enrollment_id?: string | null;
          provider_id?: string | null;
          appointment_id?: string | null;
          status?: ClaimStatus;
          service_date?: string;
          submitted_at?: string | null;
          amount_cents?: number;
          approved_amount_cents?: number;
          currency?: string;
          diagnosis_code?: string | null;
          procedure_code?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "claims_appointment_id_fkey";
            columns: ["appointment_id"];
            isOneToOne: false;
            referencedRelation: "appointments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "claims_benefit_enrollment_id_fkey";
            columns: ["benefit_enrollment_id"];
            isOneToOne: false;
            referencedRelation: "benefit_enrollments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "claims_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "claims_employee_profile_id_fkey";
            columns: ["employee_profile_id"];
            isOneToOne: false;
            referencedRelation: "employee_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "claims_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      claim_documents: {
        Row: {
          id: string;
          claim_id: string;
          uploaded_by: string;
          document_type: string;
          file_name: string;
          storage_path: string;
          mime_type: string | null;
          size_bytes: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          claim_id: string;
          uploaded_by: string;
          document_type: string;
          file_name: string;
          storage_path: string;
          mime_type?: string | null;
          size_bytes?: number;
          created_at?: string;
        };
        Update: {
          document_type?: string;
          file_name?: string;
          storage_path?: string;
          mime_type?: string | null;
          size_bytes?: number;
        };
        Relationships: [
          {
            foreignKeyName: "claim_documents_claim_id_fkey";
            columns: ["claim_id"];
            isOneToOne: false;
            referencedRelation: "claims";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "claim_documents_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      project_status: ProjectStatus;
      app_role: AppRole;
      membership_status: MembershipStatus;
      benefit_plan_status: BenefitPlanStatus;
      enrollment_status: EnrollmentStatus;
      appointment_status: AppointmentStatus;
      claim_status: ClaimStatus;
    };
  };
};

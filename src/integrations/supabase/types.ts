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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      fiches_attente: {
        Row: {
          created_at: string
          enfants: string | null
          group_ids: string[]
          id: string
          nom: string | null
          notes: string | null
          parent_nom: string | null
          parent_telephone: string | null
          parent_user_id: string | null
          parent2_nom: string | null
          parent2_telephone: string | null
          prenom: string
          refus: string[]
          relie_a: string | null
          relie_le: string | null
          role: string
          statut: string
          telephone: string | null
        }
        Insert: {
          created_at?: string
          enfants?: string | null
          group_ids?: string[]
          id?: string
          nom?: string | null
          notes?: string | null
          parent_nom?: string | null
          parent_telephone?: string | null
          parent_user_id?: string | null
          parent2_nom?: string | null
          parent2_telephone?: string | null
          prenom: string
          refus?: string[]
          relie_a?: string | null
          relie_le?: string | null
          role?: string
          statut?: string
          telephone?: string | null
        }
        Update: {
          created_at?: string
          enfants?: string | null
          group_ids?: string[]
          id?: string
          nom?: string | null
          notes?: string | null
          parent_nom?: string | null
          parent_telephone?: string | null
          parent_user_id?: string | null
          parent2_nom?: string | null
          parent2_telephone?: string | null
          prenom?: string
          refus?: string[]
          relie_a?: string | null
          relie_le?: string | null
          role?: string
          statut?: string
          telephone?: string | null
        }
        Relationships: []
      }
      carnet_lectures: {
        Row: {
          id: string
          lu_le: string
          message_id: string
          reponse: string | null
          reponse_le: string | null
          role: string
          user_id: string
        }
        Insert: {
          id?: string
          lu_le?: string
          message_id: string
          reponse?: string | null
          reponse_le?: string | null
          role?: string
          user_id: string
        }
        Update: {
          id?: string
          lu_le?: string
          message_id?: string
          reponse?: string | null
          reponse_le?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "carnet_lectures_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "carnet_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      carnet_messages: {
        Row: {
          auteur: string | null
          cible: string
          created_at: string
          emoji: string
          envoyer_le: string
          epingle: boolean
          group_ids: string[]
          id: string
          lien: string | null
          notifie_le: string | null
          piece_nom: string | null
          piece_type: string | null
          piece_url: string | null
          relance: boolean
          relance_le: string | null
          signature: boolean
          student_ids: string[]
          texte: string
          titre: string
          updated_at: string
        }
        Insert: {
          auteur?: string | null
          cible?: string
          created_at?: string
          emoji?: string
          envoyer_le?: string
          epingle?: boolean
          group_ids?: string[]
          id?: string
          lien?: string | null
          notifie_le?: string | null
          piece_nom?: string | null
          piece_type?: string | null
          piece_url?: string | null
          relance?: boolean
          relance_le?: string | null
          signature?: boolean
          student_ids?: string[]
          texte?: string
          titre: string
          updated_at?: string
        }
        Update: {
          auteur?: string | null
          cible?: string
          created_at?: string
          emoji?: string
          envoyer_le?: string
          epingle?: boolean
          group_ids?: string[]
          id?: string
          lien?: string | null
          notifie_le?: string | null
          piece_nom?: string | null
          piece_type?: string | null
          piece_url?: string | null
          relance?: boolean
          relance_le?: string | null
          signature?: boolean
          student_ids?: string[]
          texte?: string
          titre?: string
          updated_at?: string
        }
        Relationships: []
      }
      carnet_modeles: {
        Row: {
          created_at: string
          emoji: string
          id: string
          position: number
          texte: string
          titre: string
        }
        Insert: {
          created_at?: string
          emoji?: string
          id?: string
          position?: number
          texte: string
          titre: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          position?: number
          texte?: string
          titre?: string
        }
        Relationships: []
      }
      compagnons: {
        Row: { derniere_croissance: string | null; niveau: number; updated_at: string; user_id: string }
        Insert: { derniere_croissance?: string | null; niveau?: number; updated_at?: string; user_id: string }
        Update: { derniere_croissance?: string | null; niveau?: number; updated_at?: string; user_id?: string }
        Relationships: []
      }
      convocation_modeles: {
        Row: {
          created_at: string
          id: string
          position: number
          texte: string
          titre: string
        }
        Insert: {
          created_at?: string
          id?: string
          position?: number
          texte: string
          titre: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          texte?: string
          titre?: string
        }
        Relationships: []
      }
      convocation_programmations: {
        Row: {
          actif: boolean
          cible: string
          created_at: string
          dernier_envoi: string | null
          dernier_rappel: string | null
          group_ids: string[]
          heure: string
          id: string
          jour: number
          rappel_veille: boolean
          sauter_vacances: boolean
          student_ids: string[]
          texte: string
        }
        Insert: {
          actif?: boolean
          cible?: string
          created_at?: string
          dernier_envoi?: string | null
          dernier_rappel?: string | null
          group_ids?: string[]
          heure: string
          id?: string
          jour: number
          rappel_veille?: boolean
          sauter_vacances?: boolean
          student_ids?: string[]
          texte: string
        }
        Update: {
          actif?: boolean
          cible?: string
          created_at?: string
          dernier_envoi?: string | null
          dernier_rappel?: string | null
          group_ids?: string[]
          heure?: string
          id?: string
          jour?: number
          rappel_veille?: boolean
          sauter_vacances?: boolean
          student_ids?: string[]
          texte?: string
        }
        Relationships: []
      }
      convocations: {
        Row: {
          canal: string
          cours_le: string | null
          destinataire: string | null
          envoi_id: string
          envoye_le: string
          group_id: string | null
          id: string
          programmation_id: string | null
          repondu_le: string | null
          reponse: string | null
          student_id: string
          texte: string
        }
        Insert: {
          canal: string
          cours_le?: string | null
          destinataire?: string | null
          envoi_id: string
          envoye_le?: string
          group_id?: string | null
          id?: string
          programmation_id?: string | null
          repondu_le?: string | null
          reponse?: string | null
          student_id: string
          texte: string
        }
        Update: {
          canal?: string
          cours_le?: string | null
          destinataire?: string | null
          envoi_id?: string
          envoye_le?: string
          group_id?: string | null
          id?: string
          programmation_id?: string | null
          repondu_le?: string | null
          reponse?: string | null
          student_id?: string
          texte?: string
        }
        Relationships: []
      }
      alphabet_group_unlocks: {
        Row: {
          created_at: string
          created_by: string | null
          group_id: string
          id: string
          letter_id: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          group_id: string
          id?: string
          letter_id: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          group_id?: string
          id?: string
          letter_id?: number
        }
        Relationships: []
      }
      cartes_journal: {
        Row: {
          carte: string
          cree_le: string
          id: string
          module_id: string | null
          par: string | null
          quoi: string
        }
        Insert: {
          carte: string
          cree_le?: string
          id?: string
          module_id?: string | null
          par?: string | null
          quoi: string
        }
        Update: {
          carte?: string
          cree_le?: string
          id?: string
          module_id?: string | null
          par?: string | null
          quoi?: string
        }
        Relationships: []
      }
      absence_justifications: {
        Row: {
          course_date: string
          created_at: string
          declared_by: string | null
          declared_label: string | null
          id: string
          reason: string | null
          student_id: string
        }
        Insert: {
          course_date: string
          created_at?: string
          declared_by?: string | null
          declared_label?: string | null
          id?: string
          reason?: string | null
          student_id: string
        }
        Update: {
          course_date?: string
          created_at?: string
          declared_by?: string | null
          declared_label?: string | null
          id?: string
          reason?: string | null
          student_id?: string
        }
        Relationships: []
      }
      admin_card_order: {
        Row: {
          card_key: string | null
          card_order: Json | null
          created_at: string | null
          display_order: number | null
          id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          card_key?: string | null
          card_order?: Json | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          card_key?: string | null
          card_order?: Json | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      admin_conversations: {
        Row: {
          admin_id: string | null
          created_at: string | null
          id: string
          last_message: string | null
          last_message_at: string | null
          messages: Json | null
          topic: string | null
          unread_count: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          admin_id?: string | null
          created_at?: string | null
          id?: string
          last_message?: string | null
          last_message_at?: string | null
          messages?: Json | null
          topic?: string | null
          unread_count?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          admin_id?: string | null
          created_at?: string | null
          id?: string
          last_message?: string | null
          last_message_at?: string | null
          messages?: Json | null
          topic?: string | null
          unread_count?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      admin_task_templates: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          next_course: boolean
          title: string
          to_bring: boolean
          to_prepare: boolean
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          next_course?: boolean
          title: string
          to_bring?: boolean
          to_prepare?: boolean
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          next_course?: boolean
          title?: string
          to_bring?: boolean
          to_prepare?: boolean
        }
        Relationships: []
      }
      memos_perso: {
        Row: {
          created_at: string
          fait: boolean
          fait_le: string | null
          id: string
          owner_id: string
          position: number
          texte: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          fait?: boolean
          fait_le?: string | null
          id?: string
          owner_id?: string
          position?: number
          texte: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          fait?: boolean
          fait_le?: string | null
          id?: string
          owner_id?: string
          position?: number
          texte?: string
          updated_at?: string
        }
        Relationships: []
      }
      admin_tasks: {
        Row: {
          attachments: Json
          carried: number
          created_at: string
          created_by: string | null
          done: boolean
          done_at: string | null
          due_date: string | null
          group_id: string | null
          id: string
          next_course: boolean
          position: number
          recurrence: string | null
          remind_at: string | null
          reminded_at: string | null
          student_id: string | null
          title: string
          to_bring: boolean
          to_prepare: boolean
          updated_at: string
          urgent: boolean
        }
        Insert: {
          attachments?: Json
          carried?: number
          created_at?: string
          created_by?: string | null
          done?: boolean
          done_at?: string | null
          due_date?: string | null
          group_id?: string | null
          id?: string
          next_course?: boolean
          position?: number
          recurrence?: string | null
          remind_at?: string | null
          reminded_at?: string | null
          student_id?: string | null
          title: string
          to_bring?: boolean
          to_prepare?: boolean
          updated_at?: string
          urgent?: boolean
        }
        Update: {
          attachments?: Json
          carried?: number
          created_at?: string
          created_by?: string | null
          done?: boolean
          done_at?: string | null
          due_date?: string | null
          group_id?: string | null
          id?: string
          next_course?: boolean
          position?: number
          recurrence?: string | null
          remind_at?: string | null
          reminded_at?: string | null
          student_id?: string | null
          title?: string
          to_bring?: boolean
          to_prepare?: boolean
          updated_at?: string
          urgent?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "admin_tasks_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      allah_name_media: {
        Row: {
          created_at: string
          display_order: number
          file_name: string | null
          file_url: string
          id: string
          media_type: string
          name_id: number
        }
        Insert: {
          created_at?: string
          display_order?: number
          file_name?: string | null
          file_url: string
          id?: string
          media_type: string
          name_id: number
        }
        Update: {
          created_at?: string
          display_order?: number
          file_name?: string | null
          file_url?: string
          id?: string
          media_type?: string
          name_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "allah_name_media_name_id_fkey"
            columns: ["name_id"]
            isOneToOne: false
            referencedRelation: "allah_names"
            referencedColumns: ["id"]
          },
        ]
      }
      allah_names_version_eleve: {
        Row: {
          updated_at: string
          user_id: string
          version: string
        }
        Insert: {
          updated_at?: string
          user_id: string
          version?: string
        }
        Update: {
          updated_at?: string
          user_id?: string
          version?: string
        }
        Relationships: []
      }
      allah_names: {
        Row: {
          audio_url: string | null
          created_at: string | null
          display_order: number | null
          explanation: string | null
          fiche_a_relire: boolean
          fiche_adulte: Json | null
          fiche_enfant: Json | null
          fiche_autres_references: string | null
          fiche_divergences: string | null
          fiche_explication: string | null
          fiche_invocation_arabe: string | null
          fiche_invocation_degre: string | null
          fiche_invocation_degre_note: string | null
          fiche_invocation_francais: string | null
          fiche_invocation_personnelle: boolean
          fiche_invocation_phonetique: string | null
          fiche_invocation_reference: string | null
          fiche_moment: string | null
          fiche_note_relecture: string | null
          fiche_preuve_arabe: string | null
          fiche_preuve_degre: string | null
          fiche_preuve_degre_note: string | null
          fiche_preuve_francais: string | null
          fiche_preuve_reference: string | null
          fiche_preuve_type: string | null
          fiche_relue_le: string | null
          fiche_signification: string | null
          fiche_statut_nom: string | null
          id: number
          image_cadrage: Json | null
          image_url: string | null
          name_arabic: string
          name_french: string
          transliteration: string | null
        }
        Insert: {
          audio_url?: string | null
          created_at?: string | null
          display_order?: number | null
          explanation?: string | null
          fiche_a_relire?: boolean
          fiche_adulte?: Json | null
          fiche_enfant?: Json | null
          fiche_autres_references?: string | null
          fiche_divergences?: string | null
          fiche_explication?: string | null
          fiche_invocation_arabe?: string | null
          fiche_invocation_degre?: string | null
          fiche_invocation_degre_note?: string | null
          fiche_invocation_francais?: string | null
          fiche_invocation_personnelle?: boolean
          fiche_invocation_phonetique?: string | null
          fiche_invocation_reference?: string | null
          fiche_moment?: string | null
          fiche_note_relecture?: string | null
          fiche_preuve_arabe?: string | null
          fiche_preuve_degre?: string | null
          fiche_preuve_degre_note?: string | null
          fiche_preuve_francais?: string | null
          fiche_preuve_reference?: string | null
          fiche_preuve_type?: string | null
          fiche_relue_le?: string | null
          fiche_signification?: string | null
          fiche_statut_nom?: string | null
          id?: number
          image_cadrage?: Json | null
          image_url?: string | null
          name_arabic: string
          name_french: string
          transliteration?: string | null
        }
        Update: {
          audio_url?: string | null
          created_at?: string | null
          display_order?: number | null
          explanation?: string | null
          fiche_a_relire?: boolean
          fiche_adulte?: Json | null
          fiche_enfant?: Json | null
          fiche_autres_references?: string | null
          fiche_divergences?: string | null
          fiche_explication?: string | null
          fiche_invocation_arabe?: string | null
          fiche_invocation_degre?: string | null
          fiche_invocation_degre_note?: string | null
          fiche_invocation_francais?: string | null
          fiche_invocation_personnelle?: boolean
          fiche_invocation_phonetique?: string | null
          fiche_invocation_reference?: string | null
          fiche_moment?: string | null
          fiche_note_relecture?: string | null
          fiche_preuve_arabe?: string | null
          fiche_preuve_degre?: string | null
          fiche_preuve_degre_note?: string | null
          fiche_preuve_francais?: string | null
          fiche_preuve_reference?: string | null
          fiche_preuve_type?: string | null
          fiche_relue_le?: string | null
          fiche_signification?: string | null
          fiche_statut_nom?: string | null
          id?: number
          image_cadrage?: Json | null
          image_url?: string | null
          name_arabic?: string
          name_french?: string
          transliteration?: string | null
        }
        Relationships: []
      }
      alphabet_admin_unlocks: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          letter_id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          letter_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          letter_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alphabet_admin_unlocks_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "alphabet_letters"
            referencedColumns: ["id"]
          },
        ]
      }
      alphabet_content: {
        Row: {
          content_type: string
          created_at: string | null
          display_order: number | null
          file_name: string | null
          file_url: string
          id: string
          letter_id: number
          uploaded_by: string | null
        }
        Insert: {
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url: string
          id?: string
          letter_id: number
          uploaded_by?: string | null
        }
        Update: {
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url?: string
          id?: string
          letter_id?: number
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alphabet_content_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "alphabet_letters"
            referencedColumns: ["id"]
          },
        ]
      }
      alphabet_game_scores: {
        Row: {
          created_at: string
          game: string
          id: string
          missed: number[]
          played_on: string
          score: number
          total: number
          user_id: string
        }
        Insert: {
          created_at?: string
          game: string
          id?: string
          missed?: number[]
          played_on?: string
          score: number
          total: number
          user_id: string
        }
        Update: {
          created_at?: string
          game?: string
          id?: string
          missed?: number[]
          played_on?: string
          score?: number
          total?: number
          user_id?: string
        }
        Relationships: []
      }
      alphabet_letters: {
        Row: {
          audio_url: string | null
          audio_vowels_url: string | null
          created_at: string | null
          display_order: number | null
          id: number
          letter_arabic: string
          name_arabic: string
          name_french: string
          position_final: string | null
          position_initial: string | null
          position_isolated: string | null
          position_medial: string | null
        }
        Insert: {
          audio_url?: string | null
          audio_vowels_url?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: number
          letter_arabic: string
          name_arabic: string
          name_french: string
          position_final?: string | null
          position_initial?: string | null
          position_isolated?: string | null
          position_medial?: string | null
        }
        Update: {
          audio_url?: string | null
          audio_vowels_url?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: number
          letter_arabic?: string
          name_arabic?: string
          name_french?: string
          position_final?: string | null
          position_initial?: string | null
          position_isolated?: string | null
          position_medial?: string | null
        }
        Relationships: []
      }
      alphabet_line_models: {
        Row: {
          audio_url: string
          id: string
          letter_id: number
          line_key: string
          updated_at: string
        }
        Insert: {
          audio_url: string
          id?: string
          letter_id: number
          line_key: string
          updated_at?: string
        }
        Update: {
          audio_url?: string
          id?: string
          letter_id?: number
          line_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alphabet_line_models_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "alphabet_letters"
            referencedColumns: ["id"]
          },
        ]
      }
      alphabet_submissions: {
        Row: {
          admin_audio_url: string | null
          admin_comment: string | null
          audio_url: string | null
          created_at: string
          id: string
          kind: string
          letter_id: number
          line_key: string | null
          reviewed_at: string | null
          status: string
          student_id: string
        }
        Insert: {
          admin_audio_url?: string | null
          admin_comment?: string | null
          audio_url?: string | null
          created_at?: string
          id?: string
          kind: string
          letter_id: number
          line_key?: string | null
          reviewed_at?: string | null
          status?: string
          student_id: string
        }
        Update: {
          admin_audio_url?: string | null
          admin_comment?: string | null
          audio_url?: string | null
          created_at?: string
          id?: string
          kind?: string
          letter_id?: number
          line_key?: string | null
          reviewed_at?: string | null
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alphabet_submissions_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "alphabet_letters"
            referencedColumns: ["id"]
          },
        ]
      }
      alphabet_trace_stars: {
        Row: {
          created_at: string
          form: number
          letter_id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          form: number
          letter_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          form?: number
          letter_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alphabet_trace_stars_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "alphabet_letters"
            referencedColumns: ["id"]
          },
        ]
      }
      app_appearance: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      app_logs: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          id: string
          is_read: boolean | null
          level: string | null
          resolved_at: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          id?: string
          is_read?: boolean | null
          level?: string | null
          resolved_at?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          is_read?: boolean | null
          level?: string | null
          resolved_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      app_versions: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_current: boolean | null
          label: string
          snapshot: Json | null
          version_number: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_current?: boolean | null
          label: string
          snapshot?: Json | null
          version_number: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_current?: boolean | null
          label?: string
          snapshot?: Json | null
          version_number?: string
        }
        Relationships: []
      }
      attendance_records: {
        Row: {
          absence_alert_sent_at: string | null
          created_at: string | null
          date: string
          id: string
          marked_by: string | null
          message_seen_at: string | null
          notes: string | null
          send_message: boolean
          status: string
          user_id: string
        }
        Insert: {
          absence_alert_sent_at?: string | null
          created_at?: string | null
          date?: string
          id?: string
          marked_by?: string | null
          message_seen_at?: string | null
          notes?: string | null
          send_message?: boolean
          status?: string
          user_id: string
        }
        Update: {
          absence_alert_sent_at?: string | null
          created_at?: string | null
          date?: string
          id?: string
          marked_by?: string | null
          message_seen_at?: string | null
          notes?: string | null
          send_message?: boolean
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      attendance_sessions: {
        Row: {
          created_at: string
          created_by: string | null
          date: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          date: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          date?: string
        }
        Relationships: []
      }
      auto_reminder_logs: {
        Row: {
          created_at: string
          kind: string
          sent_on: string
        }
        Insert: {
          created_at?: string
          kind: string
          sent_on: string
        }
        Update: {
          created_at?: string
          kind?: string
          sent_on?: string
        }
        Relationships: []
      }
      behavior_marks: {
        Row: {
          course_date: string
          created_at: string
          kind: string
          marked_by: string | null
          student_id: string
        }
        Insert: {
          course_date: string
          created_at?: string
          kind: string
          marked_by?: string | null
          student_id: string
        }
        Update: {
          course_date?: string
          created_at?: string
          kind?: string
          marked_by?: string | null
          student_id?: string
        }
        Relationships: []
      }
      bilan_envois: {
        Row: {
          canal: string
          destinataire: string
          id: string
          report_id: string
          sent_at: string
          sent_by: string | null
          student_id: string
        }
        Insert: {
          canal: string
          destinataire: string
          id?: string
          report_id: string
          sent_at?: string
          sent_by?: string | null
          student_id: string
        }
        Update: {
          canal?: string
          destinataire?: string
          id?: string
          report_id?: string
          sent_at?: string
          sent_by?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bilan_envois_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "student_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      bilan_reads: {
        Row: {
          label: string
          read_at: string
          report_id: string
        }
        Insert: {
          label: string
          read_at?: string
          report_id: string
        }
        Update: {
          label?: string
          read_at?: string
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bilan_reads_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "student_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      connexion_logs: {
        Row: {
          created_at: string | null
          id: string
          ip_address: string | null
          login_at: string | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          ip_address?: string | null
          login_at?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          ip_address?: string | null
          login_at?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      coran_progress: {
        Row: {
          data: Json
          id: string
          key: string
          kind: string
          updated_at: string
          user_id: string
        }
        Insert: {
          data?: Json
          id?: string
          key: string
          kind: string
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: Json
          id?: string
          key?: string
          kind?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      coran_reminder_logs: {
        Row: {
          sent_on: string
          user_id: string
        }
        Insert: {
          sent_on: string
          user_id: string
        }
        Update: {
          sent_on?: string
          user_id?: string
        }
        Relationships: []
      }
      coran_vocabulaire: {
        Row: {
          cle: string | null
          couleur: string | null
          created_at: string
          emoji: string | null
          group_ids: string[]
          id: string
          mode: string
          page_debut: number | null
          page_fin: number | null
          parent_id: string | null
          pdf_url: string | null
          position: number
          titre: string
          updated_at: string
          user_ids: string[]
        }
        Insert: {
          cle?: string | null
          couleur?: string | null
          created_at?: string
          emoji?: string | null
          group_ids?: string[]
          id?: string
          mode?: string
          page_debut?: number | null
          page_fin?: number | null
          parent_id?: string | null
          pdf_url?: string | null
          position?: number
          titre: string
          updated_at?: string
          user_ids?: string[]
        }
        Update: {
          cle?: string | null
          couleur?: string | null
          created_at?: string
          emoji?: string | null
          group_ids?: string[]
          id?: string
          mode?: string
          page_debut?: number | null
          page_fin?: number | null
          parent_id?: string | null
          pdf_url?: string | null
          position?: number
          titre?: string
          updated_at?: string
          user_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "coran_vocabulaire_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "coran_vocabulaire"
            referencedColumns: ["id"]
          },
        ]
      }
      course_ready: {
        Row: {
          course_date: string
          ready_at: string
          student_id: string
        }
        Insert: {
          course_date: string
          ready_at?: string
          student_id: string
        }
        Update: {
          course_date?: string
          ready_at?: string
          student_id?: string
        }
        Relationships: []
      }
      crash_alert_settings: {
        Row: {
          id: number
          interval_hours: number
          last_sent_at: string | null
          until_at: string | null
          updated_at: string
        }
        Insert: {
          id?: number
          interval_hours?: number
          last_sent_at?: string | null
          until_at?: string | null
          updated_at?: string
        }
        Update: {
          id?: number
          interval_hours?: number
          last_sent_at?: string | null
          until_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      daily_goals: {
        Row: {
          day: string
          done_at: string
          label: string | null
          student_id: string
        }
        Insert: {
          day: string
          done_at?: string
          label?: string | null
          student_id: string
        }
        Update: {
          day?: string
          done_at?: string
          label?: string | null
          student_id?: string
        }
        Relationships: []
      }
      dashboard_card_visibility: {
        Row: {
          card_id: string
          created_at: string | null
          id: string
          is_visible: boolean | null
          updated_by: string | null
          user_id: string
        }
        Insert: {
          card_id: string
          created_at?: string | null
          id?: string
          is_visible?: boolean | null
          updated_by?: string | null
          user_id: string
        }
        Update: {
          card_id?: string
          created_at?: string | null
          id?: string
          is_visible?: boolean | null
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dashboard_card_visibility_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "dashboard_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      dashboard_cards: {
        Row: {
          bg_color: string | null
          card_key: string | null
          content: string | null
          content_type: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          display_order: number | null
          file_name: string | null
          file_url: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          is_public: boolean | null
          route: string | null
          title: string
        }
        Insert: {
          bg_color?: string | null
          card_key?: string | null
          content?: string | null
          content_type?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          is_public?: boolean | null
          route?: string | null
          title: string
        }
        Update: {
          bg_color?: string | null
          card_key?: string | null
          content?: string | null
          content_type?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          is_public?: boolean | null
          route?: string | null
          title?: string
        }
        Relationships: []
      }
      devoir_checks: {
        Row: {
          checked_at: string
          devoir_id: string
          student_id: string
        }
        Insert: {
          checked_at?: string
          devoir_id: string
          student_id: string
        }
        Update: {
          checked_at?: string
          devoir_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "devoir_checks_devoir_id_fkey"
            columns: ["devoir_id"]
            isOneToOne: false
            referencedRelation: "devoirs"
            referencedColumns: ["id"]
          },
        ]
      }
      devoir_modeles: {
        Row: {
          audio_requis: boolean
          cible_id: string | null
          consigne_audio_url: string | null
          created_at: string
          created_by: string | null
          id: string
          ligne_key: string | null
          matiere_emoji: string | null
          matiere_label: string | null
          pieces_jointes: Json
          titre: string
          type: string
        }
        Insert: {
          audio_requis?: boolean
          cible_id?: string | null
          consigne_audio_url?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          ligne_key?: string | null
          matiere_emoji?: string | null
          matiere_label?: string | null
          pieces_jointes?: Json
          titre: string
          type: string
        }
        Update: {
          audio_requis?: boolean
          cible_id?: string | null
          consigne_audio_url?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          ligne_key?: string | null
          matiere_emoji?: string | null
          matiere_label?: string | null
          pieces_jointes?: Json
          titre?: string
          type?: string
        }
        Relationships: []
      }
      devoir_steps: {
        Row: {
          checked_at: string
          devoir_id: string
          step: number
          student_id: string
        }
        Insert: {
          checked_at?: string
          devoir_id: string
          step: number
          student_id: string
        }
        Update: {
          checked_at?: string
          devoir_id?: string
          step?: number
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "devoir_steps_devoir_id_fkey"
            columns: ["devoir_id"]
            isOneToOne: false
            referencedRelation: "devoirs"
            referencedColumns: ["id"]
          },
        ]
      }
      devoir_vues: {
        Row: {
          devoir_id: string
          first_at: string
          kind: string
          student_id: string
        }
        Insert: {
          devoir_id: string
          first_at?: string
          kind: string
          student_id: string
        }
        Update: {
          devoir_id?: string
          first_at?: string
          kind?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "devoir_vues_devoir_id_fkey"
            columns: ["devoir_id"]
            isOneToOne: false
            referencedRelation: "devoirs"
            referencedColumns: ["id"]
          },
        ]
      }
      devoirs: {
        Row: {
          assigned_to: string
          audio_requis: boolean
          cible_id: string | null
          cible_module: string | null
          consigne_audio_url: string | null
          created_at: string | null
          created_by: string | null
          date_limite: string | null
          description: string | null
          etapes: Json
          fichier_pdf_url: string | null
          group_id: string | null
          id: string
          lien_lecon: string | null
          matiere_emoji: string | null
          matiere_label: string | null
          pieces_jointes: Json
          student_id: string | null
          titre: string
          type: string
          visible_a: string | null
          libre_groupe: string | null
          libre_lot: string | null
          libre_modele: string | null
          questions: Json
          reponses_attendues: string[]
          video_lien: string | null
        }
        Insert: {
          assigned_to: string
          audio_requis?: boolean
          cible_id?: string | null
          cible_module?: string | null
          consigne_audio_url?: string | null
          created_at?: string | null
          created_by?: string | null
          date_limite?: string | null
          description?: string | null
          etapes?: Json
          fichier_pdf_url?: string | null
          group_id?: string | null
          id?: string
          lien_lecon?: string | null
          matiere_emoji?: string | null
          matiere_label?: string | null
          pieces_jointes?: Json
          student_id?: string | null
          titre: string
          type: string
          visible_a?: string | null
          libre_groupe?: string | null
          libre_lot?: string | null
          libre_modele?: string | null
          questions?: Json
          reponses_attendues?: string[]
          video_lien?: string | null
        }
        Update: {
          assigned_to?: string
          audio_requis?: boolean
          cible_id?: string | null
          cible_module?: string | null
          consigne_audio_url?: string | null
          created_at?: string | null
          created_by?: string | null
          date_limite?: string | null
          description?: string | null
          etapes?: Json
          fichier_pdf_url?: string | null
          group_id?: string | null
          id?: string
          lien_lecon?: string | null
          matiere_emoji?: string | null
          matiere_label?: string | null
          pieces_jointes?: Json
          student_id?: string | null
          titre?: string
          type?: string
          visible_a?: string | null
          libre_groupe?: string | null
          libre_lot?: string | null
          libre_modele?: string | null
          questions?: Json
          reponses_attendues?: string[]
          video_lien?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "devoirs_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      devoirs_rendus: {
        Row: {
          a_ete_refait: boolean
          audio_url: string | null
          commentaire_admin: string | null
          correction_audio_url: string | null
          devoir_id: string | null
          id: string
          photos: Json
          rendu_at: string | null
          statut: string | null
          student_id: string
          reponse_texte: string | null
          reponses: Json
        }
        Insert: {
          a_ete_refait?: boolean
          audio_url?: string | null
          commentaire_admin?: string | null
          correction_audio_url?: string | null
          devoir_id?: string | null
          id?: string
          photos?: Json
          rendu_at?: string | null
          statut?: string | null
          student_id: string
          reponse_texte?: string | null
          reponses?: Json
        }
        Update: {
          a_ete_refait?: boolean
          audio_url?: string | null
          commentaire_admin?: string | null
          correction_audio_url?: string | null
          devoir_id?: string | null
          id?: string
          photos?: Json
          rendu_at?: string | null
          statut?: string | null
          student_id?: string
          reponse_texte?: string | null
          reponses?: Json
        }
        Relationships: [
          {
            foreignKeyName: "devoirs_rendus_devoir_id_fkey"
            columns: ["devoir_id"]
            isOneToOne: false
            referencedRelation: "devoirs"
            referencedColumns: ["id"]
          },
        ]
      }
      dropout_state: {
        Row: {
          comeback_at: string | null
          comeback_seen: boolean
          level: string | null
          since: string | null
          student_id: string
          updated_at: string
        }
        Insert: {
          comeback_at?: string | null
          comeback_seen?: boolean
          level?: string | null
          since?: string | null
          student_id: string
          updated_at?: string
        }
        Update: {
          comeback_at?: string | null
          comeback_seen?: boolean
          level?: string | null
          since?: string | null
          student_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      encouragement_logs: {
        Row: {
          automatic: boolean
          id: string
          message: string
          sent_at: string
          student_id: string
        }
        Insert: {
          automatic?: boolean
          id?: string
          message: string
          sent_at?: string
          student_id: string
        }
        Update: {
          automatic?: boolean
          id?: string
          message?: string
          sent_at?: string
          student_id?: string
        }
        Relationships: []
      }
      group_devoir_settings: {
        Row: {
          group_id: string
          lignes: Json
          max_devoirs: number | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          group_id: string
          lignes?: Json
          max_devoirs?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          group_id?: string
          lignes?: Json
          max_devoirs?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "group_devoir_settings_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: true
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_schedules: {
        Row: {
          group_id: string
          start_time: string
          updated_at: string
          weekday: number
        }
        Insert: {
          group_id: string
          start_time: string
          updated_at?: string
          weekday: number
        }
        Update: {
          group_id?: string
          start_time?: string
          updated_at?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "group_schedules_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: true
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_sessions: {
        Row: {
          group_id: string
          id: string
          seen: string | null
          seen_sent_at: string | null
          session_date: string
          updated_at: string
        }
        Insert: {
          group_id: string
          id?: string
          seen?: string | null
          seen_sent_at?: string | null
          session_date: string
          updated_at?: string
        }
        Update: {
          group_id?: string
          id?: string
          seen?: string | null
          seen_sent_at?: string | null
          session_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_sessions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_assignments: {
        Row: {
          audio_url: string | null
          completed_at: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          is_active: boolean | null
          lesson_reference: string | null
          status: string | null
          subject: string | null
          title: string
          user_id: string | null
        }
        Insert: {
          audio_url?: string | null
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          is_active?: boolean | null
          lesson_reference?: string | null
          status?: string | null
          subject?: string | null
          title: string
          user_id?: string | null
        }
        Update: {
          audio_url?: string | null
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          is_active?: boolean | null
          lesson_reference?: string | null
          status?: string | null
          subject?: string | null
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      homework_reminder_logs: {
        Row: {
          devoir_id: string
          last_sent_at: string
          student_id: string
        }
        Insert: {
          devoir_id: string
          last_sent_at?: string
          student_id: string
        }
        Update: {
          devoir_id?: string
          last_sent_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_reminder_logs_devoir_id_fkey"
            columns: ["devoir_id"]
            isOneToOne: false
            referencedRelation: "devoirs"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_submissions: {
        Row: {
          assignment_id: string
          audio_url: string | null
          created_at: string | null
          feedback: string | null
          file_name: string | null
          file_type: string | null
          file_url: string | null
          grade: string | null
          id: string
          notes: string | null
          reviewed_by: string | null
          status: string | null
          submitted_at: string | null
          user_id: string
        }
        Insert: {
          assignment_id: string
          audio_url?: string | null
          created_at?: string | null
          feedback?: string | null
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          grade?: string | null
          id?: string
          notes?: string | null
          reviewed_by?: string | null
          status?: string | null
          submitted_at?: string | null
          user_id: string
        }
        Update: {
          assignment_id?: string
          audio_url?: string | null
          created_at?: string | null
          feedback?: string | null
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          grade?: string | null
          id?: string
          notes?: string | null
          reviewed_by?: string | null
          status?: string | null
          submitted_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "homework_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      invocation_content: {
        Row: {
          content_type: string
          created_at: string | null
          display_order: number | null
          file_name: string | null
          file_url: string
          id: string
          invocation_id: number
          uploaded_by: string | null
        }
        Insert: {
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url: string
          id?: string
          invocation_id: number
          uploaded_by?: string | null
        }
        Update: {
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url?: string
          id?: string
          invocation_id?: number
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invocation_content_invocation_id_fkey"
            columns: ["invocation_id"]
            isOneToOne: false
            referencedRelation: "invocations"
            referencedColumns: ["id"]
          },
        ]
      }
      invocation_validation_requests: {
        Row: {
          audio_url: string | null
          created_at: string | null
          id: string
          invocation_id: number
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          user_id: string
        }
        Insert: {
          audio_url?: string | null
          created_at?: string | null
          id?: string
          invocation_id: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          user_id: string
        }
        Update: {
          audio_url?: string | null
          created_at?: string | null
          id?: string
          invocation_id?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invocation_validation_requests_invocation_id_fkey"
            columns: ["invocation_id"]
            isOneToOne: false
            referencedRelation: "invocations"
            referencedColumns: ["id"]
          },
        ]
      }
      invocations: {
        Row: {
          category: string | null
          autre_arabe: string | null
          autre_degre: string | null
          autre_degre_divergence: string | null
          autre_prononciation: string | null
          autre_source: string | null
          autre_traduction: string | null
          content_arabic: string | null
          content_degre: string | null
          content_degre_divergence: string | null
          content_french: string | null
          content_prononciation: string | null
          content_source: string | null
          created_at: string | null
          display_order: number | null
          id: number
          image_url: string | null
          is_locked: boolean | null
          onglet_id: string | null
          texte_principal_masque: boolean
          title_arabic: string
          title_french: string
        }
        Insert: {
          category?: string | null
          autre_arabe?: string | null
          autre_degre?: string | null
          autre_degre_divergence?: string | null
          autre_prononciation?: string | null
          autre_source?: string | null
          autre_traduction?: string | null
          content_arabic?: string | null
          content_degre?: string | null
          content_degre_divergence?: string | null
          content_french?: string | null
          content_prononciation?: string | null
          content_source?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: number
          image_url?: string | null
          is_locked?: boolean | null
          onglet_id?: string | null
          texte_principal_masque?: boolean
          title_arabic: string
          title_french: string
        }
        Update: {
          category?: string | null
          autre_arabe?: string | null
          autre_degre?: string | null
          autre_degre_divergence?: string | null
          autre_prononciation?: string | null
          autre_source?: string | null
          autre_traduction?: string | null
          content_arabic?: string | null
          content_degre?: string | null
          content_degre_divergence?: string | null
          content_french?: string | null
          content_prononciation?: string | null
          content_source?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: number
          image_url?: string | null
          is_locked?: boolean | null
          onglet_id?: string | null
          texte_principal_masque?: boolean
          title_arabic?: string
          title_french?: string
        }
        Relationships: []
      }
      learning_modules: {
        Row: {
          builtin_path: string | null
          created_at: string | null
          description: string | null
          display_order: number | null
          gradient: string | null
          icon: string | null
          icon_color: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          ouverte_du: string | null
          ouverte_jusquau: string | null
          ouverture_annoncee_le: string | null
          is_builtin: boolean | null
          module_type: string
          title: string
          title_arabic: string | null
        }
        Insert: {
          builtin_path?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          gradient?: string | null
          icon?: string | null
          icon_color?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          ouverte_du?: string | null
          ouverte_jusquau?: string | null
          ouverture_annoncee_le?: string | null
          is_builtin?: boolean | null
          module_type: string
          title: string
          title_arabic?: string | null
        }
        Update: {
          builtin_path?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          gradient?: string | null
          icon?: string | null
          icon_color?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          ouverte_du?: string | null
          ouverte_jusquau?: string | null
          ouverture_annoncee_le?: string | null
          is_builtin?: boolean | null
          module_type?: string
          title?: string
          title_arabic?: string | null
        }
        Relationships: []
      }
      module_card_content: {
        Row: {
          card_id: string
          content_type: string
          created_at: string | null
          display_order: number | null
          file_name: string | null
          file_url: string
          id: string
          uploaded_by: string | null
        }
        Insert: {
          card_id: string
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url: string
          id?: string
          uploaded_by?: string | null
        }
        Update: {
          card_id?: string
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url?: string
          id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "module_card_content_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "module_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      module_cards: {
        Row: {
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          image_url: string | null
          is_locked: boolean | null
          module_id: string
          section: string | null
          title: string
          title_arabic: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          is_locked?: boolean | null
          module_id: string
          section?: string | null
          title: string
          title_arabic?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          is_locked?: boolean | null
          module_id?: string
          section?: string | null
          title?: string
          title_arabic?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "module_cards_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "learning_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      module_content: {
        Row: {
          content_type: string
          created_at: string | null
          display_order: number | null
          file_name: string | null
          file_url: string
          id: string
          module_id: string
          title: string | null
          uploaded_by: string | null
        }
        Insert: {
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url: string
          id?: string
          module_id: string
          title?: string | null
          uploaded_by?: string | null
        }
        Update: {
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url?: string
          id?: string
          module_id?: string
          title?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "module_content_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "learning_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      module_flashcards: {
        Row: {
          back_arabic: string | null
          back_transliteration: string | null
          created_at: string | null
          display_order: number
          front_text: string
          id: string
          module_card_id: string
        }
        Insert: {
          back_arabic?: string | null
          back_transliteration?: string | null
          created_at?: string | null
          display_order?: number
          front_text: string
          id?: string
          module_card_id: string
        }
        Update: {
          back_arabic?: string | null
          back_transliteration?: string | null
          created_at?: string | null
          display_order?: number
          front_text?: string
          id?: string
          module_card_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "module_flashcards_module_card_id_fkey"
            columns: ["module_card_id"]
            isOneToOne: false
            referencedRelation: "module_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      module_visibility: {
        Row: {
          created_at: string | null
          group_ids: string[]
          id: string
          module_id: string
          updated_at: string | null
          user_ids: string[]
          visibility_type: string
        }
        Insert: {
          created_at?: string | null
          group_ids?: string[]
          id?: string
          module_id: string
          updated_at?: string | null
          user_ids?: string[]
          visibility_type?: string
        }
        Update: {
          created_at?: string | null
          group_ids?: string[]
          id?: string
          module_id?: string
          updated_at?: string | null
          user_ids?: string[]
          visibility_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "module_visibility_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: true
            referencedRelation: "learning_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      module_visits: {
        Row: {
          created_at: string
          day: string
          module_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          day?: string
          module_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          day?: string
          module_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "module_visits_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "learning_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_confirmations: {
        Row: {
          confirmed_at: string | null
          created_at: string | null
          id: string
          notification_id: string
          user_id: string
        }
        Insert: {
          confirmed_at?: string | null
          created_at?: string | null
          id?: string
          notification_id: string
          user_id: string
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string | null
          id?: string
          notification_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_confirmations_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notification_history"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_history: {
        Row: {
          body: string | null
          created_at: string | null
          id: string
          sent_by: string | null
          successful_sends: number | null
          target_type: string | null
          target_user_id: string | null
          title: string
          total_recipients: number | null
          type: string | null
        }
        Insert: {
          body?: string | null
          created_at?: string | null
          id?: string
          sent_by?: string | null
          successful_sends?: number | null
          target_type?: string | null
          target_user_id?: string | null
          title: string
          total_recipients?: number | null
          type?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string | null
          id?: string
          sent_by?: string | null
          successful_sends?: number | null
          target_type?: string | null
          target_user_id?: string | null
          title?: string
          total_recipients?: number | null
          type?: string | null
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          asr_reminder: boolean | null
          created_at: string | null
          daily_reminder_time: string | null
          dhuhr_reminder: boolean | null
          fajr_reminder: boolean | null
          id: string
          isha_reminder: boolean | null
          maghrib_reminder: boolean | null
          notif_act: boolean
          notif_adm_abs: boolean | null
          notif_adm_bilan: boolean | null
          notif_adm_crash: boolean
          notif_adm_hw: boolean
          notif_adm_msg: boolean
          notif_adm_par: boolean | null
          notif_adm_recap: boolean
          notif_adm_reg: boolean
          notif_adm_task: boolean
          notif_adm_valid: boolean
          notif_coran: boolean | null
          notif_cours_prep: boolean | null
          notif_hw_new: boolean
          notif_hw_rem: boolean
          notif_hw_res: boolean
          notif_lesson: boolean
          notif_msg: boolean
          notif_par_abs: boolean | null
          notif_par_dev: boolean | null
          notif_par_rap: boolean | null
          notif_par_bilan: boolean | null
          notif_eval: boolean | null
          notif_par_eval: boolean | null
          notif_prog_eve: boolean | null
          notif_prog_week: boolean
          notif_rec: boolean
          notif_sched: boolean
          notif_silent: boolean
          priere_avance: number
          priere_lat: number | null
          priere_lon: number | null
          priere_methode: number | null
          priere_pays: string | null
          priere_ville: string | null
          prayer_reminders: boolean | null
          quiet_end: number
          quiet_mode: boolean
          quiet_start: number
          ramadan_activities: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          asr_reminder?: boolean | null
          created_at?: string | null
          daily_reminder_time?: string | null
          dhuhr_reminder?: boolean | null
          fajr_reminder?: boolean | null
          id?: string
          isha_reminder?: boolean | null
          maghrib_reminder?: boolean | null
          notif_act?: boolean
          notif_adm_abs?: boolean | null
          notif_adm_bilan?: boolean | null
          notif_adm_crash?: boolean
          notif_adm_hw?: boolean
          notif_adm_msg?: boolean
          notif_adm_par?: boolean | null
          notif_adm_recap?: boolean
          notif_adm_reg?: boolean
          notif_adm_task?: boolean
          notif_adm_valid?: boolean
          notif_coran?: boolean | null
          notif_cours_prep?: boolean | null
          notif_hw_new?: boolean
          notif_hw_rem?: boolean
          notif_hw_res?: boolean
          notif_lesson?: boolean
          notif_msg?: boolean
          notif_par_abs?: boolean | null
          notif_par_dev?: boolean | null
          notif_par_rap?: boolean | null
          notif_par_bilan?: boolean | null
          notif_eval?: boolean | null
          notif_par_eval?: boolean | null
          notif_prog_eve?: boolean | null
          notif_prog_week?: boolean
          notif_rec?: boolean
          notif_sched?: boolean
          notif_silent?: boolean
          priere_avance?: number
          priere_lat?: number | null
          priere_lon?: number | null
          priere_methode?: number | null
          priere_pays?: string | null
          priere_ville?: string | null
          prayer_reminders?: boolean | null
          quiet_end?: number
          quiet_mode?: boolean
          quiet_start?: number
          ramadan_activities?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          asr_reminder?: boolean | null
          created_at?: string | null
          daily_reminder_time?: string | null
          dhuhr_reminder?: boolean | null
          fajr_reminder?: boolean | null
          id?: string
          isha_reminder?: boolean | null
          maghrib_reminder?: boolean | null
          notif_act?: boolean
          notif_adm_abs?: boolean | null
          notif_adm_bilan?: boolean | null
          notif_adm_crash?: boolean
          notif_adm_hw?: boolean
          notif_adm_msg?: boolean
          notif_adm_par?: boolean | null
          notif_adm_recap?: boolean
          notif_adm_reg?: boolean
          notif_adm_task?: boolean
          notif_adm_valid?: boolean
          notif_coran?: boolean | null
          notif_cours_prep?: boolean | null
          notif_hw_new?: boolean
          notif_hw_rem?: boolean
          notif_hw_res?: boolean
          notif_lesson?: boolean
          notif_msg?: boolean
          notif_par_abs?: boolean | null
          notif_par_dev?: boolean | null
          notif_par_rap?: boolean | null
          notif_par_bilan?: boolean | null
          notif_eval?: boolean | null
          notif_par_eval?: boolean | null
          notif_prog_eve?: boolean | null
          notif_prog_week?: boolean
          notif_rec?: boolean
          notif_sched?: boolean
          notif_silent?: boolean
          priere_avance?: number
          priere_lat?: number | null
          priere_lon?: number | null
          priere_methode?: number | null
          priere_pays?: string | null
          priere_ville?: string | null
          prayer_reminders?: boolean | null
          quiet_end?: number
          quiet_mode?: boolean
          quiet_start?: number
          ramadan_activities?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      nourania_admin_unlocks: {
        Row: {
          id: string
          lesson_id: string
          student_id: string
          unlocked_at: string
          unlocked_by: string | null
        }
        Insert: {
          id?: string
          lesson_id: string
          student_id: string
          unlocked_at?: string
          unlocked_by?: string | null
        }
        Update: {
          id?: string
          lesson_id?: string
          student_id?: string
          unlocked_at?: string
          unlocked_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nourania_admin_unlocks_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "nourania_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      nourania_commentaires_eleves: {
        Row: {
          commentaire: string
          id: string
          lecon_id: string | null
          student_id: string
          updated_at: string | null
        }
        Insert: {
          commentaire: string
          id?: string
          lecon_id?: string | null
          student_id: string
          updated_at?: string | null
        }
        Update: {
          commentaire?: string
          id?: string
          lecon_id?: string | null
          student_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nourania_commentaires_eleves_lecon_id_fkey"
            columns: ["lecon_id"]
            isOneToOne: false
            referencedRelation: "nourania_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      nourania_lesson_content: {
        Row: {
          content_type: string
          created_at: string | null
          display_order: number | null
          file_name: string | null
          file_url: string
          id: string
          lesson_id: string
          lignes: Json | null
          lignes_auto: Json | null
          target_user_id: string | null
          uploaded_by: string | null
          viewed_at: string | null
        }
        Insert: {
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url: string
          id?: string
          lesson_id: string
          lignes?: Json | null
          lignes_auto?: Json | null
          target_user_id?: string | null
          uploaded_by?: string | null
          viewed_at?: string | null
        }
        Update: {
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url?: string
          id?: string
          lesson_id?: string
          lignes?: Json | null
          lignes_auto?: Json | null
          target_user_id?: string | null
          uploaded_by?: string | null
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nourania_lesson_content_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "nourania_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      nourania_lignes_faites: {
        Row: { content_id: string | null; created_at: string; definitif: boolean; id: string; lesson_id: string; ligne: number; user_id: string; valide_le: string | null; valide_par: string | null }
        Insert: { content_id?: string | null; created_at?: string; definitif?: boolean; id?: string; lesson_id: string; ligne: number; user_id: string; valide_le?: string | null; valide_par?: string | null }
        Update: { content_id?: string | null; created_at?: string; definitif?: boolean; id?: string; lesson_id?: string; ligne?: number; user_id?: string; valide_le?: string | null; valide_par?: string | null }
        Relationships: []
      }
      nourania_lessons: {
        Row: {
          audio_url: string | null
          commentaire_admin: string | null
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          is_locked: boolean | null
          lesson_number: number
          page_end: number | null
          page_start: number | null
          title_arabic: string
          title_french: string
        }
        Insert: {
          audio_url?: string | null
          commentaire_admin?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_locked?: boolean | null
          lesson_number: number
          page_end?: number | null
          page_start?: number | null
          title_arabic: string
          title_french: string
        }
        Update: {
          audio_url?: string | null
          commentaire_admin?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_locked?: boolean | null
          lesson_number?: number
          page_end?: number | null
          page_start?: number | null
          title_arabic?: string
          title_french?: string
        }
        Relationships: []
      }
      nourania_validation_requests: {
        Row: {
          created_at: string | null
          id: string
          lesson_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          lesson_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          lesson_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nourania_validation_requests_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "nourania_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_codes: {
        Row: {
          child_id: string
          code_hash: string
          created_at: string
          created_by: string | null
          id: string
          label: string
          updated_at: string | null
        }
        Insert: {
          child_id: string
          code_hash: string
          created_at?: string
          created_by?: string | null
          id?: string
          label: string
          updated_at?: string | null
        }
        Update: {
          child_id?: string
          code_hash?: string
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      parent_links: {
        Row: {
          child_id: string
          confirme: boolean
          created_at: string
          parent_id: string
        }
        Insert: {
          child_id: string
          confirme?: boolean
          created_at?: string
          parent_id: string
        }
        Update: {
          child_id?: string
          confirme?: boolean
          created_at?: string
          parent_id?: string
        }
        Relationships: []
      }
      parent_lock_settings: {
        Row: {
          mode: string
          updated_at: string
          user_id: string
        }
        Insert: {
          mode?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          mode?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      point_settings: {
        Row: {
          action_key: string
          created_at: string | null
          id: string
          is_active: boolean | null
          label: string
          module_key: string | null
          module_label: string | null
          points: number
          points_per_validation: number | null
        }
        Insert: {
          action_key: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          label: string
          module_key?: string | null
          module_label?: string | null
          points?: number
          points_per_validation?: number | null
        }
        Update: {
          action_key?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          label?: string
          module_key?: string | null
          module_label?: string | null
          points?: number
          points_per_validation?: number | null
        }
        Relationships: []
      }
      prayer_card_content: {
        Row: {
          card_id: string
          content_type: string
          created_at: string | null
          display_order: number | null
          file_name: string | null
          file_url: string
          id: string
          uploaded_by: string | null
        }
        Insert: {
          card_id: string
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url: string
          id?: string
          uploaded_by?: string | null
        }
        Update: {
          card_id?: string
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url?: string
          id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prayer_card_content_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "prayer_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_cards: {
        Row: {
          category_id: string
          created_at: string | null
          display_order: number | null
          group_key: string | null
          id: string
          image_cadrage: Json | null
          image_url: string | null
          is_locked: boolean | null
          parent_id: string | null
          title: string | null
          title_arabic: string
          title_french: string
        }
        Insert: {
          category_id: string
          created_at?: string | null
          display_order?: number | null
          group_key?: string | null
          id?: string
          image_cadrage?: Json | null
          image_url?: string | null
          is_locked?: boolean | null
          parent_id?: string | null
          title?: string | null
          title_arabic: string
          title_french: string
        }
        Update: {
          category_id?: string
          created_at?: string | null
          display_order?: number | null
          group_key?: string | null
          id?: string
          image_cadrage?: Json | null
          image_url?: string | null
          is_locked?: boolean | null
          parent_id?: string | null
          title?: string | null
          title_arabic?: string
          title_french?: string
        }
        Relationships: [
          {
            foreignKeyName: "prayer_cards_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "prayer_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_categories: {
        Row: {
          color: string | null
          created_at: string | null
          description: string | null
          display_order: number | null
          icon: string | null
          id: string
          is_default: boolean | null
          name_arabic: string
          name_french: string
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          is_default?: boolean | null
          name_arabic: string
          name_french: string
        }
        Update: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          is_default?: boolean | null
          name_arabic?: string
          name_french?: string
        }
        Relationships: []
      }
      prayer_content: {
        Row: {
          audio_url: string | null
          category_id: string | null
          created_at: string | null
          display_order: number | null
          id: string
          text_arabic: string | null
          text_french: string | null
          title: string | null
        }
        Insert: {
          audio_url?: string | null
          category_id?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          text_arabic?: string | null
          text_french?: string | null
          title?: string | null
        }
        Update: {
          audio_url?: string | null
          category_id?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          text_arabic?: string | null
          text_french?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prayer_content_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "prayer_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          age: number | null
          ask_birth_date: boolean
          avatar_url: string | null
          bilan_arabe: string | null
          children_question: string | null
          city: string | null
          created_at: string | null
          date_of_birth: string | null
          dob_set_by_user: boolean | null
          email: string | null
          espace_parents: string
          full_name: string | null
          gender: string | null
          hors_classement: boolean
          id: string
          is_admin: boolean | null
          is_approved: boolean | null
          last_seen: string | null
          notification_prompt_dismissed: string | null
          notification_prompt_later_at: string | null
          notification_prompt_later_count: number | null
          parent_phone: string | null
          parent_phone_nom: string | null
          parent2_phone: string | null
          parent2_phone_nom: string | null
          phone: string | null
          points: number | null
          prayer_group: string | null
          presence_tous_groupes: boolean
          updated_at: string | null
          user_id: string
          ville_fuseau: string | null
          ville_lat: number | null
          ville_lon: number | null
          ville_pays: string | null
        }
        Insert: {
          age?: number | null
          ask_birth_date?: boolean
          avatar_url?: string | null
          bilan_arabe?: string | null
          children_question?: string | null
          city?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          dob_set_by_user?: boolean | null
          email?: string | null
          espace_parents?: string
          full_name?: string | null
          gender?: string | null
          hors_classement?: boolean
          id?: string
          is_admin?: boolean | null
          is_approved?: boolean | null
          last_seen?: string | null
          notification_prompt_dismissed?: string | null
          notification_prompt_later_at?: string | null
          notification_prompt_later_count?: number | null
          parent_phone?: string | null
          parent_phone_nom?: string | null
          parent2_phone?: string | null
          parent2_phone_nom?: string | null
          phone?: string | null
          points?: number | null
          prayer_group?: string | null
          presence_tous_groupes?: boolean
          updated_at?: string | null
          user_id: string
          ville_fuseau?: string | null
          ville_lat?: number | null
          ville_lon?: number | null
          ville_pays?: string | null
        }
        Update: {
          age?: number | null
          ask_birth_date?: boolean
          avatar_url?: string | null
          bilan_arabe?: string | null
          children_question?: string | null
          city?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          dob_set_by_user?: boolean | null
          email?: string | null
          espace_parents?: string
          full_name?: string | null
          gender?: string | null
          hors_classement?: boolean
          id?: string
          is_admin?: boolean | null
          is_approved?: boolean | null
          last_seen?: string | null
          notification_prompt_dismissed?: string | null
          notification_prompt_later_at?: string | null
          notification_prompt_later_count?: number | null
          parent_phone?: string | null
          parent_phone_nom?: string | null
          parent2_phone?: string | null
          parent2_phone_nom?: string | null
          phone?: string | null
          points?: number | null
          prayer_group?: string | null
          presence_tous_groupes?: boolean
          updated_at?: string | null
          user_id?: string
          ville_fuseau?: string | null
          ville_lat?: number | null
          ville_lon?: number | null
          ville_pays?: string | null
        }
        Relationships: []
      }
      program_rewards: {
        Row: {
          created_at: string
          kind: string
          program_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          kind: string
          program_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          kind?: string
          program_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_rewards_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "weekly_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth_key: string
          created_at: string | null
          device_info: string | null
          endpoint: string
          id: string
          is_active: boolean | null
          p256dh: string
          user_id: string
        }
        Insert: {
          auth_key: string
          created_at?: string | null
          device_info?: string | null
          endpoint: string
          id?: string
          is_active?: boolean | null
          p256dh: string
          user_id: string
        }
        Update: {
          auth_key?: string
          created_at?: string | null
          device_info?: string | null
          endpoint?: string
          id?: string
          is_active?: boolean | null
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      quiz_responses: {
        Row: {
          attempt_number: number | null
          created_at: string | null
          id: string
          is_correct: boolean | null
          quiz_id: string
          selected_answer: string
          user_id: string
        }
        Insert: {
          attempt_number?: number | null
          created_at?: string | null
          id?: string
          is_correct?: boolean | null
          quiz_id: string
          selected_answer: string
          user_id: string
        }
        Update: {
          attempt_number?: number | null
          created_at?: string | null
          id?: string
          is_correct?: boolean | null
          quiz_id?: string
          selected_answer?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_responses_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "ramadan_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      ramadan_day_activities: {
        Row: {
          activity_type: string | null
          created_at: string | null
          day_id: string
          description: string | null
          display_order: number | null
          file_name: string | null
          file_type: string | null
          file_url: string | null
          id: string
          order_index: number | null
          title: string | null
          type: string | null
        }
        Insert: {
          activity_type?: string | null
          created_at?: string | null
          day_id: string
          description?: string | null
          display_order?: number | null
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          order_index?: number | null
          title?: string | null
          type?: string | null
        }
        Update: {
          activity_type?: string | null
          created_at?: string | null
          day_id?: string
          description?: string | null
          display_order?: number | null
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          order_index?: number | null
          title?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ramadan_day_activities_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "ramadan_days"
            referencedColumns: ["id"]
          },
        ]
      }
      ramadan_day_exceptions: {
        Row: {
          created_at: string | null
          day_id: string
          id: string
          is_unlocked: boolean | null
          unlocked_by: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          day_id: string
          id?: string
          is_unlocked?: boolean | null
          unlocked_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          day_id?: string
          id?: string
          is_unlocked?: boolean | null
          unlocked_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ramadan_day_exceptions_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "ramadan_days"
            referencedColumns: ["id"]
          },
        ]
      }
      ramadan_day_videos: {
        Row: {
          created_at: string | null
          day_id: string
          display_order: number | null
          file_name: string | null
          id: string
          title: string | null
          video_url: string
        }
        Insert: {
          created_at?: string | null
          day_id: string
          display_order?: number | null
          file_name?: string | null
          id?: string
          title?: string | null
          video_url: string
        }
        Update: {
          created_at?: string | null
          day_id?: string
          display_order?: number | null
          file_name?: string | null
          id?: string
          title?: string | null
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "ramadan_day_videos_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "ramadan_days"
            referencedColumns: ["id"]
          },
        ]
      }
      ramadan_days: {
        Row: {
          created_at: string | null
          day_number: number
          id: string
          is_locked: boolean | null
          pdf_url: string | null
          theme: string | null
          video_url: string | null
        }
        Insert: {
          created_at?: string | null
          day_number: number
          id?: string
          is_locked?: boolean | null
          pdf_url?: string | null
          theme?: string | null
          video_url?: string | null
        }
        Update: {
          created_at?: string | null
          day_number?: number
          id?: string
          is_locked?: boolean | null
          pdf_url?: string | null
          theme?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
      ramadan_quizzes: {
        Row: {
          correct_answer: string | null
          correct_option: number | null
          correct_options: Json | null
          created_at: string | null
          day_id: string
          degre: string | null
          degre_divergence: string | null
          display_order: number | null
          explanation: string | null
          id: string
          option_a: string | null
          option_b: string | null
          option_c: string | null
          option_d: string | null
          options: Json | null
          question: string
          question_order: number | null
          source: string | null
        }
        Insert: {
          correct_answer?: string | null
          correct_option?: number | null
          correct_options?: Json | null
          created_at?: string | null
          day_id: string
          degre?: string | null
          degre_divergence?: string | null
          display_order?: number | null
          explanation?: string | null
          id?: string
          option_a?: string | null
          option_b?: string | null
          option_c?: string | null
          option_d?: string | null
          options?: Json | null
          question: string
          question_order?: number | null
          source?: string | null
        }
        Update: {
          correct_answer?: string | null
          correct_option?: number | null
          correct_options?: Json | null
          created_at?: string | null
          day_id?: string
          degre?: string | null
          degre_divergence?: string | null
          display_order?: number | null
          explanation?: string | null
          id?: string
          option_a?: string | null
          option_b?: string | null
          option_c?: string | null
          option_d?: string | null
          options?: Json | null
          question?: string
          question_order?: number | null
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ramadan_quizzes_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "ramadan_days"
            referencedColumns: ["id"]
          },
        ]
      }
      ramadan_settings: {
        Row: {
          auto_unlock: boolean | null
          created_at: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          max_errors: number
          start_date: string | null
          start_enabled: boolean | null
          started_at: string | null
          updated_at: string | null
        }
        Insert: {
          auto_unlock?: boolean | null
          created_at?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          max_errors?: number
          start_date?: string | null
          start_enabled?: boolean | null
          started_at?: string | null
          updated_at?: string | null
        }
        Update: {
          auto_unlock?: boolean | null
          created_at?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          max_errors?: number
          start_date?: string | null
          start_enabled?: boolean | null
          started_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      revue_semestre: {
        Row: {
          cle: string
          created_at: string
          fait: boolean
          fichier: string | null
          id: string
          position: number
          quoi: string
          source_nom: string | null
          source_url: string | null
          titre: string
          updated_at: string
          verifie_le: string | null
        }
        Insert: {
          cle: string
          created_at?: string
          fait?: boolean
          fichier?: string | null
          id?: string
          position?: number
          quoi?: string
          source_nom?: string | null
          source_url?: string | null
          titre: string
          updated_at?: string
          verifie_le?: string | null
        }
        Update: {
          cle?: string
          created_at?: string
          fait?: boolean
          fichier?: string | null
          id?: string
          position?: number
          quoi?: string
          source_nom?: string | null
          source_url?: string | null
          titre?: string
          updated_at?: string
          verifie_le?: string | null
        }
        Relationships: []
      }
      scheduled_notifications: {
        Row: {
          body: string | null
          created_at: string | null
          created_by: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          is_sent: boolean | null
          last_sent_on: string | null
          message: string | null
          module: string | null
          recipients: Json | null
          require_confirmation: boolean | null
          scheduled_at: string | null
          send_time: string | null
          sent_at: string | null
          skip_holidays: boolean
          start_date: string | null
          target_type: string | null
          target_user_id: string | null
          title: string | null
          weekdays: number[] | null
        }
        Insert: {
          body?: string | null
          created_at?: string | null
          created_by?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          is_sent?: boolean | null
          last_sent_on?: string | null
          message?: string | null
          module?: string | null
          recipients?: Json | null
          require_confirmation?: boolean | null
          scheduled_at?: string | null
          send_time?: string | null
          sent_at?: string | null
          skip_holidays?: boolean
          start_date?: string | null
          target_type?: string | null
          target_user_id?: string | null
          title?: string | null
          weekdays?: number[] | null
        }
        Update: {
          body?: string | null
          created_at?: string | null
          created_by?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          is_sent?: boolean | null
          last_sent_on?: string | null
          message?: string | null
          module?: string | null
          recipients?: Json | null
          require_confirmation?: boolean | null
          scheduled_at?: string | null
          send_time?: string | null
          sent_at?: string | null
          skip_holidays?: boolean
          start_date?: string | null
          target_type?: string | null
          target_user_id?: string | null
          title?: string | null
          weekdays?: number[] | null
        }
        Relationships: []
      }
      school_holidays: {
        Row: {
          created_at: string
          end_date: string
          id: string
          label: string
          start_date: string
        }
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          label: string
          start_date: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          label?: string
          start_date?: string
        }
        Relationships: []
      }
      sourate_admin_unlocks: {
        Row: {
          created_at: string | null
          id: string
          sourate_id: string
          unlocked_by: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          sourate_id: string
          unlocked_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          sourate_id?: string
          unlocked_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sourate_admin_unlocks_sourate_id_fkey"
            columns: ["sourate_id"]
            isOneToOne: false
            referencedRelation: "sourates"
            referencedColumns: ["id"]
          },
        ]
      }
      sourate_content: {
        Row: {
          content_type: string
          created_at: string | null
          display_order: number | null
          file_name: string | null
          file_url: string
          id: string
          sourate_id: string
          target_user_id: string | null
          uploaded_by: string | null
          viewed_at: string | null
        }
        Insert: {
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url: string
          id?: string
          sourate_id: string
          target_user_id?: string | null
          uploaded_by?: string | null
          viewed_at?: string | null
        }
        Update: {
          content_type?: string
          created_at?: string | null
          display_order?: number | null
          file_name?: string | null
          file_url?: string
          id?: string
          sourate_id?: string
          target_user_id?: string | null
          uploaded_by?: string | null
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sourate_content_sourate_id_fkey"
            columns: ["sourate_id"]
            isOneToOne: false
            referencedRelation: "sourates"
            referencedColumns: ["id"]
          },
        ]
      }
      sourate_recitations: {
        Row: {
          admin_audio_url: string | null
          admin_comment: string | null
          allah_name_id: number | null
          audio_url: string
          created_at: string
          id: string
          sourate_id: string | null
          status: string
          student_comment: string | null
          student_id: string
          updated_at: string
          verset: number | null
        }
        Insert: {
          admin_audio_url?: string | null
          admin_comment?: string | null
          allah_name_id?: number | null
          audio_url: string
          created_at?: string
          id?: string
          sourate_id?: string | null
          status?: string
          student_comment?: string | null
          student_id: string
          updated_at?: string
          verset?: number | null
        }
        Update: {
          admin_audio_url?: string | null
          admin_comment?: string | null
          allah_name_id?: number | null
          audio_url?: string
          created_at?: string
          id?: string
          sourate_id?: string | null
          status?: string
          student_comment?: string | null
          student_id?: string
          updated_at?: string
          verset?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sourate_recitations_allah_name_id_fkey"
            columns: ["allah_name_id"]
            isOneToOne: false
            referencedRelation: "allah_names"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sourate_recitations_sourate_id_fkey"
            columns: ["sourate_id"]
            isOneToOne: false
            referencedRelation: "sourates"
            referencedColumns: ["id"]
          },
        ]
      }
      sourate_stories: {
        Row: {
          cause_authentique: boolean
          merite: string | null
          sourate_number: number
          sources: Json
          texte: string
          titre: string
          updated_at: string
          validated: boolean
        }
        Insert: {
          cause_authentique?: boolean
          merite?: string | null
          sourate_number: number
          sources?: Json
          texte?: string
          titre?: string
          updated_at?: string
          validated?: boolean
        }
        Update: {
          cause_authentique?: boolean
          merite?: string | null
          sourate_number?: number
          sources?: Json
          texte?: string
          titre?: string
          updated_at?: string
          validated?: boolean
        }
        Relationships: []
      }
      sourate_validation_requests: {
        Row: {
          created_at: string | null
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          sourate_id: string
          status: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sourate_id: string
          status?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sourate_id?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sourate_validation_requests_sourate_id_fkey"
            columns: ["sourate_id"]
            isOneToOne: false
            referencedRelation: "sourates"
            referencedColumns: ["id"]
          },
        ]
      }
      sourate_versets_audio: {
        Row: {
          audio_url: string
          created_at: string | null
          file_path: string | null
          id: string
          sourate_id: string | null
          sourate_number: number
          verset_number: number
        }
        Insert: {
          audio_url: string
          created_at?: string | null
          file_path?: string | null
          id?: string
          sourate_id?: string | null
          sourate_number: number
          verset_number: number
        }
        Update: {
          audio_url?: string
          created_at?: string | null
          file_path?: string | null
          id?: string
          sourate_id?: string | null
          sourate_number?: number
          verset_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "sourate_versets_audio_sourate_id_fkey"
            columns: ["sourate_id"]
            isOneToOne: false
            referencedRelation: "sourates"
            referencedColumns: ["id"]
          },
        ]
      }
      sourates: {
        Row: {
          audio_complet_path: string | null
          audio_complet_url: string | null
          audio_url: string | null
          created_at: string | null
          display_order: number | null
          id: string
          is_locked: boolean | null
          name_arabic: string
          name_french: string
          number: number
          verses_count: number | null
          video_url: string | null
        }
        Insert: {
          audio_complet_path?: string | null
          audio_complet_url?: string | null
          audio_url?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_locked?: boolean | null
          name_arabic: string
          name_french: string
          number: number
          verses_count?: number | null
          video_url?: string | null
        }
        Update: {
          audio_complet_path?: string | null
          audio_complet_url?: string | null
          audio_url?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_locked?: boolean | null
          name_arabic?: string
          name_french?: string
          number?: number
          verses_count?: number | null
          video_url?: string | null
        }
        Relationships: []
      }
      student_group_members: {
        Row: {
          created_at: string | null
          group_id: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          group_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          group_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "student_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      student_groups: {
        Row: {
          color: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          name: string
          position: number | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          position?: number | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          position?: number | null
        }
        Relationships: []
      }
      student_passwords: {
        Row: {
          password: string
          source: string
          updated_at: string
          user_id: string
        }
        Insert: {
          password: string
          source?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          password?: string
          source?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      student_ranking: {
        Row: {
          created_at: string | null
          id: string
          month_points: number | null
          rank_position: number | null
          total_points: number | null
          updated_at: string | null
          user_id: string
          week_points: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          month_points?: number | null
          rank_position?: number | null
          total_points?: number | null
          updated_at?: string | null
          user_id: string
          week_points?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          month_points?: number | null
          rank_position?: number | null
          total_points?: number | null
          updated_at?: string | null
          user_id?: string
          week_points?: number | null
        }
        Relationships: []
      }
      student_reports: {
        Row: {
          appreciation: string | null
          guide: Json | null
          id: string
          langue_ar: string | null
          motivation: string | null
          note: number | null
          period_end: string | null
          period_label: string
          period_start: string | null
          sent_at: string | null
          share_token: string | null
          show_note: boolean
          snapshot: Json | null
          student_id: string
          traduction: Json | null
          updated_at: string
        }
        Insert: {
          appreciation?: string | null
          guide?: Json | null
          id?: string
          langue_ar?: string | null
          motivation?: string | null
          note?: number | null
          period_end?: string | null
          period_label: string
          period_start?: string | null
          sent_at?: string | null
          share_token?: string | null
          show_note?: boolean
          snapshot?: Json | null
          student_id: string
          traduction?: Json | null
          updated_at?: string
        }
        Update: {
          appreciation?: string | null
          guide?: Json | null
          id?: string
          langue_ar?: string | null
          motivation?: string | null
          note?: number | null
          period_end?: string | null
          period_label?: string
          period_start?: string | null
          sent_at?: string | null
          share_token?: string | null
          show_note?: boolean
          snapshot?: Json | null
          student_id?: string
          traduction?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      trash_items: {
        Row: {
          deleted_at: string
          id: string
          item_data: Json
          item_type: string
          label: string
          original_id: string
          user_id: string
        }
        Insert: {
          deleted_at?: string
          id?: string
          item_data: Json
          item_type: string
          label: string
          original_id: string
          user_id: string
        }
        Update: {
          deleted_at?: string
          id?: string
          item_data?: Json
          item_type?: string
          label?: string
          original_id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_allah_name_progress: {
        Row: {
          id: string
          is_validated: boolean
          name_id: number
          user_id: string
          validated_at: string | null
        }
        Insert: {
          id?: string
          is_validated?: boolean
          name_id: number
          user_id: string
          validated_at?: string | null
        }
        Update: {
          id?: string
          is_validated?: boolean
          name_id?: number
          user_id?: string
          validated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_allah_name_progress_name_id_fkey"
            columns: ["name_id"]
            isOneToOne: false
            referencedRelation: "allah_names"
            referencedColumns: ["id"]
          },
        ]
      }
      user_alphabet_progress: {
        Row: {
          completed_at: string | null
          created_at: string | null
          id: string
          is_completed: boolean | null
          is_validated: boolean | null
          letter_id: number
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          is_validated?: boolean | null
          letter_id: number
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          is_validated?: boolean | null
          letter_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_alphabet_progress_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "alphabet_letters"
            referencedColumns: ["id"]
          },
        ]
      }
      user_daily_prayers: {
        Row: {
          asr: boolean | null
          created_at: string | null
          date: string
          dhuhr: boolean | null
          fajr: boolean | null
          id: string
          is_checked: boolean | null
          isha: boolean | null
          maghrib: boolean | null
          prayer_name: string | null
          user_id: string
        }
        Insert: {
          asr?: boolean | null
          created_at?: string | null
          date?: string
          dhuhr?: boolean | null
          fajr?: boolean | null
          id?: string
          is_checked?: boolean | null
          isha?: boolean | null
          maghrib?: boolean | null
          prayer_name?: string | null
          user_id: string
        }
        Update: {
          asr?: boolean | null
          created_at?: string | null
          date?: string
          dhuhr?: boolean | null
          fajr?: boolean | null
          id?: string
          is_checked?: boolean | null
          isha?: boolean | null
          maghrib?: boolean | null
          prayer_name?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_flashcard_learned: {
        Row: {
          created_at: string
          flashcard_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          flashcard_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          flashcard_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_flashcard_learned_flashcard_id_fkey"
            columns: ["flashcard_id"]
            isOneToOne: false
            referencedRelation: "module_flashcards"
            referencedColumns: ["id"]
          },
        ]
      }
      user_grammaire_progress: {
        Row: {
          card_id: string
          exercices_at: string | null
          lecon_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          card_id: string
          exercices_at?: string | null
          lecon_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          card_id?: string
          exercices_at?: string | null
          lecon_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_invocation_progress: {
        Row: {
          completed_at: string | null
          created_at: string | null
          id: string
          invocation_id: number
          is_completed: boolean | null
          is_memorized: boolean | null
          is_validated: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          invocation_id: number
          is_completed?: boolean | null
          is_memorized?: boolean | null
          is_validated?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          invocation_id?: number
          is_completed?: boolean | null
          is_memorized?: boolean | null
          is_validated?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_invocation_progress_invocation_id_fkey"
            columns: ["invocation_id"]
            isOneToOne: false
            referencedRelation: "invocations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_messages: {
        Row: {
          audio_url: string | null
          content: string | null
          conversation_id: string | null
          created_at: string | null
          deleted_at: string | null
          id: string
          is_read: boolean | null
          message: string | null
          message_type: string | null
          read_at: string | null
          receiver_id: string | null
          sender_id: string | null
          sender_type: string | null
          user_id: string | null
        }
        Insert: {
          audio_url?: string | null
          content?: string | null
          conversation_id?: string | null
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string | null
          message_type?: string | null
          read_at?: string | null
          receiver_id?: string | null
          sender_id?: string | null
          sender_type?: string | null
          user_id?: string | null
        }
        Update: {
          audio_url?: string | null
          content?: string | null
          conversation_id?: string | null
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string | null
          message_type?: string | null
          read_at?: string | null
          receiver_id?: string | null
          sender_id?: string | null
          sender_type?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_nourania_progress: {
        Row: {
          completed_at: string | null
          created_at: string | null
          id: string
          is_completed: boolean | null
          is_validated: boolean | null
          lesson_id: string
          progress_percentage: number | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          is_validated?: boolean | null
          lesson_id: string
          progress_percentage?: number | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          is_validated?: boolean | null
          lesson_id?: string
          progress_percentage?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_nourania_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "nourania_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      user_prayer_progress: {
        Row: {
          card_id: string
          completed_at: string | null
          created_at: string | null
          id: string
          is_completed: boolean | null
          is_validated: boolean | null
          user_id: string
        }
        Insert: {
          card_id: string
          completed_at?: string | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          is_validated?: boolean | null
          user_id: string
        }
        Update: {
          card_id?: string
          completed_at?: string | null
          created_at?: string | null
          id?: string
          is_completed?: boolean | null
          is_validated?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_prayer_progress_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "prayer_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      user_ramadan_fasting: {
        Row: {
          created_at: string | null
          date: string
          day_number: number | null
          has_fasted: boolean | null
          id: string
          is_fasting: boolean | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          date: string
          day_number?: number | null
          has_fasted?: boolean | null
          id?: string
          is_fasting?: boolean | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          date?: string
          day_number?: number | null
          has_fasted?: boolean | null
          id?: string
          is_fasting?: boolean | null
          user_id?: string
        }
        Relationships: []
      }
      user_ramadan_progress: {
        Row: {
          completed_at: string | null
          created_at: string | null
          day_id: string
          id: string
          is_completed: boolean | null
          pdf_read: boolean | null
          quiz_completed: boolean | null
          quiz_score: number | null
          user_id: string
          video_watched: boolean | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          day_id: string
          id?: string
          is_completed?: boolean | null
          pdf_read?: boolean | null
          quiz_completed?: boolean | null
          quiz_score?: number | null
          user_id: string
          video_watched?: boolean | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          day_id?: string
          id?: string
          is_completed?: boolean | null
          pdf_read?: boolean | null
          quiz_completed?: boolean | null
          quiz_score?: number | null
          user_id?: string
          video_watched?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "user_ramadan_progress_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "ramadan_days"
            referencedColumns: ["id"]
          },
        ]
      }
      user_ramadan_video_watched: {
        Row: {
          created_at: string | null
          day_id: string | null
          id: string
          user_id: string
          video_id: string
          watched_at: string | null
        }
        Insert: {
          created_at?: string | null
          day_id?: string | null
          id?: string
          user_id: string
          video_id: string
          watched_at?: string | null
        }
        Update: {
          created_at?: string | null
          day_id?: string | null
          id?: string
          user_id?: string
          video_id?: string
          watched_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_ramadan_video_watched_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "ramadan_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_ramadan_video_watched_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "ramadan_day_videos"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_sourate_progress: {
        Row: {
          context: string
          created_at: string | null
          id: string
          is_memorized: boolean
          is_validated: boolean | null
          progress_percentage: number | null
          sourate_id: string
          user_id: string
          validated_at: string | null
        }
        Insert: {
          context?: string
          created_at?: string | null
          id?: string
          is_memorized?: boolean
          is_validated?: boolean | null
          progress_percentage?: number | null
          sourate_id: string
          user_id: string
          validated_at?: string | null
        }
        Update: {
          context?: string
          created_at?: string | null
          id?: string
          is_memorized?: boolean
          is_validated?: boolean | null
          progress_percentage?: number | null
          sourate_id?: string
          user_id?: string
          validated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_sourate_progress_sourate_id_fkey"
            columns: ["sourate_id"]
            isOneToOne: false
            referencedRelation: "sourates"
            referencedColumns: ["id"]
          },
        ]
      }
      user_sourate_verse_progress: {
        Row: {
          context: string
          created_at: string | null
          id: string
          is_memorized: boolean | null
          sourate_id: string
          user_id: string
          verse_number: number
        }
        Insert: {
          context?: string
          created_at?: string | null
          id?: string
          is_memorized?: boolean | null
          sourate_id: string
          user_id: string
          verse_number: number
        }
        Update: {
          context?: string
          created_at?: string | null
          id?: string
          is_memorized?: boolean | null
          sourate_id?: string
          user_id?: string
          verse_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_sourate_verse_progress_sourate_id_fkey"
            columns: ["sourate_id"]
            isOneToOne: false
            referencedRelation: "sourates"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_program_settings: {
        Row: {
          auto_nudge: boolean
          disabled_group_ids: string[]
          enabled: boolean
          id: number
          updated_at: string
        }
        Insert: {
          auto_nudge?: boolean
          disabled_group_ids?: string[]
          enabled?: boolean
          id?: number
          updated_at?: string
        }
        Update: {
          auto_nudge?: boolean
          disabled_group_ids?: string[]
          enabled?: boolean
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      weekly_programs: {
        Row: {
          created_at: string
          id: string
          items: Json
          message_index: number
          student_id: string
          teacher_note: string | null
          week_start: string
        }
        Insert: {
          created_at?: string
          id?: string
          items?: Json
          message_index?: number
          student_id: string
          teacher_note?: string | null
          week_start: string
        }
        Update: {
          created_at?: string
          id?: string
          items?: Json
          message_index?: number
          student_id?: string
          teacher_note?: string | null
          week_start?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      compagnon_du_jour: {
        Args: Record<PropertyKey, never>
        Returns: { niveau: number; a_grandi: boolean }[]
      }
      repondre_convocation: {
        Args: { p_id: string; p_reponse: string }
        Returns: undefined
      }
      absence_alert_targets: {
        Args: never
        Returns: {
          full_name: string
          gender: string
          parent_ids: string[]
          record_id: string
          student_id: string
        }[]
      }
      admin_students_auth_status: {
        Args: never
        Returns: {
          email_confirmed: boolean
          last_sign_in_at: string
          recovery_sent_at: string
          user_id: string
        }[]
      }
      alphabet_self_validate: {
        Args: { p_letter_id: number }
        Returns: undefined
      }
      attendance_student_groups: {
        Args: never
        Returns: {
          group_id: string
          user_id: string
        }[]
      }
      bilan_mark_read: {
        Args: { p_code: string; p_report: string }
        Returns: undefined
      }
      bilan_public: { Args: { p_code: string; p_token: string }; Returns: Json }
      can_act_for_child: { Args: { p_child: string }; Returns: boolean }
      claim_program_reward: { Args: { p_kind: string }; Returns: boolean }
      class_program_streaks: {
        Args: never
        Returns: {
          streak: number
          student_id: string
        }[]
      }
      course_reminder_targets: {
        Args: never
        Returns: {
          full_name: string
          gender: string
          lecon: string
          sourate: string
          user_id: string
        }[]
      }
      dropout_level_of: {
        Args: { p_joined: string; p_last: string; p_missed: number }
        Returns: string
      }
      eleves_connectes_30j: { Args: never; Returns: string[] }
      est_adulte: { Args: { p_user: string }; Returns: boolean }
      est_hors_classement: { Args: { _user: string }; Returns: boolean }
      find_students_by_first_name: {
        Args: { p_first: string }
        Returns: {
          display: string
          user_id: string
        }[]
      }
      generate_weekly_programs: { Args: { p_week: string }; Returns: number }
      get_pending_registrations: {
        Args: never
        Returns: {
          age: number
          created_at: string
          date_of_birth: string
          email: string
          full_name: string
          gender: string
          is_approved: boolean
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_parent_of: {
        Args: { p_child: string; p_parent: string }
        Returns: boolean
      }
      is_user_in_group: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      justify_absence: {
        Args: {
          p_child: string
          p_code: string
          p_dates: string[]
          p_reason?: string
        }
        Returns: string
      }
      link_children: { Args: { p_children: string[] }; Returns: number }
      mark_attendance_message_seen: {
        Args: { p_id: string }
        Returns: undefined
      }
      mark_comeback_seen: { Args: never; Returns: undefined }
      module_visible_for: {
        Args: { p_path: string; p_user: string }
        Returns: boolean
      }
      monitoring_annee: {
        Args: never
        Returns: {
          actifs: number
          connexions: number
          inscriptions: number
          messages: number
          mois: string
          validations: number
        }[]
      }
      move_attendance_session: {
        Args: { p_from: string; p_to: string }
        Returns: undefined
      }
      my_program_streak: { Args: never; Returns: number }
      nettoyage_historiques: { Args: never; Returns: string }
      next_program_items: { Args: { p_user: string }; Returns: Json }
      parent_bilans: {
        Args: { p_child: string; p_code: string }
        Returns: Json
      }
      parent_child_devoirs: {
        Args: { p_child: string; p_code: string }
        Returns: Json
      }
      parent_children: {
        Args: never
        Returns: {
          child_id: string
          full_name: string
        }[]
      }
      parent_code_change: {
        Args: { p_child: string; p_label: string; p_new: string; p_old: string }
        Returns: string
      }
      parent_code_check: {
        Args: { p_child: string; p_code: string }
        Returns: string
      }
      parent_code_create: {
        Args: {
          p_child: string
          p_code: string
          p_current?: string
          p_label: string
        }
        Returns: string
      }
      parent_code_label: {
        Args: { p_child: string; p_code: string }
        Returns: string
      }
      parent_lien_confirmer: {
        Args: { p_child: string; p_code: string }
        Returns: boolean
      }
      parent_liens_en_attente: {
        Args: never
        Returns: {
          child_id: string
          full_name: string
        }[]
      }
      parent_space_info: { Args: { p_child: string }; Returns: Json }
      parent_unread_count: { Args: { p_child: string }; Returns: number }
      program_deadline: {
        Args: { p_items: Json; p_week: string }
        Returns: string
      }
      program_item_done: {
        Args: { p_item: string; p_module: string; p_user: string }
        Returns: boolean
      }
      program_item_done_at: {
        Args: { p_item: string; p_module: string; p_user: string }
        Returns: string
      }
      program_item_pending: {
        Args: { p_item: string; p_module: string; p_user: string }
        Returns: boolean
      }
      program_items: {
        Args: { p_stored: Json; p_user: string; p_week: string }
        Returns: Json
      }
      program_streak: { Args: { p_user: string }; Returns: number }
      recalculate_student_points: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      stats_connexions_30j: {
        Args: never
        Returns: {
          connexions: number
          eleves: number
          jour: string
        }[]
      }
      student_engagement: {
        Args: never
        Returns: {
          full_name: string
          gender: string
          joined_at: string
          last_validation: string
          missed_streak: number
          student_id: string
          weeks: Json
        }[]
      }
      weekly_program_view: {
        Args: { p_student?: string }
        Returns: {
          full_name: string
          gender: string
          items: Json
          message_index: number
          program_id: string
          student_id: string
          teacher_note: string
          week_start: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user" | "student"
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
      app_role: ["admin", "moderator", "user", "student"],
    },
  },
} as const

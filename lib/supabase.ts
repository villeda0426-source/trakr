import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
  '';

// Use localStorage on web for SSR safety, AsyncStorage on native
const storage = Platform.OS === 'web'
  ? {
      getItem: (key: string) => Promise.resolve(
        typeof window !== 'undefined' ? window.localStorage.getItem(key) : null
      ),
      setItem: (key: string, value: string) => {
        if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
        return Promise.resolve();
      },
      removeItem: (key: string) => {
        if (typeof window !== 'undefined') window.localStorage.removeItem(key);
        return Promise.resolve();
      },
    }
  : AsyncStorage;

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, 'created_at'>;
        Update: Partial<Omit<Profile, 'id' | 'created_at'>>;
      };
      materials: {
        Row: Material;
        Insert: Omit<Material, 'id' | 'date_added' | 'last_updated'>;
        Update: Partial<Omit<Material, 'id' | 'date_added'>>;
      };
      projects: {
        Row: Project;
        Insert: Omit<Project, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Project, 'id' | 'created_at'>>;
      };
      inventory_transactions: {
        Row: Transaction;
        Insert: Omit<Transaction, 'id' | 'timestamp'>;
        Update: never;
      };
      notifications: {
        Row: AppNotification;
        Insert: Omit<AppNotification, 'id' | 'created_at'>;
        Update: Partial<Pick<AppNotification, 'is_read'>>;
      };
    };
  };
};

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: 'admin' | 'standard_user';
  is_active: boolean;
  avatar_url: string | null;
  created_at: string;
};

export type Material = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  unit: string;
  material_type: 'DURABLE' | 'CONSUMABLE';
  tracking_type: 'NONE' | 'GPS_TRACKER';
  trak4_device_id: string | null;
  last_seen_lat: number | null;
  last_seen_lng: number | null;
  last_seen_at: string | null;
  total_quantity: number;
  available_quantity: number;
  checked_out_quantity: number;
  low_stock_threshold: number;
  location: string | null;
  condition: 'new' | 'good' | 'fair' | 'needs_repair' | null;
  qr_code_url: string | null;
  qr_code_id: string | null;
  date_added: string;
  added_by: string | null;
  last_updated: string;
  is_deleted: boolean;
};

export type Project = {
  id: string;
  project_name: string;
  job_number: string | null;       // user-typed, matches Procore/existing system
  address: string | null;
  status: 'active' | 'completed' | 'on_hold';
  start_date: string | null;
  end_date: string | null;
  foreman_name: string | null;     // foreman / supervisor
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type Transaction = {
  id: string;
  material_id: string;
  project_id: string | null;
  user_id: string;
  action: 'CHECK_IN' | 'CHECK_OUT' | 'RETURN' | 'ADJUST' | 'RESTOCK';
  quantity: number;
  notes: string | null;
  timestamp: string;
  before_quantity: number;
  after_quantity: number;
};

export type AppNotification = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  related_material_id: string | null;
  is_read: boolean;
  created_at: string;
};

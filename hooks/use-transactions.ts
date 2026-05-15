import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth-store';
import type { Transaction } from '@/lib/supabase';

export type TransactionWithDetails = Transaction & {
  material?: { name: string; category: string } | null;
  project?: { project_name: string } | null;
  user?: { full_name: string | null; email: string } | null;
};

export function useTransactions() {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);

  async function getRecentTransactions(limit = 10): Promise<TransactionWithDetails[]> {
    const { data } = await supabase
      .from('inventory_transactions')
      .select(`
        *,
        material:materials(name, category),
        project:projects(project_name),
        user:profiles(full_name, email)
      `)
      .order('timestamp', { ascending: false })
      .limit(limit);
    return (data ?? []) as TransactionWithDetails[];
  }

  async function getMaterialTransactions(materialId: string): Promise<TransactionWithDetails[]> {
    const { data } = await supabase
      .from('inventory_transactions')
      .select(`
        *,
        project:projects(project_name),
        user:profiles(full_name, email)
      `)
      .eq('material_id', materialId)
      .order('timestamp', { ascending: false });
    return (data ?? []) as TransactionWithDetails[];
  }

  async function getAllTransactions(filters?: {
    startDate?: string;
    endDate?: string;
    action?: string;
    projectId?: string;
    userId?: string;
  }): Promise<TransactionWithDetails[]> {
    let query = supabase
      .from('inventory_transactions')
      .select(`
        *,
        material:materials(name, category),
        project:projects(project_name),
        user:profiles(full_name, email)
      `)
      .order('timestamp', { ascending: false });

    if (filters?.startDate) query = query.gte('timestamp', filters.startDate);
    if (filters?.endDate) query = query.lte('timestamp', filters.endDate);
    if (filters?.action) query = query.eq('action', filters.action);
    if (filters?.projectId) query = query.eq('project_id', filters.projectId);
    if (filters?.userId) query = query.eq('user_id', filters.userId);

    const { data } = await query;
    return (data ?? []) as TransactionWithDetails[];
  }

  async function logTransaction(tx: {
    material_id: string;
    project_id?: string | null;
    action: Transaction['action'];
    quantity: number;
    notes?: string | null;
    before_quantity: number;
    after_quantity: number;
  }) {
    if (!user) throw new Error('Not authenticated');
    setLoading(true);
    try {
      const { error } = await supabase.from('inventory_transactions').insert({
        ...tx,
        user_id: user.id,
      });
      if (error) throw error;
    } finally {
      setLoading(false);
    }
  }

  // Returns the most recent CHECK_OUT transaction for a material, with project info
  async function getLastCheckout(materialId: string) {
    const { data } = await supabase
      .from('inventory_transactions')
      .select('*, project:projects(id, project_name, job_number)')
      .eq('material_id', materialId)
      .eq('action', 'CHECK_OUT')
      .order('timestamp', { ascending: false })
      .limit(1)
      .maybeSingle();
    return data as (TransactionWithDetails & {
      project: { id: string; project_name: string; job_number: string | null } | null;
    }) | null;
  }

  return {
    loading,
    getRecentTransactions,
    getMaterialTransactions,
    getAllTransactions,
    getLastCheckout,
    logTransaction,
  };
}

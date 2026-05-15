import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth-store';
import type { Project } from '@/lib/supabase';

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuthStore();

  useEffect(() => {
    fetchProjects();
  }, []);

  async function fetchProjects() {
    setLoading(true);
    const { data } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });
    setProjects((data ?? []) as Project[]);
    setLoading(false);
  }

  async function getProject(id: string): Promise<Project | null> {
    const { data } = await supabase.from('projects').select('*').eq('id', id).single();
    return data as Project | null;
  }

  async function createProject(input: Omit<Project, 'id' | 'created_at' | 'updated_at' | 'created_by'>) {
    if (!user) throw new Error('Not authenticated');
    const { data, error } = await supabase
      .from('projects')
      .insert({ ...input, created_by: user.id })
      .select()
      .single();
    if (error) throw error;
    setProjects((prev) => [data as Project, ...prev]);
    return data as Project;
  }

  async function updateProject(id: string, updates: Partial<Project>) {
    const { error } = await supabase
      .from('projects')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
  }

  // Returns net checked-out quantity per project (CHECK_OUT minus RETURN)
  async function getProjectStats(): Promise<Record<string, number>> {
    const { data } = await supabase
      .from('inventory_transactions')
      .select('project_id, action, quantity')
      .in('action', ['CHECK_OUT', 'RETURN'])
      .not('project_id', 'is', null);

    if (!data) return {};

    const counts: Record<string, number> = {};
    data.forEach((tx) => {
      if (!tx.project_id) return;
      if (tx.action === 'CHECK_OUT') counts[tx.project_id] = (counts[tx.project_id] ?? 0) + tx.quantity;
      if (tx.action === 'RETURN')    counts[tx.project_id] = (counts[tx.project_id] ?? 0) - tx.quantity;
    });

    Object.keys(counts).forEach((k) => { counts[k] = Math.max(0, counts[k]); });
    return counts;
  }

  const activeProjects = projects.filter((p) => p.status === 'active');

  return {
    projects,
    activeProjects,
    loading,
    getProject,
    createProject,
    updateProject,
    getProjectStats,
    refresh: fetchProjects,
  };
}

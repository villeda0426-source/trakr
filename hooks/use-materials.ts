import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useMaterialsStore } from '@/stores/materials-store';
import type { Material } from '@/lib/supabase';

// ─── Module-level singleton ───────────────────────────────────────────────────
// All screens that call useMaterials() share ONE Supabase channel. The
// ref-count ensures we open it on the first mount and close it only when
// every consumer has unmounted — preventing the
// "cannot add postgres_changes callbacks after subscribe()" error that occurs
// when multiple tab screens are alive simultaneously.

let channel: ReturnType<typeof supabase.channel> | null = null;
let mountCount = 0;

async function fetchMaterials() {
  const { data } = await supabase
    .from('materials')
    .select('*')
    .eq('is_deleted', false)
    .order('name');
  if (data) useMaterialsStore.getState().setMaterials(data as Material[]);
}

function openChannel() {
  channel = supabase
    .channel('materials-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'materials' },
      (payload) => {
        const store = useMaterialsStore.getState();
        if (payload.eventType === 'DELETE') {
          store.removeMaterial(payload.old.id as string);
        } else {
          store.upsertMaterial(payload.new as Material);
        }
      }
    )
    .subscribe();
}

function closeChannel() {
  if (channel) {
    supabase.removeChannel(channel);
    channel = null;
  }
}
// ─────────────────────────────────────────────────────────────────────────────

export function useMaterials() {
  const store = useMaterialsStore();

  useEffect(() => {
    mountCount++;
    if (mountCount === 1) {
      fetchMaterials();
      openChannel();
    }
    return () => {
      mountCount--;
      if (mountCount === 0) closeChannel();
    };
  }, []);

  async function getMaterial(id: string) {
    const { data } = await supabase.from('materials').select('*').eq('id', id).single();
    return data as Material | null;
  }

  async function createMaterial(
    input: Omit<Material, 'id' | 'date_added' | 'last_updated' | 'is_deleted'>
  ) {
    const { data, error } = await supabase
      .from('materials')
      .insert({ ...input, is_deleted: false })
      .select()
      .single();
    if (error) throw error;
    return data as Material;
  }

  async function updateMaterial(id: string, updates: Partial<Material>) {
    const { error } = await supabase
      .from('materials')
      .update({ ...updates, last_updated: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
  }

  async function softDeleteMaterial(id: string) {
    const { error } = await supabase
      .from('materials')
      .update({ is_deleted: true, last_updated: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
    useMaterialsStore.getState().removeMaterial(id);
  }

  async function updateQuantity(
    materialId: string,
    action: 'CHECK_IN' | 'CHECK_OUT' | 'RETURN' | 'ADJUST' | 'RESTOCK',
    quantity: number
  ) {
    const { error } = await supabase.rpc('update_material_quantity', {
      p_material_id: materialId,
      p_action: action,
      p_quantity: quantity,
    });
    if (error) throw error;
  }

  return {
    materials: store.materials,
    lowStockCount: store.lowStockCount,
    totalCheckedOut: store.totalCheckedOut,
    getMaterial,
    createMaterial,
    updateMaterial,
    softDeleteMaterial,
    updateQuantity,
    refresh: fetchMaterials,
  };
}

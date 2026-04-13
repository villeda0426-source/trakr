import { create } from 'zustand';
import type { Material } from '@/lib/supabase';

type MaterialsStore = {
  materials: Material[];
  lowStockCount: number;
  totalCheckedOut: number;
  setMaterials: (materials: Material[]) => void;
  upsertMaterial: (material: Material) => void;
  removeMaterial: (id: string) => void;
};

function computeStats(materials: Material[]) {
  const active = materials.filter((m) => !m.is_deleted);
  return {
    lowStockCount: active.filter(
      (m) => m.available_quantity <= m.low_stock_threshold
    ).length,
    totalCheckedOut: active.reduce((sum, m) => sum + m.checked_out_quantity, 0),
  };
}

export const useMaterialsStore = create<MaterialsStore>((set) => ({
  materials: [],
  lowStockCount: 0,
  totalCheckedOut: 0,
  setMaterials: (materials) =>
    set({ materials, ...computeStats(materials) }),
  upsertMaterial: (material) =>
    set((state) => {
      const exists = state.materials.findIndex((m) => m.id === material.id);
      const updated =
        exists >= 0
          ? state.materials.map((m) => (m.id === material.id ? material : m))
          : [...state.materials, material];
      return { materials: updated, ...computeStats(updated) };
    }),
  removeMaterial: (id) =>
    set((state) => {
      const updated = state.materials.filter((m) => m.id !== id);
      return { materials: updated, ...computeStats(updated) };
    }),
}));

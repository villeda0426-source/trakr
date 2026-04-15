import { useState, useCallback, useMemo } from 'react';
import { View, Text, ScrollView, TextInput, Pressable, FlatList } from 'react-native';
import { CategoryList, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMaterials } from '@/hooks/use-materials';
import { MaterialCard } from '@/components/material-card';

type Filter = { category: string; type: 'all' | 'DURABLE' | 'CONSUMABLE'; lowStockOnly: boolean };

export default function SearchScreen() {
  const C = useTheme();
  const { materials } = useMaterials();
  const [query, setQuery]           = useState('');
  const [filters, setFilters]       = useState<Filter>({ category: '', type: 'all', lowStockOnly: false });
  const [showFilters, setShowFilters] = useState(false);

  const activeMaterials = useMemo(() => materials.filter((m) => !m.is_deleted), [materials]);

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    return activeMaterials.filter((m) => {
      if (q && !m.name.toLowerCase().includes(q) && !m.category.toLowerCase().includes(q) && !(m.location ?? '').toLowerCase().includes(q)) return false;
      if (filters.category && m.category !== filters.category) return false;
      if (filters.type !== 'all' && m.material_type !== filters.type) return false;
      if (filters.lowStockOnly && m.available_quantity > m.low_stock_threshold) return false;
      return true;
    });
  }, [activeMaterials, query, filters]);

  const activeFilterCount = [filters.category, filters.type !== 'all' ? '1' : '', filters.lowStockOnly ? '1' : ''].filter(Boolean).length;

  return (
    <View style={{ flex: 1, backgroundColor: C.background }}>
      {/* Header */}
      <View style={{ backgroundColor: C.navy, paddingTop: 56, paddingBottom: 16, paddingHorizontal: 16 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff', marginBottom: 12 }}>Search</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: Radius.md, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 }}>
            <Text style={{ fontSize: 16, marginRight: 8 }}>🔍</Text>
            <TextInput
              value={query} onChangeText={setQuery}
              placeholder="Search by name, category, or location..."
              placeholderTextColor="rgba(255,255,255,0.4)"
              style={{ flex: 1, color: '#fff', fontSize: 14, paddingVertical: 12 }}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')}>
                <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 16 }}>✕</Text>
              </Pressable>
            )}
          </View>
          <Pressable
            onPress={() => setShowFilters((v) => !v)}
            style={{ backgroundColor: activeFilterCount > 0 ? C.orange : 'rgba(255,255,255,0.12)', borderRadius: Radius.md, width: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ fontSize: 18 }}>⚙️</Text>
            {activeFilterCount > 0 && (
              <View style={{ position: 'absolute', top: 6, right: 6, width: 14, height: 14, borderRadius: 7, backgroundColor: C.background, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 9, fontWeight: '700', color: C.navy }}>{activeFilterCount}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {/* Filters panel */}
      {showFilters && (
        <View style={{ backgroundColor: C.surface, padding: 14, gap: 12, borderBottomWidth: 1, borderBottomColor: C.border }}>
          <View>
            <Text style={{ fontSize: 12, fontWeight: '600', color: C.textMuted, marginBottom: 8 }}>MATERIAL TYPE</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['all', 'DURABLE', 'CONSUMABLE'] as const).map((t) => (
                <Pressable key={t} onPress={() => setFilters((f) => ({ ...f, type: t }))}
                  style={{ paddingVertical: 6, paddingHorizontal: 14, borderRadius: Radius.full,
                    backgroundColor: filters.type === t ? C.navy : C.background,
                    borderWidth: 1, borderColor: filters.type === t ? C.navy : C.border }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: filters.type === t ? '#fff' : C.textSecondary }}>
                    {t === 'all' ? 'All' : t === 'DURABLE' ? 'Durable' : 'Consumable'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <Pressable onPress={() => setFilters((f) => ({ ...f, lowStockOnly: !f.lowStockOnly }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2,
              borderColor: filters.lowStockOnly ? C.error : C.border,
              backgroundColor: filters.lowStockOnly ? C.error : 'transparent',
              alignItems: 'center', justifyContent: 'center' }}>
              {filters.lowStockOnly && <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>✓</Text>}
            </View>
            <Text style={{ fontSize: 14, color: C.textPrimary }}>Low stock items only</Text>
          </Pressable>

          <View>
            <Text style={{ fontSize: 12, fontWeight: '600', color: C.textMuted, marginBottom: 8 }}>CATEGORY</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {['', ...CategoryList].map((cat) => (
                <Pressable key={cat || 'all'} onPress={() => setFilters((f) => ({ ...f, category: cat }))}
                  style={{ paddingVertical: 6, paddingHorizontal: 14, borderRadius: Radius.full,
                    backgroundColor: filters.category === cat ? C.textPrimary : C.background,
                    borderWidth: 1, borderColor: filters.category === cat ? C.textPrimary : C.border }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: filters.category === cat ? C.background : C.textSecondary }}>
                    {cat || 'All Categories'}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {activeFilterCount > 0 && (
            <Pressable onPress={() => setFilters({ category: '', type: 'all', lowStockOnly: false })}>
              <Text style={{ color: C.error, fontWeight: '600', fontSize: 13 }}>Clear all filters</Text>
            </Pressable>
          )}
        </View>
      )}

      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <View style={{ paddingHorizontal: 16, paddingTop: 8 }}><MaterialCard material={item} /></View>}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: 32 }}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={
          <Text style={{ fontSize: 13, color: C.textMuted, paddingHorizontal: 16, paddingVertical: 4 }}>
            {results.length} result{results.length !== 1 ? 's' : ''}{query ? ` for "${query}"` : ''}
          </Text>
        }
        ListEmptyComponent={
          <View style={{ alignItems: 'center', paddingTop: 60, gap: 8 }}>
            <Text style={{ fontSize: 40 }}>🔍</Text>
            <Text style={{ fontSize: 16, fontWeight: '600', color: C.textPrimary }}>No materials found</Text>
            <Text style={{ fontSize: 13, color: C.textMuted }}>
              {query ? 'Try a different search term' : 'No materials match your filters'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, FlatList, Pressable, Alert, Modal,
  KeyboardAvoidingView, ScrollView, TextInput, RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { format } from 'date-fns';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useProjects } from '@/hooks/use-projects';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { Project } from '@/lib/supabase';

type StatusFilter = 'all' | 'active' | 'on_hold' | 'completed';

const STATUS_FILTERS: { label: string; value: StatusFilter }[] = [
  { label: 'All',       value: 'all'       },
  { label: 'Active',    value: 'active'    },
  { label: 'On Hold',   value: 'on_hold'   },
  { label: 'Completed', value: 'completed' },
];

const STATUS_OPTIONS = [
  { label: 'Active',    value: 'active'    },
  { label: 'On Hold',   value: 'on_hold'   },
  { label: 'Completed', value: 'completed' },
];

const BLANK_FORM = {
  project_name: '',
  job_number:   '',
  address:      '',
  status:       'active' as Project['status'],
  start_date:   '',
  foreman_name: '',
  notes:        '',
};

export default function JobsScreen() {
  const C = useTheme();
  const router = useRouter();
  const { projects, createProject, getProjectStats, loading, refresh } = useProjects();

  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');
  const [searchQuery,  setSearchQuery]  = useState('');
  const [showForm,     setShowForm]     = useState(false);
  const [submitting,   setSubmitting]   = useState(false);
  const [formData,     setFormData]     = useState(BLANK_FORM);
  const [checkoutCounts, setCheckoutCounts] = useState<Record<string, number>>({});

  const loadStats = useCallback(async () => {
    const counts = await getProjectStats();
    setCheckoutCounts(counts);
  }, []);

  useEffect(() => { loadStats(); }, []);

  const onRefresh = useCallback(async () => {
    await Promise.all([refresh(), loadStats()]);
  }, [refresh, loadStats]);

  const filteredJobs = useMemo(() => {
    let list = projects;
    if (filterStatus !== 'all') list = list.filter((p) => p.status === filterStatus);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((p) =>
        p.project_name.toLowerCase().includes(q) ||
        (p.job_number ?? '').toLowerCase().includes(q) ||
        (p.address ?? '').toLowerCase().includes(q) ||
        (p.foreman_name ?? '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [projects, filterStatus, searchQuery]);

  async function handleCreate() {
    if (!formData.project_name.trim()) { Alert.alert('Required', 'Job name is required'); return; }
    if (!formData.job_number.trim())   { Alert.alert('Required', 'Job number is required'); return; }
    setSubmitting(true);
    try {
      await createProject({
        project_name: formData.project_name.trim(),
        job_number:   formData.job_number.trim(),
        address:      formData.address.trim()      || null,
        status:       formData.status,
        start_date:   formData.start_date.trim()   || null,
        end_date:     null,
        foreman_name: formData.foreman_name.trim() || null,
        notes:        formData.notes.trim()        || null,
      });
      setFormData(BLANK_FORM);
      setShowForm(false);
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to create job');
    } finally {
      setSubmitting(false);
    }
  }

  function setField(key: keyof typeof BLANK_FORM) {
    return (value: string) => setFormData((f) => ({ ...f, [key]: value }));
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.background }}>
      {/* ── Header ─────────────────────────────────────────── */}
      <View style={{ backgroundColor: C.navy, paddingTop: 56, paddingBottom: 16, paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff' }}>Jobs</Text>
          <Pressable
            onPress={() => setShowForm(true)}
            style={({ pressed }) => ({
              backgroundColor: C.orange, borderRadius: Radius.md,
              paddingVertical: 8, paddingHorizontal: 14,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text style={{ color: C.background, fontWeight: '700', fontSize: 13 }}>＋ New Job</Text>
          </Pressable>
        </View>
        <View style={{
          backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: Radius.md,
          flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12,
        }}>
          <Text style={{ fontSize: 14, marginRight: 8 }}>🔍</Text>
          <TextInput
            value={searchQuery} onChangeText={setSearchQuery}
            placeholder="Search by name, number, foreman..."
            placeholderTextColor="rgba(255,255,255,0.4)"
            style={{ flex: 1, color: '#fff', fontSize: 14, paddingVertical: 10 }}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14 }}>✕</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* ── Status filter chips ─────────────────────────────── */}
      <ScrollView
        horizontal showsHorizontalScrollIndicator={false}
        style={{ backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8, flexDirection: 'row' }}
      >
        {STATUS_FILTERS.map((f) => (
          <Pressable
            key={f.value}
            onPress={() => setFilterStatus(f.value)}
            style={{
              paddingVertical: 6, paddingHorizontal: 14, borderRadius: Radius.full,
              backgroundColor: filterStatus === f.value ? C.textPrimary : C.background,
              borderWidth: 1, borderColor: filterStatus === f.value ? C.textPrimary : C.border,
            }}
          >
            <Text style={{
              fontSize: 12, fontWeight: '600',
              color: filterStatus === f.value ? C.background : C.textSecondary,
            }}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* ── Jobs list ───────────────────────────────────────── */}
      <FlatList
        data={filteredJobs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={C.textPrimary} />
        }
        renderItem={({ item }) => <JobCard item={item} checkedOut={checkoutCounts[item.id] ?? 0} />}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', paddingTop: 64, gap: 8 }}>
            <Text style={{ fontSize: 40 }}>🏗️</Text>
            <Text style={{ fontSize: 16, fontWeight: '600', color: C.textPrimary }}>
              {searchQuery || filterStatus !== 'all' ? 'No jobs match your search' : 'No jobs yet'}
            </Text>
            <Text style={{ fontSize: 13, color: C.textMuted, textAlign: 'center', paddingHorizontal: 32 }}>
              {'Tap "＋ New Job" to get started'}
            </Text>
          </View>
        }
      />

      {/* ── New Job modal ───────────────────────────────────── */}
      <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} onPress={() => setShowForm(false)} />
          <View style={{ backgroundColor: C.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20 }}>
            <ScrollView
              contentContainerStyle={{ padding: 24, gap: 16, paddingBottom: 40 }}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={{ fontSize: 18, fontWeight: '700', color: C.textPrimary }}>New Job</Text>

              <Input
                label="Job Name *"
                value={formData.project_name}
                onChangeText={setField('project_name')}
                placeholder="e.g. Downtown Office Renovation"
                autoFocus
              />
              <Input
                label="Job Number *"
                value={formData.job_number}
                onChangeText={setField('job_number')}
                placeholder="e.g. 2024-001"
                hint="Match your Procore or existing system number"
                autoCapitalize="characters"
              />
              <Select
                label="Status"
                value={formData.status}
                options={STATUS_OPTIONS}
                onSelect={(v) => setFormData((f) => ({ ...f, status: v as Project['status'] }))}
              />
              <Input
                label="Foreman / Supervisor"
                value={formData.foreman_name}
                onChangeText={setField('foreman_name')}
                placeholder="Name of site foreman or supervisor"
                autoCapitalize="words"
              />
              <Input
                label="Address / Location"
                value={formData.address}
                onChangeText={setField('address')}
                placeholder="123 Main St, City, State"
              />
              <Input
                label="Start Date"
                value={formData.start_date}
                onChangeText={setField('start_date')}
                placeholder="e.g. 2024-01-15"
              />
              <Input
                label="Notes (optional)"
                value={formData.notes}
                onChangeText={setField('notes')}
                placeholder="Any relevant notes..."
                multiline
                numberOfLines={3}
                style={{ minHeight: 80, textAlignVertical: 'top' }}
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button label="Cancel" onPress={() => setShowForm(false)} variant="secondary" fullWidth />
                <Button label="Create Job" onPress={handleCreate} loading={submitting} fullWidth />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// ── Job card component ──────────────────────────────────────────────────────
function JobCard({ item, checkedOut }: { item: Project; checkedOut: number }) {
  const C = useTheme();
  const router = useRouter();

  return (
    <Pressable
      onPress={() => router.push(`/(app)/project/${item.id}`)}
      style={({ pressed }) => ({
        backgroundColor: C.surface, borderRadius: Radius.lg,
        padding: 16, opacity: pressed ? 0.9 : 1, gap: 8,
        borderWidth: checkedOut > 0 ? 1.5 : 1,
        borderColor: checkedOut > 0 ? C.textPrimary + '40' : C.border,
      })}
    >
      {/* Job number + name + status */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <View style={{ flex: 1, gap: 2 }}>
          {item.job_number ? (
            <Text style={{ fontSize: 11, fontWeight: '700', color: C.textMuted, fontFamily: 'monospace', letterSpacing: 0.5 }}>
              {item.job_number}
            </Text>
          ) : null}
          <Text style={{ fontSize: 16, fontWeight: '700', color: C.textPrimary }} numberOfLines={1}>
            {item.project_name}
          </Text>
        </View>
        <Badge variant={item.status} />
      </View>

      {/* Foreman + address */}
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
        {item.foreman_name ? (
          <Text style={{ fontSize: 12, color: C.textMuted }}>👤 {item.foreman_name}</Text>
        ) : null}
        {item.address ? (
          <Text style={{ fontSize: 12, color: C.textMuted, flex: 1 }} numberOfLines={1}>
            📍 {item.address}
          </Text>
        ) : null}
      </View>

      {/* Start date + checkout count */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {item.start_date ? (
          <Text style={{ fontSize: 11, color: C.textMuted }}>
            Started {format(new Date(item.start_date), 'MMM d, yyyy')}
          </Text>
        ) : (
          <Text style={{ fontSize: 11, color: C.textMuted }}>
            Created {format(new Date(item.created_at), 'MMM d, yyyy')}
          </Text>
        )}
        {checkedOut > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.textPrimary }} />
            <Text style={{ fontSize: 12, fontWeight: '600', color: C.textPrimary }}>
              {checkedOut} unit{checkedOut !== 1 ? 's' : ''} out
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

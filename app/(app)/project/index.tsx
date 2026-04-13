import { useState } from 'react';
import { View, Text, FlatList, Pressable, Alert, Modal, KeyboardAvoidingView } from 'react-native';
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

export default function ProjectsScreen() {
  const C = useTheme();
  const router = useRouter();
  const { projects, createProject, loading, refresh } = useProjects();
  const [showForm, setShowForm]   = useState(false);
  const [formData, setFormData]   = useState({ project_name: '', address: '', status: 'active' as Project['status'] });
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate() {
    if (!formData.project_name.trim()) { Alert.alert('Project name is required'); return; }
    setSubmitting(true);
    try {
      await createProject({ project_name: formData.project_name.trim(), address: formData.address.trim() || null, status: formData.status, start_date: null, end_date: null });
      setFormData({ project_name: '', address: '', status: 'active' });
      setShowForm(false);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.background }}>
      <FlatList
        data={projects}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 100 }}
        contentInsetAdjustmentBehavior="automatic"
        onRefresh={refresh}
        refreshing={loading}
        ListHeaderComponent={
          <Pressable onPress={() => setShowForm(true)}
            style={({ pressed }) => ({
              backgroundColor: C.orange, borderRadius: Radius.lg, padding: 16,
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
              gap: 8, opacity: pressed ? 0.85 : 1, marginBottom: 4,
            })}>
            <Text style={{ fontSize: 18 }}>➕</Text>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>New Project</Text>
          </Pressable>
        }
        ListEmptyComponent={
          <View style={{ alignItems: 'center', paddingTop: 48, gap: 8 }}>
            <Text style={{ fontSize: 40 }}>🏗️</Text>
            <Text style={{ fontSize: 16, fontWeight: '600', color: C.textPrimary }}>No projects yet</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/(app)/project/${item.id}`)}
            style={({ pressed }) => ({
              backgroundColor: C.surface, borderRadius: Radius.lg, padding: 16,
              opacity: pressed ? 0.9 : 1, gap: 8,
            })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.textPrimary, flex: 1 }}>{item.project_name}</Text>
              <Badge variant={item.status} />
            </View>
            {item.address && <Text style={{ fontSize: 13, color: C.textMuted }}>📍 {item.address}</Text>}
            <Text style={{ fontSize: 12, color: C.textMuted }}>
              Created {format(new Date(item.created_at), 'MMM d, yyyy')}
            </Text>
          </Pressable>
        )}
      />

      <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={() => setShowForm(false)} />
          <View style={{ backgroundColor: C.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, gap: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: C.textPrimary }}>New Project</Text>
            <Input label="Project Name *" value={formData.project_name} onChangeText={(t) => setFormData((f) => ({ ...f, project_name: t }))} placeholder="e.g. Downtown Office Renovation" />
            <Input label="Address" value={formData.address} onChangeText={(t) => setFormData((f) => ({ ...f, address: t }))} placeholder="123 Main St" />
            <Select label="Status" value={formData.status}
              options={[{ label: 'Active', value: 'active' }, { label: 'On Hold', value: 'on_hold' }]}
              onSelect={(v) => setFormData((f) => ({ ...f, status: v as Project['status'] }))} placeholder="Select status" />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Cancel" onPress={() => setShowForm(false)} variant="secondary" fullWidth />
              <Button label="Create" onPress={handleCreate} loading={submitting} fullWidth />
            </View>
            <View style={{ height: 16 }} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

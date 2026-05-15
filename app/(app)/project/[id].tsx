import { useEffect, useState } from 'react';
import { View, Text, ScrollView, Alert, Pressable, Modal, KeyboardAvoidingView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { format } from 'date-fns';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useProjects } from '@/hooks/use-projects';
import { useTransactions } from '@/hooks/use-transactions';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { TransactionRow } from '@/components/transaction-row';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import type { Project } from '@/lib/supabase';
import type { TransactionWithDetails } from '@/hooks/use-transactions';

const STATUS_OPTIONS = [
  { label: 'Active',    value: 'active'    },
  { label: 'On Hold',   value: 'on_hold'   },
  { label: 'Completed', value: 'completed' },
];

type MaterialStat = {
  material_id: string;
  name: string;
  unit: string;
  checkedOut: number;
  returned: number;
  lastCheckoutTx: TransactionWithDetails | null;
  returnTxs: TransactionWithDetails[];
};

export default function JobDetailScreen() {
  const C = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { getProject, updateProject } = useProjects();
  const { getAllTransactions }         = useTransactions();

  const [project,      setProject]      = useState<Project | null>(null);
  const [transactions, setTransactions] = useState<TransactionWithDetails[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [showEdit,     setShowEdit]     = useState(false);
  const [saving,       setSaving]       = useState(false);
  const [editData,     setEditData]     = useState<Partial<Project>>({});

  useEffect(() => { load(); }, [id]);

  async function load() {
    setLoading(true);
    const [proj, txns] = await Promise.all([
      getProject(id),
      getAllTransactions({ projectId: id }),
    ]);
    setProject(proj);
    setTransactions(txns);
    setLoading(false);
  }

  async function handleStatusChange(status: string) {
    await updateProject(id, { status: status as Project['status'] });
    setProject((p) => p ? { ...p, status: status as Project['status'] } : p);
  }

  async function handleSaveEdit() {
    setSaving(true);
    try {
      await updateProject(id, editData);
      setProject((p) => p ? { ...p, ...editData } : p);
      setShowEdit(false);
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to update job');
    } finally {
      setSaving(false);
    }
  }

  // Compute per-material stats for this job
  const materialStats = (() => {
    const map = new Map<string, MaterialStat>();

    // Process in time order (oldest first) so lastCheckoutTx is the most recent
    const sorted = [...transactions].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    sorted.forEach((tx) => {
      if (tx.action !== 'CHECK_OUT' && tx.action !== 'RETURN') return;
      const key = tx.material_id;
      if (!map.has(key)) {
        map.set(key, {
          material_id: key,
          name: tx.material?.name ?? 'Unknown',
          unit: '',
          checkedOut: 0,
          returned: 0,
          lastCheckoutTx: null,
          returnTxs: [],
        });
      }
      const stat = map.get(key)!;
      if (tx.action === 'CHECK_OUT') {
        stat.checkedOut += tx.quantity;
        stat.lastCheckoutTx = tx;
      }
      if (tx.action === 'RETURN') {
        stat.returned += tx.quantity;
        stat.returnTxs.push(tx);
      }
    });

    return Array.from(map.values());
  })();

  const currentlyOut  = materialStats.filter((s) => s.checkedOut - s.returned > 0);
  const fullyReturned = materialStats.filter((s) => s.returned > 0 && s.checkedOut - s.returned <= 0);

  if (loading) return <LoadingSpinner message="Loading job..." />;
  if (!project) return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.background }}>
      <Text style={{ color: C.textMuted }}>Job not found</Text>
    </View>
  );

  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1 }}
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: C.background }}
    >
      {/* ── Header ─────────────────────────────────────────── */}
      <View style={{ backgroundColor: C.navy, padding: 20, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flex: 1, gap: 2 }}>
            {project.job_number ? (
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#ffffff60', fontFamily: 'monospace', letterSpacing: 0.5 }}>
                {project.job_number}
              </Text>
            ) : null}
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff', lineHeight: 28 }}>
              {project.project_name}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 6 }}>
            <Badge variant={project.status} />
            <Pressable
              onPress={() => { setEditData({ project_name: project.project_name, job_number: project.job_number ?? '', address: project.address ?? '', foreman_name: project.foreman_name ?? '', notes: project.notes ?? '', start_date: project.start_date ?? '' }); setShowEdit(true); }}
              style={{ backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}
            >
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>Edit</Text>
            </Pressable>
          </View>
        </View>

        {project.foreman_name ? (
          <Text style={{ color: '#ffffff80', fontSize: 13 }}>👤 {project.foreman_name}</Text>
        ) : null}
        {project.address ? (
          <Text style={{ color: '#ffffff80', fontSize: 13 }}>📍 {project.address}</Text>
        ) : null}
        {project.start_date ? (
          <Text style={{ color: '#ffffff60', fontSize: 12 }}>
            Started {format(new Date(project.start_date), 'MMM d, yyyy')}
          </Text>
        ) : null}
        {project.notes ? (
          <View style={{ backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 8, padding: 10, marginTop: 4 }}>
            <Text style={{ color: '#ffffffcc', fontSize: 13 }}>{project.notes}</Text>
          </View>
        ) : null}
      </View>

      <View style={{ padding: 16, gap: 16 }}>
        {/* Status change */}
        <Card>
          <Select
            label="Job Status"
            value={project.status}
            options={STATUS_OPTIONS}
            onSelect={handleStatusChange}
          />
        </Card>

        {/* Currently checked out */}
        <View>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary, marginBottom: 8 }}>
            Currently Checked Out {currentlyOut.length > 0 ? `(${currentlyOut.length} item${currentlyOut.length !== 1 ? 's' : ''})` : ''}
          </Text>
          {currentlyOut.length === 0 ? (
            <Card>
              <Text style={{ color: C.textMuted, fontSize: 14, textAlign: 'center', padding: 8 }}>
                No materials currently checked out to this job
              </Text>
            </Card>
          ) : (
            <View style={{ gap: 8 }}>
              {currentlyOut.map((s) => {
                const netOut = s.checkedOut - s.returned;
                const tx = s.lastCheckoutTx;
                const checkedOutBy = tx?.notes
                  ? tx.notes.match(/Checked out by:\s*([^.]+)/)?.[1]?.trim()
                  : null;
                return (
                  <Card key={s.material_id} padding={14}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary }}>{s.name}</Text>
                        <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
                          {checkedOutBy ? (
                            <Text style={{ fontSize: 12, color: C.textMuted }}>👤 {checkedOutBy}</Text>
                          ) : null}
                          {tx ? (
                            <Text style={{ fontSize: 12, color: C.textMuted }}>
                              📅 {format(new Date(tx.timestamp), 'MMM d, yyyy')}
                            </Text>
                          ) : null}
                          {tx?.notes && !checkedOutBy ? (
                            <Text style={{ fontSize: 12, color: C.textMuted }} numberOfLines={1}>{tx.notes}</Text>
                          ) : null}
                        </View>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 2 }}>
                        <Text style={{ fontSize: 22, fontWeight: '800', color: C.textPrimary, fontVariant: ['tabular-nums'] }}>
                          {netOut}
                        </Text>
                        <Text style={{ fontSize: 11, color: C.textMuted }}>units out</Text>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </View>

        {/* Return history */}
        {fullyReturned.length > 0 && (
          <View>
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary, marginBottom: 8 }}>
              Returned ({fullyReturned.length})
            </Text>
            <View style={{ gap: 8 }}>
              {fullyReturned.map((s) => (
                <Card key={s.material_id} padding={14}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: C.textPrimary }}>{s.name}</Text>
                      {s.returnTxs[0] ? (
                        <Text style={{ fontSize: 12, color: C.textMuted }}>
                          Returned {format(new Date(s.returnTxs[0].timestamp), 'MMM d, yyyy')}
                        </Text>
                      ) : null}
                    </View>
                    <Badge variant="RETURN" label="Returned" />
                  </View>
                </Card>
              ))}
            </View>
          </View>
        )}

        {/* Full transaction history */}
        <View>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary, marginBottom: 8 }}>
            All Transactions ({transactions.length})
          </Text>
          <Card padding={12}>
            {transactions.length === 0 ? (
              <Text style={{ color: C.textMuted, fontSize: 14, textAlign: 'center', padding: 16 }}>
                No transactions yet
              </Text>
            ) : (
              transactions.map((tx) => <TransactionRow key={tx.id} transaction={tx} />)
            )}
          </Card>
        </View>
      </View>

      {/* ── Edit Job modal ──────────────────────────────────── */}
      <Modal visible={showEdit} transparent animationType="slide" onRequestClose={() => setShowEdit(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} onPress={() => setShowEdit(false)} />
          <View style={{ backgroundColor: C.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20 }}>
            <ScrollView
              contentContainerStyle={{ padding: 24, gap: 16, paddingBottom: 40 }}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={{ fontSize: 18, fontWeight: '700', color: C.textPrimary }}>Edit Job</Text>
              <Input
                label="Job Name *"
                value={editData.project_name ?? ''}
                onChangeText={(t) => setEditData((d) => ({ ...d, project_name: t }))}
                placeholder="Job name"
              />
              <Input
                label="Job Number"
                value={editData.job_number ?? ''}
                onChangeText={(t) => setEditData((d) => ({ ...d, job_number: t }))}
                placeholder="e.g. 2024-001"
              />
              <Input
                label="Foreman / Supervisor"
                value={editData.foreman_name ?? ''}
                onChangeText={(t) => setEditData((d) => ({ ...d, foreman_name: t }))}
                placeholder="Name"
                autoCapitalize="words"
              />
              <Input
                label="Address / Location"
                value={editData.address ?? ''}
                onChangeText={(t) => setEditData((d) => ({ ...d, address: t }))}
                placeholder="123 Main St"
              />
              <Input
                label="Start Date"
                value={editData.start_date ?? ''}
                onChangeText={(t) => setEditData((d) => ({ ...d, start_date: t }))}
                placeholder="e.g. 2024-01-15"
              />
              <Input
                label="Notes"
                value={editData.notes ?? ''}
                onChangeText={(t) => setEditData((d) => ({ ...d, notes: t }))}
                placeholder="Any notes..."
                multiline
                numberOfLines={3}
                style={{ minHeight: 80, textAlignVertical: 'top' }}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button label="Cancel" onPress={() => setShowEdit(false)} variant="secondary" fullWidth />
                <Button label="Save Changes" onPress={handleSaveEdit} loading={saving} fullWidth />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

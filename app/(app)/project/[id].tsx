import { useEffect, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { format } from 'date-fns';
import { useTheme } from '@/hooks/use-theme';
import { useProjects } from '@/hooks/use-projects';
import { useTransactions } from '@/hooks/use-transactions';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { TransactionRow } from '@/components/transaction-row';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Select } from '@/components/ui/select';
import type { Project } from '@/lib/supabase';
import type { TransactionWithDetails } from '@/hooks/use-transactions';

export default function ProjectDetailScreen() {
  const C = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getProject, updateProject } = useProjects();
  const { getAllTransactions }         = useTransactions();

  const [project, setProject]         = useState<Project | null>(null);
  const [transactions, setTransactions] = useState<TransactionWithDetails[]>([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => { load(); }, [id]);

  async function load() {
    setLoading(true);
    const [proj, txns] = await Promise.all([getProject(id), getAllTransactions({ projectId: id })]);
    setProject(proj); setTransactions(txns); setLoading(false);
  }

  async function handleStatusChange(status: string) {
    await updateProject(id, { status: status as Project['status'] });
    setProject((p) => p ? { ...p, status: status as Project['status'] } : p);
  }

  if (loading) return <LoadingSpinner message="Loading project..." />;
  if (!project) return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.background }}>
      <Text style={{ color: C.textMuted }}>Project not found</Text>
    </View>
  );

  const checkedOutMaterials = transactions.filter((t) => t.action === 'CHECK_OUT');
  const uniqueMaterials = [...new Map(checkedOutMaterials.map((t) => [t.material_id, t])).values()];

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: C.background }}>
      <View style={{ backgroundColor: C.navy, padding: 20, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff', flex: 1 }}>{project.project_name}</Text>
          <Badge variant={project.status} />
        </View>
        {project.address && <Text style={{ color: '#ffffff80', fontSize: 13 }}>📍 {project.address}</Text>}
        <Text style={{ color: '#ffffff60', fontSize: 12 }}>
          Created {format(new Date(project.created_at), 'MMM d, yyyy')}
        </Text>
      </View>

      <View style={{ padding: 16, gap: 14 }}>
        <Card>
          <Select label="Project Status" value={project.status}
            options={[
              { label: 'Active',    value: 'active'    },
              { label: 'On Hold',   value: 'on_hold'   },
              { label: 'Completed', value: 'completed' },
            ]}
            onSelect={handleStatusChange} placeholder="Select status" />
        </Card>

        <View>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary, marginBottom: 8 }}>
            Checked Out Materials ({uniqueMaterials.length})
          </Text>
          {uniqueMaterials.length === 0 ? (
            <Card>
              <Text style={{ color: C.textMuted, fontSize: 14, textAlign: 'center', padding: 8 }}>
                No materials currently checked out to this project
              </Text>
            </Card>
          ) : (
            uniqueMaterials.map((tx) => (
              <Card key={tx.material_id} padding={12}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: C.textPrimary }}>{tx.material?.name}</Text>
                  <Badge variant="CHECK_OUT" label="Out" />
                </View>
              </Card>
            ))
          )}
        </View>

        <View>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary, marginBottom: 8 }}>
            All Transactions ({transactions.length})
          </Text>
          <Card padding={12}>
            {transactions.map((tx) => <TransactionRow key={tx.id} transaction={tx} />)}
          </Card>
        </View>
      </View>
    </ScrollView>
  );
}

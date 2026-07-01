import { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Pressable, Platform } from 'react-native';
import { Link } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function RegisterScreen() {
  const C = useTheme();
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [loading, setLoading]   = useState(false);
  const [done, setDone]         = useState(false);
  const [errors, setErrors]     = useState<Record<string, string>>({});

  async function handleRegister() {
    const newErrors: Record<string, string> = {};
    if (!fullName.trim()) newErrors.fullName = 'Full name is required';
    if (!email.trim())    newErrors.email = 'Email is required';
    if (!password || password.length < 8) newErrors.password = 'Password must be at least 8 characters';
    if (password !== confirm) newErrors.confirm = 'Passwords do not match';
    if (Object.keys(newErrors).length) { setErrors(newErrors); return; }

    setLoading(true);
    setErrors({});
    try {
      await signUp(email.trim().toLowerCase(), password, fullName.trim());
      setDone(true);
    } catch (err: any) {
      setErrors({ general: err.message ?? 'Registration failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <View style={{ flex: 1, backgroundColor: C.background, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
        <Text style={{ fontSize: 60 }}>🎉</Text>
        <Text style={{ fontSize: 22, fontWeight: '700', color: C.textPrimary, textAlign: 'center' }}>
          Request Submitted!
        </Text>
        <Text style={{ fontSize: 15, color: C.textMuted, textAlign: 'center', lineHeight: 22 }}>
          {"Your account is pending admin approval. You'll be able to sign in once an administrator activates your account."}
        </Text>
        <Link href="/(auth)/login" asChild>
          <Pressable style={({ pressed }) => ({
            backgroundColor: C.orange, borderRadius: 12,
            paddingVertical: 14, paddingHorizontal: 32,
            marginTop: 8, opacity: pressed ? 0.85 : 1,
          })}>
            <Text style={{ color: '#fff', fontWeight: '600', fontSize: 15 }}>Back to Sign In</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: C.navy, paddingTop: 64, paddingBottom: 32, paddingHorizontal: 24 }}>
          <Link href="/(auth)/login" asChild>
            <Pressable style={{ marginBottom: 16 }}>
              <Text style={{ color: C.orange, fontSize: 15, fontWeight: '600' }}>← Back to Sign In</Text>
            </Pressable>
          </Link>
          <Text style={{ fontSize: 26, fontWeight: '800', color: '#fff' }}>Request Access</Text>
          <Text style={{ fontSize: 14, color: '#ffffff80', marginTop: 4 }}>An admin will activate your account</Text>
        </View>

        <View style={{ flex: 1, backgroundColor: C.background, padding: 24, gap: 16 }}>
          {errors.general ? (
            <View style={{ backgroundColor: C.errorLight, borderRadius: 8, padding: 12, borderWidth: 1, borderColor: C.error + '40' }}>
              <Text style={{ color: C.error, fontSize: 14 }}>{errors.general}</Text>
            </View>
          ) : null}

          <Input label="Full Name" value={fullName} onChangeText={setFullName}
            placeholder="John Smith" autoCapitalize="words" error={errors.fullName}
            returnKeyType="next" />
          <Input label="Email" value={email} onChangeText={setEmail}
            placeholder="you@company.com" keyboardType="email-address"
            autoCapitalize="none" autoCorrect={false} error={errors.email}
            returnKeyType="next" />
          <Input label="Password" value={password} onChangeText={setPassword}
            placeholder="At least 8 characters" secureTextEntry error={errors.password}
            returnKeyType="next" />
          <Input label="Confirm Password" value={confirm} onChangeText={setConfirm}
            placeholder="Repeat password" secureTextEntry error={errors.confirm}
            returnKeyType="go" onSubmitEditing={handleRegister} />

          <View style={{ marginTop: 8 }}>
            <Button label="Submit Request" onPress={handleRegister} loading={loading} fullWidth size="lg" />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

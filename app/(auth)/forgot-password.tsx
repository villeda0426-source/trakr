import { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Pressable, Platform } from 'react-native';
import { Link } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function ForgotPasswordScreen() {
  const C = useTheme();
  const { resetPassword } = useAuth();
  const [email, setEmail]     = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent]       = useState(false);
  const [error, setError]     = useState('');

  async function handleReset() {
    if (!email.trim()) { setError('Email address is required'); return; }
    setLoading(true);
    setError('');
    try {
      await resetPassword(email.trim().toLowerCase());
      setSent(true);
    } catch (err: any) {
      setError(err.message ?? 'Could not send reset email. Please try again.');
    } finally {
      setLoading(false);
    }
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
          <Text style={{ fontSize: 26, fontWeight: '800', color: '#fff' }}>Reset Password</Text>
          <Text style={{ fontSize: 14, color: '#ffffff80', marginTop: 4 }}>{"We'll send a reset link to your email"}</Text>
        </View>

        <View style={{ flex: 1, backgroundColor: C.background, padding: 24, gap: 16 }}>
          {sent ? (
            <View style={{ alignItems: 'center', gap: 12, paddingTop: 32 }}>
              <Text style={{ fontSize: 48 }}>📧</Text>
              <Text style={{ fontSize: 18, fontWeight: '700', color: C.textPrimary, textAlign: 'center' }}>
                Check Your Email
              </Text>
              <Text style={{ fontSize: 14, color: C.textMuted, textAlign: 'center' }}>
                We sent a password reset link to {email}
              </Text>
            </View>
          ) : (
            <>
              {error ? (
                <View style={{ backgroundColor: C.errorLight, borderRadius: 8, padding: 12, borderWidth: 1, borderColor: C.error + '40' }}>
                  <Text style={{ color: C.error, fontSize: 14 }}>{error}</Text>
                </View>
              ) : null}

              <Input label="Email Address" value={email} onChangeText={setEmail}
                placeholder="you@company.com" keyboardType="email-address"
                autoCapitalize="none" returnKeyType="go" onSubmitEditing={handleReset} />
              <Button label="Send Reset Link" onPress={handleReset} loading={loading} fullWidth size="lg" />
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

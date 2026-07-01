import { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Pressable, Platform } from 'react-native';
import { Link } from 'expo-router';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function LoginScreen() {
  const C = useTheme();
  const { signIn } = useAuth();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [errors, setErrors]     = useState<{ email?: string; password?: string; general?: string }>({});

  async function handleLogin() {
    const newErrors: typeof errors = {};
    if (!email.trim()) newErrors.email = 'Email is required';
    if (!password)     newErrors.password = 'Password is required';
    if (Object.keys(newErrors).length) { setErrors(newErrors); return; }

    setLoading(true);
    setErrors({});
    try {
      await signIn(email.trim().toLowerCase(), password);
    } catch (err: any) {
      setErrors({ general: err.message ?? 'Invalid email or password. Please try again.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={{ backgroundColor: C.navy, paddingTop: 80, paddingBottom: 48, paddingHorizontal: 32, alignItems: 'center', gap: 8 }}>
          <View style={{ width: 72, height: 72, borderRadius: 18, backgroundColor: C.orange, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
            <Text style={{ fontSize: 36 }}>📦</Text>
          </View>
          <Text style={{ fontSize: 28, fontWeight: '800', color: '#fff', letterSpacing: -0.5 }}>
            Trakr
          </Text>
          <Text style={{ fontSize: 13, color: '#ffffff80', fontWeight: '500' }}>
            Construction tool and material tracking
          </Text>
        </View>

        {/* Form */}
        <View style={{ flex: 1, backgroundColor: C.background, padding: 24, gap: 20 }}>
          <View style={{ gap: 4, marginBottom: 4 }}>
            <Text style={{ fontSize: 22, fontWeight: '700', color: C.textPrimary }}>Sign In</Text>
            <Text style={{ fontSize: 14, color: C.textMuted }}>Enter your credentials to continue</Text>
          </View>

          {errors.general ? (
            <View style={{ backgroundColor: C.errorLight, borderRadius: 8, padding: 12, borderWidth: 1, borderColor: C.error + '40' }}>
              <Text style={{ color: C.error, fontSize: 14 }}>{errors.general}</Text>
            </View>
          ) : null}

          <Input label="Email" value={email} onChangeText={setEmail}
            placeholder="you@company.com" keyboardType="email-address"
            autoCapitalize="none" autoCorrect={false} error={errors.email}
            returnKeyType="next" />

          <Input label="Password" value={password} onChangeText={setPassword}
            placeholder="Enter your password" secureTextEntry error={errors.password}
            returnKeyType="go" onSubmitEditing={handleLogin} />

          <Link href="/(auth)/forgot-password" asChild>
            <Pressable style={{ alignSelf: 'flex-end' }}>
              <Text style={{ fontSize: 13, color: C.orange, fontWeight: '500' }}>Forgot password?</Text>
            </Pressable>
          </Link>

          <Button label="Sign In" onPress={handleLogin} loading={loading} fullWidth size="lg" />

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Text style={{ fontSize: 14, color: C.textMuted }}>{"Don't have an account?"}</Text>
            <Link href="/(auth)/register" asChild>
              <Pressable>
                <Text style={{ fontSize: 14, color: C.orange, fontWeight: '600' }}>Request Access</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

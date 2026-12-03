import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { DEFAULT_CURRENCY, VALIDATION } from '../constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { radius, useTheme } from '../theme/theme';
import { Button, Field, Segmented } from '../components/ui';
import useInsets from '../hooks/useInsets';
import { sanitizeDecimalInput } from '../utils/format';

export default function AuthScreen() {
  const { colors } = useTheme();
  const insets = useInsets();
  const toast = useToast();
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY);
  const [budget, setBudget] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isRegister = mode === 'register';

  async function submit() {
    setError('');
    if (!email.trim() || !password) {
      const msg = 'Enter your email and password.';
      toast.error(msg);
      return setError(msg);
    }
    if (isRegister && !name.trim()) {
      const msg = 'Enter your name.';
      toast.error(msg);
      return setError(msg);
    }
    if (isRegister && password.length < VALIDATION.MIN_PASSWORD_LENGTH) {
      const msg = `Password must be at least ${VALIDATION.MIN_PASSWORD_LENGTH} characters.`;
      toast.error(msg);
      return setError(msg);
    }

    setBusy(true);
    try {
      if (isRegister) {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          currency: currency.trim().toUpperCase() || DEFAULT_CURRENCY,
          monthlyBudget: Number(budget) || 0,
        });
        toast.success('Account created! Welcome to Neo X.');
      } else {
        await login(email.trim(), password);
        toast.success('Signed in.');
      }
    } catch (err) {
      setError(err.message);
      toast.error(err.message, 'Authentication failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingTop: insets.top + 36,
            paddingBottom: 56,
            paddingHorizontal: 24,
            borderBottomLeftRadius: 36,
            borderBottomRightRadius: 36,
          }}
        >
          <View
            style={{
              width: 58,
              height: 58,
              borderRadius: 18,
              backgroundColor: 'rgba(255,255,255,0.18)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 18,
            }}
          >
            <Ionicons name="sparkles" size={30} color="#fff" />
          </View>
          <Text style={{ color: '#fff', fontSize: 32, fontWeight: '800', letterSpacing: -0.5 }}>Neo X</Text>
          <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 15, marginTop: 6, lineHeight: 21 }}>
            Track spending, hit your goals, and chat with your AI assistant.
          </Text>
        </LinearGradient>

        <View style={{ paddingHorizontal: 24, marginTop: -28 }}>
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: radius.xl,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 20,
            }}
          >
            <Segmented
              value={mode}
              onChange={(m) => {
                setMode(m);
                setError('');
              }}
              options={[
                { value: 'login', label: 'Sign in' },
                { value: 'register', label: 'Create account' },
              ]}
            />

            <View style={{ height: 18 }} />

            {isRegister ? (
              <Field label="FULL NAME" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" />
            ) : null}
            <Field
              label="EMAIL"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />
            <Field
              label="PASSWORD"
              value={password}
              onChangeText={setPassword}
              placeholder={
                isRegister
                  ? `At least ${VALIDATION.MIN_PASSWORD_LENGTH} characters`
                  : 'Your password'
              }
              secureTextEntry={!showPw}
              autoCapitalize="none"
              right={
                <Pressable onPress={() => setShowPw((s) => !s)} hitSlop={10}>
                  <Ionicons name={showPw ? 'eye-off' : 'eye'} size={20} color={colors.textDim} />
                </Pressable>
              }
            />

            {isRegister ? (
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Field
                  label="CURRENCY"
                  style={{ flex: 1 }}
                  value={currency}
                  onChangeText={setCurrency}
                  autoCapitalize="characters"
                  maxLength={VALIDATION.CURRENCY_CODE_LENGTH}
                />
                <Field
                  label="MONTHLY BUDGET"
                  style={{ flex: 1.4 }}
                  value={budget}
                  onChangeText={(v) => setBudget(sanitizeDecimalInput(v))}
                  placeholder="Optional"
                  keyboardType="decimal-pad"
                />
              </View>
            ) : null}

            {error ? (
              <View
                style={{
                  flexDirection: 'row',
                  gap: 8,
                  backgroundColor: colors.dangerSoft,
                  padding: 12,
                  borderRadius: radius.md,
                  marginBottom: 14,
                }}
              >
                <Ionicons name="alert-circle" size={18} color={colors.danger} />
                <Text style={{ flex: 1, color: colors.danger, fontSize: 13, fontWeight: '600' }}>{error}</Text>
              </View>
            ) : null}

            <Button title={isRegister ? 'Create account' : 'Sign in'} onPress={submit} loading={busy} />
          </View>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

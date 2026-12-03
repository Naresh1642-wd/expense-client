import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api/client';
import { ACCENTS, DEFAULT_CURRENCY, VALIDATION } from '../constants';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { ToastViewport, useToast } from '../context/ToastContext';
import { useTheme } from '../theme/theme';
import { AppText, Button, Card, Field, IconButton, SectionHeader, Segmented } from '../components/ui';
import useInsets from '../hooks/useInsets';
import { getInitial, sanitizeDecimalInput } from '../utils/format';

const APPEARANCE_MODE_OPTIONS = [
  { value: 'system', label: 'System', icon: 'phone-portrait-outline' },
  { value: 'light', label: 'Light', icon: 'sunny' },
  { value: 'dark', label: 'Dark', icon: 'moon' },
];

function Row({ icon, label, value, children }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 11,
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{label}</Text>
        {value ? (
          <Text style={{ color: colors.textDim, fontSize: 12, marginTop: 2, fontWeight: '600' }} numberOfLines={2}>
            {value}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export default function ProfileScreen() {
  const { colors, mode, preference, setPreference, accent, setAccent, amoled, setAmoled, resetTheme } = useTheme();
  const insets = useInsets();
  const toast = useToast();
  const { token, user, setUser, logout } = useAuth();
  const { profileOpen, setProfileOpen, bump } = useApp();

  const [name, setName] = useState('');
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY);
  const [budget, setBudget] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profileOpen) return;
    setName(user?.name || '');
    setCurrency(user?.currency || DEFAULT_CURRENCY);
    setBudget(user?.monthlyBudget ? String(user.monthlyBudget) : '');
  }, [profileOpen, user]);

  async function save() {
    if (!name.trim()) {
      toast.error('Please enter your name.', 'Name required');
      return;
    }
    setSaving(true);
    try {
      const { user: updated } = await api.updateMe(token, {
        name: name.trim(),
        currency: currency.trim().toUpperCase() || DEFAULT_CURRENCY,
        monthlyBudget: Number(budget) || 0,
      });
      setUser(updated);
      bump();
      toast.success('Your profile has been updated.', 'Saved');
    } catch (err) {
      toast.error(err.message, 'Could not save');
    } finally {
      setSaving(false);
    }
  }

  function confirmLogout() {
    toast.confirm({
      title: 'Sign out?',
      message: 'You will need to sign in again.',
      confirmText: 'Sign out',
      destructive: true,
      onConfirm: () => {
        setProfileOpen(false);
        logout();
      },
    });
  }

  function handleResetTheme() {
    resetTheme();
    toast.info('Appearance reset to default.');
  }

  const initial = getInitial(user?.name);

  return (
    <Modal visible={profileOpen} animationType="slide" onRequestClose={() => setProfileOpen(false)} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <ScrollView
          contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: insets.bottom + 28 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <AppText variant="title">Profile</AppText>
            <IconButton name="close" onPress={() => setProfileOpen(false)} />
          </View>

          <View style={{ alignItems: 'center', marginBottom: 16 }}>
            <LinearGradient
              colors={colors.gradient}
              style={{ width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: '#fff', fontSize: 36, fontWeight: '800' }}>{initial}</Text>
            </LinearGradient>
            <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 12 }}>{user?.name}</Text>
            <AppText variant="small">{user?.email}</AppText>
          </View>

          <Card>
            <SectionHeader title="Account" />
            <Field label="NAME" value={name} onChangeText={setName} />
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
                style={{ flex: 1.5 }}
                value={budget}
                onChangeText={(v) => setBudget(sanitizeDecimalInput(v))}
                keyboardType="decimal-pad"
                placeholder="0"
              />
            </View>
            <Button title="Save changes" icon="checkmark" onPress={save} loading={saving} />
          </Card>

          <View style={{ height: 14 }} />

          <Card>
            <SectionHeader title="Appearance" />

            <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '700', marginBottom: 8, letterSpacing: 0.3 }}>
              MODE
            </Text>
            <Segmented
              value={preference}
              onChange={setPreference}
              options={APPEARANCE_MODE_OPTIONS}
            />

            <Text
              style={{ color: colors.textDim, fontSize: 12, fontWeight: '700', marginTop: 18, marginBottom: 10, letterSpacing: 0.3 }}
            >
              ACCENT COLOUR
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
              {Object.entries(ACCENTS).map(([key, a]) => {
                const selected = accent === key;
                return (
                  <Pressable key={key} onPress={() => setAccent(key)} style={{ alignItems: 'center', width: 52 }}>
                    <View
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 23,
                        padding: 3,
                        borderWidth: 2,
                        borderColor: selected ? colors.text : 'transparent',
                      }}
                    >
                      <LinearGradient
                        colors={a.g}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={{ flex: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}
                      >
                        {selected ? <Ionicons name="checkmark" size={20} color="#fff" /> : null}
                      </LinearGradient>
                    </View>
                    <Text
                      numberOfLines={1}
                      style={{
                        marginTop: 5,
                        fontSize: 10.5,
                        fontWeight: '700',
                        color: selected ? colors.text : colors.textFaint,
                      }}
                    >
                      {a.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {mode === 'dark' ? (
              <View style={{ marginTop: 14, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 4 }}>
                <Row icon="contrast" label="Pure black (AMOLED)" value="Deeper blacks, easier on OLED screens">
                  <Switch
                    value={amoled}
                    onValueChange={setAmoled}
                    trackColor={{ true: colors.primary, false: colors.border }}
                    thumbColor="#fff"
                  />
                </Row>
              </View>
            ) : null}

            <View style={{ marginTop: 10 }}>
              <Button title="Reset to default" icon="refresh" variant="secondary" small onPress={handleResetTheme} />
            </View>
          </Card>

          <View style={{ height: 14 }} />
          <Button title="Sign out" icon="log-out-outline" variant="danger" onPress={confirmLogout} />
        </ScrollView>
        <ToastViewport active={profileOpen} />
      </View>
    </Modal>
  );
}

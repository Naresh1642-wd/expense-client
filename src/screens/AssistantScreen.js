import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api/client';
import { ASSISTANT_SUGGESTIONS, LAYOUT } from '../constants';
import { useAuth } from '../context/AuthContext';
import { radius, useTheme } from '../theme/theme';
import { AppText, IconButton, PAGE_X, TAB_BAR_HEIGHT } from '../components/ui';
import useInsets from '../hooks/useInsets';
import useKeyboardHeight from '../hooks/useKeyboardHeight';
import { Reveal, Stagger } from '../components/motion';

function clean(text) {
  return String(text).replace(/\*\*(.*?)\*\*/g, '$1').replace(/^#+\s*/gm, '').trim();
}

function Bubble({ message }) {
  const { colors } = useTheme();
  const mine = message.role === 'user';
  return (
    <View style={{ flexDirection: 'row', justifyContent: mine ? 'flex-end' : 'flex-start', marginBottom: 10 }}>
      {!mine ? (
        <LinearGradient
          colors={colors.gradient}
          style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: 8, marginTop: 2 }}
        >
          <Ionicons name="sparkles" size={15} color="#fff" />
        </LinearGradient>
      ) : null}
      <View
        style={{
          maxWidth: '82%',
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: 18,
          borderBottomRightRadius: mine ? 4 : 18,
          borderBottomLeftRadius: mine ? 18 : 4,
          backgroundColor: mine ? colors.primary : message.error ? colors.dangerSoft : colors.surface,
          borderWidth: mine ? 0 : 1,
          borderColor: colors.border,
        }}
      >
        <Text
          selectable
          style={{
            color: mine ? '#fff' : message.error ? colors.danger : colors.text,
            fontSize: 15,
            lineHeight: 21,
          }}
        >
          {clean(message.content)}
        </Text>
      </View>
    </View>
  );
}

export default function AssistantScreen({ active }) {
  const { colors } = useTheme();
  const insets = useInsets();
  const { token, user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const kb = useKeyboardHeight();
  const scroller = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), LAYOUT.SCROLL_DELAY_MS);
    return () => clearTimeout(t);
  }, [messages, busy, kb]);

  async function send(text) {
    const content = (text ?? input).trim();
    if (!content || busy) return;
    setInput('');
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    setBusy(true);
    try {
      // Errors shown in the thread are not sent back to the model as history.
      const history = next.filter((m) => !m.error).map(({ role, content: c }) => ({ role, content: c }));
      const { reply } = await api.chat(token, history);
      setMessages([...next, { role: 'assistant', content: reply || "Sorry, I couldn't come up with an answer." }]);
    } catch (err) {
      setMessages([...next, { role: 'assistant', content: err.message, error: true }]);
    } finally {
      setBusy(false);
    }
  }

  const bottomGap = kb > 0 ? kb : TAB_BAR_HEIGHT + insets.bottom;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 8, paddingBottom: bottomGap }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: PAGE_X,
          marginBottom: 12,
        }}
      >
        <View>
          <AppText variant="title">Neo</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
            <Ionicons name="lock-closed" size={11} color={colors.success} />
            <AppText variant="small">Your AI finance assistant</AppText>
          </View>
        </View>
        {messages.length ? <IconButton name="refresh" size={20} onPress={() => setMessages([])} /> : null}
      </View>

      {messages.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: PAGE_X, paddingVertical: 20 }}>
          <LinearGradient
            colors={colors.gradient}
            style={{ width: 76, height: 76, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}
          >
            <Ionicons name="sparkles" size={36} color="#fff" />
          </LinearGradient>
          <AppText variant="title" style={{ textAlign: 'center' }}>
            Hi {(user?.name || '').split(' ')[0] || 'there'}, I'm Neo
          </AppText>
          <AppText variant="small" style={{ textAlign: 'center', marginTop: 6, marginBottom: 22, lineHeight: 19, paddingHorizontal: 16 }}>
            Ask me anything about your money. I answer from your own transactions, budgets and goals.
          </AppText>
          <Stagger style={{ gap: 10, width: '100%' }} step={60} start={120}>
            {ASSISTANT_SUGGESTIONS.map((s) => (
              <Pressable
                key={s}
                onPress={() => send(s)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  padding: 14,
                  borderRadius: radius.md,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.primary} />
                <Text style={{ flex: 1, color: colors.text, fontSize: 14, fontWeight: '600' }}>{s}</Text>
              </Pressable>
            ))}
          </Stagger>
        </View>
      ) : (
        <ScrollView
          ref={scroller}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: PAGE_X, paddingBottom: 12, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {messages.map((m, i) => (
            <Reveal key={i} duration={260} distance={10}>
              <Bubble message={m} />
            </Reveal>
          ))}

          {busy ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <ActivityIndicator size="small" color={colors.primary} />
              <AppText variant="small">Neo is thinking…</AppText>
            </View>
          ) : null}
        </ScrollView>
      )}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: 10,
          paddingHorizontal: 16,
          paddingTop: 8,
          // Clear the raised + button that overlaps the top of the tab bar.
          paddingBottom: kb > 0 ? 10 : 32,
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: 24,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 16,
          }}
        >
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Ask about your spending…"
            placeholderTextColor={colors.textFaint}
            multiline
            style={{
              color: colors.text,
              fontSize: 15,
              minHeight: 22,
              maxHeight: 100,
              paddingTop: 12,
              paddingBottom: 12,
              // react-native-web draws a default focus ring on text inputs; the border above already shows focus.
              outlineStyle: 'none',
            }}
            onSubmitEditing={() => send()}
            blurOnSubmit={false}
            editable={active !== false}
          />
        </View>
        <Pressable
          onPress={() => send()}
          disabled={!input.trim() || busy}
          style={{ opacity: !input.trim() || busy ? 0.45 : 1 }}
        >
          <LinearGradient
            colors={colors.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="arrow-up" size={22} color="#fff" />
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

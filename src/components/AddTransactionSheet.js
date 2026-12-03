import React, { useCallback, useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { api, CATEGORIES } from '../api/client';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { toDateKey } from '../utils/format';
import { Segmented, Sheet } from './ui';
import { ManualModeView, ScanModeView, SmartModeView } from './AddTransactionSheetViews';

function localNoonIso(dateKey) {
  return new Date(`${dateKey}T12:00:00`).toISOString();
}

function dateKeyFromParsed(iso) {
  // The server sends local-noon timestamps, so the date part is the intended calendar day.
  const key = String(iso || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : toDateKey();
}

export default function AddTransactionSheet() {
  const { token, user } = useAuth();
  const { sheet, closeSheet, bump } = useApp();
  const currency = user?.currency || 'INR';

  const [mode, setMode] = useState('smart');
  const [aiStatus, setAiStatus] = useState(null);
  const [text, setText] = useState('');
  const [parsed, setParsed] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [receiptUri, setReceiptUri] = useState(null);
  const [saving, setSaving] = useState(false);

  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Food');
  const [merchant, setMerchant] = useState('');
  const [notes, setNotes] = useState('');
  const [dateKey, setDateKey] = useState(toDateKey());
  const [source, setSource] = useState('manual');

  const editing = sheet.editing;

  const reset = useCallback(() => {
    setText('');
    setParsed(null);
    setAiError('');
    setReceiptUri(null);
    setType('expense');
    setAmount('');
    setTitle('');
    setCategory('Food');
    setMerchant('');
    setNotes('');
    setDateKey(toDateKey());
    setSource('manual');
  }, []);

  useEffect(() => {
    if (!sheet.open) return;
    reset();
    setMode(sheet.mode || 'smart');
    if (sheet.editing) {
      const e = sheet.editing;
      setType(e.type);
      setAmount(String(e.amount));
      setTitle(e.title);
      setCategory(e.category);
      setMerchant(e.merchant || '');
      setNotes(e.notes || '');
      setDateKey(toDateKey(new Date(e.date)));
      setSource(e.source || 'manual');
    }
    api.aiStatus(token).then(setAiStatus).catch(() => setAiStatus({ online: false }));
  }, [sheet.open, sheet.mode, sheet.editing, token, reset]);

  function loadParsedIntoForm(p, src) {
    setType(p.type);
    setAmount(p.amount ? String(p.amount) : '');
    setTitle(p.title);
    setCategory(p.category);
    setMerchant(p.merchant || '');
    setNotes(p.notes || '');
    setDateKey(dateKeyFromParsed(p.date));
    setSource(src);
    setMode('manual');
  }

  async function analyzeText() {
    if (!text.trim()) return;
    setAiBusy(true);
    setAiError('');
    setParsed(null);
    try {
      const { parsed: p } = await api.parseTextExpense(token, text.trim());
      if (!p.amount) throw new Error("I couldn't find an amount. Try e.g. “Lunch 250”.");
      setParsed(p);
    } catch (err) {
      setAiError(err.message);
    } finally {
      setAiBusy(false);
    }
  }

  async function pickReceipt(fromCamera) {
    setAiError('');
    setParsed(null);
    try {
      const perm = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setAiError(`Permission to use the ${fromCamera ? 'camera' : 'photo library'} was denied.`);
        return;
      }
      const options = { mediaTypes: ['images'], quality: 0.5, base64: true, allowsEditing: false };
      const result = fromCamera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled || !result.assets?.[0]?.base64) return;

      const asset = result.assets[0];
      setReceiptUri(asset.uri);
      setAiBusy(true);
      const { parsed: p } = await api.scanReceipt(token, asset.base64, asset.mimeType || 'image/jpeg');
      if (!p.amount) throw new Error("I couldn't read a total from that receipt. Try a clearer photo or enter it manually.");
      setParsed(p);
    } catch (err) {
      setAiError(err.message);
    } finally {
      setAiBusy(false);
    }
  }

  async function persist(payload) {
    setSaving(true);
    try {
      if (editing) await api.updateExpense(token, editing._id, payload);
      else await api.createExpense(token, payload);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      bump();
      closeSheet();
    } catch (err) {
      Alert.alert('Could not save', err.message);
    } finally {
      setSaving(false);
    }
  }

  function saveParsed() {
    persist({
      title: parsed.title,
      amount: parsed.amount,
      type: parsed.type,
      category: parsed.category,
      merchant: parsed.merchant,
      notes: parsed.notes,
      date: localNoonIso(dateKeyFromParsed(parsed.date)),
      source: mode === 'scan' ? 'ai_receipt' : 'ai_text',
    });
  }

  function saveManual() {
    const value = Number(String(amount).replace(/,/g, ''));
    if (!title.trim()) return Alert.alert('Missing title', 'Give this transaction a short name.');
    if (!Number.isFinite(value) || value <= 0) return Alert.alert('Invalid amount', 'Enter an amount greater than 0.');
    persist({
      title: title.trim(),
      amount: value,
      type,
      category,
      merchant: merchant.trim(),
      notes: notes.trim(),
      date: localNoonIso(dateKey),
      source,
    });
  }

  function confirmDelete() {
    Alert.alert('Delete transaction?', `"${editing.title}" will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteExpense(token, editing._id);
            bump();
            closeSheet();
          } catch (err) {
            Alert.alert('Could not delete', err.message);
          }
        },
      },
    ]);
  }

  const categories = type === 'income' ? ['Salary', 'Other'] : CATEGORIES.filter((c) => c !== 'Salary');

  return (
    <Sheet visible={sheet.open} onClose={closeSheet} title={editing ? 'Edit transaction' : 'Add transaction'} tall>
      {!editing ? (
        <View style={{ marginBottom: 16 }}>
          <Segmented
            value={mode}
            onChange={(m) => {
              setMode(m);
              setAiError('');
            }}
            options={[
              { value: 'smart', label: 'Smart', icon: 'sparkles' },
              { value: 'scan', label: 'Scan', icon: 'scan' },
              { value: 'manual', label: 'Manual', icon: 'create' },
            ]}
          />
        </View>
      ) : null}

      {mode === 'smart' && !editing ? (
        <SmartModeView
          aiStatus={aiStatus}
          text={text}
          setText={setText}
          analyzeText={analyzeText}
          aiBusy={aiBusy}
          aiError={aiError}
          parsed={parsed}
          currency={currency}
          saving={saving}
          onSaveParsed={saveParsed}
          onEditParsed={loadParsedIntoForm}
          dateKeyFromParsed={dateKeyFromParsed}
        />
      ) : null}

      {mode === 'scan' && !editing ? (
        <ScanModeView
          aiStatus={aiStatus}
          pickReceipt={pickReceipt}
          aiBusy={aiBusy}
          receiptUri={receiptUri}
          aiError={aiError}
          parsed={parsed}
          currency={currency}
          saving={saving}
          onSaveParsed={saveParsed}
          onEditParsed={loadParsedIntoForm}
          dateKeyFromParsed={dateKeyFromParsed}
        />
      ) : null}

      {mode === 'manual' || editing ? (
        <ManualModeView
          type={type}
          onChangeType={(t) => {
            setType(t);
            setCategory(t === 'income' ? 'Salary' : 'Food');
          }}
          amount={amount}
          setAmount={setAmount}
          currency={currency}
          title={title}
          setTitle={setTitle}
          categories={categories}
          category={category}
          setCategory={setCategory}
          dateKey={dateKey}
          setDateKey={setDateKey}
          merchant={merchant}
          setMerchant={setMerchant}
          notes={notes}
          setNotes={setNotes}
          editing={editing}
          saving={saving}
          onSave={saveManual}
          onDelete={confirmDelete}
        />
      ) : null}
    </Sheet>
  );
}

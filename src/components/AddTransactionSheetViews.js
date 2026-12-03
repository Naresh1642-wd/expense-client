import { ActivityIndicator, Image, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORIES } from '../api/client';
import { categoryMeta, radius, useTheme } from '../theme/theme';
import { formatMoney, currencySymbol, dayLabel } from '../utils/format';
import DateStepper from './DateStepper';
import { Button, CategoryBadge, Chip, Field, Segmented } from './ui';

export const EXAMPLES = ['Coffee 120 at Starbucks', 'Uber to office 340 yesterday', 'Got salary 45000'];

export function AiOfflineNotice({ status }) {
  const { colors } = useTheme();
  if (!status || (status.online && status.textReady)) return null;
  const msg = !status.online
    ? 'AI is unavailable right now. Please try again in a moment.'
    : 'AI is still getting ready. Please try again shortly.';
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: 10,
        backgroundColor: colors.warningSoft,
        padding: 12,
        borderRadius: radius.md,
        marginBottom: 14,
      }}
    >
      <Ionicons name="warning" size={18} color={colors.warning} />
      <Text style={{ flex: 1, color: colors.warning, fontSize: 13, fontWeight: '600' }}>{msg}</Text>
    </View>
  );
}

export function ParsedPreview({ parsed, currency, onSave, onEdit, saving, dateKeyFromParsed }) {
  const { colors } = useTheme();
  const isIncome = parsed.type === 'income';
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.primary,
        padding: 16,
        marginTop: 16,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
        <Ionicons name="sparkles" size={14} color={colors.primary} />
        <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 }}>
          AI UNDERSTOOD
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <CategoryBadge category={parsed.category} size={50} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>
            {parsed.title}
          </Text>
          <Text style={{ color: colors.textDim, fontSize: 13, marginTop: 2 }}>
            {parsed.category}
            {parsed.merchant ? ` · ${parsed.merchant}` : ''} · {dayLabel(`${dateKeyFromParsed(parsed.date)}T12:00:00`)}
          </Text>
        </View>
        <Text style={{ color: isIncome ? colors.success : colors.text, fontSize: 19, fontWeight: '800' }}>
          {isIncome ? '+' : '-'}
          {formatMoney(parsed.amount, currency)}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
        <Button title="Edit" variant="secondary" onPress={onEdit} style={{ flex: 1 }} small />
        <Button title="Save" icon="checkmark" onPress={onSave} loading={saving} style={{ flex: 2 }} small />
      </View>
    </View>
  );
}

export function SmartModeView({
  aiStatus,
  text,
  setText,
  analyzeText,
  aiBusy,
  aiError,
  parsed,
  currency,
  saving,
  onSaveParsed,
  onEditParsed,
  dateKeyFromParsed,
}) {
  const { colors } = useTheme();
  return (
    <View>
      <AiOfflineNotice status={aiStatus} />
      <Text style={{ color: colors.textDim, fontSize: 14, marginBottom: 10 }}>
        Just type what you spent and AI fills in the rest.
      </Text>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="e.g. Lunch at Subway 280 yesterday"
        placeholderTextColor={colors.textFaint}
        multiline
        style={{
          minHeight: 92,
          textAlignVertical: 'top',
          color: colors.text,
          fontSize: 16,
          backgroundColor: colors.surface2,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 14,
        }}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }} contentContainerStyle={{ gap: 8 }}>
        {EXAMPLES.map((ex) => (
          <Chip key={ex} label={ex} onPress={() => setText(ex)} />
        ))}
      </ScrollView>
      <Button title="Analyze with AI" icon="sparkles" onPress={analyzeText} loading={aiBusy} disabled={!text.trim()} />
      {aiBusy ? (
        <Text style={{ color: colors.textDim, fontSize: 12, textAlign: 'center', marginTop: 10 }}>
          The first request can take a little while as the model loads…
        </Text>
      ) : null}
      {aiError ? <Text style={{ color: colors.danger, marginTop: 12, fontWeight: '600' }}>{aiError}</Text> : null}
      {parsed ? (
        <ParsedPreview
          parsed={parsed}
          currency={currency}
          saving={saving}
          onSave={onSaveParsed}
          onEdit={() => onEditParsed(parsed, 'ai_text')}
          dateKeyFromParsed={dateKeyFromParsed}
        />
      ) : null}
    </View>
  );
}

export function ScanModeView({
  aiStatus,
  pickReceipt,
  aiBusy,
  receiptUri,
  aiError,
  parsed,
  currency,
  saving,
  onSaveParsed,
  onEditParsed,
  dateKeyFromParsed,
}) {
  const { colors } = useTheme();
  return (
    <View>
      <AiOfflineNotice status={aiStatus && { ...aiStatus, textReady: aiStatus.visionReady, textModel: aiStatus.visionModel }} />
      <Text style={{ color: colors.textDim, fontSize: 14, marginBottom: 14 }}>
        Snap a receipt or bill. AI reads the merchant, total and date.
      </Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Camera" icon="camera" onPress={() => pickReceipt(true)} disabled={aiBusy} style={{ flex: 1 }} />
        <Button title="Gallery" icon="images" variant="secondary" onPress={() => pickReceipt(false)} disabled={aiBusy} style={{ flex: 1 }} />
      </View>
      {receiptUri ? (
        <Image
          source={{ uri: receiptUri }}
          style={{ width: '100%', height: 180, borderRadius: radius.md, marginTop: 14, backgroundColor: colors.surface2 }}
          resizeMode="cover"
        />
      ) : null}
      {aiBusy ? (
        <View style={{ alignItems: 'center', marginTop: 16 }}>
          <ActivityIndicator color={colors.primary} />
          <Text style={{ color: colors.textDim, fontSize: 12, marginTop: 8 }}>Reading receipt — this can take up to a minute…</Text>
        </View>
      ) : null}
      {aiError ? <Text style={{ color: colors.danger, marginTop: 12, fontWeight: '600' }}>{aiError}</Text> : null}
      {parsed ? (
        <ParsedPreview
          parsed={parsed}
          currency={currency}
          saving={saving}
          onSave={onSaveParsed}
          onEdit={() => onEditParsed(parsed, 'ai_receipt')}
          dateKeyFromParsed={dateKeyFromParsed}
        />
      ) : null}
    </View>
  );
}

export function ManualModeView({
  type,
  onChangeType,
  amount,
  setAmount,
  currency,
  title,
  setTitle,
  categories,
  category,
  setCategory,
  dateKey,
  setDateKey,
  merchant,
  setMerchant,
  notes,
  setNotes,
  editing,
  saving,
  onSave,
  onDelete,
}) {
  const { colors } = useTheme();
  return (
    <View>
      <View style={{ marginBottom: 16 }}>
        <Segmented
          value={type}
          onChange={onChangeType}
          options={[
            { value: 'expense', label: 'Expense', icon: 'arrow-up' },
            { value: 'income', label: 'Income', icon: 'arrow-down' },
          ]}
        />
      </View>

      <View style={{ alignItems: 'center', marginBottom: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ color: colors.textDim, fontSize: 32, fontWeight: '700', marginRight: 4 }}>
            {currencySymbol(currency)}
          </Text>
          <TextInput
            value={amount}
            onChangeText={(v) => setAmount(v.replace(/[^0-9.]/g, ''))}
            placeholder="0"
            placeholderTextColor={colors.textFaint}
            keyboardType="decimal-pad"
            style={{ color: colors.text, fontSize: 44, fontWeight: '800', minWidth: 80, textAlign: 'center' }}
          />
        </View>
      </View>

      <Field label="TITLE" value={title} onChangeText={setTitle} placeholder="What was it for?" maxLength={120} />

      <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '700', marginBottom: 8, letterSpacing: 0.3 }}>
        CATEGORY
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {categories.map((c) => (
          <Chip
            key={c}
            label={c}
            icon={categoryMeta(c).icon}
            color={categoryMeta(c).color}
            selected={category === c}
            onPress={() => setCategory(c)}
          />
        ))}
      </View>

      <DateStepper value={dateKey} onChange={setDateKey} />
      <Field label="MERCHANT (OPTIONAL)" value={merchant} onChangeText={setMerchant} placeholder="Where?" />
      <Field label="NOTES (OPTIONAL)" value={notes} onChangeText={setNotes} placeholder="Anything to remember" maxLength={500} />

      <Button title={editing ? 'Save changes' : 'Add transaction'} icon="checkmark" onPress={onSave} loading={saving} />
      {editing ? (
        <Button title="Delete" icon="trash" variant="danger" onPress={onDelete} style={{ marginTop: 10 }} />
      ) : null}
    </View>
  );
}

export { CATEGORIES };

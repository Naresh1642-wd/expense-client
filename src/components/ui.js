import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { LAYOUT } from '../constants';
import { ToastViewport } from '../context/ToastContext';
import { categoryMeta, radius, useTheme } from '../theme/theme';
import useInsets from '../hooks/useInsets';
import useKeyboardHeight from '../hooks/useKeyboardHeight';
import { PressScale } from './motion';

export const TAB_BAR_HEIGHT = LAYOUT.TAB_BAR_HEIGHT;
export const PAGE_X = LAYOUT.PAGE_X;

export function Card({ children, style, onPress, onLongPress }) {
  const { colors } = useTheme();
  const base = {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  };
  if (onPress || onLongPress) {
    return (
      <PressScale onPress={onPress} onLongPress={onLongPress} innerStyle={[base, style]} scaleTo={0.98}>
        {children}
      </PressScale>
    );
  }
  return <View style={[base, style]}>{children}</View>;
}

export function AppText({ children, style, variant = 'body', color, numberOfLines }) {
  const { colors } = useTheme();
  const variants = {
    hero: { fontSize: 34, fontWeight: '800', letterSpacing: -0.5 },
    title: { fontSize: 22, fontWeight: '800' },
    heading: { fontSize: 17, fontWeight: '700' },
    body: { fontSize: 15, fontWeight: '500' },
    small: { fontSize: 13, fontWeight: '500' },
    tiny: { fontSize: 11, fontWeight: '600', letterSpacing: 0.4 },
  };
  const defaultColor = variant === 'small' || variant === 'tiny' ? colors.textDim : colors.text;
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[variants[variant], { color: color || defaultColor }, style]}
    >
      {children}
    </Text>
  );
}

export function Button({
  title,
  onPress,
  icon,
  variant = 'primary',
  loading = false,
  disabled = false,
  small = false,
  style,
}) {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;
  const height = small ? 40 : 52;
  const content = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#fff' : colors.primary} />
      ) : (
        <>
          {icon ? (
            <Ionicons
              name={icon}
              size={small ? 16 : 18}
              color={variant === 'primary' ? '#fff' : variant === 'danger' ? colors.danger : colors.text}
            />
          ) : null}
          <Text
            style={{
              fontSize: small ? 14 : 16,
              fontWeight: '700',
              color: variant === 'primary' ? '#fff' : variant === 'danger' ? colors.danger : colors.text,
            }}
          >
            {title}
          </Text>
        </>
      )}
    </View>
  );

  if (variant === 'primary') {
    return (
      <PressScale
        onPress={onPress}
        disabled={isDisabled}
        style={[{ opacity: isDisabled ? 0.5 : 1 }, style]}
      >
        <LinearGradient
          colors={colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ height, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 }}
        >
          {content}
        </LinearGradient>
      </PressScale>
    );
  }

  return (
    <PressScale
      onPress={onPress}
      disabled={isDisabled}
      style={[{ opacity: isDisabled ? 0.5 : 1 }, style]}
      innerStyle={{
        height,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: PAGE_X,
        backgroundColor: variant === 'danger' ? colors.dangerSoft : colors.surface2,
        borderWidth: 1,
        borderColor: variant === 'danger' ? 'transparent' : colors.border,
      }}
    >
      {content}
    </PressScale>
  );
}

export function IconButton({ name, onPress, size = 22, color, style, badge }) {
  const { colors } = useTheme();
  return (
    <PressScale
      onPress={onPress}
      hitSlop={8}
      scaleTo={0.9}
      style={style}
      innerStyle={{
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <Ionicons name={name} size={size} color={color || colors.text} />
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: 8,
            right: 9,
            width: 9,
            height: 9,
            borderRadius: 5,
            backgroundColor: colors.danger,
          }}
        />
      ) : null}
    </PressScale>
  );
}

export function CategoryBadge({ category, size = 44 }) {
  const meta = categoryMeta(category);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.34,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: `${meta.color}26`,
      }}
    >
      <Ionicons name={meta.icon} size={size * 0.5} color={meta.color} />
    </View>
  );
}

export function Chip({ label, selected, onPress, icon, color }) {
  const { colors } = useTheme();
  const tint = color || colors.primary;
  return (
    <PressScale
      onPress={onPress}
      scaleTo={0.93}
      innerStyle={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        height: 36,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: selected ? tint : colors.border,
        backgroundColor: selected ? `${tint}26` : colors.surface,
      }}
    >
      {icon ? <Ionicons name={icon} size={15} color={selected ? tint : colors.textDim} /> : null}
      <Text style={{ fontSize: 13, fontWeight: '700', color: selected ? tint : colors.textDim }}>
        {label}
      </Text>
    </PressScale>
  );
}

export function Segmented({ options, value, onChange }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const segment = width > 0 ? (width - 8) / options.length : 0;
  const slide = useRef(new Animated.Value(index)).current;

  useEffect(() => {
    Animated.spring(slide, { toValue: index, useNativeDriver: true, speed: 22, bounciness: 5 }).start();
  }, [index, slide]);

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surface2,
        borderRadius: radius.md,
        padding: 4,
      }}
    >
      {segment > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 4,
            left: 4,
            width: segment,
            height: 38,
            borderRadius: radius.md - 4,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            transform: [{ translateX: Animated.multiply(slide, segment) }],
          }}
        />
      ) : null}
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={{
              flex: 1,
              height: 38,
              borderRadius: radius.md - 4,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 6,
            }}
          >
            {opt.icon ? (
              <Ionicons name={opt.icon} size={15} color={selected ? colors.primary : colors.textDim} />
            ) : null}
            <Text style={{ fontSize: 13, fontWeight: '700', color: selected ? colors.text : colors.textDim }}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProgressBar({ percent, color, height = 8, trackColor }) {
  const { colors } = useTheme();
  const pct = Math.max(0, Math.min(100, percent || 0));
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: pct,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // width is a layout property
    }).start();
  }, [anim, pct]);

  return (
    <View
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: trackColor || colors.surface2,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={{
          width: anim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }),
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: color || colors.primary,
        }}
      />
    </View>
  );
}

export function SectionHeader({ title, action, onAction, style }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
        style,
      ]}
    >
      <AppText variant="heading">{title}</AppText>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({ icon = 'sparkles-outline', title, message, actionLabel, onAction }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 24, paddingHorizontal: 20 }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 14,
        }}
      >
        <Ionicons name={icon} size={32} color={colors.primary} />
      </View>
      <AppText variant="heading" style={{ textAlign: 'center' }}>
        {title}
      </AppText>
      {message ? (
        <AppText variant="small" style={{ textAlign: 'center', marginTop: 6, lineHeight: 19 }}>
          {message}
        </AppText>
      ) : null}
      {actionLabel ? (
        <View style={{ marginTop: 16 }}>
          <Button title={actionLabel} onPress={onAction} small />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorBanner({ message, onRetry }) {
  const { colors } = useTheme();
  if (!message) return null;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: colors.dangerSoft,
        borderRadius: radius.md,
        padding: 12,
        marginBottom: 12,
      }}
    >
      <Ionicons name="alert-circle" size={20} color={colors.danger} />
      <Text style={{ flex: 1, color: colors.danger, fontSize: 13, fontWeight: '600' }}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={8}>
          <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 13 }}>Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Field({ label, style, inputStyle, right, ...props }) {
  const { colors } = useTheme();
  return (
    <View style={[{ marginBottom: 12 }, style]}>
      {label ? (
        <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '700', marginBottom: 6, letterSpacing: 0.3 }}>
          {label}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.surface2,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: 14,
        }}
      >
        <TextInput
          placeholderTextColor={colors.textFaint}
          {...props}
          style={[
            // react-native-web draws a default focus ring on text inputs; the container border already shows focus.
            { flex: 1, minHeight: 48, color: colors.text, fontSize: 16, outlineStyle: 'none' },
            inputStyle,
          ]}
        />
        {right}
      </View>
    </View>
  );
}

/** Scrollable page with pull-to-refresh and room for the floating tab bar. */
export function Screen({ children, header, onRefresh, refreshing = false, contentStyle }) {
  const { colors } = useTheme();
  const insets = useInsets();
  const headerNode = header ? (
    <View style={{ paddingTop: insets.top + 8, paddingHorizontal: PAGE_X, backgroundColor: colors.bg }}>{header}</View>
  ) : null;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {headerNode}
      <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[
        {
          paddingTop: header ? 0 : insets.top + 8,
          paddingHorizontal: PAGE_X,
          paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 36,
        },
        contentStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressBackgroundColor={colors.surface}
            progressViewOffset={insets.top}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
    </View>
  );
}

export function PageHeader({ title, subtitle, right }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <AppText variant="title">{title}</AppText>
        {subtitle ? <AppText variant="small" style={{ marginTop: 2 }}>{subtitle}</AppText> : null}
      </View>
      {right}
    </View>
  );
}

/** Bottom sheet modal. `children` scroll if they overflow. */
export function Sheet({ visible, onClose, title, children, tall = false }) {
  const { colors } = useTheme();
  const insets = useInsets();
  const kb = useKeyboardHeight();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay, paddingBottom: kb }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: colors.bg,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            maxHeight: tall ? '92%' : '86%',
            paddingBottom: Math.max(insets.bottom, 12),
            borderWidth: 1,
            borderColor: colors.border,
            borderBottomWidth: 0,
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: 10 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAGE_X, paddingVertical: 10 }}>
            <AppText variant="title">{title}</AppText>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close-circle" size={28} color={colors.textFaint} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: PAGE_X, paddingBottom: 8 }}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
        <ToastViewport active={visible} />
      </View>
    </Modal>
  );
}

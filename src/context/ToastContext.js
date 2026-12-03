import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LAYOUT, RADIUS } from '../constants';
import { useTheme } from '../theme/theme';
import useInsets from '../hooks/useInsets';

const ToastContext = createContext(null);

const TOAST_TONES = {
  success: { icon: 'checkmark-circle', colorKey: 'success', bgKey: 'successSoft' },
  error: { icon: 'alert-circle', colorKey: 'danger', bgKey: 'dangerSoft' },
  warning: { icon: 'warning', colorKey: 'warning', bgKey: 'warningSoft' },
  info: { icon: 'information-circle', colorKey: 'primary', bgKey: 'primarySoft' },
};

const ROOT_PORTAL_ID = 'root';

function ConfirmDialog({ dialog, onClose }) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);

  if (!dialog) return null;

  async function handleConfirm() {
    if (!dialog.onConfirm) {
      onClose();
      return;
    }
    setBusy(true);
    try {
      await dialog.onConfirm();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.confirmBackdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={busy ? undefined : onClose} />
        <View
          style={[
            styles.confirmCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.confirmTitle, { color: colors.text }]}>{dialog.title}</Text>
          {dialog.message ? (
            <Text style={[styles.confirmMessage, { color: colors.textDim }]}>
              {dialog.message}
            </Text>
          ) : null}
          <View style={styles.confirmActions}>
            <Pressable
              disabled={busy}
              onPress={onClose}
              style={[
                styles.confirmBtn,
                { backgroundColor: colors.surface2, borderColor: colors.border, borderWidth: 1 },
              ]}
            >
              <Text style={[styles.confirmBtnText, { color: colors.text }]}>
                {dialog.cancelText || 'Cancel'}
              </Text>
            </Pressable>
            <Pressable
              disabled={busy}
              onPress={handleConfirm}
              style={[
                styles.confirmBtn,
                {
                  backgroundColor: dialog.destructive ? colors.dangerSoft : colors.primary,
                  opacity: busy ? 0.6 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.confirmBtnText,
                  { color: dialog.destructive ? colors.danger : '#fff' },
                ]}
              >
                {dialog.confirmText || 'Confirm'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ToastViewport({ active = true }) {
  const ctx = useContext(ToastContext);
  const { colors } = useTheme();
  const insets = useInsets();
  const portalIdRef = useRef(Symbol('toast-portal'));
  const anim = useRef(new Animated.Value(0)).current;

  const isRoot = !ctx;
  const registerPortal = ctx?.registerPortal;
  const unregisterPortal = ctx?.unregisterPortal;

  useEffect(() => {
    if (!registerPortal || !unregisterPortal || !active) return undefined;
    const id = portalIdRef.current;
    registerPortal(id);
    return () => unregisterPortal(id);
  }, [active, registerPortal, unregisterPortal]);

  const toast = ctx?.toast;
  const isOwner = ctx ? ctx.activePortalId === portalIdRef.current : false;

  useEffect(() => {
    if (!toast || !isOwner) {
      anim.setValue(0);
      return;
    }
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [toast, isOwner, anim]);

  if (isRoot || !active || !toast || !isOwner) return null;

  const tone = TOAST_TONES[toast.type] || TOAST_TONES.info;
  const accentColor = colors[tone.colorKey];
  const badgeBg = colors[tone.bgKey];

  return (
    <View pointerEvents="box-none" style={[styles.viewport, { top: insets.top + 8 }]}>
      <Animated.View
        style={{
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-18, 0],
              }),
            },
          ],
        }}
      >
        <Pressable
          onPress={ctx.dismiss}
          style={[
            styles.toastCard,
            {
              backgroundColor: colors.surface,
              borderColor: accentColor,
              shadowColor: '#000',
            },
          ]}
        >
          <View style={[styles.iconWrap, { backgroundColor: badgeBg }]}>
            <Ionicons name={tone.icon} size={20} color={accentColor} />
          </View>
          <View style={styles.toastCopy}>
            {toast.title ? (
              <Text numberOfLines={1} style={[styles.toastTitle, { color: colors.text }]}>
                {toast.title}
              </Text>
            ) : null}
            <Text
              numberOfLines={3}
              style={[
                styles.toastMessage,
                { color: toast.title ? colors.textDim : colors.text },
              ]}
            >
              {toast.message}
            </Text>
          </View>
          <Ionicons name="close" size={16} color={colors.textFaint} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [portalStack, setPortalStack] = useState([ROOT_PORTAL_ID]);
  const timerRef = useRef(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismiss = useCallback(() => {
    clearTimer();
    setToast(null);
  }, [clearTimer]);

  const show = useCallback(
    ({ type = 'info', title = '', message = '', duration = LAYOUT.TOAST_DURATION_MS }) => {
      if (!message && !title) return;
      clearTimer();
      setToast({
        id: Date.now() + Math.random(),
        type,
        title: title ? String(title) : '',
        message: String(message || title),
      });
      timerRef.current = setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, duration);
    },
    [clearTimer]
  );

  const success = useCallback(
    (message, title = '') => show({ type: 'success', title, message }),
    [show]
  );
  const error = useCallback(
    (message, title = '') => show({ type: 'error', title, message }),
    [show]
  );
  const warning = useCallback(
    (message, title = '') => show({ type: 'warning', title, message }),
    [show]
  );
  const info = useCallback(
    (message, title = '') => show({ type: 'info', title, message }),
    [show]
  );

  const confirm = useCallback((options) => {
    setDialog(options);
  }, []);

  const registerPortal = useCallback((id) => {
    setPortalStack((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const unregisterPortal = useCallback((id) => {
    setPortalStack((prev) => prev.filter((item) => item !== id));
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const activePortalId = portalStack[portalStack.length - 1] || ROOT_PORTAL_ID;

  const value = useMemo(
    () => ({
      toast,
      show,
      success,
      error,
      warning,
      info,
      dismiss,
      confirm,
      activePortalId,
      registerPortal,
      unregisterPortal,
    }),
    [
      toast,
      show,
      success,
      error,
      warning,
      info,
      dismiss,
      confirm,
      activePortalId,
      registerPortal,
      unregisterPortal,
    ]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport active />
      <ConfirmDialog dialog={dialog} onClose={() => setDialog(null)} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  viewport: {
    position: 'absolute',
    left: LAYOUT.PAGE_X,
    right: LAYOUT.PAGE_X,
    zIndex: 9999,
    elevation: 20,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastCopy: {
    flex: 1,
  },
  toastTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 1,
  },
  toastMessage: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  confirmBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 20,
  },
  confirmTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  confirmMessage: {
    fontSize: 14,
    marginTop: 6,
    lineHeight: 20,
    fontWeight: '500',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  confirmBtn: {
    flex: 1,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

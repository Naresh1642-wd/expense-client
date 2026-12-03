import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, Keyboard, Platform, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppProvider, useAppActions, useAppUi } from './src/context/AppContext';
import { PressScale, TabScene } from './src/components/motion';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ToastProvider } from './src/context/ToastContext';
import { ThemeProvider, useTheme } from './src/theme/theme';
import { TAB_BAR_HEIGHT } from './src/components/ui';
import AddTransactionSheet from './src/components/AddTransactionSheet';
import ActivityScreen from './src/screens/ActivityScreen';
import AssistantScreen from './src/screens/AssistantScreen';
import AuthScreen from './src/screens/AuthScreen';
import HomeScreen from './src/screens/HomeScreen';
import InsightsScreen from './src/screens/InsightsScreen';
import PlanScreen from './src/screens/PlanScreen';
import ProfileScreen from './src/screens/ProfileScreen';

// Three tabs on each side of the add button keeps it in the exact centre.
const LEFT_TABS = [
  { key: 'home', label: 'Home', icon: 'home', Component: HomeScreen },
  { key: 'activity', label: 'Activity', icon: 'list', Component: ActivityScreen },
  { key: 'plan', label: 'Plan', icon: 'flag', Component: PlanScreen },
];
const RIGHT_TABS = [
  { key: 'insights', label: 'Insights', icon: 'pie-chart', Component: InsightsScreen },
  { key: 'neo', label: 'Neo', icon: 'sparkles', Component: AssistantScreen },
  { key: 'profile', label: 'Profile', icon: 'person', action: 'profile' },
];
const SCREEN_TABS = [...LEFT_TABS, ...RIGHT_TABS].filter((t) => t.Component);

function TabItem({ item }) {
  const { colors } = useTheme();
  const { tab } = useAppUi();
  const { setTab, setProfileOpen } = useAppActions();
  const selected = !item.action && tab === item.key;

  // The icon pops slightly whenever its tab becomes selected.
  const pop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!selected) return;
    pop.setValue(0.7);
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 14 }).start();
  }, [selected, pop]);

  return (
    <PressScale
      onPress={() => (item.action === 'profile' ? setProfileOpen(true) : setTab(item.key))}
      scaleTo={0.9}
      style={{ flex: 1, height: TAB_BAR_HEIGHT }}
      innerStyle={{ flex: 1, height: TAB_BAR_HEIGHT, alignItems: 'center', justifyContent: 'center', gap: 3 }}
    >
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <Ionicons
          name={selected ? item.icon : `${item.icon}-outline`}
          size={22}
          color={selected ? colors.primary : colors.textFaint}
        />
      </Animated.View>
      <Text
        numberOfLines={1}
        style={{ fontSize: 10, fontWeight: '700', color: selected ? colors.primary : colors.textFaint }}
      >
        {item.label}
      </Text>
    </PressScale>
  );
}

function TabBar() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { openAdd } = useAppActions();
  const [keyboardUp, setKeyboardUp] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () =>
      setKeyboardUp(true)
    );
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setKeyboardUp(false)
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (keyboardUp) return null;

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: TAB_BAR_HEIGHT + insets.bottom,
        paddingBottom: insets.bottom,
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
      }}
    >
      {LEFT_TABS.map((t) => (
        <TabItem key={t.key} item={t} />
      ))}

      <View style={{ flex: 1, height: TAB_BAR_HEIGHT, alignItems: 'center' }}>
        <PressScale onPress={() => openAdd('smart')} style={{ marginTop: -20 }} hitSlop={6} scaleTo={0.88}>
          <LinearGradient
            colors={colors.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 4,
              borderColor: colors.bg,
              elevation: 6,
              shadowColor: colors.primary,
              shadowOpacity: 0.45,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
            }}
          >
            <Ionicons name="add" size={30} color="#fff" />
          </LinearGradient>
        </PressScale>
      </View>

      {RIGHT_TABS.map((t) => (
        <TabItem key={t.key} item={t} />
      ))}
    </View>
  );
}

function MainApp() {
  const { colors } = useTheme();
  const { tab } = useAppUi();
  // Keep visited tabs mounted so their state (chat, filters, scroll) survives switching.
  const [visited, setVisited] = useState(() => new Set(['home']));

  useEffect(() => {
    setVisited((prev) => (prev.has(tab) ? prev : new Set(prev).add(tab)));
  }, [tab]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {SCREEN_TABS.filter((t) => visited.has(t.key) || t.key === tab).map(({ key, Component }) => (
        <View key={key} style={[StyleSheet.absoluteFill, { display: tab === key ? 'flex' : 'none' }]}>
          <TabScene active={tab === key} style={{ flex: 1 }}>
            <Component active={tab === key} />
          </TabScene>
        </View>
      ))}
      <TabBar />
      <AddTransactionSheet />
      <ProfileScreen />
    </View>
  );
}

function Root() {
  const { colors } = useTheme();
  const { token, loading } = useAuth();

  return (
    <>
      <StatusBar style={colors.statusBar} />
      {loading ? (
        <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Image
            source={require('./assets/splash-icon.png')}
            style={{ width: 96, height: 96, marginBottom: 28 }}
            resizeMode="contain"
          />
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : token ? (
        <AppProvider>
          <MainApp />
        </AppProvider>
      ) : (
        <AuthScreen />
      )}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <Root />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

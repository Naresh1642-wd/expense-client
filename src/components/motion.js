import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { radius, useTheme } from '../theme/theme';

const easeOut = Easing.out(Easing.cubic);

/** Pressable that springs down slightly while held. `style` is the outer box, `innerStyle` the visual one. */
export function PressScale({
  children,
  style,
  innerStyle,
  onPress,
  onLongPress,
  disabled,
  hitSlop,
  scaleTo = 0.96,
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const spring = (toValue) =>
    Animated.spring(scale, { toValue, useNativeDriver: true, speed: 45, bounciness: 4 }).start();

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      hitSlop={hitSlop}
      onPressIn={() => spring(scaleTo)}
      onPressOut={() => spring(1)}
      style={style}
    >
      <Animated.View style={[innerStyle, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Fades and slides its children up when first shown. Use `delay` to stagger a list of sections. */
export function Reveal({ children, delay = 0, distance = 14, duration = 380, style }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration,
      delay,
      easing: easeOut,
      useNativeDriver: true,
    }).start();
  }, [progress, delay, duration]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Wraps a tab's screen: replays a short fade/slide each time the tab becomes active. */
export function TabScene({ active, children, style }) {
  const progress = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    if (!active) return;
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: 240, easing: easeOut, useNativeDriver: true }).start();
  }, [active, progress]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Counts up to `value` whenever it changes. Only this small Text re-renders while animating. */
export function AnimatedNumber({ value, format = (n) => String(Math.round(n)), style, duration = 750 }) {
  const anim = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const id = anim.addListener(({ value: v }) => setDisplay(v));
    return () => anim.removeListener(id);
  }, [anim]);

  useEffect(() => {
    Animated.timing(anim, {
      toValue: Number(value) || 0,
      duration,
      easing: easeOut,
      useNativeDriver: false,
    }).start();
  }, [anim, value, duration]);

  return <Text style={style}>{format(display)}</Text>;
}

/** Pulsing placeholder shown while the first data for a screen loads. */
export function Skeleton({ height = 16, width = '100%', borderRadius = radius.sm, style }) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.45, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[{ height, width, borderRadius, backgroundColor: colors.surface2, opacity: pulse }, style]}
    />
  );
}

/** Reveals each child in turn. Falsy children are skipped, so conditional sections are fine. */
export function Stagger({ children, step = 70, start = 0, style }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={style}>
      {items.map((child, i) => (
        <Reveal key={child.key ?? i} delay={start + i * step}>
          {child}
        </Reveal>
      ))}
    </View>
  );
}

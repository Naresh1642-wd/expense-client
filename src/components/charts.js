import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { categoryMeta, useTheme } from '../theme/theme';
import { formatMoney, monthLabel, weekdayShort } from '../utils/format';


/** A bar that grows up from its baseline. Native-driven, so it stays smooth. */
function GrowBar({ style, delay = 0 }) {
  const grow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(grow, {
      toValue: 1,
      duration: 650,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [grow, delay]);
  return <Animated.View style={[style, { transformOrigin: 'bottom', transform: [{ scaleY: grow }] }]} />;
}

/** Donut of spending by category. `data` = [{ category, total }]. */
export function DonutChart({ data, size = 170, thickness = 20, centerTop, centerBottom }) {
  const { colors } = useTheme();
  const total = data.reduce((s, d) => s + d.total, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const gap = data.length > 1 ? 3 : 0;
  let offset = 0;
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [enter]);

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: enter,
        transform: [
          { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] }) },
          { rotate: enter.interpolate({ inputRange: [0, 1], outputRange: ['-35deg', '0deg'] }) },
        ],
      }}
    >
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={colors.surface2}
            strokeWidth={thickness}
            fill="none"
          />
          {total > 0 &&
            data.map((d) => {
              const len = Math.max(0, (d.total / total) * c - gap);
              const el = (
                <Circle
                  key={d.category}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={categoryMeta(d.category).color}
                  strokeWidth={thickness}
                  strokeLinecap="butt"
                  fill="none"
                  strokeDasharray={`${len} ${c - len}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += (d.total / total) * c;
              return el;
            })}
        </G>
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center', paddingHorizontal: thickness + 6 }}>
        {centerTop ? (
          <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '600' }}>{centerTop}</Text>
        ) : null}
        {centerBottom ? (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}
          >
            {centerBottom}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );
}

/** Income vs expense per month. `data` = [{ month, income, expense }]. */
export function TrendBars({ data, currency, height = 150 }) {
  const { colors } = useTheme();
  const max = Math.max(1, ...data.map((d) => Math.max(d.income, d.expense)));

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: 8 }}>
        {data.map((d, i) => {
          const isLast = i === data.length - 1;
          return (
            <View key={d.month} style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}>
              <Text
                numberOfLines={1}
                style={{
                  textAlign: 'center',
                  color: isLast ? colors.text : colors.textFaint,
                  fontSize: 10,
                  fontWeight: '700',
                  marginBottom: 4,
                }}
              >
                {d.expense > 0 ? formatMoney(d.expense, currency, { compact: true }) : ''}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3, height: height - 36 }}>
                <GrowBar
                  delay={i * 70}
                  style={{
                    width: 12,
                    height: Math.max(3, (d.income / max) * (height - 36)),
                    borderRadius: 5,
                    backgroundColor: colors.success,
                    opacity: d.income > 0 ? (isLast ? 1 : 0.6) : 0.15,
                  }}
                />
                <GrowBar
                  delay={i * 70 + 40}
                  style={{
                    width: 12,
                    height: Math.max(3, (d.expense / max) * (height - 36)),
                    borderRadius: 5,
                    backgroundColor: colors.primary,
                    opacity: d.expense > 0 ? (isLast ? 1 : 0.65) : 0.15,
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
        {data.map((d) => (
          <Text
            key={d.month}
            style={{ flex: 1, textAlign: 'center', color: colors.textDim, fontSize: 11, fontWeight: '600' }}
          >
            {monthLabel(d.month)}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 16, marginTop: 12, justifyContent: 'center' }}>
        <Legend color={colors.success} label="Income" />
        <Legend color={colors.primary} label="Spent" />
      </View>
    </View>
  );
}

export function Legend({ color, label }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color }} />
      <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

/** Last-7-days spending. `data` = [{ date: 'YYYY-MM-DD', total }]. */
export function DailyBars({ data, currency, height = 120 }) {
  const { colors } = useTheme();
  const max = Math.max(1, ...data.map((d) => d.total));
  const peak = data.reduce((best, d) => (d.total > best.total ? d : best), data[0] || { total: 0 });

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, height }}>
      {data.map((d, i) => {
        const isToday = i === data.length - 1;
        const isPeak = d.total > 0 && d.date === peak.date;
        const barH = Math.max(4, (d.total / max) * (height - 38));
        return (
          <View key={d.date} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            <Text
              numberOfLines={1}
              style={{ color: isPeak ? colors.text : 'transparent', fontSize: 10, fontWeight: '700', marginBottom: 4 }}
            >
              {formatMoney(d.total, currency, { compact: true })}
            </Text>
            <GrowBar
              delay={i * 60}
              style={{
                width: '100%',
                height: barH,
                borderRadius: 8,
                backgroundColor: isToday ? colors.primary : colors.primarySoft,
                borderWidth: isToday ? 0 : 1,
                borderColor: colors.border,
              }}
            />
            <Text
              style={{
                marginTop: 6,
                color: isToday ? colors.text : colors.textFaint,
                fontSize: 11,
                fontWeight: '700',
              }}
            >
              {weekdayShort(d.date).slice(0, 3)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

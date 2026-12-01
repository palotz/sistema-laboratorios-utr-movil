import React, { useEffect, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScalePressable as Pressable } from './ScalePressable';
import { COLORS } from '../utils/theme';

export function AnimatedTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);
  const [indicatorX] = useState(() => new Animated.Value(4));
  const tabWidth =
    state.routes.length > 0
      ? (barWidth - 8) / state.routes.length
      : 0;

  useEffect(() => {
    if (tabWidth <= 0) return;

    const animation = Animated.spring(indicatorX, {
      toValue: state.index * tabWidth + 4,
      useNativeDriver: true,
      speed: 20,
      bounciness: 7,
    });
    animation.start();

    return () => animation.stop();
  }, [indicatorX, state.index, tabWidth]);

  const handleLayout = (event: LayoutChangeEvent) => {
    setBarWidth(event.nativeEvent.layout.width);
  };

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      <View style={styles.tabRow} onLayout={handleLayout}>
        {tabWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activePill,
              {
                width: Math.max(tabWidth - 8, 0),
                transform: [{ translateX: indicatorX }],
              },
            ]}
          />
        ) : null}

        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const activeColor = COLORS.navy;
          const inactiveColor = COLORS.textMuted;
          const icon = options.tabBarIcon?.({
            focused,
            color: focused ? '#FFFFFF' : inactiveColor,
            size: focused ? 15 : 19,
          });
          const label =
            typeof options.tabBarLabel === 'function'
              ? options.tabBarLabel({
                  focused,
                  color: focused ? activeColor : inactiveColor,
                  position: 'below-icon',
                  children: options.title ?? route.name,
                })
              : options.tabBarLabel ?? options.title ?? route.name;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={
                options.tabBarAccessibilityLabel ?? `${route.name} pestaña`
              }
              testID={options.tabBarButtonTestID}
              onPress={onPress}
              onLongPress={() =>
                navigation.emit({
                  type: 'tabLongPress',
                  target: route.key,
                })
              }
              style={styles.tabButton}
            >
              <View
                style={[
                  styles.iconCircle,
                  focused && styles.iconCircleActive,
                ]}
              >
                {icon}
              </View>
              {typeof label === 'string' ? (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    focused ? styles.labelActive : styles.labelInactive,
                  ]}
                >
                  {label}
                </Text>
              ) : (
                label
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F3F5F8',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  tabRow: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 30,
    paddingHorizontal: 4,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  activePill: {
    position: 'absolute',
    left: 0,
    top: 5,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.navy,
  },
  tabButton: {
    flex: 1,
    height: '100%',
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleActive: {
    backgroundColor: 'transparent',
  },
  label: {
    maxWidth: '100%',
    fontSize: 10,
    fontWeight: '700',
    includeFontPadding: false,
  },
  labelActive: {
    color: '#FFFFFF',
  },
  labelInactive: {
    color: COLORS.textMuted,
  },
});

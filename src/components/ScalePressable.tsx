import React from 'react';
import { Pressable, PressableProps, StyleSheet } from 'react-native';

export function ScalePressable({ style, ...props }: PressableProps) {
  return (
    <Pressable
      {...props}
      style={(state) => [
        typeof style === 'function' ? style(state) : style,
        state.pressed && styles.pressed,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});

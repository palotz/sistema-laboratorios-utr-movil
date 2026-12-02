import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';
import { ScalePressable as Pressable } from './ScalePressable';

interface FormInputProps extends TextInputProps {
  label: string;
  labelColor?: string;
  isPassword?: boolean;
  helperText?: string;
}

export function FormInput({
  label,
  labelColor = COLORS.navy,
  isPassword = false,
  helperText,
  style,
  ...rest
}: FormInputProps) {
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
      <View style={styles.inputWrap}>
        <TextInput
          style={[styles.input, isPassword && styles.inputWithIcon, style]}
          placeholderTextColor="#94A3B8"
          secureTextEntry={hidden}
          {...rest}
        />
        {isPassword && (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            style={styles.eyeButton}
            hitSlop={8}
          >
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={COLORS.textMuted}
            />
          </Pressable>
        )}
      </View>
      {helperText ? <Text style={styles.helper}>{helperText}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  inputWrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.text,
  },
  inputWithIcon: {
    paddingRight: 42,
  },
  eyeButton: {
    position: 'absolute',
    right: 12,
    padding: 4,
  },
  helper: {
    marginTop: 5,
    fontSize: 12,
    color: COLORS.textMuted,
  },
});

import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { showAlert } from '../utils/alert';
import { COLORS } from '../utils/theme';
import { ScalePressable as Pressable } from './ScalePressable';

export function AppHeader() {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    showAlert('Cerrar sesión', '¿Deseas cerrar tu sesión actual?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: () => void logout() },
    ]);
  };

  return (
    <View style={styles.header}>
      <View style={styles.brandRow}>
        <Image
          source={require('../../assets/utr-logo.png')}
          style={styles.brandLogo}
          resizeMode="contain"
          accessibilityLabel="UTR"
        />
        <View style={styles.brandDivider} />
        <Text numberOfLines={1} style={styles.brandSubtitle}>
          CONTROL DE LABORATORIO
        </Text>
      </View>

      <View style={styles.rightRow}>
        <View style={styles.rolePill}>
          <Text style={styles.roleText}>
            {user?.rol === 'ADMIN' ? 'ADMIN' : 'USUARIO'}
          </Text>
        </View>
        <Pressable
          onPress={handleLogout}
          style={styles.logoutBtn}
          accessibilityLabel="Cerrar sesión"
          hitSlop={8}
        >
          <Ionicons name="log-out-outline" size={20} color={COLORS.navy} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandLogo: {
    width: 64,
    height: 23,
  },
  brandDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#4C9CCB',
  },
  brandSubtitle: {
    flexShrink: 1,
    fontSize: 9,
    fontWeight: '600',
    color: COLORS.navy,
    letterSpacing: 0.15,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  rolePill: {
    backgroundColor: '#E7F1FF',
    borderWidth: 1,
    borderColor: '#B9D2EF',
    borderRadius: 22,
    paddingHorizontal: 12,
    paddingVertical: 8,
    elevation: 3,
    shadowColor: '#315B8D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
  },
  roleText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.navy,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  logoutBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 5,
    borderRadius: 18,
    backgroundColor: '#F8FBFF',
    borderWidth: 1,
    borderColor: '#B9D2EF',
    elevation: 2,
  },
});

import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AppStackParamList } from '../navigation/AppNavigator';
import { useAuth } from '../context/AuthContext';
import { createAssignment } from '../services/labService';
import { FormInput } from '../components/FormInput';
import { ScalePressable as Pressable } from '../components/ScalePressable';
import { StatusBadge } from '../components/StatusBadge';
import { showAlert } from '../utils/alert';
import { COLORS } from '../utils/theme';

type Props = NativeStackScreenProps<AppStackParamList, 'AssignPc'>;

const HOUR_OPTIONS = [1, 2, 3, 4, 5, 6];

export default function AssignPcScreen({ route, navigation }: Props) {
  const { computer } = route.params;
  const { user } = useAuth();

  const [materia, setMateria] = useState('');
  const [horasUso, setHorasUso] = useState(2);
  const [showHoursList, setShowHoursList] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const trimmedMateria = materia.trim();
    if (!trimmedMateria) {
      setError('Ingresa el nombre de la materia.');
      return;
    }

    if (!user?.id) {
      setError('No se pudo identificar tu usuario. Inicia sesión de nuevo.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await createAssignment({
        computerId: computer.id,
        userId: user.id,
        materia: trimmedMateria,
        horasUso,
      });

      showAlert(
        'Equipo asignado',
        `Se asignó ${computer.numeroInventario} correctamente.`,
        [
          {
            text: 'Ver Mi Sesión',
            onPress: () =>
              navigation.navigate('MainTabs', { screen: 'MiSesion' }),
          },
        ]
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo asignar el equipo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.backdrop}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetWrap}
      >
        <View style={styles.sheet}>
          <View style={styles.handleBar} />

          <ScrollView keyboardShouldPersistTaps="handled">
            <View style={styles.topRow}>
              <Text style={styles.eyebrow}>ASIGNACIÓN / 02</Text>
              <Pressable
                onPress={() => navigation.goBack()}
                hitSlop={10}
                accessibilityLabel="Cerrar"
              >
                <Ionicons name="close" size={22} color={COLORS.textMuted} />
              </Pressable>
            </View>

            <Text style={styles.title}>Asignación de equipo</Text>
            <Text style={styles.subtitle}>
              Reserva tu espacio para seguir aprendiendo.
            </Text>

            <View style={styles.pcBox}>
              <View style={styles.pcHeader}>
                <View style={styles.pcTitleRow}>
                  <Ionicons
                    name="desktop-outline"
                    size={20}
                    color={COLORS.textMuted}
                  />
                  <Text style={styles.pcName}>{computer.numeroInventario}</Text>
                </View>
                <StatusBadge status={computer.estatus} />
              </View>
              <Text style={styles.pcDetails}>
                {computer.laboratorio} · {computer.especificaciones}
              </Text>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <FormInput
              label="Materia"
              labelColor={COLORS.red}
              placeholder="Desarrollo Web Integral"
              value={materia}
              onChangeText={(value) => {
                setMateria(value);
                if (error) setError(null);
              }}
            />

            <View style={styles.hoursGroup}>
              <Text style={styles.hoursLabel}>Horas de uso</Text>
              <Pressable
                style={styles.hoursSelector}
                onPress={() => setShowHoursList((prev) => !prev)}
              >
                <Text style={styles.hoursValue}>
                  {horasUso} {horasUso === 1 ? 'hora' : 'horas'}
                </Text>
                <Ionicons
                  name={showHoursList ? 'chevron-down' : 'chevron-forward'}
                  size={18}
                  color={COLORS.textMuted}
                />
              </Pressable>

              {showHoursList ? (
                <View style={styles.hoursMenu}>
                  {HOUR_OPTIONS.map((hour) => {
                    const active = horasUso === hour;
                    return (
                      <Pressable
                        key={hour}
                        style={[
                          styles.hourOption,
                          active && styles.hourOptionActive,
                        ]}
                        onPress={() => {
                          setHorasUso(hour);
                          setShowHoursList(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.hourOptionText,
                            active && styles.hourOptionTextActive,
                          ]}
                        >
                          {hour} {hour === 1 ? 'hora' : 'horas'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              <Text style={styles.helper}>
                Elige las horas de uso de tu sesión.
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.confirmBtn,
                submitting && styles.disabledBtn,
                pressed && !submitting && styles.pressed,
              ]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmBtnText}>Confirmar Asignación</Text>
              )}
            </Pressable>

            <Pressable
              style={styles.cancelBtn}
              onPress={() => navigation.goBack()}
              disabled={submitting}
            >
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetWrap: {
    maxHeight: '90%',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handleBar: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.red,
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
    marginBottom: 16,
  },
  pcBox: {
    borderWidth: 1,
    borderColor: '#94A3B8',
    borderRadius: 6,
    padding: 14,
    marginBottom: 16,
  },
  pcHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  pcTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pcName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.red,
  },
  pcDetails: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 6,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    color: COLORS.dangerText,
    fontSize: 13,
    fontWeight: '600',
  },
  hoursGroup: {
    marginBottom: 20,
  },
  hoursLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.red,
    marginBottom: 6,
  },
  hoursSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#94A3B8',
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  hoursValue: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
  },
  hoursMenu: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    marginTop: 6,
    backgroundColor: COLORS.surface,
  },
  hourOption: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  hourOptionActive: {
    backgroundColor: COLORS.redSoft,
  },
  hourOptionText: {
    fontSize: 14,
    color: COLORS.text,
  },
  hourOptionTextActive: {
    fontWeight: '700',
    color: COLORS.red,
  },
  helper: {
    marginTop: 6,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  confirmBtn: {
    backgroundColor: COLORS.red,
    borderRadius: 6,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: 10,
  },
  disabledBtn: {
    opacity: 0.7,
  },
  pressed: {
    opacity: 0.9,
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  cancelBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  cancelBtnText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
});

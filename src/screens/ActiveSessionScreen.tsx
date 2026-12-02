import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList } from '../navigation/AppNavigator';
import { useAuth } from '../context/AuthContext';
import { Assignment, Computer } from '../types';
import {
  getAssignments,
  getComputers,
  releaseAssignment,
} from '../services/labService';
import { AppHeader } from '../components/AppHeader';
import { ScalePressable as Pressable } from '../components/ScalePressable';
import { ScreenBackground } from '../components/ScreenBackground';
import { showAlert } from '../utils/alert';
import { COLORS } from '../utils/theme';

function formatScheduleRange(inicio?: string, horasUso?: number): string | null {
  if (!inicio) return null;
  const start = new Date(inicio);
  if (Number.isNaN(start.getTime())) return null;

  const pad = (n: number) => String(n).padStart(2, '0');
  const startLabel = `${pad(start.getHours())}:${pad(start.getMinutes())}`;

  if (!horasUso || horasUso <= 0) return startLabel;
  const end = new Date(start.getTime() + horasUso * 60 * 60 * 1000);
  const endLabel = `${pad(end.getHours())}:${pad(end.getMinutes())}`;
  return `${startLabel} — ${endLabel}`;
}

export default function ActiveSessionScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [computerInfo, setComputerInfo] = useState<Computer | null>(null);
  const [reporteFalla, setReporteFalla] = useState(false);
  const [descripcionFalla, setDescripcionFalla] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSession = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const [assignmentsData, computersData] = await Promise.all([
          getAssignments(),
          getComputers().catch(() => null),
        ]);

        const list = assignmentsData ?? [];
        const activeList = list.filter(
          (item) => item.estatus === 'ASIGNADA' || item.estatus === 'ACTIVA'
        );

        const userMatch = activeList.find(
          (item) =>
            (user?.id && item.userId === user.id) ||
            (user?.nombre && item.usuario === user.nombre)
        );
        const current =
          userMatch ?? (user?.rol !== 'ADMIN' ? activeList[0] : null) ?? null;
        setAssignment(current);

        if (current && computersData) {
          const pc =
            computersData.find(
              (c) =>
                c.numeroInventario === current.pc || c.id === current.computerId
            ) ?? null;
          setComputerInfo(pc);
        } else {
          setComputerInfo(null);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudo cargar tu sesión activa.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      loadSession();
    }, [loadSession])
  );

  const scheduleRange = useMemo(
    () => formatScheduleRange(assignment?.inicio, assignment?.horasUso),
    [assignment?.inicio, assignment?.horasUso]
  );

  const handleRelease = async () => {
    if (!assignment) return;

    const trimmedIssue = descripcionFalla.trim();
    if (reporteFalla && !trimmedIssue) {
      showAlert(
        'Descripción requerida',
        'Describe brevemente la falla encontrada en el equipo.'
      );
      return;
    }

    setReleasing(true);
    try {
      await releaseAssignment(assignment.assignmentId, {
        reporteFalla,
        descripcionFalla: reporteFalla ? trimmedIssue : '',
      });

      setReporteFalla(false);
      setDescripcionFalla('');
      setAssignment(null);
      setComputerInfo(null);
      showAlert('Equipo liberado', 'Tu sesión ha finalizado correctamente.');
      await loadSession();
    } catch (err) {
      showAlert(
        'Error',
        err instanceof Error ? err.message : 'No se pudo liberar el equipo.'
      );
    } finally {
      setReleasing(false);
    }
  };

  const specsText =
    assignment?.especificaciones || computerInfo?.especificaciones || '';
  const peripherals =
    assignment?.perifericosIncluidos ?? computerInfo?.perifericosIncluidos;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader />

      <ScreenBackground>
        {loading && !assignment && !refreshing ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.navy} />
            <Text style={styles.mutedText}>Consultando sesión...</Text>
          </View>
        ) : (
          <View style={styles.sessionPage}>
            <ScrollView
              contentContainerStyle={styles.content}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadSession(true)}
                  colors={[COLORS.navy]}
                />
              }
            >
              <Text style={styles.pageTitle}>Mi Sesión Activa</Text>

            {!assignment ? (
              <View style={styles.emptyCard}>
                <Ionicons
                  name="desktop-outline"
                  size={40}
                  color={COLORS.textMuted}
                />
                <Text style={styles.emptyHeading}>
                  {error || 'No tienes un equipo asignado'}
                </Text>
                <Text style={styles.emptyDesc}>
                  Selecciona una computadora disponible en la pestaña
                  Laboratorios para iniciar tu sesión.
                </Text>
                <Pressable
                  style={styles.goLabsBtn}
                  onPress={() => navigation.navigate('Laboratorios')}
                >
                  <Text style={styles.goLabsBtnText}>Explorar Laboratorios</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Text style={styles.statusSub}>
                  ACTIVA / {scheduleRange ?? 'SESIÓN EN CURSO'}
                </Text>

                <View style={styles.darkCard}>
                <View style={styles.sectionLabelRow}>
                  <Text style={styles.redNumber}>01</Text>
                  <Text style={styles.darkEyebrow}>EQUIPO ASIGNADO</Text>
                </View>

                <View style={styles.pcRow}>
                  <Text style={styles.darkPcName}>{assignment.pc}</Text>
                  <View style={styles.occupiedBadge}>
                    <Text style={styles.occupiedText}>OCUPADA</Text>
                  </View>
                </View>

                <Text style={styles.darkLab}>
                  Laboratorio {assignment.laboratorio}
                </Text>
                {specsText ? (
                  <Text style={styles.darkSpecs}>{specsText}</Text>
                ) : null}

                <View style={styles.darkDivider} />

                <Text style={styles.darkFieldLabel}>MATERIA</Text>
                <Text style={styles.darkFieldValue}>
                  {assignment.materia || 'Sesión de laboratorio'}
                </Text>

                <Text style={[styles.darkFieldLabel, { marginTop: 12 }]}>
                  USUARIO
                </Text>
                <Text style={styles.darkUserValue}>
                  {assignment.usuario || user?.nombre}
                  {user?.email ? ` · ${user.email}` : ''}
                </Text>

                {peripherals && peripherals.length > 0 ? (
                  <Text style={styles.darkPeripherals}>
                    Incluye {peripherals.join(', ').toLowerCase()}.
                  </Text>
                ) : null}
                </View>

                <View style={styles.timeCard}>
                <Ionicons name="time-outline" size={22} color={COLORS.text} />
                <View style={styles.timeTextCol}>
                  <Text style={styles.timeRange}>
                    {scheduleRange ?? 'Sesión activa'}
                  </Text>
                  <Text style={styles.timeSub}>
                    {assignment.horasUso
                      ? `${assignment.horasUso} ${
                          assignment.horasUso === 1 ? 'hora' : 'horas'
                        } de uso · `
                      : ''}
                    Sesión en curso
                  </Text>
                </View>
                </View>

                <View style={styles.issueCard}>
                <View style={styles.issueHeader}>
                  <Text style={styles.issueNumber}>02</Text>
                  <Text style={styles.issueTitle}>Antes de terminar</Text>
                </View>

                <Text style={styles.issueQuestion}>
                  ¿Encontraste algún problema con el equipo?
                </Text>

                <Pressable
                  style={styles.checkboxRow}
                  onPress={() => setReporteFalla((prev) => !prev)}
                >
                  <View
                    style={[
                      styles.checkbox,
                      reporteFalla && styles.checkboxChecked,
                    ]}
                  >
                    {reporteFalla ? (
                      <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                    ) : null}
                  </View>
                  <Text style={styles.checkboxLabel}>Reportar una falla</Text>
                </Pressable>

                {reporteFalla ? (
                  <View style={styles.issueInputWrap}>
                    <Text style={styles.issueInputLabel}>
                      Descripción de la falla
                    </Text>
                    <TextInput
                      style={styles.issueInput}
                      placeholder="Ej. El monitor parpadea o el mouse no responde"
                      placeholderTextColor="#94A3B8"
                      value={descripcionFalla}
                      onChangeText={setDescripcionFalla}
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                    />
                  </View>
                ) : null}
                </View>
              </>
            )}
            </ScrollView>
            {assignment ? (
              <View style={styles.releaseDock}>
                <Pressable
                  style={({ pressed }) => [
                    styles.releaseBtn,
                    releasing && styles.disabledBtn,
                    pressed && !releasing && styles.pressed,
                  ]}
                  onPress={handleRelease}
                  disabled={releasing}
                >
                  {releasing ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.releaseBtnText}>Liberar Equipo</Text>
                  )}
                </Pressable>
              </View>
            ) : null}
          </View>
        )}
      </ScreenBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F3F5F6',
  },
  sessionPage: {
    flex: 1,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  mutedText: {
    fontSize: 13,
    color: COLORS.textMuted,
    includeFontPadding: false,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 24,
  },
  pageTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.text,
    lineHeight: 39,
    marginBottom: 8,
    includeFontPadding: false,
  },
  statusSub: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.greenText,
    letterSpacing: 0.6,
    marginBottom: 18,
    includeFontPadding: false,
  },
  darkCard: {
    backgroundColor: COLORS.navyDark,
    borderRadius: 0,
    padding: 16,
    marginBottom: 12,
  },
  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  redNumber: {
    fontSize: 38,
    fontWeight: '900',
    color: COLORS.red,
    includeFontPadding: false,
  },
  darkEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: '#CBD5E1',
    letterSpacing: 0.8,
    includeFontPadding: false,
  },
  pcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  darkPcName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    includeFontPadding: false,
  },
  occupiedBadge: {
    backgroundColor: COLORS.redSoft,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 0,
  },
  occupiedText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.red,
    includeFontPadding: false,
  },
  darkLab: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E2E8F0',
    includeFontPadding: false,
  },
  darkSpecs: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 4,
    includeFontPadding: false,
  },
  darkDivider: {
    height: 1,
    backgroundColor: '#26334D',
    marginVertical: 14,
  },
  darkFieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.red,
    letterSpacing: 0.7,
    marginBottom: 3,
    includeFontPadding: false,
  },
  darkFieldValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    includeFontPadding: false,
  },
  darkUserValue: {
    fontSize: 14,
    color: '#E2E8F0',
    includeFontPadding: false,
  },
  darkPeripherals: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 12,
    includeFontPadding: false,
  },
  timeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.red,
    borderRadius: 0,
    padding: 16,
    marginBottom: 12,
  },
  timeTextCol: {
    flex: 1,
  },
  timeRange: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.red,
    includeFontPadding: false,
  },
  timeSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
    includeFontPadding: false,
  },
  issueCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#94A3B8',
    borderRadius: 0,
    padding: 16,
    marginBottom: 14,
  },
  issueHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginBottom: 8,
  },
  issueNumber: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.red,
    includeFontPadding: false,
  },
  issueTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    includeFontPadding: false,
  },
  issueQuestion: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 12,
    includeFontPadding: false,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  checkboxChecked: {
    backgroundColor: COLORS.red,
    borderColor: COLORS.red,
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    includeFontPadding: false,
  },
  issueInputWrap: {
    marginTop: 14,
  },
  issueInputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.red,
    marginBottom: 6,
    includeFontPadding: false,
  },
  issueInput: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#94A3B8',
    borderRadius: 6,
    padding: 10,
    fontSize: 14,
    color: COLORS.text,
    minHeight: 74,
    backgroundColor: '#F8FAFC',
    includeFontPadding: false,
  },
  releaseBtn: {
    backgroundColor: COLORS.red,
    borderRadius: 0,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  releaseDock: {
    backgroundColor: '#F3F5F6',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  disabledBtn: {
    opacity: 0.7,
  },
  pressed: {
    opacity: 0.9,
  },
  releaseBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    includeFontPadding: false,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 24,
    alignItems: 'center',
    marginTop: 12,
    gap: 10,
  },
  emptyHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    includeFontPadding: false,
  },
  emptyDesc: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 19,
    includeFontPadding: false,
  },
  goLabsBtn: {
    backgroundColor: COLORS.navy,
    borderRadius: 6,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginTop: 6,
  },
  goLabsBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    includeFontPadding: false,
  },
});

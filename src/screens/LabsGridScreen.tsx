import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AppStackParamList } from '../navigation/AppNavigator';
import { Computer, ComputerStatus } from '../types';
import { getComputers } from '../services/labService';
import { AppHeader } from '../components/AppHeader';
import { StatusBadge } from '../components/StatusBadge';
import { ScalePressable as Pressable } from '../components/ScalePressable';
import { ScreenBackground } from '../components/ScreenBackground';
import { normalizeLaboratoryName } from '../utils/laboratories';
import { COLORS } from '../utils/theme';

type StatusFilter = 'TODOS' | ComputerStatus;

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'TODOS', label: 'Todos' },
  { key: 'DISPONIBLE', label: 'Disponible' },
  { key: 'OCUPADA', label: 'Ocupada' },
  { key: 'MANTENIMIENTO', label: 'En revisión' },
];

const FILTER_ICONS: Record<StatusFilter, keyof typeof Ionicons.glyphMap> = {
  TODOS: 'grid-outline',
  DISPONIBLE: 'desktop-outline',
  OCUPADA: 'people-outline',
  MANTENIMIENTO: 'construct-outline',
};

const SUMMARY_GRADIENT_STOPS = [
  { position: 0, color: '#F9FCFC' },
  { position: 7, color: '#ECF1F1' },
  { position: 28, color: '#D7DFE1' },
  { position: 50, color: '#CBD4D7' },
  { position: 72, color: '#B4C1C6' },
  { position: 94, color: '#A4B3B9' },
  { position: 100, color: '#D1DCE0' },
];

const SUMMARY_GRADIENT_COLORS = Array.from({ length: 25 }, (_, index) => {
  const position = (index / 24) * 100;
  const upperIndex = SUMMARY_GRADIENT_STOPS.findIndex(
    (stop) => position <= stop.position
  );
  const upper = SUMMARY_GRADIENT_STOPS[Math.max(upperIndex, 0)];
  const lower = SUMMARY_GRADIENT_STOPS[Math.max(upperIndex - 1, 0)];
  const range = upper.position - lower.position;
  const progress = range === 0 ? 0 : (position - lower.position) / range;

  return `#${[1, 3, 5]
    .map((offset) => {
      const start = parseInt(lower.color.slice(offset, offset + 2), 16);
      const end = parseInt(upper.color.slice(offset, offset + 2), 16);
      return Math.round(start + (end - start) * progress)
        .toString(16)
        .padStart(2, '0');
    })
    .join('')}`;
});

export default function LabsGridScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();

  const [computers, setComputers] = useState<Computer[]>([]);
  const [selectedLab, setSelectedLab] = useState<string>('TODOS');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('TODOS');
  const [labModalVisible, setLabModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadComputers = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const data = await getComputers();
      const list = data ?? [];
      setComputers(list);
      setSelectedLab((prev) => {
        if (prev !== 'TODOS') return prev;
        return list[0]
          ? normalizeLaboratoryName(list[0].laboratorio)
          : 'TODOS';
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar las estaciones.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadComputers();
    }, [loadComputers])
  );

  const labOptions = useMemo(() => {
    const unique = Array.from(
      new Set(
        computers
          .map((computer) => normalizeLaboratoryName(computer.laboratorio))
          .filter(Boolean)
      )
    ).sort();
    return ['TODOS', ...unique];
  }, [computers]);

  const computersInLab = useMemo(() => {
    if (selectedLab === 'TODOS') return computers;
    return computers.filter(
      (computer) =>
        normalizeLaboratoryName(computer.laboratorio) === selectedLab
    );
  }, [computers, selectedLab]);

  const counts = useMemo(() => {
    return computersInLab.reduce(
      (acc, pc) => {
        if (pc.estatus === 'DISPONIBLE') acc.disponibles += 1;
        else if (pc.estatus === 'OCUPADA') acc.ocupadas += 1;
        else acc.revision += 1;
        return acc;
      },
      { disponibles: 0, ocupadas: 0, revision: 0 }
    );
  }, [computersInLab]);

  const filteredComputers = useMemo(() => {
    if (statusFilter === 'TODOS') return computersInLab;
    return computersInLab.filter((c) => c.estatus === statusFilter);
  }, [computersInLab, statusFilter]);

  const handleSelect = (computer: Computer) => {
    if (computer.estatus !== 'DISPONIBLE') return;
    navigation.navigate('AssignPc', { computer });
  };

  const formatTwoDigits = (n: number) => String(n).padStart(2, '0');

  const renderSummaryCard = (
    count: number,
    label: string,
    accentColor: string,
    iconName: keyof typeof Ionicons.glyphMap
  ) => (
    <View style={[styles.summaryCard, { borderColor: accentColor }]}>
      <View pointerEvents="none" style={styles.summaryGradient}>
        {SUMMARY_GRADIENT_COLORS.map((color, index) => (
          <View
            key={`${color}-${index}`}
            style={[styles.summaryGradientStripe, { backgroundColor: color }]}
          />
        ))}
      </View>
      <View style={styles.summaryTop}>
        <Text style={styles.summaryCount}>{formatTwoDigits(count)}</Text>
        <View style={[styles.dot, { backgroundColor: accentColor }]} />
      </View>
      <View style={styles.summaryFooter}>
        <Text style={styles.summaryLabel}>{label}</Text>
        <Ionicons name={iconName} size={21} color={COLORS.navy} />
      </View>
      <View pointerEvents="none" style={styles.summaryStripes}>
        <View style={[styles.summaryStripe, { backgroundColor: accentColor }]} />
        <View
          style={[
            styles.summaryStripe,
            styles.summaryStripeMiddle,
            { backgroundColor: accentColor },
          ]}
        />
        <View style={[styles.summaryStripe, { backgroundColor: accentColor }]} />
      </View>
    </View>
  );

  const renderHeader = () => (
    <View>
      <View style={styles.titleRow}>
        <View style={styles.titleCol}>
          <Text style={styles.title}>Estaciones{'\n'}de Cómputo</Text>
          <Text style={styles.subtitle}>
            Selecciona una PC disponible para apartarla.
          </Text>
        </View>
        <View style={styles.badgeOrbit}>
          <View style={styles.badgeOrbitInner}>
            <View style={styles.circleBadge}>
              <Ionicons name="desktop" size={48} color="#FFFFFF" />
            </View>
          </View>
        </View>
      </View>

      <View style={styles.summaryRow}>
        {renderSummaryCard(
          counts.disponibles,
          'Disponibles',
          COLORS.green,
          'desktop-outline'
        )}
        {renderSummaryCard(
          counts.ocupadas,
          'Ocupadas',
          COLORS.red,
          'people-outline'
        )}
        {renderSummaryCard(
          counts.revision,
          'En revisión',
          COLORS.amber,
          'construct-outline'
        )}
      </View>

      <Pressable
        style={styles.labSelector}
        onPress={() => setLabModalVisible(true)}
      >
        <Ionicons name="flask" size={23} color={COLORS.navy} />
        <Text style={styles.labSelectorText}>
          LABORATORIO: {selectedLab === 'TODOS' ? 'Todos' : selectedLab}
        </Text>
        <Ionicons name="chevron-forward" size={21} color={COLORS.navy} />
      </Pressable>

      <View style={styles.filterTrack}>
        {STATUS_FILTERS.map((item) => {
          const active = statusFilter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setStatusFilter(item.key)}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Ionicons
                name={FILTER_ICONS[item.key]}
                size={17}
                color={active ? '#FFFFFF' : COLORS.navy}
              />
              <Text
                numberOfLines={1}
                style={[styles.filterText, active && styles.filterTextActive]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>
          {filteredComputers.length} estaciones ·{' '}
          {selectedLab === 'TODOS' ? 'Todos' : selectedLab}
        </Text>
        <Text style={styles.metaHint}>Desliza para explorar ↓</Text>
      </View>
    </View>
  );

  const renderComputerCard = ({ item }: { item: Computer }) => {
    const isAvailable = item.estatus === 'DISPONIBLE';
    const accentColor =
      item.estatus === 'DISPONIBLE'
        ? COLORS.green
        : item.estatus === 'OCUPADA'
          ? COLORS.red
          : COLORS.amber;

    return (
      <View style={[styles.pcCard, { borderLeftColor: accentColor }]}>
        <View pointerEvents="none" style={styles.pcCornerStripes}>
          <View style={styles.pcCornerStripe} />
          <View style={styles.pcCornerStripe} />
          <View style={styles.pcCornerStripe} />
        </View>
        <View style={styles.pcTop}>
          <View style={styles.pcIconBox}>
            <Ionicons
              name="desktop-outline"
              size={22}
              color={COLORS.textMuted}
            />
          </View>
          <View style={styles.pcInfo}>
            <Text style={styles.pcName}>{item.numeroInventario}</Text>
            <Text style={styles.pcSpecs}>{item.especificaciones}</Text>
            <Text style={styles.pcLab}>{item.laboratorio}</Text>
          </View>
        </View>

        <View style={styles.pcBottom}>
          <StatusBadge status={item.estatus} />
          <Pressable
            onPress={() => handleSelect(item)}
            disabled={!isAvailable}
            style={({ pressed }) => [
              styles.assignBtn,
              !isAvailable && styles.assignBtnDisabled,
              pressed && isAvailable && styles.assignBtnPressed,
            ]}
          >
            <View style={styles.assignBtnContent}>
              <Text
                style={[
                  styles.assignBtnText,
                  !isAvailable && styles.assignBtnTextDisabled,
                ]}
              >
                {isAvailable ? 'Asignar PC' : 'No disponible'}
              </Text>
              {isAvailable ? (
                <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
              ) : null}
            </View>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader />

      <ScreenBackground>
        {loading && computers.length === 0 ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.navy} />
            <Text style={styles.loadingText}>Cargando estaciones...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredComputers}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderComputerCard}
            ListHeaderComponent={renderHeader}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>
                  {error || 'No hay estaciones para mostrar'}
                </Text>
                <Pressable
                  style={styles.retryBtn}
                  onPress={() => loadComputers()}
                >
                  <Text style={styles.retryText}>Reintentar</Text>
                </Pressable>
              </View>
            }
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadComputers(true)}
                colors={[COLORS.navy]}
              />
            }
          />
        )}
      </ScreenBackground>

      <Modal
        visible={labModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLabModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setLabModalVisible(false)}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Seleccionar laboratorio</Text>
            {labOptions.map((lab) => {
              const active = selectedLab === lab;
              return (
                <Pressable
                  key={lab}
                  style={[styles.labOption, active && styles.labOptionActive]}
                  onPress={() => {
                    setSelectedLab(lab);
                    setLabModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.labOptionText,
                      active && styles.labOptionTextActive,
                    ]}
                  >
                    {lab === 'TODOS' ? 'Todos los laboratorios' : lab}
                  </Text>
                  {active ? (
                    <Ionicons name="checkmark" size={18} color={COLORS.navy} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F3F5F6',
  },
  listContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  titleCol: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.text,
    lineHeight: 39,
    includeFontPadding: false,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 6,
    includeFontPadding: false,
  },
  circleBadge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeOrbit: {
    width: 132,
    height: 132,
    borderRadius: 66,
    borderWidth: 2,
    borderColor: '#55BDE1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeOrbitInner: {
    width: 116,
    height: 116,
    borderRadius: 58,
    borderWidth: 3,
    borderColor: '#B9DDF0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  summaryCard: {
    flex: 1,
    minHeight: 76,
    backgroundColor: '#F1F6FC',
    borderWidth: 1,
    borderRadius: 18,
    padding: 11,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#315B8D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
  },
  summaryGradient: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'column',
  },
  summaryGradientStripe: {
    flex: 1,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryCount: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
    includeFontPadding: false,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  summaryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 3,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    includeFontPadding: false,
  },
  summaryStripes: {
    position: 'absolute',
    right: -9,
    bottom: -17,
    width: 56,
    height: 30,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
    opacity: 0.28,
    transform: [{ rotate: '-35deg' }],
  },
  summaryStripe: {
    width: 7,
    height: 52,
  },
  summaryStripeMiddle: {
    opacity: 0.68,
  },
  labSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    backgroundColor: 'rgba(241,246,255,0.96)',
    borderWidth: 1,
    borderColor: '#83B9E6',
    borderRadius: 26,
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginBottom: 14,
    elevation: 3,
    shadowColor: '#315B8D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
  },
  labSelectorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
    includeFontPadding: false,
  },
  filterTrack: {
    flexDirection: 'row',
    gap: 3,
    backgroundColor: 'rgba(248,251,255,0.96)',
    borderWidth: 1,
    borderColor: '#A8C6E3',
    borderRadius: 28,
    padding: 4,
    marginBottom: 14,
    elevation: 3,
    shadowColor: '#315B8D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  filterPill: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'transparent',
    borderRadius: 24,
    paddingHorizontal: 4,
    paddingVertical: 7,
  },
  filterPillActive: {
    backgroundColor: COLORS.navy,
    elevation: 3,
    shadowColor: COLORS.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 3,
  },
  filterText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    includeFontPadding: false,
  },
  filterTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  metaHint: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  pcCard: {
    position: 'relative',
    backgroundColor: 'rgba(249,252,255,0.97)',
    borderWidth: 1,
    borderColor: '#C8D9EB',
    borderLeftWidth: 5,
    borderRadius: 20,
    padding: 15,
    marginBottom: 14,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#315B8D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.17,
    shadowRadius: 6,
  },
  pcCornerStripes: {
    position: 'absolute',
    top: -13,
    right: -10,
    width: 58,
    height: 34,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
    opacity: 0.55,
    transform: [{ rotate: '45deg' }],
  },
  pcCornerStripe: {
    width: 6,
    height: 48,
    backgroundColor: '#2FA8D2',
  },
  pcTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  pcIconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#DFECFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#C5DDF8',
  },
  pcInfo: {
    flex: 1,
  },
  pcName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  pcSpecs: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  pcLab: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  pcBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  assignBtn: {
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: COLORS.navy,
    borderRadius: 24,
    paddingHorizontal: 17,
    paddingVertical: 10,
    elevation: 3,
    shadowColor: COLORS.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  assignBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  assignBtnPressed: {
    backgroundColor: '#174496',
  },
  assignBtnDisabled: {
    backgroundColor: '#E4EEFC',
    elevation: 0,
    shadowOpacity: 0,
  },
  assignBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    includeFontPadding: false,
  },
  assignBtnTextDisabled: {
    color: '#7B8DA5',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  emptyTitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: COLORS.navy,
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
  },
  labOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  labOptionActive: {
    backgroundColor: COLORS.navyLight,
  },
  labOptionText: {
    fontSize: 14,
    color: COLORS.text,
  },
  labOptionTextActive: {
    fontWeight: '700',
    color: COLORS.navy,
  },
});

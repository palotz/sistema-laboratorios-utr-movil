import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../components/AppHeader';
import { FormInput } from '../components/FormInput';
import { ScalePressable as Pressable } from '../components/ScalePressable';
import { ScreenBackground } from '../components/ScreenBackground';
import {
  Assignment,
  Computer,
  ComputerStatus,
  Equipment,
  EquipmentType,
  ManagedUser,
  UserRole,
} from '../types';
import {
  createComputer,
  createEquipment,
  getEquipment,
  getAssignments,
  getComputers,
  releaseAssignment,
  updateComputer,
  updateEquipment,
} from '../services/labService';
import {
  getUsers,
  updateUserRole,
  updateUserStatus,
} from '../services/userService';
import { showAlert } from '../utils/alert';
import { normalizeLaboratoryName } from '../utils/laboratories';
import { COLORS } from '../utils/theme';

type AdminSection = 'computers' | 'equipment' | 'monitor';
type MonitorSection = 'assignments' | 'users';
type RoleFilter = 'TODOS' | UserRole;

interface AdminHubScreenProps {
  section: AdminSection;
}

const EQUIPMENT_TYPES: EquipmentType[] = ['Proyector', 'Switch', 'Cable HDMI'];
const COMPUTER_PERIPHERALS = ['Monitor', 'Teclado', 'Mouse', 'Regulador'];

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function getEndTime(assignment: Assignment) {
  if (!assignment.inicio || !assignment.horasUso) return 'Sesión activa';
  const end = new Date(
    new Date(assignment.inicio).getTime() +
      assignment.horasUso * 60 * 60 * 1000
  );
  if (Number.isNaN(end.getTime())) return 'Sesión activa';
  return `Fin ${end.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

export default function AdminHubScreen({ section }: AdminHubScreenProps) {
  const [monitorSection, setMonitorSection] =
    useState<MonitorSection>('assignments');
  const [computers, setComputers] = useState<Computer[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingRoles, setSavingRoles] = useState(false);
  const [releasingId, setReleasingId] = useState<number | null>(null);
  const [updatingUserStatusId, setUpdatingUserStatusId] = useState<number | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const [editingComputer, setEditingComputer] = useState<Computer | null>(null);
  const [computerEditForm, setComputerEditForm] = useState({
    numeroInventario: '',
    laboratorio: '',
    especificaciones: '',
    estatus: 'DISPONIBLE' as ComputerStatus,
    perifericosIncluidos: [] as string[],
  });
  const [editingEquipmentId, setEditingEquipmentId] = useState<number | null>(
    null
  );

  const [computerForm, setComputerForm] = useState({
    numeroInventario: '',
    laboratorio: 'AL01',
    marca: '',
    modelo: '',
    procesador: '',
    memoriaRam: '',
    almacenamiento: '',
    sistemaOperativo: '',
  });
  const [includedPeripherals, setIncludedPeripherals] = useState<string[]>([
    'Monitor',
    'Teclado',
    'Mouse',
  ]);
  const [equipmentType, setEquipmentType] =
    useState<EquipmentType>('Proyector');
  const [equipmentForm, setEquipmentForm] = useState({
    numeroSerie: '',
    laboratorio: 'AL01',
  });
  const [searchText, setSearchText] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('TODOS');
  const [pendingRoles, setPendingRoles] = useState<Record<number, UserRole>>({});
  const [rolePickerId, setRolePickerId] = useState<number | null>(null);
  const [labFilter, setLabFilter] = useState('TODOS');
  const [labPickerOpen, setLabPickerOpen] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [computerData, assignmentData, userData, equipmentData] =
        await Promise.all([
        getComputers(),
        getAssignments(),
        getUsers(),
        section === 'equipment' ? getEquipment() : Promise.resolve(null),
      ]);
      setComputers(computerData ?? []);
      setAssignments(assignmentData ?? []);
      setUsers(userData ?? []);
      if (section === 'equipment') {
        setEquipment(equipmentData ?? []);
      }
      setPendingRoles({});
    } catch (loadError) {
      setError(
        getErrorMessage(loadError, 'No se pudo cargar el panel administrativo.')
      );
    } finally {
      setLoading(false);
    }
  }, [section]);

  useFocusEffect(
    useCallback(() => {
      loadAdminData();
    }, [loadAdminData])
  );

  const activeAssignments = useMemo(
    () =>
      assignments.filter(
        (assignment) =>
          assignment.estatus === 'ASIGNADA' || assignment.estatus === 'ACTIVA'
      ),
    [assignments]
  );

  const labOptions = useMemo(
    () => [
      'TODOS',
      ...Array.from(
        new Set(
          computers
            .map((computer) => normalizeLaboratoryName(computer.laboratorio))
            .filter(Boolean)
        )
      ).sort(),
    ],
    [computers]
  );

  const visibleAssignments = useMemo(
    () =>
      labFilter === 'TODOS'
        ? activeAssignments
        : activeAssignments.filter(
            (assignment) =>
              normalizeLaboratoryName(assignment.laboratorio) === labFilter
          ),
    [activeAssignments, labFilter]
  );

  const visibleUsers = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return users.filter((user) => {
      const matchesQuery =
        !query ||
        [user.nombre, user.email, user.matricula]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(query));
      const currentRole = pendingRoles[user.id] ?? user.rol;
      return (
        matchesQuery && (roleFilter === 'TODOS' || currentRole === roleFilter)
      );
    });
  }, [pendingRoles, roleFilter, searchText, users]);

  const handleComputerChange = (
    field: keyof typeof computerForm,
    value: string
  ) => {
    setComputerForm((previous) => ({ ...previous, [field]: value }));
    if (error) setError(null);
  };

  const handleCreateComputer = async () => {
    const {
      numeroInventario,
      laboratorio,
      marca,
      modelo,
      procesador,
      memoriaRam,
      almacenamiento,
      sistemaOperativo,
    } = computerForm;
    if (
      !numeroInventario.trim() ||
      !laboratorio.trim() ||
      !procesador.trim() ||
      !memoriaRam.trim() ||
      !almacenamiento.trim()
    ) {
      setError('Completa los campos obligatorios antes de registrar.');
      return;
    }

    const especificaciones = [
      [marca.trim(), modelo.trim()].filter(Boolean).join(' '),
      procesador.trim(),
      `${memoriaRam.trim()} RAM`,
      almacenamiento.trim(),
      sistemaOperativo.trim(),
    ]
      .filter(Boolean)
      .join(' · ');

    setSubmitting(true);
    setError(null);
    try {
      await createComputer({
        numeroInventario: numeroInventario.trim(),
        laboratorio: laboratorio.trim(),
        especificaciones,
        perifericosIncluidos: includedPeripherals,
      });
      setComputerForm({
        numeroInventario: '',
        laboratorio: 'AL01',
        marca: '',
        modelo: '',
        procesador: '',
        memoriaRam: '',
        almacenamiento: '',
        sistemaOperativo: '',
      });
      setIncludedPeripherals(['Monitor', 'Teclado', 'Mouse']);
      showAlert('Equipo registrado', 'La computadora se agregó al inventario.');
      await loadAdminData();
    } catch (submitError) {
      setError(
        getErrorMessage(submitError, 'No se pudo registrar la computadora.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToTop = () => {
    requestAnimationFrame(() =>
      scrollViewRef.current?.scrollTo({ y: 0, animated: true })
    );
  };

  const handleStartEditingComputer = (computer: Computer) => {
    setEditingComputer(computer);
    setComputerEditForm({
      numeroInventario: computer.numeroInventario,
      laboratorio: computer.laboratorio,
      especificaciones: computer.especificaciones,
      estatus:
        computer.estatus === 'MANTENIMIENTO'
          ? 'MANTENIMIENTO'
          : 'DISPONIBLE',
      perifericosIncluidos: computer.perifericosIncluidos ?? [],
    });
    setError(null);
    scrollToTop();
  };

  const handleSaveComputer = async () => {
    if (!editingComputer) return;
    if (
      !computerEditForm.numeroInventario.trim() ||
      !computerEditForm.laboratorio.trim() ||
      !computerEditForm.especificaciones.trim()
    ) {
      setError('Completa los campos obligatorios antes de guardar.');
      return;
    }

    const payload = {
      numeroInventario: computerEditForm.numeroInventario.trim(),
      laboratorio: computerEditForm.laboratorio.trim(),
      especificaciones: computerEditForm.especificaciones.trim(),
      perifericosIncluidos: computerEditForm.perifericosIncluidos,
      ...(editingComputer.estatus !== 'OCUPADA'
        ? { estatus: computerEditForm.estatus }
        : {}),
    };

    setSubmitting(true);
    setError(null);
    try {
      await updateComputer(editingComputer.id, payload);
      setComputers((current) =>
        current.map((item) =>
          item.id === editingComputer.id ? { ...item, ...payload } : item
        )
      );
      setEditingComputer(null);
      showAlert('Computadora actualizada', 'Los cambios se guardaron.');
      await loadAdminData();
    } catch (updateError) {
      setError(
        getErrorMessage(updateError, 'No se pudo actualizar la computadora.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEditingEquipment = (item: Equipment) => {
    setEditingEquipmentId(item.id);
    setEquipmentType(item.tipo);
    setEquipmentForm({
      numeroSerie: item.numeroSerie,
      laboratorio: item.laboratorio,
    });
    setError(null);
    scrollToTop();
  };

  const handleSaveEquipment = async () => {
    if (!equipmentForm.numeroSerie.trim() || !equipmentForm.laboratorio.trim()) {
      setError('Ingresa el número de serie y el laboratorio.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        tipo: equipmentType,
        numeroSerie: equipmentForm.numeroSerie.trim(),
        laboratorio: equipmentForm.laboratorio.trim(),
      };
      if (editingEquipmentId !== null) {
        await updateEquipment(editingEquipmentId, payload);
        setEquipment((current) =>
          current.map((item) =>
            item.id === editingEquipmentId ? { ...item, ...payload } : item
          )
        );
        setEditingEquipmentId(null);
        showAlert('Periférico actualizado', 'Los cambios se guardaron.');
      } else {
        await createEquipment(payload);
        showAlert('Periférico registrado', 'El equipo se agregó al inventario.');
      }
      setEquipmentForm({ numeroSerie: '', laboratorio: 'AL01' });
      await loadAdminData();
    } catch (submitError) {
      setError(
        getErrorMessage(submitError, 'No se pudo registrar el periférico.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleForceRelease = (assignment: Assignment) => {
    showAlert(
      `¿Liberar ${assignment.pc}?`,
      `La sesión de ${assignment.usuario} terminará inmediatamente. Esta acción quedará registrada.`,
      [
        {
          text: 'Confirmar liberación',
          style: 'destructive',
          onPress: () => void performForceRelease(assignment),
        },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  const performForceRelease = async (assignment: Assignment) => {
    setReleasingId(assignment.assignmentId);
    setError(null);
    try {
      await releaseAssignment(assignment.assignmentId, {
        reporteFalla: false,
        descripcionFalla: '',
      });
      setAssignments((current) =>
        current.filter(
          (item) => item.assignmentId !== assignment.assignmentId
        )
      );
      showAlert('Equipo liberado', `${assignment.pc} quedó disponible.`);
    } catch (releaseError) {
      const message = getErrorMessage(
        releaseError,
        'No se pudo liberar la computadora.'
      );
      setError(message);
      showAlert('No se pudo liberar', message);
    } finally {
      setReleasingId(null);
    }
  };

  const handleSaveRoles = async () => {
    const changedUsers = users.filter(
      (user) => pendingRoles[user.id] && pendingRoles[user.id] !== user.rol
    );
    if (changedUsers.length === 0) {
      showAlert('Sin cambios', 'No hay roles pendientes por guardar.');
      return;
    }

    setSavingRoles(true);
    setError(null);
    try {
      for (const user of changedUsers) {
        const response = await updateUserRole(
          user.id,
          pendingRoles[user.id] ?? user.rol
        );
        if (!response) {
          throw new Error('El servidor no devolvió el usuario actualizado.');
        }
        setUsers((current) =>
          current.map((item) =>
            item.id === user.id ? response.user : item
          )
        );
        setPendingRoles((current) => {
          const next = { ...current };
          delete next[user.id];
          return next;
        });
      }
      showAlert('Cambios guardados', 'Los roles se actualizaron correctamente.');
    } catch (roleError) {
      setError(getErrorMessage(roleError, 'No se pudieron guardar los roles.'));
    } finally {
      setSavingRoles(false);
    }
  };

  const handleUserStatusChange = (user: ManagedUser) => {
    const activate = !user.activo;
    const action = activate ? 'Reactivar cuenta' : 'Dar de baja';
    showAlert(
      `¿${action} de ${user.nombre}?`,
      activate
        ? 'El usuario volverá a poder iniciar sesión.'
        : 'El usuario ya no podrá iniciar sesión.',
      [
        {
          text: action,
          style: activate ? 'default' : 'destructive',
          onPress: () => void performUserStatusChange(user, activate),
        },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  const performUserStatusChange = async (
    user: ManagedUser,
    activo: boolean
  ) => {
    setUpdatingUserStatusId(user.id);
    setError(null);
    try {
      const response = await updateUserStatus(user.id, activo);
      if (!response?.user || response.user.activo !== activo) {
        throw new Error(
          activo
            ? 'El servidor no confirmó la reactivación de la cuenta.'
            : 'El servidor no confirmó la baja del usuario.'
        );
      }
      setUsers((current) =>
        current.map((item) =>
          item.id === user.id ? response.user : item
        )
      );
      showAlert(
        activo ? 'Cuenta reactivada' : 'Usuario dado de baja',
        activo
          ? `${user.nombre} ya puede iniciar sesión.`
          : `${user.nombre} ya está inactivo.`
      );
    } catch (deactivationError) {
      const message = getErrorMessage(
        deactivationError,
        activo
          ? 'No se pudo reactivar la cuenta.'
          : 'No se pudo dar de baja al usuario.'
      );
      setError(message);
      showAlert(
        activo ? 'No se pudo reactivar' : 'No se pudo dar de baja',
        message
      );
    } finally {
      setUpdatingUserStatusId(null);
    }
  };

  const renderComputerForm = () => (
    <>
      <Text style={styles.sectionLead}>Cada equipo, bien registrado.</Text>
      <Text style={styles.helpText}>
        Verifica el inventario y la ubicación antes de guardar. * Campos obligatorios.
      </Text>

      <View style={styles.formCard}>
        <Text style={styles.formCardTitle}>01 / Identificación del equipo</Text>
        <FormInput
          label="Número de inventario *"
          placeholder="UTR-PC-13"
          value={computerForm.numeroInventario}
          onChangeText={(value) =>
            handleComputerChange('numeroInventario', value)
          }
          autoCapitalize="characters"
          style={styles.adminInput}
        />
        <FormInput
          label="Laboratorio *"
          placeholder="AL01"
          value={computerForm.laboratorio}
          onChangeText={(value) => handleComputerChange('laboratorio', value)}
          style={styles.adminInput}
        />
        <FormInput
          label="Marca"
          placeholder="Dell"
          value={computerForm.marca}
          onChangeText={(value) => handleComputerChange('marca', value)}
          style={styles.adminInput}
        />
        <FormInput
          label="Modelo"
          placeholder="OptiPlex 7010"
          value={computerForm.modelo}
          onChangeText={(value) => handleComputerChange('modelo', value)}
          style={styles.adminInput}
        />
      </View>

      <View style={styles.formCard}>
        <Text style={styles.formCardTitle}>02 / Especificaciones técnicas</Text>
        <FormInput
          label="Procesador *"
          placeholder="Intel Core i7 · 12.ª generación"
          value={computerForm.procesador}
          onChangeText={(value) => handleComputerChange('procesador', value)}
          style={styles.adminInput}
        />
        <FormInput
          label="Memoria RAM *"
          placeholder="16 GB"
          value={computerForm.memoriaRam}
          onChangeText={(value) => handleComputerChange('memoriaRam', value)}
          style={styles.adminInput}
        />
        <FormInput
          label="Almacenamiento *"
          placeholder="SSD 512 GB"
          value={computerForm.almacenamiento}
          onChangeText={(value) =>
            handleComputerChange('almacenamiento', value)
          }
          style={styles.adminInput}
        />
        <FormInput
          label="Sistema operativo"
          placeholder="Windows 11 Pro"
          value={computerForm.sistemaOperativo}
          onChangeText={(value) =>
            handleComputerChange('sistemaOperativo', value)
          }
          style={styles.adminInput}
        />
      </View>

      <View style={styles.formCard}>
        <Text style={styles.formCardTitle}>03 / Periféricos incluidos</Text>
        {COMPUTER_PERIPHERALS.map((peripheral) => {
          const selected = includedPeripherals.includes(peripheral);
          return (
            <Pressable
              key={peripheral}
              style={styles.peripheralRow}
              onPress={() =>
                setIncludedPeripherals((current) =>
                  selected
                    ? current.filter((item) => item !== peripheral)
                    : [...current, peripheral]
                )
              }
            >
              <Ionicons
                name={selected ? 'checkmark' : 'add'}
                size={20}
                color={selected ? COLORS.textMuted : '#A0AEC0'}
              />
              <Text style={styles.peripheralText}>{peripheral}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.primaryButton,
          submitting && styles.disabledButton,
          pressed && !submitting && styles.pressed,
        ]}
        onPress={handleCreateComputer}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryButtonText}>Registrar computadora</Text>
        )}
      </Pressable>
      <Pressable
        style={styles.secondaryButton}
        onPress={() => {
          setComputerForm({
            numeroInventario: '',
            laboratorio: 'AL01',
            marca: '',
            modelo: '',
            procesador: '',
            memoriaRam: '',
            almacenamiento: '',
            sistemaOperativo: '',
          });
          setIncludedPeripherals(['Monitor', 'Teclado', 'Mouse']);
          setError(null);
        }}
        disabled={submitting}
      >
        <Text style={styles.secondaryButtonText}>Limpiar formulario</Text>
      </Pressable>
    </>
  );

  const renderComputerEditor = () => {
    if (!editingComputer) return null;

    return (
      <>
        <Text style={styles.sectionLead}>Editar computadora</Text>
        <View style={styles.formCard}>
          <FormInput
            label="Número de inventario *"
            value={computerEditForm.numeroInventario}
            onChangeText={(numeroInventario) =>
              setComputerEditForm((current) => ({ ...current, numeroInventario }))
            }
            autoCapitalize="characters"
            style={styles.adminInput}
          />
          <FormInput
            label="Laboratorio *"
            value={computerEditForm.laboratorio}
            onChangeText={(laboratorio) =>
              setComputerEditForm((current) => ({ ...current, laboratorio }))
            }
            style={styles.adminInput}
          />
          <FormInput
            label="Especificaciones *"
            value={computerEditForm.especificaciones}
            onChangeText={(especificaciones) =>
              setComputerEditForm((current) => ({ ...current, especificaciones }))
            }
            multiline
            style={styles.adminInput}
          />
          {editingComputer.estatus === 'OCUPADA' ? (
            <Text style={styles.helpText}>
              Esta PC está ocupada. Libera la asignación desde Monitor para cambiar su estado.
            </Text>
          ) : (
            <>
              <Text style={styles.formCardTitle}>Estado</Text>
              <View style={styles.equipmentTypes}>
                {(['DISPONIBLE', 'MANTENIMIENTO'] as const).map((status) => {
                  const active = computerEditForm.estatus === status;
                  return (
                    <Pressable
                      key={status}
                      style={[
                        styles.equipmentType,
                        active && styles.equipmentTypeActive,
                      ]}
                      onPress={() =>
                        setComputerEditForm((current) => ({
                          ...current,
                          estatus: status,
                        }))
                      }
                    >
                      <Text
                        style={[
                          styles.equipmentTypeText,
                          active && styles.equipmentTypeTextActive,
                        ]}
                      >
                        {status === 'DISPONIBLE' ? 'Disponible' : 'Mantenimiento'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
          <Text style={styles.formCardTitle}>Periféricos incluidos</Text>
          {COMPUTER_PERIPHERALS.map((peripheral) => {
            const selected =
              computerEditForm.perifericosIncluidos.includes(peripheral);
            return (
              <Pressable
                key={peripheral}
                style={styles.peripheralRow}
                onPress={() =>
                  setComputerEditForm((current) => ({
                    ...current,
                    perifericosIncluidos: selected
                      ? current.perifericosIncluidos.filter(
                          (item) => item !== peripheral
                        )
                      : [...current.perifericosIncluidos, peripheral],
                  }))
                }
              >
                <Ionicons
                  name={selected ? 'checkmark' : 'add'}
                  size={20}
                  color={selected ? COLORS.textMuted : '#A0AEC0'}
                />
                <Text style={styles.peripheralText}>{peripheral}</Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            submitting && styles.disabledButton,
            pressed && !submitting && styles.pressed,
          ]}
          onPress={handleSaveComputer}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Guardar cambios</Text>
          )}
        </Pressable>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => setEditingComputer(null)}
          disabled={submitting}
        >
          <Text style={styles.secondaryButtonText}>Cancelar edición</Text>
        </Pressable>
      </>
    );
  };

  const renderComputerInventory = () => (
    <View style={styles.inventorySection}>
      <Text style={styles.inventoryTitle}>Computadoras registradas</Text>
      {computers.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No hay computadoras registradas.</Text>
        </View>
      ) : (
        computers.map((computer) => (
          <View key={computer.id} style={styles.inventoryCard}>
            <View style={styles.inventoryDetails}>
              <Text style={styles.inventoryPrimary}>
                {computer.numeroInventario}
              </Text>
              <Text style={styles.inventoryMeta}>
                {computer.laboratorio} · {computer.estatus}
              </Text>
              <Text style={styles.inventoryMeta}>
                {computer.especificaciones}
              </Text>
            </View>
            <Pressable
              style={styles.editItemButton}
              onPress={() => handleStartEditingComputer(computer)}
              disabled={submitting}
            >
              <Text style={styles.editItemButtonText}>Editar</Text>
            </Pressable>
          </View>
        ))
      )}
    </View>
  );

  const renderEquipmentForm = () => (
    <>
      <Text style={styles.sectionLead}>
        {editingEquipmentId === null
          ? 'El detalle también cuenta.'
          : 'Editar periférico'}
      </Text>
      <Text style={styles.helpText}>
        {editingEquipmentId === null
          ? 'Registra cada artículo por separado, con un número de serie único.'
          : 'Actualiza el tipo, número de serie o ubicación del artículo.'}
      </Text>

      <View style={styles.formCard}>
        <Text style={styles.formCardTitle}>Tipo de equipo periférico</Text>
        <View style={styles.equipmentTypes}>
          {EQUIPMENT_TYPES.map((type) => {
            const active = equipmentType === type;
            return (
              <Pressable
                key={type}
                style={[
                  styles.equipmentType,
                  active && styles.equipmentTypeActive,
                ]}
                onPress={() => setEquipmentType(type)}
              >
                <Text
                  style={[
                    styles.equipmentTypeText,
                    active && styles.equipmentTypeTextActive,
                  ]}
                >
                  {type}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.formCardTitle}>Identificación y ubicación</Text>
        <FormInput
          label="Número de serie *"
          placeholder="X8R4-2026-0091"
          value={equipmentForm.numeroSerie}
          onChangeText={(value) =>
            setEquipmentForm((current) => ({ ...current, numeroSerie: value }))
          }
          autoCapitalize="characters"
          style={styles.adminInput}
        />
        <FormInput
          label="Laboratorio / Ubicación *"
          placeholder="AL01"
          value={equipmentForm.laboratorio}
          onChangeText={(value) =>
            setEquipmentForm((current) => ({ ...current, laboratorio: value }))
          }
          style={styles.adminInput}
        />
        <Text style={styles.inventoryNoteTitle}>Inventario independiente</Text>
        <Text style={styles.helpText}>
          Proyectores, switches y cables HDMI se registran como equipo periférico.
        </Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.primaryButton,
          submitting && styles.disabledButton,
          pressed && !submitting && styles.pressed,
        ]}
        onPress={handleSaveEquipment}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryButtonText}>
            {editingEquipmentId === null ? 'Registrar periférico' : 'Guardar cambios'}
          </Text>
        )}
      </Pressable>
      <Pressable
        style={styles.secondaryButton}
        onPress={() => {
          setEditingEquipmentId(null);
          setEquipmentForm({ numeroSerie: '', laboratorio: 'AL01' });
          setError(null);
        }}
        disabled={submitting}
      >
        <Text style={styles.secondaryButtonText}>
          {editingEquipmentId === null ? 'Limpiar formulario' : 'Cancelar edición'}
        </Text>
      </Pressable>
    </>
  );

  const renderEquipmentInventory = () => (
    <View style={styles.inventorySection}>
      <Text style={styles.inventoryTitle}>Periféricos registrados</Text>
      {equipment.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No hay periféricos registrados.</Text>
        </View>
      ) : (
        equipment.map((item) => (
          <View key={item.id} style={styles.inventoryCard}>
            <View style={styles.inventoryDetails}>
              <Text style={styles.inventoryPrimary}>{item.tipo}</Text>
              <Text style={styles.inventoryMeta}>
                {item.numeroSerie} · {item.laboratorio}
              </Text>
              <Text style={styles.inventoryMeta}>{item.estatus}</Text>
            </View>
            <Pressable
              style={styles.editItemButton}
              onPress={() => handleStartEditingEquipment(item)}
              disabled={submitting}
            >
              <Text style={styles.editItemButtonText}>Editar</Text>
            </Pressable>
          </View>
        ))
      )}
    </View>
  );

  const renderMonitorTabs = () => (
    <View style={styles.monitorTabs}>
      {[
        { key: 'assignments' as const, label: 'Asignaciones' },
        { key: 'users' as const, label: 'Usuarios y roles' },
      ].map((item) => {
        const active = monitorSection === item.key;
        return (
          <Pressable
            key={item.key}
            style={[styles.monitorTab, active && styles.monitorTabActive]}
            onPress={() => setMonitorSection(item.key)}
          >
            <Text
              style={[
                styles.monitorTabText,
                active && styles.monitorTabTextActive,
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  const renderAssignments = () => {
    const soonCount = visibleAssignments.filter(
      (assignment) => (assignment.horasUso ?? 0) <= 1
    ).length;
    const labCount = new Set(
      visibleAssignments.map((assignment) => assignment.laboratorio)
    ).size;

    return (
      <>
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {String(visibleAssignments.length).padStart(2, '0')}
            </Text>
            <Text style={styles.statLabel}>Ocupadas</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {String(soonCount).padStart(2, '0')}
            </Text>
            <Text style={styles.statLabel}>Por finalizar</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>00</Text>
            <Text style={styles.statLabel}>Fallas</Text>
          </View>
        </View>

        <Text style={styles.liveLabel}>
          <Text style={styles.liveDot}>● </Text>
          En tiempo real · {labCount} laboratorios
        </Text>

        <Pressable
          style={styles.labFilter}
          onPress={() => setLabPickerOpen((open) => !open)}
        >
          <Text style={styles.labFilterText}>
            {labFilter === 'TODOS' ? 'Todos los laboratorios' : labFilter}
          </Text>
          <Ionicons
            name={labPickerOpen ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={COLORS.textMuted}
          />
        </Pressable>
        {labPickerOpen ? (
          <View style={styles.labOptions}>
            {labOptions.map((lab) => (
              <Pressable
                key={lab}
                style={styles.labOption}
                onPress={() => {
                  setLabFilter(lab);
                  setLabPickerOpen(false);
                }}
              >
                <Text style={styles.labOptionText}>
                  {lab === 'TODOS' ? 'Todos los laboratorios' : lab}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <Text style={styles.listTitle}>PCs ocupadas</Text>
        {visibleAssignments.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No hay asignaciones activas.</Text>
          </View>
        ) : (
          visibleAssignments.map((assignment) => (
            <View key={assignment.assignmentId} style={styles.assignmentCard}>
              <View style={styles.assignmentTop}>
                <Text style={styles.assignmentPc}>{assignment.pc}</Text>
                <Text style={styles.occupiedLabel}>OCUPADA</Text>
              </View>
              <Text style={styles.assignmentLab}>
                Laboratorio {assignment.laboratorio}
              </Text>
              <Text style={styles.assignmentUser}>{assignment.usuario}</Text>
              <Text style={styles.assignmentMeta}>
                {assignment.materia || 'Sesión de laboratorio'}
              </Text>
              <Text style={styles.assignmentEnd}>
                {getEndTime(assignment)}
                {assignment.horasUso ? ` · ${assignment.horasUso} h` : ''}
              </Text>
              <Pressable
                style={({ pressed }) => [
                  styles.dangerButton,
                  releasingId === assignment.assignmentId &&
                    styles.disabledButton,
                  pressed && styles.pressed,
                ]}
                onPress={() => handleForceRelease(assignment)}
                disabled={releasingId !== null}
              >
                {releasingId === assignment.assignmentId ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>Liberación forzada</Text>
                )}
              </Pressable>
            </View>
          ))
        )}
      </>
    );
  };

  const renderUsers = () => (
    <>
      <Text style={styles.sectionLead}>El permiso justo, a cada quien.</Text>
      <Text style={styles.userCount}>
        {users.length} usuarios · {users.filter((user) => user.rol === 'USER').length}{' '}
        USER · {users.filter((user) => user.rol === 'ADMIN').length} ADMIN
      </Text>
      <View style={styles.searchBox}>
        <Text style={styles.searchLabel}>Buscar usuarios</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Nombre, correo o matrícula"
          placeholderTextColor={COLORS.textMuted}
          value={searchText}
          onChangeText={setSearchText}
          autoCapitalize="none"
        />
      </View>
      <View style={styles.roleFilters}>
        {(['TODOS', 'USER', 'ADMIN'] as RoleFilter[]).map((role) => {
          const active = roleFilter === role;
          return (
            <Pressable
              key={role}
              style={[styles.roleFilter, active && styles.roleFilterActive]}
              onPress={() => setRoleFilter(role)}
            >
              <Text
                style={[
                  styles.roleFilterText,
                  active && styles.roleFilterTextActive,
                ]}
              >
                {role === 'TODOS' ? 'Todos' : role}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {visibleUsers.map((user) => {
        const selectedRole = pendingRoles[user.id] ?? user.rol;
        const pickerOpen = rolePickerId === user.id;
        return (
          <View key={user.id} style={styles.userCard}>
            <View style={styles.userHeading}>
              <Text style={styles.userName}>{user.nombre}</Text>
              <Text
                style={[
                  styles.userStatus,
                  !user.activo && styles.userStatusInactive,
                ]}
              >
                {user.activo ? 'Activo' : 'Inactivo'}
              </Text>
            </View>
            <Text style={styles.userMeta}>
              {user.email ?? 'Sin correo'}
              {user.matricula ? ` · ${user.matricula}` : ''}
            </Text>
            <Pressable
              style={styles.rolePicker}
              onPress={() =>
                setRolePickerId(pickerOpen ? null : user.id)
              }
            >
              <Text style={styles.rolePickerLabel}>Rol</Text>
              <Text style={styles.rolePickerValue}>
                {selectedRole} <Text style={styles.rolePickerChevron}>⌄</Text>
              </Text>
            </Pressable>
            {pickerOpen ? (
              <View style={styles.roleOptions}>
                {(['USER', 'ADMIN'] as UserRole[]).map((role) => (
                  <Pressable
                    key={role}
                    style={styles.roleOption}
                    onPress={() => {
                      setPendingRoles((current) => ({
                        ...current,
                        [user.id]: role,
                      }));
                      setRolePickerId(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.roleOptionText,
                        selectedRole === role && styles.roleOptionTextActive,
                      ]}
                    >
                      {role}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <Pressable
              style={({ pressed }) => [
                user.activo
                  ? styles.deactivateUserButton
                  : styles.activateUserButton,
                updatingUserStatusId !== null && styles.disabledButton,
                pressed &&
                  updatingUserStatusId === null &&
                  styles.pressed,
              ]}
              onPress={() => handleUserStatusChange(user)}
              disabled={updatingUserStatusId !== null}
            >
              {updatingUserStatusId === user.id ? (
                <ActivityIndicator
                  color={user.activo ? COLORS.dangerText : COLORS.greenText}
                />
              ) : (
                <Text
                  style={
                    user.activo
                      ? styles.deactivateUserButtonText
                      : styles.activateUserButtonText
                  }
                >
                  {user.activo ? 'Dar de baja' : 'Reactivar cuenta'}
                </Text>
              )}
            </Pressable>
          </View>
        );
      })}

      <Text style={styles.helpText}>
        Comprueba el nombre y la matrícula antes de cambiar un rol. Asigna solo el
        acceso necesario y guarda los cambios.
      </Text>
      <Pressable
        style={({ pressed }) => [
          styles.saveRolesButton,
          savingRoles && styles.disabledButton,
          pressed && !savingRoles && styles.pressed,
        ]}
        onPress={handleSaveRoles}
        disabled={savingRoles}
      >
        {savingRoles ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryButtonText}>Guardar cambios</Text>
        )}
      </Pressable>
    </>
  );

  const title =
    section === 'computers'
      ? 'Registrar computadora'
      : section === 'equipment'
        ? 'Registrar periférico'
        : monitorSection === 'users'
          ? 'Usuarios y roles'
          : 'Monitor de asignaciones';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader />
      <ScreenBackground>
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.pageTitle}>{title}</Text>
          <Text style={styles.eyebrow}>
            {section === 'computers'
              ? '01 / INVENTARIO · SOPORTE TI'
              : section === 'equipment'
                ? '02 / INVENTARIO · SOPORTE TI'
                : monitorSection === 'users'
                  ? '03 / ACCESOS · SOPORTE TI'
                  : '03 / SUPERVISIÓN · SOPORTE TI'}
          </Text>
          {section === 'monitor' ? renderMonitorTabs() : null}

          {loading ? (
            <View style={styles.loading}>
              <ActivityIndicator size="small" color={COLORS.navy} />
              <Text style={styles.loadingText}>Actualizando información...</Text>
            </View>
          ) : null}
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable onPress={loadAdminData}>
                <Text style={styles.retryText}>Reintentar</Text>
              </Pressable>
            </View>
          ) : null}

          {section === 'computers'
            ? (
              <>
                {editingComputer ? renderComputerEditor() : renderComputerForm()}
                {renderComputerInventory()}
              </>
            )
            : section === 'equipment'
              ? (
                <>
                  {renderEquipmentForm()}
                  {renderEquipmentInventory()}
                </>
              )
              : monitorSection === 'users'
                ? renderUsers()
                : renderAssignments()}

          <View style={styles.footer}>
            <Text style={styles.footerTitle}>UTR / SOPORTE TÉCNICO TI</Text>
            <Text style={styles.footerText}>Administración de laboratorios</Text>
          </View>
        </ScrollView>
      </ScreenBackground>
    </SafeAreaView>
  );
}

export function AdminComputersScreen() {
  return <AdminHubScreen section="computers" />;
}

export function AdminEquipmentScreen() {
  return <AdminHubScreen section="equipment" />;
}

export function AdminMonitorScreen() {
  return <AdminHubScreen section="monitor" />;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F3F5F8',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 30,
  },
  pageTitle: {
    color: COLORS.text,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '800',
    includeFontPadding: false,
  },
  eyebrow: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 14,
    marginBottom: 12,
    includeFontPadding: false,
  },
  sectionLead: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
    includeFontPadding: false,
  },
  helpText: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 20,
    includeFontPadding: false,
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 16,
  },
  formCardTitle: {
    color: COLORS.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
    marginBottom: 16,
    includeFontPadding: false,
  },
  adminInput: {
    borderColor: COLORS.border,
    borderRadius: 0,
    borderWidth: 1,
    height: 44,
    paddingVertical: 8,
    fontSize: 14,
    includeFontPadding: false,
  },
  peripheralRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  peripheralText: {
    color: COLORS.text,
    fontSize: 14,
    includeFontPadding: false,
  },
  equipmentTypes: {
    flexDirection: 'row',
    gap: 6,
  },
  equipmentType: {
    flex: 1,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 4,
  },
  equipmentTypeActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  equipmentTypeText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
  equipmentTypeTextActive: {
    color: '#FFFFFF',
  },
  inventoryNoteTitle: {
    color: COLORS.text,
    fontWeight: '700',
    fontSize: 14,
    marginTop: 10,
    marginBottom: 8,
    includeFontPadding: false,
  },
  primaryButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2864E8',
    borderRadius: 8,
    marginBottom: 12,
    paddingHorizontal: 14,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    includeFontPadding: false,
  },
  secondaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
  },
  secondaryButtonText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    includeFontPadding: false,
  },
  disabledButton: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.85,
  },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    color: COLORS.dangerText,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    includeFontPadding: false,
  },
  retryText: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '700',
    includeFontPadding: false,
  },
  monitorTabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  monitorTab: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  monitorTabActive: {
    backgroundColor: COLORS.navy,
  },
  monitorTabText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    includeFontPadding: false,
  },
  monitorTabTextActive: {
    color: '#FFFFFF',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
  },
  statValue: {
    color: COLORS.navy,
    fontSize: 22,
    fontWeight: '800',
    includeFontPadding: false,
  },
  statLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
    includeFontPadding: false,
  },
  liveLabel: {
    color: COLORS.greenText,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 16,
    includeFontPadding: false,
  },
  liveDot: {
    color: COLORS.greenText,
  },
  labFilter: {
    minHeight: 44,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  labFilterText: {
    color: COLORS.text,
    fontSize: 13,
    includeFontPadding: false,
  },
  labOptions: {
    backgroundColor: COLORS.surface,
    marginTop: -12,
    marginBottom: 16,
  },
  labOption: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  labOptionText: {
    color: COLORS.text,
    fontSize: 13,
    includeFontPadding: false,
  },
  listTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 14,
    includeFontPadding: false,
  },
  assignmentCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 16,
  },
  assignmentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  assignmentPc: {
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: '800',
    includeFontPadding: false,
  },
  occupiedLabel: {
    color: COLORS.red,
    fontSize: 11,
    fontWeight: '800',
    includeFontPadding: false,
  },
  assignmentLab: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginBottom: 10,
    includeFontPadding: false,
  },
  assignmentUser: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
    includeFontPadding: false,
  },
  assignmentMeta: {
    color: COLORS.text,
    fontSize: 14,
    marginBottom: 8,
    includeFontPadding: false,
  },
  assignmentEnd: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 12,
    includeFontPadding: false,
  },
  dangerButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.red,
    paddingHorizontal: 12,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 14,
    includeFontPadding: false,
  },
  userCount: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 18,
    includeFontPadding: false,
  },
  searchBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
    marginBottom: 14,
  },
  searchLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
    includeFontPadding: false,
  },
  searchInput: {
    color: COLORS.text,
    fontSize: 14,
    padding: 0,
    includeFontPadding: false,
  },
  roleFilters: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  roleFilter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  roleFilterActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  roleFilterText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    includeFontPadding: false,
  },
  roleFilterTextActive: {
    color: '#FFFFFF',
  },
  userCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 14,
  },
  inventorySection: {
    marginTop: 22,
  },
  inventoryTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
    includeFontPadding: false,
  },
  inventoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 10,
  },
  inventoryDetails: {
    flex: 1,
    paddingRight: 10,
  },
  inventoryPrimary: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
    includeFontPadding: false,
  },
  inventoryMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
    includeFontPadding: false,
  },
  editItemButton: {
    minHeight: 36,
    justifyContent: 'center',
    backgroundColor: COLORS.navyLight,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  editItemButtonText: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
    includeFontPadding: false,
  },
  userHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  userName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    includeFontPadding: false,
  },
  userStatus: {
    color: COLORS.greenText,
    fontSize: 12,
    fontWeight: '700',
    includeFontPadding: false,
  },
  userStatusInactive: {
    color: COLORS.red,
  },
  userMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginBottom: 10,
    includeFontPadding: false,
  },
  rolePicker: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
  },
  rolePickerLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
    includeFontPadding: false,
  },
  rolePickerValue: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '700',
    includeFontPadding: false,
  },
  rolePickerChevron: {
    fontSize: 12,
  },
  roleOptions: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: COLORS.border,
  },
  roleOption: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  roleOptionText: {
    color: COLORS.text,
    fontSize: 13,
    includeFontPadding: false,
  },
  roleOptionTextActive: {
    color: COLORS.navy,
    fontWeight: '700',
  },
  deactivateUserButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 8,
    marginTop: 10,
  },
  deactivateUserButtonText: {
    color: COLORS.dangerText,
    fontSize: 13,
    fontWeight: '700',
    includeFontPadding: false,
  },
  activateUserButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.greenSoft,
    borderRadius: 8,
    marginTop: 10,
  },
  activateUserButtonText: {
    color: COLORS.greenText,
    fontSize: 13,
    fontWeight: '700',
    includeFontPadding: false,
  },
  saveRolesButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2864E8',
    borderRadius: 8,
    marginTop: 6,
  },
  loading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  loadingText: {
    color: COLORS.textMuted,
    fontSize: 12,
    includeFontPadding: false,
  },
  footer: {
    marginTop: 24,
  },
  footerTitle: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
  footerText: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 4,
    includeFontPadding: false,
  },
});

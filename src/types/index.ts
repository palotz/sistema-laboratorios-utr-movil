export type UserRole = 'USER' | 'ADMIN';

export interface AuthUser {
  id: number;
  nombre: string;
  matricula?: string;
  email?: string;
  rol: UserRole;
}

export interface ManagedUser extends AuthUser {
  activo: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  nombre: string;
  matricula: string;
  email: string;
  password: string;
  rol: 'USER';
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export interface RegisterResponse {
  message: string;
  user: {
    id: number;
    matricula: string;
  };
}

export type ComputerStatus = 'DISPONIBLE' | 'OCUPADA' | 'MANTENIMIENTO';

export interface Computer {
  id: number;
  numeroInventario: string;
  laboratorio: string;
  especificaciones: string;
  estatus: ComputerStatus;
  perifericosIncluidos?: string[];
}

export type UpdateComputerPayload = Partial<
  Pick<
    Computer,
    | 'numeroInventario'
    | 'laboratorio'
    | 'especificaciones'
    | 'estatus'
    | 'perifericosIncluidos'
  >
>;

export interface Equipment {
  id: number;
  tipo: EquipmentType;
  numeroSerie: string;
  laboratorio: string;
  estatus: string;
}

export type UpdateEquipmentPayload = Partial<
  Pick<Equipment, 'tipo' | 'numeroSerie' | 'laboratorio'>
>;

export interface Assignment {
  assignmentId: number;
  pc: string;
  laboratorio: string;
  usuario: string;
  estatus: string;
  userId?: number;
  computerId?: number;
  materia?: string;
  horasUso?: number;
  inicio?: string;
  especificaciones?: string;
  perifericosIncluidos?: string[];
}

export interface CreateAssignmentPayload {
  computerId: number;
  userId: number;
  materia: string;
  horasUso: number;
}

export interface ReleaseAssignmentPayload {
  reporteFalla: boolean;
  descripcionFalla: string;
}

export interface CreateComputerPayload {
  numeroInventario: string;
  laboratorio: string;
  especificaciones: string;
  perifericosIncluidos: string[];
}

export type EquipmentType = 'Proyector' | 'Cable HDMI' | 'Switch';

export interface CreateEquipmentPayload {
  tipo: EquipmentType;
  numeroSerie: string;
  laboratorio: string;
}

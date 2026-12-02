import { apiFetch } from './api';
import {
  Assignment,
  Computer,
  ComputerStatus,
  CreateComputerPayload,
  CreateAssignmentPayload,
  CreateEquipmentPayload,
  Equipment,
  ReleaseAssignmentPayload,
  UpdateComputerPayload,
  UpdateEquipmentPayload,
} from '../types';

export function getComputers(laboratorio?: string, estatus?: ComputerStatus) {
  const params = new URLSearchParams();
  if (laboratorio) params.append('laboratorio', laboratorio);
  if (estatus) params.append('estatus', estatus);

  const query = params.toString();
  const endpoint = query ? `/api/labs/computers?${query}` : '/api/labs/computers';
  return apiFetch<Computer[]>(endpoint);
}

export function getAssignments() {
  return apiFetch<Assignment[]>('/api/labs/assignments');
}

export function createAssignment(payload: CreateAssignmentPayload) {
  return apiFetch<{ assignmentId: number; estatus: string; inicio: string }>(
    '/api/labs/assignments',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function createComputer(payload: CreateComputerPayload) {
  return apiFetch<Computer>('/api/labs/computers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateComputer(id: number, payload: UpdateComputerPayload) {
  return apiFetch<Computer>(`/api/labs/computers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function getEquipment() {
  return apiFetch<Equipment[]>('/api/labs/equipment');
}

export function createEquipment(payload: CreateEquipmentPayload) {
  return apiFetch<{ id: number; tipo: string; estatus: string }>(
    '/api/labs/equipment',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function updateEquipment(id: number, payload: UpdateEquipmentPayload) {
  return apiFetch<Equipment>(`/api/labs/equipment/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function releaseAssignment(id: number, payload: ReleaseAssignmentPayload) {
  return apiFetch<{ assignmentId: number; estatus: string; pcEstatus: string }>(
    `/api/labs/assignments/${id}/release`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
}

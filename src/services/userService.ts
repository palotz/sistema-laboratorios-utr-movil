import { apiFetch } from './api';
import { ManagedUser, UserRole } from '../types';

export function getUsers() {
  return apiFetch<ManagedUser[]>('/api/users');
}

export function updateUserRole(id: number, rol: UserRole) {
  return apiFetch<{ message: string; user: ManagedUser }>(
    `/api/users/${id}/role`,
    {
      method: 'PATCH',
      body: JSON.stringify({ rol }),
    }
  );
}

export function updateUserStatus(id: number, activo: boolean) {
  return apiFetch<{ message: string; user: ManagedUser }>(
    `/api/users/${id}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ activo }),
    }
  );
}

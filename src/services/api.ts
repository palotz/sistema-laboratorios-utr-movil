import { showAlert } from '../utils/alert';
import { deleteStorageItem, getStorageItem } from '../utils/storage';

export const TOKEN_KEY = 'user_jwt_token';
export const USER_KEY = 'user_session_data';

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://proyecto-idgs9-v1.onrender.com';
const APP_TOKEN = process.env.EXPO_PUBLIC_API_APP_TOKEN || '';

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

interface ApiFieldError {
  campo?: string;
  mensaje?: string;
}

async function parseErrorMessage(respuesta: Response): Promise<string | null> {
  try {
    const data = await respuesta.json();
    const fieldDetails = Array.isArray(data?.errors)
      ? (data.errors as ApiFieldError[])
          .map((item) => {
            if (!item?.mensaje) return null;
            return item.campo ? `${item.campo}: ${item.mensaje}` : item.mensaje;
          })
          .filter((msg): msg is string => Boolean(msg))
      : [];

    const baseMessage =
      typeof data?.message === 'string' && data.message.trim()
        ? data.message.trim()
        : typeof data?.error === 'string' && data.error.trim()
          ? data.error.trim()
          : null;

    if (fieldDetails.length > 0) {
      return baseMessage
        ? `${baseMessage}\n${fieldDetails.join('\n')}`
        : fieldDetails.join('\n');
    }
    return baseMessage;
  } catch {
    return null;
  }
}

export async function apiFetch<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T | null> {
  try {
    const userToken = await getStorageItem(TOKEN_KEY);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'x-api-token': APP_TOKEN,
      ...(options.headers as Record<string, string>),
    };

    if (userToken) {
      headers['Authorization'] = `Bearer ${userToken}`;
    }

    const respuesta = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!respuesta.ok) {
      const serverMessage = await parseErrorMessage(respuesta);

      if (respuesta.status === 401) {
        await deleteStorageItem(TOKEN_KEY);
        await deleteStorageItem(USER_KEY);
        onUnauthorized?.();
        throw new ApiError(
          serverMessage || 'Tu sesión ha expirado. Inicia sesión nuevamente.',
          401
        );
      }

      if (respuesta.status === 403) {
        const message = serverMessage || 'No tienes permiso para realizar esta acción.';
        showAlert('Acceso restringido', message);
        throw new ApiError(message, 403);
      }

      if (respuesta.status === 404) {
        throw new ApiError(
          serverMessage || 'No se encontró la información solicitada.',
          404
        );
      }

      if (respuesta.status >= 500) {
        throw new ApiError(
          serverMessage || 'Error interno del servidor.',
          respuesta.status
        );
      }

      throw new ApiError(
        serverMessage || 'Ocurrió un error en la solicitud.',
        respuesta.status
      );
    }

    if (respuesta.status === 204) {
      return null;
    }

    return (await respuesta.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    const isNetworkError =
      error instanceof TypeError ||
      (error instanceof Error &&
        (error.message === 'Failed to fetch' ||
          error.message.startsWith('NetworkError') ||
          error.message === 'Network request failed'));
    if (!isNetworkError && error instanceof Error) {
      throw error;
    }
    throw new Error(
      'No se pudo conectar con el servidor. Verifica tu conexión o la URL de la API.'
    );
  }
}

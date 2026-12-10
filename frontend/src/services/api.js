// Centralized API client configured exclusively via VITE_API_BASE_URL.

const RAW_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

export const CLIENT_HEADER_NAME = 'X-Portfolio-Client';
export const CLIENT_HEADER_VALUE = 'portfolio-hub';

export class ApiClientError extends Error {
  constructor(message, status = 0, code = 'UNKNOWN_ERROR') {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Send a JSON POST request to a stateless FastAPI inference endpoint.
 */
export async function postJson(path, payload, { signal } = {}) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        [CLIENT_HEADER_NAME]: CLIENT_HEADER_VALUE,
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiClientError('Die Anfrage wurde abgebrochen.', 0, 'ABORTED');
    }
    throw new ApiClientError(
      'Verbindung zum Backend fehlgeschlagen. Prüfe bitte, ob der FastAPI-Server läuft oder erreichbar ist.',
      0,
      'NETWORK_ERROR'
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const serverMessage =
      data?.error?.message ||
      'Die Anfrage konnte leider nicht verarbeitet werden. Bitte versuche es erneut.';
    const serverCode = data?.error?.code || `HTTP_${response.status}`;
    throw new ApiClientError(serverMessage, response.status, serverCode);
  }

  return data;
}

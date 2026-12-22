import AsyncStorage from '@react-native-async-storage/async-storage';

// Override this for a physical device, for example:
// EXPO_PUBLIC_API_URL=http://192.168.1.10:3000/api/app
const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://admin-g2um.onrender.com/api/app').replace(/\/$/, '');
const DEVICE_KEY = 'animal_names_device_id';

export async function getDeviceId(): Promise<string> {
  let id = await AsyncStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = `device-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    await AsyncStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  if (!response.ok) throw new Error(`API ${response.status}: ${path}`);
  return response.json() as Promise<T>;
}

export type AppBootstrap = Record<string, unknown>;
export type AppFeed = { animals?: unknown[]; [key: string]: unknown };
export type AppCategories = { categories: Array<Record<string, unknown>> };
export type AppSession = { user: { id: number; email: string } };

export const appApi = {
  session: (email: string) => request<AppSession>('/session', { method: 'POST', body: JSON.stringify({ email }) }),
  bootstrap: () => request<AppBootstrap>('/bootstrap'),
  feed: () => request<AppFeed>('/feed'),
  discover: () => request<unknown>('/discover'),
  categories: async () => { const data = await request<AppCategories | Array<Record<string, unknown>>>('/categories'); return Array.isArray(data) ? { categories: data } : { categories: data.categories || [] }; },
  animal: (slug: string) => request<unknown>(`/animals/${encodeURIComponent(slug)}`),
  event: async (type: string, animalId?: number) => request('/events', {
    method: 'POST',
    body: JSON.stringify({ type, animal_id: animalId, device_id: await getDeviceId() }),
  }),
  action: async (email: string, animalId: number, kind: 'like' | 'save', enabled: boolean) => request('/actions', {
    method: 'POST',
    body: JSON.stringify({ email, animalId, kind, enabled }),
  }),
};

export { API_BASE_URL };

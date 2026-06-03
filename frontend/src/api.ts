export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export type Room = {
  id: number;
  name: string;
  sort_order: number;
};

export type Category = {
  id: number;
  name: string;
  sort_order: number;
};

export type ItemImage = {
  id: number;
  file_path: string;
  original_filename: string | null;
  sort_order: number;
};

export type Item = {
  id: number;
  room_id: number;
  category_id: number;
  title: string;
  link_label: string | null;
  url: string | null;
  dimensions: string | null;
  price: number | null;
  quantity: number | null;
  total_price: number | null;
  is_selected: boolean;
  notes: string | null;
  room: Room;
  category: Category;
  images: ItemImage[];
  created_at: string;
  updated_at: string;
};

export type ItemPayload = {
  room_id: number;
  category_id: number;
  title: string;
  link_label?: string | null;
  url?: string | null;
  dimensions?: string | null;
  price?: number | null;
  quantity?: number | null;
  total_price?: number | null;
  is_selected?: boolean;
  notes?: string | null;
};

export type Suggestion = {
  id: number;
  url: string;
  title: string | null;
  notes: string | null;
  created_at: string;
};

export type Task = {
  id: number;
  text: string;
  is_done: boolean;
  created_at: string;
  updated_at: string;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: init?.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
    ...init
  });
  if (!response.ok) {
    const text = await response.text();
    let message = text || `HTTP ${response.status}`;
    try {
      const parsed = JSON.parse(text) as { detail?: string };
      message = parsed.detail ?? message;
    } catch {
      // Keep the original response text if it is not JSON.
    }
    throw new Error(message);
  }
  return response.json();
}

export const imageUrl = (image?: ItemImage) => (image ? `${API_URL}/uploads/${image.file_path}` : '');

export const api = {
  rooms: () => request<Room[]>('/rooms'),
  createRoom: (name: string) => request<Room>('/rooms', { method: 'POST', body: JSON.stringify({ name }) }),
  categories: () => request<Category[]>('/categories'),
  createCategory: (name: string) =>
    request<Category>('/categories', { method: 'POST', body: JSON.stringify({ name }) }),
  items: (params: Record<string, string | number | boolean | undefined> = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') search.set(key, String(value));
    });
    const suffix = search.toString() ? `?${search}` : '';
    return request<Item[]>(`/items${suffix}`);
  },
  item: (id: number) => request<Item>(`/items/${id}`),
  createItem: (payload: ItemPayload) =>
    request<Item>('/items', { method: 'POST', body: JSON.stringify(payload) }),
  updateItem: (id: number, payload: Partial<ItemPayload>) =>
    request<Item>(`/items/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteItem: (id: number) => request<{ ok: boolean }>(`/items/${id}`, { method: 'DELETE' }),
  uploadImage: (itemId: number, file: File) => {
    const body = new FormData();
    body.append('file', file);
    return request<Item>(`/items/${itemId}/images`, { method: 'POST', body });
  },
  importXlsx: () => request<{ items: number; images: number }>('/import/xlsx', { method: 'POST' }),
  uploadImportXlsx: (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return request<{ items: number; images: number }>('/import/xlsx-upload', { method: 'POST', body });
  },
  clearData: () =>
    request<{ items: number; images: number; rooms: number; categories: number }>('/data', { method: 'DELETE' }),
  exportUrl: (selectedOnly = false) => `${API_URL}/export/xlsx${selectedOnly ? '?selected_only=true' : ''}`,
  suggestions: () => request<Suggestion[]>('/suggestions'),
  createSuggestion: (payload: { url: string; title?: string | null; notes?: string | null }) =>
    request<Suggestion>('/suggestions', { method: 'POST', body: JSON.stringify(payload) }),
  deleteSuggestion: (id: number) => request<{ ok: boolean }>(`/suggestions/${id}`, { method: 'DELETE' }),
  tasks: () => request<Task[]>('/tasks'),
  createTask: (text: string) => request<Task>('/tasks', { method: 'POST', body: JSON.stringify({ text }) }),
  updateTask: (id: number, payload: { text?: string; is_done?: boolean }) =>
    request<Task>(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteTask: (id: number) => request<{ ok: boolean }>(`/tasks/${id}`, { method: 'DELETE' })
};

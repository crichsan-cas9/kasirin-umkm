import type { DagangkuDB } from '../types/pos';

type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: string };

async function request<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch('/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  const result = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !result.ok) {
    throw new Error(!result.ok ? result.error : `Permintaan gagal (${response.status})`);
  }
  return result.data;
}

export const dagangkuApi = {
  getData: () => request<DagangkuDB>('getData'),
  saveProduct: (product: unknown) => request<void>('saveProduct', { product }),
  deleteProduct: (id: string) => request<void>('deleteProduct', { id }),
  recordSale: (sale: unknown, order: unknown) => request<void>('recordSale', { sale, order }),
  updateOrderStatus: (orderId: string, status: string) =>
    request<void>('updateOrderStatus', { orderId, status }),
  addExpense: (expense: unknown) => request<void>('addExpense', { expense }),
  deleteExpense: (id: string) => request<void>('deleteExpense', { id }),
  restoreDatabase: (db: DagangkuDB) => request<void>('restoreDatabase', { db }),
};

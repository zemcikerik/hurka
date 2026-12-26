import { createContext } from 'svelte';

type ToastTone = 'success' | 'danger' | 'warning' | 'info';

interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  body: string | undefined;
}

const MAX_TOASTS = 5;
const TOAST_MS = 6000;
const ERROR_TOAST_MS = 12_000;

export class Notifications {
  toasts = $state.raw<ToastItem[]>([]);
  #nextId = 1;

  notify(tone: ToastTone, title: string, body?: string): void {
    const id = this.#nextId++;
    this.toasts = [...this.toasts.slice(1 - MAX_TOASTS), { id, tone, title, body }];
    window.setTimeout(() => this.dismiss(id), tone === 'danger' ? ERROR_TOAST_MS : TOAST_MS);
  }

  dismiss(id: number): void {
    this.toasts = this.toasts.filter((toast) => toast.id !== id);
  }
}

export const [getNotifications, setNotifications] = createContext<Notifications>();

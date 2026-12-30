export type MobileToastType = 'info' | 'success' | 'warning' | 'error';

export interface MobileToastItem {
  id: number;
  message: string;
  type: MobileToastType;
}

export interface MobileConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

type ToastListener = (item: MobileToastItem) => void;
type ConfirmListener = (req: MobileConfirmOptions & { resolve: (ok: boolean) => void }) => void;

const toastListeners = new Set<ToastListener>();
const confirmListeners = new Set<ConfirmListener>();
let toastSeq = 1;

export function subscribeMobileToast(fn: ToastListener): () => void {
  toastListeners.add(fn);
  return () => {
    toastListeners.delete(fn);
  };
}

export function subscribeMobileConfirm(fn: ConfirmListener): () => void {
  confirmListeners.add(fn);
  return () => {
    confirmListeners.delete(fn);
  };
}

export function showMobileToast(message: string, type: MobileToastType = 'info'): void {
  const item: MobileToastItem = {
    id: toastSeq++,
    message,
    type,
  };
  toastListeners.forEach((fn) => fn(item));
}

export function showMobileConfirm(options: MobileConfirmOptions | string): Promise<boolean> {
  const normalized: MobileConfirmOptions =
    typeof options === 'string' ? { message: options } : options;
  if (confirmListeners.size === 0) {
    return Promise.resolve(false);
  }
  return new Promise<boolean>((resolve) => {
    const first = confirmListeners.values().next().value;
    if (first) {
      first({ ...normalized, resolve });
    } else {
      resolve(false);
    }
  });
}

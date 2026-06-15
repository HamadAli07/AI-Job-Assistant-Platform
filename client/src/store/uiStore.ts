import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

type ModalName = 'proposal' | 'jobDetail' | 'confirmDelete' | 'stageNote' | 'confirm' | 'resumePreview' | null;

interface UiState {
  toasts: Toast[];
  activeModal: ModalName;
  modalProps: Record<string, unknown>;
  mobileMenuOpen: boolean;

  showToast: (message: string, type?: ToastType) => void;
  dismissToast: (id: string) => void;
  openModal: (name: NonNullable<ModalName>, props?: Record<string, unknown>) => void;
  closeModal: () => void;
  openMobileMenu: () => void;
  closeMobileMenu: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  toasts: [],
  activeModal: null,
  modalProps: {},
  mobileMenuOpen: false,

  showToast: (message, type = 'info') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    set((state) => ({ toasts: [...state.toasts, { id, message, type }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  openModal: (name, props = {}) => set({ activeModal: name, modalProps: props }),

  closeModal: () => set({ activeModal: null, modalProps: {} }),

  openMobileMenu:  () => set({ mobileMenuOpen: true }),
  closeMobileMenu: () => set({ mobileMenuOpen: false }),
}));

import { create } from 'zustand';

interface HowItWorksStore {
  isOpen: boolean;
  slideIndex: number;
  open: () => void;
  close: () => void;
  setSlide: (index: number) => void;
  nextSlide: () => void;
}

export const useHowItWorksModal = create<HowItWorksStore>((set) => ({
  isOpen: false,
  slideIndex: 0,
  open: () => set({ isOpen: true, slideIndex: 0 }),
  close: () => set({ isOpen: false }),
  setSlide: (index: number) => set({ slideIndex: index }),
  nextSlide: () => set((state) => ({ slideIndex: Math.min(state.slideIndex + 1, 4) })),
}));

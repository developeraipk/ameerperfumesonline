import { create } from "zustand";

interface UiState {
  isCartOpen: boolean;
  isWishlistOpen: boolean;
  isMobileMenuOpen: boolean;
  isSearchOpen: boolean;
  isAdminMobileSidebarOpen: boolean;
  isAdminSidebarCollapsed: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  openWishlist: () => void;
  closeWishlist: () => void;
  toggleWishlist: () => void;
  openMobileMenu: () => void;
  closeMobileMenu: () => void;
  toggleMobileMenu: () => void;
  openAdminMobileSidebar: () => void;
  closeAdminMobileSidebar: () => void;
  toggleAdminMobileSidebar: () => void;
  toggleAdminSidebarCollapsed: () => void;
  setSearchOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  isCartOpen: false,
  isWishlistOpen: false,
  isMobileMenuOpen: false,
  isSearchOpen: false,
  isAdminMobileSidebarOpen: false,
  isAdminSidebarCollapsed: false,
  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
  toggleCart: () => set((state) => ({ isCartOpen: !state.isCartOpen })),
  openWishlist: () => set({ isWishlistOpen: true }),
  closeWishlist: () => set({ isWishlistOpen: false }),
  toggleWishlist: () => set((state) => ({ isWishlistOpen: !state.isWishlistOpen })),
  openMobileMenu: () => set({ isMobileMenuOpen: true }),
  closeMobileMenu: () => set({ isMobileMenuOpen: false }),
  toggleMobileMenu: () => set((state) => ({ isMobileMenuOpen: !state.isMobileMenuOpen })),
  openAdminMobileSidebar: () => set({ isAdminMobileSidebarOpen: true }),
  closeAdminMobileSidebar: () => set({ isAdminMobileSidebarOpen: false }),
  toggleAdminMobileSidebar: () =>
    set((state) => ({ isAdminMobileSidebarOpen: !state.isAdminMobileSidebarOpen })),
  toggleAdminSidebarCollapsed: () =>
    set((state) => ({ isAdminSidebarCollapsed: !state.isAdminSidebarCollapsed })),
  setSearchOpen: (open) => set({ isSearchOpen: open }),
}));

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface WishlistItem {
  productId: string;
  name: string;
  slug: string;
  brand?: string;
  price: number;
  compareAtPrice?: number | null;
  image: string;
  variantId?: string;
  size?: string;
  sku?: string;
  maxStock?: number;
  addedAt: number;
}

interface WishlistStore {
  items: WishlistItem[];
  addItem: (item: WishlistItem) => void;
  removeItem: (productId: string) => void;
  toggleItem: (item: WishlistItem) => boolean; // returns true if added, false if removed
  isInWishlist: (productId: string) => boolean;
  clearWishlist: () => void;
  getTotalItems: () => number;
}

export const useWishlistStore = create<WishlistStore>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) => {
        set((state) => {
          if (state.items.some((i) => i.productId === item.productId)) {
            return state;
          }
          return { items: [item, ...state.items] };
        });
      },
      removeItem: (productId) => {
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        }));
      },
      toggleItem: (item) => {
        const state = get();
        const exists = state.items.some((i) => i.productId === item.productId);
        if (exists) {
          set({ items: state.items.filter((i) => i.productId !== item.productId) });
          return false;
        } else {
          set({ items: [item, ...state.items] });
          return true;
        }
      },
      isInWishlist: (productId) => {
        return get().items.some((i) => i.productId === productId);
      },
      clearWishlist: () => set({ items: [] }),
      getTotalItems: () => get().items.length,
    }),
    {
      name: "ameer_perfumes_wishlist",
      storage: createJSONStorage(() => localStorage),
    }
  )
);

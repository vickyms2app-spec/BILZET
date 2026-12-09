import { create } from "zustand";
import { storesApi } from "../api";

function getCachedActiveStore() {
  try {
    const id = localStorage.getItem("bilzet_active_store_id");
    const raw = localStorage.getItem("bilzet_active_store");
    if (!id || !raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && (parsed.id === id || parsed._id === id) ? parsed : null;
  } catch {
    return null;
  }
}

export const useStore = create((set, get) => ({
  stores: [],
  currentStore: getCachedActiveStore(),
  loading: false,
  switching: false,
  toast: null, // { message: string, type: 'info' | 'success' | 'error' }

  clearToast: () => set({ toast: null }),

  setActiveStore: (store) => {
    if (!store?.id) return;
    try {
      localStorage.setItem("bilzet_active_store_id", store.id);
      localStorage.setItem("bilzet_active_store", JSON.stringify(store));
    } catch (_) {}
    set((state) => {
      const exists = state.stores.some((s) => s.id === store.id);
      return {
        currentStore: store,
        stores: exists ? state.stores : [store, ...state.stores],
      };
    });
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("bilzet:store-changed", {
          detail: { storeId: store.id, businessId: store.id, store },
        })
      );
    }
  },

  resetStore: () =>
    set({
      stores: [],
      currentStore: null,
      loading: false,
      switching: false,
      toast: null,
    }),

  fetchStores: async () => {
    set({ loading: true });
    try {
      const res = await storesApi.list();
      const list = res?.stores || [];
      const cachedId = localStorage.getItem("bilzet_active_store_id");
      const currentId = res?.currentStoreId || cachedId;

      let active = list.find((s) => s.id === currentId) || res?.currentStore || list[0] || null;

      if (active) {
        localStorage.setItem("bilzet_active_store_id", active.id);
        localStorage.setItem("bilzet_active_store", JSON.stringify(active));
        if (cachedId !== active.id && typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("bilzet:store-changed", {
              detail: { storeId: active.id, store: active },
            })
          );
        }
      } else {
        // No valid store found — clear any stale cached store ID so it stops
        // being sent as x-business-id on every request and flooding backend logs.
        localStorage.removeItem("bilzet_active_store_id");
        localStorage.removeItem("bilzet_active_store");
      }

      set({
        stores: list,
        currentStore: active,
        loading: false,
      });
      return { stores: list, currentStore: active };
    } catch (err) {
      // Only clear cached store on explicit 403 forbidden; preserve during transient 401/boot races
      if (err?.response?.status === 403) {
        localStorage.removeItem("bilzet_active_store_id");
        localStorage.removeItem("bilzet_active_store");
        set({ stores: [], currentStore: null, loading: false });
      } else {
        set({ loading: false });
      }
    }
  },

  switchStore: async (storeId) => {
    const { stores, currentStore } = get();
    if (currentStore?.id === storeId) return;

    set({
      switching: true,
      toast: { message: "Switching store...", type: "info" },
    });

    try {
      const res = await storesApi.switch(storeId);
      const active = res?.activeStore || stores.find((s) => s.id === storeId);

      if (active) {
        localStorage.setItem("bilzet_active_store_id", active.id);
        localStorage.setItem("bilzet_active_store", JSON.stringify(active));
      }
      try {
        localStorage.removeItem("bilzet_invoice_settings");
      } catch (_) {}

      // Update tokens if returned
      if (res?.token) {
        localStorage.setItem("bilzet_access_token", res.token);
        localStorage.setItem("token", res.token);
      }

      const updatedStores = stores.map((s) => ({
        ...s,
        isCurrent: s.id === storeId,
      }));

      set({
        stores: updatedStores,
        currentStore: active,
        switching: false,
        toast: { message: "Store switched successfully.", type: "success" },
      });

      // Dispatch global store change event to trigger re-fetches
      window.dispatchEvent(
        new CustomEvent("bilzet:store-changed", { detail: { storeId, store: active } })
      );

      // Auto clear toast after 3 seconds
      setTimeout(() => {
        set((state) => (state.toast?.message === "Store switched successfully." ? { toast: null } : {}));
      }, 3000);

      return active;
    } catch (err) {
      set({
        switching: false,
        toast: { message: "Unable to switch store. Please try again.", type: "error" },
      });

      setTimeout(() => {
        set((state) => (state.toast?.type === "error" ? { toast: null } : {}));
      }, 3500);

      throw err;
    }
  },

  createStore: async (storeData) => {
    set({ switching: true });
    try {
      const res = await storesApi.create(storeData);
      const newStore = res?.store;

      if (res?.token) {
        localStorage.setItem("bilzet_access_token", res.token);
        localStorage.setItem("token", res.token);
      }

      if (newStore?.id) {
        get().setActiveStore(newStore);
      }

      const updated = await get().fetchStores();
      set({
        switching: false,
        toast: { message: `Store "${newStore?.name || 'Store'}" created successfully.`, type: "success" },
      });

      if (newStore?.id) {
        window.dispatchEvent(
          new CustomEvent("bilzet:store-changed", { detail: { storeId: newStore.id, store: newStore } })
        );
      }

      setTimeout(() => set({ toast: null }), 3000);
      return updated;
    } catch (err) {
      set({
        switching: false,
        toast: { message: err?.response?.data?.message || err?.message || "Unable to create store. Please try again.", type: "error" },
      });
      setTimeout(() => set({ toast: null }), 3500);
      throw err;
    }
  },
}));

export default useStore;

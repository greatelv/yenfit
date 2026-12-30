"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { FX_FALLBACK } from "@/lib/data";
import type { ExchangeRate } from "@/lib/schemas";
import {
  DEFAULT_SHARED_STATE,
  detectInAppBrowser,
  loadLocalState,
  saveLocalState,
  type YenFitSharedState,
} from "@/lib/share-state";

interface YenFitContextValue {
  fx: ExchangeRate;
  effectiveFx: ExchangeRate;
  state: YenFitSharedState;
  hydrated: boolean;
  inAppBrowser: "kakao" | "naver" | "instagram" | null;
  updateState: (
    updater:
      | Partial<YenFitSharedState>
      | ((prev: YenFitSharedState) => YenFitSharedState)
  ) => void;
  setBasketQty: (
    slug: string,
    qty: number,
    customJpTaxIncludedJpy?: number
  ) => void;
  updateBasketItemPrice: (slug: string, customJpTaxIncludedJpy?: number) => void;
  toggleChecklistItem: (id: string) => void;
  resetCustomRate: () => void;
  replaceFullState: (next: YenFitSharedState) => void;
}

// Client-only module store for zero-flicker hydration with useSyncExternalStore
let clientStateCache: YenFitSharedState | null = null;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribeStore(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getClientSnapshot(): YenFitSharedState {
  if (!clientStateCache) {
    clientStateCache = loadLocalState();
  }
  return clientStateCache;
}

function getServerSnapshot(): YenFitSharedState {
  return DEFAULT_SHARED_STATE;
}

function setStoreState(next: YenFitSharedState) {
  clientStateCache = next;
  saveLocalState(next);
  emitChange();
}

const emptySubscribe = () => () => {};
const getHydratedClient = () => true;
const getHydratedServer = () => false;
const getInAppServer = () => null;

const YenFitContext = createContext<YenFitContextValue | null>(null);

export function YenFitProvider({ children }: { children: React.ReactNode }) {
  const [fx, setFx] = useState<ExchangeRate>(FX_FALLBACK);

  const state = useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot
  );
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    getHydratedClient,
    getHydratedServer
  );
  const inAppBrowser = useSyncExternalStore(
    emptySubscribe,
    detectInAppBrowser,
    getInAppServer
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/fx/")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (
          !cancelled &&
          data &&
          typeof data.jpyToKrw === "number" &&
          data.jpyToKrw > 3 &&
          data.jpyToKrw < 30
        ) {
          setFx(data as ExchangeRate);
        }
      })
      .catch(() => {
        // Static fallback remains active
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const updateState = useCallback(
    (
      updater:
        | Partial<YenFitSharedState>
        | ((prev: YenFitSharedState) => YenFitSharedState)
    ) => {
      const prev = getClientSnapshot();
      const next =
        typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
      setStoreState(next);
    },
    []
  );

  const replaceFullState = useCallback((next: YenFitSharedState) => {
    setStoreState(next);
  }, []);

  const setBasketQty = useCallback(
    (slug: string, qty: number, customJpTaxIncludedJpy?: number) => {
      updateState((prev) => {
        const existing = prev.basket.find((b) => b.slug === slug);
        if (qty <= 0) {
          return {
            ...prev,
            basket: prev.basket.filter((b) => b.slug !== slug),
          };
        }
        if (existing) {
          return {
            ...prev,
            basket: prev.basket.map((b) =>
              b.slug === slug
                ? {
                    ...b,
                    qty,
                    customJpTaxIncludedJpy:
                      customJpTaxIncludedJpy ?? b.customJpTaxIncludedJpy,
                  }
                : b
            ),
          };
        }
        return {
          ...prev,
          basket: [...prev.basket, { slug, qty, customJpTaxIncludedJpy }],
        };
      });
    },
    [updateState]
  );

  const updateBasketItemPrice = useCallback(
    (slug: string, customJpTaxIncludedJpy?: number) => {
      updateState((prev) => {
        const existing = prev.basket.find((b) => b.slug === slug);
        if (existing) {
          return {
            ...prev,
            basket: prev.basket.map((b) =>
              b.slug === slug ? { ...b, customJpTaxIncludedJpy } : b
            ),
          };
        }
        return {
          ...prev,
          basket: [...prev.basket, { slug, qty: 1, customJpTaxIncludedJpy }],
        };
      });
    },
    [updateState]
  );

  const toggleChecklistItem = useCallback(
    (id: string) => {
      updateState((prev) => {
        const exists = prev.checkedItems.includes(id);
        return {
          ...prev,
          checkedItems: exists
            ? prev.checkedItems.filter((item) => item !== id)
            : [...prev.checkedItems, id],
        };
      });
    },
    [updateState]
  );

  const resetCustomRate = useCallback(() => {
    updateState({ customRate100Jpy: undefined });
  }, [updateState]);

  const effectiveFx = useMemo<ExchangeRate>(() => {
    if (state.customRate100Jpy && state.customRate100Jpy > 0) {
      const jpyToKrw = state.customRate100Jpy / 100;
      return {
        ...fx,
        jpyToKrw,
        jpyToUsd: jpyToKrw / fx.usdToKrw,
        source: "사용자 직접 설정 환율",
      };
    }
    return fx;
  }, [fx, state.customRate100Jpy]);

  const value = useMemo<YenFitContextValue>(
    () => ({
      fx,
      effectiveFx,
      state,
      hydrated,
      inAppBrowser,
      updateState,
      setBasketQty,
      updateBasketItemPrice,
      toggleChecklistItem,
      resetCustomRate,
      replaceFullState,
    }),
    [
      fx,
      effectiveFx,
      state,
      hydrated,
      inAppBrowser,
      updateState,
      setBasketQty,
      updateBasketItemPrice,
      toggleChecklistItem,
      resetCustomRate,
      replaceFullState,
    ]
  );

  return (
    <YenFitContext.Provider value={value}>{children}</YenFitContext.Provider>
  );
}

export function useYenFit(): YenFitContextValue {
  const ctx = useContext(YenFitContext);
  if (!ctx) {
    throw new Error("useYenFit must be used inside YenFitProvider");
  }
  return ctx;
}

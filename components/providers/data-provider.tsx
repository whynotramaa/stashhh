"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { PlatformEvent, PlatformSnapshot } from "@/lib/data-store";

interface PlatformDataContextValue {
  data: PlatformSnapshot;
  updateData: React.Dispatch<React.SetStateAction<PlatformSnapshot>>;
  connected: boolean;
  lastEventReason?: string;
  clearEventReason: () => void;
}

const PlatformDataContext = createContext<PlatformDataContextValue | null>(null);

interface ProviderProps {
  children: ReactNode;
  initialData: PlatformSnapshot;
}

export function PlatformDataProvider({ children, initialData }: ProviderProps) {
  const [data, updateData] = useState<PlatformSnapshot>(initialData);
  const [connected, setConnected] = useState<boolean>(true);
  const [lastEventReason, setLastEventReason] = useState<string | undefined>();

  useEffect(() => {
    updateData(initialData);
  }, [initialData]);

  useEffect(() => {
    let active = true;
    let source: EventSource | null = null;
    let reconnectTimeout: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      if (!active) return;
      source = new EventSource("/api/realtime");
      setConnected(true);

      source.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as PlatformEvent;
          if (payload?.payload) {
            updateData(payload.payload);
            if (payload.reason) {
              setLastEventReason(payload.reason);
            }
          }
        } catch (error) {
          console.error("Failed to parse realtime payload", error);
        }
      };

      source.addEventListener("ping", () => {
        setConnected(true);
      });

      source.onerror = () => {
        setConnected(false);
        source?.close();
        if (!active) return;
        reconnectTimeout = setTimeout(connect, 2000);
      };
    };

    connect();

    return () => {
      active = false;
      source?.close();
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
    };
  }, []);

  const clearEventReason = useCallback(() => setLastEventReason(undefined), []);

  const value = useMemo<PlatformDataContextValue>(
    () => ({ data, updateData, connected, lastEventReason, clearEventReason }),
    [data, connected, lastEventReason],
  );

  return (
    <PlatformDataContext.Provider value={value}>
      {children}
    </PlatformDataContext.Provider>
  );
}

export function usePlatformData() {
  const context = useContext(PlatformDataContext);
  if (!context) {
    throw new Error("usePlatformData must be used within PlatformDataProvider");
  }
  return context;
}

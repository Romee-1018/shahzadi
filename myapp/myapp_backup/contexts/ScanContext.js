import React, { createContext, useContext, useEffect, useState } from "react";
import { deleteAllScans, fetchScans } from "../services/api";
import { useAuth } from "./AuthContext";

const ScanContext = createContext(null);

export function ScanProvider({ children }) {
  const { token } = useAuth();
  const [scans, setScans] = useState([]);
  const [loadingScans, setLoadingScans] = useState(false);

  useEffect(() => {
    let active = true;
    if (!token) {
      setScans([]);
      return undefined;
    }

    setLoadingScans(true);
    fetchScans(token)
      .then((records) => {
        if (active) {
          setScans(records.map((record) => {
            const createdAt = new Date(record.created_at);
            return {
              ...record,
              id: String(record.id),
              date: createdAt.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }),
              time: createdAt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
            };
          }));
        }
      })
      .catch(() => {
        if (active) setScans([]);
      })
      .finally(() => {
        if (active) setLoadingScans(false);
      });

    return () => { active = false; };
  }, [token]);

  function addScan(scan) {
    setScans((currentScans) => [
      scan,
      ...currentScans.filter((existingScan) => existingScan.id !== scan.id),
    ]);
  }

  async function clearScans() {
    if (token) await deleteAllScans(token);
    setScans([]);
  }

  return (
    <ScanContext.Provider value={{ scans, addScan, clearScans, loadingScans }}>
      {children}
    </ScanContext.Provider>
  );
}

export function useScanHistory() {
  const context = useContext(ScanContext);
  if (!context) {
    throw new Error("useScanHistory must be used within a ScanProvider");
  }
  return context;
}
"use client"

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useSyncExternalStore,
} from "react"
import { ChartUnit } from "@/lib/chart-utils"

interface ChartUnitContextType {
  unit: ChartUnit
  setUnit: (unit: ChartUnit) => void
}

const STORAGE_KEY = "focusbeacon-chart-unit"
const DEFAULT_UNIT: ChartUnit = "sessions"

const ChartUnitContext = createContext<ChartUnitContextType>({
  unit: DEFAULT_UNIT,
  setUnit: () => {},
})

let listeners: Array<() => void> = []
let chosenUnit: ChartUnit | null = null

function subscribe(callback: () => void) {
  const onStorage = () => {
    chosenUnit = null
    callback()
  }
  listeners = [...listeners, callback]
  window.addEventListener("storage", onStorage)
  return () => {
    listeners = listeners.filter((listener) => listener !== callback)
    window.removeEventListener("storage", onStorage)
  }
}

function getSnapshot(): ChartUnit {
  if (chosenUnit) return chosenUnit
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === "sessions" || stored === "hours") return stored
  } catch {}
  return DEFAULT_UNIT
}

function getServerSnapshot(): ChartUnit {
  return DEFAULT_UNIT
}

export function ChartUnitProvider({ children }: { children: ReactNode }) {
  const unit = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setUnit = useCallback((next: ChartUnit) => {
    chosenUnit = next
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {}
    for (const listener of listeners) listener()
  }, [])

  return (
    <ChartUnitContext.Provider value={{ unit, setUnit }}>
      {children}
    </ChartUnitContext.Provider>
  )
}

export function useChartUnit() {
  return useContext(ChartUnitContext)
}

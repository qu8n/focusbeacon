import { act, renderHook } from "@testing-library/react"
import { ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChartUnitProvider, useChartUnit } from "./chart-unit-context"

const STORAGE_KEY = "focusbeacon-chart-unit"

function wrapper({ children }: { children: ReactNode }) {
  return <ChartUnitProvider>{children}</ChartUnitProvider>
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  act(() => {
    window.dispatchEvent(new StorageEvent("storage"))
  })
})

describe("useChartUnit", () => {
  it("starts on sessions", () => {
    const { result } = renderHook(() => useChartUnit(), { wrapper })
    expect(result.current.unit).toBe("sessions")
  })

  it("reads a stored choice", () => {
    localStorage.setItem(STORAGE_KEY, "hours")
    const { result } = renderHook(() => useChartUnit(), { wrapper })
    expect(result.current.unit).toBe("hours")
  })

  it("ignores a stored value it does not know", () => {
    localStorage.setItem(STORAGE_KEY, "minutes")
    const { result } = renderHook(() => useChartUnit(), { wrapper })
    expect(result.current.unit).toBe("sessions")
  })

  it("switches every reader and stores the choice", () => {
    const first = renderHook(() => useChartUnit(), { wrapper })
    const second = renderHook(() => useChartUnit(), { wrapper })

    act(() => first.result.current.setUnit("hours"))

    expect(first.result.current.unit).toBe("hours")
    expect(second.result.current.unit).toBe("hours")
    expect(localStorage.getItem(STORAGE_KEY)).toBe("hours")
  })

  it("still switches when storage cannot be written", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError")
    })
    const first = renderHook(() => useChartUnit(), { wrapper })
    const second = renderHook(() => useChartUnit(), { wrapper })

    act(() => first.result.current.setUnit("hours"))

    expect(first.result.current.unit).toBe("hours")
    expect(second.result.current.unit).toBe("hours")
  })

  it("follows a change made in another tab", () => {
    const { result } = renderHook(() => useChartUnit(), { wrapper })
    act(() => result.current.setUnit("hours"))

    localStorage.setItem(STORAGE_KEY, "sessions")
    act(() => {
      window.dispatchEvent(new StorageEvent("storage"))
    })

    expect(result.current.unit).toBe("sessions")
  })
})

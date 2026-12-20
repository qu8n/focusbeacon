"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createContext, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { useGetSigninStatus } from "@/hooks/use-get-signin-status"
import { WeekStartProvider } from "@/contexts/week-start-context"
import { ChartUnitProvider } from "@/contexts/chart-unit-context"

const queryClient = new QueryClient()

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <Suspense>
        <CustomProviders>{children}</CustomProviders>
      </Suspense>
    </QueryClientProvider>
  )
}

export const DemoModeContext = createContext(false)
export const SignInStatusContext = createContext({
  isCheckingSignInStatus: true,
  isSignedIn: false,
})

/**
 * We're using another layer of providers so these other providers can
 * access the React Query Client and use the useQuery hook
 */
function CustomProviders({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams()
  const demoMode = searchParams.get("demo") === "true"
  const { isCheckingSignInStatus, isSignedIn } = useGetSigninStatus(!demoMode)

  return (
    <SignInStatusContext.Provider
      value={{ isCheckingSignInStatus, isSignedIn }}
    >
      <DemoModeContext.Provider value={demoMode}>
        <WeekStartProvider>
          <ChartUnitProvider>{children}</ChartUnitProvider>
        </WeekStartProvider>
      </DemoModeContext.Provider>
    </SignInStatusContext.Provider>
  )
}

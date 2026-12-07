"use client"

import type React from "react"
import { Provider } from "react-redux"
import store, { persistor } from "@/store"
import { PersistGate } from "redux-persist/integration/react"
import { ThemeProvider } from "next-themes"
import { Toaster } from "sonner"
import { SuccessModal } from "@/components/success-modal"
import { ErrorModal } from "@/components/error-modal"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
          <SuccessModal />
          <ErrorModal />
          <Toaster position="top-right" />
        </ThemeProvider>
      </PersistGate>
    </Provider>
  )
}

"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useDispatch } from "react-redux"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import Link from "next/link"
import { motion } from "framer-motion"
import { loginSchema, type LoginFormData } from "@/lib/validation/schemas"
import { setUser, setToken } from "@/store/slices/auth-slice"
import { Mail, Lock, ArrowRight, Loader2 } from "lucide-react"
import GoogleAuthButton from "@/components/auth/google-auth-button"
import { getAuthRedirectPath } from "@/lib/auth-redirect"
import { showRequestError, showResponseError } from "@/lib/request-error-modal"

export default function LoginPage() {
  const router = useRouter()
  const dispatch = useDispatch()
  const [isLoading, setIsLoading] = useState(false)
  const [googleError, setGoogleError] = useState("")

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const handleGoogleCredential = async (credential: string) => {
    setGoogleError("")
    setIsLoading(true)
    try {
      const response = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || "Google sign-in failed.")

      dispatch(setToken(result.token))
      dispatch(setUser(result.user))
      router.replace(getAuthRedirectPath(result.user.role))
    } catch (error) {
      const message = error instanceof Error ? error.message : "Google sign-in failed."
      setGoogleError(message)
      showRequestError(error, "Google sign-in failed.")
    } finally {
      setIsLoading(false)
    }
  }

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

        const result = await response.json()

        if (response.ok) {
          dispatch(setToken(result.token))
          dispatch(setUser(result.user))
          toast.success("Login successful!")

          router.replace(getAuthRedirectPath(result.user.role))
        } else {
          await showResponseError(response, result.message || "Login failed")
        }
    } catch (error) {
      showRequestError(error, "Login failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 },
    },
  }

  const inputVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: (i: number) => ({
      opacity: 1,
      x: 0,
      transition: { delay: i * 0.1 },
    }),
  }

  return (
    <motion.div className="space-y-6" variants={containerVariants} initial="hidden" animate="visible">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-foreground">Welcome Back</h1>
        <p className="text-muted-foreground">Sign in to your OruConnect account</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <motion.div custom={0} variants={inputVariants} initial="hidden" animate="visible">
          <label className="block text-sm font-medium mb-2">Email</label>
          <div className="relative">
            <Mail className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
            <input
              type="email"
              placeholder="your@email.com"
              {...register("email")}
              className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background"
            />
          </div>
          {errors.email && <p className="text-destructive text-sm mt-1">{errors.email.message}</p>}
        </motion.div>

        <motion.div custom={1} variants={inputVariants} initial="hidden" animate="visible">
          <label className="block text-sm font-medium mb-2">Password</label>
          <div className="relative">
            <Lock className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
            <input
              type="password"
              placeholder="••••••••"
              {...register("password")}
              className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background"
            />
          </div>
          {errors.password && <p className="text-destructive text-sm mt-1">{errors.password.message}</p>}
          <div className="mt-2 text-right">
            <Link href="/auth/forgot-password" className="text-sm font-medium text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
        </motion.div>

        <motion.button
          type="submit"
          disabled={isLoading}
          className="w-full py-2.5 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 disabled:opacity-50 transition-all duration-200 flex items-center justify-center gap-2"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign In
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </motion.button>
      </form>

      {googleError && <p role="alert" className="text-center text-sm text-destructive">{googleError}</p>}

      <div className="relative flex items-center">
        <div className="flex-1 border-t border-border" />
        <span className="px-3 text-xs uppercase text-muted-foreground">or</span>
        <div className="flex-1 border-t border-border" />
      </div>

      <GoogleAuthButton onCredential={handleGoogleCredential} mode="signin_with" disabled={isLoading} />

      <p className="text-center text-sm text-muted-foreground">
        Don't have an account?{" "}
        <Link href="/auth/register" className="text-primary font-semibold hover:underline">
          Create one
        </Link>
      </p>
    </motion.div>
  )
}

"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import axios from "axios";
import { Eye, EyeOff, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";
import { setToken, setUser } from "@/store/slices/auth-slice";
import { getAuthRedirectPath } from "@/lib/auth-redirect";
import { showRequestError } from "@/lib/request-error-modal";

function SetPasswordForm() {
  const router = useRouter();
  const dispatch = useDispatch();
  const searchParams = useSearchParams();
  const token = searchParams?.get("token");

  const [accountRole, setAccountRole] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [nextPath, setNextPath] = useState("/auth/login");

  useEffect(() => {
    if (!token) return;

    let active = true;
    fetch(`/api/auth/set-password?token=${encodeURIComponent(token)}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "This setup link is invalid or expired.");
        if (active) setAccountRole(result.role);
      })
      .catch((error: unknown) => {
        if (active) {
          setLookupError(error instanceof Error ? error.message : "Could not verify this setup link.");
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Invalid or missing invitation token. Please check your email link.");
      return;
    }

    if (!accountRole) {
      setError("Verify your setup link before creating a password.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post("/api/auth/set-password", { token, password });
      const result = response.data;
      const destination = result.token && result.user
        ? getAuthRedirectPath(result.user.role)
        : "/auth/login";

      if (result.token && result.user) {
        dispatch(setToken(result.token));
        dispatch(setUser(result.user));
      }

      setNextPath(destination);
      setSuccess(true);
      setTimeout(() => {
        router.replace(destination);
      }, 1200);
    } catch (err: unknown) {
      showRequestError(err, "Failed to set up account.");
      setLoading(false);
    }
  };

  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center space-y-6 py-6"
      >
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold tracking-tight">Account Ready!</h2>
          <p className="text-muted-foreground">
            {nextPath === "/auth/login"
              ? "Your password has been set. Returning you to sign in..."
              : "Your password has been set. Taking you to your account..."}
          </p>
        </div>
        <Button variant="outline" className="w-full" onClick={() => router.replace(nextPath)}>
          Continue
        </Button>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Create your password</h1>
        <p className="text-muted-foreground">
          Choose a password for your OruConnect account, then confirm it below.
        </p>
        {accountRole && (
          <p className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            Account type: {accountRole === "PROFESSIONAL" || accountRole === "provider" ? "Service provider" : accountRole === "USER" || accountRole === "client" ? "Client" : "Administrator"}
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 shadow-sm border p-6 rounded-xl bg-card">
        {lookupError && (
          <Alert variant="destructive" className="bg-destructive/10 text-destructive border-none">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{lookupError}</AlertDescription>
          </Alert>
        )}
        {error && (
          <Alert variant="destructive" className="bg-destructive/10 text-destructive border-none">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2 relative">
          <Label>New Password</Label>
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Confirm Password</Label>
          <Input
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        <Button type="submit" className="w-full h-11" disabled={loading || !token || !accountRole || !!lookupError}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Configuring Account...
            </>
          ) : token && !accountRole && !lookupError ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Verifying setup link...
            </>
          ) : (
            "Save Password & Continue"
          )}
        </Button>
      </form>
      
      {!token && (
        <p className="text-center text-sm text-muted-foreground mt-4">
          This setup link is missing its token. Return to sign up to request a new link.
        </p>
      )}
    </div>
  );
}

export default function SetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md">
        <Suspense fallback={<div className="text-center text-muted-foreground"><Loader2 className="mx-auto h-8 w-8 animate-spin" />Loading secure setup...</div>}>
          <SetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}

"use client";

import type React from "react";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { RootState } from "@/store";
import { normalizeRole } from "@/lib/roles";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const user = useSelector((state: RootState) => state.auth.user);
  const role = normalizeRole(user?.role);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (!user || role !== "USER") {
      router.push("/auth/login");
    }
  }, [user, role, router]);

  if (!isMounted || !user || role !== "USER") {
    return null;
  }

  return <>{children}</>;
}

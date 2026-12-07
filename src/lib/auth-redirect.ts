import { normalizeRole } from "@/lib/roles"

const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "OPERATIONS_ADMIN",
  "CATEGORY_ADMIN",
  "CONTENT_ADMIN",
  "SUPPORT_ADMIN",
]

const PROVIDER_ROLES = ["PROFESSIONAL", "PROVIDER"]
const CLIENT_ROLES = ["USER", "CLIENT"]

export function getAuthRedirectPath(role: string): string {
  const normalizedRole = normalizeRole(role)
  if (ADMIN_ROLES.includes(normalizedRole)) return "/admin/dashboard"
  if (PROVIDER_ROLES.includes(normalizedRole)) return "/dashboard/provider"
  if (CLIENT_ROLES.includes(normalizedRole)) return "/dashboard/client"
  return "/"
}

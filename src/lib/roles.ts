const LEGACY_ROLE_MAP: Record<string, string> = {
  client: "USER",
  provider: "PROFESSIONAL",
  admin: "SUPPORT_ADMIN",
  super_admin: "SUPER_ADMIN",
  sub_admin: "OPERATIONS_ADMIN",
}

export function normalizeRole(role: string | null | undefined): string {
  if (!role) return ""
  return LEGACY_ROLE_MAP[role.toLowerCase()] || role.toUpperCase()
}

import { showErrorModal } from "@/components/error-modal"

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null
    ? value as Record<string, unknown>
    : undefined
}

function getMessage(value: unknown): string | undefined {
  const record = asRecord(value)
  const response = asRecord(record?.response)
  const data = asRecord(response?.data)
  const body = asRecord(value)

  for (const candidate of [data?.message, body?.message, data?.error, body?.error]) {
    if (typeof candidate === "string" && candidate.trim()) return candidate
  }

  return value instanceof Error && value.message ? value.message : undefined
}

export function showRequestError(error: unknown, fallback: string) {
  showErrorModal(getMessage(error) || fallback)
}

export async function showResponseError(response: Response, fallback: string) {
  let body: unknown
  try {
    body = await response.clone().json()
  } catch {
    body = undefined
  }

  showErrorModal(getMessage(body) || fallback)
}

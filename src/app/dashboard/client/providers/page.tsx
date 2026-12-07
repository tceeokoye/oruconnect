import Link from "next/link"
import { ChevronRight } from "lucide-react"
import ProviderDirectory from "@/components/provider-directory"

export default function ClientProvidersPage() {
  return (
    <div className="space-y-2 px-4 py-4 md:px-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
        <Link href="/dashboard/client" className="font-medium text-muted-foreground transition-colors hover:text-primary">
          Dashboard
        </Link>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
        <span aria-current="page" className="font-medium text-foreground">Find Professionals</span>
      </nav>
      <ProviderDirectory />
    </div>
  )
}

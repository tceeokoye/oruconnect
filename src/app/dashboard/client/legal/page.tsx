import { Card, CardContent } from "@/components/ui/card"

export default function ClientLegalPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-semibold">Legal information</h1>
        <p className="mt-1 text-muted-foreground">Terms and other legal information for using OruConnect.</p>
      </div>
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">
            Our legal information is being prepared and will be published here. For legal enquiries,
            contact support@oruconnect.com.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

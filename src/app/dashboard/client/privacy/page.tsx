import { Card, CardContent } from "@/components/ui/card"

export default function ClientPrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-semibold">Privacy policy</h1>
        <p className="mt-1 text-muted-foreground">Information about how your personal information is handled.</p>
      </div>
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">
            Our privacy policy is being prepared and will be published here. For privacy-related questions,
            contact support@oruconnect.com.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

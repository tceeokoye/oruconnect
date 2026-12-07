import { ClientJobPage } from "@/components/client-job-page"

export default async function ClientJobDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ClientJobPage jobId={id} mode="view" />
}

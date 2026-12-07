"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BriefcaseBusiness, CalendarDays, ChevronRight, Clock3, MapPin, Pencil, Save } from "lucide-react"
import { toast } from "sonner"
import { showSuccessModal } from "@/components/success-modal"
import { showRequestError } from "@/lib/request-error-modal"
import { Button } from "@/components/ui/button"
import { AnimatedSelect } from "@/components/animated-select"

type ClientJob = {
  id: string
  title: string
  description: string
  category: string
  budget: number
  timeline: string
  location: string
  status: string
  createdAt: string
  attachments: string[]
  videoUrl: string | null
}

const statusClassNames: Record<string, string> = {
  open: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  accepted: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
  in_progress: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  completed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  closed: "bg-muted text-muted-foreground",
}

export function ClientJobPage({ jobId, mode }: { jobId: string; mode: "view" | "edit" }) {
  const router = useRouter()
  const [job, setJob] = useState<ClientJob | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    budget: "",
    timeline: "",
    location: "",
  })

  useEffect(() => {
    const fetchJob = async () => {
      try {
        const response = await fetch(`/api/jobs/client/${jobId}`)
        const result = await response.json()
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Could not load this job")
        }
        setJob(result.data)
        setForm({
          title: result.data.title,
          description: result.data.description,
          category: result.data.category,
          budget: String(result.data.budget),
          timeline: result.data.timeline,
          location: result.data.location,
        })
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not load this job")
      } finally {
        setLoading(false)
      }
    }
    fetchJob()
  }, [jobId])

  const handleUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    try {
      const response = await fetch(`/api/jobs/client/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not update this job")
      }
      showSuccessModal("Job updated successfully")
      router.push(`/dashboard/client/jobs/${jobId}`)
    } catch (error) {
      showRequestError(error, "Could not update this job")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="mx-auto mt-20 h-9 w-9 animate-spin rounded-full border-4 border-primary border-t-transparent" />
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 md:py-12">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
          <Link href="/dashboard/client/jobs" className="font-medium text-muted-foreground transition-colors hover:text-primary">
            My Jobs
          </Link>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
          <span aria-current="page" className="font-medium text-foreground">Job not found</span>
        </nav>
        <div className="py-8 text-center">
          <h1 className="text-xl font-semibold">Job not found</h1>
        </div>
      </div>
    )
  }

  const canEdit = job.status === "open"

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
        <Link href="/dashboard/client/jobs" className="font-medium text-muted-foreground transition-colors hover:text-primary">
          My Jobs
        </Link>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
        <span aria-current="page" className="max-w-[min(60vw,36rem)] truncate font-medium text-foreground">
          {mode === "edit" ? "Update job" : job.title}
        </span>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold md:text-3xl">{mode === "edit" ? "Update job" : job.title}</h1>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClassNames[job.status] || "bg-muted text-muted-foreground"}`}>
              {job.status.replace(/_/g, " ")}
            </span>
          </div>
          {mode === "view" && <p className="mt-2 text-muted-foreground">{job.category}</p>}
        </div>
        {mode === "view" && canEdit && (
          <Button asChild variant="outline">
            <Link href={`/dashboard/client/jobs/${job.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Update job
            </Link>
          </Button>
        )}
      </div>

      {mode === "edit" ? (
        canEdit ? (
          <form onSubmit={handleUpdate} className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm md:p-8">
            <label className="block space-y-2 text-sm font-medium">
              Job title
              <input
                required
                minLength={10}
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 font-normal"
              />
            </label>
            <label className="block space-y-2 text-sm font-medium">
              Description
              <textarea
                required
                minLength={50}
                rows={6}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 font-normal"
              />
            </label>
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block space-y-2 text-sm font-medium">
                Category
                <input
                  required
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 font-normal"
                />
              </label>
              <label className="block space-y-2 text-sm font-medium">
                Budget (NGN)
                <input
                  required
                  type="number"
                  min="1"
                  value={form.budget}
                  onChange={(event) => setForm({ ...form, budget: event.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 font-normal"
                />
              </label>
              <label className="block space-y-2 text-sm font-medium">
                Timeline
                <AnimatedSelect
                  required
                  value={form.timeline}
                  onChange={(event) => setForm({ ...form, timeline: event.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 font-normal"
                >
                  <option value="urgent">Urgent (1-2 days)</option>
                  <option value="1week">1 Week</option>
                  <option value="2weeks">2 Weeks</option>
                  <option value="flexible">Flexible</option>
                </AnimatedSelect>
              </label>
              <label className="block space-y-2 text-sm font-medium">
                Job location
                <input
                  required
                  value={form.location}
                  onChange={(event) => setForm({ ...form, location: event.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 font-normal"
                />
              </label>
            </div>
            <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
              <Button asChild type="button" variant="outline">
                <Link href={`/dashboard/client/jobs/${job.id}`}>Cancel</Link>
              </Button>
              <Button type="submit" disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
            Only open jobs can be updated. This job is currently {job.status.replace(/_/g, " ")}.
          </div>
        )
      ) : (
        <>
          <section className="grid gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:grid-cols-2 md:grid-cols-4">
            <div className="flex items-center gap-3">
              <BriefcaseBusiness className="h-5 w-5 text-primary" />
              <div><p className="text-xs text-muted-foreground">Category</p><p className="font-medium">{job.category}</p></div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-lg font-semibold text-primary">₦</span>
              <div><p className="text-xs text-muted-foreground">Budget</p><p className="font-medium">{Number(job.budget).toLocaleString()}</p></div>
            </div>
            <div className="flex items-center gap-3">
              <Clock3 className="h-5 w-5 text-primary" />
              <div><p className="text-xs text-muted-foreground">Timeline</p><p className="font-medium">{job.timeline}</p></div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-primary" />
              <div><p className="text-xs text-muted-foreground">Location</p><p className="font-medium">{job.location}</p></div>
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm md:p-8">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CalendarDays className="h-4 w-4" />
              Posted {new Date(job.createdAt).toLocaleDateString()}
            </div>
            <div>
              <h2 className="font-semibold">Job description</h2>
              <p className="mt-2 whitespace-pre-wrap leading-7 text-muted-foreground">{job.description}</p>
            </div>
          </section>

          {(job.videoUrl || job.attachments?.length > 0) && (
            <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm md:p-8">
              <h2 className="font-semibold">Reference media</h2>
              {job.videoUrl && <video src={job.videoUrl} controls className="max-h-[480px] w-full rounded-xl bg-black" />}
              {job.attachments?.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {job.attachments.map((src) => (
                    <a key={src} href={src} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-border">
                      <img src={src} alt="Job reference" className="aspect-video w-full object-cover" />
                    </a>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </main>
  )
}

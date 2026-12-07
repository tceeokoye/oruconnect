"use client"

import { useEffect, useMemo, useState, type FormEvent } from "react"
import Link from "next/link"
import Image from "next/image"
import { useSelector } from "react-redux"
import { showRequestError, showResponseError } from "@/lib/request-error-modal"
import { showSuccessModal } from "@/components/success-modal"
import {
  Bell,
  BriefcaseBusiness,
  Camera,
  CheckCircle2,
  ChevronDown,
  Compass,
  Home,
  MapPin,
  MessageCircle,
  MessageSquareText,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Users,
  Video,
} from "lucide-react"
import ProviderPostCard from "@/components/provider-post-card"
import type { ProviderPost } from "@/types"
import type { RootState } from "@/store"
import LogoTextWhite from "@/assets/logo/ORUCONNECT WHITE.svg"
import LogoTextColor from "@/assets/logo/ORUCONNECT.svg"

interface ProviderSuggestion {
  id: string
  name: string
  category: string
  rating: number
  reviews: number
  verified: boolean
  location: string
  image: string
}

interface OpenJob {
  id: string
  title: string
  description: string
  category: string
  budget: number
  timeline: string
  location: string
  createdAt: string
  attachments?: string[]
  videoUrl?: string | null
  client?: { name?: string; profileImage?: string | null; verified?: boolean }
}

const providerLinks = [
  { label: "Find professionals", href: "/providers", icon: Users },
  { label: "My jobs", href: "/dashboard/client/jobs", icon: BriefcaseBusiness },
  { label: "Messages", href: "/dashboard/client/messages", icon: MessageSquareText },
]

const professionalLinks = [
  { label: "Explore jobs", href: "/#open-job-requests", icon: Compass },
  { label: "My jobs", href: "/dashboard/provider/jobs", icon: BriefcaseBusiness },
  { label: "Messages", href: "/dashboard/provider/messages", icon: MessageSquareText },
]

const guestLinks = [
  { label: "Find professionals", href: "/providers", icon: Users },
  { label: "Browse categories", href: "/categories", icon: Compass },
  { label: "Sign in", href: "/auth/login", icon: MessageSquareText },
]

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
}

function ProfileAvatar({
  name,
  image,
  className = "h-10 w-10",
}: {
  name: string
  image?: string | null
  className?: string
}) {
  return image ? (
    <img
      src={image}
      alt=""
      className={`${className} rounded-full object-cover`}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`${className} inline-flex shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary`}
    >
      {getInitials(name) || "O"}
    </span>
  )
}

function JobCard({
  job,
  expanded,
  onToggle,
}: {
  job: OpenJob
  expanded: boolean
  onToggle: () => void
}) {
  const [budget, setBudget] = useState(job.budget ? String(job.budget) : "")
  const [timeframe, setTimeframe] = useState("")
  const [proposal, setProposal] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const submitProposal = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)

    try {
      const response = await fetch("/api/jobs/requests/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          budget: Number(budget),
          timeframe,
          jobDescription: proposal,
        }),
      })
      const data = await response.json()

      if (!response.ok) {
        await showResponseError(response, data.message || "Failed to submit proposal")
        return
      }

      showSuccessModal("Proposal submitted successfully!")
      setSubmitted(true)
      setProposal("")
      setTimeframe("")
    } catch (error) {
      showRequestError(error, "Failed to submit proposal")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <article id={`job-${job.id}`} className="scroll-mt-24 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <ProfileAvatar name={job.client?.name || "Client"} image={job.client?.profileImage} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{job.client?.name || "OruConnect customer"}</p>
            <p className="text-xs text-muted-foreground">
              {new Date(job.createdAt).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
            </p>
          </div>
        </div>
        {job.client?.verified && (
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-2.5 py-1 text-xs font-medium text-secondary">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Verified
          </span>
        )}
      </div>
      <div className="mt-4">
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          {job.category}
        </span>
        <h2 className="mt-3 text-lg font-bold">{job.title}</h2>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
          {job.description}
        </p>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">₦{Number(job.budget || 0).toLocaleString()}</span>
        {job.location && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4" />
            {job.location}
          </span>
        )}
        {job.timeline && <span>{job.timeline}</span>}
      </div>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
      >
        {expanded ? "Close job request" : "View job request"}
      </button>
      {expanded && (
        <div className="mt-5 space-y-5 border-t border-border pt-5">
          <div>
            <h3 className="font-semibold">Job details</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{job.description}</p>
          </div>
          {(job.videoUrl || job.attachments?.length) && (
            <div className="space-y-3">
              {job.videoUrl && (
                <video src={job.videoUrl} controls className="max-h-96 w-full rounded-xl bg-black" />
              )}
              {job.attachments?.map((url, index) => (
                <a key={`${url}-${index}`} href={url} target="_blank" rel="noopener noreferrer" className="block">
                  <img src={url} alt={`Job reference ${index + 1}`} className="max-h-96 w-full rounded-xl object-cover" />
                </a>
              ))}
            </div>
          )}
          {submitted ? (
            <p role="status" className="rounded-xl bg-secondary/10 p-4 text-sm font-medium text-secondary">
              Your proposal has been submitted. You can track it from My Jobs.
            </p>
          ) : (
            <form onSubmit={submitProposal} className="space-y-3 rounded-xl bg-muted/50 p-4">
              <h3 className="font-semibold">Send a proposal</h3>
              <label className="block space-y-1 text-sm font-medium">
                Your proposed budget (₦)
                <input
                  type="number"
                  min="1"
                  required
                  value={budget}
                  onChange={(event) => setBudget(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3"
                />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                Estimated timeframe
                <input
                  required
                  value={timeframe}
                  onChange={(event) => setTimeframe(event.target.value)}
                  placeholder="e.g. 3 days, 1 week"
                  className="h-10 w-full rounded-md border border-input bg-background px-3"
                />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                Cover letter / proposal details
                <textarea
                  required
                  minLength={20}
                  value={proposal}
                  onChange={(event) => setProposal(event.target.value)}
                  placeholder="Explain why you are a good fit for this job..."
                  className="min-h-28 w-full rounded-md border border-input bg-background px-3 py-2"
                />
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit proposal"}
              </button>
            </form>
          )}
        </div>
      )}
    </article>
  )
}

export default function SocialHome() {
  const user = useSelector((state: RootState) => state.auth.user)
  const isGuest = !user
  const isProfessional = user?.role === "PROFESSIONAL"
  const [posts, setPosts] = useState<ProviderPost[]>([])
  const [providers, setProviders] = useState<ProviderSuggestion[]>([])
  const [jobs, setJobs] = useState<OpenJob[]>([])
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("")
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null)

  useEffect(() => {
    setCategoryFilter(new URLSearchParams(window.location.search).get("category") || "")
  }, [])

  useEffect(() => {
    if (!isProfessional || jobs.length === 0) return
    const match = window.location.hash.match(/^#job-(.+)$/)
    if (match && jobs.some((job) => job.id === decodeURIComponent(match[1]))) {
      setExpandedJobId(decodeURIComponent(match[1]))
    }
  }, [isProfessional, jobs])

  useEffect(() => {
    if (!expandedJobId) return
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(`job-${expandedJobId}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [expandedJobId])

  useEffect(() => {
    const controller = new AbortController()

    async function loadFeed() {
      try {
        if (isProfessional) {
          const response = await fetch("/api/jobs?status=open", { signal: controller.signal })
          if (!response.ok) throw new Error("Could not load open job requests.")
          const result = await response.json()
          if (!result.success) throw new Error(result.message || "Could not load open job requests.")
          setJobs(result.data || [])
        } else {
          const [postsResponse, providersResponse] = await Promise.all([
            fetch("/api/posts?status=approved", { signal: controller.signal }),
            fetch("/api/providers?limit=8", { signal: controller.signal }),
          ])
          if (!postsResponse.ok || !providersResponse.ok) {
            throw new Error("Could not load the service provider feed.")
          }
          const [postResult, providerResult] = await Promise.all([
            postsResponse.json(),
            providersResponse.json(),
          ])
          if (!postResult.success || !providerResult.success) {
            throw new Error("Could not load the service provider feed.")
          }
          setPosts(
            (postResult.data || []).map((post: ProviderPost) => ({
              ...post,
              businessName: post.businessName || "",
              category: post.category || "",
              state: post.state || "",
              mediaUrls: post.mediaUrls || [],
              updatedAt: post.updatedAt || post.createdAt,
            })),
          )
          setProviders(providerResult.data || [])
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return
        console.error("Failed to load home feed:", error)
        setLoadError(error instanceof Error ? error.message : "Could not load your home feed.")
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadFeed()
    return () => controller.abort()
  }, [isProfessional])

  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return posts
    return posts.filter((post) =>
      `${post.providerName} ${post.businessName} ${post.caption} ${post.category}`
        .toLowerCase()
        .includes(query),
    )
  }, [posts, search])

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase()
    return jobs.filter((job) => {
      const matchesSearch = !query || `${job.title} ${job.description} ${job.category} ${job.location}`
        .toLowerCase()
        .includes(query)
      const matchesCategory = !categoryFilter || job.category.toLowerCase() === categoryFilter.toLowerCase()
      return matchesSearch && matchesCategory
    })
  }, [jobs, search, categoryFilter])

  const roleLinks = isGuest ? guestLinks : isProfessional ? professionalLinks : providerLinks
  const shortcutsHref = isGuest
    ? "/auth/register"
    : isProfessional
      ? "/dashboard/provider/posts"
      : "/dashboard/client/jobs"
  const firstName = user?.name?.split(" ")[0] || (isProfessional ? "Professional" : "OruConnect")
  const contentCount = isProfessional ? jobs.length : posts.length

  return (
    <div className="min-h-screen bg-muted/60 pb-10">
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4">
          <div className="flex min-w-0 items-center gap-4">
            <Link href="/" className="flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight text-primary">
              <Image src={LogoTextColor} alt="OruConnect" width={153} height={20} className="dark:hidden" />
              <Image src={LogoTextWhite} alt="OruConnect" width={153} height={20} className="hidden dark:block" />
            </Link>
            <label className="relative hidden w-[min(34vw,340px)] md:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={isProfessional ? "Search job requests" : "Search providers and services"}
                className="h-10 w-full rounded-full border border-transparent bg-muted pl-10 pr-4 text-sm outline-none transition focus:border-primary/40 focus:bg-background focus:ring-2 focus:ring-primary/10"
              />
            </label>
          </div>

          <nav aria-label="Main navigation" className="hidden h-full items-center gap-1 sm:flex">
            <Link aria-label="Home feed" href="/" className="flex h-full w-16 items-center justify-center border-b-[3px] border-primary text-primary">
              <Home className="h-5 w-5" />
            </Link>
            <Link
              aria-label={isProfessional ? "Explore jobs" : "Find professionals"}
              href={isProfessional ? "/#open-job-requests" : "/providers"}
              className="flex h-full w-16 items-center justify-center border-b-[3px] border-transparent text-muted-foreground transition hover:bg-muted hover:text-primary"
            >
              {isProfessional ? <BriefcaseBusiness className="h-5 w-5" /> : <Users className="h-5 w-5" />}
            </Link>
            {isGuest ? (
              <Link aria-label="Browse categories" href="/categories" className="flex h-full w-16 items-center justify-center border-b-[3px] border-transparent text-muted-foreground transition hover:bg-muted hover:text-primary">
                <Compass className="h-5 w-5" />
              </Link>
            ) : (
              <Link aria-label="Messages" href={isProfessional ? "/dashboard/provider/messages" : "/dashboard/client/messages"} className="flex h-full w-16 items-center justify-center border-b-[3px] border-transparent text-muted-foreground transition hover:bg-muted hover:text-primary">
                <MessageCircle className="h-5 w-5" />
              </Link>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {isGuest ? (
              <>
                <Link href="/auth/login" className="rounded-full px-3 py-2 text-sm font-semibold text-primary transition hover:bg-primary/10">
                  Sign in
                </Link>
                <Link href="/auth/register" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90">
                  Join
                </Link>
              </>
            ) : (
              <>
                <Link aria-label="Notifications" href="/dashboard/notifications" className="relative flex h-10 w-10 items-center justify-center rounded-full bg-muted text-foreground transition hover:bg-primary/10 hover:text-primary">
                  <Bell className="h-5 w-5" />
                </Link>
                <Link href={isProfessional ? "/dashboard/provider/profile" : "/dashboard/client/profile"} className="flex items-center gap-1 rounded-full p-1 transition hover:bg-muted">
                  <ProfileAvatar name={user?.name || firstName} image={user?.profileImage} className="h-9 w-9" />
                  <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" />
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="px-4 pb-3 md:hidden">
          <label className="relative block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={isProfessional ? "Search job requests" : "Search providers and services"}
              className="h-10 w-full rounded-full border border-transparent bg-muted pl-10 pr-4 text-sm outline-none focus:border-primary/40 focus:bg-background focus:ring-2 focus:ring-primary/10"
            />
          </label>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 px-4 pt-6 lg:grid-cols-[minmax(210px,260px)_minmax(0,680px)_minmax(230px,300px)] lg:justify-center">
        <aside className="hidden lg:block">
          <div className="sticky top-20 space-y-5">
            <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-center gap-3 border-b border-border pb-4">
                <ProfileAvatar name={user?.name || firstName} image={user?.profileImage} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{user?.name || "Welcome to OruConnect"}</p>
                  <p className="text-xs text-muted-foreground">
                    {isGuest ? "Discover trusted local services" : isProfessional ? "Service provider" : "Customer"}
                  </p>
                </div>
              </div>
              <nav aria-label="Your shortcuts" className="space-y-1 pt-3">
                {roleLinks.map(({ label, href, icon: Icon }) => (
                  <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-foreground transition hover:bg-muted">
                    <Icon className="h-5 w-5 text-primary" />
                    {label}
                  </Link>
                ))}
                <Link href={shortcutsHref} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-foreground transition hover:bg-muted">
                  <Plus className="h-5 w-5 text-secondary" />
                  {isProfessional ? "Share a work update" : isGuest ? "Create your account" : "Post a job"}
                </Link>
              </nav>
            </div>
            <div className="px-2 text-xs leading-5 text-muted-foreground">
              <Link href="/about" className="hover:text-primary">About OruConnect</Link>
              <span className="px-2">·</span>
              <Link href="/help-center" className="hover:text-primary">Help center</Link>
              <p className="mt-2">© {new Date().getFullYear()} OruConnect</p>
            </div>
          </div>
        </aside>

        <section aria-label="Home feed" className="min-w-0 space-y-5">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-2 sm:gap-3">
              <ProfileAvatar name={user?.name || firstName} image={user?.profileImage} />
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <Link href={shortcutsHref} className="flex h-11 min-w-0 flex-1 items-center rounded-full bg-muted px-5 text-left text-sm text-muted-foreground transition hover:bg-muted/80">
                  {isProfessional ? "Share a project or work update..." : isGuest ? "Join OruConnect to find a trusted professional..." : "What service do you need?"}
                </Link>
                {!isProfessional && !isGuest && (
                  <>
                    <Link
                      href="/dashboard/client/jobs"
                      aria-label="Add photos to your job"
                      title="Add photos"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-emerald-600 transition hover:bg-emerald-500/10"
                    >
                      <Camera className="h-5 w-5" />
                    </Link>
                    <Link
                      href="/dashboard/client/jobs"
                      aria-label="Add a video to your job"
                      title="Add a video (up to 6 minutes)"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-rose-500 transition hover:bg-rose-500/10"
                    >
                      <Video className="h-5 w-5" />
                    </Link>
                  </>
                )}
              </div>
            </div>
            <div className="mt-3 flex border-t border-border pt-3">
              <Link href={shortcutsHref} className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-primary">
                <Plus className="h-5 w-5 text-secondary" />
                {isProfessional ? "Share your work" : isGuest ? "Join OruConnect" : "Post a job"}
              </Link>
              <Link href={isProfessional ? "/#open-job-requests" : "/providers"} className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-primary">
                {isProfessional ? <BriefcaseBusiness className="h-5 w-5 text-primary" /> : <Compass className="h-5 w-5 text-primary" />}
                {isProfessional ? "Explore jobs" : "Find a provider"}
              </Link>
            </div>
          </div>

          <section aria-label={isProfessional ? "Job highlights" : "Provider highlights"} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h1 className="text-lg font-bold">{isProfessional ? "Job highlights" : "Provider highlights"}</h1>
                <p className="text-xs text-muted-foreground">{isProfessional ? "Recent customer requests" : "Verified people offering services"}</p>
              </div>
              <Link href={isProfessional ? "/#open-job-requests" : "/providers"} className="text-sm font-semibold text-primary hover:underline">See all</Link>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {isProfessional
                ? jobs.slice(0, 6).map((job, index) => {
                    const image = job.attachments?.find((url) => url.trim())
                    const hasMedia = Boolean(image || job.videoUrl)

                    return (
                      <Link key={job.id} href={`/#job-${job.id}`} onClick={() => setExpandedJobId(job.id)} className={`relative flex h-40 w-28 shrink-0 flex-col justify-end overflow-hidden rounded-xl p-3 text-white shadow-sm transition hover:-translate-y-0.5 ${hasMedia ? "" : "bg-gradient-to-br from-primary via-primary/80 to-secondary"}`}>
                        {image ? (
                          <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
                        ) : job.videoUrl ? (
                          <video src={job.videoUrl} autoPlay muted loop playsInline aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
                        ) : (
                          <span className={`absolute inset-0 bg-gradient-to-br ${index % 2 ? "from-secondary/30 to-primary/20" : "from-accent/30 to-primary/20"}`} />
                        )}
                        {hasMedia && <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/20" />}
                        {job.client?.profileImage ? (
                          <img src={job.client.profileImage} alt="" className="relative mb-auto h-8 w-8 rounded-full border-2 border-white/80 object-cover" />
                        ) : (
                          <span className="relative mb-auto flex h-8 w-8 items-center justify-center rounded-full border-2 border-white/80 bg-white/20 text-xs font-bold">
                            {getInitials(job.client?.name || "Client") || "O"}
                          </span>
                        )}
                        <span className="relative line-clamp-2 text-sm font-bold">{job.title}</span>
                        <span className="relative mt-1 text-xs text-white/85">{job.category}</span>
                      </Link>
                    )
                  })
                : providers.slice(0, 6).map((provider) => (
                    <Link key={provider.id} href={`/providers/${provider.id}`} className="relative flex h-40 w-28 shrink-0 flex-col justify-end overflow-hidden rounded-xl bg-primary p-3 text-white shadow-sm transition hover:-translate-y-0.5">
                      {provider.image && provider.image !== "/placeholder.svg" && (
                        <img src={provider.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
                      )}
                      <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-primary/20" />
                      <span className="relative mb-auto flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 border-secondary bg-white text-xs font-bold text-primary">
                        {provider.image && provider.image !== "/placeholder.svg" ? <img src={provider.image} alt="" className="h-full w-full object-cover" /> : getInitials(provider.name)}
                      </span>
                      <span className="relative line-clamp-2 text-sm font-bold">{provider.name}</span>
                      <span className="relative mt-1 line-clamp-1 text-xs text-white/85">{provider.category}</span>
                    </Link>
                  ))}
              {(isProfessional ? jobs.length : providers.length) === 0 && !loading && (
                <div className="flex h-32 w-full items-center justify-center rounded-xl bg-muted/70 px-4 text-center text-sm text-muted-foreground">
                  {isProfessional ? "New job requests will show up here." : "Verified providers will show up here."}
                </div>
              )}
            </div>
          </section>

          {loadError && (
            <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {loadError}
            </div>
          )}

          {loading ? (
            <div className="space-y-4" aria-label="Loading home feed">
              {[0, 1].map((item) => (
                <div key={item} className="h-56 animate-pulse rounded-2xl border border-border bg-card" />
              ))}
            </div>
          ) : isProfessional ? (
            <section id="open-job-requests" aria-label="Open customer job requests" className="scroll-mt-24 space-y-4">
              <div className="flex items-end justify-between px-1">
                <div>
                  <h2 className="text-xl font-bold">Open job requests</h2>
                  <p className="text-sm text-muted-foreground">Customer projects matched for professionals</p>
                </div>
                <span className="text-sm text-muted-foreground">{contentCount} available</span>
              </div>
              {filteredJobs.length ? filteredJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  expanded={expandedJobId === job.id}
                  onToggle={() => setExpandedJobId(expandedJobId === job.id ? null : job.id)}
                />
              )) : (
                <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
                  <BriefcaseBusiness className="mx-auto h-8 w-8 text-muted-foreground" />
                  <p className="mt-3 font-semibold">{search ? "No requests match your search" : "No open requests yet"}</p>
                  <p className="mt-1 text-sm text-muted-foreground">Check back soon for new customer projects.</p>
                </div>
              )}
            </section>
          ) : (
            <section aria-label="Service provider updates" className="space-y-4">
              <div className="flex items-end justify-between px-1">
                <div>
                  <h2 className="text-xl font-bold">Updates from professionals</h2>
                  <p className="text-sm text-muted-foreground">Work, services, and news from verified providers</p>
                </div>
                <span className="text-sm text-muted-foreground">{contentCount} updates</span>
              </div>
              {filteredPosts.length ? filteredPosts.map((post) => (
                <div key={post.id} className="rounded-2xl">
                  <ProviderPostCard post={post} />
                  <div className="-mt-2 rounded-b-2xl border border-t-0 border-border bg-card px-4 pb-3 text-right">
                    <Link href={`/providers/${post.providerId}`} className="text-sm font-semibold text-primary hover:underline">
                      View provider profile
                    </Link>
                  </div>
                </div>
              )) : (
                <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
                  <Users className="mx-auto h-8 w-8 text-muted-foreground" />
                  <p className="mt-3 font-semibold">{search ? "No updates match your search" : "No provider updates yet"}</p>
                  <p className="mt-1 text-sm text-muted-foreground">Browse verified professionals while new updates are being shared.</p>
                  <Link href="/providers" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
                    Find a professional
                  </Link>
                </div>
              )}
            </section>
          )}
        </section>

        <aside className="hidden xl:block">
          <div className="sticky top-20 space-y-5">
            <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-bold">{isProfessional ? "Recent requests" : "Suggested professionals"}</h2>
                <Link href={isProfessional ? "/#open-job-requests" : "/providers"} className="text-sm font-semibold text-primary hover:underline">See all</Link>
              </div>
              {isProfessional ? (
                jobs.slice(0, 4).map((job) => (
                  <Link key={job.id} href={`/#job-${job.id}`} onClick={() => setExpandedJobId(job.id)} className="flex gap-3 border-t border-border py-3 first:border-0 first:pt-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-secondary"><BriefcaseBusiness className="h-5 w-5" /></span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{job.title}</span>
                      <span className="mt-1 block truncate text-xs text-muted-foreground">{job.category} · ₦{Number(job.budget || 0).toLocaleString()}</span>
                    </span>
                  </Link>
                ))
              ) : (
                providers.slice(0, 4).map((provider) => (
                  <Link key={provider.id} href={`/providers/${provider.id}`} className="flex items-center gap-3 border-t border-border py-3 first:border-0 first:pt-0">
                    <ProfileAvatar name={provider.name} image={provider.image} className="h-10 w-10" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1 truncate text-sm font-semibold">
                        {provider.name}
                        {provider.verified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-secondary" />}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">{provider.category} · {provider.location}</span>
                      {provider.rating > 0 && <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Star className="h-3 w-3 fill-accent text-accent" />{provider.rating} ({provider.reviews})</span>}
                    </span>
                  </Link>
                ))
              )}
              {(isProfessional ? jobs.length : providers.length) === 0 && (
                <p className="border-t border-border pt-3 text-sm text-muted-foreground">
                  {isProfessional ? "New requests will appear here." : "Suggestions will appear here."}
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-secondary/20 bg-secondary/5 p-4">
              <div className="flex items-center gap-2 font-semibold text-secondary">
                <ShieldCheck className="h-5 w-5" />
                Built around trust
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {isProfessional
                  ? "Explore customer requests, share your work, and grow your business with verified customers."
                  : "Discover verified professionals and keep your service conversations in one place."}
              </p>
              <Link href={isProfessional ? "/#open-job-requests" : "/providers"} className="mt-3 inline-flex text-sm font-semibold text-primary hover:underline">
                {isProfessional ? "Explore customer requests" : "Explore professionals"}
              </Link>
            </section>
          </div>
        </aside>
      </main>
    </div>
  )
}

"use client"

import { Fragment, useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Plus, FileText, CheckCircle, Eye, MoreVertical, Pencil } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import { showSuccessModal } from "@/components/success-modal"
import { showRequestError, showResponseError } from "@/lib/request-error-modal"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../../../../components/ui/dropdown-menu"

export default function ClientJobsPage() {
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [jobs, setJobs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null)
  
  const fetchJobs = async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/jobs/client")
      const data = await res.json()
      if (data.success) {
        setJobs(data.data || [])
      }
    } catch (error) {
      toast.error("Failed to load jobs")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchJobs()
  }, [])

  const handleAcceptProposal = async (proposalId: string) => {
    try {
      const res = await fetch(`/api/jobs/requests/accept-proposal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposalId })
      })

      const data = await res.json()
      if (res.ok) {
        showSuccessModal("Proposal accepted! Job is now in progress.")
        fetchJobs()
      } else {
        await showResponseError(res, data.message || "Failed to accept proposal")
      }
    } catch (error) {
      showRequestError(error, "Failed to accept proposal")
    }
  }

  const handleCompleteJob = async (jobId: string) => {
    try {
      const res = await fetch(`/api/jobs/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId })
      })

      const data = await res.json()
      if (res.ok) {
        showSuccessModal("Job completed and funds released to provider!")
        fetchJobs()
      } else {
        await showResponseError(res, data.message || "Failed to complete job")
      }
    } catch (error) {
      showRequestError(error, "Failed to complete job")
    }
  }

  const filteredJobs = jobs.filter((j) => filterStatus === "all" || j.status === filterStatus)

  return (
    <div className="min-h-screen w-full bg-background">
      <div className="w-full space-y-6 px-4 py-8 md:px-8 md:py-12">
        <motion.div
          className="flex flex-wrap items-center justify-between gap-4"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <h1 className="text-3xl font-bold">My Jobs</h1>
            <p className="mt-1 text-muted-foreground">Track and manage all your service requests</p>
          </div>
          <Link
            href="/dashboard/client/post-job"
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Post New Job
          </Link>
        </motion.div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {["all", "open", "accepted", "in_progress", "completed", "closed"].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
                filterStatus === status
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {status === "all" ? "All jobs" : status.replace(/_/g, " ")}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : filteredJobs.length ? (
          <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead className="bg-primary text-xs uppercase tracking-wide text-primary-foreground">
                <tr>
                  <th scope="col" className="px-4 py-4">Job</th>
                  <th scope="col" className="px-4 py-4">Category</th>
                  <th scope="col" className="px-4 py-4">Budget</th>
                  <th scope="col" className="px-4 py-4">Timeline</th>
                  <th scope="col" className="px-4 py-4">Status</th>
                  <th scope="col" className="px-4 py-4">Posted</th>
                  <th scope="col" className="w-14 px-4 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredJobs.map((job) => {
                  const proposals = job.proposals || []
                  const isExpanded = expandedJobId === job.id
                  return (
                    <Fragment key={job.id}>
                      <tr className="transition-colors hover:bg-primary/5">
                        <td className="max-w-[280px] px-4 py-3">
                          <Link href={`/dashboard/client/jobs/${job.id}`} className="block truncate font-semibold hover:text-primary">
                            {job.title}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{job.category}</td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium">₦{Number(job.budget || 0).toLocaleString()}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{job.timeline}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex whitespace-nowrap rounded-full bg-muted px-2.5 py-1 text-xs font-semibold capitalize">
                            {job.status.replace(/_/g, " ")}
                          </span>
                          {job.status === "open" && proposals.length > 0 && (
                            <span className="ml-2 whitespace-nowrap text-xs text-primary">{proposals.length} proposals</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {new Date(job.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="hover:bg-primary/10 hover:text-primary"
                                aria-label={`Actions for ${job.title}`}
                              >
                                <MoreVertical className="h-5 w-5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/dashboard/client/jobs/${job.id}`}>
                                  <Eye />
                                  View full details
                                </Link>
                              </DropdownMenuItem>
                              {job.status === "open" && (
                                <DropdownMenuItem asChild>
                                  <Link href={`/dashboard/client/jobs/${job.id}/edit`}>
                                    <Pencil />
                                    Update job
                                  </Link>
                                </DropdownMenuItem>
                              )}
                              {proposals.length > 0 && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem onSelect={() => setExpandedJobId(isExpanded ? null : job.id)}>
                                    <FileText />
                                    {isExpanded ? "Hide proposals" : `View proposals (${proposals.length})`}
                                  </DropdownMenuItem>
                                </>
                              )}
                              {job.status === "in_progress" && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem onSelect={() => void handleCompleteJob(job.id)}>
                                    <CheckCircle />
                                    Mark complete
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan={7} className="bg-muted/20 px-6 py-5">
                            <div className="space-y-3">
                              {proposals.map((proposal: any) => (
                                <div key={proposal.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
                                  <div>
                                    <p className="font-semibold">
                                      {proposal.provider?.firstName} {proposal.provider?.lastName}
                                    </p>
                                    <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{proposal.jobDescription}</p>
                                  </div>
                                  <div className="flex items-center gap-4">
                                    <span className="text-sm font-semibold">₦{Number(proposal.budget || 0).toLocaleString()}</span>
                                    {proposal.status === "pending" && job.status === "open" && (
                                      <Button size="sm" onClick={() => void handleAcceptProposal(proposal.id)}>
                                        Accept proposal
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <p className="font-semibold">{filterStatus === "all" ? "You have not posted a job yet." : "No jobs found in this status."}</p>
            <p className="mt-2 text-sm text-muted-foreground">Your job requests and their progress will appear here.</p>
            {filterStatus === "all" && (
              <Link href="/dashboard/client/post-job" className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground hover:bg-primary/90">
                <Plus className="h-4 w-4" />
                Post your first job
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

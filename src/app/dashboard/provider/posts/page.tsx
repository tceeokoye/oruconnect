"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import CreatePostForm from "@/components/create-post-form"
import ProviderPostCard from "@/components/provider-post-card"
import { Loader2, AlertCircle, FileCheck2 } from "lucide-react"
import { useSelector } from "react-redux"
import Link from "next/link"
import type { RootState } from "@/store"
import type { ProviderPost } from "@/types"
import { showSuccessModal } from "@/components/success-modal"
import { showRequestError, showResponseError } from "@/lib/request-error-modal"

export default function ProviderPostsPage() {
  const user = useSelector((state: RootState) => state.auth.user)
  const token = useSelector((state: RootState) => state.auth.token)
  const [posts, setPosts] = useState<ProviderPost[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("create")
  const [documentsComplete, setDocumentsComplete] = useState<boolean | null>(null)
  const [publishingDraftId, setPublishingDraftId] = useState<string | null>(null)

  useEffect(() => {
    const fetchPosts = async () => {
      if (!user?.id) return

      try {
        const response = await fetch(`/api/posts?providerId=${user.id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        })
        const data = await response.json()
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Could not load your posts.")
        }
        setPosts(data.posts || [])
      } catch (error) {
        showRequestError(error, "Failed to fetch posts.")
      } finally {
        setIsLoading(false)
      }
    }

    fetchPosts()
  }, [token, user?.id])

  useEffect(() => {
    if (user?.verified) {
      setDocumentsComplete(true)
      return
    }
    if (!user?.id || !token) {
      setDocumentsComplete(false)
      return
    }

    const checkDocuments = async () => {
      try {
        const response = await fetch("/api/provider/profile", {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await response.json()
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Could not check verification documents.")
        }
        setDocumentsComplete(Boolean(data.data?.documentsComplete))
      } catch (error) {
        setDocumentsComplete(false)
        showRequestError(error, "Could not check verification documents.")
      }
    }

    checkDocuments()
  }, [token, user?.id, user?.verified])

  const pendingPosts = posts.filter((p) => p.status === "pending")
  const approvedPosts = posts.filter((p) => p.status === "approved")
  const hiddenPosts = posts.filter((p) => p.status === "hidden")
  const draftPosts = posts.filter((p) => p.status === "draft")

  const refreshPosts = async () => {
    if (!user?.id) return
    const response = await fetch(`/api/posts?providerId=${user.id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
    const data = await response.json()
    if (!response.ok || !data.success) {
      throw new Error(data.message || "Could not refresh your posts.")
    }
    setPosts(data.posts || [])
  }

  const handlePostCreated = (savedAsDraft: boolean) => {
    setActiveTab(savedAsDraft ? "drafts" : "all")
    refreshPosts().catch((error) => showRequestError(error, "Could not refresh your posts."))
  }

  const handlePublishDraft = async (postId: string) => {
    setPublishingDraftId(postId)
    try {
      const response = await fetch(`/api/posts/${postId}/publish`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        await showResponseError(response, data.message || "Could not publish this draft.")
        return
      }
      showSuccessModal(data.message || "Draft published successfully.")
      await refreshPosts()
    } catch (error) {
      showRequestError(error, "Could not publish this draft.")
    } finally {
      setPublishingDraftId(null)
    }
  }

  if (!user) {
    return null
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold">Posts & Content</h1>
        <p className="text-muted-foreground mt-1">Create and manage your portfolio and work samples</p>
      </motion.div>

      {/* Verification Banner */}
      {!user.verified && (
        <motion.div
          className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 flex items-start gap-3"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
          <div>
            <h3 className="font-semibold text-yellow-900">Account Not Verified</h3>
            <p className="text-sm text-yellow-800 mt-1">
              Your account is pending verification. You can save posts as drafts, but cannot publish until approved.
            </p>
            {documentsComplete !== true && (
              <Link
                href="/dashboard/provider/profile#verification-documents"
                className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                <FileCheck2 className="h-4 w-4" />
                Complete your verification documents
              </Link>
            )}
          </div>
        </motion.div>
      )}

      {/* Stats */}
      <motion.div className="grid md:grid-cols-5 gap-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Total Posts</p>
          <p className="text-2xl font-bold mt-1">{posts.length}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Approved</p>
          <p className="text-2xl font-bold mt-1 text-secondary">{approvedPosts.length}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Pending Review</p>
          <p className="text-2xl font-bold mt-1 text-yellow-600">{pendingPosts.length}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Hidden</p>
          <p className="text-2xl font-bold mt-1 text-orange-600">{hiddenPosts.length}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Drafts</p>
          <p className="text-2xl font-bold mt-1">{draftPosts.length}</p>
        </div>
      </motion.div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full max-w-xl grid-cols-5">
          <TabsTrigger value="create">Create</TabsTrigger>
          <TabsTrigger value="all">All Posts</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="drafts">Drafts</TabsTrigger>
        </TabsList>

        {/* Create Post Tab */}
        <TabsContent value="create" className="mt-6">
          <CreatePostForm
            providerId={user.id}
            providerName={user.name || "Provider"}
            businessName={"Business"}
            verified={user.verified || false}
            onSuccess={handlePostCreated}
          />
        </TabsContent>

        <TabsContent value="drafts" className="mt-6">
          <motion.div
            className="space-y-4"
            variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } }}
            initial="hidden"
            animate="visible"
          >
            {draftPosts.length === 0 ? (
              <div className="text-center py-12 border border-border rounded-lg">
                <p className="text-muted-foreground">No saved drafts</p>
              </div>
            ) : (
              draftPosts.map((post) => (
                <motion.div key={post.id} variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
                  <ProviderPostCard post={post} />
                  {user.verified && (
                    <button
                      type="button"
                      onClick={() => handlePublishDraft(post.id)}
                      disabled={publishingDraftId !== null}
                      className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                      {publishingDraftId === post.id ? "Publishing..." : "Publish Draft"}
                    </button>
                  )}
                </motion.div>
              ))
            )}
          </motion.div>
        </TabsContent>

        {/* All Posts Tab */}
        <TabsContent value="all" className="mt-6">
          <motion.div
            className="space-y-4"
            variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } }}
            initial="hidden"
            animate="visible"
          >
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : posts.length === 0 ? (
              <div className="text-center py-12 border border-border rounded-lg">
                <p className="text-muted-foreground">You haven't created any posts yet</p>
              </div>
            ) : (
              posts.map((post) => (
                <motion.div key={post.id} variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
                  <ProviderPostCard post={post} />
                </motion.div>
              ))
            )}
          </motion.div>
        </TabsContent>

        {/* Approved Posts Tab */}
        <TabsContent value="approved" className="mt-6">
          <motion.div
            className="space-y-4"
            variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } }}
            initial="hidden"
            animate="visible"
          >
            {approvedPosts.length === 0 ? (
              <div className="text-center py-12 border border-border rounded-lg">
                <p className="text-muted-foreground">No approved posts yet</p>
              </div>
            ) : (
              approvedPosts.map((post) => (
                <motion.div key={post.id} variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
                  <ProviderPostCard post={post} />
                </motion.div>
              ))
            )}
          </motion.div>
        </TabsContent>

        {/* Pending Posts Tab */}
        <TabsContent value="pending" className="mt-6">
          <motion.div
            className="space-y-4"
            variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } }}
            initial="hidden"
            animate="visible"
          >
            {pendingPosts.length === 0 ? (
              <div className="text-center py-12 border border-border rounded-lg">
                <p className="text-muted-foreground">No pending posts</p>
              </div>
            ) : (
              pendingPosts.map((post) => (
                <motion.div key={post.id} variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
                  <ProviderPostCard post={post} />
                </motion.div>
              ))
            )}
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

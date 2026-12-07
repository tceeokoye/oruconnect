"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Suspense } from "react"
import { toast } from "sonner"
import { showSuccessModal } from "@/components/success-modal"
import { showRequestError, showResponseError } from "@/lib/request-error-modal"
import { ArrowLeft, ArrowRight, ChevronRight, Loader2 } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect } from "react"
import { Upload, ImageIcon, Video, X } from "lucide-react"
import { AnimatedSelect } from "@/components/animated-select"

const jobSchema = z.object({
  title: z.string().min(10, "Title must be at least 10 characters"),
  description: z.string().min(50, "Description must be at least 50 characters"),
  category: z.string().min(1, "Category is required"),
  budget: z.string().min(1, "Budget is required"),
  timeline: z.string().min(1, "Timeline is required"),
  location: z.string().min(1, "Location is required"),
  targetProviderId: z.optional(z.string()),
  attachments: z.optional(z.array(z.string())),
  videoUrl: z.optional(z.string().nullable()),
})

type JobFormData = z.infer<typeof jobSchema>

function PostJobForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [step, setStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchCategory, setSearchCategory] = useState("")
  const [searchSubcategory, setSearchSubcategory] = useState("")
  const [categories, setCategories] = useState<any[]>([])
  
  const [providers, setProviders] = useState<any[]>([])
  const [searching, setSearching] = useState(false)

  // Media state
  const [mediaType, setMediaType] = useState<"image" | "video">("image")
  const [videoPreview, setVideoPreview] = useState<string>("")
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const mediaPreset = searchParams?.get("media")
  
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<JobFormData>({
    resolver: zodResolver(jobSchema),
    mode: "onChange"
  })

  // Look for predefined provider id in URL
  useEffect(() => {
    const predefinedId = searchParams?.get("providerId")
    if (predefinedId) {
      setValue("targetProviderId", predefinedId)
    }
  }, [searchParams, setValue])

  useEffect(() => {
    if (mediaPreset === "image" || mediaPreset === "video") {
      setMediaType(mediaPreset)
      setStep(3)
    }
  }, [mediaPreset])

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch("/api/categories")
        const data = await res.json()
        if (data.success) {
          setCategories(data.data)
        }
      } catch (error) {
        console.error("Failed to fetch categories")
      }
    }
    fetchCategories()
  }, [])

  const selectedProviderId = watch("targetProviderId")
  const jobLocation = watch("location")

  const searchProviders = async () => {
    setSearching(true)
    try {
      const params = new URLSearchParams()
      if (searchQuery) params.append("q", searchQuery)
      if (searchCategory) params.append("category", searchCategory)
      if (searchSubcategory) params.append("subcategory", searchSubcategory)
      if (jobLocation?.trim()) params.append("location", jobLocation.trim())

      const res = await fetch(`/api/providers/search?${params.toString()}`)
      const data = await res.json()
      if (data.success) {
        setProviders(data.data)
      }
    } catch (error) {
      toast.error("Failed to search providers")
    } finally {
      setSearching(false)
    }
  }

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!["video/mp4", "video/webm", "video/quicktime"].includes(file.type)) {
      toast.error("Please upload a valid video file (MP4, WebM, or MOV)")
      e.target.value = ""
      return
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error("Video must be less than 50MB")
      e.target.value = ""
      return
    }

    const previewUrl = URL.createObjectURL(file)
    const video = document.createElement("video")
    video.preload = "metadata"
    video.onloadedmetadata = () => {
      if (video.duration > 6 * 60) {
        URL.revokeObjectURL(previewUrl)
        toast.error("Video must be 6 minutes or shorter")
        e.target.value = ""
        return
      }

      setVideoFile(file)
      setVideoPreview((previousPreview) => {
        if (previousPreview) URL.revokeObjectURL(previousPreview)
        return previewUrl
      })
    }
    video.onerror = () => {
      URL.revokeObjectURL(previewUrl)
      toast.error("Could not read video duration. Please choose another video.")
      e.target.value = ""
    }
    video.src = previewUrl
  }

  const handleImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return

    const selectedFiles = Array.from(e.target.files)
    
    if (imageFiles.length + selectedFiles.length > 4) {
      toast.error("You can only upload a maximum of 4 images.")
      return
    }

    const validFiles: File[] = []
    const newPreviews: string[] = []

    for (const file of selectedFiles) {
      if (!file.type.startsWith("image/")) {
        toast.error("One or more files have an invalid image format.")
        continue
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error("Each image must be less than 10MB.")
        continue
      }
      validFiles.push(file)
      newPreviews.push(URL.createObjectURL(file))
    }

    setImageFiles((prev) => [...prev, ...validFiles])
    setImagePreviews((prev) => [...prev, ...newPreviews])
  }

  const removeImage = (index: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index))
    setImagePreviews((prev) => prev.filter((_, i) => i !== index))
  }

  const uploadToCloudinary = async (file: File): Promise<string> => {
    const sigRes = await fetch("/api/upload/signature")
    const sigData = await sigRes.json()

    if (!sigData.success) {
      throw new Error(sigData.error || "Secure upload initialization failed.")
    }

    const formData = new FormData()
    formData.append("file", file)
    formData.append("api_key", sigData.api_key)
    formData.append("timestamp", sigData.timestamp.toString())
    formData.append("signature", sigData.signature)
    formData.append("folder", "oruconnect")

    const cloudinaryRes = await fetch(
      `https://api.cloudinary.com/v1_1/${sigData.cloud_name}/auto/upload`,
      { method: "POST", body: formData }
    )
    
    const uploadData = await cloudinaryRes.json()
    if (!cloudinaryRes.ok) {
      throw new Error(uploadData.error?.message || "Media upload failed.")
    }
    return uploadData.secure_url
  }

  const onSubmit = async (data: JobFormData) => {
    setIsLoading(true)
    try {
      let finalVideoUrl: string | null = null;
      let finalImageUrls: string[] = [];

      if (mediaType === "video" && videoFile) {
        finalVideoUrl = await uploadToCloudinary(videoFile)
      } else if (mediaType === "image" && imageFiles.length > 0) {
        const uploadPromises = imageFiles.map((file) => uploadToCloudinary(file))
        const results = await Promise.all(uploadPromises)
        finalImageUrls = results
      }

      const payload = {
        ...data,
        videoUrl: finalVideoUrl,
        attachments: finalImageUrls,
      }

      const response = await fetch("/api/jobs/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        showSuccessModal("Job posted successfully!")
        router.push("/dashboard/client/jobs")
      } else {
        await showResponseError(response, "Failed to post job")
      }
    } catch (error) {
      showRequestError(error, "Failed to post job")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <nav aria-label="Breadcrumb" className="px-4 pt-6 md:px-8">
        <ol className="flex items-center gap-2 text-sm text-muted-foreground">
          <li>
            <Link href="/dashboard/client/jobs" className="transition-colors hover:text-foreground">
              My Jobs
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li aria-current="page" className="font-medium text-foreground">
            Post a New Job
          </li>
        </ol>
      </nav>

      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-medium tracking-tight">Post a New Job</h1>
          <p className="text-muted-foreground mt-1">Step {step} of 3</p>
        </motion.div>

        {/* Progress Bar */}
        <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
          <motion.div
            className="bg-primary h-full"
            initial={{ width: 0 }}
            animate={{ width: step === 1 ? "33%" : step === 2 ? "66%" : "100%" }}
            transition={{ duration: 0.5 }}
          />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Step 1 */}
          <motion.div
            className={`bg-card border border-border rounded-lg p-6 space-y-4 ${step === 1 ? "block" : "hidden"}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: step === 1 ? 1 : 0 }}
          >
              <div>
                <label className="block text-sm font-medium mb-2">Job Title</label>
                <input
                  type="text"
                  placeholder="e.g., Install Solar Panels on Roof"
                  {...register("title")}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                {errors.title && <p className="text-destructive text-sm mt-1">{errors.title.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Job Description</label>
                <textarea
                  placeholder="Describe the job in detail..."
                  rows={4}
                  {...register("description")}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                />
                {errors.description && <p className="text-destructive text-sm mt-1">{errors.description.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Category</label>
                  <AnimatedSelect
                    {...register("category")}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="">Select category</option>
                    <option value="electrical">Electrical</option>
                    <option value="plumbing">Plumbing</option>
                    <option value="carpentry">Carpentry</option>
                    <option value="cleaning">Cleaning</option>
                  </AnimatedSelect>
                  {errors.category && <p className="text-destructive text-sm mt-1">{errors.category.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Budget (NGN)</label>
                  <input
                    type="number"
                    placeholder="50,000"
                    {...register("budget")}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  {errors.budget && <p className="text-destructive text-sm mt-1">{errors.budget.message}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Job Location</label>
                <input
                  type="text"
                  placeholder="e.g., Lagos, Nigeria"
                  {...register("location")}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                {errors.location && <p className="text-destructive text-sm mt-1">{errors.location.message}</p>}
              </div>
          </motion.div>

          {/* Step 2: Target Provider (Optional) */}
          <motion.div
            className={`bg-card border border-border rounded-lg p-6 space-y-4 ${step === 2 ? "block" : "hidden"}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: step === 2 ? 1 : 0 }}
          >
              <div>
                <label className="block text-sm font-medium mb-1">Directly Assign to Provider (Optional)</label>
                <p className="text-xs text-muted-foreground mb-4">
                  Providers are matched to your job location{jobLocation ? ` (${jobLocation})` : ""}. You can narrow the results by category or name.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {/* Category Filter */}
                  <div>
                    <label className="text-xs font-semibold mb-1 block">Category</label>
                    <AnimatedSelect
                      value={searchCategory}
                      onChange={(e) => {
                        setSearchCategory(e.target.value)
                        setSearchSubcategory("") // Reset subcategory when category changes
                      }}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                    >
                      <option value="">All Categories</option>
                      {categories.map((c: any) => (
                        <option key={c.id} value={c.name.toLowerCase()}>{c.name}</option>
                      ))}
                    </AnimatedSelect>
                  </div>

                  {/* Subcategory Filter */}
                  {searchCategory && categories.find(c => c.name.toLowerCase() === searchCategory)?.subcategories?.length > 0 && (
                    <div>
                      <label className="text-xs font-semibold mb-1 block">Subcategory</label>
                      <AnimatedSelect
                        value={searchSubcategory}
                        onChange={(e) => setSearchSubcategory(e.target.value)}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                      >
                        <option value="">All Services</option>
                        {categories
                          .find((c: any) => c.name.toLowerCase() === searchCategory)
                          ?.subcategories.map((sub: any) => (
                            <option key={sub.id} value={sub.name.toLowerCase()}>{sub.name}</option>
                          ))}
                      </AnimatedSelect>
                    </div>
                  )}

                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search providers by name or skills..."
                    className="flex-1 px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), searchProviders())}
                  />
                  <button
                    type="button"
                    onClick={searchProviders}
                    disabled={searching}
                    className="px-4 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 flex items-center justify-center min-w-[100px]"
                  >
                    {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : "Search"}
                  </button>
                </div>
              </div>

              {providers.length > 0 ? (
                <div className="mt-4 border border-border rounded-lg overflow-hidden divide-y divide-border">
                  {providers.map((p) => (
                    <div 
                      key={p._id} 
                      className={`p-4 flex items-center justify-between transition-colors ${selectedProviderId === p._id ? 'bg-primary/5 border-l-4 border-l-primary' : 'hover:bg-muted/50'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden shrink-0">
                          {p.profilePhoto ? (
                            <img src={p.profilePhoto} alt={p.firstName} className="w-full h-full object-cover" />
                          ) : (
                            <span className="font-bold text-primary text-sm">{p.firstName.charAt(0)}</span>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{p.firstName} {p.lastName}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1">{p.bio || "Service Provider"}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setValue("targetProviderId", selectedProviderId === p._id ? undefined : p._id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          selectedProviderId === p._id 
                            ? "bg-primary text-primary-foreground" 
                            : "bg-muted text-foreground hover:bg-border"
                        }`}
                      >
                        {selectedProviderId === p._id ? "Selected ✓" : "Select"}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-sm text-muted-foreground">
                   No providers found.
                </div>
              )}
              {selectedProviderId && (
                <div className="p-3 bg-primary/10 text-primary border border-primary/20 rounded-lg text-sm font-medium flex items-center justify-between">
                  <span>Job will be sent exclusively as a direct request to the selected provider.</span>
                  <button type="button" onClick={() => setValue("targetProviderId", undefined)} className="text-xs underline font-bold px-2 py-1">Clear</button>
                </div>
              )}
            </motion.div>

          {/* Step 3: Details */}
          <motion.div
            className={`bg-card border border-border rounded-lg p-6 space-y-4 ${step === 3 ? "block" : "hidden"}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: step === 3 ? 1 : 0 }}
          >
              <div>
                <label className="block text-sm font-medium mb-2">Timeline</label>
                <AnimatedSelect
                  {...register("timeline")}
                  className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="">Select timeline</option>
                  <option value="urgent">Urgent (1-2 days)</option>
                  <option value="1week">1 Week</option>
                  <option value="2weeks">2 Weeks</option>
                  <option value="flexible">Flexible</option>
                </AnimatedSelect>
                {errors.timeline && <p className="text-destructive text-sm mt-1">{errors.timeline.message}</p>}
              </div>

              <div className="space-y-4">
                <div className="flex gap-4 mb-2 border-b border-border pb-2">
                  <button
                    type="button"
                    onClick={() => setMediaType("image")}
                    className={`text-sm font-semibold pb-2 border-b-2 transition-colors ${mediaType === "image" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                  >
                    Upload Images
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaType("video")}
                    className={`text-sm font-semibold pb-2 border-b-2 transition-colors ${mediaType === "video" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                  >
                    Upload Video
                  </button>
                </div>

                {mediaType === "image" ? (
                  <div>
                    <label className="relative border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary hover:bg-muted/50 transition-colors block mb-4">
                      <p className="text-sm text-foreground font-semibold">Click to upload reference images (Optional)</p>
                      <p className="text-xs text-muted-foreground mt-1">Up to 4 images max, 10MB each</p>
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        multiple
                        disabled={imageFiles.length >= 4}
                        onChange={handleImagesChange}
                      />
                    </label>
                    
                    {imagePreviews.length > 0 && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {imagePreviews.map((src, idx) => (
                          <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-border group">
                            <img src={src} alt={`Upload preview ${idx + 1}`} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <button
                                type="button"
                                onClick={() => removeImage(idx)}
                                className="p-2 bg-destructive text-white rounded-full hover:bg-destructive/90 transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="relative border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer group">
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleVideoChange}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      {!videoPreview ? (
                        <div className="flex flex-col items-center gap-2">
                          <Upload className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors" />
                          <div>
                            <p className="text-sm font-medium text-foreground">Click to upload or drag video</p>
                            <p className="text-xs text-muted-foreground">MP4, WebM, or MOV · Up to 6 minutes · Max 50MB</p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <video src={videoPreview} className="max-h-40 mx-auto rounded" />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              URL.revokeObjectURL(videoPreview)
                              setVideoPreview("")
                              setVideoFile(null)
                            }}
                            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-destructive/10 text-destructive rounded hover:bg-destructive/20 transition-colors relative z-10"
                          >
                            <X className="w-4 h-4" />
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

          {/* Navigation */}
          <div className="flex gap-3 pt-6">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="flex-1 py-2.5 bg-secondary text-secondary-foreground border border-border rounded-lg font-semibold hover:bg-muted transition-colors flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={async () => {
                  let isValid = true;
                  if (step === 1) {
                    isValid = await trigger(["title", "description", "category", "budget", "location"]);
                  } else if (step === 2) {
                    isValid = await trigger(["targetProviderId"]);
                  }
                  
                  if (isValid) {
                    setStep(step + 1);
                  } else {
                    toast.error("Please fill in all required fields correctly before proceeding.");
                  }
                }}
                className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
              >
                Next Step
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 py-2.5 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Posting...
                  </>
                ) : (
                  <>
                    Post Job
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

export default function PostJobPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>}>
      <PostJobForm />
    </Suspense>
  )
}

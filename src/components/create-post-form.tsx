import type React from "react"
import { useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { showSuccessModal } from "@/components/success-modal"
import { showErrorModal } from "@/components/error-modal"
import { showRequestError, showResponseError } from "@/lib/request-error-modal"
import { motion } from "framer-motion"
import { createPostSchema, type CreatePostFormData } from "@/lib/validation/schemas"
import { ImageIcon, Video, Loader2, X } from "lucide-react"

interface CreatePostFormProps {
  providerId: string
  providerName: string
  businessName: string
  verified: boolean
  onSuccess?: (savedAsDraft: boolean) => void
}

type PostType = "text" | "video" | "video_with_text" | "image" | "images_with_text"

export default function CreatePostForm({
  providerId,
  providerName,
  businessName,
  verified,
  onSuccess,
}: CreatePostFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [postType, setPostType] = useState<PostType>("text")

  // Video state
  const [videoPreview, setVideoPreview] = useState<string>("")
  const [videoFile, setVideoFile] = useState<File | null>(null)

  // Images state
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm<CreatePostFormData>({
    resolver: zodResolver(createPostSchema),
  })

  const caption = watch("caption")

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    if (!["video/mp4", "video/webm", "video/quicktime"].includes(file.type)) {
      showErrorModal("Please upload a valid video file (MP4, WebM, or MOV).", "Invalid video")
      return
    }
    if (file.size > 50 * 1024 * 1024) {
      showErrorModal("Video must be less than 50MB.", "Video is too large")
      return
    }

    imagePreviews.forEach((preview) => URL.revokeObjectURL(preview))
    setImageFiles([])
    setImagePreviews([])
    setPostType("video_with_text")
    setVideoFile(file)
    const reader = new FileReader()
    reader.onloadend = () => {
      setVideoPreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || [])
    e.target.value = ""
    if (selectedFiles.length === 0) return

    if (imageFiles.length + selectedFiles.length > 4) {
      showErrorModal("You can upload a maximum of 4 images.", "Too many images")
      return
    }

    const validFiles: File[] = []
    const newPreviews: string[] = []
    const fileErrors: string[] = []

    for (const file of selectedFiles) {
      if (!file.type.startsWith("image/")) {
        fileErrors.push("One or more files have an invalid image format.")
        continue
      }
      if (file.size > 10 * 1024 * 1024) {
        fileErrors.push("Each image must be less than 10MB.")
        continue
      }
      validFiles.push(file)
      newPreviews.push(URL.createObjectURL(file))
    }

    if (fileErrors.length > 0) {
      showErrorModal([...new Set(fileErrors)].join(" "), "Invalid image selection")
    }

    if (validFiles.length > 0) {
      setVideoPreview("")
      setVideoFile(null)
      setPostType("images_with_text")
    }
    setImageFiles((prev) => [...prev, ...validFiles])
    setImagePreviews((prev) => [...prev, ...newPreviews])
  }

  const removeImage = (index: number) => {
    const preview = imagePreviews[index]
    if (preview) URL.revokeObjectURL(preview)
    setImageFiles((prev) => prev.filter((_, i) => i !== index))
    setImagePreviews((prev) => prev.filter((_, i) => i !== index))
    if (imageFiles.length <= 1) setPostType("text")
  }

  const uploadToCloudinary = async (file: File): Promise<string> => {
    const sigRes = await fetch("/api/upload/signature")
    const sigData = await sigRes.json()

    if (!sigData.success) {
      throw new Error("Failed to initialize secure upload channel: " + sigData.error)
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
      throw new Error("Upload failed: " + (uploadData.error?.message || "Unknown Error"))
    }

    return uploadData.secure_url
  }

  const onSubmit = async (data: CreatePostFormData, saveAsDraft = !verified) => {
    const isVideoType = postType === "video" || postType === "video_with_text"
    const isImageType = postType === "image" || postType === "images_with_text"

    if (!data.caption?.trim() && !videoFile && imageFiles.length === 0) {
      showErrorModal("Add text or media before saving this post.", "Post is empty")
      return
    }

    if (isVideoType && !videoFile) {
      showErrorModal("Please choose a video before publishing.", "Video required")
      return
    }

    if (isImageType && imageFiles.length === 0) {
      showErrorModal("Please choose at least one image before publishing.", "Image required")
      return
    }

    setIsSubmitting(true)
    try {
      let finalMediaUrl: string | null = null;
      let finalMediaUrls: string[] = [];

      if (isVideoType && videoFile) {
        finalMediaUrl = await uploadToCloudinary(videoFile)
      } else if (isImageType && imageFiles.length > 0) {
        const uploadPromises = imageFiles.map((file) => uploadToCloudinary(file))
        const results = await Promise.all(uploadPromises)
        finalMediaUrls = results
        finalMediaUrl = finalMediaUrls[0] // Set the first one as primary for retrocompatibility
      }

      const payload = {
        providerId,
        providerName,
        businessName,
        type: postType,
        status: saveAsDraft ? "draft" : "published",
        caption: data.caption || "",
        mediaUrl: finalMediaUrl,
        mediaUrls: finalMediaUrls,
        mediaThumbnail: isVideoType && finalMediaUrl ? finalMediaUrl.replace(/\.[^/.]+$/, ".jpg") : null,
      }

      const response = await fetch("/api/posts/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        await showResponseError(response, "Failed to create post")
        return
      }

      const result = await response.json()

      if (!result.success) {
        showErrorModal(
          result.message || (saveAsDraft ? "Failed to save this draft." : "Failed to publish this post."),
          saveAsDraft ? "Could not save draft" : "Could not publish post",
        )
        return
      }

      showSuccessModal(
        result.message || (saveAsDraft ? "Draft saved successfully." : "Post published successfully!"),
      )
      reset()
      setVideoPreview("")
      setVideoFile(null)
      imagePreviews.forEach((preview) => URL.revokeObjectURL(preview))
      setImageFiles([])
      setImagePreviews([])
      setPostType("text")
      onSuccess?.(saveAsDraft)
    } catch (error) {
      showRequestError(error, "An error occurred during publishing. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <motion.form
      onSubmit={handleSubmit((data) => onSubmit(data, !verified))}
      className="bg-card border border-border rounded-xl p-6 space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div>
        <label className="block text-sm font-medium mb-3">What's on your mind?</label>
        <textarea
          placeholder="Share your latest project, work samples, or business updates..."
          {...register("caption")}
          rows={4}
          className="w-full px-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background resize-none"
        />
        {errors.caption && <p className="text-destructive text-sm mt-2">{errors.caption.message}</p>}
        <p className="text-xs text-muted-foreground mt-2">{caption?.length || 0}/500 characters</p>
      </div>

      <div className="flex items-center gap-2">
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleImagesChange}
          disabled={imageFiles.length >= 4}
          className="sr-only"
          tabIndex={-1}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          onChange={handleVideoChange}
          className="sr-only"
          tabIndex={-1}
        />
        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          disabled={imageFiles.length >= 4}
          aria-label="Add images"
          title="Add images (up to 4)"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ImageIcon className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => videoInputRef.current?.click()}
          aria-label="Add video"
          title="Add video"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-primary"
        >
          <Video className="h-5 w-5" />
        </button>
      </div>

      {videoPreview && (
        <div className="flex items-start gap-3">
          <video src={videoPreview} controls className="max-h-40 max-w-full rounded-lg" />
          <button
            type="button"
            onClick={() => {
              setVideoPreview("")
              setVideoFile(null)
              setPostType("text")
            }}
            aria-label="Remove video"
            className="rounded-full bg-destructive/10 p-2 text-destructive transition hover:bg-destructive/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {imagePreviews.length > 0 && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {imagePreviews.map((src, idx) => (
            <div key={idx} className="group relative aspect-square overflow-hidden rounded-lg border border-border">
              <img src={src} alt={`Upload preview ${idx + 1}`} className="h-full w-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  aria-label={`Remove image ${idx + 1}`}
                  className="rounded-full bg-destructive p-2 text-white transition-colors hover:bg-destructive/90"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3 font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {verified ? "Publishing..." : "Saving draft..."}
            </>
          ) : verified ? "Publish Post" : "Save as Draft"}
        </button>
        {verified && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleSubmit((data) => onSubmit(data, true))}
            className="w-full rounded-lg border border-border py-3 font-semibold transition-colors hover:bg-muted disabled:opacity-50"
          >
            Save Draft
          </button>
        )}
      </div>
    </motion.form>
  )
}

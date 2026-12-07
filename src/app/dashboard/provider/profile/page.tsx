"use client"

import { useState, useRef, useEffect } from "react"
import { useSelector, useDispatch } from "react-redux"
import { motion, AnimatePresence } from "framer-motion"
import { Camera, Save, X, Loader2, ChevronDown, Search, Check } from "lucide-react"
import { AnimatedSelect } from "@/components/animated-select"
import { showSuccessModal } from "@/components/success-modal"
import { showRequestError, showResponseError } from "@/lib/request-error-modal"
import { NIGERIAN_STATES } from "@/lib/constants/nigerian-states"
import type { RootState } from "@/store"
import { setUser } from "@/store/slices/auth-slice"

type DocumentField = "ninImage" | "faceImage" | "proofOfAddress"

interface VerificationDocuments {
  nin: string
  ninImage: string
  faceImage: string
  address: string
  proofOfAddress: string
}

interface CategoryOption {
  id: string
  name: string
}

const SelectDropdown = ({
  isOpen,
  onClose,
  title,
  options,
  value,
  onChange,
  searchable = true
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  options: string[];
  value: string;
  onChange: (val: string) => void;
  searchable?: boolean;
}) => {
  const [search, setSearch] = useState("");
  const filtered = options.filter(opt => opt.toLowerCase().includes(search.toLowerCase()));

  // Reset search when opened
  useEffect(() => {
    if (isOpen) setSearch("");
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Invisible overlay to precisely catch outside clicks */}
          <div className="fixed inset-0 z-40" onClick={onClose} />
          
          {/* Absolutely positioned dropdown anchored below the input wrapper via relatively positioned parent! */}
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 4, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ type: "spring", duration: 0.4, bounce: 0 }}
            className="absolute left-0 top-full w-full z-50 bg-card max-h-[320px] flex flex-col rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] border border-border overflow-hidden"
          >
            {searchable && (
              <div className="p-2 border-b border-border sticky top-0 bg-card/95 backdrop-blur-md z-10 shrink-0">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <input 
                    type="text" 
                    autoFocus
                    placeholder={`Search ${title.toLowerCase()}...`} 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-muted/50 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-colors"
                  />
                </div>
              </div>
            )}

            <div className="overflow-y-auto flex-1 p-1 custom-scrollbar">
              {filtered.length === 0 ? (
               <div className="p-6 text-center text-muted-foreground text-sm">No results found</div>
              ) : (
                filtered.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => {
                      onChange(opt);
                      onClose();
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center justify-between group ${
                      value === opt 
                        ? "bg-primary/10 text-primary font-medium" 
                        : "hover:bg-primary/12 text-foreground"
                    }`}
                  >
                    <span>{opt}</span>
                    {value === opt && (
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                        <Check className="w-4 h-4 text-primary" />
                      </motion.div>
                    )}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default function ProfilePage() {
  const user = useSelector((state: RootState) => state.auth.user)
  const token = useSelector((state: RootState) => state.auth.token)
  const dispatch = useDispatch()
  const nameParts = user?.name ? user.name.split(" ") : ["", ""]
  
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  
  // Custom Dropdown States
  const [isStateOpen, setIsStateOpen] = useState(false)
  const [isCityOpen, setIsCityOpen] = useState(false)
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState({
    firstName: nameParts[0] || "",
    lastName: nameParts.slice(1).join(" ") || "",
    businessName: "",
    categoryId: "",
    description: "",
    phone: "",
    email: user?.email || "",
    website: "",
    state: "",
    city: "",
    nin: "",
    ninImage: "",
    faceImage: "",
    address: "",
    proofOfAddress: "",
  })

  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasProviderProfile, setHasProviderProfile] = useState(false)
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [isSavingDocuments, setIsSavingDocuments] = useState(false)
  const [uploadingDocument, setUploadingDocument] = useState<DocumentField | null>(null)
  const [savedVerificationDocuments, setSavedVerificationDocuments] = useState<VerificationDocuments | null>(null)

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch("/api/provider/profile", {
          headers: { Authorization: `Bearer ${token}` }
        })
        const data = await response.json()
        if (data.success && data.data) {
          const documents: VerificationDocuments = {
            nin: data.data.nin || "",
            ninImage: data.data.ninImage || "",
            faceImage: data.data.faceImage || "",
            address: data.data.address || "",
            proofOfAddress: data.data.proofOfAddress || "",
          }
          setFormData(prev => ({
            ...prev,
            ...data.data,
            ...documents,
          }))
          setSavedVerificationDocuments(documents)
          setHasProviderProfile(Boolean(data.data.businessName && data.data.categoryId))
        }
      } catch (error) {
        console.error("Failed to fetch profile", error)
      } finally {
        setIsLoading(false)
      }
    }
    
    if (token) fetchProfile()
  }, [token])

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch("/api/categories")
        const data = await response.json()
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Could not load business categories.")
        }
        setCategories(data.data || [])
      } catch (error) {
        showRequestError(error, "Could not load business categories.")
      }
    }

    fetchCategories()
  }, [])

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    const uploadData = new FormData()
    uploadData.append("file", file)

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: uploadData,
      })

      const data = await response.json()
      if (data.success && data.data?.url) {
        setPreviewImage(data.data.url)
        showSuccessModal("Image uploaded successfully!")
      } else {
        await showResponseError(response, data.message || "Failed to upload image")
      }
    } catch (error) {
      showRequestError(error, "Failed to upload image")
    } finally {
      setIsUploading(false)
    }
  }

  const handleVerificationUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: DocumentField,
  ) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    const isSelfie = field === "faceImage"
    if (file.size > 10 * 1024 * 1024) {
      showRequestError(new Error("Each document must be smaller than 10MB."), "Upload failed.")
      return
    }
    if (isSelfie ? !file.type.startsWith("image/") : !file.type.startsWith("image/") && file.type !== "application/pdf") {
      showRequestError(
        new Error(isSelfie ? "Please choose an image for your selfie." : "Choose an image or PDF document."),
        "Invalid document.",
      )
      return
    }

    setUploadingDocument(field)
    try {
      const uploadData = new FormData()
      uploadData.append("file", file)
      const response = await fetch("/api/upload", { method: "POST", body: uploadData })
      const result = await response.json()
      if (!response.ok || !result.success || !result.data?.url) {
        await showResponseError(response, result.message || "Failed to upload document.")
        return
      }
      setFormData((prev) => ({ ...prev, [field]: result.data.url }))
    } catch (error) {
      showRequestError(error, "Failed to upload document.")
    } finally {
      setUploadingDocument(null)
    }
  }

  const requiredDocumentsComplete = Boolean(
    /^\d{11}$/.test(formData.nin) &&
    formData.ninImage &&
    formData.faceImage &&
    formData.address.trim() &&
    formData.proofOfAddress,
  )

  const currentVerificationDocuments: VerificationDocuments = {
    nin: formData.nin,
    ninImage: formData.ninImage,
    faceImage: formData.faceImage,
    address: formData.address,
    proofOfAddress: formData.proofOfAddress,
  }
  const hasVerificationDocumentData = Object.values(currentVerificationDocuments).some(Boolean)
  const verificationDocumentsChanged = savedVerificationDocuments
    ? currentVerificationDocuments.nin !== savedVerificationDocuments.nin ||
      currentVerificationDocuments.ninImage !== savedVerificationDocuments.ninImage ||
      currentVerificationDocuments.faceImage !== savedVerificationDocuments.faceImage ||
      currentVerificationDocuments.address !== savedVerificationDocuments.address ||
      currentVerificationDocuments.proofOfAddress !== savedVerificationDocuments.proofOfAddress
    : !isLoading && hasVerificationDocumentData
  const verificationSubmitted =
    requiredDocumentsComplete && savedVerificationDocuments !== null && !verificationDocumentsChanged

  const handleSaveDocuments = async () => {
    if (!hasProviderProfile) {
      showRequestError(new Error("Save your business profile above before submitting documents."), "Profile setup required.")
      return
    }

    const submittedDocuments = { ...currentVerificationDocuments }
    setIsSavingDocuments(true)
    try {
      const response = await fetch("/api/provider/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(submittedDocuments),
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        await showResponseError(response, data.message || "Failed to save verification documents.")
        return
      }
      setSavedVerificationDocuments(submittedDocuments)
      showSuccessModal(
        requiredDocumentsComplete
          ? "Your verification documents have been submitted for review."
          : "Your documents were saved. Complete the remaining required items to submit for review.",
      )
    } catch (error) {
      showRequestError(error, "Failed to save verification documents.")
    } finally {
      setIsSavingDocuments(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const response = await fetch("/api/provider/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          businessName: formData.businessName,
          categoryId: formData.categoryId,
          description: formData.description,
          phone: formData.phone,
          city: formData.city,
          state: formData.state,
          profileImage: previewImage || user?.profileImage,
        })
      })

      const data = await response.json()
      if (response.ok && data.success) {
        setHasProviderProfile(Boolean(formData.businessName.trim() && formData.categoryId))
        showSuccessModal("Profile saved successfully!")
        if (user) {
          // Update local DB and header instantly
          dispatch(setUser({
            ...user,
            name: `${formData.firstName} ${formData.lastName}`.trim(),
            profileImage: previewImage || user.profileImage
          }))
        }
        setIsEditing(false)
      } else {
        await showResponseError(response, data.message || "Failed to save profile")
      }
    } catch (error) {
      showRequestError(error, "An error occurred while saving.")
    } finally {
      setIsSaving(false)
    }
  }

  const currentProfileImage = previewImage || user?.profileImage
  const documentUploads: { field: DocumentField; label: string; accept: string; capture?: "user" }[] = [
    { field: "ninImage", label: "NIN document", accept: "image/*,.pdf,application/pdf" },
    { field: "faceImage", label: "Selfie", accept: "image/*", capture: "user" },
    { field: "proofOfAddress", label: "Proof of address", accept: "image/*,.pdf,application/pdf" },
  ]

  return (
    <div className="p-6 space-y-6">
      <motion.div
        className="flex items-center justify-between"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <h1 className="text-3xl font-bold">Business Profile</h1>
          <p className="text-muted-foreground mt-1">Manage your public business information</p>
        </div>

        <button
          onClick={() => {
            if (isEditing) setPreviewImage(null) // reset preview on cancel
            setIsEditing(!isEditing)
          }}
          className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted"
        >
          {isEditing ? (
            <>
              <X className="w-4 h-4 inline mr-2" />
              Cancel
            </>
          ) : (
            "Edit Profile"
          )}
        </button>
      </motion.div>

      <motion.div
        className="bg-card border border-border rounded-xl p-6 space-y-6 relative"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {/* Profile Picture */}
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-3xl font-bold overflow-hidden relative group shrink-0">
            {currentProfileImage ? (
              <img src={currentProfileImage} alt={user?.name || "Provider"} className="w-full h-full object-cover" />
            ) : (
              <span>{user?.name ? user.name.charAt(0) : "P"}</span>
            )}
            {isUploading && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-white" />
              </div>
            )}
          </div>

          <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />

          {isEditing && (
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Camera className="w-4 h-4 shrink-0" />
              Change Photo
            </button>
          )}
        </div>

        {/* Form Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium mb-2">First Name</label>
            <input
              type="text"
              value={formData.firstName}
              disabled={!isEditing}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              className="w-full px-4 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Last Name</label>
            <input
              type="text"
              value={formData.lastName}
              disabled={!isEditing}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              className="w-full px-4 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Business Name</label>
            <input
              type="text"
              value={formData.businessName}
              disabled={!isEditing}
              onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
              className="w-full px-4 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
            />
          </div>

          <div>
            <label htmlFor="business-category" className="block text-sm font-medium mb-2">Business Category</label>
            <AnimatedSelect
              id="business-category"
              value={formData.categoryId}
              disabled={!isEditing}
              onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
              aria-labelledby="business-category"
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </AnimatedSelect>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-2">Business Description</label>
            <textarea
              value={formData.description}
              disabled={!isEditing}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              className="w-full px-4 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Phone</label>
            <input
              type="tel"
              value={formData.phone}
              disabled={!isEditing}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full px-4 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
            />
          </div>

          <div className="relative">
            <label className="block text-sm font-medium mb-2">State</label>
            {isEditing ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsStateOpen(!isStateOpen)}
                  className="w-full px-4 py-2.5 border border-border rounded-lg text-left bg-background hover:bg-muted/50 transition-colors flex justify-between items-center"
                >
                  <span className={formData.state ? "text-foreground" : "text-muted-foreground"}>
                    {formData.state || "Select state..."}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isStateOpen ? "rotate-180" : ""}`} />
                </button>
                <SelectDropdown
                  isOpen={isStateOpen}
                  onClose={() => setIsStateOpen(false)}
                  title="State"
                  options={Object.keys(NIGERIAN_STATES)}
                  value={formData.state}
                  onChange={(val) => setFormData({ ...formData, state: val, city: "" })}
                />
              </>
            ) : (
              <input
                type="text"
                value={formData.state || "Not provided"}
                disabled
                className="w-full px-4 py-2.5 border border-border rounded-lg disabled:opacity-50"
              />
            )}
          </div>

          <div className="relative">
            <label className="block text-sm font-medium mb-2">City</label>
            {isEditing ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsCityOpen(!isCityOpen)}
                  disabled={!formData.state}
                  className="w-full px-4 py-2.5 border border-border rounded-lg text-left bg-background hover:bg-muted/50 transition-colors flex justify-between items-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className={formData.city ? "text-foreground" : "text-muted-foreground"}>
                    {formData.city || (formData.state ? "Select city..." : "Select state first")}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isCityOpen ? "rotate-180" : ""}`} />
                </button>
                {formData.state && (
                  <SelectDropdown
                    isOpen={isCityOpen}
                    onClose={() => setIsCityOpen(false)}
                    title="City"
                    options={(NIGERIAN_STATES as Record<string, string[]>)[formData.state] || []}
                    value={formData.city}
                    onChange={(val) => setFormData({ ...formData, city: val })}
                  />
                )}
              </>
            ) : (
              <input
                type="text"
                value={formData.city || "Not provided"}
                disabled
                className="w-full px-4 py-2.5 border border-border rounded-lg disabled:opacity-50"
              />
            )}
          </div>
        </div>

        {isEditing && (
          <div className="mt-6 flex justify-end">
            <motion.button
              onClick={handleSave}
              disabled={isSaving || isUploading}
              className="inline-flex min-w-44 items-center justify-center gap-2 rounded-lg border border-primary px-5 py-3 font-semibold text-primary transition-colors hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isSaving ? "Saving..." : "Save Profile"}
            </motion.button>
          </div>
        )}
      </motion.div>

      <motion.section
        id="verification-documents"
        className="scroll-mt-24 rounded-xl border border-border bg-card p-6 space-y-5"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div>
          <h2 className="text-lg font-bold">Verification Documents</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Submit your NIN, a selfie, your residential address, and proof of address.
          </p>
          {!hasProviderProfile && (
            <p className="mt-1 text-sm text-muted-foreground">
              Save your business profile above before submitting these documents.
            </p>
          )}
        </div>

        {user?.verified ? (
          <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-700">
            Your verification documents have been approved.
          </p>
        ) : verificationSubmitted ? (
          <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-700">
            Your verification documents have been submitted for review. No changes need saving.
          </p>
        ) : requiredDocumentsComplete ? (
          <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-700">
            All required documents are ready. Save them below to submit for review.
          </p>
        ) : (
          <p className="rounded-lg bg-yellow-500/10 p-3 text-sm text-yellow-700">
            Your verification documents are incomplete. Complete the required items below to submit them for review.
          </p>
        )}

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="verification-nin" className="mb-2 block text-sm font-medium">NIN number</label>
            <input
              id="verification-nin"
              type="text"
              inputMode="numeric"
              maxLength={11}
              value={formData.nin}
              disabled={Boolean(user?.verified)}
              onChange={(e) => setFormData({ ...formData, nin: e.target.value.replace(/\D/g, "") })}
              placeholder="Enter your 11-digit NIN"
              className="w-full rounded-lg border border-border bg-background px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
            />
          </div>

          <div>
            <label htmlFor="verification-address" className="mb-2 block text-sm font-medium">Residential address</label>
            <input
              id="verification-address"
              type="text"
              value={formData.address}
              disabled={Boolean(user?.verified)}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="House number, street, and area"
              className="w-full rounded-lg border border-border bg-background px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
            />
          </div>

          {documentUploads.map(({ field, label, accept, capture }) => (
            <div key={field} className="rounded-lg border border-border p-4">
              <p className="mb-2 text-sm font-medium">{label}</p>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  id={`verification-${field}`}
                  type="file"
                  accept={accept}
                  capture={capture}
                  disabled={Boolean(user?.verified) || uploadingDocument === field}
                  onChange={(e) => handleVerificationUpload(e, field)}
                  className="sr-only"
                />
                <label
                  htmlFor={`verification-${field}`}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm transition hover:bg-muted ${
                    user?.verified || uploadingDocument === field ? "pointer-events-none opacity-50" : ""
                  }`}
                >
                  {uploadingDocument === field ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                  {uploadingDocument === field ? "Uploading..." : formData[field] ? "Replace document" : "Choose file"}
                </label>
                {formData[field] ? (
                  <a
                    href={formData[field]}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    View uploaded file
                  </a>
                ) : (
                  <span className="text-xs text-muted-foreground">Not submitted</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {verificationDocumentsChanged && !user?.verified && (
          <button
            type="button"
            onClick={handleSaveDocuments}
            disabled={isSavingDocuments || uploadingDocument !== null || !hasProviderProfile}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSavingDocuments ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isSavingDocuments ? "Saving documents..." : "Save verification documents"}
          </button>
        )}
      </motion.section>

      {/* Verification Status (Read Only) */}
      <motion.div
        className="bg-card border border-border rounded-xl p-6 space-y-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="text-lg font-bold">Verification Status</h2>

        <div className="space-y-3">
          {[
            { label: "Email Verified", status: user?.email ? "verified" : "pending" },
            { label: "Business Approved", status: user?.verified ? "verified" : "pending" },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between p-3 border border-border rounded-lg">
              <span className="text-sm">{item.label}</span>
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full ${
                  item.status === "verified" ? "bg-green-500/10 text-green-600" : "bg-yellow-500/10 text-yellow-600"
                }`}
              >
                {item.status === "verified" ? "✓ Verified" : "Pending"}
              </span>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}

"use client"

import { useEffect, useState } from "react"
import { CheckCircle2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

export type SuccessModalDetail = {
  title?: string
  message: string
}

const SUCCESS_MODAL_EVENT = "oruconnect:success-modal"

export function showSuccessModal(message: string, title = "Success") {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<SuccessModalDetail>(SUCCESS_MODAL_EVENT, {
        detail: { title, message },
      }),
    )
  }
}

export function SuccessModal() {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("Success")
  const [message, setMessage] = useState("")

  useEffect(() => {
    const handleSuccess = (event: Event) => {
      const detail = (event as CustomEvent<SuccessModalDetail>).detail
      setTitle(detail.title || "Success")
      setMessage(detail.message)
      setOpen(true)
    }

    window.addEventListener(SUCCESS_MODAL_EVENT, handleSuccess)
    return () => window.removeEventListener(SUCCESS_MODAL_EVENT, handleSuccess)
  }, [])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <DialogHeader className="items-center text-center sm:text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <CheckCircle2 className="h-8 w-8 text-primary" />
          </div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button className="w-full sm:w-auto" onClick={() => setOpen(false)}>
            OK
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

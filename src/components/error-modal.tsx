"use client"

import { useEffect, useState } from "react"
import { CircleAlert } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

export type ErrorModalDetail = {
  title?: string
  message: string
}

const ERROR_MODAL_EVENT = "oruconnect:error-modal"

export function showErrorModal(message: string, title = "Request failed") {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<ErrorModalDetail>(ERROR_MODAL_EVENT, {
        detail: { title, message },
      }),
    )
  }
}

export function ErrorModal() {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("Request failed")
  const [message, setMessage] = useState("")

  useEffect(() => {
    const handleError = (event: Event) => {
      const detail = (event as CustomEvent<ErrorModalDetail>).detail
      setTitle(detail.title || "Request failed")
      setMessage(detail.message)
      setOpen(true)
    }

    window.addEventListener(ERROR_MODAL_EVENT, handleError)
    return () => window.removeEventListener(ERROR_MODAL_EVENT, handleError)
  }, [])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <DialogHeader className="items-center text-center sm:text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
            <CircleAlert className="h-8 w-8 text-destructive" />
          </div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button className="w-full sm:w-auto" variant="default" onClick={() => setOpen(false)}>
            OK
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Bell, Search } from "lucide-react"
import { io, Socket } from "socket.io-client"
import { useSelector } from "react-redux"
import type { RootState } from "@/store"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import axios from "axios"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { showRequestError } from "@/lib/request-error-modal"

let socket: Socket

export function NotificationBell() {
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all")
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const user = useSelector((state: RootState) => state.auth.user)
  const visibleNotifications = notifications.filter((notification) => {
    const matchesFilter = filter === "all" || notification.isRead === (filter === "read")
    const query = searchTerm.trim().toLowerCase()
    const matchesSearch = !query || `${notification.title} ${notification.message}`.toLowerCase().includes(query)
    return matchesFilter && matchesSearch
  })

  useEffect(() => {
    if (!user) return

    fetchNotifications()
    socketInit()

    return () => {
      if (socket) socket.disconnect()
    }
  }, [user])

  const socketInit = async () => {
    // ensure socket API route is called
    await fetch("/api/socket/io").catch(console.error)

    socket = io({
      path: "/api/socket/io",
    })

    socket.on("connect", () => {
      socket.emit("join-user", (user as any)?._id || (user as any)?.id)
    })

    socket.on("new-notification", (notification: any) => {
      setNotifications((prev) => [notification, ...prev])
      setUnreadCount((prev) => prev + 1)
      toast.success(notification.title, { description: notification.message })
    })
  }

  const fetchNotifications = async () => {
    if (!user) return
    try {
      const res = await axios.get("/api/notifications?limit=10")
      setNotifications(res.data.data)
      setUnreadCount(res.data.unreadCount)
    } catch (error: any) {
      if (error.response?.status !== 401) {
        console.error("Failed to load notifications", error)
      }
    }
  }

  const markAsRead = async (id: string) => {
    try {
      await axios.put(`/api/notifications/${id}`, { isRead: true })
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch (error) {
      showRequestError(error, "Failed to mark all notifications as read")
    }
  }

  const markAllAsRead = async () => {
    try {
      await axios.post("/api/notifications/mark-all-read")
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      setUnreadCount(0)
    } catch (error) {
      showRequestError(error, "Failed to mark all notifications as read")
    }
  }

  return (
    <>
      <Link
        href="/dashboard/notifications/all"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground hover:bg-accent md:hidden"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 h-2 w-2 animate-pulse rounded-full bg-red-600" />
        )}
      </Link>
      <div className="hidden md:block">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-600 animate-pulse" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-96 max-w-[calc(100vw-2rem)] p-0" align="end">
            <div className="space-y-3 border-b px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold">Notifications</p>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllAsRead}
                      className="whitespace-nowrap text-xs font-medium text-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen((open) => !open)
                      if (searchOpen) setSearchTerm("")
                    }}
                    aria-label={searchOpen ? "Close notification search" : "Search notifications"}
                    aria-expanded={searchOpen}
                    className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {searchOpen && (
                <input
                  autoFocus
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search notifications"
                  aria-label="Search notifications"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/40"
                />
              )}
              <div className="flex gap-2">
                {(["all", "unread", "read"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFilter(value)}
                    aria-pressed={filter === value}
                    className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                      filter === value
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
            <ScrollArea className="h-[320px]">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No new notifications
                </div>
              ) : visibleNotifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No notifications match these filters
                </div>
              ) : (
                <div className="divide-y">
                  {visibleNotifications.map((n) => (
                    <div
                      key={n._id}
                      className={cn(
                        "p-4 hover:bg-muted/50 transition-colors cursor-pointer",
                        !n.isRead && "bg-primary/5"
                      )}
                      onClick={() => !n.isRead && markAsRead(n._id)}
                    >
                      <div className="flex gap-3">
                        <div className="flex-1 space-y-1">
                          <p className={cn("text-sm", !n.isRead && "font-semibold")}>
                            {n.title}
                          </p>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {n.message}
                          </p>
                          <p className="text-[10px] text-muted-foreground pt-1">
                            {new Date(n.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        {!n.isRead && (
                          <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </PopoverContent>
        </Popover>
      </div>
    </>
  )
}

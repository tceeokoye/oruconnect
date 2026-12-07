"use client"

import * as React from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

type SelectOption = {
  type: "option"
  value: string
  label: React.ReactNode
  disabled: boolean
  key: string
}

type SelectGroup = {
  type: "group"
  label: string
  options: SelectOption[]
  key: string
}

type SelectEntry = SelectOption | SelectGroup

function getTextContent(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(getTextContent).join("")
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return getTextContent(node.props.children)
  }
  return ""
}

function parseOptions(children: React.ReactNode): SelectEntry[] {
  const entries: SelectEntry[] = []

  React.Children.forEach(children, (child, index) => {
    if (!React.isValidElement<{ children?: React.ReactNode; value?: string; label?: string; disabled?: boolean }>(child)) {
      return
    }

    if (child.type === React.Fragment) {
      entries.push(...parseOptions(child.props.children))
      return
    }

    if (child.type === "option") {
      const label = child.props.label ?? child.props.children
      entries.push({
        type: "option",
        value: child.props.value ?? getTextContent(label),
        label,
        disabled: Boolean(child.props.disabled),
        key: child.key?.toString() ?? `option-${index}`,
      })
      return
    }

    if (child.type === "optgroup") {
      entries.push({
        type: "group",
        label: child.props.label ?? "",
        options: parseOptions(child.props.children).flatMap((entry) =>
          entry.type === "option" ? [entry] : entry.options,
        ),
        key: child.key?.toString() ?? `group-${index}`,
      })
    }
  })

  return entries
}

export type AnimatedSelectProps = Omit<
  React.SelectHTMLAttributes<HTMLSelectElement>,
  "children" | "size" | "multiple"
> & {
  children: React.ReactNode
}

export const AnimatedSelect = React.forwardRef<HTMLSelectElement, AnimatedSelectProps>(
  function AnimatedSelect(
    {
      children,
      value,
      defaultValue,
      name,
      disabled,
      required,
      form,
      autoComplete,
      id,
      className,
      title,
      onChange,
      onBlur,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
    },
    forwardedRef,
  ) {
    const entries = React.useMemo(() => parseOptions(children), [children])
    const options = React.useMemo(
      () => entries.flatMap((entry) => entry.type === "option" ? [entry] : entry.options),
      [entries],
    )
    const initialValue = String(value ?? defaultValue ?? options[0]?.value ?? "")
    const [internalValue, setInternalValue] = React.useState(initialValue)
    const [open, setOpen] = React.useState(false)
    const [activeIndex, setActiveIndex] = React.useState(0)
    const selectRef = React.useRef<HTMLSelectElement>(null)
    const triggerRef = React.useRef<HTMLButtonElement>(null)
    const wrapperRef = React.useRef<HTMLDivElement>(null)
    const optionRefs = React.useRef<Array<HTMLButtonElement | null>>([])
    const listId = React.useId()
    const selectedValue = String(value ?? selectRef.current?.value ?? internalValue)
    const selectedOption = options.find((option) => option.value === selectedValue)
    const isControlled = value !== undefined

    const setSelectRef = React.useCallback((node: HTMLSelectElement | null) => {
      selectRef.current = node
      if (typeof forwardedRef === "function") forwardedRef(node)
      else if (forwardedRef) forwardedRef.current = node
      if (node && !isControlled) setInternalValue(node.value)
    }, [forwardedRef, isControlled])

    React.useEffect(() => {
      if (!open) return
      const closeOnOutsideClick = (event: PointerEvent) => {
        if (event.target instanceof Node && !wrapperRef.current?.contains(event.target)) {
          setOpen(false)
        }
      }
      document.addEventListener("pointerdown", closeOnOutsideClick)
      return () => document.removeEventListener("pointerdown", closeOnOutsideClick)
    }, [open])

    React.useEffect(() => {
      if (!open) return
      const selectedIndex = options.findIndex((option) => option.value === selectedValue && !option.disabled)
      const nextIndex = selectedIndex >= 0 ? selectedIndex : options.findIndex((option) => !option.disabled)
      if (nextIndex >= 0) {
        setActiveIndex(nextIndex)
        optionRefs.current[nextIndex]?.focus()
      }
    }, [open, options, selectedValue])

    React.useEffect(() => {
      if (value === undefined || !selectRef.current) return
      const valueSetter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set
      valueSetter?.call(selectRef.current, String(value))
    }, [value])

    const selectValue = (nextValue: string) => {
      if (!isControlled) setInternalValue(nextValue)
      const select = selectRef.current
      if (select) {
        const valueSetter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set
        valueSetter?.call(select, nextValue)
        select.dispatchEvent(new Event("change", { bubbles: true }))
      }
      setOpen(false)
      triggerRef.current?.focus()
    }

    const moveActiveOption = (direction: 1 | -1) => {
      if (!options.length) return
      let nextIndex = activeIndex
      do {
        nextIndex = (nextIndex + direction + options.length) % options.length
      } while (options[nextIndex]?.disabled && nextIndex !== activeIndex)
      setActiveIndex(nextIndex)
      optionRefs.current[nextIndex]?.focus()
    }

    const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault()
        if (!open) setOpen(true)
        else moveActiveOption(event.key === "ArrowDown" ? 1 : -1)
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        setOpen((current) => !current)
      }
    }

    const handleOptionKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault()
        moveActiveOption(event.key === "ArrowDown" ? 1 : -1)
      } else if (event.key === "Escape") {
        event.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    let flatOptionIndex = 0

    return (
      <div
        ref={wrapperRef}
        className="relative w-full"
        onBlur={(event) => {
          if (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget)) {
            setOpen(false)
          }
        }}
      >
        <select
          ref={setSelectRef}
          name={name}
          form={form}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          defaultValue={initialValue}
          onChange={(event) => {
            if (!isControlled) setInternalValue(event.target.value)
            onChange?.(event)
          }}
          onBlur={onBlur}
          aria-hidden="true"
          tabIndex={-1}
          className="sr-only"
        >
          {children}
        </select>

        <button
          ref={triggerRef}
          id={id}
          type="button"
          role="combobox"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={listId}
          aria-required={required}
          disabled={disabled}
          title={title}
          onBlur={() => {
            selectRef.current?.dispatchEvent(new Event("blur", { bubbles: true }))
          }}
          onKeyDown={handleTriggerKeyDown}
          onClick={() => setOpen((current) => !current)}
          className={cn(
            "flex h-10 w-full items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 text-left text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        >
          <span className={cn("min-w-0 flex-1 truncate", !selectedOption && "text-muted-foreground")}>
            {selectedOption?.label ?? "Select an option"}
          </span>
          <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              key="animated-select-tray"
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="absolute left-0 top-[calc(100%+0.35rem)] z-[100] w-full min-w-max max-w-[min(90vw,28rem)] overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-xl"
            >
              <div id={listId} role="listbox" aria-label={ariaLabelledBy ? undefined : ariaLabel} className="max-h-64 overflow-y-auto p-1.5">
                {entries.map((entry) => {
                  if (entry.type === "group") {
                    return (
                      <div key={entry.key} role="group" aria-label={entry.label}>
                        <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground">{entry.label}</div>
                        {entry.options.map((option) => {
                          const optionIndex = flatOptionIndex++
                          return (
                            <button
                              key={option.key}
                              ref={(node) => { optionRefs.current[optionIndex] = node }}
                              type="button"
                              role="option"
                              aria-selected={option.value === selectedValue}
                              disabled={option.disabled}
                              onKeyDown={handleOptionKeyDown}
                              onClick={() => selectValue(option.value)}
                              className={cn(
                                "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-primary/12 hover:text-foreground focus:bg-primary/12 focus:text-foreground focus:outline-none disabled:pointer-events-none disabled:opacity-50",
                                option.value === selectedValue && "bg-primary/10 font-medium text-primary",
                              )}
                            >
                              <span>{option.label}</span>
                              {option.value === selectedValue && <Check className="h-4 w-4 shrink-0" />}
                            </button>
                          )
                        })}
                      </div>
                    )
                  }

                  const optionIndex = flatOptionIndex++
                  return (
                    <button
                      key={entry.key}
                      ref={(node) => { optionRefs.current[optionIndex] = node }}
                      type="button"
                      role="option"
                      aria-selected={entry.value === selectedValue}
                      disabled={entry.disabled}
                      onKeyDown={handleOptionKeyDown}
                      onClick={() => selectValue(entry.value)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-primary/12 hover:text-foreground focus:bg-primary/12 focus:text-foreground focus:outline-none disabled:pointer-events-none disabled:opacity-50",
                        entry.value === selectedValue && "bg-primary/10 font-medium text-primary",
                      )}
                    >
                      <span>{entry.label}</span>
                      {entry.value === selectedValue && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  )
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  },
)

AnimatedSelect.displayName = "AnimatedSelect"

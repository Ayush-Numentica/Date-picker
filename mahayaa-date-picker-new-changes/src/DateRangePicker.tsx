"use strict"

import { format } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"


import { Button } from "../components/ui/button"

interface DateRangePickerProps {
  from?: Date
  to?: Date
  onOpenDialog?: (fromDate: Date, toDate: Date, minDate: Date, maxDate: Date) => void
  placeholder?: string
  disabled?: boolean
  minDate?: Date
  maxDate?: Date
}

export function DateRangePicker({ 
  from, 
  to, 
  onOpenDialog,
  placeholder = "Pick a date range",
  disabled = false,
  minDate,
  maxDate
}: DateRangePickerProps) {
  // Handle opening Power BI dialog
  const handleOpenDialog = () => {
    if (onOpenDialog && from && to && minDate && maxDate) {
      onOpenDialog(from, to, minDate, maxDate);
    }
  }

  const formatDateRange = () => {
    if (from && to) {
      return `${format(from, "MMM dd, yyyy")} - ${format(to, "MMM dd, yyyy")}`
    } else if (from) {
      return format(from, "MMM dd, yyyy")
    }
    return placeholder
  }

  return (
    <>
      <Button
        variant="outline"
        data-empty={!from}
        disabled={disabled}
        className={`data-[empty=true]:text-muted-foreground w-[300px] justify-start text-left font-normal ${!from ? "text-muted-foreground" : ""}`}
        style={{display: 'flex', alignItems: 'center', gap: '8px'}}
        onClick={handleOpenDialog}
      >
        <CalendarIcon className="h-4 w-4" />
        {formatDateRange()}
      </Button>

    </>
  )
}

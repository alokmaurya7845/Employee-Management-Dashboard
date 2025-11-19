"use client"

import { useState } from "react"
import { LogIn, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/use-toast"
import { Badge } from "@/components/ui/badge"

export function CheckInOutButton() {
  const [isCheckedIn, setIsCheckedIn] = useState(false)
  const [checkInTime, setCheckInTime] = useState<string | null>(null)
  const { toast } = useToast()

  const handleCheckIn = () => {
    const currentTime = new Date().toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
    })

    setIsCheckedIn(true)
    setCheckInTime(currentTime)

    toast({
      title: "Checked In Successfully",
      description: `You checked in at ${currentTime}`,
    })
  }

  const handleCheckOut = () => {
    const currentTime = new Date().toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
    })

    setIsCheckedIn(false)

    toast({
      title: "Checked Out Successfully",
      description: `You checked out at ${currentTime}`,
    })
  }

  return (
    <div className="flex items-center gap-2">
      {isCheckedIn && checkInTime && (
        <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300">
          In since {checkInTime}
        </Badge>
      )}

      <Button
        onClick={isCheckedIn ? handleCheckOut : handleCheckIn}
        className={isCheckedIn ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"}
      >
        {isCheckedIn ? (
          <>
            <LogOut className="mr-2 h-4 w-4" />
            Check Out
          </>
        ) : (
          <>
            <LogIn className="mr-2 h-4 w-4" />
            Check In
          </>
        )}
      </Button>
    </div>
  )
}

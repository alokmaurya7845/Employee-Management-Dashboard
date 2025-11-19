"use client"

import { useState, useEffect } from "react"
import { CalendarIcon, Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/components/ui/use-toast"
import { db } from "@/lib/db"
import type { LeaveApplication, Employee, AttendanceRecord } from "@/lib/types"

interface LeaveApplicationsProps {
  onLeaveUpdate?: (updatedAttendance: AttendanceRecord[]) => void
}

export function LeaveApplications({ onLeaveUpdate }: LeaveApplicationsProps) {
  const [date, setDate] = useState<Date>()
  const [endDate, setEndDate] = useState<Date>()
  const [leaveType, setLeaveType] = useState("")
  const [reason, setReason] = useState("")
  const [leaveApplications, setLeaveApplications] = useState<LeaveApplication[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const { toast } = useToast()

  useEffect(() => {
    const loadData = async () => {
      try {
        const leaveData = await db.getLeaveApplications()
        const employeeData = await db.getEmployees()
        setLeaveApplications(leaveData)
        setEmployees(employeeData)
      } catch (error) {
        console.error("Failed to load leave applications:", error)
      }
    }

    loadData()
  }, [])

  const handleSubmitLeave = async () => {
    if (!date || !leaveType || !reason.trim()) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      })
      return
    }

    try {
      const leaveApplication = {
        employeeId: "current-user", // In real app, use actual user ID
        startDate: date.toISOString().split("T")[0],
        endDate: endDate ? endDate.toISOString().split("T")[0] : date.toISOString().split("T")[0],
        reason: reason.trim(),
        status: "pending" as const,
        type: leaveType as "casual" | "sick" | "annual" | "unpaid",
        appliedOn: new Date().toISOString().split("T")[0],
      }

      await db.applyLeave(leaveApplication)

      // Reload leave applications
      const updatedLeaves = await db.getLeaveApplications()
      setLeaveApplications(updatedLeaves)

      // Reset form
      setDate(undefined)
      setEndDate(undefined)
      setLeaveType("")
      setReason("")

      toast({
        title: "Leave Application Submitted",
        description: "Your leave application has been submitted for approval.",
      })
    } catch (error) {
      console.error("Failed to submit leave application:", error)
      toast({
        title: "Error",
        description: "Failed to submit leave application. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleLeaveAction = async (leaveId: string, action: "approved" | "rejected") => {
    try {
      await db.updateLeaveStatus(leaveId, action, "current-admin") // In real app, use actual admin ID

      // If approved, update attendance records
      if (action === "approved") {
        const leave = leaveApplications.find((l) => l.id === leaveId)
        if (leave) {
          // Create attendance records for leave days
          const startDate = new Date(leave.startDate)
          const endDate = new Date(leave.endDate)
          const attendanceRecords: AttendanceRecord[] = []

          for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            const dateStr = d.toISOString().split("T")[0]
            const attendanceRecord = {
              employeeId: leave.employeeId,
              date: dateStr,
              status: "leave" as const,
              checkIn: null,
              checkOut: null,
              workHours: null,
              isLate: false,
              hasOvertime: false,
              method: "manual" as const,
              notes: `${leave.type} leave - ${leave.reason}`,
            }

            await db.markAttendance(attendanceRecord)
            attendanceRecords.push({
              ...attendanceRecord,
              id: `leave-${Date.now()}-${leave.employeeId}-${dateStr}`,
            })
          }

          // Update parent component if callback provided
          if (onLeaveUpdate) {
            onLeaveUpdate(attendanceRecords)
          }
        }
      }

      // Reload leave applications
      const updatedLeaves = await db.getLeaveApplications()
      setLeaveApplications(updatedLeaves)

      toast({
        title: `Leave ${action.charAt(0).toUpperCase() + action.slice(1)}`,
        description: `The leave application has been ${action}.`,
      })
    } catch (error) {
      console.error(`Failed to ${action} leave:`, error)
      toast({
        title: "Error",
        description: `Failed to ${action} leave application. Please try again.`,
        variant: "destructive",
      })
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card className="md:col-span-1">
        <CardHeader>
          <CardTitle>Apply for Leave</CardTitle>
          <CardDescription>Submit a new leave application</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Leave Type *</label>
            <Select value={leaveType} onValueChange={setLeaveType}>
              <SelectTrigger>
                <SelectValue placeholder="Select leave type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="casual">Casual Leave</SelectItem>
                <SelectItem value="sick">Sick Leave</SelectItem>
                <SelectItem value="annual">Annual Leave</SelectItem>
                <SelectItem value="unpaid">Unpaid Leave</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Start Date *</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={date} onSelect={setDate} initialFocus />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">End Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn("w-full justify-start text-left font-normal", !endDate && "text-muted-foreground")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, "PPP") : <span>Same day</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={endDate} onSelect={setEndDate} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Reason *</label>
            <Textarea
              placeholder="Please provide a reason for your leave"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button className="w-full" onClick={handleSubmitLeave}>
            Submit Application
          </Button>
        </CardFooter>
      </Card>

      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>Leave Applications</CardTitle>
          <CardDescription>Manage and track leave requests</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leaveApplications.map((leave) => {
                const employee = employees.find((emp) => emp.id === leave.employeeId)
                return (
                  <TableRow key={leave.id}>
                    <TableCell className="font-medium">{employee?.name || "Unknown"}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          leave.type === "sick"
                            ? "bg-red-100 text-red-800"
                            : leave.type === "casual"
                              ? "bg-blue-100 text-blue-800"
                              : leave.type === "annual"
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-100 text-gray-800",
                        )}
                      >
                        {leave.type.charAt(0).toUpperCase() + leave.type.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {leave.startDate === leave.endDate ? leave.startDate : `${leave.startDate} to ${leave.endDate}`}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">{leave.reason}</TableCell>
                    <TableCell>
                      <Badge
                        className={cn(
                          leave.status === "approved"
                            ? "bg-green-100 text-green-800"
                            : leave.status === "rejected"
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-100 text-amber-800",
                        )}
                      >
                        {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {leave.status === "pending" && (
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => handleLeaveAction(leave.id, "approved")}
                          >
                            <Check className="h-4 w-4 text-green-500" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => handleLeaveAction(leave.id, "rejected")}
                          >
                            <X className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

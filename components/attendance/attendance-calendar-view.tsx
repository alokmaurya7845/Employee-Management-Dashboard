"use client"

import { useState, useEffect } from "react"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { db } from "@/lib/db"
import type { AttendanceRecord, Employee } from "@/lib/types"

interface AttendanceCalendarViewProps {
  attendanceRecords: AttendanceRecord[]
  employees: Employee[]
}

export function AttendanceCalendarView({ attendanceRecords, employees }: AttendanceCalendarViewProps) {
  const [date, setDate] = useState<Date | undefined>(new Date())
  const [selectedDateAttendance, setSelectedDateAttendance] = useState<AttendanceRecord[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    const loadAttendanceForDate = async () => {
      if (!date) return

      setIsLoading(true)
      try {
        const selectedDate = date.toISOString().split("T")[0]

        // If it's today, use the passed attendance records
        const today = new Date().toISOString().split("T")[0]
        if (selectedDate === today) {
          setSelectedDateAttendance(attendanceRecords)
        } else {
          // Load attendance for the selected date from database
          const dateAttendance = await db.getAttendanceRecords(selectedDate)
          setSelectedDateAttendance(dateAttendance)
        }
      } catch (error) {
        console.error("Failed to load attendance for date:", error)
        setSelectedDateAttendance([])
      } finally {
        setIsLoading(false)
      }
    }

    loadAttendanceForDate()
  }, [date, attendanceRecords])

  // Format the selected date for display
  const formattedDate = date
    ? new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(date)
    : ""

  // Create attendance data with employee details
  const attendanceWithEmployees = employees.map((employee) => {
    const attendanceRecord = selectedDateAttendance.find((record) => record.employeeId === employee.id)

    if (attendanceRecord) {
      return {
        id: employee.id,
        name: employee.name,
        status: attendanceRecord.status,
        checkIn: attendanceRecord.checkIn,
        checkOut: attendanceRecord.checkOut,
        workHours: attendanceRecord.workHours,
        isLate: attendanceRecord.isLate,
      }
    } else {
      // No attendance record found
      return {
        id: employee.id,
        name: employee.name,
        status: "not-recorded" as const,
        checkIn: null,
        checkOut: null,
        workHours: 0,
        isLate: false,
      }
    }
  })

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card className="md:col-span-1">
        <CardHeader>
          <CardTitle>Select Date</CardTitle>
          <CardDescription>View attendance for a specific date</CardDescription>
        </CardHeader>
        <CardContent>
          <Calendar mode="single" selected={date} onSelect={setDate} className="rounded-md border" />
        </CardContent>
      </Card>

      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>Attendance for {formattedDate}</CardTitle>
          <CardDescription>
            {isLoading ? "Loading attendance records..." : "Showing attendance records for all employees"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {selectedDateAttendance.length === 0 && !isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>Attendance not yet recorded for this date.</p>
              <p className="text-sm mt-2">Please select a different date or mark attendance for today.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Check In</TableHead>
                  <TableHead>Check Out</TableHead>
                  <TableHead>Hours</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendanceWithEmployees.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="font-medium">{record.name}</TableCell>
                    <TableCell>
                      {record.status === "present" ? (
                        <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Present</Badge>
                      ) : record.status === "absent" ? (
                        <Badge variant="destructive">Absent</Badge>
                      ) : record.status === "leave" ? (
                        <Badge variant="outline" className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                          On Leave
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-gray-100 text-gray-800 hover:bg-gray-100">
                          Not Recorded
                        </Badge>
                      )}
                      {record.isLate && record.status === "present" && (
                        <Badge variant="outline" className="ml-2 bg-amber-100 text-amber-800 hover:bg-amber-100">
                          Late
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{record.checkIn || "-"}</TableCell>
                    <TableCell>{record.checkOut || "-"}</TableCell>
                    <TableCell>
                      {record.workHours && record.workHours > 0 ? record.workHours.toFixed(2) : "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

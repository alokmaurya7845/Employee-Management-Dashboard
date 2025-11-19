"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { BarChart3 } from "lucide-react"

interface AttendanceChartProps {
  presentCount: number
  absentCount: number
  leaveCount: number
  lateCount: number
}

export function AttendanceChart({ presentCount, absentCount, leaveCount, lateCount }: AttendanceChartProps) {
  const total = presentCount + absentCount + leaveCount
  const presentPercentage = total > 0 ? (presentCount / total) * 100 : 0
  const absentPercentage = total > 0 ? (absentCount / total) * 100 : 0
  const leavePercentage = total > 0 ? (leaveCount / total) * 100 : 0

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <BarChart3 className="mr-2 h-5 w-5" />
          Attendance Overview
        </CardTitle>
        <CardDescription>Today's attendance breakdown</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                Present ({presentCount})
              </span>
              <span>{presentPercentage.toFixed(1)}%</span>
            </div>
            <Progress value={presentPercentage} className="h-2" />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-red-500 mr-2"></div>
                Absent ({absentCount})
              </span>
              <span>{absentPercentage.toFixed(1)}%</span>
            </div>
            <Progress value={absentPercentage} className="h-2 [&>div]:bg-red-500" />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-blue-500 mr-2"></div>
                On Leave ({leaveCount})
              </span>
              <span>{leavePercentage.toFixed(1)}%</span>
            </div>
            <Progress value={leavePercentage} className="h-2 [&>div]:bg-blue-500" />
          </div>

          {lateCount > 0 && (
            <div className="pt-2 border-t">
              <div className="flex justify-between text-sm">
                <span className="flex items-center">
                  <div className="w-3 h-3 rounded-full bg-amber-500 mr-2"></div>
                  Late Arrivals
                </span>
                <span className="font-medium">{lateCount}</span>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4 border-t">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{presentCount}</div>
            <div className="text-xs text-muted-foreground">Present</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{absentCount}</div>
            <div className="text-xs text-muted-foreground">Absent</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-amber-600">{lateCount}</div>
            <div className="text-xs text-muted-foreground">Late</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

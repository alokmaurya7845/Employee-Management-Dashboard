"use client"

import { useState, useEffect } from "react"
import { Download, Calendar, BarChart3, PieChart, TrendingUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { db } from "@/lib/db"
import type { Employee, AttendanceRecord, Task, PayrollRecord, LeaveApplication } from "@/lib/types"
import { useToast } from "@/components/ui/use-toast"

export default function ReportsPage() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([])
  const [leaveApplications, setLeaveApplications] = useState<LeaveApplication[]>([])
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [selectedDepartment, setSelectedDepartment] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    const loadData = async () => {
      try {
        const [employeeData, attendanceData, taskData, payrollData, leaveData] = await Promise.all([
          db.getEmployees(),
          db.getAttendanceRecords(),
          db.getTasks(),
          db.getPayrollRecords(),
          db.getLeaveApplications(),
        ])

        setEmployees(employeeData)
        setAttendanceRecords(attendanceData)
        setTasks(taskData)
        setPayrollRecords(payrollData)
        setLeaveApplications(leaveData)
      } catch (error) {
        console.error("Failed to load reports data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ]

  const departments = ["all", ...new Set(employees.map((emp) => emp.department))]

  // Filter data based on selected filters
  const filteredEmployees =
    selectedDepartment === "all" ? employees : employees.filter((emp) => emp.department === selectedDepartment)

  const filteredPayroll = payrollRecords.filter(
    (record) =>
      record.month === selectedMonth &&
      record.year === selectedYear &&
      (selectedDepartment === "all" ||
        employees.find((emp) => emp.id === record.employeeId)?.department === selectedDepartment),
  )

  // Calculate attendance statistics
  const totalAttendanceRecords = attendanceRecords.length
  const presentRecords = attendanceRecords.filter((record) => record.status === "present").length
  const absentRecords = attendanceRecords.filter((record) => record.status === "absent").length
  const leaveRecords = attendanceRecords.filter((record) => record.status === "leave").length
  const attendanceRate = totalAttendanceRecords > 0 ? (presentRecords / totalAttendanceRecords) * 100 : 0

  // Calculate task statistics
  const totalTasks = tasks.length
  const completedTasks = tasks.filter((task) => task.status === "done").length
  const pendingTasks = tasks.filter((task) => task.status === "todo").length
  const inProgressTasks = tasks.filter((task) => task.status === "in-progress").length
  const overdueTasks = tasks.filter((task) => {
    const dueDate = new Date(task.dueDate)
    const today = new Date()
    return task.status !== "done" && dueDate < today
  }).length

  // Calculate payroll statistics
  const totalPayroll = filteredPayroll.reduce((sum, record) => sum + record.netSalary, 0)
  const avgSalary = filteredPayroll.length > 0 ? totalPayroll / filteredPayroll.length : 0

  // Calculate leave statistics
  const totalLeaves = leaveApplications.length
  const approvedLeaves = leaveApplications.filter((leave) => leave.status === "approved").length
  const pendingLeaves = leaveApplications.filter((leave) => leave.status === "pending").length
  const rejectedLeaves = leaveApplications.filter((leave) => leave.status === "rejected").length

  const handleExportReport = (reportType: string) => {
    let csvData: string[][] = []
    let filename = ""

    switch (reportType) {
      case "payroll":
        csvData = [
          ["Employee", "Department", "Base Salary", "Overtime", "Bonus", "Deductions", "Net Salary", "Status"],
          ...filteredPayroll.map((record) => {
            const employee = employees.find((emp) => emp.id === record.employeeId)
            return [
              employee?.name || "Unknown",
              employee?.department || "Unknown",
              record.baseSalary.toString(),
              record.overtimeAmount.toString(),
              record.bonus.toString(),
              (record.tax + record.providentFund).toString(),
              record.netSalary.toString(),
              record.status,
            ]
          }),
        ]
        filename = `payroll-report-${months[selectedMonth - 1]}-${selectedYear}.csv`
        break

      case "attendance":
        csvData = [
          ["Employee", "Department", "Date", "Status", "Check In", "Check Out", "Hours"],
          ...attendanceRecords.map((record) => {
            const employee = employees.find((emp) => emp.id === record.employeeId)
            return [
              employee?.name || "Unknown",
              employee?.department || "Unknown",
              record.date,
              record.status,
              record.checkIn || "",
              record.checkOut || "",
              record.workHours?.toString() || "",
            ]
          }),
        ]
        filename = `attendance-report-${new Date().toISOString().split("T")[0]}.csv`
        break

      case "tasks":
        csvData = [
          ["Task", "Assigned To", "Priority", "Status", "Due Date", "Category"],
          ...tasks.map((task) => {
            const employee = employees.find((emp) => emp.id === task.assignedTo)
            return [task.title, employee?.name || "Unknown", task.priority, task.status, task.dueDate, task.category]
          }),
        ]
        filename = `tasks-report-${new Date().toISOString().split("T")[0]}.csv`
        break

      case "leaves":
        csvData = [
          ["Employee", "Leave Type", "Start Date", "End Date", "Reason", "Status"],
          ...leaveApplications.map((leave) => {
            const employee = employees.find((emp) => emp.id === leave.employeeId)
            return [employee?.name || "Unknown", leave.type, leave.startDate, leave.endDate, leave.reason, leave.status]
          }),
        ]
        filename = `leave-report-${new Date().toISOString().split("T")[0]}.csv`
        break
    }

    const csvContent = csvData.map((row) => row.join(",")).join("\n")
    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
    window.URL.revokeObjectURL(url)

    toast({
      title: "Export Successful",
      description: `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} report has been exported.`,
    })
  }

  return (
    <div className="container py-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold">Reports & Analytics</h1>
          <p className="text-muted-foreground">Comprehensive reports and insights</p>
        </div>

        <div className="flex items-center gap-2">
          <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(Number.parseInt(value))}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((month, index) => (
                <SelectItem key={index} value={(index + 1).toString()}>
                  {month}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(Number.parseInt(value))}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2026">2026</SelectItem>
            </SelectContent>
          </Select>

          <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {departments.map((dept) => (
                <SelectItem key={dept} value={dept}>
                  {dept === "all" ? "All Departments" : dept}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center">
              <BarChart3 className="mr-2 h-5 w-5 text-blue-500" />
              Attendance Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{attendanceRate.toFixed(1)}%</div>
            <p className="text-muted-foreground text-sm">overall attendance</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center">
              <TrendingUp className="mr-2 h-5 w-5 text-green-500" />
              Task Completion
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0}%
            </div>
            <p className="text-muted-foreground text-sm">tasks completed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center">
              <PieChart className="mr-2 h-5 w-5 text-purple-500" />
              Total Payroll
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">₹{totalPayroll.toLocaleString()}</div>
            <p className="text-muted-foreground text-sm">for {months[selectedMonth - 1]}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center">
              <Calendar className="mr-2 h-5 w-5 text-amber-500" />
              Leave Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{pendingLeaves}</div>
            <p className="text-muted-foreground text-sm">pending approval</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="payroll" className="w-full">
        <TabsList className="grid grid-cols-4 w-full max-w-md mb-6">
          <TabsTrigger value="payroll">Payroll</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="leaves">Leaves</TabsTrigger>
        </TabsList>

        <TabsContent value="payroll" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Payroll Report</h2>
            <Button onClick={() => handleExportReport("payroll")}>
              <Download className="mr-2 h-4 w-4" />
              Export PDF
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Payroll Summary</CardTitle>
                <CardDescription>Monthly payroll breakdown</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Total Employees</span>
                    <span className="font-medium">{filteredPayroll.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Average Salary</span>
                    <span className="font-medium">₹{avgSalary.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Total Payroll</span>
                    <span className="font-medium">₹{totalPayroll.toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Department Breakdown</CardTitle>
                <CardDescription>Payroll by department</CardDescription>
              </CardHeader>
              <CardContent>
                {departments
                  .filter((dept) => dept !== "all")
                  .map((department) => {
                    const deptPayroll = filteredPayroll.filter((record) => {
                      const employee = employees.find((emp) => emp.id === record.employeeId)
                      return employee?.department === department
                    })
                    const deptTotal = deptPayroll.reduce((sum, record) => sum + record.netSalary, 0)
                    const percentage = totalPayroll > 0 ? (deptTotal / totalPayroll) * 100 : 0

                    return (
                      <div key={department} className="space-y-2 mb-4">
                        <div className="flex justify-between text-sm">
                          <span>{department}</span>
                          <span className="font-medium">₹{deptTotal.toLocaleString()}</span>
                        </div>
                        <Progress value={percentage} className="h-2" />
                      </div>
                    )
                  })}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Detailed Payroll Records</CardTitle>
              <CardDescription>
                Individual employee payroll for {months[selectedMonth - 1]} {selectedYear}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Base Salary</TableHead>
                    <TableHead>Overtime</TableHead>
                    <TableHead>Bonus</TableHead>
                    <TableHead>Deductions</TableHead>
                    <TableHead>Net Salary</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPayroll.map((record) => {
                    const employee = employees.find((emp) => emp.id === record.employeeId)
                    return (
                      <TableRow key={record.id}>
                        <TableCell className="font-medium">{employee?.name}</TableCell>
                        <TableCell>{employee?.department}</TableCell>
                        <TableCell>₹{record.baseSalary.toLocaleString()}</TableCell>
                        <TableCell>₹{record.overtimeAmount.toLocaleString()}</TableCell>
                        <TableCell>₹{record.bonus.toLocaleString()}</TableCell>
                        <TableCell>₹{(record.tax + record.providentFund).toLocaleString()}</TableCell>
                        <TableCell className="font-medium">₹{record.netSalary.toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge
                            className={
                              record.status === "paid"
                                ? "bg-green-100 text-green-800"
                                : record.status === "processed"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-amber-100 text-amber-800"
                            }
                          >
                            {record.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Attendance Report</h2>
            <Button onClick={() => handleExportReport("attendance")}>
              <Download className="mr-2 h-4 w-4" />
              Export Excel
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Attendance Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="flex items-center">
                      <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                      Present
                    </span>
                    <span className="font-medium">{presentRecords}</span>
                  </div>
                  <Progress value={(presentRecords / totalAttendanceRecords) * 100} className="h-2" />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="flex items-center">
                      <div className="w-3 h-3 rounded-full bg-red-500 mr-2"></div>
                      Absent
                    </span>
                    <span className="font-medium">{absentRecords}</span>
                  </div>
                  <Progress value={(absentRecords / totalAttendanceRecords) * 100} className="h-2 [&>div]:bg-red-500" />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="flex items-center">
                      <div className="w-3 h-3 rounded-full bg-blue-500 mr-2"></div>
                      On Leave
                    </span>
                    <span className="font-medium">{leaveRecords}</span>
                  </div>
                  <Progress value={(leaveRecords / totalAttendanceRecords) * 100} className="h-2 [&>div]:bg-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Department Attendance</CardTitle>
              </CardHeader>
              <CardContent>
                {departments
                  .filter((dept) => dept !== "all")
                  .map((department) => {
                    const deptEmployees = employees.filter((emp) => emp.department === department)
                    const deptAttendance = attendanceRecords.filter((record) => {
                      const employee = employees.find((emp) => emp.id === record.employeeId)
                      return employee?.department === department && record.status === "present"
                    })
                    const deptTotal = attendanceRecords.filter((record) => {
                      const employee = employees.find((emp) => emp.id === record.employeeId)
                      return employee?.department === department
                    })
                    const deptRate = deptTotal.length > 0 ? (deptAttendance.length / deptTotal.length) * 100 : 0

                    return (
                      <div key={department} className="space-y-2 mb-4">
                        <div className="flex justify-between text-sm">
                          <span>{department}</span>
                          <span className="font-medium">{deptRate.toFixed(1)}%</span>
                        </div>
                        <Progress value={deptRate} className="h-2" />
                      </div>
                    )
                  })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Attendance Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{attendanceRate.toFixed(1)}%</div>
                    <div className="text-sm text-muted-foreground">Overall Rate</div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <div className="text-lg font-bold">{presentRecords}</div>
                      <div className="text-xs text-muted-foreground">Present</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold">{absentRecords}</div>
                      <div className="text-xs text-muted-foreground">Absent</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="tasks" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Task Report</h2>
            <Button onClick={() => handleExportReport("tasks")}>
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Total Tasks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalTasks}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Completed</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{completedTasks}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">In Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">{inProgressTasks}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Overdue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{overdueTasks}</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Task Status Overview</CardTitle>
              <CardDescription>Current status of all assigned tasks</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Category</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.slice(0, 10).map((task) => {
                    const employee = employees.find((emp) => emp.id === task.assignedTo)
                    const isOverdue = new Date(task.dueDate) < new Date() && task.status !== "done"

                    return (
                      <TableRow key={task.id}>
                        <TableCell className="font-medium">{task.title}</TableCell>
                        <TableCell>{employee?.name}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              task.priority === "urgent"
                                ? "border-red-200 text-red-800"
                                : task.priority === "high"
                                  ? "border-orange-200 text-orange-800"
                                  : task.priority === "medium"
                                    ? "border-yellow-200 text-yellow-800"
                                    : "border-green-200 text-green-800"
                            }
                          >
                            {task.priority}
                          </Badge>
                        </TableCell>
                        <TableCell className={isOverdue ? "text-red-600 font-medium" : ""}>
                          {new Date(task.dueDate).toLocaleDateString()}
                          {isOverdue && " (Overdue)"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              task.status === "done"
                                ? "bg-green-100 text-green-800"
                                : task.status === "in-progress"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-gray-100 text-gray-800"
                            }
                          >
                            {task.status.replace("-", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell>{task.category}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leaves" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Leave Report</h2>
            <Button onClick={() => handleExportReport("leaves")}>
              <Download className="mr-2 h-4 w-4" />
              Export PDF
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Total Requests</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalLeaves}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Approved</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{approvedLeaves}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Pending</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600">{pendingLeaves}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Rejected</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{rejectedLeaves}</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Leave Applications</CardTitle>
              <CardDescription>Recent leave requests and their status</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Leave Type</TableHead>
                    <TableHead>Start Date</TableHead>
                    <TableHead>End Date</TableHead>
                    <TableHead>Days</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaveApplications.map((leave) => {
                    const employee = employees.find((emp) => emp.id === leave.employeeId)
                    const startDate = new Date(leave.startDate)
                    const endDate = new Date(leave.endDate)
                    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1

                    return (
                      <TableRow key={leave.id}>
                        <TableCell className="font-medium">{employee?.name}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              leave.type === "sick"
                                ? "bg-red-100 text-red-800"
                                : leave.type === "casual"
                                  ? "bg-blue-100 text-blue-800"
                                  : leave.type === "annual"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-gray-100 text-gray-800"
                            }
                          >
                            {leave.type}
                          </Badge>
                        </TableCell>
                        <TableCell>{startDate.toLocaleDateString()}</TableCell>
                        <TableCell>{endDate.toLocaleDateString()}</TableCell>
                        <TableCell>{days}</TableCell>
                        <TableCell className="max-w-xs truncate">{leave.reason}</TableCell>
                        <TableCell>
                          <Badge
                            className={
                              leave.status === "approved"
                                ? "bg-green-100 text-green-800"
                                : leave.status === "rejected"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-amber-100 text-amber-800"
                            }
                          >
                            {leave.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

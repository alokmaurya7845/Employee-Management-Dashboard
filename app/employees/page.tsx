"use client"

import { useState, useEffect } from "react"
import { Plus, Search, Filter, Download, Eye, Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { db } from "@/lib/db"
import type { Employee } from "@/lib/types"
import { AddEditEmployeeDialog } from "@/components/employees/add-edit-employee-dialog"
import { EmployeeDetailsDialog } from "@/components/employees/employee-details-dialog"
import { useToast } from "@/components/ui/use-toast"

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDetailsDialog, setShowDetailsDialog] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const employeeData = await db.getEmployees()
        setEmployees(employeeData)
        setFilteredEmployees(employeeData)
      } catch (error) {
        console.error("Failed to load employees:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadEmployees()
  }, [])

  // Filter employees based on search term
  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredEmployees(employees)
    } else {
      const filtered = employees.filter(
        (employee) =>
          employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          employee.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          employee.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
          employee.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
          employee.id.toLowerCase().includes(searchTerm.toLowerCase()),
      )
      setFilteredEmployees(filtered)
    }
  }, [searchTerm, employees])

  const handleAddEmployee = async (employeeData: Omit<Employee, "id">) => {
    try {
      await db.addEmployee(employeeData)
      const updatedEmployees = await db.getEmployees()
      setEmployees(updatedEmployees)
      setShowAddDialog(false)
      toast({
        title: "Employee Added",
        description: "New employee has been successfully added.",
      })
    } catch (error) {
      console.error("Failed to add employee:", error)
      toast({
        title: "Error",
        description: "Failed to add employee. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleEditEmployee = async (employeeData: Partial<Employee>) => {
    if (!selectedEmployee) return

    try {
      await db.updateEmployee(selectedEmployee.id, employeeData)
      const updatedEmployees = await db.getEmployees()
      setEmployees(updatedEmployees)
      setShowEditDialog(false)
      setSelectedEmployee(null)
      toast({
        title: "Employee Updated",
        description: "Employee information has been successfully updated.",
      })
    } catch (error) {
      console.error("Failed to update employee:", error)
      toast({
        title: "Error",
        description: "Failed to update employee. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteEmployee = async (employeeId: string) => {
    try {
      // In a real app, you would call an API to delete from the database
      setEmployees((prevEmployees) => prevEmployees.filter((emp) => emp.id !== employeeId))
      toast({
        title: "Employee Deleted",
        description: "Employee has been successfully removed.",
      })
    } catch (error) {
      console.error("Failed to delete employee:", error)
      toast({
        title: "Error",
        description: "Failed to delete employee. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleViewEmployee = (employee: Employee) => {
    setSelectedEmployee(employee)
    setShowDetailsDialog(true)
  }

  const handleEditClick = (employee: Employee) => {
    setSelectedEmployee(employee)
    setShowEditDialog(true)
  }

  const handleExport = () => {
    const csvData = [
      ["Employee ID", "Name", "Position", "Department", "Email", "Phone", "Joining Date", "Salary", "Status"],
      ...filteredEmployees.map((emp) => [
        emp.id,
        emp.name,
        emp.position,
        emp.department,
        emp.email,
        emp.phone,
        emp.joiningDate,
        emp.salary.toString(),
        emp.isActive ? "Active" : "Inactive",
      ]),
    ]

    const csvContent = csvData.map((row) => row.join(",")).join("\n")
    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `employees-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)

    toast({
      title: "Export Successful",
      description: "Employee data has been exported to CSV file.",
    })
  }

  return (
    <div className="container py-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold">Employee Management</h1>
          <p className="text-muted-foreground">Manage employee information and records</p>
        </div>

        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add New Employee
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Total Employees</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{employees.length}</div>
            <p className="text-muted-foreground text-sm">registered employees</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{employees.filter((emp) => emp.isActive).length}</div>
            <p className="text-muted-foreground text-sm">currently active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Departments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{new Set(employees.map((emp) => emp.department)).size}</div>
            <p className="text-muted-foreground text-sm">different departments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">New This Month</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              {
                employees.filter((emp) => {
                  const joinDate = new Date(emp.joiningDate)
                  const currentMonth = new Date().getMonth()
                  const currentYear = new Date().getFullYear()
                  return joinDate.getMonth() === currentMonth && joinDate.getFullYear() === currentYear
                }).length
              }
            </div>
            <p className="text-muted-foreground text-sm">joined this month</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Actions */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search employees..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button variant="outline" className="sm:w-auto">
          <Filter className="mr-2 h-4 w-4" />
          Filter
        </Button>
        <Button variant="outline" className="sm:w-auto" onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" />
          Export
        </Button>
      </div>

      {/* Employee Table */}
      <Card>
        <CardHeader>
          <CardTitle>Employee List</CardTitle>
          <CardDescription>
            Showing {filteredEmployees.length} of {employees.length} employees
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Position</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Joining Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployees.map((employee) => (
                <TableRow key={employee.id}>
                  <TableCell className="font-medium">{employee.id}</TableCell>
                  <TableCell>{employee.name}</TableCell>
                  <TableCell>{employee.position}</TableCell>
                  <TableCell>{employee.department}</TableCell>
                  <TableCell>{employee.email}</TableCell>
                  <TableCell>{employee.phone}</TableCell>
                  <TableCell>{new Date(employee.joiningDate).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Badge className={employee.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                      {employee.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" onClick={() => handleViewEmployee(employee)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleEditClick(employee)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteEmployee(employee.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialogs */}
      <AddEditEmployeeDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onSubmit={handleAddEmployee}
        mode="add"
      />

      <AddEditEmployeeDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        onSubmit={handleEditEmployee}
        mode="edit"
        employee={selectedEmployee}
      />

      <EmployeeDetailsDialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog} employee={selectedEmployee} />
    </div>
  )
}

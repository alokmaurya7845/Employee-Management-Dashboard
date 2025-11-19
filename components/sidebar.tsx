"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Clock, DollarSign, CheckSquare, Users, Settings, Home, Menu, X, BarChart3 } from "lucide-react"

export default function Sidebar() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [isHovered, setIsHovered] = useState(false)

  const routes = [
    { name: "Dashboard", path: "/", icon: Home },
    { name: "Attendance", path: "/attendance", icon: Clock },
    { name: "Payroll", path: "/payroll", icon: DollarSign },
    { name: "Tasks", path: "/tasks", icon: CheckSquare },
    { name: "Employees", path: "/employees", icon: Users },
    { name: "Reports", path: "/reports", icon: BarChart3 },
    { name: "Settings", path: "/settings", icon: Settings },
  ]

  return (
    <>
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 md:hidden"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </Button>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 bg-background border-r transform transition-all duration-300 ease-in-out md:relative md:translate-x-0",
          isOpen ? "translate-x-0 w-64" : "-translate-x-full md:translate-x-0",
          isHovered ? "w-64" : "w-16",
        )}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="flex flex-col h-full">
          <div className={cn("p-4 border-b transition-all duration-300", isHovered ? "px-4" : "px-2")}>
            <div className="flex items-center">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                P
              </div>
              <h2
                className={cn(
                  "text-xl font-bold ml-3 transition-all duration-300 overflow-hidden whitespace-nowrap",
                  isHovered ? "opacity-100 w-auto" : "opacity-0 w-0",
                )}
              >
                Pharmacy Manager
              </h2>
            </div>
          </div>

          <nav className="flex-1 p-2 space-y-1">
            {routes.map((route) => {
              const Icon = route.icon
              const isActive = pathname === route.path
              return (
                <Link key={route.path} href={route.path} onClick={() => setIsOpen(false)}>
                  <div
                    className={cn(
                      "flex items-center rounded-lg px-3 py-3 text-sm transition-all duration-200 group relative",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-md"
                        : "hover:bg-accent hover:text-accent-foreground hover:shadow-sm",
                      !isHovered && "justify-center",
                    )}
                  >
                    <Icon className={cn("h-5 w-5 flex-shrink-0", isActive && "text-primary-foreground")} />
                    <span
                      className={cn(
                        "ml-3 transition-all duration-300 overflow-hidden whitespace-nowrap",
                        isHovered ? "opacity-100 w-auto" : "opacity-0 w-0",
                      )}
                    >
                      {route.name}
                    </span>

                    {/* Tooltip for collapsed state */}
                    {!isHovered && (
                      <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 whitespace-nowrap">
                        {route.name}
                      </div>
                    )}
                  </div>
                </Link>
              )
            })}
          </nav>

          <div className={cn("p-4 border-t transition-all duration-300", !isHovered && "px-2")}>
            <div className="flex items-center">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
                A
              </div>
              <div
                className={cn(
                  "ml-3 transition-all duration-300 overflow-hidden",
                  isHovered ? "opacity-100 w-auto" : "opacity-0 w-0",
                )}
              >
                <p className="text-sm font-medium whitespace-nowrap">Admin User</p>
                <p className="text-xs text-muted-foreground whitespace-nowrap">admin@pharmacy.com</p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}

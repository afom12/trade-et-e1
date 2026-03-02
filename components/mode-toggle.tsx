"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function ModeToggle() {
  const { setTheme } = useTheme()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 rounded-xl border-slate-300/90 bg-white text-slate-700 backdrop-blur-sm hover:bg-slate-100 dark:border-white/15 dark:bg-[#1a1f2a] dark:text-slate-100 dark:hover:bg-[#222938]"
        >
          <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 text-slate-700 transition-all dark:-rotate-90 dark:scale-0 dark:text-slate-100" />
          <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 text-slate-700 transition-all dark:rotate-0 dark:scale-100 dark:text-slate-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-background/80 backdrop-blur-xl border-border/50 rounded-xl p-1">
        <DropdownMenuItem onClick={() => setTheme("light")} className="rounded-lg font-medium cursor-pointer">
          Light
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("dark")} className="rounded-lg font-medium cursor-pointer">
          Dark
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("system")} className="rounded-lg font-medium cursor-pointer">
          System
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BookOpen, GraduationCap, Zap, User, Lock } from "lucide-react"

export default function Home() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const handleTeacherLogin = (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    // Simulate login delay
    setTimeout(() => {
      router.push("/teacher")
    }, 800)
  }

  const handleStudentLogin = (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setTimeout(() => {
      router.push("/student")
    }, 800)
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-background via-muted/50 to-background p-6 relative overflow-hidden">
      {/* Background Blobs */}
      <div className="absolute top-0 -left-4 w-72 h-72 bg-primary/30 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
      <div className="absolute top-0 -right-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
      <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>

      <div className="text-center space-y-4 mb-8 relative z-10 animate-fade-in">
        <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-primary/10 text-primary hover:bg-primary/20">
          <Zap className="w-3 h-3 mr-1" /> AI Grading System V2.0
        </div>
        <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
          Welcome Back
        </h1>
        <p className="text-muted-foreground">Select your role to continue.</p>
      </div>

      <Card className="w-full max-w-md glass shadow-2xl relative z-10 border-t-4 border-t-primary animate-fade-in">
        <Tabs defaultValue="teacher" className="w-full">
          <CardHeader className="pb-0">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="teacher">Teacher</TabsTrigger>
              <TabsTrigger value="student">Student</TabsTrigger>
            </TabsList>
          </CardHeader>

          <CardContent className="pt-6">
            <TabsContent value="teacher">
              <form onSubmit={handleTeacherLogin} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none">Teacher ID</label>
                  <div className="relative">
                    <User className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input type="text" placeholder="teacher-1" defaultValue="teacher-1" required className="pl-9 bg-background/50" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input type="password" placeholder="••••••••" defaultValue="password" required className="pl-9 bg-background/50" />
                  </div>
                </div>
                <Button className="w-full mt-2" size="lg" disabled={loading}>
                  {loading ? "Logging in..." : "Login as Teacher"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="student">
              <form onSubmit={handleStudentLogin} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none">Student ID</label>
                  <div className="relative">
                    <GraduationCap className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input type="text" placeholder="STU-001" defaultValue="STU-001" required className="pl-9 bg-background/50" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none">Access Code</label>
                  <div className="relative">
                    <Lock className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input type="password" placeholder="••••••••" required className="pl-9 bg-background/50" />
                  </div>
                </div>
                <Button className="w-full mt-2" variant="secondary" size="lg" disabled={loading}>
                  {loading ? "Logging in..." : "Login as Student"}
                </Button>
              </form>
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>

      <p className="mt-8 text-center text-sm text-muted-foreground relative z-10">
        Powered by Generative AI & OCR Technology
      </p>
    </main>
  )
}

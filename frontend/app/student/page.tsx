"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { apiClient } from "../api/client"
import { GraduationCap, ArrowRight, FileText, CheckCircle2, Clock } from "lucide-react"

export default function StudentDashboard() {
    const [studentId, setStudentId] = useState("")
    const [submissions, setSubmissions] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [hasSearched, setHasSearched] = useState(false)

    async function handleLogin(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        try {
            const data = await apiClient.getStudentSubmissions(studentId)
            console.log("DEBUG: Submissions Data:", data)
            setSubmissions(data)
            setHasSearched(true)
        } catch (err) {
            alert("Failed to fetch results")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background p-8">
            <div className="container mx-auto max-w-5xl">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                            Student Portal
                        </h1>
                        <p className="text-muted-foreground mt-2">Access your graded answer scripts and AI feedback.</p>
                    </div>
                    {submissions.length > 0 && (
                        <Button variant="outline" onClick={() => { setSubmissions([]); setHasSearched(false); }} className="gap-2">
                            Change Student ID
                        </Button>
                    )}
                </div>

                {!hasSearched ? (
                    <Card className="max-w-md mx-auto glass shadow-xl border-t-4 border-t-primary animate-fade-in mt-12">
                        <CardHeader className="text-center pb-2">
                            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                                <GraduationCap className="w-8 h-8 text-primary" />
                            </div>
                            <CardTitle className="text-2xl">View Your Results</CardTitle>
                            <CardDescription>Enter your Student ID to retrieve your graded papers.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleLogin} className="space-y-4">
                                <div className="space-y-2">
                                    <Input
                                        placeholder="Enter Student ID (e.g. STU-001)"
                                        value={studentId}
                                        onChange={e => setStudentId(e.target.value)}
                                        required
                                        className="bg-background/50 h-11 text-center font-mono placeholder:font-sans"
                                    />
                                </div>
                                <Button className="w-full text-base" size="lg" disabled={loading}>
                                    {loading ? "Searching..." : "View Dashboard"}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-8 animate-fade-in">
                        <div className="flex items-center space-x-4 bg-primary/5 p-4 rounded-xl border border-primary/10">
                            <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-lg">
                                {studentId.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold">Welcome Back, Student {studentId}</h2>
                                <p className="text-sm text-muted-foreground">You have {submissions.length} graded submission{submissions.length !== 1 && 's'}.</p>
                            </div>
                        </div>

                        {submissions.length === 0 ? (
                            <div className="text-center py-12 border-2 border-dashed rounded-xl">
                                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                                <h3 className="text-lg font-medium">No Submissions Found</h3>
                                <p className="text-muted-foreground">We couldn't find any graded papers for ID "{studentId}".</p>
                            </div>
                        ) : (
                            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                                {submissions.map((sub) => (
                                    <Link key={sub.id} href={`/student/submission/${sub.id}`} className="group">
                                        <Card className="h-full glass hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 overflow-hidden">
                                            <div className={`h-2 w-full ${sub.status === 'graded' ? 'bg-green-500' : 'bg-yellow-400'}`} />
                                            <CardHeader className="pb-3">
                                                <div className="flex justify-between items-start mb-2">
                                                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1 ${sub.status === 'graded' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                                        }`}>
                                                        {sub.status === 'graded' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                                        {sub.status.toUpperCase()}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground font-mono bg-muted/50 px-1.5 py-0.5 rounded">
                                                        {new Date(sub.submitted_at).toLocaleDateString()}
                                                    </span>
                                                </div>
                                                <CardTitle className="text-lg line-clamp-1">{sub.student_name}</CardTitle>
                                                <CardDescription className="line-clamp-1">Exam ID: {sub.exam_id}</CardDescription>
                                            </CardHeader>
                                            <CardContent>
                                                <div className="mt-2 flex items-baseline justify-between">
                                                    <div>
                                                        <span className="text-3xl font-bold text-primary">
                                                            {sub.result?.total_score !== undefined ? sub.result.total_score : "-"}
                                                        </span>
                                                        <span className="text-sm text-muted-foreground font-medium ml-1">
                                                            / {sub.result?.max_score || 10}
                                                        </span>
                                                    </div>
                                                    <Button variant="ghost" size="sm" className="group-hover:translate-x-1 transition-transform p-0 h-auto font-normal text-primary">
                                                        View Details <ArrowRight className="w-4 h-4 ml-1" />
                                                    </Button>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

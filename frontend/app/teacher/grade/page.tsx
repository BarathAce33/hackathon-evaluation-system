"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { apiClient } from "../../api/client"
import { ArrowLeft, Upload, FileText, CheckCircle2, AlertCircle, HelpCircle } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

export default function GradePage() {
    const [loading, setLoading] = useState(false)
    const [result, setResult] = useState<any>(null)
    const [exams, setExams] = useState<any[]>([])
    const [selectedExamId, setSelectedExamId] = useState("")

    useEffect(() => {
        apiClient.getExams().then(data => {
            setExams(data || [])
        }).catch(err => console.error("Failed to fetch exams", err))
    }, [])

    async function handleGrade(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        setResult(null)

        const formData = new FormData(e.currentTarget)
        const examId = selectedExamId
        const studentId = formData.get("student_id") as string
        const studentName = formData.get("student_name") as string
        const questionFile = (e.currentTarget.elements.namedItem("question_file") as HTMLInputElement).files?.[0]
        const file = (e.currentTarget.elements.namedItem("file") as HTMLInputElement).files?.[0]

        if (!file || !questionFile || !examId) {
            alert("Please select an exam and upload all files.")
            setLoading(false)
            return
        }

        try {
            const res = await apiClient.gradeSubmission(examId, studentId, studentName, file, questionFile)
            setResult(res)
        } catch (error: any) {
            console.error(error)
            alert(`Grading Failed: ${error.message}`)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background p-8">
            <div className="container mx-auto max-w-4xl">
                <Link href="/teacher" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary mb-6 transition-colors">
                    <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
                </Link>

                <div className="mb-8">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">Grade Answer Script</h1>
                    <p className="text-muted-foreground mt-2">AI-powered evaluation with strictness control.</p>
                </div>

                <div className="grid gap-8 lg:grid-cols-[1fr,1.2fr]">
                    <div className="space-y-6">
                        <Card className="glass shadow-xl border-t-4 border-t-purple-500 animate-fade-in">
                            <CardHeader>
                                <CardTitle className="flex items-center text-lg">
                                    <Upload className="w-5 h-5 mr-2 text-purple-600" />
                                    Submission Details
                                </CardTitle>
                                <CardDescription>Upload files for analysis.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleGrade} className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Select Exam</label>
                                        <select
                                            className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                            value={selectedExamId}
                                            onChange={(e) => setSelectedExamId(e.target.value)}
                                            required
                                        >
                                            <option value="" disabled>-- Select Exam --</option>
                                            {exams.map((exam: any) => (
                                                <option key={exam.id} value={exam.id}>{exam.title}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">Student ID</label>
                                            <Input name="student_id" placeholder="e.g. STU-001" required className="bg-background/50" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">Student Name</label>
                                            <Input name="student_name" placeholder="Name" required className="bg-background/50" />
                                        </div>
                                    </div>

                                    <div className="p-4 border border-dashed rounded-lg bg-background/30 hover:bg-background/50 transition-colors">
                                        <label className="block text-sm font-medium mb-2 flex items-center">
                                            <HelpCircle className="w-4 h-4 mr-1.5 text-blue-500" /> Question File
                                        </label>
                                        <Input type="file" name="question_file" accept="image/*,application/pdf" required className="text-xs" />
                                    </div>

                                    <div className="p-4 border border-dashed rounded-lg bg-background/30 hover:bg-background/50 transition-colors">
                                        <label className="block text-sm font-medium mb-2 flex items-center">
                                            <FileText className="w-4 h-4 mr-1.5 text-green-500" /> Answer Script
                                        </label>
                                        <Input type="file" name="file" accept="image/*,application/pdf" required className="text-xs" />
                                    </div>

                                    <Button type="submit" className="w-full mt-2" disabled={loading} size="lg">
                                        {loading ? "AI Analyzing..." : "Grade Script"}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6">
                        {result ? (
                            <Card className="glass shadow-xl border-t-4 border-t-green-500 animate-fade-in">
                                <CardHeader className="bg-green-50/30 pb-4">
                                    <CardTitle className="text-green-800 flex items-center justify-between">
                                        <span>Grading Complete</span>
                                        <span className="text-sm font-normal text-muted-foreground px-2 py-1 bg-white/50 rounded border">ID: {result.id?.slice(0, 8)}</span>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="pt-6 space-y-6">
                                    <div className="flex items-center justify-between p-4 bg-background/50 rounded-xl border">
                                        <span className="text-muted-foreground font-medium">Total Score</span>
                                        <div className="flex items-baseline">
                                            <span className="text-4xl font-bold text-primary">{result.result?.total_score}</span>
                                            <span className="text-lg text-muted-foreground ml-1">/ {result.result?.max_score}</span>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <h4 className="font-semibold flex items-center text-sm text-foreground/80">
                                            <FileText className="w-4 h-4 mr-2" /> Overall Feedback
                                        </h4>
                                        <div className="p-4 rounded-lg bg-blue-50/50 border border-blue-100 text-sm leading-relaxed text-blue-900">
                                            {result.result?.overall_feedback}
                                        </div>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="space-y-2">
                                            <h4 className="font-semibold flex items-center text-sm text-red-600">
                                                <AlertCircle className="w-4 h-4 mr-2" /> Missing Concepts
                                            </h4>
                                            <ul className="space-y-1.5">
                                                {result.result?.question_feedback?.[0]?.missing_concepts?.map((c: string, i: number) => (
                                                    <li key={i} className="text-xs px-2.5 py-1.5 bg-red-50 text-red-700 rounded border border-red-100 flex items-start">
                                                        <span className="mr-1.5">•</span> {c}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                        <div className="space-y-2">
                                            <h4 className="font-semibold flex items-center text-sm text-green-600">
                                                <CheckCircle2 className="w-4 h-4 mr-2" /> Improvements
                                            </h4>
                                            <div className="p-3 rounded-lg bg-green-50 text-xs text-green-800 border border-green-100 leading-relaxed">
                                                {result.result?.question_feedback?.[0]?.improvement_suggestion}
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="h-full min-h-[400px] flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-8 text-center text-muted-foreground bg-background/20">
                                <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                                    <Upload className="w-8 h-8 opacity-50" />
                                </div>
                                <h3 className="font-semibold text-lg mb-1">No Result Yet</h3>
                                <p className="max-w-xs text-sm">Select an exam and upload a student submission to see the AI analysis here.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { apiClient } from "../../api/client"
import { ArrowLeft, Book, UploadCloud, FileText, CheckCircle2 } from "lucide-react"
import Link from "next/link"

export default function CreateExamPage() {
    const [loading, setLoading] = useState(false)
    const [step, setStep] = useState(1)
    const [examId, setExamId] = useState("")

    async function handleCreateExam(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)

        try {
            const exam = await apiClient.createExam(formData)
            setExamId(exam.id)
            setStep(2)
        } catch (error: any) {
            console.error(error)
            alert(error.message || "Failed to create exam")
        } finally {
            setLoading(false)
        }
    }

    async function handleUploadTextbook(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const file = (e.currentTarget.elements.namedItem("file") as HTMLInputElement).files?.[0]
        if (!file) return

        try {
            await apiClient.uploadTextbook(examId, file)
            // Use simplistic alert for prototype, but UI should improve
            window.location.href = "/teacher"
        } catch (error) {
            alert("Upload failed")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background p-8">
            <div className="container mx-auto max-w-2xl">
                <Link href="/teacher" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary mb-6 transition-colors">
                    <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
                </Link>

                <div className="mb-8">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">Create New Exam</h1>
                    <p className="text-muted-foreground mt-2">Configure exam details and upload reference material.</p>
                </div>

                {step === 1 && (
                    <Card className="glass shadow-xl border-t-4 border-t-primary animate-fade-in">
                        <CardHeader>
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                                <FileText className="w-5 h-5 text-primary" />
                            </div>
                            <CardTitle>Step 1: Exam Details</CardTitle>
                            <CardDescription>Define the subject and grading strictness.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleCreateExam} className="space-y-5">
                                <div className="grid gap-4 md:grid-cols-2">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Title</label>
                                        <Input name="title" placeholder="e.g. Science Midterm" required className="bg-background/50" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Subject</label>
                                        <Input name="subject" placeholder="e.g. Biology" required className="bg-background/50" />
                                    </div>
                                </div>
                                <input type="hidden" name="teacher_id" value="teacher-1" />
                                <div className="space-y-2">
                                    <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Strictness Level</label>
                                    <select name="strictness" className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                                        <option value="easy">Easy (Lenient)</option>
                                        <option value="medium">Medium (Standard)</option>
                                        <option value="hard">Hard (Strict)</option>
                                    </select>
                                </div>
                                <Button type="submit" className="w-full mt-4" disabled={loading} size="lg">
                                    {loading ? "Creating..." : "Continue to Materials"}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {step === 2 && (
                    <Card className="glass shadow-xl border-t-4 border-t-green-500 animate-fade-in">
                        <CardHeader>
                            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center mb-2">
                                <Book className="w-5 h-5 text-green-600" />
                            </div>
                            <CardTitle>Step 2: Upload Textbook (RAG Source)</CardTitle>
                            <CardDescription>The AI will use this document to learn the curriculum.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="bg-green-50/50 border border-green-200 rounded-lg p-4 mb-6 flex items-start">
                                <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 mr-3 shrink-0" />
                                <div>
                                    <p className="font-semibold text-green-800">Exam Created Successfully!</p>
                                    <p className="text-sm text-green-700 mt-1">Exam ID: <span className="font-mono bg-white/50 px-1.5 py-0.5 rounded border border-green-200 select-all">{examId}</span></p>
                                </div>
                            </div>

                            <form onSubmit={handleUploadTextbook} className="space-y-6">
                                <div className="border-2 border-dashed border-input hover:border-primary/50 transition-colors rounded-xl p-8 text-center bg-background/30">
                                    <UploadCloud className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
                                    <label className="block text-sm font-medium mb-2 cursor-pointer">
                                        <span className="text-primary hover:underline">Click to upload</span> or drag and drop
                                    </label>
                                    <Input type="file" name="file" accept=".pdf,.txt" required className="mx-auto max-w-xs text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90" />
                                    <p className="text-xs text-muted-foreground mt-4">
                                        PDF or TXT up to 10MB
                                    </p>
                                </div>
                                <Button type="submit" className="w-full" disabled={loading} size="lg">
                                    {loading ? "Indexing Knowledge Base..." : "Finish & Save Exam"}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    )
}

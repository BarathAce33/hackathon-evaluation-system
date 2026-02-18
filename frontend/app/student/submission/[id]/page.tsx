"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { apiClient } from "../../../api/client"
import { ArrowLeft, FileText, BarChart3, AlertCircle, CheckCircle2, Lightbulb } from "lucide-react"

export default function SubmissionDetailPage() {
    const params = useParams()
    const [submission, setSubmission] = useState<any>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchSubmission() {
            try {
                const data = await apiClient.getSubmissionDetail(params.id as string)
                setSubmission(data)
            } catch (err) {
                alert("Failed to load submission")
            } finally {
                setLoading(false)
            }
        }
        if (params.id) fetchSubmission()
    }, [params.id])

    if (loading) return <div className="p-8">Loading...</div>
    if (!submission) return <div className="p-8">Submission not found</div>

    console.log("DEBUG: Submission Detail:", submission);
    console.log("DEBUG: File Path:", submission.file_path);

    return (
        <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background p-8">
            <div className="container mx-auto max-w-5xl">
                <Link href="/student" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary mb-6 transition-colors group">
                    <ArrowLeft className="w-4 h-4 mr-1 group-hover:-translate-x-1 transition-transform" /> Back to Dashboard
                </Link>

                <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                            Submission Details
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Analyzed on {new Date(submission.submitted_at || Date.now()).toLocaleDateString()}
                        </p>
                    </div>
                    <div className="flex items-center gap-3 bg-white/50 px-4 py-2 rounded-lg border shadow-sm">
                        <span className="text-sm font-medium text-muted-foreground">Total Score</span>
                        <span className="text-3xl font-bold text-primary">{submission.result?.total_score}</span>
                        <span className="text-sm text-muted-foreground">/ {submission.result?.max_score}</span>
                    </div>
                </div>

                <div className="grid lg:grid-cols-2 gap-8 h-[calc(100vh-180px)]">
                    {/* Left: Metadata & Image */}
                    <div className="animate-fade-in h-full flex flex-col">
                        <Card className="glass shadow-lg border-t-4 border-t-blue-500 flex-1 flex flex-col overflow-hidden">
                            <CardHeader className="pb-2">
                                <CardTitle className="flex items-center">
                                    <FileText className="w-5 h-5 mr-2 text-blue-500" />
                                    Answer Script
                                </CardTitle>
                                <CardDescription>Original submission file</CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 p-0 relative bg-muted/20">
                                {submission.file_path ? (
                                    (() => {
                                        const cleanPath = submission.file_path.replace(/^uploads[\/\\]/, "");
                                        const fileUrl = `http://localhost:8000/uploads/${cleanPath}`;

                                        return submission.file_path.toLowerCase().endsWith('.pdf') ? (
                                            <iframe
                                                src={fileUrl}
                                                className="w-full h-full border-0"
                                                title="Answer Script PDF"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-black/5">
                                                <img
                                                    src={fileUrl}
                                                    alt="Answer Script"
                                                    className="max-w-full max-h-full object-contain"
                                                />
                                            </div>
                                        );
                                    })()
                                ) : (
                                    <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-8">
                                        <FileText className="w-16 h-16 opacity-20 mb-4" />
                                        <p className="font-medium text-sm">Preview Unavailable</p>
                                    </div>
                                )}
                            </CardContent>
                            <div className="p-4 border-t bg-background/50 flex justify-between items-center">
                                <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                                    {submission.file_path.replace(/^uploads[\/\\]/, "")}
                                </span>
                                <Button variant="outline" size="sm" asChild>
                                    <a href={`http://localhost:8000/uploads/${submission.file_path.replace(/^uploads[\/\\]/, "")}`} target="_blank" rel="noopener noreferrer">
                                        Open Original
                                    </a>
                                </Button>
                            </div>
                        </Card>
                    </div>

                    {/* Right: AI Analysis */}
                    <div className="animate-fade-in h-full overflow-y-auto pr-2" style={{ animationDelay: "100ms" }}>
                        <Card className="glass shadow-lg border-t-4 border-t-purple-500 min-h-full">
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <BarChart3 className="w-5 h-5 mr-2 text-purple-600" />
                                    AI Evaluation
                                </CardTitle>
                                <CardDescription>Detailed breakdown of your performance</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div>
                                    <h4 className="font-semibold text-sm text-foreground/80 mb-3 flex items-center">
                                        Overall Feedback
                                    </h4>
                                    <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-100 text-sm leading-relaxed text-purple-900 shadow-sm">
                                        {submission.result?.overall_feedback}
                                    </div>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <h4 className="font-semibold text-sm text-red-600 flex items-center">
                                            <AlertCircle className="w-4 h-4 mr-2" /> Concepts Missed
                                        </h4>
                                        <ul className="space-y-2">
                                            {submission.result?.question_feedback?.[0]?.missing_concepts?.map((c: string, i: number) => (
                                                <li key={i} className="text-xs px-3 py-2 bg-red-50 text-red-700 rounded-lg border border-red-100 flex items-start shadow-sm">
                                                    <span className="mr-2 text-red-400">•</span> {c}
                                                </li>
                                            ))}
                                            {(!submission.result?.question_feedback?.[0]?.missing_concepts?.length) && (
                                                <li className="text-xs text-muted-foreground italic">None detected. Great job!</li>
                                            )}
                                        </ul>
                                    </div>
                                    <div className="space-y-2">
                                        <h4 className="font-semibold text-sm text-green-600 flex items-center">
                                            <Lightbulb className="w-4 h-4 mr-2" /> Improvement Plan
                                        </h4>
                                        <div className="p-4 rounded-xl bg-green-50/50 text-xs text-green-800 border border-green-100 leading-relaxed shadow-sm">
                                            {submission.result?.question_feedback?.[0]?.improvement_suggestion || "Keep up the good work!"}
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    )
}

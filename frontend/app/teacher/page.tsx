import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PlusCircle, FileCheck } from "lucide-react"

export default function TeacherDashboard() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background p-8">
            <div className="container mx-auto max-w-5xl">
                <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                    Teacher Dashboard
                </h1>
                <p className="text-muted-foreground mb-12 text-lg">Manage exams, upload content, and grade submissions using AI.</p>

                <div className="grid gap-6 md:grid-cols-2">
                    <Link href="/teacher/create-exam" className="group">
                        <Card className="h-full glass hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
                            <CardHeader className="space-y-4">
                                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                                    <PlusCircle className="w-6 h-6 text-primary" />
                                </div>
                                <CardTitle className="text-2xl">Create New Exam</CardTitle>
                                <CardDescription className="text-base">
                                    Set up a new exam, upload relevant textbooks for context, and prepare the grading rubric.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Button className="w-full group-hover:shadow-lg transition-all" size="lg">Start Setup</Button>
                            </CardContent>
                        </Card>
                    </Link>

                    <Link href="/teacher/grade" className="group">
                        <Card className="h-full glass hover:border-green-500/50 transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
                            <CardHeader className="space-y-4">
                                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center group-hover:bg-green-200 transition-colors">
                                    <FileCheck className="w-6 h-6 text-green-600" />
                                </div>
                                <CardTitle className="text-2xl">Grade Answer Scripts</CardTitle>
                                <CardDescription className="text-base">
                                    Upload student answer sheets, run OCR & AI analysis, and generate detailed feedback.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Button variant="secondary" className="w-full hover:bg-green-100/50" size="lg">Start Grading</Button>
                            </CardContent>
                        </Card>
                    </Link>
                </div>
            </div>
        </div>
    )
}

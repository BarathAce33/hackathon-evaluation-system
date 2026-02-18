const API_BASE = "http://localhost:8000/api";

async function handleResponse(res: Response) {
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || errorData.error || `Request failed with status ${res.status}`);
    }
    return res.json();
}

export const apiClient = {
    // Teacher
    getExams: async () => {
        const res = await fetch(`${API_BASE}/teacher/exams`);
        return handleResponse(res);
    },

    createExam: async (formData: FormData) => {
        const res = await fetch(`${API_BASE}/teacher/exams`, {
            method: "POST",
            body: formData,
        });
        return handleResponse(res);
    },

    uploadTextbook: async (examId: string, file: File) => {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch(`${API_BASE}/teacher/exams/${examId}/textbook`, {
            method: "POST",
            body: formData,
        });
        return handleResponse(res);
    },

    gradeSubmission: async (examId: string, studentId: string, studentName: string, file: File, questionFile: File) => {
        const formData = new FormData();
        formData.append("student_id", studentId);
        formData.append("student_name", studentName);
        formData.append("question_file", questionFile);
        formData.append("file", file);

        // Grading takes time
        const res = await fetch(`${API_BASE}/teacher/exams/${examId}/grade`, {
            method: "POST",
            body: formData,
        });
        return handleResponse(res);
    },

    // Student
    getStudentSubmissions: async (studentId: string) => {
        const res = await fetch(`${API_BASE}/student/submissions/${studentId}`);
        return handleResponse(res);
    },

    getSubmissionDetail: async (submissionId: string) => {
        const res = await fetch(`${API_BASE}/student/submission/${submissionId}`);
        return handleResponse(res);
    }
};

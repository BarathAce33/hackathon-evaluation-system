# Hackathon Evaluation System

An AI-powered grading system that evaluates student answers based on textbook context, rubrics, and strictness levels.

## Features
- **AI Grading**: Uses LLMs to grade answers against a textbook context.
- **Variable Strictness**: Choose between Easy, Medium, and Strict grading modes.
- **RAG Integration**: Retrieves relevant context from uploaded textbooks.
- **OCR Support**: Extracts text from handwritten answer sheets.
- **Detailed Feedback**: Provides rubric scores, gap analysis, and improvement suggestions.

## Prerequisites
- **Python 3.10+**
- **Node.js 18+**
- **API Keys**: You need API keys for at least one LLM provider (OpenAI, Groq, or Google Gemini).

## Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/BarathAce33/hackathon-evaluation-system.git
    cd hackathon-evaluation-system
    ```

2.  **Set up Environment Variables:**
    Create a `.env` file in the `backend` directory:
    ```bash
    # backend/.env
    OPENAI_API_KEY=your_key_here
    GROQ_API_KEY=your_key_here
    GOOGLE_API_KEY=your_key_here
    ```

3.  **Install Backend Dependencies:**
    ```bash
    cd backend
    python -m venv venv
    source venv/bin/activate  # On Windows: venv\Scripts\activate
    pip install -r requirements.txt
    cd ..
    ```

4.  **Install Frontend Dependencies:**
    ```bash
    cd frontend
    npm install
    cd ..
    ```

## Running the Application

The easiest way to run both backend and frontend is using the provided script:

```bash
# Make the script executable (first time only)
chmod +x start_app.sh

# Run the app
./start_app.sh
```

This will start:
- **Backend API** at `http://localhost:8000`
- **Frontend UI** at `http://localhost:3000`

## Usage
1.  Open `http://localhost:3000` in your browser.
2.  Go to **Teacher Dashboard**.
3.  Create an Exam and upload a Textbook (PDF/Text).
4.  Scanning/Upload student answer sheets.
5.  Click **Grade Check** to see the AI evaluation.

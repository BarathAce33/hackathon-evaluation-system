import os

# Try importing from new locations, fall back if needed
try:
    from langchain_openai import ChatOpenAI
except ImportError:
    ChatOpenAI = None
    
try:
    from langchain_google_genai import ChatGoogleGenerativeAI
except ImportError:
    ChatGoogleGenerativeAI = None

try:
    from langchain_groq import ChatGroq
except ImportError:
    ChatGroq = None

def get_llm():
    # Priority: OpenAI -> Groq -> Gemini -> Mock/Error
    openai_key = os.getenv("OPENAI_API_KEY")
    google_key = os.getenv("GOOGLE_API_KEY")
    groq_key = os.getenv("GROQ_API_KEY")
    
    if openai_key and ChatOpenAI:
        # Prefer GPT-4o for multimodal capabilities
        return ChatOpenAI(model="gpt-4o", temperature=0)
    elif groq_key and ChatGroq:
        # Use a faster, higher-limit model for general tasks
        return ChatGroq(model_name="llama-3.1-8b-instant", temperature=0)
    elif google_key and ChatGoogleGenerativeAI:
        return ChatGoogleGenerativeAI(model="gemini-2.0-flash-lite-001", temperature=0)
    else:
        print("Warning: No API Key found or module missing. Returning None.")
        return None

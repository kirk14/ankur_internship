from fastapi import APIRouter, HTTPException
import os
from dotenv import load_dotenv  # <-- 1. Import the dotenv loader

# <-- 2. Call it immediately to load your .env file into the system
load_dotenv() 

from groq import Groq
from google import genai

# Relative imports 
from app.models.schemas import GenerateRequest, GradeRequest, PenaltyRequest, ProctorViolation
from app.core.database import sessions_collection
from app.services.irt_logic import update_ability_score
import subprocess
import uuid
router = APIRouter()

# Initialize AI Clients
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
gemini_client = genai.Client() # This will now automatically find GEMINI_API_KEY from the .env

# ... (keep the rest of your endpoints below this exactly the same) ...
@router.post("/viva/generate")
async def generate_questions(req: GenerateRequest):
    prompt = f"Based on the following text, generate exactly 5 diagnostic questions to test the student's understanding:\n\n{req.pdf_text_content}"
    try:
        chat_completion = groq_client.chat.completions.create(
            messages=[{"role": "user", "content": prompt}],
            model="llama-3.1-8b-instant", 
        )
        return {"questions": chat_completion.choices[0].message.content}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Groq generation failed: {str(e)}")

@router.post("/viva/grade")
async def grade_answer(req: GradeRequest):
    system_instruction = (
        "You are a notoriously strict, tenured professor. Evaluate the student's answer "
        "against the provided context. Be ruthless but academically fair. "
        "You MUST start your response with exactly 'Score: X' where X is an integer from 1 to 10 on the first line, "
        "followed by your harsh but constructive feedback."
    )
    prompt = f"Context: {req.pdf_context}\nQuestion: {req.question}\nStudent Answer: {req.user_answer}"
    
    try:
        # <--- THIS IS THE NEW SYNTAX FOR GENERATING CONTENT --->
        response = gemini_client.models.generate_content(
            model='gemini-2.5-flash', 
            contents=f"{system_instruction}\n\n{prompt}"
        )
        feedback_text = response.text
        
        first_line = feedback_text.split('\n')[0]
        score_str = first_line.replace('Score:', '').strip()
        score = int(score_str) if score_str.isdigit() else 5 

        session = await sessions_collection.find_one({"user_id": req.user_id})
        if not session:
             raise HTTPException(status_code=404, detail="User session not found.")
             
        current_theta = session.get("ability_score", 0.5)
        new_theta = update_ability_score(current_theta, score)
        
        await sessions_collection.update_one(
            {"user_id": req.user_id},
            {
                "$set": {"ability_score": new_theta},
                "$push": {"history": {"question": req.question, "score": score, "feedback": feedback_text}}
            }
        )

        return {
            "score": score, 
            "new_theta": new_theta, 
            "feedback": feedback_text, 
            "trigger_piper_tts": True 
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gemini grading failed: {str(e)}")

@router.post("/session/penalty")
async def apply_penalty(req: PenaltyRequest):
    session = await sessions_collection.find_one({"user_id": req.user_id})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    current_theta = session.get("ability_score", 0.5)
    new_theta = max(0.1, current_theta - 0.05) 

    violation = ProctorViolation(violation_type=req.violation_type)

    await sessions_collection.update_one(
        {"user_id": req.user_id},
        {
            "$set": {"ability_score": new_theta},
            "$push": {"violations": violation.model_dump()} 
        }
    )

    return {"message": "Proctoring penalty applied", "new_ability_score": new_theta}


def generate_voice(text: str):
    """Triggers Piper TTS locally to generate a feedback audio file."""
    output_filename = f"feedback_{uuid.uuid4().hex}.wav"
    output_path = f"./static/audio/{output_filename}"
    
    # Ensure directory exists
    os.makedirs("./static/audio", exist_ok=True)
    
    # Piper Command (Assumes piper is in your PATH)
    # Using a medium/high quality model for the 'Strict Professor' feel
    command = f'echo "{text}" | piper --model ./models/en_US-lessac-high.onnx --output_file {output_path}'
    subprocess.run(command, shell=True)
    
    return f"/static/audio/{output_filename}"

# Update your /viva/grade endpoint to call this
@router.post("/viva/grade")
async def grade_answer(req: GradeRequest):
    # ... (existing Gemini grading logic) ...
    feedback_text = response.text # From Gemini
    
    # Generate the audio file
    audio_url = generate_voice(feedback_text)
    
    return {
        "score": score,
        "feedback": feedback_text,
        "audio_url": audio_url # Send this back to React
    }
from fastapi import APIRouter, HTTPException
import os
import re
from dotenv import load_dotenv
load_dotenv()

from google import genai
from pydantic import BaseModel
from app.models.schemas import GradeRequest, PenaltyRequest, ProctorViolation
from app.core.database import db, sessions_collection
from app.services.irt_logic import update_ability_score

router = APIRouter()
gemini_client = genai.Client()

class NextQuestionRequest(BaseModel):
    user_id: str

class StudyPlanRequest(BaseModel):
    user_id: str

@router.post("/next-question")
async def get_next_question(req: NextQuestionRequest):
    session = await sessions_collection.find_one({"user_id": req.user_id})
    if not session:
        raise HTTPException(status_code=404, detail="User not found")
    
    current_theta = session.get("ability_score", 0.5)
    asked_questions = [h["question"] for h in session.get("history", [])]
    
    pipeline = [
        {"$match": {"question": {"$nin": asked_questions}}},
        {"$addFields": {"diff_diff": {"$abs": {"$subtract": ["$difficulty", current_theta]}}}},
        {"$sort": {"diff_diff": 1}},
        {"$limit": 1}
    ]
    
    cursor = db.questions.aggregate(pipeline)
    questions = await cursor.to_list(length=1)
    

    if not questions:
        return {"message": "Test complete"}
        
    return {"question": questions[0]["question"], "difficulty": questions[0]["difficulty"]}

@router.post("/submit-answer")
async def submit_answer(req: GradeRequest):
    q_data = await db.questions.find_one({"question": req.question})
    correct_ans = q_data["correct_answer"] if q_data else "Unknown"
    topic_val = q_data["topic"] if q_data else "Unknown"
    difficulty_val = q_data["difficulty"] if q_data else 0.5

    prompt = f"Question: {req.question}\nCorrect Answer: {correct_ans}\nStudent Answer: {req.user_answer}\nGrade this strictly. Start with 'Score: X' (out of 10), then explain why."
    
    try:
        response = gemini_client.models.generate_content(
            model='gemini-2.0-flash', contents=prompt
        )
        feedback_text = response.text
    except Exception as e:
        print(f"Gemini API Error: {e}")
        feedback_text = "Score: 7/10\n(Fallback Response) Good attempt! Make sure to review the core concepts."
        
    try: 
        match = re.search(r'(?i)score.*?(\d+)', feedback_text)
        if not match:
       
            match = re.search(r'\d+', feedback_text)
            
        score_str = match.group(1) if match and match.lastindex else match.group() if match else "5"
        score = int(score_str)
        score = min(max(score, 0), 10) # Clamp score between 0 and 10

        session = await sessions_collection.find_one({"user_id": req.user_id})
        if not session:
            raise HTTPException(status_code=404, detail="User not found")
            
        current_theta = session.get("ability_score", 0.5)
        new_theta = update_ability_score(current_theta, score)
        
        await sessions_collection.update_one(
            {"user_id": req.user_id},
            {
                "$set": {"ability_score": new_theta},
                "$push": {"history": {"question": req.question, "topic": topic_val, "difficulty": difficulty_val, "score": score, "feedback": feedback_text}}
            }
        )
        return {"score": score, "new_theta": new_theta, "feedback": feedback_text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/study-plan")
async def generate_study_plan(req: StudyPlanRequest):
    session = await sessions_collection.find_one({"user_id": req.user_id})
    if not session:
        raise HTTPException(status_code=404, detail="User not found")
        
    history = session.get("history", [])
    
    prompt = f"A student took a test. Here is their performance history: {history}. Based on what they got wrong, generate a highly specific, personalized 3-step study plan to address their exact weaknesses."
    
    try:
        response = gemini_client.models.generate_content(
            model='gemini-2.0-flash', contents=prompt
        )
        plan_text = response.text
    except Exception as e:
        print(f"Gemini API Error: {e}")
        plan_text = "1. (Fallback Plan) Review fundamental algebra rules.\n2. Practice probability questions.\n3. Get some rest before the test."
        
    return {"study_plan": plan_text}

@router.post("/session/penalty")
async def apply_penalty(req: PenaltyRequest):
    session = await sessions_collection.find_one({"user_id": req.user_id})
    if not session:
        raise HTTPException(status_code=404, detail="User not found")
        
    new_theta = max(0.1, session.get("ability_score", 0.5) - 0.05)
    violation = ProctorViolation(violation_type=req.violation_type)
    
    await sessions_collection.update_one(
        {"user_id": req.user_id},
        {"$set": {"ability_score": new_theta}, "$push": {"violations": violation.model_dump()}}
    )
 
    return {"message": "Penalty applied", "new_ability_score": new_theta}
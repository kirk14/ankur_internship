from pydantic import BaseModel, Field
from typing import List
from datetime import datetime

# --- Database Models ---
class ProctorViolation(BaseModel):
    violation_type: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class UserSession(BaseModel):
    user_id: str
    ability_score: float = Field(default=0.5, ge=0.0, le=1.0) # Tracks theta
    history: List[dict] = []
    violations: List[ProctorViolation] = []

# --- API Request Models ---
class GenerateRequest(BaseModel):
    pdf_text_content: str
    user_id: str

class GradeRequest(BaseModel):
    user_id: str
    question: str
    user_answer: str
    pdf_context: str

class PenaltyRequest(BaseModel):
    user_id: str
    violation_type: str
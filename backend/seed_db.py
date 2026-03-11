# backend/seed_db.py
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

MONGO_URI = "mongodb://localhost:27017"
client = AsyncIOMotorClient(MONGO_URI)
db = client.diagnostic_db

questions = [
    {"topic": "Vocabulary", "tags": ["Text Completion"], "difficulty": 0.1, "question": "The manager's ______ approach left the team feeling micromanaged and stifled.", "correct_answer": "dictatorial"},
    {"topic": "Algebra", "tags": ["Linear Equations"], "difficulty": 0.2, "question": "If 3x + 5 = 20, what is the value of x?", "correct_answer": "5"},
    {"topic": "Geometry", "tags": ["Triangles"], "difficulty": 0.3, "question": "What is the hypotenuse of a right triangle with legs of length 3 and 4?", "correct_answer": "5"},
    {"topic": "Vocabulary", "tags": ["Sentence Equivalence"], "difficulty": 0.4, "question": "The scientist's claims were highly ______, drawing skepticism from her peers.", "correct_answer": "dubious"},
    {"topic": "Algebra", "tags": ["Quadratics"], "difficulty": 0.5, "question": "What are the roots of x^2 - 5x + 6 = 0?", "correct_answer": "2 and 3"},
    {"topic": "Data Analysis", "tags": ["Probability"], "difficulty": 0.5, "question": "A bag contains 3 red and 2 blue marbles. What is the probability of drawing a blue marble?", "correct_answer": "2/5 or 0.4"},
    {"topic": "Vocabulary", "tags": ["Reading Comprehension"], "difficulty": 0.6, "question": "The author's tone in the passage can best be described as ______.", "correct_answer": "didactic"},
    {"topic": "Geometry", "tags": ["Circles"], "difficulty": 0.7, "question": "If the area of a circle is 16π, what is its circumference?", "correct_answer": "8π"},
    {"topic": "Algebra", "tags": ["Exponents"], "difficulty": 0.8, "question": "Simplify: (2^3 * 2^5) / 2^4", "correct_answer": "2^4 or 16"},
    {"topic": "Vocabulary", "tags": ["Text Completion"], "difficulty": 0.9, "question": "His ______ nature made it difficult for him to accept any constructive criticism, viewing it instead as a personal attack.", "correct_answer": "obdurate"},
    # Adding 10 more to hit the 20 requirement
    {"topic": "Quantitative", "tags": ["Inequalities"], "difficulty": 0.1, "question": "Solve for y: 2y > 10", "correct_answer": "y > 5"},
    {"topic": "Vocabulary", "tags": ["Synonyms"], "difficulty": 0.2, "question": "What is a synonym for 'Ephemeral'?", "correct_answer": "Fleeting"},
    {"topic": "Quantitative", "tags": ["Percentages"], "difficulty": 0.3, "question": "What is 20% of 150?", "correct_answer": "30"},
    {"topic": "Vocabulary", "tags": ["Antonyms"], "difficulty": 0.4, "question": "What is an antonym for 'Cacophony'?", "correct_answer": "Harmony"},
    {"topic": "Quantitative", "tags": ["Ratios"], "difficulty": 0.5, "question": "If the ratio of boys to girls is 3:2 and there are 30 students, how many are girls?", "correct_answer": "12"},
    {"topic": "Vocabulary", "tags": ["Sentence Equivalence"], "difficulty": 0.6, "question": "The politician's speech was full of ______; it sounded impressive but lacked substance.", "correct_answer": "rhetoric"},
    {"topic": "Quantitative", "tags": ["Statistics"], "difficulty": 0.7, "question": "What is the median of the set: 3, 1, 4, 1, 5, 9, 2?", "correct_answer": "3"},
    {"topic": "Vocabulary", "tags": ["Reading Comprehension"], "difficulty": 0.8, "question": "The primary purpose of the passage is to ______.", "correct_answer": "Refute a hypothesis"},
    {"topic": "Quantitative", "tags": ["Combinatorics"], "difficulty": 0.9, "question": "How many ways can 4 people be seated in a row?", "correct_answer": "24"},
    {"topic": "Vocabulary", "tags": ["Text Completion"], "difficulty": 1.0, "question": "The philosopher's treatise was utterly ______; only a handful of scholars could decipher its meaning.", "correct_answer": "recondite"}
]

async def seed():
    await db.questions.drop() 
    await db.questions.insert_many(questions)
    
  
    await db.sessions.delete_many({"user_id": "student_123"})
    await db.sessions.insert_one({"user_id": "student_123", "ability_score": 0.5, "history": [], "violations": []})
    
    print("Database seeded with 20 GRE questions and test user reset!")

if __name__ == "__main__":
    asyncio.run(seed())
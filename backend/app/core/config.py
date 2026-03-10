from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    mongo_uri: str = "mongodb://localhost:27017"
    groq_api_key: str
    gemini_api_key: str

    class Config:
        env_file = ".env"

settings = Settings()
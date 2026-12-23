from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    mongodb_url: str = "mongodb://localhost:27018"
    db_name: str = "bizzpilot"
    secret_key: str = "change-me"
    algorithm: str = "HS256"
    access_token_minutes: int = 60
    redis_url: str = "redis://localhost:6379"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash"
    gemini_fallback_model: str = "gemini-2.5-flash"
    ollama_url: str = "http://localhost:11434"
    llm_model: str = "llama3.2:3b"
    marketing_model: str = "llama3.2:3b"
    cloudflare_account_id: str = ""
    cloudflare_api_token: str = ""
    embedding_model: str = "nomic-embed-text"
    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()
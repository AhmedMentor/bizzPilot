from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    mongodb_url: str = "mongodb://localhost:27018"
    db_name: str = "bizzpilot"

    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()
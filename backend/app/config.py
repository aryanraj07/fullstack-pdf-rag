"""
Cemtralized configuration
Uses pydantic settings for validated enviroment variables
"""
from pydantic_settings  import BaseSettings
from pydantic import Field
from functools import lru_cache
from typing import Literal
class Settings(BaseSettings):
    # LLm configuration
    openai_api_key:str
    primary_model:str="gpt-4o-mini"
    fallback_model:str="gpt-4o-mini"
    # Database
    database_url: str
    debug: bool = False
    # langsmigtth setup
    langchain_tracing_v2:bool=True
    langchain_api_key:str=""
    langchain_project:str="production-api"
    access_token_cookie_name: str = "access_token"
    refresh_token_cookie_name: str = "refresh_token"
    # Application
    app_env: Literal["development", "production"] = "development"
    log_level:str="INFO"
    rate_limit:str="20/minute"
    cache_ttl_seconds:int=300
    max_retries:int=3
# Authentication
  # Authentication configuration
    jwt_secret_key: str = Field(min_length=32)
    jwt_algorithm: str = "HS256"

    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7
    
    

    model_config={"env_file":".env","extra":"ignore"}
    @property
    def is_production(self)->bool:
        return self.app_env=="production"
    @property
    def cookie_secure(self) -> bool:
        return self.is_production

    @property
    def cookie_samesite(self) -> Literal["lax", "none"]:
        return "none" if self.is_production else "lax"


@lru_cache
def get_settings()->Settings:
        """ Cached settings instance - loaded once, reused everywhere"""
        return Settings()
settings = get_settings()
"""
API Request and Response models
Pydantic models for input validation and response structure.
"""
from pydantic import BaseModel,Field
from datetime import datetime,timezone
class ChatRequest(BaseModel):
    """ Incomming chat request"""
    message:str=Field(
        ...,
        min_length=1,
        max_length=1000,
        description="The user's message to the agent"
    )
    thread_id:str=Field(
        default="default",
        description="Conversation thread ID"
    )
class  ChatResponse(BaseModel):
    response:str
    thread_id:str
    model_used:str
    cached:bool=False
    processing_time_ms:float
    timestamp:str=Field(default_factory=lambda:datetime.now(timezone.utc).isoformat())

class HealthResponse(BaseModel):
    """ Health Check response."""
    status:str="Healthy"
    enviroment:str
    version:str="1.0.0"
    checks:dict={}

class MetricsResponse(BaseModel):
    """Metric endpoint response. """
    total_request:int
    total_errors:int
    error_rate:str
    avg_latency_ms:float
    cache_hit_rate:str
    total_input_tokens:int
    total_output_tokens:int

class ErrorResponse(BaseModel):
    """Standard error response. """
    error:str
    detail:str | None=None
    request_id:str |None=None    



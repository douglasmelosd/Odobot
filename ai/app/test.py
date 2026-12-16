import logging, os, pymysql

from dotenv import load_dotenv
from datetime import datetime
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Annotated, Literal, TypedDict

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage, ToolMessage
from langchain_core.tools import tool
from langchain_ollama import ChatOllama

from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from langgraph.checkpoint.base import BaseCheckpointSaver, CheckpointTuple, WRITES_IDX_MAP
from langgraph.checkpoint.serde.jsonplus import JsonPlusSerializer

load_dotenv()

def get_db_connection():
    """Retorna uma conexão com o banco de dados MySQL."""
    return pymysql.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", 3306))
    )
    
api = FastAPI()

@api.get("/")
def read_message():
    return {
        "message": "ODOBOT API is running."
    }
    
class MessageRequest(BaseModel):
    message: str


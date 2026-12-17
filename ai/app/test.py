import logging, os, pymysql

from typing import Annotated, TypedDict, Literal
from datetime import datetime
from dotenv import load_dotenv
from pydantic import BaseModel
from fastapi import FastAPI, HTTPException

from langchain_ollama import ChatOllama
from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage, ToolMessage

from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.base import BaseCheckpointSaver, CheckpointTuple, WRITES_IDX_MAP
from langgraph.graph.message import add_messages
from langgraph.checkpoint.serde.jsonplus import JsonPlusSerializer


load_dotenv()

logger = logging.getLogger(__name__)

api = FastAPI()

def get_db_connection():
    """Retorna uma conexão com o banco de dados MySQL."""
    return pymysql.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME", "odobot"),
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor
    )


class MySQLCheckpointSaver(BaseCheckpointSaver):
    def __init__(self):
        super().__init__(serializer=JsonPlusSerializer())
    
    def put(self, config, checkpoint, metadata, new_versions):
        configurable = config["configurable"]
        thread_id = configurable["thread_id"]
        checkpoint_ns = configurable.get("checkpoint_ns", "")
        parent_checkpoint_id = configurable.get("checkpoint_id")
        checkpoint_id = checkpoint["id"]
        
        checkpoint_type, checkpoint_data = self.serde.dumps_typed(checkpoint)
        metadata_data = self.serde.dumps(metadata)
        
        connection = None
        
        try:
            connection = get_db_connection()
            with connection.cursor() as cursor:
                sql = """
                    INSERT INTO checkpoints (
                        thread_id,
                        checkpoint_ns,
                        parent_checkpoint_id,
                        checkpoint_id,
                        type,
                        checkpoint,
                        metadata
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s)
                    ON DUPLICATE KEY UPDATE
                        parent_checkpoint_id = %s,
                        type = %s,
                        checkpoint = %s,
                        metadata = %s
                """
                cursor.execute(sql, (
                    thread_id,
                    checkpoint_ns,
                    parent_checkpoint_id,
                    checkpoint_id,
                    checkpoint_type,
                    checkpoint_data,
                    metadata_data,
                    parent_checkpoint_id,
                    checkpoint_type,
                    checkpoint_data,
                    metadata_data
                ))
                connection.commit()
        except:
            if connection is not None:
                connection.rollback()
        finally:
            if connection is not None:
                connection.close()
        
        return {
            **config, 
            "configurable": {
                **configurable,
                "checkpoint_id": checkpoint_id
            }
        }
        
        
                      
    def put_writes(self, config, writes, task_id, task_path=""):
        configurable = config["configurable"]
        thread_id = configurable["thread_id"]
        checkpoint_ns = configurable.get("checkpoint_ns", "")
        checkpoint_id = configurable["checkpoint_id"]
        
        connection = None
        
        try:
            connection = get_db_connection()
            with connection.cursor() as cursor:
                for index, (channel, value) in enumerate(writes):
                    write_index = WRITES_IDX_MAP.get(channel, index)
                    
                    value_type, value_data = self.serde.dumps_typed(value)
                    
                    sql = """
                        INSERT INTO checkpoint_writes (
                            thread_id,
                            checkpoint_ns,
                            checkpoint_id,
                            task_id,
                            idx,
                            channel,
                            type,
                            value,
                            task_path
                        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s) AS new
                        ON DUPLICATE KEY UPDATE
                        channel = new.channel,
                        type = new.type,
                        value = new.value,
                        task_path = new.task_path
                    """
                    cursor.execute(sql, (
                        thread_id,
                        checkpoint_ns,
                        checkpoint_id,
                        task_id,
                        write_index,
                        channel,
                        value_type,
                        value_data,
                        task_path
                    ))
                    connection.commit()
        except:
            if connection is not None:
                connection.rollback()
        finally:
            if connection is not None:
                connection.close()
                
    def delete_thread(self, thread_id: str):
        """
            Remove todas as escritas e checkpoints associados à conversa.
            
        """
        
        connection = get_db_connection()
        try:
            with connection.cursor() as cursor:
                sql = """DELETE FROM checkpoints WHERE thread_id = %s"""
                cursor.execute(sql, (thread_id))
                
                sql_writes = """DELETE FROM checkpoint_writes WHERE thread_id = %s"""
                cursor.execute(sql_writes, (thread_id))
                
                connection.commit()
                
        except:
            if connection is not None:
                connection.rollback()
        finally:
            if connection is not None:
                connection.close()
        

@tool
def get_current_datetime() -> str:
    """Retorna a data e a hora atuais."""
    return datetime.now().strftime("%d/%m/%Y às %H:%M:%S")

llm = ChatOllama(model="llama3.2", temperature=0)

tools_by_name = {t.name: t for t in [get_current_datetime]}

tool_llm = llm.bind_tools(list(tools_by_name.values()))

class AgentState():
    messages: Annotated[list[BaseMessage], add_messages]
    
class Decision(TypedDict):
    need_tool: bool

def agent_node(state: AgentState):
    messages = state["messages"]
    
    classifier = llm.with_structured_output(Decision).invoke(messages)
    
    if classifier["need_tools"]:
        res = tool_llm.invoke(messages)
    else:
        res = llm.invoke(messages)
    
    return {
        "messages": [res]
    }
    
def tools_node(state: AgentState):
    res = state["messages"][-1]
    msg_tools = []
    if res.tool_calls:
        for tool_call in res.tool_calls:
            tool_name = tool_call["name"]
            tool_args = tool_call["args"]
            tool = tools_by_name[tool_name]
            
            tool_res = tool.invoke(tool_args)
            msg_tools.append(ToolMessage(content=str(tool_res), tool_call_id=tool_call["id"]))
    
    return {
        "messages": msg_tools
    }
    
def status_router(state: AgentState):
    res = state["messages"][-1]
    
    if isinstance(res, AIMessage) and res.tool_calls:
        return "tools"
    else:
        return "end"
    

builder = StateGraph(AgentState)

builder.add_node("agent_node", agent_node)
builder.add_node("tools_node", tools_node)

builder.add_edge(START, "agent_node")

builder.add_conditional_edges(
    "agent_node",
    status_router, {
        "tools": "tools_node",
        "end": END
    }
)

builder.add_edge("tools_node", "agent_node")

app = builder.compile(checkpoint=MySQLCheckpointSaver)
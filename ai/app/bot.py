import os, pymysql, logging

from datetime import datetime
from dotenv import load_dotenv
from pydantic import BaseModel
from fastapi import FastAPI, HTTPException
from typing import Annotated, Literal, TypedDict

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage, ToolMessage
from langchain_core.tools import tool
from langchain_ollama import ChatOllama

from langgraph.graph.message import add_messages 
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.base import BaseCheckpointSaver, CheckpointTuple, WRITES_IDX_MAP
from langgraph.checkpoint.serde.jsonplus import JsonPlusSerializer


load_dotenv()

api = FastAPI()

def get_db_connection():
    """
    Centraliza a criação das conexões com o MySQL.

    As credenciais ficam no .env, evitando que sejam
    declaradas diretamente no código-fonte.
    """

    return pymysql.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME", "odobot"),
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor
    )


@tool
def get_current_datetime() -> str:
    """Retorna a data e a hora atuais."""
    return datetime.now().strftime("%d/%m/%Y às %H:%M:%S")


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
                    INSERT INTO checkpoints ()
                    VALUES () AS new
                    ON DUPLICATE KEY UPDATE 
                        parent_checkpoint_id = new.parent_checkpoint_id,
                        type = new.type,
                        checkpoint = new.checkpoint,
                        metadata = new.metadata
                """
                cursor.execute(sql, ())
                connection.commit()
        except Exception:
            if connection is not None:
                connection.rollback()
            raise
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
                        )
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s) AS new
                        ON DUPLICATE KEY UPDATE
                            channel = new.channel,
                            type = new.type,
                            value = new.value,
                            task_path = new.task_path
                    """
                    cursor.execute(sql, ())
                    connection.commit()
                    
        except Exception:
            if connection is not None:
                connection.rollback()
        finally:
            if connection is not None:
                connection.close()
                
    def delete_thread(self, thread_id: str):
        connection = None
        try:
            connection = get_db_connection()
            with connection.cursor() as cursor:
                cursor.execute("""DELETE FROM checkpoints WHERE thread_id = %s""", (thread_id))
                
                cursor.execute("""DELETE FROM checkpoint_writes WHERE thread_id=%s""", (thread_id))
                
                connection.commit()
        except:
            if connection is not None:
                connection.rollback()
        finally:
            if connection is not None:
                connection.close()

    llm = ChatOllama(model="llama3.2", temperature=0)
    
    tools_by_name = { t.name: t for t in [get_current_datetime] }
    
    tool_llm = llm.bind_tools(list(tools_by_name.values()))

    class AgentState(TypedDict):
        messages: Annotated[list[BaseMessage], add_messages]
        
    class Decision(TypedDict):
        need_tools: bool
        
def agent_node(state: AgentState):
    messages: state["messages"]
        
    need_tool = llm.with_structured_output(Decision).invoke(messages)
        
    tool_check = need_tool["need_tools"]
       
    if tool_check:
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
        
    if res.tool_calls:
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

app = builder.compile(checkpointer=MySQLCheckpointSaver)
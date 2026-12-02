from typing import Any, Dict, Optional
from pydantic import BaseModel, Field


class ProdutoSchema(BaseModel):
    id_produto: Optional[str] = None
    nome: str
    descricao: Optional[str] = ""
    preco: float = Field(gt=0)
    estoque: int = Field(ge=0)
    categoria: str
    detalhes: Dict[str, Any] = {}


class UsuarioSchema(BaseModel):
    id_cliente: Optional[str] = None
    nome: str
    email: Optional[str] = ""
    cpf: str
    senha: str
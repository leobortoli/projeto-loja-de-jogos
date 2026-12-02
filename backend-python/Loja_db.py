import os
from bson import ObjectId
from pymongo import MongoClient


def load_dotenv():
    """Carrega um arquivo .env simples sem depender de python-dotenv."""
    caminho = os.path.join(os.path.dirname(__file__), ".env")
    if not os.path.isfile(caminho):
        return

    with open(caminho, "r", encoding="utf-8") as arquivo:
        for linha in arquivo:
            linha = linha.strip()
            if linha and not linha.startswith("#") and "=" in linha:
                chave, valor = linha.split("=", 1)
                os.environ.setdefault(chave.strip(), valor.strip().strip("'\""))


load_dotenv()
MONGO_URI = os.getenv("MONGO_URI")

if not MONGO_URI:
    raise ValueError("A variável de conexão não foi encontrada!")

client = MongoClient(MONGO_URI)
db = client["loja-de-games"]


def serializar_produto(doc: dict) -> dict:
    return {
        "id_produto": str(doc["_id"]),
        "nome": doc.get("nome", ""),
        "descricao": doc.get("descricao", ""),
        "preco": float(doc.get("preco", 0)),
        "estoque": int(doc.get("estoque", 0)),
        "categoria": doc.get("categoria", ""),
        "detalhes": doc.get("detalhes", {}),
    }


def _filtro_id_ou_nome(id_ou_nome: str) -> dict:
    if ObjectId.is_valid(id_ou_nome):
        return {"_id": ObjectId(id_ou_nome)}
    return {"nome": {"$regex": f"^{id_ou_nome}$", "$options": "i"}}


def cadastrar_produto(database):
    produtos = [
        {"nome": "PlayStation 5", "preco": 4999.90, "estoque": 5, "categoria": "console", "detalhes": {"cor": "Branco", "capacidade": "1TB"}},
        {"nome": "Nintendo Switch 2", "preco": 2999.90, "estoque": 8, "categoria": "console", "detalhes": {"cor": "Branco", "capacidade": "512GB"}},
        {"nome": "Xbox Series X", "preco": 5000.00, "estoque": 6, "categoria": "console", "detalhes": {"cor": "Preto", "capacidade": "1TB"}},
        {"nome": "Final Fantasy XVI", "preco": 249.90, "estoque": 12, "categoria": "jogo", "detalhes": {"plataforma": "PlayStation 5", "genero": "RPG"}},
        {"nome": "The Legend of Zelda: Tears of the Kingdom", "preco": 299.90, "estoque": 13, "categoria": "jogo", "detalhes": {"plataforma": "Nintendo Switch", "genero": "Ação/Aventura"}},
        {"nome": "Halo Infinite", "preco": 199.90, "estoque": 15, "categoria": "jogo", "detalhes": {"plataforma": "Xbox Series X", "genero": "FPS"}},
        {"nome": "Headset JBL Quantum 800", "preco": 199.90, "estoque": 22, "categoria": "acessorio", "detalhes": {"tipo": "Headset", "conectividade": "Sem fio", "Marca": "JBL", "cor": "Preto"}},
        {"nome": "Teclado Mecânico RGB Redragon", "preco": 299.90, "estoque": 18, "categoria": "acessorio", "detalhes": {"tipo": "Teclado", "conectividade": "Com fio", "Marca": "Redragon", "cor": "Preto"}},
        {"nome": "Mouse Gamer RGB Redragon", "preco": 149.90, "estoque": 25, "categoria": "acessorio", "detalhes": {"tipo": "Mouse", "conectividade": "Sem fio", "Marca": "Redragon", "cor": "Preto"}},
        {"nome": "Solid Snake Action Figure", "preco": 300.00, "estoque": 5, "categoria": "action_figure", "detalhes": {"tipo": "Action Figure", "altura": "20cm", "material": "PVC", "personagem": "Solid Snake"}},
        {"nome": "Lightning FFXIII Action Figure", "preco": 350.00, "estoque": 4, "categoria": "action_figure", "detalhes": {"tipo": "Action Figure", "altura": "20cm", "material": "PVC", "personagem": "Lightning"}},
        {"nome": "Hatsune Miku Action Figure", "preco": 400.00, "estoque": 3, "categoria": "action_figure", "detalhes": {"tipo": "Action Figure", "altura": "20cm", "material": "PVC", "personagem": "Hatsune Miku"}},
    ]

    for produto in produtos:
        database["produtos"].update_one(
            {"nome": produto["nome"]},
            {"$set": produto},
            upsert=True,
        )


def listar_todos_produtos(database, categoria: str | None = None) -> list[dict]:
    query = {"categoria": categoria.lower()} if categoria else {}
    return [serializar_produto(p) for p in database["produtos"].find(query)]


def buscar_jogos_por_plataforma(database, plataforma_desejada: str) -> list[dict]:
    query = {
        "categoria": "jogo",
        "detalhes.plataforma": {"$regex": plataforma_desejada, "$options": "i"},
    }
    return [serializar_produto(p) for p in database["produtos"].find(query)]


def buscar_acessorios_por_tipo(database, tipo_desejado: str) -> list[dict]:
    query = {
        "categoria": "acessorio",
        "detalhes.tipo": {"$regex": tipo_desejado, "$options": "i"},
    }
    return [serializar_produto(p) for p in database["produtos"].find(query)]


def buscar_action_figures_por_personagem(database, personagem_desejado: str) -> list[dict]:
    query = {
        "categoria": "action_figure",
        "detalhes.personagem": {"$regex": personagem_desejado, "$options": "i"},
    }
    return [serializar_produto(p) for p in database["produtos"].find(query)]


def buscar_produto_por_id_ou_nome(database, id_ou_nome: str) -> dict | None:
    doc = database["produtos"].find_one(_filtro_id_ou_nome(id_ou_nome))
    return serializar_produto(doc) if doc else None


def inserir_novo_produto(database, dados: dict) -> dict:
    resultado = database["produtos"].insert_one(dados)
    dados["_id"] = resultado.inserted_id
    return serializar_produto(dados)


def atualizar_produto_completo(database, id_ou_nome: str, dados: dict) -> bool:
    resultado = database["produtos"].update_one(_filtro_id_ou_nome(id_ou_nome), {"$set": dados})
    return resultado.matched_count > 0


def atualizar_estoque(database, id_ou_nome: str, novo_estoque: int) -> bool:
    resultado = database["produtos"].update_one(
        _filtro_id_ou_nome(id_ou_nome),
        {"$set": {"estoque": novo_estoque}},
    )
    return resultado.matched_count > 0


def atualizar_preco(database, id_ou_nome: str, novo_preco: float) -> bool:
    resultado = database["produtos"].update_one(
        _filtro_id_ou_nome(id_ou_nome),
        {"$set": {"preco": novo_preco}},
    )
    return resultado.matched_count > 0


def deletar_produto(database, id_ou_nome: str) -> bool:
    resultado = database["produtos"].delete_one(_filtro_id_ou_nome(id_ou_nome))
    return resultado.deleted_count > 0


def inserir_usuario(database, dados: dict) -> str:
    resultado = database["usuarios"].insert_one(dados)
    return str(resultado.inserted_id)
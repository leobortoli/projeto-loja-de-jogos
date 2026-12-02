from typing import Optional
from fastapi import FastAPI, HTTPException, Query
import Loja_db
from UsuarioSchema import ProdutoSchema, UsuarioSchema

app = FastAPI(title="API Loja de Games")


@app.on_event("startup")
def startup_event():
    Loja_db.client.admin.command("ping")
    Loja_db.cadastrar_produto(Loja_db.db)


@app.get("/api/produtos")
def listar_produtos(
    categoria: Optional[str] = Query(None),
    plataforma: Optional[str] = Query(None),
    tipo: Optional[str] = Query(None),
    personagem: Optional[str] = Query(None),
):
    if plataforma:
        return Loja_db.buscar_jogos_por_plataforma(Loja_db.db, plataforma)
    if tipo:
        return Loja_db.buscar_acessorios_por_tipo(Loja_db.db, tipo)
    if personagem:
        return Loja_db.buscar_action_figures_por_personagem(Loja_db.db, personagem)
    return Loja_db.listar_todos_produtos(Loja_db.db, categoria)


@app.get("/api/produtos/{id_ou_nome}")
def obter_produto(id_ou_nome: str):
    produto = Loja_db.buscar_produto_por_id_ou_nome(Loja_db.db, id_ou_nome)
    if not produto:
        raise HTTPException(status_code=404, detail="Produto não encontrado.")
    return produto


@app.post("/api/produtos", status_code=201)
def criar_produto(produto: ProdutoSchema):
    dados = {
        "nome": produto.nome.strip(),
        "descricao": produto.descricao or "",
        "preco": produto.preco,
        "estoque": produto.estoque,
        "categoria": produto.categoria.strip().lower(),
        "detalhes": produto.detalhes,
    }
    return Loja_db.inserir_novo_produto(Loja_db.db, dados)


@app.put("/api/produtos/{id_ou_nome}")
def atualizar_produto(id_ou_nome: str, produto: ProdutoSchema):
    dados = {
        "nome": produto.nome.strip(),
        "descricao": produto.descricao or "",
        "preco": produto.preco,
        "estoque": produto.estoque,
        "categoria": produto.categoria.strip().lower(),
        "detalhes": produto.detalhes,
    }
    if not Loja_db.atualizar_produto_completo(Loja_db.db, id_ou_nome, dados):
        raise HTTPException(status_code=404, detail="Produto não encontrado.")
    return {"mensagem": "Produto atualizado com sucesso."}


@app.patch("/api/produtos/{id_ou_nome}/estoque")
def atualizar_estoque(id_ou_nome: str, novo_estoque: int = Query(..., ge=0)):
    if not Loja_db.atualizar_estoque(Loja_db.db, id_ou_nome, novo_estoque):
        raise HTTPException(status_code=404, detail="Produto não encontrado.")
    return {"mensagem": f"Estoque atualizado para {novo_estoque}."}


@app.patch("/api/produtos/{id_ou_nome}/preco")
def atualizar_preco(id_ou_nome: str, novo_preco: float = Query(..., gt=0)):
    if not Loja_db.atualizar_preco(Loja_db.db, id_ou_nome, novo_preco):
        raise HTTPException(status_code=404, detail="Produto não encontrado.")
    return {"mensagem": f"Preço atualizado para R$ {novo_preco:.2f}."}


@app.delete("/api/produtos/{id_ou_nome}")
def deletar_produto(id_ou_nome: str):
    if not Loja_db.deletar_produto(Loja_db.db, id_ou_nome):
        raise HTTPException(status_code=404, detail="Produto não encontrado.")
    return {"mensagem": "Produto deletado com sucesso."}


@app.post("/db/usuarios", status_code=201)
def criar_usuario(usuario: UsuarioSchema):
    dados = usuario.model_dump(exclude={"id_cliente"})
    id_gerado = Loja_db.inserir_usuario(Loja_db.db, dados)
    return {"id_cliente": id_gerado, "mensagem": "Usuário salvo com sucesso."}
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/produtos")]
public class ProdutosController : ControllerBase
{
    private readonly PythonApiService _pythonService;

    public ProdutosController(PythonApiService pythonService)
    {
        _pythonService = pythonService;
    }

    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] string? categoria,
        [FromQuery] string? plataforma,
        [FromQuery] string? tipo,
        [FromQuery] string? personagem)
    {
        var produtos = await _pythonService.ListarProdutosAsync(categoria, plataforma, tipo, personagem);
        return Ok(produtos);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> Obter(string id)
    {
        var produto = await _pythonService.ObterProdutoAsync(id);
        if (produto == null)
            return NotFound(new { mensagem = "Produto não encontrado." });

        return Ok(produto);
    }

    [HttpPost]
    public async Task<IActionResult> Criar([FromBody] ProdutoDto produtoDto)
    {
        var sucesso = await _pythonService.CriarProdutoAsync(produtoDto);
        if (!sucesso)
            return StatusCode(500, new { mensagem = "Erro ao persistir o produto no serviço Python/MongoDB." });

        return StatusCode(201, new { mensagem = "Produto criado com sucesso!" });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Atualizar(string id, [FromBody] ProdutoDto produtoDto)
    {
        var sucesso = await _pythonService.AtualizarProdutoAsync(id, produtoDto);
        if (!sucesso)
            return NotFound(new { mensagem = "Produto não encontrado para atualização." });

        return Ok(new { mensagem = "Produto atualizado com sucesso!" });
    }

    [HttpPatch("{id}/estoque")]
    public async Task<IActionResult> AtualizarEstoque(string id, [FromQuery] int novoEstoque)
    {
        var sucesso = await _pythonService.AtualizarEstoqueAsync(id, novoEstoque);
        if (!sucesso)
            return NotFound(new { mensagem = "Produto não encontrado." });

        return Ok(new { mensagem = "Estoque atualizado com sucesso!" });
    }

    [HttpPatch("{id}/preco")]
    public async Task<IActionResult> AtualizarPreco(string id, [FromQuery] decimal novoPreco)
    {
        var sucesso = await _pythonService.AtualizarPrecoAsync(id, novoPreco);
        if (!sucesso)
            return NotFound(new { mensagem = "Produto não encontrado." });

        return Ok(new { mensagem = "Preço atualizado com sucesso!" });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Excluir(string id)
    {
        var sucesso = await _pythonService.ExcluirProdutoAsync(id);
        if (!sucesso)
            return NotFound(new { mensagem = "Produto não encontrado para exclusão." });

        return Ok(new { mensagem = "Produto excluído com sucesso!" });
    }
}
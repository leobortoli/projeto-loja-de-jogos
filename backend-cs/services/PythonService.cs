using System.Net.Http.Json;

public class PythonApiService
{
    private readonly HttpClient _httpClient;

    public PythonApiService(HttpClient httpClient)
    {
        _httpClient = httpClient;
        _httpClient.BaseAddress = new Uri("http://localhost:8000");
    }

    public async Task<List<ProdutoDto>> ListarProdutosAsync(
        string? categoria = null,
        string? plataforma = null,
        string? tipo = null,
        string? personagem = null)
    {
        var queryParams = new List<string>();
        if (!string.IsNullOrWhiteSpace(categoria)) queryParams.Add($"categoria={Uri.EscapeDataString(categoria)}");
        if (!string.IsNullOrWhiteSpace(plataforma)) queryParams.Add($"plataforma={Uri.EscapeDataString(plataforma)}");
        if (!string.IsNullOrWhiteSpace(tipo)) queryParams.Add($"tipo={Uri.EscapeDataString(tipo)}");
        if (!string.IsNullOrWhiteSpace(personagem)) queryParams.Add($"personagem={Uri.EscapeDataString(personagem)}");

        var url = "/api/produtos" + (queryParams.Count > 0 ? "?" + string.Join("&", queryParams) : "");
        return await _httpClient.GetFromJsonAsync<List<ProdutoDto>>(url) ?? new List<ProdutoDto>();
    }

    public async Task<ProdutoDto?> ObterProdutoAsync(string idOuNome)
    {
        if (string.IsNullOrWhiteSpace(idOuNome)) return null;

        var response = await _httpClient.GetAsync($"/api/produtos/{Uri.EscapeDataString(idOuNome)}");
        if (!response.IsSuccessStatusCode) return null;

        return await response.Content.ReadFromJsonAsync<ProdutoDto>();
    }

    public async Task<bool> CriarProdutoAsync(ProdutoDto produto)
    {
        if (string.IsNullOrWhiteSpace(produto.Nome) ||
            string.IsNullOrWhiteSpace(produto.Categoria) ||
            produto.Preco <= 0 ||
            produto.Estoque < 0)
        {
            return false;
        }

        var response = await _httpClient.PostAsJsonAsync("/api/produtos", produto);
        return response.IsSuccessStatusCode;
    }

    public async Task<bool> AtualizarProdutoAsync(string idOuNome, ProdutoDto produto)
    {
        if (string.IsNullOrWhiteSpace(idOuNome) ||
            string.IsNullOrWhiteSpace(produto.Nome) ||
            string.IsNullOrWhiteSpace(produto.Categoria) ||
            produto.Preco <= 0 ||
            produto.Estoque < 0)
        {
            return false;
        }

        var response = await _httpClient.PutAsJsonAsync($"/api/produtos/{Uri.EscapeDataString(idOuNome)}", produto);
        return response.IsSuccessStatusCode;
    }

    public async Task<bool> AtualizarEstoqueAsync(string idOuNome, int novoEstoque)
    {
        if (string.IsNullOrWhiteSpace(idOuNome) || novoEstoque < 0) return false;

        var response = await _httpClient.PatchAsync(
            $"/api/produtos/{Uri.EscapeDataString(idOuNome)}/estoque?novo_estoque={novoEstoque}", null);
        return response.IsSuccessStatusCode;
    }

    public async Task<bool> AtualizarPrecoAsync(string idOuNome, decimal novoPreco)
    {
        if (string.IsNullOrWhiteSpace(idOuNome) || novoPreco <= 0) return false;

        var response = await _httpClient.PatchAsync(
            $"/api/produtos/{Uri.EscapeDataString(idOuNome)}/preco?novo_preco={novoPreco.ToString(System.Globalization.CultureInfo.InvariantCulture)}", null);
        return response.IsSuccessStatusCode;
    }

    public async Task<bool> ExcluirProdutoAsync(string idOuNome)
    {
        if (string.IsNullOrWhiteSpace(idOuNome)) return false;

        var response = await _httpClient.DeleteAsync($"/api/produtos/{Uri.EscapeDataString(idOuNome)}");
        return response.IsSuccessStatusCode;
    }
}
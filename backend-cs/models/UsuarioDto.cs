// UsuarioDto.cs
using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

public record UsuarioDto(
    [property: JsonPropertyName("id_cliente")]
    string? IdCliente,

    [property: JsonPropertyName("nome")]
    [Required(ErrorMessage = "O nome é obrigatório")]
    string Nome,

    [property: JsonPropertyName("email")]
    string? Email,

    [property: JsonPropertyName("cpf")]
    [StringLength(11, MinimumLength = 11, ErrorMessage = "O CPF deve ter 11 dígitos")]
    string Cpf,

    [property: JsonPropertyName("senha")]
    [Required(ErrorMessage = "A senha é obrigatória")]
    string Senha
);
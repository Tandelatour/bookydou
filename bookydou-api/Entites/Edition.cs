namespace Bookydou.Api.Entites;

public sealed class Edition
{
    public int EditionId { get; set; }

    public string Nom { get; set; } = string.Empty;

    public ICollection<Livre> Livres { get; set; } = [];
}

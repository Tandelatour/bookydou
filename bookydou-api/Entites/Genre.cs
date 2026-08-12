namespace Bookydou.Api.Entites;

public sealed class Genre
{
    public int GenreId { get; set; }

    public string Libelle { get; set; } = string.Empty;

    public ICollection<Livre> Livres { get; set; } = [];
}

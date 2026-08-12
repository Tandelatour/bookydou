namespace Bookydou.Api.Entites;

public sealed class Auteur
{
    public int AuteurId { get; set; }

    public string Nom { get; set; } = string.Empty;

    public string? Prenom { get; set; }

    public DateOnly? DateNaissance { get; set; }

    public DateOnly? DateDeces { get; set; }

    public ICollection<Livre> Livres { get; set; } = [];
}

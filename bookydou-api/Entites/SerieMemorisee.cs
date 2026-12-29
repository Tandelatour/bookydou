namespace Bookydou.Api.Entites;

// Résultat d'une recherche de série, gardé pour être affiché immédiatement la fois suivante.
public sealed class SerieMemorisee
{
    public string Cle { get; set; } = string.Empty;

    public string Contenu { get; set; } = string.Empty;

    public DateTime DateMiseAJour { get; set; } = DateTime.UtcNow;
}

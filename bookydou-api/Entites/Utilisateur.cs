namespace Bookydou.Api.Entites;

public sealed class Utilisateur
{
    public int UtilisateurId { get; set; }

    public string Email { get; set; } = string.Empty;

    public string Login { get; set; } = string.Empty;

    public string MotDePasseHash { get; set; } = string.Empty;

    public string? Nom { get; set; }

    public string? Prenom { get; set; }

    public string? ImageProfilUrl { get; set; }

    public byte[]? ImageProfilDonnees { get; set; }

    public string? ImageProfilTypeMime { get; set; }

    public DateTime DateCreation { get; set; } = DateTime.UtcNow;

    public DateTime? DateModification { get; set; }

    public DateTime? DateSuppression { get; set; }

    public int? CollectionParDefautId { get; set; }

    public ICollection<Collection> Collections { get; set; } = [];

    public ICollection<CompteAuthentificationExterne> ComptesAuthentificationExterne { get; set; } = [];

    public ICollection<CollectionMembre> CollectionsPartagees { get; set; } = [];

    public ICollection<InvitationCollection> InvitationsCollection { get; set; } = [];

    public ICollection<LectureCollectionLivre> LecturesCollection { get; set; } = [];

    public Collection? CollectionParDefaut { get; set; }
}

using Bookydou.Api.Entites;

namespace Bookydou.Api.Services;

public sealed record ResultatAuthentificationExterne(
    bool EstReussi,
    Utilisateur? Utilisateur,
    string? CodeErreur)
{
    public static ResultatAuthentificationExterne Reussite(Utilisateur utilisateur)
    {
        return new ResultatAuthentificationExterne(true, utilisateur, null);
    }

    public static ResultatAuthentificationExterne Echec(string codeErreur)
    {
        return new ResultatAuthentificationExterne(false, null, codeErreur);
    }
}

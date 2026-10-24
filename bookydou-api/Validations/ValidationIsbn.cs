namespace Bookydou.Api.Validations;

public static class ValidationIsbn
{
    public static bool EstValide(string? isbn)
    {
        var isbnNormalise = Normaliser(isbn);

        return isbnNormalise.Length switch
        {
            10 => EstIsbn10Valide(isbnNormalise),
            13 => EstIsbn13Valide(isbnNormalise),
            _ => false,
        };
    }

    // L'ISBN est facultatif : un champ vide donne null, pour permettre les livres qui n'en ont pas.
    public static string? NormaliserFacultatif(string? isbn)
    {
        var isbnNormalise = Normaliser(isbn);

        return isbnNormalise.Length == 0 ? null : isbnNormalise;
    }

    public static string Normaliser(string? isbn)
    {
        return string.Concat((isbn ?? string.Empty).Where(caractere => char.IsLetterOrDigit(caractere)))
            .ToUpperInvariant();
    }

    private static bool EstIsbn10Valide(string isbn)
    {
        if (!isbn.Take(9).All(char.IsDigit))
        {
            return false;
        }

        if (!char.IsDigit(isbn[9]) && isbn[9] != 'X')
        {
            return false;
        }

        var somme = 0;

        for (var index = 0; index < 9; index++)
        {
            somme += (10 - index) * (isbn[index] - '0');
        }

        somme += isbn[9] == 'X' ? 10 : isbn[9] - '0';

        return somme % 11 == 0;
    }

    private static bool EstIsbn13Valide(string isbn)
    {
        if (!isbn.All(char.IsDigit))
        {
            return false;
        }

        var somme = 0;

        for (var index = 0; index < 12; index++)
        {
            var multiplicateur = index % 2 == 0 ? 1 : 3;
            somme += (isbn[index] - '0') * multiplicateur;
        }

        var cleAttendue = (10 - (somme % 10)) % 10;

        return cleAttendue == isbn[12] - '0';
    }
}

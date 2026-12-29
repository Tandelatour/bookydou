namespace Bookydou.Api.Validations;

public static class ValidationImage
{
    // Marge pour les en-têtes du formulaire d'envoi, en plus de la taille maximale de l'image elle-même.
    public const long MargeFormulaireOctets = 64 * 1024;

    // Le type annoncé par le navigateur n'est pas fiable : on reconnaît le format aux premiers octets du fichier.
    public static string? DetecterTypeMime(ReadOnlySpan<byte> donnees)
    {
        if (donnees.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]))
        {
            return "image/jpeg";
        }

        if (donnees.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))
        {
            return "image/png";
        }

        return donnees.Length >= 12 && donnees.StartsWith("RIFF"u8) && donnees[8..12].SequenceEqual("WEBP"u8)
            ? "image/webp"
            : null;
    }
}

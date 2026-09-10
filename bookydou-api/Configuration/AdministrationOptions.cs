namespace Bookydou.Api.Configuration;

public sealed class AdministrationOptions
{
    public const string NomSection = "Administration";

    public string[] FirebaseUids { get; init; } = [];

    public bool EstAdministrateur(string? firebaseUid) =>
        !string.IsNullOrWhiteSpace(firebaseUid)
        && FirebaseUids.Any(uid => string.Equals(uid, firebaseUid, StringComparison.Ordinal));
}

namespace Bookydou.Api.Services;

public sealed class ErreurRechercheLivresExterneException : Exception
{
    public int CodeStatutHttp { get; }
    public IReadOnlyList<DiagnosticRechercheLivres> Diagnostics { get; }

    public ErreurRechercheLivresExterneException(
        string message,
        int codeStatutHttp,
        IReadOnlyList<DiagnosticRechercheLivres>? diagnostics = null)
        : base(message)
    {
        CodeStatutHttp = codeStatutHttp;
        Diagnostics = diagnostics ?? [];
    }
}

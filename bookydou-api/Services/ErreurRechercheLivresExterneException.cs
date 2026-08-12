namespace Bookydou.Api.Services;

public sealed class ErreurRechercheLivresExterneException : Exception
{
    public int CodeStatutHttp { get; }

    public ErreurRechercheLivresExterneException(string message, int codeStatutHttp)
        : base(message)
    {
        CodeStatutHttp = codeStatutHttp;
    }
}

namespace Bookydou.Api.Services;

public sealed class ErreurLivresCollectionException : Exception
{
    public int CodeStatut { get; }

    public ErreurLivresCollectionException(string message, int codeStatut)
        : base(message)
    {
        CodeStatut = codeStatut;
    }
}

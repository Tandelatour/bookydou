using System.Text;
using System.Text.Json;

namespace Bookydou.Api.Services;

public sealed class JournalRechercheLivres
{
    private static readonly JsonSerializerOptions OptionsJson = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    private readonly ILogger<JournalRechercheLivres> _journalisation;
    private readonly SemaphoreSlim _verrou = new(1, 1);
    private readonly string _cheminFichier;

    public JournalRechercheLivres(IHostEnvironment environnement, ILogger<JournalRechercheLivres> journalisation)
    {
        _journalisation = journalisation;
        _cheminFichier = Path.Combine(environnement.ContentRootPath, "logs", "recherches-livres.jsonl");
    }

    public async Task EnregistrerAsync(
        string terme,
        bool estAutocompletion,
        bool estRechercheParIsbn,
        int codeStatut,
        object? resultat,
        string? erreur = null,
        IReadOnlyList<DiagnosticRechercheLivres>? diagnostics = null)
    {
        var entree = new
        {
            DateUtc = DateTime.UtcNow,
            Terme = terme,
            EstAutocompletion = estAutocompletion,
            EstRechercheParIsbn = estRechercheParIsbn,
            CodeStatut = codeStatut,
            Fournisseurs = diagnostics ?? [],
            Resultat = resultat,
            Erreur = erreur,
        };

        try
        {
            var dossier = Path.GetDirectoryName(_cheminFichier);
            if (!string.IsNullOrWhiteSpace(dossier))
            {
                Directory.CreateDirectory(dossier);
            }

            var contenu = JsonSerializer.Serialize(entree, OptionsJson) + Environment.NewLine;
            await _verrou.WaitAsync();
            try
            {
                await File.AppendAllTextAsync(_cheminFichier, contenu, Encoding.UTF8);
            }
            finally
            {
                _verrou.Release();
            }
        }
        catch (Exception exception)
        {
            _journalisation.LogError(exception, "Impossible d'écrire le journal des recherches de livres.");
        }
    }
}

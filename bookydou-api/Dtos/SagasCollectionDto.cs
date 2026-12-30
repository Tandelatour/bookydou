using System.Text.Json.Serialization;

namespace Bookydou.Api.Dtos;

// Livres d'une collection réunis par saga ; LivresHorsSaga contient tous les autres.
public sealed record SagasCollectionDto(
    IReadOnlyList<SagaCollectionDto> Sagas,
    IReadOnlyList<int> LivresHorsSaga);

// TomesManquants : tomes trouvés dans les catalogues et absents de la collection.
// NumerosSansFiche : numéros sautés avant le dernier tome connu, pour lesquels aucun livre n'a été trouvé.
public sealed record SagaCollectionDto(
    string Cle,
    string Nom,
    EtatSaga Etat,
    IReadOnlyList<LivreSagaDto> Livres,
    IReadOnlyList<TomeSerieDto> TomesManquants,
    IReadOnlyList<int> NumerosSansFiche);

public sealed record LivreSagaDto(int LivreId, int? Numero);

// AVerifier : la saga n'a pas encore été cherchée dans les catalogues, ou l'a été il y a longtemps.
[JsonConverter(typeof(JsonStringEnumConverter<EtatSaga>))]
public enum EtatSaga
{
    AVerifier,
    Trouvee,
    Introuvable,
}

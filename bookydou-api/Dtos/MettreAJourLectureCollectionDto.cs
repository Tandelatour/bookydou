using System.Text.Json.Serialization;

namespace Bookydou.Api.Dtos;

public sealed class MettreAJourLectureCollectionDto
{
    [JsonRequired]
    public bool Lu { get; init; }
}

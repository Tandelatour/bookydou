using System.Text.Json;

namespace Bookydou.Api.Services;

internal sealed class ClientJsonExterne(HttpClient httpClient)
{
    private static readonly TimeSpan DelaiMaxRequeteExterne = TimeSpan.FromSeconds(10);
    private static readonly JsonSerializerOptions OptionsJson = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    // Google Books et Open Library ont régulièrement des pannes passagères : une seconde tentative suffit souvent.
    public async Task<ResultatReponseJson<T>> RecupererAsync<T>(string url, CancellationToken cancellationToken)
    {
        var reponse = await TenterAsync<T>(url, cancellationToken);
        if (reponse.CodeStatutHttp is not (500 or 503))
        {
            return reponse;
        }

        await Task.Delay(TimeSpan.FromMilliseconds(400), cancellationToken);
        return await TenterAsync<T>(url, cancellationToken);
    }

    private async Task<ResultatReponseJson<T>> TenterAsync<T>(string url, CancellationToken cancellationToken)
    {
        using var delaiRequeteExterne = new CancellationTokenSource(DelaiMaxRequeteExterne);
        using var annulationRequete = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, delaiRequeteExterne.Token);

        try
        {
            using var response = await httpClient.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, annulationRequete.Token);
            if (!response.IsSuccessStatusCode)
            {
                return new ResultatReponseJson<T>(default, (int)response.StatusCode);
            }

            await using var flux = await response.Content.ReadAsStreamAsync(annulationRequete.Token);
            var corps = await JsonSerializer.DeserializeAsync<T>(flux, OptionsJson, annulationRequete.Token);
            return new ResultatReponseJson<T>(corps, null);
        }
        catch (HttpRequestException)
        {
            return new ResultatReponseJson<T>(default, 503);
        }
        catch (OperationCanceledException) when (delaiRequeteExterne.IsCancellationRequested && !cancellationToken.IsCancellationRequested)
        {
            return new ResultatReponseJson<T>(default, 504);
        }
        catch (OperationCanceledException)
        {
            return new ResultatReponseJson<T>(default, 499);
        }
        catch (JsonException)
        {
            return new ResultatReponseJson<T>(default, 502);
        }
    }
}

internal sealed record ResultatReponseJson<T>(T? Corps, int? CodeStatutHttp);

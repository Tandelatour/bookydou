using System.Net.Http.Json;
using System.Text.Json;

namespace Bookydou.Api.Tests.Outils;

public static class ExtensionsHttp
{
    private static readonly JsonSerializerOptions OptionsJson = new(JsonSerializerDefaults.Web);

    public static async Task<T> LireAsync<T>(this HttpResponseMessage reponse)
    {
        reponse.EnsureSuccessStatusCode();
        return (await reponse.Content.ReadFromJsonAsync<T>(OptionsJson))!;
    }

    public static Task<HttpResponseMessage> PatchAsJsonAsync<T>(this HttpClient client, string adresse, T contenu)
    {
        return client.PatchAsync(adresse, JsonContent.Create(contenu, options: OptionsJson));
    }
}

public static class ExtensionsReponseHttp
{
    public static async Task<T> LireAsync<T>(this Task<HttpResponseMessage> reponse)
    {
        return await (await reponse).LireAsync<T>();
    }
}

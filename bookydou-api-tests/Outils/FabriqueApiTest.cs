using System.Net.Http.Headers;
using Bookydou.Api.Donnees;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Bookydou.Api.Tests.Outils;

// Démarre l'API complète en mémoire, avec une base SQLite en mémoire à la place de MariaDB
// et une authentification de test à la place de Firebase. Aucun service extérieur n'est contacté.
public sealed class FabriqueApiTest : WebApplicationFactory<Program>
{
    private readonly SqliteConnection _connexion = new("DataSource=:memory:");

    public FabriqueApiTest()
    {
        // La base en mémoire vit tant que cette connexion reste ouverte.
        _connexion.Open();

        // Le schéma est créé avant le démarrage de l'API, qui lit ses clés de protection des données en base.
        var options = new DbContextOptionsBuilder<BookydouDbContext>().UseSqlite(_connexion).Options;
        using var contexte = new BookydouDbContext(options);
        contexte.Database.EnsureCreated();
    }

    public JeuDeDonnees Donnees => new(Services);

    public HttpClient CreerClientPour(int utilisateurId)
    {
        var client = CreateClient();
        client.DefaultRequestHeaders.Add(GestionnaireAuthentificationTest.EnTeteUtilisateur, utilisateurId.ToString());
        client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        return client;
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.UseSetting("Firebase:ProjectId", "bookydou-tests");
        builder.UseSetting("Database:Host", "base-de-test");
        builder.UseSetting("Database:Name", "bookydou");
        builder.UseSetting("Database:Username", "tests");
        builder.UseSetting("Database:Password", "tests");

        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<DbContextOptions<BookydouDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<BookydouDbContext>>();
            services.AddDbContext<BookydouDbContext>(options => options.UseSqlite(_connexion));

            services.AddAuthentication()
                .AddScheme<AuthenticationSchemeOptions, GestionnaireAuthentificationTest>(GestionnaireAuthentificationTest.NomSchema, null);
            services.PostConfigure<AuthenticationOptions>(options =>
            {
                options.DefaultScheme = GestionnaireAuthentificationTest.NomSchema;
                options.DefaultAuthenticateScheme = GestionnaireAuthentificationTest.NomSchema;
                options.DefaultChallengeScheme = GestionnaireAuthentificationTest.NomSchema;
            });
        });
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing)
        {
            _connexion.Dispose();
        }
    }
}

using Bookydou.Api.Configuration;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Bookydou.Api.Donnees;

// Utilisée par les outils EF Core (création de migrations, bundle de migrations) à la place
// du démarrage complet de l'API : seule la configuration de la base est nécessaire, ce qui
// permet de construire le bundle sans Firebase ni secret, puis de l'exécuter en production
// avec le même appsettings.Production.json que l'API.
public sealed class BookydouDbContextFactory : IDesignTimeDbContextFactory<BookydouDbContext>
{
    public BookydouDbContext CreateDbContext(string[] args)
    {
        var environnement = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Development";
        var configuration = new ConfigurationBuilder()
            .SetBasePath(Directory.GetCurrentDirectory())
            .AddJsonFile("appsettings.json", optional: true)
            .AddJsonFile($"appsettings.{environnement}.json", optional: true)
            .AddUserSecrets<BookydouDbContextFactory>(optional: true)
            .AddEnvironmentVariables()
            .Build();

        var baseDeDonnees = configuration
            .GetSection(BaseDeDonneesOptions.NomSection)
            .Get<BaseDeDonneesOptions>()
            ?? new BaseDeDonneesOptions();

        // La version du serveur est fixée par la configuration : aucune connexion n'est ouverte ici.
        var options = new DbContextOptionsBuilder<BookydouDbContext>()
            .UseMySql(baseDeDonnees.ConstruireChaineConnexion(), baseDeDonnees.ObtenirVersionServeur())
            .Options;

        return new BookydouDbContext(options);
    }
}

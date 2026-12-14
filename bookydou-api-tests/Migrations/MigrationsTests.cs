using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Bookydou.Api.Tests.Migrations;

public sealed class MigrationsTests
{
    // Variable facultative : chaîne de connexion vers une base MariaDB jetable (jamais la production).
    private const string VariableBaseMariaDb = "BOOKYDOU_TESTS_MARIADB";

    [Fact]
    public void ChaqueChangementDuModeleASaMigration()
    {
        using var contexte = CreerContexte("Server=localhost;Database=bookydou_sans_connexion");

        Assert.False(
            contexte.Database.HasPendingModelChanges(),
            "Le modèle EF Core a changé sans migration : lancez « dotnet ef migrations add <Nom> ».");
    }

    [Fact]
    public void ToutesLesMigrationsProduisentUnScriptSql()
    {
        using var contexte = CreerContexte("Server=localhost;Database=bookydou_sans_connexion");
        var migrations = contexte.Database.GetMigrations().ToList();

        var script = contexte.GetService<IMigrator>().GenerateScript();

        Assert.NotEmpty(migrations);
        Assert.All(migrations, migration => Assert.Contains($"'{migration}'", script));
    }

    [Fact]
    public async Task LesMigrationsSAppliquentSurUneBaseMariaDbVide()
    {
        var chaineConnexion = Environment.GetEnvironmentVariable(VariableBaseMariaDb);
        Assert.SkipWhen(string.IsNullOrWhiteSpace(chaineConnexion), $"{VariableBaseMariaDb} n'est pas définie.");

        await using var contexte = CreerContexte(chaineConnexion!);
        await contexte.Database.EnsureDeletedAsync();
        try
        {
            await contexte.Database.MigrateAsync();

            Assert.Empty(await contexte.Database.GetPendingMigrationsAsync());
            Assert.Equal(0, await contexte.Utilisateurs.CountAsync());
        }
        finally
        {
            await contexte.Database.EnsureDeletedAsync();
        }
    }

    private static BookydouDbContext CreerContexte(string chaineConnexion)
    {
        // Même version de serveur que la production : aucune connexion n'est ouverte pour les deux premiers tests.
        var options = new DbContextOptionsBuilder<BookydouDbContext>()
            .UseMySql(chaineConnexion, new BaseDeDonneesOptions().ObtenirVersionServeur())
            .Options;
        return new BookydouDbContext(options);
    }
}

using Microsoft.EntityFrameworkCore;
using MySqlConnector;

namespace Bookydou.Api.Configuration;

public sealed class BaseDeDonneesOptions
{
    public const string NomSection = "Database";

    public string Host { get; init; } = string.Empty;

    public uint Port { get; init; } = 3306;

    public string Name { get; init; } = string.Empty;

    public string Username { get; init; } = string.Empty;

    public string Password { get; init; } = string.Empty;

    public string ServerVersion { get; init; } = "11.4.2-mariadb";

    public bool EstComplete()
    {
        return !string.IsNullOrWhiteSpace(Host)
            && !string.IsNullOrWhiteSpace(Name)
            && !string.IsNullOrWhiteSpace(Username)
            && !string.IsNullOrWhiteSpace(Password);
    }

    public string ConstruireChaineConnexion()
    {
        var constructeur = new MySqlConnectionStringBuilder
        {
            Server = Host,
            Port = Port,
            Database = Name,
            UserID = Username,
            Password = Password,
            AllowUserVariables = true
        };

        return constructeur.ConnectionString;
    }

    public Microsoft.EntityFrameworkCore.ServerVersion ObtenirVersionServeur()
    {
        return Microsoft.EntityFrameworkCore.ServerVersion.Parse(this.ServerVersion);
    }
}

using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Bookydou.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;

var builder = WebApplication.CreateBuilder(args);

// Aucune demande normale n'approche cette taille ; les envois d'images ont leur propre limite.
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 5 * 1024 * 1024);

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>()
    ?? ["http://localhost:5173", "https://localhost:5173"];

var configurationBaseDeDonnees = builder.Configuration
    .GetSection(BaseDeDonneesOptions.NomSection)
    .Get<BaseDeDonneesOptions>()
    ?? new BaseDeDonneesOptions();

var identifiantProjetFirebase = builder.Configuration["Firebase:ProjectId"];
var configurationAdministration = builder.Configuration
    .GetSection(AdministrationOptions.NomSection)
    .Get<AdministrationOptions>()
    ?? new AdministrationOptions();

if (string.IsNullOrWhiteSpace(identifiantProjetFirebase))
{
    throw new InvalidOperationException("La configuration Firebase:ProjectId est obligatoire.");
}

builder.Services.AddControllers();
builder.Services.AjouterLimitationRequetes();
if (!builder.Environment.IsDevelopment())
{
    builder.Services.Configure<ForwardedHeadersOptions>(options =>
    {
        options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Clear();
    });
}
builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.Authority = $"https://securetoken.google.com/{identifiantProjetFirebase}";
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = $"https://securetoken.google.com/{identifiantProjetFirebase}",
            ValidateAudience = true,
            ValidAudience = identifiantProjetFirebase,
        };
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async contexte =>
            {
                var firebaseUid = contexte.Principal?.FindFirstValue("sub");
                if (string.IsNullOrWhiteSpace(firebaseUid) || contexte.Principal?.Identity is not ClaimsIdentity identite)
                {
                    return;
                }

                using var portee = contexte.HttpContext.RequestServices.CreateScope();
                var baseDeDonnees = portee.ServiceProvider.GetRequiredService<BookydouDbContext>();
                int? utilisateurId;
                try
                {
                    utilisateurId = await baseDeDonnees.Utilisateurs
                        .Where(utilisateur => utilisateur.FirebaseUid == firebaseUid && utilisateur.DateSuppression == null)
                        .Select(utilisateur => (int?)utilisateur.UtilisateurId)
                        .SingleOrDefaultAsync(contexte.HttpContext.RequestAborted);
                }
                catch (OperationCanceledException) when (contexte.HttpContext.RequestAborted.IsCancellationRequested)
                {
                    // Le navigateur a abandonné la requête : inutile de poursuivre l'authentification.
                    contexte.Fail("Requête abandonnée par le client.");
                    return;
                }

                if (utilisateurId.HasValue)
                {
                    identite.AddClaim(new Claim(ClaimTypes.NameIdentifier, utilisateurId.Value.ToString()));
                }
            },
        };
    });

builder.Services.Configure<AdministrationOptions>(
    builder.Configuration.GetSection(AdministrationOptions.NomSection));
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("Administration", politique =>
    {
        politique.RequireAuthenticatedUser();
        politique.RequireAssertion(contexte =>
            configurationAdministration.EstAdministrateur(contexte.User.FindFirstValue("sub")));
    });
});
builder.Services.AddScoped<ServiceAuthentificationUtilisateur>();
builder.Services.AddScoped<ServiceCycleVieUtilisateur>();
builder.Services.Configure<AntiRobotOptions>(
    builder.Configuration.GetSection(AntiRobotOptions.NomSection));
builder.Services.AddHttpClient<ServiceVerificationAntiRobot>(httpClient => httpClient.Timeout = TimeSpan.FromSeconds(8));
builder.Services.AddScoped<ServiceGestionCollections>();
builder.Services.AddScoped<ServiceAutorisationCollections>();
builder.Services.AddScoped<ServiceFichesLivres>();
builder.Services.AddScoped<ServiceTickets>();
builder.Services.AddScoped<ServiceLivresCollection>();
builder.Services.AddSingleton<JournalRechercheLivres>();
builder.Services.AddScoped<ServiceRechercheLivresLocale>();
builder.Services.AddScoped<ServiceRechercheSeries>();
builder.Services.AddSingleton<ServiceMemoireSeries>();
builder.Services.AddSingleton<ServiceIndexTomes>();
builder.Services.AddScoped<ServiceSagasCollection>();
if (!builder.Environment.IsDevelopment())
{
    builder.Services.AddHostedService<PreparationSeriesPopulaires>();
}

builder.Services.AddMemoryCache();
// La BnF refuse les demandes dont le logiciel ne se présente pas, et Open Library les limite davantage.
static void ConfigurerClientCatalogue(HttpClient httpClient, int delaiSecondes)
{
    httpClient.Timeout = TimeSpan.FromSeconds(delaiSecondes);
    httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("BibliothequePersonnelle/1.0");
}

builder.Services.AddHttpClient<ServiceRechercheLivresBnf>(httpClient => ConfigurerClientCatalogue(httpClient, 15));
builder.Services.AddHttpClient<ServiceRechercheSeriesBnf>(httpClient => ConfigurerClientCatalogue(httpClient, 80));
builder.Services.AddHttpClient<ServiceRechercheSeriesOpenLibrary>(httpClient => ConfigurerClientCatalogue(httpClient, 15));
builder.Services.AddHttpClient<ServiceRechercheLivresExterne>(httpClient => ConfigurerClientCatalogue(httpClient, 15));
builder.Services.Configure<BaseDeDonneesOptions>(
    builder.Configuration.GetSection(BaseDeDonneesOptions.NomSection));
builder.Services.Configure<FournisseurLivresOptions>(
    builder.Configuration.GetSection(FournisseurLivresOptions.NomSection));
builder.Services.AddDbContext<BookydouDbContext>(options =>
{
    options.UseMySql(
        configurationBaseDeDonnees.ConstruireChaineConnexion(),
        configurationBaseDeDonnees.ObtenirVersionServeur());
});
builder.Services
    .AddDataProtection()
    .PersistKeysToDbContext<BookydouDbContext>();
builder.Services.AddCors(options =>
{
    options.AddPolicy("ClientApp", policy =>
    {
        policy
            .WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseForwardedHeaders();
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.Use(async (contexteHttp, suite) =>
{
    try
    {
        await suite();
    }
    catch (OperationCanceledException) when (contexteHttp.RequestAborted.IsCancellationRequested)
    {
        if (!contexteHttp.Response.HasStarted)
        {
            contexteHttp.Response.StatusCode = 499;
        }
    }
});

app.UseCors("ClientApp");

app.UseAuthentication();
// Après l'authentification pour compter par compte, avant l'autorisation pour compter aussi les accès refusés.
app.UseRateLimiter();
app.UseAuthorization();

app.MapControllers();

app.Run();

public partial class Program;

using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Bookydou.Api.Entites;
using Bookydou.Api.Services;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>()
    ?? ["http://localhost:5173", "https://localhost:5173"];

var configurationBaseDeDonnees = builder.Configuration
    .GetSection(BaseDeDonneesOptions.NomSection)
    .Get<BaseDeDonneesOptions>()
    ?? new BaseDeDonneesOptions();

builder.Services.AddControllers();
if (!builder.Environment.IsDevelopment())
{
    builder.Services.Configure<ForwardedHeadersOptions>(options =>
    {
        options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;

        // L'API n'est pas exposée par un port du VPS : elle est joignable uniquement
        // depuis le réseau Docker partagé où Caddy est le reverse proxy public.
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Clear();
    });
}

var gestionnaireAuthentification = builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultScheme = CookieAuthenticationDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = CookieAuthenticationDefaults.AuthenticationScheme;
    })
    .AddCookie(options =>
    {
        options.Cookie.Name = "bookydou.auth";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;
        options.ExpireTimeSpan = TimeSpan.FromMinutes(30);
        options.SlidingExpiration = true;
        options.Events = new CookieAuthenticationEvents
        {
            OnRedirectToLogin = context =>
            {
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                return Task.CompletedTask;
            },
            OnRedirectToAccessDenied = context =>
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                return Task.CompletedTask;
            },
        };
    })
    .AddCookie(ConstantesAuthentification.SchemaExterne, options =>
    {
        options.Cookie.Name = "bookydou.auth.externe";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;
        options.ExpireTimeSpan = TimeSpan.FromMinutes(5);
    });

if (ConfigurationExterneComplete("Google"))
{
    gestionnaireAuthentification.AddGoogle(ConstantesAuthentification.FournisseurGoogle, options =>
    {
        options.SignInScheme = ConstantesAuthentification.SchemaExterne;
        options.ClientId = builder.Configuration["Authentication:Google:ClientId"]!;
        options.ClientSecret = builder.Configuration["Authentication:Google:ClientSecret"]!;
        options.CallbackPath = "/signin-google";
    });
}

if (ConfigurationExterneComplete("Microsoft"))
{
    gestionnaireAuthentification.AddMicrosoftAccount(ConstantesAuthentification.FournisseurMicrosoft, options =>
    {
        options.SignInScheme = ConstantesAuthentification.SchemaExterne;
        options.ClientId = builder.Configuration["Authentication:Microsoft:ClientId"]!;
        options.ClientSecret = builder.Configuration["Authentication:Microsoft:ClientSecret"]!;
        options.CallbackPath = "/signin-microsoft";
    });
}

builder.Services.AddAuthorization();
builder.Services.AddScoped<IPasswordHasher<Utilisateur>, PasswordHasher<Utilisateur>>();
builder.Services.AddScoped<ServiceAuthentificationUtilisateur>();
builder.Services.AddScoped<ServiceAuthentificationExterne>();
builder.Services.AddScoped<ServiceGestionCollections>();
builder.Services.AddScoped<ServiceAutorisationCollections>();
builder.Services.AddScoped<ServiceLivresCollection>();
builder.Services.AddSingleton<JournalRechercheLivres>();
builder.Services.AddHttpClient<ServiceRechercheLivresBnf>(httpClient =>
{
    httpClient.Timeout = Timeout.InfiniteTimeSpan;
});
builder.Services.AddHttpClient<ServiceRechercheLivresExterne>(httpClient =>
{
    httpClient.Timeout = Timeout.InfiniteTimeSpan;
});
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
builder.Services.AddCors(options =>
{
    options.AddPolicy("ClientApp", policy =>
    {
        policy
            .WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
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
app.UseAuthorization();

app.MapControllers();

bool ConfigurationExterneComplete(string fournisseur)
{
    return !string.IsNullOrWhiteSpace(builder.Configuration[$"Authentication:{fournisseur}:ClientId"])
        && !string.IsNullOrWhiteSpace(builder.Configuration[$"Authentication:{fournisseur}:ClientSecret"]);
}

app.Run();

public partial class Program;

using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Bookydou.Api.Entites;
using Bookydou.Api.Services;
using Microsoft.AspNetCore.Authentication.Cookies;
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
builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "bookydou.auth";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;
        options.ExpireTimeSpan = TimeSpan.FromDays(7);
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
    });
builder.Services.AddAuthorization();
builder.Services.AddScoped<IPasswordHasher<Utilisateur>, PasswordHasher<Utilisateur>>();
builder.Services.AddScoped<ServiceAuthentificationUtilisateur>();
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

app.Run();

public partial class Program;

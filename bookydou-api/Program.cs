using Bookydou.Api.Configuration;
using Bookydou.Api.Donnees;
using Bookydou.Api.Entites;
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
builder.Services.AddScoped<IPasswordHasher<Utilisateur>, PasswordHasher<Utilisateur>>();
builder.Services.Configure<BaseDeDonneesOptions>(
    builder.Configuration.GetSection(BaseDeDonneesOptions.NomSection));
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
            .AllowAnyMethod();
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

app.UseHttpsRedirection();

app.UseCors("ClientApp");

app.UseAuthorization();

app.MapControllers();

app.Run();

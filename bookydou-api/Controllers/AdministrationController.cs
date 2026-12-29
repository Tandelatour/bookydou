using Bookydou.Api.Donnees;
using Bookydou.Api.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Bookydou.Api.Controllers;

[ApiController]
[Authorize(Policy = "Administration")]
[Route("api/administration")]
public sealed class AdministrationController : ControllerBase
{
    private const int NombreElementsRecents = 10;
    private readonly BookydouDbContext _contexte;

    public AdministrationController(BookydouDbContext contexte)
    {
        _contexte = contexte;
    }

    [HttpGet("tableau-de-bord")]
    public async Task<ActionResult<TableauDeBordAdministrationDto>> GetTableauDeBordAsync(
        CancellationToken cancellationToken)
    {
        var utilisateursActifs = _contexte.Utilisateurs
            .AsNoTracking()
            .Where(utilisateur => utilisateur.DateSuppression == null);
        var livresActifs = _contexte.Livres
            .AsNoTracking()
            .Where(livre => livre.DateSuppression == null);

        // Un même contexte EF Core n'accepte qu'une requête à la fois : elles s'enchaînent.
        var nombreUtilisateurs = await utilisateursActifs.CountAsync(cancellationToken);
        var nombreLivres = await livresActifs.CountAsync(cancellationToken);
        var derniersUtilisateurs = await utilisateursActifs
            .OrderByDescending(utilisateur => utilisateur.DateCreation)
            .ThenByDescending(utilisateur => utilisateur.UtilisateurId)
            .Take(NombreElementsRecents)
            .Select(utilisateur => new UtilisateurRecentAdministrationDto(
                utilisateur.Login,
                utilisateur.Email,
                utilisateur.DateCreation))
            .ToListAsync(cancellationToken);
        var derniersLivres = await livresActifs
            .OrderByDescending(livre => livre.DateCreation)
            .ThenByDescending(livre => livre.LivreId)
            .Take(NombreElementsRecents)
            .Select(livre => new LivreRecentAdministrationDto(
                livre.Titre,
                livre.AuteurTexte,
                livre.Isbn,
                livre.DateCreation))
            .ToListAsync(cancellationToken);

        return Ok(new TableauDeBordAdministrationDto(
            nombreUtilisateurs,
            nombreLivres,
            derniersUtilisateurs,
            derniersLivres));
    }
}

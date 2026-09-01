using Bookydou.Api.Donnees;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Bookydou.Api.Migrations;

[DbContext(typeof(BookydouDbContext))]
[Migration("20260826220000_AjouterImageCouvertureLivre")]
partial class AjouterImageCouvertureLivre
{
    protected override void BuildTargetModel(ModelBuilder modelBuilder)
    {
        // Le modèle courant est défini dans BookydouDbContext.
    }
}

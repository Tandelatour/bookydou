using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Bookydou.Api.Migrations
{
    /// <inheritdoc />
    public partial class AjouterNotesPersonnelles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "NotesLivres",
                columns: table => new
                {
                    LivreId = table.Column<int>(type: "int", nullable: false),
                    UtilisateurId = table.Column<int>(type: "int", nullable: false),
                    Note = table.Column<int>(type: "int", nullable: false),
                    DateModification = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_NotesLivres", x => new { x.LivreId, x.UtilisateurId });
                    table.ForeignKey(
                        name: "FK_NotesLivres_Livres_LivreId",
                        column: x => x.LivreId,
                        principalTable: "Livres",
                        principalColumn: "LivreId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_NotesLivres_Utilisateurs_UtilisateurId",
                        column: x => x.UtilisateurId,
                        principalTable: "Utilisateurs",
                        principalColumn: "UtilisateurId",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_NotesLivres_UtilisateurId",
                table: "NotesLivres",
                column: "UtilisateurId");

            // Chacun garde la note qu'il voyait jusqu'ici : l'ancienne note commune est recopiée pour le
            // propriétaire et les membres de chaque collection active contenant le livre.
            // La colonne Livres.Note reste en place, sans être utilisée, pour permettre un retour en arrière.
            migrationBuilder.Sql(
                """
                INSERT INTO NotesLivres (LivreId, UtilisateurId, Note, DateModification)
                SELECT l.LivreId, c.UtilisateurId, l.Note, COALESCE(l.DateModification, l.DateCreation)
                FROM Livres l
                INNER JOIN CollectionLivres cl ON cl.LivreId = l.LivreId
                INNER JOIN Collections c ON c.CollectionId = cl.CollectionId
                WHERE l.Note IS NOT NULL AND c.DateSuppression IS NULL
                UNION
                SELECT l.LivreId, m.UtilisateurId, l.Note, COALESCE(l.DateModification, l.DateCreation)
                FROM Livres l
                INNER JOIN CollectionLivres cl ON cl.LivreId = l.LivreId
                INNER JOIN Collections c ON c.CollectionId = cl.CollectionId
                INNER JOIN CollectionMembres m ON m.CollectionId = c.CollectionId
                WHERE l.Note IS NOT NULL AND c.DateSuppression IS NULL;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "NotesLivres");
        }
    }
}

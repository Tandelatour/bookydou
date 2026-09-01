using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Bookydou.Api.Migrations;

public partial class AjouterPartageCollections : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "CollectionMembres",
            columns: table => new
            {
                CollectionId = table.Column<int>(type: "int", nullable: false),
                UtilisateurId = table.Column<int>(type: "int", nullable: false),
                Role = table.Column<int>(type: "int", nullable: false),
                DateAjout = table.Column<DateTime>(type: "datetime(6)", nullable: false),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_CollectionMembres", x => new { x.CollectionId, x.UtilisateurId });
                table.ForeignKey("FK_CollectionMembres_Collections_CollectionId", x => x.CollectionId, "Collections", "CollectionId", onDelete: ReferentialAction.Cascade);
                table.ForeignKey("FK_CollectionMembres_Utilisateurs_UtilisateurId", x => x.UtilisateurId, "Utilisateurs", "UtilisateurId", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "InvitationsCollections",
            columns: table => new
            {
                InvitationCollectionId = table.Column<int>(type: "int", nullable: false)
                    .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                CollectionId = table.Column<int>(type: "int", nullable: false),
                UtilisateurInviteurId = table.Column<int>(type: "int", nullable: false),
                UtilisateurInviteId = table.Column<int>(type: "int", nullable: false),
                Role = table.Column<int>(type: "int", nullable: false),
                Statut = table.Column<int>(type: "int", nullable: false),
                DateCreation = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                DateExpiration = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                DateTraitement = table.Column<DateTime>(type: "datetime(6)", nullable: true),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_InvitationsCollections", x => x.InvitationCollectionId);
                table.ForeignKey("FK_InvitationsCollections_Collections_CollectionId", x => x.CollectionId, "Collections", "CollectionId", onDelete: ReferentialAction.Cascade);
                table.ForeignKey("FK_InvitationsCollections_Utilisateurs_UtilisateurInviteId", x => x.UtilisateurInviteId, "Utilisateurs", "UtilisateurId", onDelete: ReferentialAction.Cascade);
                table.ForeignKey("FK_InvitationsCollections_Utilisateurs_UtilisateurInviteurId", x => x.UtilisateurInviteurId, "Utilisateurs", "UtilisateurId", onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "LecturesCollectionLivres",
            columns: table => new
            {
                CollectionId = table.Column<int>(type: "int", nullable: false),
                LivreId = table.Column<int>(type: "int", nullable: false),
                UtilisateurId = table.Column<int>(type: "int", nullable: false),
                Lu = table.Column<bool>(type: "tinyint(1)", nullable: false),
                DateModification = table.Column<DateTime>(type: "datetime(6)", nullable: true),
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_LecturesCollectionLivres", x => new { x.CollectionId, x.LivreId, x.UtilisateurId });
                table.ForeignKey("FK_LecturesCollectionLivres_CollectionLivres_CollectionId_LivreId", x => new { x.CollectionId, x.LivreId }, "CollectionLivres", new[] { "CollectionId", "LivreId" }, onDelete: ReferentialAction.Cascade);
                table.ForeignKey("FK_LecturesCollectionLivres_Utilisateurs_UtilisateurId", x => x.UtilisateurId, "Utilisateurs", "UtilisateurId", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.Sql("INSERT INTO LecturesCollectionLivres (CollectionId, LivreId, UtilisateurId, Lu) SELECT cl.CollectionId, cl.LivreId, c.UtilisateurId, cl.Lu FROM CollectionLivres cl INNER JOIN Collections c ON c.CollectionId = cl.CollectionId WHERE cl.Lu = 1");
        migrationBuilder.DropColumn(name: "Lu", table: "CollectionLivres");

        migrationBuilder.CreateIndex(name: "IX_CollectionMembres_UtilisateurId", table: "CollectionMembres", column: "UtilisateurId");
        migrationBuilder.CreateIndex(name: "IX_InvitationsCollections_CollectionId_UtilisateurInviteId_Statut", table: "InvitationsCollections", columns: new[] { "CollectionId", "UtilisateurInviteId", "Statut" });
        migrationBuilder.CreateIndex(name: "IX_InvitationsCollections_UtilisateurInviteId", table: "InvitationsCollections", column: "UtilisateurInviteId");
        migrationBuilder.CreateIndex(name: "IX_InvitationsCollections_UtilisateurInviteurId", table: "InvitationsCollections", column: "UtilisateurInviteurId");
        migrationBuilder.CreateIndex(name: "IX_LecturesCollectionLivres_UtilisateurId", table: "LecturesCollectionLivres", column: "UtilisateurId");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<bool>(name: "Lu", table: "CollectionLivres", type: "tinyint(1)", nullable: false, defaultValue: false);
        migrationBuilder.DropTable(name: "LecturesCollectionLivres");
        migrationBuilder.DropTable(name: "InvitationsCollections");
        migrationBuilder.DropTable(name: "CollectionMembres");
    }
}

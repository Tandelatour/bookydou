using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Bookydou.Api.Migrations
{
    /// <inheritdoc />
    public partial class AjouterCollectionParDefaut : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "CollectionParDefautId",
                table: "Utilisateurs",
                type: "int",
                nullable: true);

            migrationBuilder.Sql("""
                INSERT INTO Collections
                    (Nom, Description, UtilisateurId, DateCreation, DateModification, DateSuppression)
                SELECT
                    'Ma bibliothèque', NULL, utilisateur.UtilisateurId,
                    UTC_TIMESTAMP(), UTC_TIMESTAMP(), NULL
                FROM Utilisateurs utilisateur
                WHERE utilisateur.DateSuppression IS NULL
                  AND NOT EXISTS (
                      SELECT 1
                      FROM Collections collection
                      WHERE collection.UtilisateurId = utilisateur.UtilisateurId
                        AND collection.DateSuppression IS NULL);
                """);

            migrationBuilder.Sql("""
                UPDATE Utilisateurs utilisateur
                INNER JOIN (
                    SELECT collection.UtilisateurId, collection.CollectionId
                    FROM Collections collection
                    LEFT JOIN Collections collectionPlusAncienne
                        ON collectionPlusAncienne.UtilisateurId = collection.UtilisateurId
                        AND collectionPlusAncienne.DateSuppression IS NULL
                        AND (
                            collectionPlusAncienne.DateCreation < collection.DateCreation
                            OR (
                                collectionPlusAncienne.DateCreation = collection.DateCreation
                                AND collectionPlusAncienne.CollectionId < collection.CollectionId
                            )
                        )
                    WHERE collection.DateSuppression IS NULL
                      AND collectionPlusAncienne.CollectionId IS NULL
                ) collectionParDefaut
                    ON collectionParDefaut.UtilisateurId = utilisateur.UtilisateurId
                SET utilisateur.CollectionParDefautId = collectionParDefaut.CollectionId
                WHERE utilisateur.DateSuppression IS NULL;
                """);

            migrationBuilder.CreateIndex(
                name: "IX_Utilisateurs_CollectionParDefautId",
                table: "Utilisateurs",
                column: "CollectionParDefautId");

            migrationBuilder.AddForeignKey(
                name: "FK_Utilisateurs_Collections_CollectionParDefautId",
                table: "Utilisateurs",
                column: "CollectionParDefautId",
                principalTable: "Collections",
                principalColumn: "CollectionId",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Utilisateurs_Collections_CollectionParDefautId",
                table: "Utilisateurs");

            migrationBuilder.DropIndex(
                name: "IX_Utilisateurs_CollectionParDefautId",
                table: "Utilisateurs");

            migrationBuilder.DropColumn(
                name: "CollectionParDefautId",
                table: "Utilisateurs");
        }
    }
}

using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Bookydou.Api.Migrations
{
    /// <inheritdoc />
    public partial class RemplacerAuthentificationParFirebase : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "MotDePasseHash",
                table: "Utilisateurs");

            migrationBuilder.AddColumn<string>(
                name: "FirebaseUid",
                table: "Utilisateurs",
                type: "varchar(128)",
                maxLength: 128,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.Sql("UPDATE Utilisateurs SET FirebaseUid = CONCAT('ancien-compte-', UtilisateurId) WHERE FirebaseUid = ''");

            migrationBuilder.CreateIndex(
                name: "IX_Utilisateurs_FirebaseUid",
                table: "Utilisateurs",
                column: "FirebaseUid",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Utilisateurs_FirebaseUid",
                table: "Utilisateurs");

            migrationBuilder.DropColumn(
                name: "FirebaseUid",
                table: "Utilisateurs");

            migrationBuilder.AddColumn<string>(
                name: "MotDePasseHash",
                table: "Utilisateurs",
                type: "varchar(500)",
                maxLength: 500,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");
        }
    }
}

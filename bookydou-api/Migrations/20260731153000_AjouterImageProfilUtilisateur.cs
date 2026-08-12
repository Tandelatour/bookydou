using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Bookydou.Api.Migrations
{
    /// <inheritdoc />
    public partial class AjouterImageProfilUtilisateur : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<byte[]>(
                name: "ImageProfilDonnees",
                table: "Utilisateurs",
                type: "longblob",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ImageProfilTypeMime",
                table: "Utilisateurs",
                type: "varchar(100)",
                maxLength: 100,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ImageProfilDonnees",
                table: "Utilisateurs");

            migrationBuilder.DropColumn(
                name: "ImageProfilTypeMime",
                table: "Utilisateurs");
        }
    }
}

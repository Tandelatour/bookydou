using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Bookydou.Api.Migrations;

public partial class AjouterImageCouvertureLivre : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<byte[]>(
            name: "ImageCouvertureDonnees",
            table: "Livres",
            type: "longblob",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "ImageCouvertureTypeMime",
            table: "Livres",
            type: "varchar(100)",
            maxLength: 100,
            nullable: true)
            .Annotation("MySql:CharSet", "utf8mb4");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "ImageCouvertureDonnees",
            table: "Livres");

        migrationBuilder.DropColumn(
            name: "ImageCouvertureTypeMime",
            table: "Livres");
    }
}

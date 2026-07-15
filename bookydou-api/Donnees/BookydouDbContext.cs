using Bookydou.Api.Entites;
using Microsoft.EntityFrameworkCore;

namespace Bookydou.Api.Donnees;

public sealed class BookydouDbContext : DbContext
{
    public BookydouDbContext(DbContextOptions<BookydouDbContext> options)
        : base(options)
    {
    }

    public DbSet<Utilisateur> Utilisateurs => Set<Utilisateur>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Utilisateur>(entity =>
        {
            entity.ToTable("Utilisateurs");

            entity.HasKey(utilisateur => utilisateur.UtilisateurId);

            entity.HasIndex(utilisateur => utilisateur.Email)
                .IsUnique();

            entity.HasIndex(utilisateur => utilisateur.Login)
                .IsUnique();

            entity.Property(utilisateur => utilisateur.Email)
                .HasMaxLength(255)
                .IsRequired();

            entity.Property(utilisateur => utilisateur.Login)
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(utilisateur => utilisateur.MotDePasseHash)
                .HasMaxLength(500)
                .IsRequired();

            entity.Property(utilisateur => utilisateur.Nom)
                .HasMaxLength(100);

            entity.Property(utilisateur => utilisateur.Prenom)
                .HasMaxLength(100);

            entity.Property(utilisateur => utilisateur.ImageProfilUrl)
                .HasMaxLength(500);

            entity.Property(utilisateur => utilisateur.DateCreation)
                .IsRequired();
        });
    }
}

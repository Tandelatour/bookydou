using Bookydou.Api.Entites;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;

namespace Bookydou.Api.Donnees;

public sealed class BookydouDbContext : DbContext, IDataProtectionKeyContext
{
    public BookydouDbContext(DbContextOptions<BookydouDbContext> options)
        : base(options)
    {
    }

    public DbSet<Utilisateur> Utilisateurs => Set<Utilisateur>();
    public DbSet<Auteur> Auteurs => Set<Auteur>();
    public DbSet<Collection> Collections => Set<Collection>();
    public DbSet<CollectionLivre> CollectionLivres => Set<CollectionLivre>();
    public DbSet<CompteAuthentificationExterne> ComptesAuthentificationExterne => Set<CompteAuthentificationExterne>();
    public DbSet<Edition> Editions => Set<Edition>();
    public DbSet<Genre> Genres => Set<Genre>();
    public DbSet<Livre> Livres => Set<Livre>();
    public DbSet<CollectionMembre> CollectionMembres => Set<CollectionMembre>();
    public DbSet<InvitationCollection> InvitationsCollections => Set<InvitationCollection>();
    public DbSet<InstallationPwa> InstallationsPwa => Set<InstallationPwa>();
    public DbSet<LectureCollectionLivre> LecturesCollectionLivres => Set<LectureCollectionLivre>();
    public DbSet<NoteLivre> NotesLivres => Set<NoteLivre>();
    public DbSet<SerieMemorisee> SeriesMemorisees => Set<SerieMemorisee>();
    public DbSet<Ticket> Tickets => Set<Ticket>();
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Utilisateur>(entity =>
        {
            entity.ToTable("Utilisateurs");

            entity.HasKey(utilisateur => utilisateur.UtilisateurId);

            entity.HasIndex(utilisateur => utilisateur.Email)
                .IsUnique();

            entity.HasIndex(utilisateur => utilisateur.FirebaseUid)
                .IsUnique();

            entity.HasIndex(utilisateur => utilisateur.Login)
                .IsUnique();

            entity.Property(utilisateur => utilisateur.Email)
                .HasMaxLength(255)
                .IsRequired();

            entity.Property(utilisateur => utilisateur.FirebaseUid)
                .HasMaxLength(128)
                .IsRequired();

            entity.Property(utilisateur => utilisateur.Login)
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(utilisateur => utilisateur.Nom)
                .HasMaxLength(100);

            entity.Property(utilisateur => utilisateur.Prenom)
                .HasMaxLength(100);

            entity.Property(utilisateur => utilisateur.ImageProfilUrl)
                .HasMaxLength(500);

            entity.Property(utilisateur => utilisateur.ImageProfilDonnees)
                .HasColumnType("longblob");

            entity.Property(utilisateur => utilisateur.ImageProfilTypeMime)
                .HasMaxLength(100);

            entity.Property(utilisateur => utilisateur.DateCreation)
                .IsRequired();

            entity.HasMany(utilisateur => utilisateur.Collections)
                .WithOne(collection => collection.Utilisateur)
                .HasForeignKey(collection => collection.UtilisateurId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasMany(utilisateur => utilisateur.ComptesAuthentificationExterne)
                .WithOne(compte => compte.Utilisateur)
                .HasForeignKey(compte => compte.UtilisateurId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(utilisateur => utilisateur.CollectionParDefaut)
                .WithMany()
                .HasForeignKey(utilisateur => utilisateur.CollectionParDefautId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasMany(utilisateur => utilisateur.CollectionsPartagees)
                .WithOne(membre => membre.Utilisateur)
                .HasForeignKey(membre => membre.UtilisateurId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(utilisateur => utilisateur.InvitationsCollection)
                .WithOne(invitation => invitation.UtilisateurInvite)
                .HasForeignKey(invitation => invitation.UtilisateurInviteId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(utilisateur => utilisateur.LecturesCollection)
                .WithOne(lecture => lecture.Utilisateur)
                .HasForeignKey(lecture => lecture.UtilisateurId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<CompteAuthentificationExterne>(entity =>
        {
            entity.ToTable("ComptesAuthentificationExterne");

            entity.HasKey(compte => compte.CompteAuthentificationExterneId);

            entity.HasIndex(compte => new { compte.Fournisseur, compte.IdentifiantFournisseur })
                .IsUnique();

            entity.Property(compte => compte.Fournisseur)
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(compte => compte.IdentifiantFournisseur)
                .HasMaxLength(255)
                .IsRequired();

            entity.Property(compte => compte.Email)
                .HasMaxLength(255)
                .IsRequired();

            entity.Property(compte => compte.DateCreation)
                .IsRequired();
        });

        modelBuilder.Entity<InstallationPwa>(entity =>
        {
            entity.ToTable("InstallationsPwa");
            entity.HasKey(installation => installation.InstallationPwaId);
            entity.HasIndex(installation => installation.IdentifiantInstallation).IsUnique();
            entity.Property(installation => installation.IdentifiantInstallation).HasMaxLength(36).IsRequired();
            entity.Property(installation => installation.Plateforme).HasMaxLength(20).IsRequired();
            entity.Property(installation => installation.DateInstallation).IsRequired();
        });

        modelBuilder.Entity<Auteur>(entity =>
        {
            entity.ToTable("Auteurs");

            entity.HasKey(auteur => auteur.AuteurId);

            entity.Property(auteur => auteur.Nom)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(auteur => auteur.Prenom)
                .HasMaxLength(150);
        });

        modelBuilder.Entity<Edition>(entity =>
        {
            entity.ToTable("Editions");

            entity.HasKey(edition => edition.EditionId);

            entity.Property(edition => edition.Nom)
                .HasMaxLength(150)
                .IsRequired();

            entity.HasIndex(edition => edition.Nom)
                .IsUnique();
        });

        modelBuilder.Entity<Genre>(entity =>
        {
            entity.ToTable("Genres");

            entity.HasKey(genre => genre.GenreId);

            entity.Property(genre => genre.Libelle)
                .HasMaxLength(100)
                .IsRequired();

            entity.HasIndex(genre => genre.Libelle)
                .IsUnique();
        });

        modelBuilder.Entity<Livre>(entity =>
        {
            entity.ToTable("Livres");

            entity.HasKey(livre => livre.LivreId);

            entity.HasIndex(livre => livre.Isbn)
                .IsUnique();

            entity.Property(livre => livre.Isbn)
                .HasMaxLength(32);

            entity.Property(livre => livre.Titre)
                .HasMaxLength(255)
                .IsRequired();

            entity.Property(livre => livre.AuteurTexte)
                .HasMaxLength(255)
                .IsRequired();

            entity.Property(livre => livre.Editeur)
                .HasMaxLength(255);

            entity.Property(livre => livre.Tome)
                .HasMaxLength(120);

            entity.Property(livre => livre.Description)
                .HasColumnType("longtext");

            entity.Property(livre => livre.ImageUrl)
                .HasMaxLength(500);

            entity.Property(livre => livre.ImageCouvertureDonnees)
                .HasColumnType("longblob");

            entity.Property(livre => livre.ImageCouvertureTypeMime)
                .HasMaxLength(100);

            entity.Property(livre => livre.Note);

            entity.Property(livre => livre.DateCreation)
                .IsRequired();

            entity.HasOne(livre => livre.Edition)
                .WithMany(edition => edition.Livres)
                .HasForeignKey(livre => livre.EditionId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasMany(livre => livre.Auteurs)
                .WithMany(auteur => auteur.Livres)
                .UsingEntity<Dictionary<string, object>>(
                    "LivreAuteur",
                    relation => relation
                        .HasOne<Auteur>()
                        .WithMany()
                        .HasForeignKey("AuteurId")
                        .OnDelete(DeleteBehavior.Cascade),
                    relation => relation
                        .HasOne<Livre>()
                        .WithMany()
                        .HasForeignKey("LivreId")
                        .OnDelete(DeleteBehavior.Cascade),
                    relation =>
                    {
                        relation.ToTable("LivreAuteur");
                        relation.HasKey("LivreId", "AuteurId");
                    });

            entity.HasMany(livre => livre.Genres)
                .WithMany(genre => genre.Livres)
                .UsingEntity<Dictionary<string, object>>(
                    "GenreLivre",
                    relation => relation
                        .HasOne<Genre>()
                        .WithMany()
                        .HasForeignKey("GenreId")
                        .OnDelete(DeleteBehavior.Cascade),
                    relation => relation
                        .HasOne<Livre>()
                        .WithMany()
                        .HasForeignKey("LivreId")
                        .OnDelete(DeleteBehavior.Cascade),
                    relation =>
                    {
                        relation.ToTable("GenreLivre");
                        relation.HasKey("LivreId", "GenreId");
                    });
        });

        modelBuilder.Entity<Collection>(entity =>
        {
            entity.ToTable("Collections");

            entity.HasKey(collection => collection.CollectionId);

            entity.Property(collection => collection.Nom)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(collection => collection.Description)
                .HasMaxLength(1000);

            entity.Property(collection => collection.DateCreation)
                .IsRequired();

            entity.HasMany(collection => collection.Membres)
                .WithOne(membre => membre.Collection)
                .HasForeignKey(membre => membre.CollectionId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(collection => collection.Invitations)
                .WithOne(invitation => invitation.Collection)
                .HasForeignKey(invitation => invitation.CollectionId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<CollectionLivre>(entity =>
        {
            entity.ToTable("CollectionLivres");

            entity.HasKey(collectionLivre => new { collectionLivre.CollectionId, collectionLivre.LivreId });

            entity.Property(collectionLivre => collectionLivre.DateCreation)
                .IsRequired();

            entity.HasOne(collectionLivre => collectionLivre.Collection)
                .WithMany(collection => collection.CollectionLivres)
                .HasForeignKey(collectionLivre => collectionLivre.CollectionId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(collectionLivre => collectionLivre.Livre)
                .WithMany(livre => livre.CollectionLivres)
                .HasForeignKey(collectionLivre => collectionLivre.LivreId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(collectionLivre => collectionLivre.Lectures)
                .WithOne(lecture => lecture.CollectionLivre)
                .HasForeignKey(lecture => new { lecture.CollectionId, lecture.LivreId })
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<CollectionMembre>(entity =>
        {
            entity.ToTable("CollectionMembres");
            entity.HasKey(membre => new { membre.CollectionId, membre.UtilisateurId });
            entity.Property(membre => membre.Role).HasConversion<int>().IsRequired();
            entity.HasIndex(membre => membre.UtilisateurId);
        });

        modelBuilder.Entity<InvitationCollection>(entity =>
        {
            entity.ToTable("InvitationsCollections");
            entity.HasKey(invitation => invitation.InvitationCollectionId);
            entity.Property(invitation => invitation.Role).HasConversion<int>().IsRequired();
            entity.Property(invitation => invitation.Statut).HasConversion<int>().IsRequired();
            entity.HasIndex(invitation => new { invitation.CollectionId, invitation.UtilisateurInviteId, invitation.Statut });
            entity.HasOne(invitation => invitation.UtilisateurInviteur)
                .WithMany()
                .HasForeignKey(invitation => invitation.UtilisateurInviteurId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<LectureCollectionLivre>(entity =>
        {
            entity.ToTable("LecturesCollectionLivres");
            entity.HasKey(lecture => new { lecture.CollectionId, lecture.LivreId, lecture.UtilisateurId });
            entity.HasOne(lecture => lecture.CollectionLivre)
                .WithMany(collectionLivre => collectionLivre.Lectures)
                .HasForeignKey(lecture => new { lecture.CollectionId, lecture.LivreId })
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<NoteLivre>(entity =>
        {
            entity.ToTable("NotesLivres");
            entity.HasKey(note => new { note.LivreId, note.UtilisateurId });
            entity.HasOne(note => note.Livre)
                .WithMany(livre => livre.Notes)
                .HasForeignKey(note => note.LivreId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(note => note.Utilisateur)
                .WithMany()
                .HasForeignKey(note => note.UtilisateurId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<SerieMemorisee>(entity =>
        {
            entity.ToTable("SeriesMemorisees");
            entity.HasKey(serie => serie.Cle);
            entity.Property(serie => serie.Cle).HasMaxLength(255);
            entity.Property(serie => serie.Contenu).IsRequired();
        });

        modelBuilder.ApplyConfiguration(new ConfigurationTicket());
    }
}

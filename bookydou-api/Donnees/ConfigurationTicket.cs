using Bookydou.Api.Entites;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Bookydou.Api.Donnees;

public sealed class ConfigurationTicket : IEntityTypeConfiguration<Ticket>
{
    public void Configure(EntityTypeBuilder<Ticket> entity)
    {
        entity.ToTable("Tickets");
        entity.HasKey(ticket => ticket.TicketId);
        entity.HasIndex(ticket => ticket.Statut);
        entity.Property(ticket => ticket.Type).HasConversion<int>().IsRequired();
        entity.Property(ticket => ticket.Statut).HasConversion<int>().IsRequired();
        entity.Property(ticket => ticket.Titre).HasMaxLength(Ticket.LongueurMaximaleTitre).IsRequired();
        entity.Property(ticket => ticket.Description).HasMaxLength(Ticket.LongueurMaximaleDescription).IsRequired();
        entity.Property(ticket => ticket.Page).HasMaxLength(Ticket.LongueurMaximalePage);
        entity.HasOne(ticket => ticket.Utilisateur)
            .WithMany()
            .HasForeignKey(ticket => ticket.UtilisateurId)
            .OnDelete(DeleteBehavior.Cascade);

        // La base ne garde pas le fuseau : sans cette précision, l'heure affichée serait décalée.
        entity.Property(ticket => ticket.DateCreation)
            .HasConversion(date => date, date => DateTime.SpecifyKind(date, DateTimeKind.Utc));
    }
}

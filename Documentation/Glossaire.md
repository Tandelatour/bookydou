# Glossaire

Un seul mot par notion métier. Quand l'écran emploie un autre mot que le code, les deux sont notés ici.

| À l'écran | Dans le code | Sens |
| --- | --- | --- |
| Collection | `Collection` | Groupe de livres créé par un utilisateur, qu'il peut partager |
| Ma bibliothèque | `Collection` marquée par défaut | Collection ouverte en premier ; ce n'est pas une notion à part |
| Livre dans une collection | `CollectionLivre` | Présence d'un livre dans une collection |
| Fiche du livre | `Livre` | Informations communes à tous ceux qui ont ce livre |
| Lu / Non lu / À lire | `LectureCollectionLivre` | Statut personnel : chaque membre a le sien |
| Note (étoiles) | `NoteLivre` | Note personnelle ; l'ancien champ `Livre.Note` n'est plus utilisé |
| Série, tome | `SerieMemorisee`, `ResultatTomes` | Suite de livres et leur numéro, trouvés dans les catalogues extérieurs |
| Lecteur | `RoleMembreCollection.Lecture` | Consulte la collection et tient son propre statut de lecture |
| Contributeur | `RoleMembreCollection.Enrichissement` | Ajoute et complète des livres |
| Gestionnaire | `RoleMembreCollection.Gestion` | Gère la collection et ses membres |
| Problème, idée | `Ticket` (`TypeTicket`) | Message envoyé par un utilisateur à l'administration |

Une nouvelle notion s'ajoute ici dans la même intervention que son code.

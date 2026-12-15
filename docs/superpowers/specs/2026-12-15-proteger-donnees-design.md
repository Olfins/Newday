# Protéger les données — design court

**Pourquoi :** sur le site, toutes les données sont dans le navigateur. Safari peut effacer celles d'un site non installé après 7 jours sans visite, et personne ne pense à ouvrir la carte Sauvegarde.

**Objectifs**
- Au démarrage (web), demander un stockage persistant (`navigator.storage.persist()`), sans rien afficher.
- Bandeau en haut de l'écran Jour quand la synchro n'est pas active et que la dernière sauvegarde a plus de 14 jours (ou jamais faite) : « Ta dernière sauvegarde date de {n} jours. » avec [Sauvegarder] et [Plus tard]. « Plus tard » le masque 7 jours.
- iPhone, Safari non installé : message unique « Ajoute Newday à l'écran d'accueil pour que Safari n'efface pas tes données. » (fermable, ne revient pas).

**Non-objectifs :** sauvegarde automatique dans un fichier (impossible sans geste sur le web).

**Approches envisagées**
- Bandeau sur l'écran Jour (retenu) : visible chaque jour, sans notification.
- Notification de rappel : dépend de l'app ouverte sur le web, donc peu fiable.
- Sauvegarde dans un second stockage du navigateur : effacé en même temps, ne protège de rien.

**Choix laissés au builder :** réutiliser la logique de sauvegarde et la date de dernière sauvegarde déjà présentes dans la carte Sauvegarde (`Progress.js`) ; clé de stockage pour « Plus tard » et pour le message iPhone.

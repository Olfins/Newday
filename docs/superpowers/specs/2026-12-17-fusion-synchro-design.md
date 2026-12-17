# Fusionner lors d'un conflit de synchro — design court

**Pourquoi :** quand le téléphone et l'ordinateur ont changé tous les deux sans se synchroniser (hors connexion), l'app demande lesquelles garder et les changements de l'autre côté sont perdus (une habitude cochée d'un côté, une tâche ajoutée de l'autre).

**Objectifs**
- À chaque échange réussi (envoi, réception, fusion), garder sur l'appareil une copie de la version commune (clé `newday.sync.base`).
- Conflit (les deux côtés ont changé depuis la version commune) : fusion à trois (commune, ici, là-bas), sans rien demander, puis enregistrement et envoi.
- Règles de fusion :
  - ce qui n'a changé que d'un côté est gardé ;
  - listes repérées par `id` (habitudes `h`, tâches `t`) : fusion élément par élément, ajouts et suppressions des deux côtés respectés ;
  - autres listes (habitudes cochées par jour `d[jour]`, séances `ws`, examens `x`, événements `ev[jour]`) : traitées comme des ensembles, ajouts et suppressions des deux côtés respectés ;
  - objets : fusion clé par clé, récursive ;
  - même valeur changée des deux côtés différemment : le côté modifié le plus récemment (`u`) gagne.
- Le résultat est daté après les deux côtés (`u = max(ici, là-bas) + 1`, au moins maintenant).

**Non-objectifs :** dater chaque élément ; fusionner au premier branchement d'un appareil.

**Cas gardés :** premier branchement d'un appareil qui a déjà ses données, ou pas de copie commune sur l'appareil (appareil d'avant cette version, copie illisible) : la fenêtre « lesquelles garder ? » reste.

**Limite connue :** pièces dépensées sur les deux appareils hors ligne : le solde le plus récent gagne.

**Approches envisagées**
- Fusion à trois avec une copie commune gardée sur l'appareil (retenu) : seule méthode qui respecte les suppressions sans changer le format des données.
- Réunion des deux côtés sans copie commune : les suppressions et décochages reviendraient.
- Une date par élément : demande de changer tout le format des données et toutes les actions.

**Choix laissés au builder :** fusion pure dans `src/merge.js`, testée dans `scripts/merge.test.mjs` ; le résultat passe par `normalize` ; la copie commune est lue/écrite dans `src/sync.js`.

# Mes Clims — télécommande infrarouge pour climatiseurs Nasco

Application Android qui utilise l'émetteur infrarouge du téléphone pour piloter
directement les climatiseurs (Chambre, Salon, Bureau). Pas de Wi-Fi ni de boîtier.

## Obtenir l'APK sans rien installer (via GitHub, gratuit)
1. Créez un compte sur github.com puis un nouveau dépôt (bouton « New »).
2. « Add file » > « Upload files » : glissez tout le contenu de ce dossier
   (y compris le dossier .github), puis « Commit changes ».
3. Onglet « Actions » : la construction démarre seule (environ 5 minutes).
4. Ouvrez la construction terminée (coche verte) > « Artifacts » > MesClims-apk.
5. Décompressez sur le téléphone et ouvrez le fichier .apk
   (autorisez « Installer des applis inconnues » quand Android le demande).

## Ou avec Android Studio
Ouvrez le dossier, puis Build > Build APK(s).

## Premier réglage
⚙︎ > pour chaque pièce, choisissez le protocole, pointez le téléphone vers la clim
et touchez « Tester ». Ordre conseillé : GREE, MIDEA, TCL112AC, COOLIX, ELECTRA_AC.

Les signaux infrarouges ont été générés avec la bibliothèque IRremoteESP8266.

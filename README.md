# SkyControl Cabin

Cabine virtuelle pour **Microsoft Flight Simulator 2024** : annonces, passagers, services, dialogue vocal avec le commandant, écran de porte, carte IFE, compagnon mobile et débrief d'atterrissage.

SkyControl est un projet original.

## Ce que fait l'application

- Accueil produit, puis console de préparation
- Préréglages de compagnies, porte, retard, langues, services, consigne de scénario
- Import du dernier plan **SimBrief**
- Météo **METAR** réelle au départ et à l'arrivée
- Phases de vol, de l'embarquement à l'arrivée
- Annonces commandant et cabine, avec pause, muet, volume, choix de voix et passage de l'annonce
- Appel par groupes à la porte, sonnettes passagers et progression du service
- Plan cabine : siège, classe, peur de voler, correspondance, humeur et satisfaction
- Réactions aux turbulences, au roulage et à l'atterrissage
- Dialogue texte ou bouton **Maintenir pour parler**
- Écran de porte en trois styles, carte IFE avec continents et trace du vol, compagnon mobile
- Débrief de fin de vol et historique local
- Mode démo immédiat, et mode **MSFS 2024** via un pont SimConnect

Sans clé OpenAI, les annonces et les réponses d'équipage sont produites par le moteur local, à partir du plan de vol et de la météo. Avec `OPENAI_API_KEY`, les réponses, le résumé et la voix des annonces peuvent passer par le modèle. Sans cette clé, la synthèse vocale du navigateur reste utilisée.

## Lancer en local

```bash
npm install
npm run dev
```

Ouvrez [http://127.0.0.1:43123](http://127.0.0.1:43123), puis **Ouvrir la console**.

Le mode **Démo** simule un vol Casablanca → Marrakech. La vitesse 2× ou 4× raccourcit la démonstration.

## Relier MSFS 2024

Le simulateur doit tourner sur un PC Windows. SkyControl doit être lancé **en local** sur ce même réseau, car le pont envoie la télémétrie vers `http://127.0.0.1:43123`.

1. Démarrez MSFS 2024 et chargez un vol.
2. Dans un terminal :

```bash
cd bridge
npm install
node msfs-bridge.mjs
```

3. Dans SkyControl, choisissez **MSFS 2024** puis **Commencer le vol**.

Le pont essaie le protocole SimConnect de MSFS 2024, puis celui de MSFS 2020. Variables lues : position, altitude, vitesse sol, vario, cap, au sol, frein de parc, moteur 1.

Jeton local par défaut : `skycontrol-local`. Vous pouvez le changer avec `SKYCONTROL_BRIDGE_TOKEN`, côté application et côté pont.

## SimBrief

Indiquez votre alias Navigraph ou votre Pilot ID, puis **Importer le plan**. L'import lit uniquement le dernier OFP public de ce compte.

## Scripts

- `npm run dev` : application
- `npm run build` : build de production
- `npm test` : tests du moteur de cabine
- `npm run bridge` : pont MSFS, après installation dans `bridge/`

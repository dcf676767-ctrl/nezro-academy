"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

// Ratio des videos (videoId -> largeur / hauteur). Par defaut 1.54 (enregistrement ecran)
const ratios: {[id:string]:string} = {
};

const modulesData: {[key:number]:{titre:string;chapitres:{id:number;titre:string;duree:string;videoId:string;description:string;lien?:string;lienlabel?:string;liens?:{label:string;url:string}[]}[]}} = {
  8:{titre:"Niche GTA 6",chapitres:[
    {id:1,titre:"Introduction Niche GTA 6",duree:"3min33",videoId:"Z5EtouT_ulM",description:"GTA 6 est une opportunité à saisir DÈS MAINTENANT ! Le jeu le plus attendu de tous les temps arrive, alors prends les devants sur les autres en postant déjà du contenu sur les réseaux pour gagner un maximum de cash !"},
    {id:2,titre:"3 exemples de vidéos GTA 6",duree:"5min46",videoId:"1CirMc5OT3Y",description:"Regarde ces 3 exemples de vidéos GTA 6 qui cartonnent sur TikTok et YouTube."},
    {id:3,titre:"Présentation du montage d'une vidéo GTA 6",duree:"6min12",videoId:"A1OzcFBomX4",description:"Comment monter une vidéo GTA 6 de qualité, étape par étape."},
    {id:4,titre:"10 exemples de chaînes GTA 6 pour s’inspirer",duree:"0min30",videoId:"0lTqCkrJ2qY",description:"<div style=font-size:19px;font-weight:700;margin-bottom:16px>Explore ces chaînes GTA 6 pour t’inspirer de leurs formats et de leurs idées de vidéos :</div><a href=https://youtube.com/@adrgta target=_blank rel=noopener style=display:block;text-align:center;margin-bottom:10px;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;background:#dc2626;color:white;border-radius:10px;font-weight:700;text-decoration:none>▶ @adrgta</a><a href=https://www.youtube.com/@Officialjvcom/shorts target=_blank rel=noopener style=display:block;text-align:center;margin-bottom:10px;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;background:#dc2626;color:white;border-radius:10px;font-weight:700;text-decoration:none>▶ @Officialjvcom</a><a href=https://www.youtube.com/@MrBinks86/shorts target=_blank rel=noopener style=display:block;text-align:center;margin-bottom:10px;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;background:#dc2626;color:white;border-radius:10px;font-weight:700;text-decoration:none>▶ @MrBinks86</a><a href=https://www.youtube.com/@GTA6ALERTE/shorts target=_blank rel=noopener style=display:block;text-align:center;margin-bottom:10px;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;background:#dc2626;color:white;border-radius:10px;font-weight:700;text-decoration:none>▶ @GTA6ALERTE</a><a href=https://www.youtube.com/@LOOKY-/shorts target=_blank rel=noopener style=display:block;text-align:center;margin-bottom:10px;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;background:#dc2626;color:white;border-radius:10px;font-weight:700;text-decoration:none>▶ @LOOKY-</a><a href=https://www.youtube.com/@LaSalleFilou/videos target=_blank rel=noopener style=display:block;text-align:center;margin-bottom:10px;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;background:#dc2626;color:white;border-radius:10px;font-weight:700;text-decoration:none>▶ @LaSalleFilou</a><a href=https://www.youtube.com/@ScienceGTA/shorts target=_blank rel=noopener style=display:block;text-align:center;margin-bottom:10px;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;background:#dc2626;color:white;border-radius:10px;font-weight:700;text-decoration:none>▶ @ScienceGTA</a><a href=https://www.youtube.com/@AgguatiGTA/shorts target=_blank rel=noopener style=display:block;text-align:center;margin-bottom:10px;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;background:#dc2626;color:white;border-radius:10px;font-weight:700;text-decoration:none>▶ @AgguatiGTA</a><a href=https://www.youtube.com/@DAXISLIVE-1/shorts target=_blank rel=noopener style=display:block;text-align:center;margin-bottom:10px;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;background:#dc2626;color:white;border-radius:10px;font-weight:700;text-decoration:none>▶ @DAXISLIVE-1</a><a href=https://www.youtube.com/@bySankahOfficiel/shorts target=_blank rel=noopener style=display:block;text-align:center;margin-bottom:10px;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;background:#dc2626;color:white;border-radius:10px;font-weight:700;text-decoration:none>▶ @bySankahOfficiel</a>"},
  ]},
  18:{titre:"Outils d'argent et de productivité",chapitres:[
    {id:1,titre:"Outils pour faire plus d'argent et être plus productif",duree:"3min36",videoId:"-Hvu8InGmdM",description:"",liens:[
      {label:"SnapTik - Télécharger vidéos TikTok",url:"https://snaptik.app/en2"},
      {label:"SSS Instagram - Télécharger vidéos Instagram",url:"https://sssinstagram.com/fr"},
      {label:"YTDown - Télécharger vidéos YouTube",url:"https://app.ytdown.to/en27/"},
      {label:"YouTube to Transcript",url:"https://youtubetotranscript.com"},
      {label:"Saveto AI - TikTok Transcript",url:"https://saveto.ai/tiktok-transcript-generator/"},
      {label:"Repurpose.io",url:"https://repurpose.io/?fpr=545571"},
      {label:"VidIQ - Extension YouTube",url:"https://vidiq.com/fr/extension/"},
    ]},
  ]},
  10:{titre:"Introduction",chapitres:[
    {id:1,titre:"Introduction",duree:"5min16",videoId:"Mia5HnXue_0",description:"BIENVENUE DANS LE PROGRAMME !"},
  ]},
  11:{titre:"Mind-set et organisation",chapitres:[
    {id:1,titre:"Organisation et planification",duree:"2min07",videoId:"2101-0SMqHc",description:"<strong style=\"font-size:1.1rem\">ORGANISATION:</strong>\n\n- Faire une to-do liste tous les soirs\n\n- Quand tu fais ta vidéo, mets un timer de 15-20min (ça crée du sentiment d'urgence)\n\n- Essayer de faire les vidéos pendant le week-end pour les poster durant la semaine (beaucoup plus productif)\n\n- Programmer les vidéos (expliqué dans la suite du programme)"},
    {id:2,titre:"Mind set",duree:"1min25",videoId:"rsL38_03KMM",description:"JAMAIS ABANDONNER !"},
  ]},
  12:{titre:"Réseaux et monétisation",chapitres:[
    {id:1,titre:"Les bases",duree:"3min05",videoId:"zS6N7GpFI-s",description:"<strong style=\"font-size:1.1rem\">À retenir :</strong>\n\nL'algorithme est un robot. Son but, c'est de faire rester les gens le plus longtemps possible sur l'application. Donc il ne pousse une vidéo que si elle est intéressante — et il juge ça avec 3 critères :\n\n• Watch Time (temps de visionnage total)\n• Stay to Watch (rétention, est-ce qu'on reste jusqu'à la fin)\n• Commentaires (engagement)\n\n→ Si ta vidéo n'est pas intéressante selon ces critères, l'algorithme n'a aucun intérêt à la faire pousser. Si elle l'est, même en partant de 200-300 vues, il peut te placer comme un compte \"élite\"."},
    {id:3,titre:"Critères de monétisation",duree:"2min40",videoId:"6MHdg_TUAvk",description:"<strong style=\"font-size:1.1rem\">À retenir :</strong>\n\nCritères de monétisation par plateforme\n\n• YouTube (premier palier) : 500 abonnés + 3 millions de vues sur les 90 derniers jours\n• YouTube (jusqu’au 31 janvier 2027) : 1 000 abonnés et soit 10 millions de vues qualifiées sur les Shorts en 90 jours, soit 4 000 heures de visionnage qualifiées en 365 jours\n• TikTok : 10 000 abonnés + 100 000 vues sur les 30 derniers jours\n• Facebook : accès sur invitation uniquement.\n\n<strong style='color:#93c5fd;font-size:1.05rem'>1er février 2027 · Nouveaux critères de monétisation YouTube</strong>\nPour accéder au partage des revenus publicitaires, les nouveaux créateurs devront toujours avoir <strong>1 000 abonnés</strong>. Les seuils de vues et de visionnage doublent. Il suffit d’atteindre l’un des deux :\n\n• <strong>Shorts</strong> — 20 millions de vues qualifiées sur les 90 derniers jours.\n<strong>OU</strong>\n• <strong>Vidéos longues</strong> — 8 000 heures de visionnage qualifiées sur les 365 derniers jours.\n\nLe premier palier reste inchangé. Si tu fais déjà partie du Programme Partenaire YouTube, tu n’as pas à atteindre ces nouveaux seuils pour conserver ton statut.\n<a href='https://support.google.com/youtube/answer/12843009?hl=fr' target='_blank' rel='noopener noreferrer' style='color:#93c5fd;text-decoration:underline'>Consulter l’annonce officielle de YouTube</a>"},
  ]},
  13:{titre:"Contenu 100% anonyme",chapitres:[
    {id:1,titre:"Contenu anonyme, c'est quoi ?",duree:"1min12",videoId:"PMSN2Zyyj_0",description:"<strong style=\"font-size:1.1rem\">À retenir :</strong>\n\nLe contenu anonyme, c'est créer des vidéos sans jamais montrer ton visage ni utiliser ta vraie voix. Concrètement :\n\n• Les clips vidéo sont trouvés sur Internet et remontés\n• La voix est générée par une IA\n• Le montage fait toute la différence\n\n→ Résultat : un contenu professionnel, viral, et 100% anonyme."},
    {id:2,titre:"Exemple de contenu anonyme",duree:"1min36",videoId:"YUGjJun8GaE",description:"Voici un exemple d'une vidéo anonyme."},
    {id:3,titre:"Faire du contenu sans tête et sans voix de qualité",duree:"5min15",videoId:"4SdtXFURjoc",description:"Comment faire du contenu anonyme de qualité."},
    {id:4,titre:"Voix off anonyme sur TikTok",duree:"1min01",videoId:"KRAH2GedaRU",description:"Voix off anonyme sur TikTok."},
    {id:5,titre:"Voix off facile sur CapCut",duree:"1min33",videoId:"ge_-tnQypew",description:"Voix off facile et voix IA sur CapCut."},
    {id:6,titre:"Faire du contenu Allemand, Espagnol, Italien",duree:"5min57",videoId:"00NDDXLaw1Q",description:"Tu fais déjà du contenu anonyme en français ? Alors pourquoi te limiter à un seul marché ?\n\nDans cette vidéo, je te montre comment <strong>décliner tes contenus en allemand, en espagnol et en italien</strong>, sans parler un mot de ces langues et sans tout refaire de zéro.\n\nTu vas voir comment :\n\n• 🌍 Traduire ton script rapidement et de façon naturelle\n• 🎙️ Générer une voix off IA crédible dans chaque langue\n• ✂️ Adapter ta vidéo sur CapCut (sous-titres, timing, rythme)\n• 📈 Publier sur plusieurs comptes pour toucher de nouvelles audiences\n\nUne seule idée de vidéo peut devenir <strong>4 contenus dans 4 langues</strong>. Tu multiplies ta portée sans multiplier ton temps de travail.",liens:[{label:"Transcrire une vidéo TikTok (saveto.ai)",url:"https://saveto.ai/tiktok-transcript-generator/#tiktok-transcript"},{label:"Télécharger une vidéo TikTok sans filigrane (SnapTik)",url:"https://snaptik.app/en3"}]},
    {id:7,titre:"Contenu étranger avec CapCut",duree:"1min53",videoId:"I8XWQEFaW7g",description:"Tu sais déjà faire du contenu anonyme ? Voici comment le <strong>décliner en langue étrangère directement sur CapCut</strong>, sans repartir de zéro.\n\nÀ retenir :\n\n• 📝 Importer ton script traduit dans la langue visée\n• 🎙️ Ajouter une voix off IA naturelle dans cette langue\n• 💬 Générer des sous-titres dans la bonne langue\n• ⏱️ Recaler le timing et le rythme de la vidéo\n\nUne seule vidéo, plusieurs marchés : tu multiplies ta portée sans multiplier ton temps de travail."},
    {id:8,titre:"Avoir une bonne voix IA",duree:"0min51",videoId:"zj7Kh1a8dHI",description:"Une bonne voix IA peut faire toute la différence sur ta vidéo. Voici les réglages à connaître :\n\n• 🎯 Choisis une voix qui correspond à ta vidéo (homme ou femme)\n• 🌍 Vérifie que la langue et l'accent sont les bons\n• ⚡ Ajuste la vitesse de la voix IA\n• 🎚️ Règle la stabilité et la similarité de la voix\n• ✨ Utilise le modèle <strong>Eleven Labs V4</strong>, le tout dernier et le meilleur\n\nPrends quelques minutes pour tester plusieurs réglages : une voix bien choisie rend ta vidéo beaucoup plus crédible."},
    {id:9,titre:"Retirer les sous-titres d'une vidéo",duree:"1min21",videoId:"qYHpVHa6nTM",description:"Tu as trouvé une vidéo avec des sous-titres déjà incrustés ? Voici comment les retirer pour pouvoir la réutiliser proprement.\n\nÀ retenir :\n\n• Retirer les sous-titres avant de remonter ta vidéo\n• Vérifier que le rendu final est propre\n• Ajouter ensuite tes propres sous-titres dans la bonne langue"},
    {id:11,titre:"4 niches pour monter à 10K abonnés sur TikTok",duree:"4min04",videoId:"EwJBUe7A4iU",description:"<strong style='font-size:1.25rem'>À retenir :</strong>\n\nVoici les niches les plus efficaces pour atteindre 10 000 abonnés sur TikTok rapidement :\n\n• Fruits IA — contenu généré par IA, très viral\n• Football React — réactions à des moments de foot\n• Reportage — contenu informatif qui retient l'attention\n• Team Boys / Team Girls — contenu de divertissement communautaire\n\n→ Ces niches ont toutes un point commun : elles créent de l'émotion et poussent au partage."},
    {id:10,titre:"Faire vidéo étranger pour les 10k abos TikTok",duree:"4min03",videoId:"5bTLwv0PuzU",description:"Objectif : atteindre les <strong>10 000 abonnés sur TikTok</strong> en publiant des vidéos en langue étrangère.\n\nÀ retenir :\n\n• Choisir une langue et un marché porteur\n• Reprendre une idée qui marche déjà et la traduire\n• Utiliser une voix off IA et des sous-titres dans la bonne langue\n• Publier régulièrement sur ton compte étranger\n• Analyser tes stats pour répéter ce qui performe\n\nUne seule idée de vidéo peut te faire grandir sur plusieurs audiences en même temps."},
    {id:12,titre:"Technique pour bien cibler les étrangers sur TikTok et YouTube",duree:"1min26",videoId:"H3rIrLYMRhU",description:"Comment cibler une audience étrangère avec ton compte ?\n\n- Soit tu installes un VPN pour te connecter depuis le pays dans lequel tu veux publier ton contenu.\n+\n- Soit tu fais des recherches et tu scrolles dans la langue et sur le type de contenu que tu veux."},
    {id:13,titre:"Changer l'audience du compte + mettre les vidéos en privé sur TikTok",duree:"0min29",videoId:"UnC1QNEPtTM",description:"Dans cette vidéo, je te montre comment changer l'audience de ton compte et mettre tes vidéos en privé sur TikTok."},
  ]},
  14:{titre:"Trouver sa niche et être efficace",chapitres:[
    {id:1,titre:"Trouver TA niche",duree:"0min50",videoId:"q4Id8JH9Lo8",description:"Reste focus sur une seule niche par compte ! Ne pas faire plusieurs niches sur un seul compte."},
    {id:2,titre:"Que faire quand tu as trouvé ta niche ?",duree:"0min52",videoId:"C_g6A4l3F4s",description:"Utilise un compte déjà chauffé!"},
    {id:6,titre:"Comment s'inspirer des autres ?",duree:"2min20",videoId:"b1Hk5gcrJNY",description:"Pour t'inspirer d'autres créateurs, il faut que tu aies une vision d'un vrai créateur, et non d'un simple consommateur. Quand tu regardes des vidéos d'autres créateurs, analyse leur contenu et vérifie s'ils sont monétisés."},
    {id:7,titre:"Faire du contenu grâce aux autres",duree:"1min47",videoId:"t-kuRvvlaOk",description:"Tu n'es pas obligé de tout créer toi-même : réagis à du contenu existant, fais des compilations ou des commentaires sur des vidéos populaires de ta niche. C'est une méthode rapide pour produire régulièrement sans t'épuiser."},
    {id:8,titre:"Trouver des idées avec l'IA",duree:"1min30",videoId:"h0PlxM0TNcw",description:"Utilise l'IA (ChatGPT, Gemini...) pour générer rapidement des idées de sujets, de titres et d'angles dans ta niche. Ça te permet de ne jamais tomber en panne d'inspiration."},
  ]},
  15:{titre:"30 exemples de niches à faire",chapitres:[
    {id:1,titre:"30 exemples de niches à faire",duree:"6min27",videoId:"XJiTsxu6-bo",description:"<strong style='font-size:1.4em;display:block;margin-bottom:8px;'>Niche avec peu de concurrence à faire :</strong><br/><br/><strong>1. Technologie (Apple, Samsung)</strong><br/><strong>2. Voyages</strong><br/><strong>3. Immobilier</strong><br/><strong>4. Le droit</strong><br/><strong>5. Éducation</strong><br/><strong>6. Covering / moto / réparation moto</strong><br/><strong>7. Cuisine / dégustation (réaction du contenu US / Espagnol)</strong><br/><strong>8. Chaussures de mode</strong><br/><strong>9. Sport peu connu / lutte / judo / basket / tennis</strong><br/><strong>10. Les dinosaures</strong><br/><strong>11. Le gaming (GTA 6 bientôt)</strong><br/><strong>12. Histoire (humanité, seconde guerre mondiale)</strong><br/><strong>13. La coiffure</strong><br/><strong>14. Musique</strong><br/><strong>15. Bateau</strong><br/><strong>16. Armée</strong><br/><strong>17. Innovation</strong><br/><strong>18. Accident (route, incendie, inondations)</strong><br/><strong>19. Animaux (comparaison des animaux sous format réaction)</strong><br/><strong>20. Salaire (footballeur, acteur, combattant)</strong><br/><strong>21. Crime</strong><br/><strong>22. Les transports</strong><br/><strong>23. Séduction / drague</strong><br/><strong>24. Les métiers (docteur, chirurgien)</strong><br/><strong>25. Les pays</strong><br/><strong>26. Autour d\'un style de musique (parler des artistes, des sons)</strong><br/><strong>27. Les prisons</strong><br/><strong>28. La loi</strong><br/><strong>29. L\'actualité</strong><br/><strong>30. Les boissons (Coca, Monster)</strong><br/><strong>31. Décoration d\'intérieur</strong>"},
    {id:2,titre:"Utiliser l'IA pour trouver des sous-niches",duree:"1min03",videoId:"zU0wdwC_tuc",description:"Utilise l'IA pour trouver des sous-niches à partir de ta niche principale.\n\nÀ retenir :\n\n• Donner ta niche à l'IA\n• Lui demander des idées de sous-niches\n• Choisir celle qui te plaît le plus"},
  ]},
  26:{titre:"Présentation de CapCut tél et PC",chapitres:[
    {id:1,titre:"Présentation de CapCut sur téléphone",duree:"1min01",videoId:"Tl382o-lDWg",description:"",liens:[{label:"Voir la vidéo complète sur le montage CapCut téléphone",url:"https://youtu.be/u8BuF1qpmnI?si=rc-zO_DSsv7YERML"}]},
    {id:2,titre:"Présentation de CapCut sur PC",duree:"3min01",videoId:"JFNQ0mcm6Aw",description:"",liens:[{label:"Voir la vidéo complète sur le montage CapCut PC",url:"https://youtu.be/MwEMHRQoSV4?si=ao_Alb_DyperZcGg"}]},
  ]},
  16:{titre:"Montage CapCut sur téléphone et PC",chapitres:[
    {id:1,titre:"Exemple de montage sur téléphone",duree:"8min34",videoId:"7qLQN5pyA_g",description:"",liens:[{label:"SnapTik - Télécharger vidéos TikTok",url:"https://snaptik.app/en3"},{label:"YTDown - Télécharger vidéos YouTube",url:"https://app.ytdown.to/en38/"}]},
    {id:2,titre:"Exemple de montage sur PC",duree:"8min28",videoId:"V0qMgvbKMYo",description:"Dans cette vidéo, je te montre un exemple concret de montage sur PC avec CapCut, étape par étape. Regarde-la en suivant sur ton ordinateur, et refais les mêmes gestes sur ta propre vidéo."},
    {id:3,titre:"Analyse de niches anonymes",duree:"5min53",videoId:"KISpboFlels",description:""},
  ]},
  17:{titre:"Commencer à poster",chapitres:[
    {id:1,titre:"Créer et chauffer son compte",duree:"2min58",videoId:"dIoh160loSE",description:"Dans cette vidéo, tu vois comment créer ton compte et le préparer avant de publier tes premières vidéos. Regarde-la jusqu'à la fin et applique chaque étape sur ton propre compte."},
    {id:2,titre:"Importation, Publication et problème de droit d'auteur",duree:"6min38",videoId:"YLrl-eXrQlA",description:"Dans cette vidéo, tu vois comment importer et publier ta vidéo sur YouTube dans les meilleures conditions, et quoi faire en cas de problème de droit d'auteur. Regarde-la jusqu'à la fin avant de publier ta première vidéo."},
    {id:3,titre:"Outils importation automatique",duree:"0min33",videoId:"xoTljFEEuPM",description:"",liens:[
      {label:"Repurpose.io",url:"https://repurpose.io/?fpr=545571"},
    ]},
  ]},
  25:{titre:"Analyser pourquoi une vidéo a percé",chapitres:[
    {id:1,titre:"Analyser le Stayed to Watch et la rétention d'audience sur YouTube",duree:"2min59",videoId:"dnDC-EF_NJ0",description:"<strong style='font-size:1.25rem'>À retenir :</strong>\n\nSur YouTube, ce qui compte le plus, c'est l'engagement des spectateurs. Voici les critères à surveiller :\n\n• 🎣 <strong>Le hook</strong> : les premières secondes qui donnent envie de rester\n• ⏱️ <strong>Le Stayed to Watch</strong> : le pourcentage de spectateurs qui restent sur ta vidéo au lieu de passer à la suivante\n• 📈 <strong>La rétention d'audience</strong> : combien de temps les gens regardent ta vidéo\n• 🔁 <strong>Les partages</strong> : plus ta vidéo est partagée, plus YouTube la pousse\n\n👉 Concentre-toi sur le hook, la rétention et les partages : c'est ce qui fait percer une vidéo."},
    {id:2,titre:"Analyser la rétention sur TikTok",duree:"4min13",videoId:"0LoU5FpA7ew",description:"<strong style='font-size:1.25rem'>À retenir :</strong>\n\nSur TikTok, ce qui compte vraiment, ce sont ces trois critères :\n\n• ⏱️ <strong>La rétention</strong> : combien de personnes regardent ta vidéo jusqu'à la fin\n• 🎣 <strong>Le hook</strong> : les premières secondes qui donnent envie de rester\n• 💬 <strong>L'interaction</strong> : combien de personnes partagent ta vidéo et la mettent en favoris\n\n👉 Les likes ne sont pas importants. Concentre-toi sur la rétention, le hook, les partages et les favoris."},
    {id:3,titre:"Savoir en avance si une vidéo va percer ou pas",duree:"1min41",videoId:"88LuORRnLJg",description:"<strong style='font-size:1.25rem'>À retenir :</strong>\n\nPas besoin d'attendre plusieurs jours pour savoir si ta vidéo va percer. Voici les signes à surveiller :\n\n• 📊 <strong>Les statistiques de la vidéo</strong> : regarde la rétention et l'engagement. De bonnes stats sont plutôt bon signe\n• ⏳ <strong>Les 2-3 premières heures</strong> : si ta vidéo prend pas mal de vues juste après la publication, c'est encourageant\n• 🏆 <strong>Le classement sur YouTube</strong> : utilise l'option qui compare le nombre de vues de ta vidéo à celles de tes autres vidéos (il y a un top 10)\n\n👉 Si ces trois signaux sont au vert, ta vidéo a de bonnes chances de percer."},
  ]},

  19:{titre:"Problèmes de monétisation",chapitres:[
    {id:1,titre:"Rester monétisé",duree:"2min15",videoId:"TKc66W5WCnc",description:"À retenir :\n\n• Transformer vraiment la vidéo\n• Éviter l'effet « usine à vidéos »\n• Ne pas supprimer ses vidéos TikTok\n• Respecter les droits d'auteur\n• Éviter les sujets sensibles\n• Si c'est du contenu IA, le faire savoir à la plateforme"},
    {id:2,titre:"Contestation de monétisation pour YouTube/TikTok/Facebook",duree:"0min28",videoId:"O_7gEwjr4jM",description:"Voici la contestation à envoyer sur YouTube, TikTok et Facebook pour avoir encore une chance d'être monétisé :<br/><br/><strong>\"Je ne comprends pas pourquoi mon compte a été refusé pour le programme de rémunération. Mon compte respecte toutes vos règles. Pouvez-vous réexaminer votre décision ? Je trouve cette disqualification injustifiée.\"</strong>"},
    {id:3,titre:"Récupérer un compte banni sur TikTok et YouTube",duree:"1min38",videoId:"sT2d6Ec1a_A",description:"Si ta vidéo, ta chaîne ou ta monétisation est bloquée, signale le problème directement aux plateformes avec les liens ci-dessous. Explique clairement la situation, reste poli, et donne un maximum de détails (nom du compte, date, message reçu).",liens:[{label:"Signaler un problème à TikTok",url:"https://www.tiktok.com/legal/report/feedback?lang=fr"},{label:"Aide YouTube",url:"https://support.google.com/youtube/?hl=fr#topic=9257498"},{label:"Assistance YouTube (chaîne ou vidéo bloquée)",url:"https://support.google.com/youtube/troubleshooter/13572679?hl=fr"},{label:"Centre d'aide Facebook",url:"https://www.facebook.com/help/"}]},
    {id:4,titre:"Contestation pour une vidéo TikTok bannie",duree:"0min36",videoId:"kz3hYMEjClM",description:"Voici la contestation à mettre si une vidéo TikTok a été bannie :<br/><br/><strong>\"Je pense que cette vidéo a été supprimée par erreur. Elle respecte les règles de la communauté TikTok. Pouvez-vous la réexaminer manuellement, s'il vous plaît ?\"</strong>"},
  ]},
  20:{titre:"Augmenter son RPM",chapitres:[
    {id:1,titre:"Comment augmenter son RPM sur les réseaux ?",duree:"4min35",videoId:"o81YyoPZ0uA",description:"<strong style='font-size:1.4em;display:block;margin-bottom:8px;'>Comment augmenter son RPM ?</strong><br/><br/><strong>• Faire des plans dynamiques</strong><br/><strong>• Cibler une audience plus âgée (meilleur pouvoir d'achat)</strong><br/><strong>• Rester sur une seule et unique thématique par compte (récompense supplémentaire)</strong><br/><strong>• Cibler des personnes qui vivent dans des pays éligibles à la monétisation (France, Allemagne, USA, Espagne, etc.)</strong><br/><strong>• Moins d'images, plus de vidéos</strong><br/><strong>• Améliorer la rétention et le temps de visionnage</strong><br/><strong>• Travailler le hook dès les premières secondes</strong><br/><strong>• Publier régulièrement</strong><br/><strong>• Analyser ses statistiques pour identifier ce qui génère le meilleur RPM</strong><br/><strong>• Privilégier les formats qui favorisent l'engagement et le temps de visionnage</strong><br/><strong>• Éviter les contenus qui peuvent limiter la monétisation</strong>"},
    {id:2,titre:"Exemple de compte TikTok avec récompense supplémentaire",duree:"1min37",videoId:"DluPKCbw4yM",description:"<strong style='font-size:1.25rem'>À retenir :</strong>\n\nSur TikTok, pour obtenir des récompenses supplémentaires, donc un RPM plus élevé, ton compte doit être ciblé sur une seule niche.\n\n• Fais uniquement des vidéos sur ta niche\n• Ne te disperse pas sur plusieurs niches\n• Un seul compte = une seule niche\n\nDans cette vidéo, je te montre plusieurs exemples de comptes ciblés sur une niche."},
  ]},
  21:{titre:"Astuces",chapitres:[
    {id:1,titre:"Créer des e-mails facilement en illimité",duree:"1min22",videoId:"Hs5iIAH9X1k",description:"",liens:[{label:"Firefox Relay",url:"https://relay.firefox.com/accounts/profile/"}]},
    {id:2,titre:"Outils pour analyser les concurrents",duree:"1min28",videoId:"MWmCOhakumk",description:"Voici quelques outils utiles pour analyser des vidéos d'autres personnes sur TikTok et YouTube.",liens:[{label:"vidIQ",url:"https://vidiq.com/fr/extension/"}]},
    {id:4,titre:"Améliorer l'accroche et le hook",duree:"2min02",videoId:"K20ry57X1FE",description:"Le hook, c'est les 3 premières secondes de ta vidéo. Son rôle : capter l'attention du spectateur pour qu'il reste jusqu'à la fin.\n\n→ Un bon hook = plus de rétention = l'algorithme pousse ta vidéo. C'est l'élément le plus important de ta vidéo, soigne-le !"},
    {id:5,titre:"Heure / hashtags pour poster",duree:"2min40",videoId:"n2WYz6eTeR0",description:"L'heure pour poster n'est pas très importante : le plus important, c'est que ton contenu soit bon. Les hashtags sont un peu importants car ils servent à cibler l'audience avec ta niche."},
    {id:10,titre:"Suivre les tendances et les concepts par rapport à TA niche",duree:"0min41",videoId:"8NhW4Anfr1I",description:"Apprends à repérer les tendances et les concepts qui marchent dans ta niche, pour t'en inspirer et les adapter à tes propres vidéos."},
    {id:6,titre:"Programmer ses vidéos",duree:"1min09",videoId:"y78CsBuXydM",description:"Dans ce module, je te montre comment programmer ta vidéo sur TikTok, Facebook et YouTube."},
    {id:9,titre:"Astuces pour économiser beaucoup de temps",duree:"0min56",videoId:"_u7_5JsvgFw",description:"<strong style='font-size:1.25rem'>À retenir :</strong>\n\nPour gagner énormément de temps, sépare la création et la publication de tes vidéos.\n\n• Fais tes vidéos pendant le week-end (au moins 4 à 5 vidéos)\n• Poste-les pendant la semaine, manuellement ou en les programmant\n\nRésultat : un gain de temps énorme !"},
    {id:7,titre:"Que faire si la vidéo a du potentiel mais qu'elle ne perce pas ?",duree:"1min55",videoId:"7cccM2d9BRE",description:"À RETENIR : ne jamais supprimer une vidéo TikTok, cela casse l'algorithme ! Mets-la juste en privé."},
    {id:8,titre:"Reposter une ancienne vidéo de 3 mois",duree:"1min24",videoId:"D1U9_Ttusk4",description:"Tu peux reposter les anciennes vidéos que tu as postées sur ton compte ou ta chaîne YouTube qui datent d'il y a trois mois, si tu as la flemme de faire de nouvelles vidéos !"},
  ]},
  22:{titre:"Retirer L'argent et compte Adsense",chapitres:[
    {id:1,titre:"Configurer son compte AdSense et déclaration",duree:"1min58",videoId:"_7OrLL3PZYg",description:"",liens:[{label:"Aide Google AdSense",url:"https://support.google.com/adsense/answer/1709858?hl=fr"}]},
    {id:2,titre:"Retirer l'argent sur TikTok et YouTube",duree:"2min27",videoId:"2fTDukhl7nw",description:"",liens:[{label:"Aide Google AdSense",url:"https://support.google.com/adsense/answer/1709858?hl=fr"}]},
  ]},
  24:{titre:"Bien maîtriser sa chaîne YouTube",chapitres:[
    {id:4,titre:"Branding et identité du compte",duree:"2min22",videoId:"zMoQJyq6K8Y",description:"Ton compte doit donner envie de te suivre dès la première seconde : choisis un pseudo, une photo de profil et une bio cohérents avec ta niche. Garde la même identité visuelle sur tous tes réseaux pour que les gens te reconnaissent facilement."},
    {id:5,titre:"Recevoir des collaborations",duree:"2min54",videoId:"DCssX7GkoKM",description:"Pour recevoir des propositions de collaboration, crée un email pro dédié et mets-le dans ta bio TikTok et dans l'onglet À propos de ta chaîne YouTube. Les propositions arrivent surtout quand ton compte grandit, alors reste patient. Et si tu es payé pour parler d'un produit, signale-le toujours clairement (partenariat commercial)."},
    {id:1,titre:"Personnaliser sa chaîne YouTube",duree:"2min08",videoId:"OyMb2-1jvDY",description:"Comment bien personnaliser sa chaîne YouTube et donner envie aux gens de regarder ton contenu ?"},
    {id:2,titre:"IA qui peut t'aider à devenir viral sur YouTube Studio",duree:"0min35",videoId:"X75rc_mLMwA",description:"L'IA est directement intégrée sur YouTube!"},
    {id:3,titre:"Créer des posts spéciaux pour faire une communauté sur YouTube",duree:"0min45",videoId:"nZunssQyh4U",description:"Voici comment créer des posts pour votre communauté et interagir avec elle."},
  ]},
  1:{titre:"Niche Roblox",chapitres:[
    {id:1,titre:"Introduction Niche Roblox",duree:"0min59",videoId:"_YYnR4Xd1tc",description:"Programme Exclusive : La Niche YouTube qui m'a Rapporté +5000€ et 10 Millions de Vues\n\n📚 Ce que contient ce programme :\n\n✅ La Niche Révélée : Ma niche secrète qui génère des millions de vues\n✅ Montage Viral : Les techniques exactes de montage pour maximiser la rétention (durée optimale, rythme, hooks)\n✅ Intelligence Artificielle : Comment j'utilise l'IA pour produire du contenu de qualité en un temps record\n✅ YouTube Studio Décrypté : Tous les réglages et astuces pour monétiser et optimiser vos vidéos comme un pro\n✅ Importation 4K + TikTok : La méthode pour exporter en 4K sur YouTube ET recycler sur TikTok pour multiplier votre trafic\n✅ Astuces Avancées : Mes secrets sur la monétisation, l'algorithme YouTube, et les pièges à éviter absolument"},
    {id:2,titre:"Clips Roblox",duree:"2min43",videoId:"AfBGwpyU34o",description:"Comment trouver les meilleurs clips Roblox.",lien:"https://www.roblox.com/share?code=2e18c279d8ce9e4dadb9cace848fbff3&type=ExperienceDetails&stamp=1783802571761",lienlabel:"🎮 LIEN DU JEU"},
    {id:3,titre:"Exemple de montage vidéo Roblox",duree:"9min28",videoId:"NgB9adi-TvE",description:"Les bases du montage vidéo."},
    {id:4,titre:"Généré animal IA",duree:"7min18",videoId:"a0Zb9OroXAo",description:"Outils pour générer l'animal avec l'IA gratuitement",liens:[{label:"Ouvrir Adobe Firefly",url:"https://firefly.adobe.com/?promoid=QBWYP7ZW&mv=other&ff_channel=adobe_com&ff_campaign=ffly_pep&ff_source=firefly_seo&media=featured"},{label:"Ouvrir Higgsfield",url:"https://higgsfield.ai/?fpr=lee-226c70&gad_source=1&gad_campaignid=24048948853&gbraid=0AAAABDhrJbbcot2eGJxyYJVcz94L1qLGS&gclid=CjwKCAiAtbvXBhB_EiwAjwv9JtOf6vZ3XJCsWoJnrJGS0pMulnWszQkc-rc-jaXKq5k6bY8wQrI1RRoCfAIQAvD_BwE"}]},
    {id:5,titre:"Importation sur TikTok et YouTube",duree:"4min47",videoId:"TevV2AHKUoY",description:"Comment publier sur YouTube."},
    {id:6,titre:"Analyse Rétention YouTube",duree:"1min01",videoId:"xR-6iIjF-vg",description:"Mes astuces miniatures."},
    {id:7,titre:"Analyse Rétention TikTok",duree:"0min32",videoId:"aw_XMVGTBmw",description:"Comment rester consistant."},
  ]},
};

let etatVideo = 0;
function ecouterVideo(e: any) {
  etatVideo = 0;
  try { e.currentTarget.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*"); } catch {}
}

export default function Module() {
  const params = useParams();
  const router = useRouter();
  const moduleId = Number(params.id);
  useEffect(() => {
    const msg = (e: MessageEvent) => {
      if (typeof e.origin !== "string" || !e.origin.includes("youtube.com")) return;
      try {
        const d = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        if (d && d.event === "onStateChange" && typeof d.info === "number") etatVideo = d.info;
        else if (d && d.event === "infoDelivery" && d.info && typeof d.info.playerState === "number") etatVideo = d.info.playerState;
      } catch {}
    };
    window.addEventListener("message", msg);
    return () => window.removeEventListener("message", msg);
  }, []);
  useEffect(() => {
    const gesteRetour = () => {
      try { sessionStorage.setItem("programme_cible", "module-"+moduleId); sessionStorage.setItem("programme_retour", "1"); } catch {}
      const m = document.querySelector("main");
      if (m) m.classList.add("page-exit-swipe");
      const cibleUrl = "/programme#module-"+moduleId;
      const tactile = window.matchMedia("(pointer: coarse)").matches;
      if (tactile) router.push(cibleUrl, { scroll: false });
      else window.setTimeout(() => router.push(cibleUrl, { scroll: false }), 170);
    };
    let sx = 0, sy = 0, actif = false;
    const debut = (e: TouchEvent) => {
      const t = e.touches[0];
      const cible = e.target as HTMLElement | null;
      const champ = cible ? cible.closest("textarea, input") : null;
      actif = !(champ && document.activeElement === champ);
      sx = t.clientX; sy = t.clientY;
    };
    const bouge = (e: TouchEvent) => {
      if (!actif) return;
      const t = e.touches[0];
      const dx = t.clientX - sx, dy = Math.abs(t.clientY - sy);
      if (dx > 45 && dy < dx * 0.5) { actif = false; gesteRetour(); }
    };
    const fin = (e: TouchEvent) => {
      if (!actif) return;
      actif = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx, dy = Math.abs(t.clientY - sy);
      if (dx > 80 && dy < dx * 0.5) gesteRetour();
    };
    const touche = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.fullscreenElement) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT")) return;
      gesteRetour();
    };
    let cumul = 0, minuterie: any = null, bloque = false;
    const molette = (e: WheelEvent) => {
      if (bloque || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      cumul += e.deltaX;
      clearTimeout(minuterie);
      minuterie = setTimeout(() => { cumul = 0; }, 150);
      if (cumul < -300) { bloque = true; cumul = 0; gesteRetour(); }
    };
    router.prefetch("/programme");
    const ancien = document.body.style.overscrollBehaviorX;
    document.body.style.overscrollBehaviorX = "none";
    window.addEventListener("touchstart", debut, { passive: true });
    window.addEventListener("touchmove", bouge, { passive: true });
    window.addEventListener("touchend", fin, { passive: true });
    window.addEventListener("keydown", touche);
    window.addEventListener("wheel", molette, { passive: true });
    return () => {
      document.body.style.overscrollBehaviorX = ancien;
      window.removeEventListener("touchstart", debut);
      window.removeEventListener("touchmove", bouge);
      window.removeEventListener("touchend", fin);
      window.removeEventListener("keydown", touche);
      window.removeEventListener("wheel", molette);
      clearTimeout(minuterie);
    };
  }, [moduleId, router]);
  const moduleData = modulesData[moduleId];
  const [completed, setCompleted] = useState<number[]>([]);
  const [userId, setUserId] = useState("");
  const [authChecked, setAuthChecked] = useState(false);
  const [chapitreActif, setChapitreActif] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { window.location.replace("/auth"); return; }
      setAuthChecked(true);
      setUserId(session.user.id);
      supabase.from("progression").select("chapitre_id").eq("user_id",session.user.id).eq("module_id",moduleId).eq("completed",true).then(({ data }) => {
        if (data) setCompleted(data.map((p:any) => p.chapitre_id));
      });
    });
  }, []);

  const [animKey, setAnimKey] = useState(0);
  const chapitre = moduleData?.chapitres[chapitreActif];

  const [chapRestaure, setChapRestaure] = useState<number | null>(null);
  useEffect(() => {
    try {
      if (!userId) return; const saved = localStorage.getItem("chapitre_actif_" + userId + "_" + moduleId);
      const n = Number(saved);
      const max = moduleData?.chapitres.length ?? 0;
      if (saved !== null && Number.isInteger(n) && n >= 0 && n < max) setChapitreActif(n);
    } catch {}
    setChapRestaure(moduleId);
  }, [moduleId, userId]);
  useEffect(() => {
    if (chapRestaure !== moduleId) return;
    try { if (!userId) return; localStorage.setItem("chapitre_actif_" + userId + "_" + moduleId, String(chapitreActif)); } catch {}
  }, [chapitreActif, chapRestaure, moduleId, userId]);
  useEffect(() => {
    if (chapRestaure !== moduleId) return;
    window.scrollTo({ top: 0, behavior: window.innerWidth < 768 ? "auto" : "smooth" });
  }, [chapitreActif]);



  const toggleCompleted = async (chapId: number) => {
    if (completed.includes(chapId)) {
      await supabase.from("progression").delete().eq("user_id",userId).eq("module_id",moduleId).eq("chapitre_id",chapId);
      setCompleted(prev => prev.filter(id => id !== chapId));
    } else {
      await supabase.from("progression").upsert({user_id:userId,module_id:moduleId,chapitre_id:chapId,completed:true});
      setCompleted(prev => [...prev, chapId]);
    }
  };

  const suivant = async () => {
    if (!moduleData) return;
    const chap = moduleData.chapitres[chapitreActif];
    if (!completed.includes(chap.id)) {
      await supabase.from("progression").upsert({user_id:userId,module_id:moduleId,chapitre_id:chap.id,completed:true});
      setCompleted(prev => [...prev, chap.id]);
    }
    if (chapitreActif < moduleData.chapitres.length - 1) { setChapitreActif(chapitreActif+1); setAnimKey(k => k + 1); }
    else { window.location.href="/programme#module-"+moduleId; }
  };

  if (!moduleData || !chapitre) {
    if (typeof window !== "undefined") window.location.replace("/programme");
    return <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">Redirection...</div>;
  }
  const progression = Math.min(100, Math.round((completed.filter((cid:any) => moduleData.chapitres.some((c:any) => c.id === cid)).length/moduleData.chapitres.length)*100));
  const estDernier = chapitreActif === moduleData.chapitres.length-1;

  if (!authChecked) return <div className="min-h-screen bg-gray-950 flex items-center justify-center"><div className="text-white text-sm">Chargement...</div></div>;

  return (
    <div className="flex min-h-screen bg-gray-950 text-white">
      <main className="flex-1 md:ml-64 p-8 pt-4 md:pt-8 module-enter-page">
        <button onClick={() => { try { sessionStorage.setItem("programme_cible", "module-"+moduleId); sessionStorage.setItem("programme_retour", "1"); } catch {} router.push("/programme#module-"+moduleId, { scroll: false }); }} className="inline-flex items-center gap-2 mb-6 px-4 py-2 rounded-xl border-2 border-blue-500 text-blue-400 hover:bg-blue-500/10 text-sm font-semibold transition-colors">← Retour au programme</button>
        <h1 className="text-2xl font-bold text-white mb-2">{moduleData.titre}</h1>
        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 bg-gray-800 rounded-full h-2">
            <div className="h-2 rounded-full transition-all" style={{width:`${progression}%`, background:progression===100?"#22c55e":progression>=50?"#f97316":"#ef4444"}} />
          </div>
          <span className="text-sm text-gray-400">{progression}%</span>
        </div>
        <div className="flex flex-col md:flex-row gap-8">
          <div key={animKey} className="flex-1 chapitre-enter">
            <div className="relative rounded-2xl video-box mb-6 overflow-hidden" style={{aspectRatio: ratios[chapitre.videoId] || "1.54"}}>
              
              {chapitre.videoId ? (
                <iframe onLoad={ecouterVideo}
                  src={`https://www.youtube.com/embed/${chapitre.videoId}?rel=0&modestbranding=1&showinfo=0&iv_load_policy=3&enablejsapi=1`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-900">
                  <p className="text-gray-500 text-sm">🎬 Vidéo à venir</p>
                </div>
              )}
            </div>
            {chapitre.titre.trim().toLowerCase() !== moduleData.titre.trim().toLowerCase() && <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">{chapitre.titre}</h2>}
            {Number(moduleId) === 1 && (
              <a href="https://youtube.com/@cooked_dog67?si=lKeVqqNENmvJmYY1" target="_blank" rel="noopener noreferrer" className="block text-center w-full bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl py-3.5 px-5 mb-6 transition-colors no-underline">
                ▶ Découvre ma chaîne YouTube
              </a>
            )}
            {chapitre.description && chapitre.description !== "Contenu à venir." && (
            <div className="flex flex-col gap-4 mb-6">
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                  <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line" dangerouslySetInnerHTML={{__html: chapitre.description}} />
              </div>
            </div>
            )}
            {chapitre.liens && chapitre.liens.length > 0 && (
            <div className="flex flex-col gap-4 mb-6">
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                <h3 className="text-white font-bold mb-3">🔗 Liens et outils</h3>
                <div className="flex flex-col gap-2">
                  {chapitre.liens.map((l, i) => (
                    <a key={i} href={l.url} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-400 px-4 py-2 rounded-xl text-sm font-semibold transition-all">
                      🔗 {l.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
            )}
            {chapitre.id === 2 && moduleId === 1 && (
            <div className="flex flex-col gap-4 mb-6">
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                <h3 className="text-white font-bold mb-3">🔗 Lien du jeu ⬇️</h3>
                {chapitre.lien && (
                  <a href={chapitre.lien} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 mt-4 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-400 px-4 py-2 rounded-xl text-sm font-semibold transition-all">
                    {chapitre.lienlabel || "🔗 Lien"}
                  </a>
                )}
              </div>
            </div>
            )}

          </div>
          <div className="w-full md:w-72 shrink-0 flex flex-col gap-6">
            <div>
              <h3 className="font-bold text-white mb-4">Chapitres</h3>
              <div className="flex flex-col gap-2">
                {moduleData.chapitres.map((chap,i) => (
                  <div key={chap.id} onClick={() => { setChapitreActif(i); setAnimKey(k => k + 1); }}
                    className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${i===chapitreActif?"glass-card glass-active":"glass-card glass-hover"}`}>
                    <button onClick={(e) => {e.stopPropagation();toggleCompleted(chap.id);}}
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${completed.includes(chap.id)?"bg-green-500 border-green-500":"border-gray-600"}`}>
                      {completed.includes(chap.id) && <span className="text-xs text-white">✓</span>}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm font-medium min-w-0 break-words ${i===chapitreActif?"text-blue-400":"text-gray-300"}`}>{chap.titre}</p>
                        {i===chapitreActif && <button onClick={(e) => { e.stopPropagation(); suivant(); }} className="shrink-0 bg-blue-600 text-white px-2.5 py-1 rounded-lg text-xs font-bold hover:bg-blue-700 transition-all">{estDernier?"🎉 Terminer":"Suivant →"}</button>}
                      </div>
                      <p className="text-xs text-gray-500">{chap.duree}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="glass-card rounded-2xl p-5 flex-1 flex flex-col">
              <h3 className="text-white font-bold mb-3">📝 Mes notes</h3>
              <textarea
                placeholder="Écris tes notes ici..."
                onChange={e => localStorage.setItem(`note-${moduleId}-${chapitre.id}`, e.target.value)}
                defaultValue={typeof window !== "undefined" ? localStorage.getItem(`note-${moduleId}-${chapitre.id}`) || "" : ""}
                className="w-full flex-1 min-h-[300px] bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500 resize-none"
              />
              <p className="text-xs text-gray-600 mt-1">Tes notes sont sauvegardées automatiquement sur cet appareil</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export interface PassageFrenchBundle {
  translationFr: string;
  questionFr: Record<string, string>;
}

/**
 * תרגומים מלאים ומדויקים לצרפתית של 17 קטעי הקריאה הקיימים ושאלותיהם —
 * זמינים אך ורק דרך כפתור "נסה לקרוא קודם" (שמע או כתוב+שמע לפי הפרופיל).
 */
export const EXISTING_PASSAGES_FR: Record<string, PassageFrenchBundle> = {
  'pas-hol-chanukah': {
    translationFr:
      'À Hanoucca, nous fêtons la victoire des Maccabim, la purification du Temple et le miracle de la fiole d’huile qui brûla huit jours. En souvenir du miracle, nos Sages ont institué d’allumer les bougies pour proclamer le miracle. On place la hanoukkia à l’entrée de la maison ou à la fenêtre donnant sur la rue pour que les passants voient la lumière. On y place aussi le Chammach plus haut ; on allume avec lui et il ne compte pas parmi les bougies de la mitsva. Dans les familles séfarades, seul le chef de famille allume une hanoukkia pour tout le foyer ; chez les ashkénazes, chacun allume sa propre hanoukkia.',
    questionFr: {
      'han-q1': 'Pourquoi place-t-on le Chammach plus haut que les autres bougies ?',
      'han-q2': 'Clique sur la phrase qui explique la différence de coutume d’allumage entre séfarades et ashkénazes.',
      'han-q3': 'Quel endroit de la maison convient le mieux pour placer la hanoukkia ?',
    },
  },
  'pas-hol-tubishvat': {
    translationFr:
      'Le 15 Chevat, nous célébrons le Nouvel An des arbres. À cette période, la majorité des pluies d’hiver sont déjà tombées en Israël, et grâce à elles les arbres commencent à se réveiller et à pousser. Il y a plus de quatre cents ans, s’est développée à Jérusalem et à Tsfat la belle coutume d’organiser un « Séder de Tou BiChevat ». On y mange des fruits d’Israël, en particulier des sept espèces : blé, orge, vigne, figue, grenade, olive et datte, et l’on bénit avec ferveur pour remercier Hachem de la bonté de cette terre.',
    questionFr: {
      'tu-q1': 'Clique dans le texte sur la phrase qui explique pourquoi le Nouvel An des arbres tombe justement en Chevat.',
      'tu-q2': 'Dans quelles villes s’est développée la coutume du Séder de Tou BiChevat ?',
      'tu-q3': 'Quel est le lien entre la paracha Ekev dans Dévarim et Tou BiChevat ?',
    },
  },
  'pas-hol-purim': {
    translationFr:
      'Le méchant Haman prétendait que le peuple d’Israël était « dispersé et séparé ». La reine Esther répondit par cet appel : « Va rassembler tous les Juifs ». Nous avons ainsi appris que notre force réside dans l’unité. À Pourim, nous accomplissons quatre mitsvot particulières : la lecture de la Méguilat Esther la nuit et le jour, l’envoi de Michloa’h Manot, les dons aux pauvres (Matanot laEvyonim) et le festin de Pourim. Pour Michloa’h Manot, on envoie deux portions prêtes à manger à un ami pour multiplier l’amitié ; et pour Matanot laEvyonim, on donne au moins un don à chacun de deux pauvres, et plus on en donne, mieux c’est.',
    questionFr: {
      'pur-q1': 'À combien de personnes pauvres au minimum doit-on donner Matanot laEvyonim ?',
      'pur-q2': 'Clique dans le texte sur la phrase qui énumère les quatre mitsvot de Pourim.',
      'pur-q3': 'Quelle est la différence entre Michloa’h Manot et Matanot laEvyonim ?',
    },
  },
  'pas-hol-pesach': {
    translationFr:
      'La nuit du 15 Nissan, nous nous réunissons pour le Séder de Pessa’h afin de raconter la sortie d’Égypte et de ressentir que nous passons de l’esclavage à la liberté. Cette nuit-là, nous accomplissons des mitsvot particulières : l’obligation de la Torah de manger un kazayit de matsa, nous lisons la Haggada et nous buvons quatre coupes de vin ou de jus de raisin en signe de joie pour la délivrance. Pour exprimer la liberté d’hommes libres, on s’accoude sur le côté gauche en mangeant la matsa et en buvant les quatre coupes, et l’on trempe le maror dans le ‘harosset.',
    questionFr: {
      'pes-q1': 'De quel côté s’accoude-t-on pendant le Séder ?',
      'pes-q2': 'Clique dans le texte sur la phrase qui explique la mitsva de la matsa et des quatre coupes.',
      'pes-q3': 'Attention à la grammaire : pourquoi dit-on en hébreu « arba kossot » (féminin) et non « arbaa kossot » ?',
    },
  },
  'pas-hol-rosh-hashanah': {
    translationFr:
      'Le 1er Tichri, Roch Hachana, est le sixième jour de la Création où le premier homme (Adam) fut créé. Nous y proclamons Hachem Roi sur tout l’univers et nous nous éveillons au repentir et au renouveau. La mitsva particulière de Roch Hachana est d’écouter la voix du Chofar : un son long (Tékia), trois sons moyens (Chevarim) et une sonnerie rapide (Téroua), qui réveillent le cœur pour améliorer nos actes. Au repas de fête, on a la coutume de manger de bons symboles (Simanim) comme la pomme trempée dans le miel et la grenade, et de souhaiter une bonne et douce année.',
    questionFr: {
      'rh-q1': 'Quelle est la mitsva particulière de Roch Hachana ?',
      'rh-q2': 'Clique sur la phrase qui raconte ce qui s’est passé dans le monde le 1er Tichri.',
      'rh-q3': 'Pourquoi mange-t-on une pomme avec du miel à Roch Hachana ?',
    },
  },
  'pas-hol-yom-kippur': {
    translationFr:
      'Le 10 Tichri tombe Yom Kippour, le jour le plus saint de l’année. En ce jour, Hachem pardonne au peuple d’Israël comme Il lui pardonna le jour où Moché descendit du mont Sinaï avec les secondes Tables de la Loi. Les fautes commises envers son prochain ne sont pardonnées à Yom Kippour qu’après lui avoir demandé pardon et s’être réconcilié avec lui ! Le temps avant Yom Kippour est donc une excellente occasion de faire la paix avec ses amis. À Yom Kippour, les adultes observent les cinq privations, dont principalement le jeûne, et les enfants se joignent aux belles prières et écoutent la grande sonnerie du Chofar à la fin de Néila.',
    questionFr: {
      'yk-q1': 'Clique dans le texte sur la phrase qui enseigne ce qu’il faut absolument faire avant Yom Kippour si l’on a blessé un ami.',
      'yk-q2': 'Quelle prière clôture le jour de Yom Kippour ?',
      'yk-q3': 'Quel est le lien entre les secondes Tables de la Loi dans Chemot et Yom Kippour ?',
    },
  },
  'pas-hol-sukkot': {
    translationFr:
      'Le 15 Tichri, nous sortons de nos maisons et séjournons sept jours dans la Soucca, en souvenir des nuées de gloire qu’Hachem étendit sur les enfants d’Israël dans le désert pour les protéger. Chaque jour de Souccot (sauf Chabbat), on prend les quatre espèces : loulav, étrog, hadas et arava, liés ensemble en signe d’unité de toutes les parties du peuple d’Israël. Après les sept jours de Souccot arrive Chemini Atséret et Sim’hat Torah, la grande fête finale où l’on termine toute la Torah et on recommence Berechit dans la joie.',
    questionFr: {
      'suk-q1': 'Quelles sont les quatre espèces que l’on prend à Souccot ?',
      'suk-q2': 'Clique dans le texte sur la phrase qui explique la raison de s’asseoir dans la Soucca.',
      'suk-q3': 'Que fait-on à la fin de Souccot, le jour de Chemini Atséret et Sim’hat Torah ?',
    },
  },
  'pas-hol-atzmaut': {
    translationFr:
      'Le 5 Iyar, nous célébrons Yom HaAtsmaout, le jour de la création de l’État d’Israël. De même que nos Sages ont institué Pourim et Hanoucca pour remercier Hachem de la délivrance, ainsi nous nous réjouissons et remercions par le Hallel et les chants en ce jour. Pendant deux mille ans, les Juifs en exil ont prié pour revenir en Eretz Israël. Quand des enfants de France, du Maroc, d’Éthiopie et du monde entier se retrouvent ensemble dans une même classe en Israël, c’est un véritable rassemblement des exilés ! En ce jour, nous portons des vêtements de fête, remercions Hachem et prions pour la paix de l’État, des soldats et de tous ses habitants.',
    questionFr: {
      'atz-q1': 'Clique dans le texte sur la phrase qui illustre le rassemblement des exilés dans notre classe.',
      'atz-q2': 'Qu’est-ce qui ressemble entre Yom HaAtsmaout, Pourim et Hanoucca ?',
      'atz-q3': 'Pourquoi se réjouit-on et chante-t-on le Hallel en ce jour ?',
    },
  },
  'pas-hol-shavuot': {
    translationFr:
      'Le 6 Sivan, nous fêtons Chavouot, le temps du don de notre Torah au mont Sinaï. Cette fête conclut le chemin commencé lors de la sortie d’Égypte : nous sommes sortis vers la liberté afin de recevoir la Torah. Ce n’est que lorsque tous les enfants d’Israël se tinrent unis devant le mont Sinaï — « comme un seul homme avec un seul cœur » — que nous avons mérité de recevoir les Dix Commandements. De plus, Chavouot est la fête de la moisson et des prémices (Bikkourim), où les agriculteurs apportaient les premiers fruits d’Israël au Temple, comme on l’étudie dans le livre de Dévarim.',
    questionFr: {
      'sha-q1': 'Clique dans le texte sur la phrase qui montre quelle était la condition pour recevoir la Torah au mont Sinaï.',
      'sha-q2': 'Quel autre nom porte Chavouot en lien avec les premiers fruits ?',
      'sha-q3': 'Dans quels deux livres de la Torah apparaissent les Dix Commandements ?',
    },
  },
  'pas-life-1': {
    translationFr:
      'Hier est arrivé dans notre classe un nouvel élève de Paris qui s’appelle David. Il comprend un peu l’hébreu mais parfois il est intimidé pour parler pendant le cours. À la récréation, son camarade Yoël lui a proposé de s’asseoir à côté de lui. Ils ont échangé des mots en hébreu et ont mangé une pomme ensemble. Maintenant David se sent joyeux et confiant, et chaque jour il apprend trois nouveaux mots !',
    questionFr: {
      'life1-q1': 'Qu’a fait Yoël pour rendre David heureux ?',
      'life1-q2': 'Clique sur la phrase qui montre comment David se sent aujourd’hui.',
      'life1-q3': 'Par quel mot exact peut-on remplacer « ka’èt » ?',
    },
  },
  'pas-life-2': {
    translationFr:
      'Vendredi matin, nous sommes montés dans le bus pour une petite excursion à Jérusalem. La route était verte et belle, et nous avons vu de hautes montagnes de chaque côté. Nous sommes arrivés sur l’esplanade du Kotel HaMaaravi (Mur Occidental). Des gens du monde entier se tenaient là et priaient calmement devant les pierres antiques. Papa nous a dit : ici on entend toutes les prières du peuple d’Israël, dans le respect et la crainte du Ciel.',
    questionFr: {
      'kotel-q1': 'Dans quelle phrase du texte est-il écrit que la famille est montée dans le bus ?',
      'kotel-q2': 'Clique dans le texte sur la phrase qui décrit ce que faisaient les gens devant les pierres antiques.',
      'kotel-q3': 'Quelle est la différence entre « harim » (avec Hé) et « arim » (avec Ayin) ?',
    },
  },
};

export interface PassageFrenchBundle {
  translationFr: string;
  questionFr: Record<string, string>;
}

/**
 * תרגומים מלאים ומדויקים לצרפתית של 17 קטעי הקריאה הקיימים ושאלותיהם —
 * זמינים אך ורק דרך כפתור "נסה לקרוא קודם" (שמע או כתוב+שמע לפי הפרופיל).
 */
export const EXISTING_PASSAGES_FR: Record<string, PassageFrenchBundle> = {
  'pas-winter-1': {
    translationFr:
      'Le matin, Noam a ouvert la fenêtre et a vu des nuages gris dans le ciel. De grosses gouttes de pluie ont commencé à tomber sur les feuilles dans la cour. Noam a mis un manteau chaud et a pris un parapluie bleu. En sortant dans la rue, il a senti l’odeur de la terre mouillée. En classe, le maître a dit : nous remercions Hachem pour la pluie qui arrose les arbres et les champs d’Eretz Israël.',
    questionFr: {
      'w1-q1': 'Qu’est-ce que Noam a pris en sortant de la maison ?',
      'w1-q2': 'Clique dans le texte sur la phrase qui explique pourquoi on remercie Hachem pour la pluie.',
      'w1-q3': 'Quelle saison de l’année est décrite dans cette histoire ?',
    },
  },
  'pas-winter-2': {
    translationFr:
      'Chaque année, quand il fait très froid en Europe, d’immenses volées d’oiseaux migrateurs survolent Israël. Cigognes, grues et pélicans cherchent un endroit plus chaud avec de la nourriture. Israël se trouve à mi-chemin entre l’Europe et l’Afrique. C’est pourquoi des milliers de grues s’arrêtent pour se reposer au nord, au lac du Houla. Les agriculteurs de Galilée prennent soin des oiseaux et leur laissent des champs de maïs afin qu’ils puissent manger et continuer en paix leur long voyage.',
    questionFr: {
      'w2-q1': 'Où s’arrêtent les milliers de grues pour se reposer dans le nord ?',
      'w2-q2': 'Clique sur la phrase du texte qui montre pourquoi les oiseaux choisissent de passer par Israël.',
      'w2-q3': 'Comment se comportent les agriculteurs envers les oiseaux ?',
    },
  },
  'pas-winter-3': {
    translationFr:
      'Comment une jeune cigogne qui vole pour la première fois de sa vie sait-elle arriver de Pologne ou de France jusqu’en Israël sans carte et sans GPS ? Le Créateur a mis dans le cerveau des oiseaux une merveilleuse « boussole naturelle ». Ils ressentent le champ magnétique de la Terre et regardent aussi la course du soleil le jour et les étoiles la nuit. De plus, les cigognes utilisent les courants d’air chaud qui montent du sol pour planer très haut sans se fatiguer.',
    questionFr: {
      'w3-q1': 'Qu’est-ce qui aide les cigognes à avancer dans le ciel sans se fatiguer ?',
      'w3-q2': 'Clique sur la phrase du texte qui détaille comment les oiseaux s’orientent le jour et la nuit.',
      'w3-q3': 'Pourquoi dit-on que la migration fait partie des « merveilles de la Création » ?',
    },
  },
  'pas-winter-4': {
    translationFr:
      'Dans le livre de Dévarim, Moché enseigne aux enfants d’Israël qu’Eretz Israël ne ressemble pas à l’Égypte : « elle boira de l’eau de la pluie du ciel ». En Égypte, on boit de l’eau du Nil, mais en Israël nous dépendons de la pluie qui descend du ciel. En hiver, après la fête de Souccot, nous mentionnons dans la Amida : « Machiv haroua’h oumorid haguechem ». À cette même saison arrivent les volées d’oiseaux migrateurs qui remplissent les lacs du nord. Le lien entre la pluie, la terre et la vie en Israël nous rappelle de remercier le Créateur pour chaque goutte qui tombe au bon moment.',
    questionFr: {
      'w4-q1': 'Quelle est la différence principale entre l’Égypte et Israël selon le livre de Dévarim ?',
      'w4-q2': 'Clique sur la phrase qui mentionne quand on commence à demander la pluie dans la prière.',
      'w4-q3': 'Que signifie le mot « be’ita » dans le troisième paragraphe ?',
    },
  },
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
      'Le 10 Tichri tombe Yom Kippour, le jour le plus saint de l’année. En ce jour, Hachem pardonne au peuple d’Israël comme Il lui pardonna le jour où Moché descendit du mont Sinaï avec les secondes Tables de la Loi. Les fautes commises envers son prochain ne sont pardonnées à Yom Kippour qu’après lui avoir demandé pardon et s’être réconcilié avec lui ! Le temps avant Yom Kippour est donc une excellente occasion de faire la paix avec ses amis. À Yom Kippour, les adultes observent les cinq privations, et les enfants se joignent aux belles prières et écoutent la grande sonnerie du Chofar à la fin de Néila.',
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
      'kotel-q1': 'Dans quelle phrase est-il écrit correctement en hébreu que la famille a pris le bus (« alinou al haotobous ») ?',
      'kotel-q2': 'Clique dans le texte sur la phrase qui décrit ce que faisaient les gens devant les pierres antiques.',
      'kotel-q3': 'Quelle est la différence entre « harim » (avec Hé) et « arim » (avec Ayin) ?',
    },
  },
  'pas-science-bees': {
    translationFr:
      'Dans la Torah, Eretz Israël est appelée « un pays où coulent le lait et le miel ». La sagesse de la nature nous montre combien de travail il faut à une petite abeille pour fabriquer ne serait-ce qu’une petite cuillère de miel pur. Les abeilles récoltent le nectar de mille fleurs et pollinisent les arbres fruitiers en Galilée et dans la plaine. Lorsqu’elles rentrent à la ruche, elles évaporent l’eau par un battement d’ailes rapide jusqu’à obtenir un miel épais et sucré. De la sagesse de la ruche, nous apprenons aussi la coopération : chaque abeille connaît son rôle et travaille pour le bien de tous.',
    questionFr: {
      'bee-q1': 'Quel travail important font les abeilles en plus de fabriquer du miel ?',
      'bee-q2': 'Clique dans le texte sur la phrase qui explique comment les abeilles transforment le nectar en miel épais.',
      'bee-q3': 'Quel message éducatif peut-on retenir de la ruche pour notre classe ?',
    },
  },
  'pas-roots-6': {
    translationFr:
      'Le plus grand secret de la langue hébraïque est la structure de la racine : en général trois lettres qui sont comme le tronc d’un arbre, d’où poussent de nombreux mots dans le ‘Houmach et dans le langage quotidien. Prenons par exemple la racine Ch.M.R : dans Chemot et Dévarim nous lisons « Chamor et yom haChabbat » (garde le jour du Chabbat) et « michmarto ». Et dans la vie de tous les jours nous connaissons : chomèr (gardien) au portail, chemira (protection) du matériel, michmèret (équipe/tour de garde) en classe et hichamèr lekha (prends garde à toi). Quand vous rencontrez un mot nouveau dans un livre ou en classe, enlevez les lettres préfixes et cherchez la racine : vous découvrirez aussitôt que vous connaissez déjà la moitié du sens !',
    questionFr: {
      'root6-q1': 'Que trouve-t-on lorsqu’on « épluche » les lettres préfixes au début d’un mot ?',
      'root6-q2': 'Clique dans le texte sur la phrase qui mentionne où l’on voit la racine Ch.M.R dans la Torah.',
      'root6-q3': 'À quelle famille de racine appartient le mot « machmia » (qui fait entendre) : Ch.M.R ou Ch.M.A ?',
    },
  },
};

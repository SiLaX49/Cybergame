import {
  cercleConfigSchema,
  chasseConfigSchema,
  coffreConfigSchema,
  loupeConfigSchema,
  puzzleConfigSchema,
  rushConfigSchema,
  swipeConfigSchema,
  telephoneConfigSchema,
} from '@/content/schema'

export function rawTelephone() {
  return {
    consigne: 'Agis dans le téléphone.',
    messages: [
      {
        id: 'colis',
        appNom: 'Messages',
        de: '+33 6 00 00 00 00',
        texte: 'Ton colis est bloqué : colis-suivi.info',
        lien: { affiche: 'colis-suivi.info', reel: 'colis-suivi.info/carte-bancaire' },
        piege: true,
        explication: 'Un transporteur n’écrit pas depuis un portable.',
        reparation: 'prévenir un adulte',
      },
      { id: 'maman', appNom: 'Messages', de: 'Maman', texte: 'Je rentre à 18 h.', piege: false, explication: 'C’est un vrai message de ta mère.' },
    ],
  }
}

export function rawChasse() {
  return {
    consigne: 'Touche les passages louches.',
    appNom: 'Mail',
    de: 'Support GameBox',
    texte: 'Bonjour, ton compte sera supprimé sous 24 h. Connecte-toi sur gamebox-secure.xyz. Bonne journée !',
    pieges: [
      { id: 'urgence', passage: 'sous 24 h', explication: 'On te presse.' },
      { id: 'lien', passage: 'gamebox-secure.xyz', explication: 'Ce n’est pas le vrai site.' },
    ],
    leurres: [{ id: 'bonjour', passage: 'Bonjour', explication: 'Une formule de politesse, rien de louche.' }],
  }
}

export function rawSwipe() {
  return {
    consigne: 'Arnaque ou pas ?',
    gauche: 'Arnaque',
    droite: 'Pas d’arnaque',
    cartes: [
      { id: 'skins', texte: 'Skins gratuits ici !', cote: 'gauche', explication: 'Trop beau pour être vrai.' },
      { id: 'maj', texte: 'Mise à jour dans le magasin officiel', cote: 'droite', explication: 'Le magasin officiel est sûr.' },
      { id: 'code', texte: 'Donne ton code pour gagner', cote: 'gauche', explication: 'On ne donne jamais son code.' },
      { id: 'ami', texte: 'Ton ami t’invite en partie', cote: 'droite', explication: 'Une invitation normale.' },
    ],
  }
}

export function rawRush() {
  return {
    consigne: 'Vide ta boîte !',
    messages: [
      { id: 'prof', de: 'Prof de maths', texte: 'Devoir pour lundi.', bonne: 'ouvrir', explication: 'Un vrai message du collège.' },
      { id: 'gain', de: 'Loterie', texte: 'Tu as gagné 1 000 € !', bonne: 'supprimer', explication: 'Tu n’as joué à rien.', reparation: 'prévenir un adulte' },
      { id: 'faux', de: 'Faux support', texte: 'Ton mot de passe expire.', bonne: 'signaler', explication: 'Un faux support.', reparation: 'changer ton mot de passe' },
      { id: 'club', de: 'Club de foot', texte: 'Entraînement décalé.', bonne: 'ouvrir', explication: 'Un message attendu.' },
    ],
  }
}

export function rawCoffre() {
  return {
    consigne: 'Assemble une phrase de passe.',
    objectif: 'solide',
    blocs: [
      { id: 'tortue', texte: 'tortue' },
      { id: 'rouge', texte: 'rouge' },
      { id: 'nuage', texte: 'nuage' },
      { id: 'piano', texte: 'piano' },
      { id: 'prenom', texte: 'Lina', perso: true },
      { id: 'annee', texte: '2014', perso: true },
    ],
  }
}

export function rawPuzzle() {
  return {
    consigne: 'Partage ta journée sans donner où te trouver.',
    pieces: [
      { id: 'ecole', libelle: 'Ton collège' },
      { id: 'rue', libelle: 'Ta rue' },
      { id: 'horaire', libelle: 'Tes horaires' },
    ],
    publications: [
      { id: 'chat', texte: 'Mon chat qui dort', explication: 'Rien sur où tu es.' },
      { id: 'uniforme', texte: 'Selfie avec le logo du collège', pieces: ['ecole'], explication: 'Le logo dit où tu étudies.' },
      { id: 'maison', texte: 'Photo devant chez moi, plaque de rue visible', pieces: ['rue'], explication: 'La plaque donne ta rue.' },
      { id: 'bus', texte: 'Tous les jours je prends le bus de 7 h 42', pieces: ['horaire'], explication: 'On sait quand tu passes.' },
    ],
  }
}

export function rawLoupe() {
  return {
    consigne: 'Trouve ce qui cloche.',
    image: 'portrait-ia',
    description: 'Une personne salue de la main devant une fenêtre.',
    zones: [
      { id: 'main', anomalie: true, explication: 'La main a six doigts.' },
      { id: 'boucles', anomalie: true, explication: 'Les deux boucles ne sont pas pareilles.' },
      { id: 'tee-shirt', anomalie: true, explication: 'Les lettres ne veulent rien dire.' },
      { id: 'fenetre', anomalie: true, explication: 'Les montants sont tordus.' },
      { id: 'yeux', anomalie: false, explication: 'Les yeux sont normaux.' },
      { id: 'cheveux', anomalie: false, explication: 'Les cheveux sont normaux.' },
    ],
  }
}

export function rawCercle() {
  return {
    consigne: 'À qui peux-tu en parler ?',
    situation: 'Des élèves se moquent de toi dans un groupe.',
    personnes: [
      { id: 'parent', nom: 'Ta mère', role: 'parent', confiance: true, explication: 'Un parent peut t’aider.' },
      { id: 'cpe', nom: 'M. Diallo', role: 'CPE', confiance: true, explication: 'Le CPE peut agir au collège.' },
      { id: 'inconnu', nom: 'Max_99', role: 'inconnu en ligne', confiance: false, explication: 'Un inconnu ne peut pas t’aider.' },
      { id: 'groupe', nom: 'Le groupe', role: 'les élèves du groupe', confiance: false, explication: 'Répondre au groupe risque d’empirer.' },
    ],
  }
}

export const telephoneFixture = () => telephoneConfigSchema.parse(rawTelephone())
export const chasseFixture = () => chasseConfigSchema.parse(rawChasse())
export const swipeFixture = () => swipeConfigSchema.parse(rawSwipe())
export const rushFixture = () => rushConfigSchema.parse(rawRush())
export const coffreFixture = () => coffreConfigSchema.parse(rawCoffre())
export const puzzleFixture = () => puzzleConfigSchema.parse(rawPuzzle())
export const loupeFixture = () => loupeConfigSchema.parse(rawLoupe())
export const cercleFixture = () => cercleConfigSchema.parse(rawCercle())

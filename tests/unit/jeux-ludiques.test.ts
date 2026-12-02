import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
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
import CercleGame from '@/minigames/CercleGame.vue'
import ChasseGame from '@/minigames/ChasseGame.vue'
import CoffreGame from '@/minigames/CoffreGame.vue'
import LoupeGame from '@/minigames/LoupeGame.vue'
import PuzzleGame from '@/minigames/PuzzleGame.vue'
import RushGame from '@/minigames/RushGame.vue'
import SwipeGame from '@/minigames/SwipeGame.vue'
import TelephoneGame from '@/minigames/TelephoneGame.vue'
import VideurGame from '@/minigames/VideurGame.vue'
import MinijeuStep from '@/mission/MinijeuStep.vue'
import {
  cercleFixture,
  chasseFixture,
  coffreFixture,
  loupeFixture,
  puzzleFixture,
  rawCercle,
  rawChasse,
  rawCoffre,
  rawLoupe,
  rawPuzzle,
  rawRush,
  rawSwipe,
  rawTelephone,
  rushFixture,
  swipeFixture,
  telephoneFixture,
} from './fixtures-jeux'
import { permissionsFixture } from './fixtures'
import { bouton, cliquer } from './helpers'

afterEach(() => vi.useRealTimers())

const erreurs = (res: { success: boolean; error?: { issues: { message: string }[] } }) =>
  res.success ? [] : res.error!.issues.map((i) => i.message)

describe('schémas des jeux ludiques', () => {
  it('acceptent les fixtures', () => {
    for (const [schema, raw] of [
      [telephoneConfigSchema, rawTelephone()],
      [chasseConfigSchema, rawChasse()],
      [swipeConfigSchema, rawSwipe()],
      [rushConfigSchema, rawRush()],
      [coffreConfigSchema, rawCoffre()],
      [puzzleConfigSchema, rawPuzzle()],
      [loupeConfigSchema, rawLoupe()],
      [cercleConfigSchema, rawCercle()],
    ] as const) {
      expect(erreurs(schema.safeParse(raw))).toEqual([])
    }
  })

  it('téléphone : un piège a une réparation, et le lien figure dans le texte', () => {
    const r = rawTelephone()
    delete (r.messages[0] as { reparation?: string }).reparation
    r.messages[0]!.lien!.affiche = 'ailleurs.info'
    expect(erreurs(telephoneConfigSchema.safeParse(r))).toEqual([
      'passage absent du texte : « ailleurs.info »',
      'un message piège doit proposer une réparation',
    ])
  })

  it('chasse : passages présents et sans chevauchement', () => {
    const r = rawChasse()
    r.leurres.push({ id: 'chevauche', passage: 'sous 24', explication: 'x' })
    expect(erreurs(chasseConfigSchema.safeParse(r))).toEqual(['les passages urgence et chevauche se chevauchent'])
  })

  it('swipe : il faut des cartes des deux côtés', () => {
    const r = rawSwipe()
    r.cartes.forEach((c) => (c.cote = 'gauche'))
    expect(erreurs(swipeConfigSchema.safeParse(r))).toEqual(['il faut au moins une carte à envoyer à droite'])
  })

  it('rush : un message à ne pas ouvrir propose une réparation', () => {
    const r = rawRush()
    delete (r.messages[1] as { reparation?: string }).reparation
    expect(erreurs(rushConfigSchema.safeParse(r))).toEqual(['un message à ne pas ouvrir doit proposer une réparation'])
  })

  it('coffre : au moins un bloc personnel', () => {
    const r = rawCoffre()
    r.blocs = r.blocs.filter((b) => !b.perso)
    expect(erreurs(coffreConfigSchema.safeParse(r))).toContain('il faut au moins un bloc personnel (prénom, date…) à éviter')
  })

  it('puzzle : chaque pièce est donnée par une publication', () => {
    const r = rawPuzzle()
    r.pieces.push({ id: 'age', libelle: 'Ton âge' })
    expect(erreurs(puzzleConfigSchema.safeParse(r))).toEqual(['aucune publication ne donne la pièce age'])
  })

  it('loupe : toutes les zones de l’image sont décrites', () => {
    const r = rawLoupe()
    r.zones = r.zones.filter((z) => z.id !== 'cheveux')
    expect(erreurs(loupeConfigSchema.safeParse(r))).toEqual(['zone non décrite : cheveux'])
  })

  it('cercle : au moins deux personnes de confiance', () => {
    const r = rawCercle()
    r.personnes[1]!.confiance = false
    expect(erreurs(cercleConfigSchema.safeParse(r))).toEqual(['il faut au moins 2 personnes de confiance'])
  })
})

describe('TelephoneGame', () => {
  it('inspecter le lien, puis bien agir', async () => {
    const w = mount(TelephoneGame, { props: { config: telephoneFixture() } })
    await cliquer(w, 'colis-suivi.info')
    expect(w.text()).toContain('Adresse réelle : colis-suivi.info/carte-bancaire')
    await cliquer(w, 'Bloquer')
    expect(w.text()).toContain('Bon geste !')
    await cliquer(w, 'Message suivant')
    await cliquer(w, 'Ouvrir')
    await cliquer(w, 'Terminer le mini-jeu')
    expect(w.emitted('termine')).toEqual([[{ reussites: 3, erreurs: 0 }]])
  })

  it('ouvrir un piège propose de réparer, et la réparation rapporte', async () => {
    const w = mount(TelephoneGame, { props: { config: telephoneFixture() } })
    await cliquer(w, 'Ouvrir')
    expect(w.text()).toContain('Pas de panique : ça se répare.')
    expect(w.findAll('button').some((b) => b.text().includes('Message suivant'))).toBe(false)
    await cliquer(w, 'Réparer : prévenir un adulte')
    expect(w.text()).toContain('Réparé !')
    await cliquer(w, 'Message suivant')
    await cliquer(w, 'Signaler')
    expect(w.text()).toContain('Ce message était sans danger.')
    await cliquer(w, 'Terminer le mini-jeu')
    expect(w.emitted('termine')).toEqual([[{ reussites: 1, erreurs: 2 }]])
  })
})

describe('ChasseGame', () => {
  it('pièges et leurres, étoiles selon les erreurs', async () => {
    const w = mount(ChasseGame, { props: { config: chasseFixture(), chrono: false } })
    expect(w.text()).toContain('Pièges trouvés : 0 sur 2')
    await cliquer(w, 'Bonjour')
    expect(w.text()).toContain('Rien de louche ici.')
    await cliquer(w, 'sous 24 h')
    await cliquer(w, 'gamebox-secure.xyz')
    expect(w.text()).toContain('Tous les pièges sont trouvés !')
    expect(w.find('.etoiles').attributes('aria-label')).toBe('2 étoiles sur 3')
    await cliquer(w, 'Terminer le mini-jeu')
    expect(w.emitted('termine')).toEqual([[{ reussites: 2, erreurs: 1 }]])
  })

  it('avec chrono, le temps écoulé révèle la solution', async () => {
    vi.useFakeTimers()
    const w = mount(ChasseGame, { props: { config: chasseFixture(), chrono: true } })
    vi.advanceTimersByTime(45_000)
    await flushPromises()
    expect(w.text()).toContain('Les pièges de ce message :')
  })
})

describe('SwipeGame', () => {
  it('boutons et flèches du clavier, série et cartes à revoir', async () => {
    const w = mount(SwipeGame, { props: { config: swipeFixture(), chrono: false } })
    await cliquer(w, 'Arnaque')
    await w.find('.carte-swipe').trigger('keydown', { key: 'ArrowRight' })
    expect(w.text()).toContain('Série : 2')
    await w.find('.carte-swipe').trigger('keydown', { key: 'ArrowRight' })
    await cliquer(w, 'Pas d’arnaque')
    expect(w.text()).toContain('3 cartes bien envoyées sur 4')
    expect(w.text()).toContain('On ne donne jamais son code.')
    await cliquer(w, 'Terminer le mini-jeu')
    expect(w.emitted('termine')).toEqual([[{ reussites: 3, erreurs: 1 }]])
  })

  it('glisser la carte la fait partir du bon côté', async () => {
    const w = mount(SwipeGame, { props: { config: swipeFixture(), chrono: false } })
    // jsdom n’a pas de PointerEvent : un MouseEvent du même nom porte clientX.
    const carte = w.find('.carte-swipe').element
    for (const [type, clientX] of [['pointerdown', 200], ['pointermove', 50], ['pointerup', 50]] as const) {
      carte.dispatchEvent(new MouseEvent(type, { clientX, bubbles: true }))
    }
    await flushPromises()
    expect(w.text()).toContain('Carte 2 sur 4')
    expect(w.find('[role="status"]').text()).toContain('Bien vu !')
  })
})

describe('RushGame', () => {
  it('ouvrir un message piège met en pause et propose de réparer', async () => {
    const w = mount(RushGame, { props: { config: rushFixture(), chrono: false } })
    expect(w.findAll('.courrier')).toHaveLength(2)
    await bouton(w.findAll('.courrier')[0]!, 'Ouvrir').trigger('click')
    await bouton(w.findAll('.courrier')[0]!, 'Ouvrir').trigger('click')
    expect(w.text()).toContain('Tu as ouvert le message de Loterie.')
    await cliquer(w, 'Réparer : prévenir un adulte')
    await bouton(w.findAll('.courrier')[0]!, 'Supprimer').trigger('click')
    await bouton(w.findAll('.courrier')[0]!, 'Ouvrir').trigger('click')
    expect(w.text()).toContain('Boîte vidée !')
    await cliquer(w, 'Terminer le mini-jeu')
    expect(w.emitted('termine')).toEqual([[{ reussites: 4, erreurs: 1 }]])
  })

  it('avec chrono, les messages arrivent tout seuls', async () => {
    vi.useFakeTimers()
    const w = mount(RushGame, { props: { config: rushFixture(), chrono: true } })
    vi.advanceTimersByTime(5000)
    await flushPromises()
    expect(w.findAll('.courrier')).toHaveLength(3)
  })
})

describe('CoffreGame', () => {
  it('un bloc personnel affaiblit, une phrase de passe tient', async () => {
    vi.useFakeTimers()
    const w = mount(CoffreGame, { props: { config: coffreFixture() } })
    await cliquer(w, 'Lina')
    await cliquer(w, '2014')
    await cliquer(w, 'Lancer le robot')
    expect(w.text()).toContain('Le robot essaie des millions de combinaisons')
    vi.advanceTimersByTime(2000)
    await flushPromises()
    expect(w.text()).toContain('Le robot a ouvert le coffre')
    expect(w.text()).toContain('un robot essaie d’abord ce qu’on sait de toi')
    await cliquer(w, 'Réessayer')
    await w.find('button[aria-label="Retirer « Lina »"]').trigger('click')
    await w.find('button[aria-label="Retirer « 2014 »"]').trigger('click')
    for (const b of ['tortue', 'rouge', 'nuage', 'piano']) await cliquer(w, b)
    await cliquer(w, 'Lancer le robot')
    vi.advanceTimersByTime(2000)
    await flushPromises()
    expect(w.text()).toContain('Le coffre tient !')
    await cliquer(w, 'Terminer le mini-jeu')
    expect(w.emitted('termine')).toEqual([[{ reussites: 1, erreurs: 1 }]])
  })
})

describe('VideurGame', () => {
  it('chaque badge a un retour immédiat', async () => {
    const w = mount(VideurGame, { props: { config: permissionsFixture() } })
    expect(w.text()).toContain('Super Lampe veut entrer')
    expect(bouton(w, 'Client suivant').attributes('disabled')).toBeDefined()
    await bouton(w.findAll('.demande')[0]!, 'Donner').trigger('click')
    await bouton(w.findAll('.demande')[1]!, 'Donner').trigger('click')
    expect(w.text()).toContain('il n’en avait pas besoin : Une lampe n’a aucune raison de lire tes contacts.')
    await cliquer(w, 'Client suivant')
    await bouton(w.findAll('.demande')[0]!, 'Donner').trigger('click')
    await bouton(w.findAll('.demande')[1]!, 'Refuser').trigger('click')
    await cliquer(w, 'Terminer le mini-jeu')
    expect(w.emitted('termine')).toEqual([[{ reussites: 3, erreurs: 1 }]])
  })
})

describe('PuzzleGame', () => {
  it('publier une pièce la donne, supprimer répare en partie', async () => {
    const w = mount(PuzzleGame, { props: { config: puzzleFixture() } })
    await cliquer(w, 'Publier')
    expect(w.text()).toContain('Publiée sans risque.')
    await cliquer(w, 'Publication suivante')
    await cliquer(w, 'Publier')
    expect(w.text()).toContain('L’inconnu récupère : Ton collège.')
    expect(w.text()).toContain('Ce que l’inconnu a trouvé sur toi : 1 sur 3')
    await cliquer(w, 'Supprimer la publication')
    expect(w.text()).toContain('retiré, peut-être déjà vu')
    await cliquer(w, 'Publication suivante')
    await cliquer(w, 'Garder pour moi')
    await cliquer(w, 'Publication suivante')
    await cliquer(w, 'Garder pour moi')
    await cliquer(w, 'Voir le bilan')
    expect(w.text()).toContain('L’inconnu n’a rien trouvé')
    await cliquer(w, 'Terminer le mini-jeu')
    expect(w.emitted('termine')).toEqual([[{ reussites: 4, erreurs: 1 }]])
  })
})

describe('LoupeGame', () => {
  it('zones nommées sans donner la réponse ; trouver ou révéler', async () => {
    const w = mount(LoupeGame, { props: { config: loupeFixture() } })
    expect(w.find('svg').attributes('aria-hidden')).toBe('true')
    const zone = (nom: string) => w.find(`button[aria-label="${nom}"]`)
    await zone('Les yeux').trigger('click')
    expect(w.text()).toContain('rien d’anormal ici')
    await zone('La main qui salue').trigger('click')
    expect(w.text()).toContain('Détails trouvés : 1 sur 4')
    await cliquer(w, 'Voir la solution')
    expect(w.text()).toContain('Les montants sont tordus.')
    await cliquer(w, 'Terminer le mini-jeu')
    expect(w.emitted('termine')).toEqual([[{ reussites: 1, erreurs: 4 }]])
  })
})

describe('CercleGame', () => {
  it('retours doux, sans score affiché', async () => {
    const w = mount(CercleGame, { props: { config: cercleFixture() } })
    const personne = (i: number) => w.findAll('.personne')[i]!
    await bouton(personne(0), 'Je peux lui en parler').trigger('click')
    await bouton(personne(1), 'Pas pour ça').trigger('click')
    expect(w.text()).toContain('Tu peux aussi compter sur M. Diallo.')
    await bouton(personne(2), 'Pas pour ça').trigger('click')
    await bouton(personne(3), 'Je peux lui en parler').trigger('click')
    expect(w.text()).toContain('Bonne intention')
    expect(w.text()).not.toMatch(/\d+ sur \d+|erreur|raté|faux/i)
    await cliquer(w, 'Continuer')
    expect(w.emitted('termine')).toEqual([[{ reussites: 2, erreurs: 2 }]])
  })
})

describe('MinijeuStep', () => {
  it('donne un nom de jeu au titre', () => {
    const w = mount(MinijeuStep, { props: { etape: { type: 'minijeu', id: 'j', jeu: 'swipe', config: swipeFixture() }, chrono: false } })
    expect(w.find('h2').text()).toBe('Arnaque ou pas ?')
  })
})

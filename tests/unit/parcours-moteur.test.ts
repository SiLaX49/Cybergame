import { describe, expect, it } from 'vitest'
import { calculerBadges } from '@/engine/badges'
import {
  choixDuRun,
  demarrer,
  etapeCourante,
  leviersDeLaMission,
  reduire,
  RunError,
  vaVersReparation,
  type RunEvent,
  type RunState,
} from '@/engine/mission-runner'
import { lieuSchema, missionSchema, type Mission } from '@/content/schema'
import { parcoursFixture, rawLieu, rawMission, rawParcours, rawRappel, rawScenario, rawTri } from './fixtures'

const jouer = (m: Mission, ...evenements: RunEvent[]): RunState =>
  evenements.reduce((etat, ev) => reduire(m, etat, ev), demarrer(m))
const messages = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
  r.success ? [] : (r.error?.issues.map((i) => i.message) ?? [])

describe('schéma : étape lieu', () => {
  it('accepte un lieu complet', () => {
    expect(lieuSchema.safeParse(rawLieu()).success).toBe(true)
  })

  it('exige un choix « aide »', () => {
    const l = rawLieu()
    l.choix = l.choix.filter((c) => c.qualite !== 'aide')
    expect(messages(lieuSchema.safeParse(l))).toContain('il faut un choix de qualité "aide" (Je demande de l’aide…)')
  })

  it('exige un bloc pourquoi quand un choix est risqué, et le refuse sinon', () => {
    const sansPourquoi = { ...rawLieu(), pourquoi: undefined }
    expect(messages(lieuSchema.safeParse(sansPourquoi)).join()).toContain('il faut un bloc pourquoi')
    const l = rawLieu()
    const sansRisque = { ...l, recuperation: undefined, choix: l.choix.filter((c) => c.qualite !== 'risque') }
    expect(messages(lieuSchema.safeParse(sansRisque))).toContain('le bloc pourquoi suppose un choix de qualité "risque"')
  })

  it('refuse une récupération après le choix « aide » ou un décor inconnu', () => {
    expect(messages(lieuSchema.safeParse({ ...rawLieu(), recuperation: { action: 'changer-mdp', siChoix: ['aide'] } }))).toContain(
      'la récupération ne peut pas suivre le choix "aide"',
    )
    expect(lieuSchema.safeParse({ ...rawLieu(), decor: 'plage-inconnue' }).success).toBe(false)
  })
})

describe('schéma : format parcours', () => {
  it('accepte un parcours de 4 lieux, au format classique par défaut sinon', () => {
    expect(parcoursFixture().format).toBe('parcours')
    expect(missionSchema.parse(rawMission()).format).toBe('classique')
  })

  it('refuse un lieu dans une mission classique', () => {
    const m = rawMission({ etapes: [rawScenario('sc-1'), rawLieu('l1')] })
    expect(messages(missionSchema.safeParse(m))).toContain('une étape « lieu » n’existe que dans une mission au format parcours')
  })

  it('refuse un scénario dans un parcours', () => {
    const m = rawParcours({ etapes: [rawLieu('l1'), rawLieu('l2'), rawLieu('l3'), rawLieu('l4'), rawScenario('sc-1')] })
    expect(messages(missionSchema.safeParse(m))).toContain('un parcours ne contient que des lieux et au plus un mini-jeu')
  })

  it('exige 4 à 6 lieux par route et au plus un mini-jeu', () => {
    const court = rawParcours({ etapes: [rawLieu('l1'), rawLieu('l2'), rawLieu('l3')] })
    expect(messages(missionSchema.safeParse(court))).toContain('un parcours compte 4 à 6 lieux par route (trouvé : 3)')
    const long = rawParcours({ etapes: ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(rawLieu) })
    expect(messages(missionSchema.safeParse(long))).toContain('un parcours compte 4 à 6 lieux par route (trouvé : 7)')
    const jeux = rawParcours({
      etapes: [
        ...['a', 'b', 'c', 'd'].map(rawLieu),
        { type: 'minijeu', id: 'mj-1', jeu: 'tri', config: rawTri() },
        { type: 'minijeu', id: 'mj-2', jeu: 'tri', config: rawTri() },
      ],
    })
    expect(messages(missionSchema.safeParse(jeux))).toContain('un parcours contient au plus un mini-jeu')
  })

  it('au lycée, accepte deux mini-jeux différents, mais ni deux fois le même ni trois', () => {
    const lieux = ['a', 'b', 'c', 'd'].map(rawLieu)
    const tri = (id: string) => ({ type: 'minijeu', id, jeu: 'tri', config: rawTri() })
    const swipe = {
      type: 'minijeu',
      id: 'mj-swipe',
      jeu: 'swipe',
      config: {
        consigne: 'Glisse chaque carte.',
        gauche: 'Arnaque',
        droite: 'Pas d’arnaque',
        cartes: [
          { id: 'a', texte: 'Carte a', cote: 'gauche', explication: 'Explication a.' },
          { id: 'b', texte: 'Carte b', cote: 'droite', explication: 'Explication b.' },
          { id: 'c', texte: 'Carte c', cote: 'gauche', explication: 'Explication c.' },
          { id: 'd', texte: 'Carte d', cote: 'droite', explication: 'Explication d.' },
        ],
      },
    }
    const lycee = (etapes: unknown[]) => rawParcours({ tranches: ['lycee'], etapes })
    expect(messages(missionSchema.safeParse(lycee([...lieux, tri('mj-1'), swipe])))).not.toContain('un parcours contient au plus un mini-jeu')
    expect(messages(missionSchema.safeParse(lycee([...lieux, tri('mj-1'), swipe])))).not.toContain('un parcours lycée contient au plus deux mini-jeux')
    expect(messages(missionSchema.safeParse(lycee([...lieux, tri('mj-1'), tri('mj-2')])))).toContain('les deux mini-jeux d’un parcours lycée sont deux jeux différents')
    expect(messages(missionSchema.safeParse(lycee([...lieux, tri('mj-1'), swipe, tri('mj-3')])))).toContain('un parcours lycée contient au plus deux mini-jeux')
  })

  it('refuse un rappel au format parcours', () => {
    expect(messages(missionSchema.safeParse(rawRappel({ format: 'parcours' })))).toContain(
      'une mission rappel ne peut pas être un parcours',
    )
  })
})

describe('moteur : lieux d’un parcours', () => {
  const m = parcoursFixture()
  const avancer = (n: number): RunEvent[] =>
    Array.from({ length: n }, (): RunEvent[] => [{ type: 'choisir', choixId: 'garde' }, { type: 'continuer' }]).flat()

  it('démarre sur la situation du premier lieu', () => {
    const etat = demarrer(m)
    expect(etat).toMatchObject({ index: 0, phase: 'situation' })
    expect(etapeCourante(m, etat)?.type).toBe('lieu')
  })

  it('un bon choix mène directement à la réaction, sans étape indices', () => {
    const etat = jouer(m, { type: 'choisir', choixId: 'garde' })
    expect(etat.phase).toBe('consequence')
    expect(etat.resultats.l1).toEqual({
      type: 'lieu',
      choixId: 'garde',
      qualite: 'bon',
      levier: null,
      recuperationFaite: null,
      essais: [],
      passe: false,
    })
    expect(() => reduire(m, demarrer(m), { type: 'indice' })).toThrow(RunError)
  })

  it('un choix risqué : pourquoi, réaction, récupération, puis retour au même lieu', () => {
    let etat = jouer(m, { type: 'choisir', choixId: 'donne' })
    expect(etat.phase).toBe('pourquoi')
    etat = reduire(m, etat, { type: 'expliquer', levier: 'confiance' })
    expect(etat.phase).toBe('consequence')
    expect(etat.resultats.l1).toMatchObject({ type: 'lieu', qualite: 'risque', levier: 'confiance', essais: ['donne'] })
    expect(etat.leviersCedes).toEqual(['confiance'])
    etat = reduire(m, etat, { type: 'continuer' })
    expect(etat.phase).toBe('recuperation')
    etat = reduire(m, etat, { type: 'recuperation-faite' })
    expect(etat).toMatchObject({ index: 0, phase: 'situation', choixId: null })
    expect(etat.resultats.l1).toMatchObject({ recuperationFaite: true, essais: ['donne'] })
    expect(() => reduire(m, etat, { type: 'choisir', choixId: 'donne' })).toThrow(RunError)
    etat = reduire(m, reduire(m, etat, { type: 'choisir', choixId: 'garde' }), { type: 'continuer' })
    expect(etat).toMatchObject({ index: 1, phase: 'situation' })
    expect(etat.resultats.l1).toMatchObject({ choixId: 'garde', qualite: 'bon', levier: null, essais: ['donne'] })
  })

  it('un choix risqué sans récupération : « Continuer » refusé, « Réessayer » ramène au même lieu', () => {
    let etat = jouer(m, ...avancer(1), { type: 'choisir', choixId: 'donne' }, { type: 'expliquer', levier: 'gain' })
    expect(etat.index).toBe(1)
    expect(() => reduire(m, etat, { type: 'continuer' })).toThrow(RunError)
    etat = reduire(m, etat, { type: 'rejouer' })
    expect(etat).toMatchObject({ index: 1, phase: 'situation', choixId: null })
    expect(etat.resultats.l2).toMatchObject({ essais: ['donne'] })
  })

  it('double clic : un second choix est refusé', () => {
    const etat = jouer(m, { type: 'choisir', choixId: 'garde' })
    expect(() => reduire(m, etat, { type: 'choisir', choixId: 'aide' })).toThrow(RunError)
  })

  it('refuse un levier absent du lieu', () => {
    const etat = jouer(m, { type: 'choisir', choixId: 'donne' })
    expect(() => reduire(m, etat, { type: 'expliquer', levier: 'autorite' })).toThrow(RunError)
  })

  it('rejouer après un bon choix vide le résultat mais garde les essais', () => {
    const etat = jouer(
      m,
      { type: 'choisir', choixId: 'donne' }, { type: 'expliquer', levier: 'gain' }, { type: 'continuer' }, { type: 'recuperation-faite' },
      { type: 'choisir', choixId: 'garde' }, { type: 'rejouer' },
    )
    expect(etat.phase).toBe('situation')
    expect(etat.resultats.l1).toMatchObject({ choixId: null, qualite: null, essais: ['donne'] })
  })

  it('rejouer après un bon choix garde le geste de récupération déjà fait', () => {
    const etat = jouer(
      m,
      { type: 'choisir', choixId: 'donne' }, { type: 'expliquer', levier: 'gain' }, { type: 'continuer' }, { type: 'recuperation-faite' },
      { type: 'choisir', choixId: 'garde' }, { type: 'rejouer' },
      { type: 'choisir', choixId: 'garde' }, { type: 'continuer' },
    )
    expect(etat.resultats.l1).toMatchObject({ choixId: 'garde', recuperationFaite: true, essais: ['donne'] })
  })

  it('passer un lieu après un piège garde les essais', () => {
    const etat = jouer(
      m,
      { type: 'choisir', choixId: 'donne' }, { type: 'expliquer', levier: 'gain' }, { type: 'continuer' }, { type: 'recuperation-faite' },
      { type: 'passer' },
    )
    expect(etat.index).toBe(1)
    expect(etat.resultats.l1).toMatchObject({ type: 'lieu', passe: true, choixId: null, essais: ['donne'] })
  })

  it('passer un lieu le marque passé', () => {
    const etat = jouer(m, { type: 'passer' })
    expect(etat.index).toBe(1)
    expect(etat.resultats.l1).toMatchObject({ type: 'lieu', passe: true, choixId: null })
  })

  it('choixDuRun et leviersDeLaMission tiennent compte des lieux', () => {
    const etat = jouer(m, { type: 'choisir', choixId: 'garde' })
    expect(choixDuRun(etat)).toEqual({ l1: 'garde' })
    expect(leviersDeLaMission(m)).toEqual(['confiance', 'gain', 'urgence'])
  })
})

describe('badges d’un parcours', () => {
  const m = parcoursFixture()
  const prudent = (n: number): RunEvent[] =>
    Array.from({ length: n }, (): RunEvent[] => [{ type: 'choisir', choixId: 'garde' }, { type: 'continuer' }]).flat()

  it('toute l’île traversée avec prudence', () => {
    expect(calculerBadges(jouer(m, ...prudent(4)))).toEqual(['mission-accomplie', 'reflexe-verif', 'explorateur'])
  })

  it('réparer après un choix risqué, puis trouver le bon choix', () => {
    const etat = jouer(
      m,
      { type: 'choisir', choixId: 'donne' }, { type: 'expliquer', levier: 'gain' }, { type: 'continuer' }, { type: 'recuperation-faite' },
      { type: 'choisir', choixId: 'garde' }, { type: 'continuer' },
      ...prudent(3),
    )
    expect(calculerBadges(etat)).toEqual(['mission-accomplie', 'reparateur', 'explorateur'])
  })

  it('Réparateur·rice reste acquis après « Rejouer ce lieu »', () => {
    const etat = jouer(
      m,
      { type: 'choisir', choixId: 'donne' }, { type: 'expliquer', levier: 'gain' }, { type: 'continuer' }, { type: 'recuperation-faite' },
      { type: 'choisir', choixId: 'garde' }, { type: 'rejouer' },
      { type: 'choisir', choixId: 'garde' }, { type: 'continuer' },
      ...prudent(3),
    )
    expect(calculerBadges(etat)).toContain('reparateur')
  })

  it('pas de Réflexe vérif si un piège a été essayé dans un lieu ensuite passé', () => {
    const etat = jouer(
      m,
      { type: 'choisir', choixId: 'donne' }, { type: 'expliquer', levier: 'gain' }, { type: 'continuer' }, { type: 'recuperation-faite' },
      { type: 'passer' },
      ...prudent(3),
    )
    expect(calculerBadges(etat)).not.toContain('reflexe-verif')
  })

  it('pas d’explorateur si un lieu a été passé', () => {
    expect(calculerBadges(jouer(m, { type: 'passer' }, ...prudent(3)))).not.toContain('explorateur')
  })
})

describe('parcours à deux routes', () => {
  type C = { id: string; qualite: 'bon' | 'risque' | 'aide'; suite?: string }
  const lieu = (id: string, choix?: C[], suite?: string) =>
    ({
      type: 'lieu', id, lieu: id, decor: 'cour', guide: 'g', question: 'q', aRetenir: 'x', suite,
      choix: (choix ?? [{ id: 'b', qualite: 'bon' }, { id: 'r', qualite: 'risque' }, { id: 'a', qualite: 'aide' }]).map((c) => ({
        texte: c.id, reaction: 'r', ...c,
      })),
    }) as unknown as Mission['etapes'][number]
  const m = {
    ...parcoursFixture(),
    etapes: [
      lieu('l1'),
      lieu('l2', [{ id: 'b', qualite: 'bon', suite: 'a3' }, { id: 'r', qualite: 'risque' }, { id: 'a', qualite: 'aide', suite: 'b3' }]),
      lieu('a3'),
      lieu('a4', undefined, 'l5'),
      lieu('b3'),
      lieu('b4'),
      lieu('l5'),
    ],
  } as Mission
  const bien = (mission: Mission, e: RunState): RunState => {
    const choix = (etapeCourante(mission, e) as { choix: C[] }).choix.find((c) => c.qualite !== 'risque')!
    return reduire(mission, reduire(mission, e, { type: 'choisir', choixId: choix.id }), { type: 'continuer' })
  }

  it('le choix « bon » de la bifurcation mène à la route a, jusqu’à l’arrivée', () => {
    let e = demarrer(m)
    e = bien(m, e)
    e = reduire(m, e, { type: 'choisir', choixId: 'b' })
    e = reduire(m, e, { type: 'continuer' })
    expect(e.etapeId).toBe('a3')
    expect(e.index).toBe(2)
    e = bien(m, e)
    e = bien(m, e)
    expect(e.etapeId).toBe('l5')
    expect(e.index).toBe(4)
    e = bien(m, e)
    expect(e.termine).toBe(true)
    expect(e.etapeId).toBeNull()
    expect(e.chemin).toEqual(['l1', 'l2', 'a3', 'a4', 'l5'])
  })

  it('le choix « aide » mène à la route b', () => {
    let e = bien(m, demarrer(m))
    e = reduire(m, reduire(m, e, { type: 'choisir', choixId: 'a' }), { type: 'continuer' })
    expect(e.etapeId).toBe('b3')
    e = bien(m, bien(m, e))
    expect(e.etapeId).toBe('l5')
    e = bien(m, e)
    expect(e.termine).toBe(true)
    expect(e.chemin).toEqual(['l1', 'l2', 'b3', 'b4', 'l5'])
  })

  it('un choix risqué fait toujours rester sur place', () => {
    let e = bien(m, demarrer(m))
    e = reduire(m, e, { type: 'choisir', choixId: 'r' })
    expect(() => reduire(m, e, { type: 'continuer' })).toThrow(RunError)
    e = reduire(m, e, { type: 'rejouer' })
    expect(e).toMatchObject({ etapeId: 'l2', index: 1, phase: 'situation' })
  })

  it('passer la bifurcation suit la route « bon »', () => {
    const e = reduire(m, bien(m, demarrer(m)), { type: 'passer' })
    expect(e.etapeId).toBe('a3')
  })

  it('rejouer sur la bifurcation après un bon choix permet de changer de route', () => {
    let e = bien(m, demarrer(m))
    e = reduire(m, e, { type: 'choisir', choixId: 'b' })
    e = reduire(m, e, { type: 'rejouer' })
    e = reduire(m, e, { type: 'choisir', choixId: 'a' })
    e = reduire(m, e, { type: 'continuer' })
    expect(e.etapeId).toBe('b3')
    expect(e.chemin).toEqual(['l1', 'l2'])
  })

  it('un parcours linéaire se joue comme avant', () => {
    const p = parcoursFixture()
    let e = demarrer(p)
    for (const [i, etape] of p.etapes.entries()) {
      expect(e).toMatchObject({ etapeId: etape.id, index: i })
      e = reduire(p, reduire(p, e, { type: 'choisir', choixId: 'garde' }), { type: 'continuer' })
    }
    expect(e.termine).toBe(true)
    expect(e.chemin).toEqual(p.etapes.map((x) => x.id))
  })
})

describe('parcours à trois routes : la réparation', () => {
  type C = { id: string; qualite: 'bon' | 'risque' | 'aide'; suite?: string }
  const lieu = (id: string, choix?: C[], suite?: string, pourquoi?: unknown) =>
    ({
      type: 'lieu', id, lieu: id, decor: 'cour', guide: 'g', question: 'q', aRetenir: 'x', suite, pourquoi,
      choix: (choix ?? [{ id: 'b', qualite: 'bon' }, { id: 'r', qualite: 'risque' }, { id: 'a', qualite: 'aide' }]).map((c) => ({
        texte: c.id, reaction: 'r', ...c,
      })),
    }) as unknown as Mission['etapes'][number]
  const m = {
    ...parcoursFixture(),
    etapes: [
      lieu('l1'),
      lieu(
        'l2',
        [
          { id: 'b', qualite: 'bon', suite: 'a3' },
          { id: 'r', qualite: 'risque', suite: 'c3' },
          { id: 'r2', qualite: 'risque' },
          { id: 'a', qualite: 'aide', suite: 'b3' },
        ],
        undefined,
        [{ levier: 'reflexe', truc: 't', parade: 'p' }],
      ),
      lieu('a3'),
      lieu('a4', undefined, 'l5'),
      lieu('b3'),
      lieu('b4', undefined, 'l5'),
      lieu('c3'),
      lieu('c4'),
      lieu('l5'),
    ],
  } as Mission
  const bien = (e: RunState): RunState => reduire(m, reduire(m, e, { type: 'choisir', choixId: 'b' }), { type: 'continuer' })
  const apresR = (): RunState =>
    jouer(m, { type: 'choisir', choixId: 'b' }, { type: 'continuer' }, { type: 'choisir', choixId: 'r' }, { type: 'expliquer', levier: 'reflexe' })

  it('réparation : pourquoi, conséquence, puis Continuer mène à c3', () => {
    let e = jouer(m, { type: 'choisir', choixId: 'b' }, { type: 'continuer' }, { type: 'choisir', choixId: 'r' })
    expect(e.phase).toBe('pourquoi')
    e = reduire(m, e, { type: 'expliquer', levier: 'reflexe' })
    expect(e.phase).toBe('consequence')
    expect(vaVersReparation(m, e)).toBe(true)
    e = reduire(m, e, { type: 'continuer' })
    expect(e.etapeId).toBe('c3')
    expect(e.chemin.at(-1)).toBe('l2')
    expect(e.resultats.l2).toMatchObject({ qualite: 'risque' })
    expect((e.resultats.l2 as { essais: string[] }).essais).toContain('r')
  })

  it('réparation : jouée jusqu’au bout', () => {
    let e = reduire(m, apresR(), { type: 'continuer' })
    e = bien(bien(bien(e)))
    expect(e.termine).toBe(true)
    expect(e.chemin).toEqual(['l1', 'l2', 'c3', 'c4', 'l5'])
  })

  it('réparation : Réessayer puis bon', () => {
    let e = reduire(m, apresR(), { type: 'rejouer' })
    expect(e.phase).toBe('situation')
    expect(() => reduire(m, e, { type: 'choisir', choixId: 'r' })).toThrow(RunError)
    e = reduire(m, reduire(m, e, { type: 'choisir', choixId: 'b' }), { type: 'continuer' })
    expect(e.etapeId).toBe('a3')
  })

  it('risque ordinaire sur la bifurcation', () => {
    const e = jouer(
      m, { type: 'choisir', choixId: 'b' }, { type: 'continuer' }, { type: 'choisir', choixId: 'r2' }, { type: 'expliquer', levier: 'reflexe' },
    )
    expect(vaVersReparation(m, e)).toBe(false)
    expect(() => reduire(m, e, { type: 'continuer' })).toThrow(RunError)
  })

  it('passer la bifurcation suit la route bon', () => {
    expect(reduire(m, bien(demarrer(m)), { type: 'passer' }).etapeId).toBe('a3')
  })

  it('Classe entière : mêmes événements, mêmes états', () => {
    const evts: RunEvent[] = [
      { type: 'choisir', choixId: 'b' }, { type: 'continuer' }, { type: 'choisir', choixId: 'r' },
      { type: 'expliquer', levier: 'reflexe' }, { type: 'continuer' },
    ]
    const solo = jouer(m, ...evts)
    const classe = jouer({ ...m } as Mission, ...evts)
    expect(classe).toEqual(solo)
    expect(classe.etapeId).toBe('c3')
  })
})

// @vitest-environment node
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildContent } from '../../../scripts/build-content'
import { bifurcation, choixDeBifurcation, choixReparation, routesDe } from '../../../src/engine/routes'
import { TRANCHES, type Mission, type Scenario } from '../../../src/content/schema'
import { atteint, evaluerRobustesse } from '../../../src/minigames/robustesse'
import * as TEXTES_SENSIBLES from '../../../src/mission/textesSensibles'
import { textesLus } from '../../../src/phone/ordreLecture'
import { BLOQUER_SIGNALER, CAPTURE_PREUVE, DEMANDER_AIDE, RETIRER_PUBLICATION, SOUTENIR } from '../../../src/recovery/textes'
import { textesEcran } from './textes-ecran'

const bundle = buildContent(join(process.cwd(), 'content'))
const missions = bundle.missions.filter((m) => m.type === 'mission')
const classiques = missions.filter((m) => m.format === 'classique')
const parcours = missions.filter((m) => m.format === 'parcours')
/** Les étapes à choix d’une mission : scénarios (faux écran) et lieux (parcours). */
const etapesAChoix = (m: Mission) => m.etapes.filter((e) => e.type === 'scenario' || e.type === 'lieu')

const MARQUES_REELLES = [
  'snapchat', 'instagram', 'tiktok', 'roblox', 'robux', 'discord', 'fortnite', 'v-bucks', 'vinted', 'leboncoin',
  'la poste', 'colissimo', 'chronopost', 'amazon', 'whatsapp', 'facebook', 'youtube', 'paypal', 'iphone',
  'playstation', 'xbox', 'nintendo', 'telegram', 'vestiaire', 'steam', 'twitch', 'google', 'apple', 'pronote',
  'nordvpn', 'protonvpn', 'bitwarden', 'lastpass', 'dashlane', '1password', 'keepass', 'orange', 'sfr', 'bouygues',
  'play store', 'app store', 'google play', 'chatgpt', 'midjourney', 'sncf', 'ouigo', 'android', 'windows',
]

/** Numéros réservés à la fiction par l’ARCEP : mobile 06 39 98 xx xx, fixe 01 99 00 xx xx. */
const NUMERO = /(?:\+33\s?|\b0)[1-9](?:[\s.]?\d{2}){4}\b/g
const NUMERO_FICTIF = /^(?:\+33\s?|0)(?:6\s?39\s?98|1\s?99\s?00)/

/** Textes lus par l’élève qui n’ont pas de version simplifiée. */
function textesSansVersionSimple(m: Mission): [string, string][] {
  return m.etapes.flatMap((e): [string, string][] => {
    if (e.type === 'scenario') {
      return [
        [`${e.id}.question`, e.question],
        [`${e.id}.explicationIndices`, e.explicationIndices],
        ...e.choix.map((c): [string, string] => [`${e.id}.${c.id}.texte`, c.texte]),
        ...e.choix.filter((c) => !c.consequenceSimple).map((c): [string, string] => [`${e.id}.${c.id}.consequence`, c.consequence]),
        ...e.indices.map((i): [string, string] => [`${e.id}.${i.id}`, i.libelle]),
        ...(e.pourquoi ?? []).flatMap((p): [string, string][] => [
          [`${e.id}.pourquoi.${p.levier}.truc`, p.truc],
          [`${e.id}.pourquoi.${p.levier}.parade`, p.parade],
        ]),
      ]
    }
    if (e.type === 'lieu') {
      return [
        [`${e.id}.question`, e.question],
        ...e.choix.map((c): [string, string] => [`${e.id}.${c.id}.texte`, c.texte]),
        ...e.choix.filter((c) => !c.reactionSimple).map((c): [string, string] => [`${e.id}.${c.id}.reaction`, c.reaction]),
        ...(e.pourquoi ?? []).flatMap((p): [string, string][] => [
          [`${e.id}.pourquoi.${p.levier}.truc`, p.truc],
          [`${e.id}.pourquoi.${p.levier}.parade`, p.parade],
        ]),
      ]
    }
    if (e.type === 'fil') return e.notifications.map((n): [string, string] => [`${e.id}.${n.id}.explication`, n.explication])
    if (e.jeu === 'tri') return e.config.cartes.map((c): [string, string] => [`${e.id}.${c.id}.explication`, c.explication])
    const consigne: [string, string] = [`${e.id}.consigne`, e.config.consigne]
    if (e.jeu === 'motdepasse') return [consigne, [`${e.id}.contexte`, e.config.contexte]]
    if (e.jeu === 'confidentialite')
      return [
        consigne,
        ...e.config.reglages.flatMap((r): [string, string][] => [
          [`${e.id}.${r.id}.libelle`, r.libelle],
          [`${e.id}.${r.id}.explication`, r.explication],
          ...r.options.map((o): [string, string] => [`${e.id}.${r.id}.${o.id}`, o.libelle]),
        ]),
      ]
    if (e.jeu === 'verification') {
      const { publication } = e.config
      return [
        consigne,
        [`${e.id}.publication.texte`, publication.texte],
        [`${e.id}.publication.image`, publication.image?.description ?? ''],
        [`${e.id}.explication`, e.config.explication],
        ...e.config.actions.flatMap((a): [string, string][] => [
          [`${e.id}.${a.id}.libelle`, a.libelle],
          [`${e.id}.${a.id}.resultat`, a.resultat],
        ]),
      ]
    }
    if (e.jeu === 'permissions')
      return [
        consigne,
        ...e.config.apps.flatMap((a): [string, string][] => [
          [`${e.id}.${a.id}.description`, a.description],
          ...a.permissions.flatMap((p): [string, string][] => [
            [`${e.id}.${a.id}.${p.id}.libelle`, p.libelle],
            [`${e.id}.${a.id}.${p.id}.explication`, p.explication],
          ]),
        ]),
      ]
    if (e.jeu === 'videur')
      return [
        consigne,
        ...e.config.apps.flatMap((a): [string, string][] => [
          [`${e.id}.${a.id}.description`, a.description],
          ...a.permissions.map((p): [string, string] => [`${e.id}.${a.id}.${p.id}.explication`, p.explication]),
        ]),
      ]
    if (e.jeu === 'telephone')
      return [
        consigne,
        ...e.config.messages.flatMap((m): [string, string][] => [
          [`${e.id}.${m.id}.explication`, m.explication],
          [`${e.id}.${m.id}.reparation`, m.reparation ?? ''],
        ]),
      ]
    if (e.jeu === 'chasse')
      return [consigne, ...[...e.config.pieges, ...e.config.leurres].map((p): [string, string] => [`${e.id}.${p.id}.explication`, p.explication])]
    if (e.jeu === 'swipe') return [consigne, ...e.config.cartes.map((c): [string, string] => [`${e.id}.${c.id}.explication`, c.explication])]
    if (e.jeu === 'rush')
      return [
        consigne,
        ...e.config.messages.flatMap((m): [string, string][] => [
          [`${e.id}.${m.id}.explication`, m.explication],
          [`${e.id}.${m.id}.reparation`, m.reparation ?? ''],
        ]),
      ]
    if (e.jeu === 'coffre') return [consigne]
    if (e.jeu === 'puzzle') return [consigne, ...e.config.publications.map((p): [string, string] => [`${e.id}.${p.id}.explication`, p.explication])]
    if (e.jeu === 'loupe')
      return [consigne, [`${e.id}.description`, e.config.description], ...e.config.zones.map((z): [string, string] => [`${e.id}.${z.id}.explication`, z.explication])]
    if (e.jeu === 'cercle')
      return [consigne, [`${e.id}.situation`, e.config.situation], ...e.config.personnes.map((p): [string, string] => [`${e.id}.${p.id}.explication`, p.explication])]
    return e.config.lignes.map((l): [string, string] => [`${e.id}.${l.id}.explication`, l.explication ?? ''])
  })
}
  const CULPABILISANT = [
    /\bta faute\b/i,
    /tu (?:n’)?aurais (?:pas |jamais )?d(?:û(?!\p{L})|u(?=\s*(?:[.,;:!?…]|$)|\s+\p{L}+(?:er|ir|re|oir)(?!\p{L})))/iu,
    /c’est bien fait|bien fait pour (?:toi|lui|elle)/i,
    /\bna(?:i|ï)(?:f|fs|ve|ves|vement)\b/i,
    /\bbête\b/i,
    /\bidiot/i,
    /tu l’as cherché/i,
    /à cause de toi/i,
    /tu aurais pu/i,
    /si tu n’avais pas/i,
  ]
  // Apostrophe droite et espaces insécables (U+00A0, U+202F) ramenées à la forme des contrôles.
  const normaliser = (t: string) => t.normalize('NFC').replace(/'/g, '’').replace(/[  ]/g, ' ')
  const culpabilisant = (t: string) => {
    const propre = normaliser(t).replace(/ce n’(?:est|était) (?:vraiment |du tout )?(?:pas|jamais)(?: du tout)?(?: de| à)? ta faute/gi, '')
    return CULPABILISANT.filter((re) => re.test(propre))
  }

const phrases = (texte: string) => texte.split(/(?<=[.!?…])\s+/).filter(Boolean)
const mots = (phrase: string) => phrase.split(/\s+/).filter((m) => /[\p{L}\d]/u.test(m))

function textesDesFauxEcrans(m: Mission): string[] {
  return m.etapes.flatMap((e) => {
    if (e.type === 'scenario') {
      return [...textesEcran(e.ecran), ...textesEcran(e.ecran, true), ...e.choix.flatMap((c) => [c.reaction ?? '', c.reactionSimple ?? ''])]
    }
    if (e.type === 'lieu') return [e.lieu, e.guide, e.guideSimple ?? '', ...e.choix.flatMap((c) => [c.reaction, c.reactionSimple ?? ''])]
    if (e.type === 'fil') return e.notifications.flatMap((n) => [n.appNom, n.de, n.texte])
    if (e.jeu === 'tri') return e.config.cartes.map((c) => c.texte)
    if (e.jeu === 'motdepasse') return [e.config.contexte]
    if (e.jeu === 'confidentialite')
      return [e.config.appNom, ...e.config.reglages.flatMap((r) => [r.libelle, r.explication, ...r.options.map((o) => o.libelle)])]
    if (e.jeu === 'verification') {
      const { auteur, texte, date, image } = e.config.publication
      return [auteur, texte, date ?? '', image?.description ?? '', ...e.config.actions.flatMap((a) => [a.libelle, a.resultat])]
    }
    if (e.jeu === 'permissions' || e.jeu === 'videur') return e.config.apps.flatMap((a) => [a.nom, a.description, ...a.permissions.map((p) => p.libelle)])
    if (e.jeu === 'telephone') return e.config.messages.flatMap((m) => [m.appNom, m.de, m.texte, m.lien?.reel ?? ''])
    if (e.jeu === 'chasse') return [e.config.appNom, e.config.de, e.config.texte]
    if (e.jeu === 'swipe') return e.config.cartes.map((c) => c.texte)
    if (e.jeu === 'rush') return e.config.messages.flatMap((m) => [m.de, m.texte])
    if (e.jeu === 'coffre') return e.config.blocs.map((b) => b.texte)
    if (e.jeu === 'puzzle') return [...e.config.pieces.map((p) => p.libelle), ...e.config.publications.map((p) => p.texte)]
    if (e.jeu === 'loupe') return [e.config.description]
    if (e.jeu === 'cercle') return e.config.personnes.flatMap((p) => [p.nom, p.role])
    return [e.config.titre, ...e.config.lignes.map((l) => l.texte)]
  })
}

/** Comparaison des citations : casse et espaces (dont insécables) ignorées. */
const aplatir = (t: string) => t.toLowerCase().replace(/\s+/gu, ' ')

const missionsDuTheme = (theme: string) => missions.filter((m) => m.theme === theme)

describe('contenu réel', () => {
  it.each(bundle.missions.map((m) => [m.id, m] as const))('%s : aucune marque réelle dans les faux écrans', (_id, m) => {
    const texte = textesDesFauxEcrans(m).join(' ').toLowerCase()
    expect(MARQUES_REELLES.filter((marque) => new RegExp(`\\b${marque}\\b`).test(texte))).toEqual([])
  })

  it.each(bundle.missions.map((m) => [m.id, m] as const))('%s : chaque scénario a son bloc « pourquoi » (sauf message vrai)', (_id, m) => {
    // Sauf une situation fiable (message vrai) : les leviers d’arnaque n’y ont pas de sens.
    for (const e of etapesAChoix(m)) if (!(e.type === 'scenario' && e.fiable)) expect(e.pourquoi?.length ?? 0, e.id).toBeGreaterThanOrEqual(3)
  })

  it.each(bundle.missions.map((m) => [m.id, m] as const))('%s : aucune marque réelle dans les réponses « pourquoi »', (_id, m) => {
    const texte = m.etapes
      .flatMap((e) => (e.type === 'scenario' || e.type === 'lieu' ? (e.pourquoi ?? []).flatMap((p) => [p.truc, p.parade]) : []))
      .join(' ')
      .toLowerCase()
    expect(MARQUES_REELLES.filter((marque) => new RegExp(`\\b${marque}\\b`).test(texte))).toEqual([])
  })

  it.each(bundle.missions.map((m) => [m.id, m] as const))('%s : aucune marque réelle dans les questions et les choix', (_id, m) => {
    const texte = m.etapes
      .flatMap((e) => (e.type === 'scenario' || e.type === 'lieu' ? [e.question, ...e.choix.flatMap((c) => [c.texte, 'reponse' in c ? (c.reponse ?? '') : '', 'reponseSimple' in c ? (c.reponseSimple ?? '') : ''])] : []))
      .join(' ')
      .toLowerCase()
    expect(MARQUES_REELLES.filter((marque) => new RegExp(`\\b${marque}\\b`).test(texte))).toEqual([])
  })

  it.each(bundle.missions.map((m) => [m.id, m] as const))(
    '%s : chaque citation « … » d’un « truc » figure à l’écran (et dans la lecture simplifiée en 6e)',
    (_id, m) => {
      const absentes: string[] = []
      for (const e of etapesAChoix(m)) {
        let normal: string
        let simple: string
        if (e.type === 'lieu') {
          normal = aplatir([e.guide, e.question].join(' '))
          simple = aplatir([e.guideSimple ?? e.guide, e.question].join(' '))
        } else {
          normal = aplatir([...textesEcran(e.ecran), e.question].join(' '))
          simple = aplatir([...textesEcran(e.ecran, true), e.question].join(' '))
        }
        for (const p of e.pourquoi ?? []) {
          for (const [, citation] of p.truc.matchAll(/«\s*([^»]+?)\s*»/g)) {
            const c = aplatir(citation!)
            if (!normal.includes(c)) absentes.push(`${e.id}.${p.levier} : « ${citation} » absent de l’écran`)
            else if (m.tranches.includes('6e') && !simple.includes(c)) {
              absentes.push(`${e.id}.${p.levier} : « ${citation} » absent de la lecture simplifiée`)
            }
          }
        }
      }
      expect(absentes).toEqual([])
    },
  )

  const scenariosDe = (m: Mission) => m.etapes.filter((e) => e.type === 'scenario')

  // Sauf le choix « aide » (le téléphone est posé) et le geste « bloquer » (le contact ne peut plus écrire).
  it.each(bundle.missions.map((m) => [m.id, m] as const))('%s : chaque choix « bon » ou « risqué » a une réaction du contact', (_id, m) => {
    const sansReaction = scenariosDe(m).flatMap((e) =>
      e.choix.filter((c) => c.qualite !== 'aide' && c.geste !== 'bloquer' && !c.reaction).map((c) => `${e.id}.${c.id}`),
    )
    expect(sansReaction).toEqual([])
  })

  // Seuls les textes que le téléphone surligne (`textesLus`, rendus par `TexteRiche`) : ni nom d’appli, ni aperçu, ni URL entière.
  it.each(bundle.missions.map((m) => [m.id, m] as const))('%s : chaque passage d’indice figure mot pour mot dans un texte surligné, en lecture normale et simplifiée', (_id, m) => {
    const lecture = (simple: boolean) => (texte: string, texteSimple?: string) => (simple && texteSimple ? texteSimple : texte)
    const absents = scenariosDe(m).flatMap((e) =>
      e.indices.flatMap((i) =>
        [false, true]
          .filter((simple) => !textesLus(e.ecran, lecture(simple)).some((t) => t.includes(i.passage)))
          .map((simple) => `${e.id}.${i.id} : « ${i.passage} » absent${simple ? ' de la lecture simplifiée' : ''}`),
      ),
    )
    expect(absents).toEqual([])
  })

  it.each(bundle.missions.map((m) => [m.id, m] as const))('%s : plus de bouton simulé « [Libellé] » dans le texte des écrans', (_id, m) => {
    const simules = scenariosDe(m).flatMap((e) =>
      [...textesEcran(e.ecran), ...textesEcran(e.ecran, true)]
        // Exception : la description d’une image dans une discussion (« [Capture d’écran : …] », « [QR code] »).
        .flatMap((t) => (e.ecran.app === 'chat' ? t.replace(/\[(?:Capture|QR code)[^\]]*\]/g, '') : t).match(/\[[A-ZÉ][^\]]{0,30}\]/g) ?? [])
        .map((b) => `${e.id} : ${b}`),
    )
    expect(simules).toEqual([])
  })

  it('le choix risqué n’est pas le plus long dans plus d’un tiers des scénarios', () => {
    const scenarios = classiques.flatMap((m) => m.etapes.filter((e) => e.type === 'scenario'))
    const plusLong = scenarios.filter((s) => {
      const risque = s.choix.find((c) => c.qualite === 'risque')
      if (!risque) return false
      const n = mots(risque.texte).length
      return s.choix.every((c) => c === risque || mots(c.texte).length < n)
    })
    expect(plusLong.length, plusLong.map((s) => s.id).join(', ')).toBeLessThanOrEqual(Math.floor(scenarios.length / 3))
  })

  it('leviers.yaml : phrases de 20 mots maximum', () => {
    const textes = [
      ...Object.values(bundle.leviers.leviers).flatMap((l) => [l.libelle, l.parade]),
      bundle.leviers.autre.libelle,
      bundle.leviers.autre.truc,
      bundle.leviers.autre.parade,
      bundle.leviers.autreSensible.truc,
      bundle.leviers.autreSensible.parade,
    ]
    expect(textes.flatMap(phrases).filter((p) => mots(p).length > 20)).toEqual([])
  })

  it.each(bundle.missions.map((m) => [m.id, m] as const))('%s : numéros de téléphone fictifs (ARCEP)', (_id, m) => {
    const numeros = textesDesFauxEcrans(m).flatMap((t) => t.match(NUMERO) ?? [])
    expect(numeros.filter((n) => !NUMERO_FICTIF.test(n))).toEqual([])
  })

  it.each(bundle.missions.map((m) => [m.id, m] as const))('%s : une espace après chaque point', (_id, m) => {
    const texte = JSON.stringify(m)
    expect(texte.match(/\p{Ll}{2}\.\p{Lu}\p{Ll}/gu) ?? []).toEqual([])
  })

  it.each(bundle.missions.filter((m) => m.tranches.includes('6e')).map((m) => [m.id, m] as const))(
    '%s (6e) : pas de phrase de plus de 20 mots sans version simplifiée',
    (_id, m) => {
      const tropLongues = textesSansVersionSimple(m).flatMap(([ou, t]) =>
        phrases(t)
          .filter((p) => mots(p).length > 20)
          .map((p) => `${ou} (${mots(p).length} mots) : ${p}`),
      )
      expect(tropLongues).toEqual([])
    },
  )

  // Les situations fiables (messages vrais) s’ajoutent aux 3 ou 4 situations à déjouer.
  it.each(classiques.map((m) => [m.id, m] as const))('%s : 3 ou 4 scénarios à déjouer et 1 mini-jeu', (_id, m) => {
    const scenarios = m.etapes.filter((e) => e.type === 'scenario' && !e.fiable)
    expect(scenarios.length).toBeGreaterThanOrEqual(3)
    expect(scenarios.length).toBeLessThanOrEqual(4)
    expect(m.etapes.filter((e) => e.type === 'minijeu')).toHaveLength(1)
    expect(scenarios.filter((s) => s.type === 'scenario' && s.recuperation).length).toBeGreaterThanOrEqual(2)
  })

  it.each(missions.filter((m) => m.tranches.includes('6e')).map((m) => [m.id, m] as const))(
    '%s (6e) : textes simplifiés présents',
    (_id, m) => {
      for (const e of m.etapes) {
        if (e.type !== 'scenario') continue
        expect(e.aRetenirSimple, `${e.id}.aRetenirSimple`).toBeTruthy()
        e.ecran.messages.forEach((msg, i) => expect(msg.texteSimple, `${e.id}.messages.${i}`).toBeTruthy())
        e.choix
          .filter((c) => c.qualite === 'risque')
          .forEach((c) => expect(c.consequenceSimple, `${e.id}.${c.id}`).toBeTruthy())
      }
    },
  )

  it.each(TRANCHES)('phishing : au moins une mission pour la tranche %s', (t) => {
    expect(missionsDuTheme('phishing').some((m) => m.tranches.includes(t))).toBe(true)
  })

  it.each(TRANCHES)('jeux et achats : au moins une mission pour la tranche %s', (t) => {
    expect(missionsDuTheme('jeux-achats').some((m) => m.tranches.includes(t))).toBe(true)
  })

  describe('situations fiables (messages vrais)', () => {
    const SANS_FIABLE = ['harcelement', 'rencontres']
    // Missions classiques 6e et 5e – 3e hors thèmes sensibles, 2 situations sur 5 (40 %) :
    // docs/superpowers/specs/2026-10-30-messages-legitimes-40-design.md.
    const ciblees = classiques.filter((m) => !m.tranches.includes('lycee') && !SANS_FIABLE.includes(m.theme ?? ''))
    const fiables = (m: Mission) => m.etapes.filter((e): e is Scenario => e.type === 'scenario' && e.fiable)

    it.each(ciblees.map((m) => [m.id, m] as const))('%s : exactement deux situations fiables sur cinq, jamais en premier', (_id, m) => {
      const scenarios = m.etapes.filter((e): e is Scenario => e.type === 'scenario')
      expect(scenarios).toHaveLength(5)
      expect(fiables(m)).toHaveLength(2)
      expect(scenarios[0]!.fiable).toBe(false)
    })

    it('aucune situation fiable dans les thèmes sensibles', () => {
      expect(missions.filter((m) => SANS_FIABLE.includes(m.theme ?? '')).flatMap(fiables).map((e) => e.id)).toEqual([])
    })

    it.each(bundle.missions.flatMap(fiables).map((e) => [e.id, e] as const))(
      '%s : un choix risqué (en faire trop, passer à côté), et aucun bon choix qui paie ou se connecte',
      (_id, e) => {
        expect(e.choix.some((c) => c.qualite === 'risque')).toBe(true)
        expect(e.choix.filter((c) => c.qualite !== 'risque' && (c.geste === 'payer' || c.geste === 'se-connecter'))).toEqual([])
      },
    )
  })

  it.each(TRANCHES)('rappel : exactement une mission rappel pour la tranche %s', (t) => {
    expect(bundle.missions.filter((m) => m.type === 'rappel' && m.tranches.includes(t))).toHaveLength(1)
  })

  it.each(['harcelement', 'rencontres'].flatMap((theme) => TRANCHES.map((t) => [theme, t] as const)))(
    '%s (thème sensible) : au moins une mission pour la tranche %s',
    (theme, t) => {
      expect(missionsDuTheme(theme).some((m) => m.tranches.includes(t))).toBe(true)
    },
  )

  const MINIJEU_DU_THEME = { comptes: 'motdepasse', 'vie-privee': 'confidentialite', desinformation: 'verification', appareils: 'permissions' } as const

  it.each(Object.keys(MINIJEU_DU_THEME).flatMap((theme) => TRANCHES.map((t) => [theme, t] as const)))(
    '%s : au moins une mission pour la tranche %s',
    (theme, t) => {
      expect(missionsDuTheme(theme).some((m) => m.tranches.includes(t))).toBe(true)
    },
  )

  it.each(Object.entries(MINIJEU_DU_THEME))('%s : chaque mission classique utilise le mini-jeu « %s »', (theme, jeu) => {
    for (const m of missionsDuTheme(theme).filter((x) => x.format === 'classique')) {
      const minijeu = m.etapes.find((e) => e.type === 'minijeu')
      expect(minijeu?.type === 'minijeu' ? minijeu.jeu : null, m.id).toBe(jeu)
    }
  })

  it.each(Object.keys(MINIJEU_DU_THEME))('%s : bon et risque ne sont pas le choix le plus long dans plus d’un tiers des scénarios', (theme) => {
    const scenarios = missionsDuTheme(theme).flatMap((m) => m.etapes.filter((e) => e.type === 'scenario'))
    for (const qualite of ['bon', 'risque'] as const) {
      const plusLong = scenarios.filter((s) => {
        const cible = s.choix.find((c) => c.qualite === qualite)
        if (!cible) return false
        const n = mots(cible.texte).length
        return s.choix.every((c) => c === cible || mots(c.texte).length < n)
      })
      expect(plusLong.length, `${qualite} : ${plusLong.map((s) => s.id).join(', ')}`).toBeLessThanOrEqual(Math.floor(scenarios.length / 3))
    }
  })

  it.each(missionsDuTheme('comptes').filter((m) => m.format === 'classique').map((m) => [m.id, m] as const))(
    '%s : l’objectif du mot de passe est atteignable avec une phrase de passe de 3 mots ou plus',
    (_id, m) => {
      const e = m.etapes.find((x) => x.type === 'minijeu' && x.jeu === 'motdepasse')
      if (e?.type !== 'minijeu' || e.jeu !== 'motdepasse') throw new Error('mini-jeu motdepasse absent')
      const { niveau } = evaluerRobustesse('tortue-rouge-sous-nuage', e.config.interdits)
      expect(atteint(niveau, e.config.objectif), niveau).toBe(true)
    },
  )

  it.each(
    missions.flatMap((m) => m.etapes.flatMap((e) => (e.type === 'minijeu' && e.jeu === 'coffre' ? [[`${m.id}.${e.id}`, e.config] as const] : []))),
  )('%s : le coffre peut tenir avec 3 blocs non personnels', (_id, config) => {
    const mots = config.blocs.filter((b) => !b.perso && /^\p{L}{4,}$/u.test(b.texte)).slice(0, 3)
    expect(mots).toHaveLength(3)
    const { niveau } = evaluerRobustesse(mots.map((b) => b.texte).join('-'), config.blocs.filter((b) => b.perso).map((b) => b.texte))
    expect(atteint(niveau, config.objectif), niveau).toBe(true)
  })

  // Le cercle de confiance attend une mission sensible relue avant d’être utilisé.
  it.each(['telephone', 'chasse', 'swipe', 'rush', 'coffre', 'videur', 'puzzle', 'loupe'])('le jeu « %s » est utilisé dans au moins une mission', (jeu) => {
    expect(missions.some((m) => m.etapes.some((e) => e.type === 'minijeu' && e.jeu === jeu))).toBe(true)
  })

  // En 6e et 5e – 3e, le bouton d’un lieu affiche l’action courte : moins de lecture avant de jouer.
  it.each(parcours.filter((m) => !m.tranches.includes('lycee')).map((m) => [m.id, m] as const))(
    '%s : chaque choix de lieu a un libellé court de 8 mots au plus',
    (_id, m) => {
      const fautifs = m.etapes.flatMap((e) =>
        e.type === 'lieu' ? e.choix.filter((c) => !c.court || mots(c.court).length > 8).map((c) => `${e.id}.${c.id}`) : [],
      )
      expect(fautifs).toEqual([])
    },
  )

  const THEMES_PARCOURS = ['phishing', 'jeux-achats', 'comptes', 'vie-privee', 'desinformation', 'appareils']

  it.each(THEMES_PARCOURS)('%s : un parcours de l’île pour les 6e', (theme) => {
    expect(parcours.filter((m) => m.theme === theme && m.tranches.includes('6e'))).toHaveLength(1)
  })

  it.each(parcours.map((m) => [m.id, m] as const))('%s : 5 lieux par route, 2 récupérations ou plus, durée de la tranche', (_id, m) => {
    const lieux = m.etapes.filter((e) => e.type === 'lieu')
    for (const route of routesDe(m.etapes)) {
      const deLaRoute = lieux.filter((l) => route.includes(l.id))
      expect(deLaRoute, `route ${route.join(' > ')}`).toHaveLength(5)
      expect(new Set(deLaRoute.map((l) => l.decor)).size, 'un décor différent par lieu sur chaque route').toBe(deLaRoute.length)
    }
    expect(lieux.filter((l) => l.recuperation).length).toBeGreaterThanOrEqual(2)
    expect(m.duree).toBe(m.tranches.includes('6e') ? 15 : m.tranches.includes('lycee') ? 25 : 20)
  })

  it.each(THEMES_PARCOURS)('%s : un parcours de l’île pour les 5e – 3e', (theme) => {
    expect(parcours.filter((m) => m.theme === theme && m.tranches.includes('5e-3e'))).toHaveLength(1)
  })

  describe('parcours 5e – 3e : trois routes, dont une route de réparation', () => {
    const college = parcours.filter((m) => m.tranches.includes('5e-3e')).map((m) => [m.id, m] as const)
    if (!college.length) it.skip('aucun parcours 5e – 3e pour l’instant', () => {})
    const lieuxPropres = (m: Mission, route: string[]) =>
      routesDe(m.etapes).filter((r) => r !== route).length ? route.filter((id) => routesDe(m.etapes).some((r) => r !== route && !r.includes(id))) : []

    const lieuxDeLaReparation = (m: Mission) => {
      const route = routesDe(m.etapes)[2] ?? []
      return m.etapes.flatMap((e) => (e.type === 'lieu' && route.includes(e.id) ? [e] : []))
    }

    it.each(college)('%s : une bifurcation, trois routes, un choix de réparation', (_id, m) => {
      const fourches = m.etapes.filter((e) => bifurcation(m.etapes, e.id))
      expect(fourches).toHaveLength(1)
      expect(routesDe(m.etapes)).toHaveLength(3)
      expect(choixReparation(m.etapes, fourches[0]!.id)).not.toBeNull()
    })

    it.each(college)('%s : deux récupérations ou plus sur la route de réparation, aucune formule culpabilisante', (_id, m) => {
      const lieux = lieuxDeLaReparation(m)
      expect(lieux.filter((e) => e.recuperation).length).toBeGreaterThanOrEqual(2)
      const trouves = lieux.flatMap((e) =>
        [e.guide, e.guideSimple ?? '', ...e.choix.flatMap((c) => [c.texte, c.reaction, c.reactionSimple ?? '']), e.aRetenir, e.aRetenirSimple ?? '']
          .flatMap((t) => culpabilisant(t).map((re) => `${e.id} : ${re} dans « ${t} »`)),
      )
      expect(trouves).toEqual([])
    })

    it.each(college)('%s : au moins un lieu avec récupération sur chaque route', (_id, m) => {
      for (const route of routesDe(m.etapes)) {
        const recup = m.etapes.filter((e) => e.type === 'lieu' && route.includes(e.id) && e.recuperation)
        expect(recup.length, `route ${route.join(' > ')}`).toBeGreaterThanOrEqual(1)
      }
    })

    it.each(college)('%s : aucun texte de route ne compare les routes', (_id, m) => {
      const COMPARE = /meilleur|aurais dû|l’autre (route|chemin)/i
      const trouves = routesDe(m.etapes).flatMap((route) =>
        m.etapes.flatMap((e) => {
          if (e.type !== 'lieu' || !lieuxPropres(m, route).includes(e.id)) return []
          return [e.guide, e.guideSimple ?? '', ...e.choix.flatMap((c) => [c.texte, c.reaction, c.reactionSimple ?? '']), e.aRetenir, e.aRetenirSimple ?? '']
            .filter((t) => COMPARE.test(t.replace(/'/g, '’')))
            .map((t) => `${e.id} : « ${t} »`)
        }),
      )
      expect(trouves).toEqual([])
    })

    it.each(college)('%s : étiquettes de route courtes sur la bifurcation, titre « L’île … : … »', (_id, m) => {
      const fourche = choixDeBifurcation(m.etapes)
      expect(fourche).not.toBeNull()
      const etiquettes = [fourche!.bon, fourche!.aide, fourche!.reparation ?? '']
      for (const e of etiquettes) {
        expect(e).toMatch(/^[a-zéèêàâîôûç’j]/)
        expect(e).not.toMatch(/[.!?]$/)
        expect(e.split(' ').length).toBeLessThanOrEqual(8)
      }
      expect(new Set(etiquettes).size).toBe(3)
      expect(m.titre).toMatch(/^L’île (aux|des) [^:]+ : \S/)
    })

    it.each(college)('%s : le choix « bon » de la bifurcation ne commence pas par « Je demande »', (_id, m) => {
      const e = m.etapes.find((x) => bifurcation(m.etapes, x.id))
      const bon = e?.type === 'lieu' ? e.choix.find((c) => c.qualite === 'bon') : undefined
      expect(bon?.texte.startsWith('Je demande'), e?.id).toBe(false)
    })
  })


  it('les 6 îles ont un parcours lycée', () => {
    for (const theme of THEMES_PARCOURS) {
      expect(parcours.filter((m) => m.theme === theme && m.tranches.includes('lycee')), theme).toHaveLength(1)
    }
  })

  describe('parcours lycée : trois routes', () => {
    const lycee = parcours.filter((m) => m.tranches.includes('lycee')).map((m) => [m.id, m] as const)
    if (!lycee.length) it.skip('aucun parcours lycée pour l’instant', () => {})
    const lieuxPropres = (m: Mission, route: string[]) =>
      routesDe(m.etapes).length > 1 ? route.filter((id) => routesDe(m.etapes).some((r) => r !== route && !r.includes(id))) : []
    const lieuxDe = (m: Mission) => m.etapes.filter((e) => e.type === 'lieu')
    // Ordre des routes : « bon », « aide », puis la réparation.
    const routeReparation = (m: Mission) => routesDe(m.etapes)[2] ?? []
    const SEUIL_RECUP = (i: number) => (i === 2 ? 2 : 1)
    const textesDuLieu = (e: Extract<Mission['etapes'][number], { type: 'lieu' }>) => [
      e.guide,
      e.guideSimple ?? '',
      ...e.choix.flatMap((c) => [c.texte, c.reaction, c.reactionSimple ?? '']),
      e.aRetenir,
      e.aRetenirSimple ?? '',
    ]

    it.each(lycee)('%s : une bifurcation, trois routes, un choix de réparation', (_id, m) => {
      const fourches = m.etapes.filter((e) => bifurcation(m.etapes, e.id))
      expect(fourches).toHaveLength(1)
      expect(routesDe(m.etapes)).toHaveLength(3)
      expect(choixReparation(m.etapes, fourches[0]!.id)).not.toBeNull()
    })

    it.each(lycee)('%s : le mini-jeu « tri » est présent sur chacune des 3 routes', (_id, m) => {
      const tris = m.etapes.filter((e) => e.type === 'minijeu' && e.jeu === 'tri').map((e) => e.id)
      for (const route of routesDe(m.etapes)) {
        expect(route.some((id) => tris.includes(id)), `route ${route.join(' > ')}`).toBe(true)
      }
    })

    it.each(lycee)('%s : récupération sur chaque route, deux ou plus sur la route de réparation', (_id, m) => {
      const recup = (route: string[]) => lieuxDe(m).filter((e) => route.includes(e.id) && e.recuperation).length
      for (const [i, route] of routesDe(m.etapes).entries()) {
        expect(recup(route), `route ${route.join(' > ')}`).toBeGreaterThanOrEqual(SEUIL_RECUP(i))
      }
    })

    it.each(lycee)('%s : aucun texte de route ne compare les routes', (_id, m) => {
      const COMPARE = /meilleur|aurais dû|l’autre (route|chemin)/i
      const trouves = routesDe(m.etapes).flatMap((route) =>
        lieuxDe(m).flatMap((e) => {
          if (!lieuxPropres(m, route).includes(e.id)) return []
          return textesDuLieu(e)
            .filter((t) => COMPARE.test(t.replace(/'/g, '’')))
            .map((t) => `${e.id} : « ${t} »`)
        }),
      )
      expect(trouves).toEqual([])
    })

    it.each(lycee)('%s : aucune formule culpabilisante sur les lieux de la route de réparation', (_id, m) => {
      const route = routeReparation(m)
      const trouves = lieuxDe(m)
        .filter((e) => route.includes(e.id))
        .flatMap((e) => textesDuLieu(e).flatMap((t) => culpabilisant(t).map((re) => `${e.id} : ${re} dans « ${t} »`)))
      expect(trouves).toEqual([])
    })

    it.each(lycee)('%s : étiquettes de route courtes sur les 3 choix de bifurcation, titre « L’île … : … »', (_id, m) => {
      const fourche = choixDeBifurcation(m.etapes)
      expect(fourche).not.toBeNull()
      const etiquettes = [fourche!.bon, fourche!.aide, fourche!.reparation ?? '']
      for (const e of etiquettes) {
        expect(e).toMatch(/^[a-zéèêàâîôûç’j]/)
        expect(e).not.toMatch(/[.!?]$/)
        expect(e.split(' ').length).toBeLessThanOrEqual(8)
      }
      expect(new Set(etiquettes).size).toBe(3)
      expect(m.titre).toMatch(/^L’île (aux|des) [^:]+ : \S/)
    })

    it.each(lycee)('%s : le choix « bon » de la bifurcation ne commence pas par « Je demande »', (_id, m) => {
      const e = m.etapes.find((x) => bifurcation(m.etapes, x.id))
      const bon = e?.type === 'lieu' ? e.choix.find((c) => c.qualite === 'bon') : undefined
      expect(bon?.texte.startsWith('Je demande'), e?.id).toBe(false)
    })

    it.each(lycee)('%s : aucun choix « aide » ne contient « un adulte », aucun lieu au décor « classe »', (_id, m) => {
      for (const e of lieuxDe(m)) {
        for (const c of e.choix.filter((x) => x.qualite === 'aide')) expect(/\bun adulte\b/i.test(c.texte), `${e.id}.${c.id}`).toBe(false)
        expect(e.decor, e.id).not.toBe('classe')
      }
    })

    it.each(lycee)('%s : dispositifs nommés dans leur périmètre, ni remboursement garanti ni pourcentage', (_id, m) => {
      const textes = m.etapes.flatMap((e): string[] => {
        if (e.type === 'lieu') return textesDuLieu(e)
        if (e.type === 'minijeu' && e.jeu === 'tri') return [e.config.consigne, ...e.config.cartes.flatMap((c) => [c.texte, c.explication])]
        return []
      })
      for (const t of textes) {
        const n = normaliser(t)
        if (/pharos/i.test(n)) expect(n, t).not.toMatch(/injure|diffamation/i)
        expect(n, t).not.toMatch(/rembours\w*\s+garanti/i)
        expect(n, t).not.toMatch(/\d+\s?%/)
      }
    })

    it.each(lycee)('%s : relu (vie-privee et appareils relus par l’équipe le 2026-10-28), aucun brouillon', (_id, m) => {
      if (m.theme === 'vie-privee' || m.theme === 'appareils') expect(m.relecture?.statut).toBe('relue-interne')
      else if (m.relecture) expect(m.relecture.statut).not.toBe('a-relire')
    })
  })

  it.each(parcours.filter((m) => m.tranches.includes('6e')).map((m) => [m.id, m] as const))(
    '%s (6e) : récit, réactions risquées et « À retenir » simplifiés',
    (_id, m) => {
      for (const e of m.etapes) {
        if (e.type !== 'lieu') continue
        expect(e.guideSimple, `${e.id}.guideSimple`).toBeTruthy()
        expect(e.aRetenirSimple, `${e.id}.aRetenirSimple`).toBeTruthy()
        e.choix.filter((c) => c.qualite === 'risque').forEach((c) => expect(c.reactionSimple, `${e.id}.${c.id}`).toBeTruthy())
      }
    },
  )

  it.each(parcours.map((m) => [m.id, m] as const))('%s : le choix « aide » commence par « Je demande de l’aide »', (_id, m) => {
    for (const e of m.etapes) {
      if (e.type !== 'lieu') continue
      const aide = e.choix.find((c) => c.qualite === 'aide')
      expect(aide?.texte.startsWith('Je demande de l’aide'), e.id).toBe(true)
    }
  })

  it('parcours : bon et risque ne sont pas le choix le plus long dans plus d’un tiers des lieux', () => {
    const lieux = parcours.flatMap((m) => m.etapes.filter((e) => e.type === 'lieu'))
    for (const qualite of ['bon', 'risque'] as const) {
      const plusLong = lieux.filter((l) => {
        const cible = l.choix.find((c) => c.qualite === qualite)
        if (!cible) return false
        const n = mots(cible.texte).length
        return l.choix.every((c) => c === cible || mots(c.texte).length < n)
      })
      expect(plusLong.length, `${qualite} : ${plusLong.map((l) => l.id).join(', ')}`).toBeLessThanOrEqual(Math.floor(lieux.length / 3))
    }
  })

  it('les rappels sont courts et contiennent un fil d’au moins 4 notifications', () => {
    const rappels = bundle.missions.filter((m) => m.type === 'rappel')
    expect(rappels.length).toBeGreaterThan(0)
    for (const r of rappels) {
      expect(r.duree, r.id).toBeLessThanOrEqual(8)
      const fil = r.etapes.find((e) => e.type === 'fil')
      expect(fil?.type === 'fil' ? fil.notifications.length : 0, r.id).toBeGreaterThanOrEqual(4)
    }
  })

  describe('thèmes sensibles : règles éditoriales', () => {
    const SENSIBLES = ['harcelement', 'rencontres'] as const
    const missionsSensibles = missions.filter((m) => m.theme && (SENSIBLES as readonly string[]).includes(m.theme))
    const EXPLICITE = [/\bnue?s?\b/i, /\bnudes?\b/i, /\bsexe\b/i, /\bsext/i, /\bsexy\b/i, /\bsexuel/i, /\bintime/i, /\bseins?\b/i, /\bporno/i]
    const explicite = (t: string) => EXPLICITE.filter((re) => re.test(normaliser(t)))

    it('règles : formules culpabilisantes détectées, formules bienveillantes épargnées', () => {
      for (const t of ['Tu aurais dû réfléchir', "Tu n'aurais pas dû", 'tu aurais du faire attention', 'Tu es naïf', 'Tu es naif', 'naïve', 'C’est ta faute', 'Bien fait pour toi', 'Tu l’as cherché', 'Quel idiot', 'Tu es bête', 'Tu n’aurais jamais dû', 'C’est à cause de toi', 'Tu aurais pu le voir', 'Si tu n’avais pas répondu', 'Tu aurais dû', 'C’est ta faute']) {
        expect(culpabilisant(t), t).not.toEqual([])
      }
      for (const t of ['Tu as bien fait d’en parler', 'Ce n’est pas ta faute', "Ce n'était jamais de ta faute", 'Ce n’est pas à toi la faute', 'Tu aurais du temps pour en parler', 'Un adulte te croira', 'Ce n’est vraiment pas ta faute', 'Ce n’est pas du tout ta faute', 'Ce n’était vraiment pas de ta faute', 'Ce n’est du tout pas ta faute', 'Ce n’est pas ta faute du tout', 'Ce n’est pas ta faute']) {
        expect(culpabilisant(t), t).toEqual([])
      }
    })

    it('règles : vocabulaire explicite détecté', () => {
      for (const t of ['une photo nue', 'des nudes', 'un nude', 'le sexto', 'le sexting', 'trop sexy', 'photo intime']) expect(explicite(t), t).not.toEqual([])
      expect(explicite('Une photo de classe')).toEqual([])
    })

    const scenariosDe = (m: Mission) => m.etapes.filter((e) => e.type === 'scenario')

    it('harcèlement : un scénario de chaque rôle (victime, témoin, auteur) par mission', () => {
      const manques = missionsDuTheme('harcelement').flatMap((m) => {
        const roles = new Set(scenariosDe(m).map((s) => s.role))
        return (['victime', 'temoin', 'auteur'] as const).filter((r) => !roles.has(r)).map((r) => `${m.id} : rôle ${r} absent`)
      })
      expect(manques).toEqual([])
    })

    it('rencontres : rôles victime ou témoin uniquement', () => {
      const intrus = missionsDuTheme('rencontres').flatMap((m) =>
        scenariosDe(m).filter((s) => s.role !== 'victime' && s.role !== 'temoin').map((s) => `${m.id}.${s.id} : rôle ${s.role}`),
      )
      expect(intrus).toEqual([])
    })

    it('chaque scénario sensible avec un choix risqué a une récupération', () => {
      const sans = missionsSensibles.flatMap((m) =>
        scenariosDe(m).filter((s) => s.choix.some((c) => c.qualite === 'risque') && !s.recuperation).map((s) => `${m.id}.${s.id}`),
      )
      expect(sans).toEqual([])
    })

    it('aucune formule culpabilisante dans les textes de retour', () => {
      const trouvees = missionsSensibles.flatMap((m) =>
        m.etapes.flatMap((e): string[] => {
          if (e.type === 'fil') return []
          if (e.type === 'minijeu') {
            const explications =
              e.jeu === 'tri' ? e.config.cartes.map((c) => c.explication) : e.jeu === 'repere' ? e.config.lignes.map((l) => l.explication ?? '') : []
            return explications.flatMap((t) => culpabilisant(t).map((re) => `${m.id}.${e.id} : ${re} dans « ${t} »`))
          }
          const textes: string[] =
            e.type === 'scenario'
              ? [
                  // Réactions du contact comprises : même l’agresseur ne fait jamais porter la faute à l’élève.
                  ...e.choix.flatMap((c) => [c.consequence, c.consequenceSimple ?? '', c.reaction ?? '', c.reactionSimple ?? '']),
                  ...e.indices.map((i) => i.libelle),
                  e.explicationIndices,
                  e.aRetenir,
                  e.aRetenirSimple ?? '',
                ]
              : [...e.choix.flatMap((c) => [c.reaction, c.reactionSimple ?? '']), e.aRetenir, e.aRetenirSimple ?? '']
          textes.push(...(e.pourquoi ?? []).flatMap((p) => [p.truc, p.parade]))
          return textes.flatMap((t) => culpabilisant(t).map((re) => `${m.id}.${e.id} : ${re} dans « ${t} »`))
        }),
      )
      const debriefs = missionsSensibles.flatMap((m) => culpabilisant(m.debrief.reponses).map((re) => `${m.id}.debrief.reponses : ${re}`))
      expect([...trouvees, ...debriefs]).toEqual([])
    })

    it('aucune formule culpabilisante dans les textes des gestes et des écrans sensibles (src/)', () => {
      const chaines = (v: unknown): string[] =>
        typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(chaines) : v && typeof v === 'object' ? Object.values(v).flatMap(chaines) : []
      const textes = [
        ...chaines({ SOUTENIR, RETIRER_PUBLICATION, CAPTURE_PREUVE, BLOQUER_SIGNALER, DEMANDER_AIDE }),
        ...chaines(TEXTES_SENSIBLES),
        bundle.leviers.autreSensible.truc,
        bundle.leviers.autreSensible.parade,
      ]
      expect(textes.length).toBeGreaterThan(30)
      expect(textes.flatMap((t) => culpabilisant(t).map((re) => `${re} dans « ${t} »`))).toEqual([])
    })

    it('chaque « Si un élève révèle » sensible cite le 3018, le 119 et le 3114', () => {
      const manques = missionsSensibles.flatMap((m) =>
        ['3018', '119', '3114'].filter((n) => !new RegExp(`\\b${n}\\b`).test(m.fiche.siRevelation ?? '')).map((n) => `${m.id} : ${n} absent`),
      )
      expect(manques).toEqual([])
    })

    it('les prénoms des personnes visées ne sont jamais repris pour un auteur ou un inconnu', () => {
      // Personnes visées, ou amis à aider, dans au moins une mission sensible.
      const VISES = ['Inès', 'Théo', 'Noah', 'Lucas', 'Yanis', 'Léna', 'Clara', 'Maya', 'Nora']
      // Auteurs des moqueries, du raid, du chantage ou de la manipulation, et inconnus, mission par mission.
      const AUTEURS: Record<string, string[]> = {
        'h-6e-surnom': ['Malo', 'Kylian', 'Lisa'],
        'h-college-faux-compte': ['Kenzo', 'Anaïs'],
        'h-lycee-rumeur': ['Axel'],
        'r-6e-ami-du-jeu': ['Kiro_77', 'Max'],
        'r-college-chantage': ['jade.14', 'k4rma_x', 'zed_lv'],
        'r-lycee-webcam': ['Sam'],
      }
      const problemes = missionsSensibles.flatMap((m) => {
        const auteurs = AUTEURS[m.id] ?? []
        const texte = normaliser(JSON.stringify(m))
        // Qui parle dans un groupe (« Prénom : … », message ou réaction) ou signe un commentaire, hors titulaire du compte
        // affiché, est un auteur ou un témoin.
        const orateurs = scenariosDe(m).flatMap((s) =>
          [
            ...[...s.ecran.messages.filter((x) => x.de === 'contact').map((x) => x.texte), ...s.choix.map((c) => c.reaction ?? '')].flatMap((t) =>
              [...t.matchAll(/(?:^|· )(\p{Lu}[\p{L}_.\d]*) :/gu)].map((r) => r[1]!),
            ),
            ...(s.ecran.app === 'social' ? (s.ecran.commentaires ?? []).map((c) => c.de) : []),
          ].filter((o) => o !== s.ecran.contact),
        )
        return [
          ...(m.id in AUTEURS ? [] : [`${m.id} : auteurs non déclarés dans ce test`]),
          ...auteurs.filter((a) => !texte.includes(a)).map((a) => `${m.id} : ${a} introuvable`),
          ...[...auteurs, ...orateurs]
            .filter((a) => VISES.some((v) => a.toLowerCase().includes(v.toLowerCase())))
            .map((a) => `${m.id} : ${a} reprend le prénom d’une personne visée`),
        ]
      })
      expect(problemes).toEqual([])
    })

    it('chaque fiche sensible précise que les prénoms sont fictifs', () => {
      expect(missionsSensibles.filter((m) => !m.fiche.deroulement.includes('Les prénoms sont fictifs.')).map((m) => m.id)).toEqual([])
    })

    it('chaque mission sensible cite le 3018 dans un « À retenir »', () => {
      const sans = missionsSensibles
        .filter((m) => !m.etapes.some((e) => (e.type === 'scenario' || e.type === 'lieu') && e.aRetenir.includes('3018')))
        .map((m) => m.id)
      expect(sans).toEqual([])
    })

    it('rencontres : « ce n’est pas ta faute » ; en cas de chantage, « ne paie pas » et « n’envoie rien de plus »', () => {
      const problemes = missionsDuTheme('rencontres').flatMap((m) => {
        const eleve = { ...m, fiche: undefined, debrief: undefined }
        const texte = aplatir(normaliser(JSON.stringify(eleve)))
        const p: string[] = []
        if (!texte.includes('ce n’est pas ta faute')) p.push(`${m.id} : « ce n’est pas ta faute » absent`)
        if (/chantage|paie/.test(texte)) {
          if (!texte.includes('ne paie pas')) p.push(`${m.id} : « ne paie pas » absent`)
          if (!texte.includes('n’envoie rien de plus')) p.push(`${m.id} : « n’envoie rien de plus » absent`)
        }
        return p
      })
      expect(problemes).toEqual([])
    })

    it('aucun vocabulaire explicite dans les faux écrans et les réactions du contact', () => {
      const trouves = missionsSensibles.flatMap((m) =>
        scenariosDe(m).flatMap((s) =>
          [...textesEcran(s.ecran), ...textesEcran(s.ecran, true), ...s.choix.flatMap((c) => [c.reaction ?? '', c.reactionSimple ?? ''])]
            .flatMap((t) => explicite(t).map((re) => `${m.id}.${s.id} : ${re} dans « ${t} »`)),
        ),
      )
      expect(trouves).toEqual([])
    })

    it('les missions de harcèlement sont des missions phares', () => {
      expect(missionsDuTheme('harcelement').filter((m) => !m.competences.phare).map((m) => m.id)).toEqual([])
    })
  })
})

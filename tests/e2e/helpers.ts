import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

export async function commencer(page: Page, tranche: '6e' | '5e – 3e' | 'Lycée', mode: 'Solo' | 'Binôme' | 'Classe entière') {
  await page.goto('/')
  await page.getByRole('radio', { name: tranche, exact: true }).check()
  await page.getByRole('radio', { name: new RegExp(mode) }).check()
  await page.getByRole('button', { name: /C.est parti|Continuer/ }).click()
  await expect(page.getByRole('heading', { name: 'Choisis une île' })).toBeVisible()
}

/** Si l’écran « Choisis ton personnage » est affiché (premier parcours), choisit le premier personnage. */
export async function choisirPersonnageSiDemande(page: Page) {
  // Juste après goto, la page n’est peut-être pas encore rendue : on attend l’écran de départ ou un lieu.
  await expect(page.getByRole('heading', { name: 'Avant de partir' }).or(page.locator('article.lieu')).first()).toBeVisible()
  await personnageSiAffiche(page)
}

/** Choisit le premier personnage si l’écran de départ est affiché à cet instant, sans attendre. */
async function personnageSiAffiche(page: Page) {
  const partir = page.getByRole('button', { name: 'C’est parti !' })
  if (!(await partir.isVisible())) return
  await page.locator('input[name="personnage"]').first().check()
  await partir.click()
}

/** Un scénario démarre sur l’écran verrouillé : toucher la notification ouvre l’appli et ses choix. */
export async function ouvrirNotification(page: Page) {
  await page.locator('[data-notification]').click()
}

/** Joue la mission affichée jusqu'à la fin en choisissant toujours « demander de l'aide ». */
export async function jouerMission(page: Page) {
  const fin = page.getByRole('heading', { name: 'Mission terminée !' })
  for (let i = 0; i < 300; i++) {
    if (await fin.isVisible()) return
    await personnageSiAffiche(page)
    const suivant = page.getByRole('button', {
      name: /^(Suivant|Terminer le mini-jeu|Appli suivante|Message suivant|Client suivant|Publication suivante|Voir le bilan)$/,
    })
    // Jeux ludiques : un geste sûr à chaque fois (montrer à un adulte, garder pour soi…), ou le premier bouton.
    const montrer = page.getByRole('button', { name: 'Montrer à un adulte' })
    const swipe = page.locator('.swipe .jeu-duo button').first()
    const courrier = page.locator('.courrier .geste:not([disabled])').nth(1)
    const reparer = page.getByRole('button', { name: /^Réparer :/ })
    const badge = page.locator('.demande .choix button').first()
    const garder = page.getByRole('button', { name: 'Garder pour moi' })
    const lancerRobot = page.getByRole('button', { name: 'Lancer le robot' })
    const motsDuCoffre = page.locator('.bloc').filter({ hasText: /^\s*\p{Ll}{4,}\s*$/u })
    const validerClasse = page.getByRole('button', { name: 'Valider le choix de la classe' })
    const aide = page.locator('[data-qualite="aide"]')
    const continuer = page.getByRole('button', { name: 'Continuer', exact: true })
    const categorie = page.locator('.tri-categories button:not([disabled])').first()
    const solution = page.getByRole('button', { name: 'Voir la solution' })
    const notifs = page.locator('[data-notif]')
    const commencerSensible = page.getByRole('button', { name: 'Commencer' })
    const jePasse = page.getByRole('button', { name: 'Je passe' })
    const verifierProfil = page.getByRole('button', { name: 'Vérifier mon profil' })
    const douteux = page.locator('[data-verdict="douteux"]:not([disabled])')
    const refuser = page.getByRole('radio', { name: 'Refuser' })
    const validerPermissions = page.getByRole('button', { name: 'Valider les permissions' })
    const notification = page.locator('[data-notification]')
    // Gestes de récupération des thèmes sensibles : premier bon message, étapes dans l’ordre.
    const messageSoutien = page.locator('input[name="message-soutien"]').first()
    const excuses = page.locator('input[name="excuses"]').first()
    const supprimer = page.getByRole('button', { name: 'Supprimer ma publication' })
    const demanderNePasRepartager = page.getByRole('button', { name: 'Demander aux autres de ne pas repartager' })
    const envoyer = page.getByRole('button', { name: 'Envoyer', exact: true })

    if (await notification.isVisible()) await notification.click()
    else if ((await montrer.isVisible()) && (await montrer.isEnabled())) await montrer.click()
    else if (await reparer.isVisible()) await reparer.click()
    else if (await swipe.isVisible()) await swipe.click()
    else if (await courrier.isVisible()) await courrier.click()
    else if (await badge.isVisible()) await badge.click()
    else if (await garder.isVisible()) await garder.click()
    else if (await lancerRobot.isVisible()) {
      for (let n = 0; n < 3; n++) await motsDuCoffre.nth(n).click()
      await lancerRobot.click()
    } else if (await suivant.isVisible()) await suivant.click()
    else if ((await validerClasse.isVisible()) && (await validerClasse.isEnabled())) await validerClasse.click()
    else if (await aide.isVisible()) await aide.click()
    else if (await page.locator('[data-levier="autre"]').isVisible()) await page.locator('[data-levier="autre"]').click()
    else if (await continuer.isVisible()) await continuer.click()
    else if (await categorie.isVisible()) await categorie.click()
    else if (await solution.isVisible()) await solution.click()
    else if (await notifs.first().isVisible()) {
      for (const n of await notifs.all()) {
        await n.click()
        await page.getByRole('button', { name: 'Je vérifie autrement' }).click()
      }
      await page.getByRole('button', { name: 'Valider mes choix' }).click()
    } else if (await commencerSensible.isVisible()) await commencerSensible.click()
    else if (await jePasse.isVisible()) await jePasse.click()
    else if (await verifierProfil.isVisible()) await verifierProfil.click()
    else if (await douteux.isVisible()) await douteux.click()
    else if (await validerPermissions.isVisible()) {
      for (const radio of await refuser.all()) if (await radio.isEnabled()) await radio.check()
      await validerPermissions.click()
    }
    else if (await messageSoutien.isVisible()) {
      await messageSoutien.check()
      await envoyer.click()
    } else if (await supprimer.isVisible()) await supprimer.click()
    else if (await excuses.isVisible()) {
      await excuses.check()
      await envoyer.click()
    } else if (await demanderNePasRepartager.isVisible()) await demanderNePasRepartager.click()
    else await page.waitForTimeout(100)
  }
  throw new Error('La mission ne s’est pas terminée')
}

/** Joue les scénarios (choix « aide ») jusqu’à l’affichage du mini-jeu. */
export async function jouerJusquAuMiniJeu(page: Page) {
  const titre = page.getByRole('heading', { name: 'Mini-jeu', exact: true })
  for (let i = 0; i < 100; i++) {
    if (await titre.isVisible()) return
    const aide = page.locator('[data-qualite="aide"]')
    const continuer = page.getByRole('button', { name: 'Continuer', exact: true })
    const notification = page.locator('[data-notification]')
    if (await notification.isVisible()) await notification.click()
    else if (await aide.isVisible()) await aide.click()
    else if (await continuer.isVisible()) await continuer.click()
    else await page.waitForTimeout(100)
  }
  throw new Error('Le mini-jeu n’est pas apparu')
}

export async function tabJusqua(page: Page, texte: string) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab')
    const actif = await page.evaluate(() => {
      const el = document.activeElement
      // Firefox rend focalisables les zones défilantes (liste des choix du téléphone) : on les ignore,
      // car leur texte contient celui des boutons qu’elles englobent.
      if (!el?.matches('a, button, input, select, textarea, summary')) return ''
      // Pour une case ou un bouton radio, on lit le texte de son libellé.
      return (el?.closest('label') ?? el)?.textContent?.trim() ?? ''
    })
    if (actif.includes(texte)) return
  }
  throw new Error(`Élément introuvable au clavier : ${texte}`)
}

/** Tabule jusqu'à l'élément qui correspond au sélecteur CSS (indépendant du texte, qui peut évoluer). */
export async function tabJusquaSelecteur(page: Page, selecteur: string) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab')
    if (await page.evaluate((s) => document.activeElement?.matches(s) ?? false, selecteur)) return
  }
  throw new Error(`Élément introuvable au clavier : ${selecteur}`)
}

/**
 * Joue les scénarios de la mission affichée jusqu’à l’appli dont la coque porte `data-marque="<marque>"` : chaque
 * notification est ouverte au clavier, les scénarios d’avant sont passés avec le choix « aide ».
 */
export async function allerALaMarque(page: Page, marque: string) {
  for (let i = 0; i < 6; i++) {
    await expect(page.locator('[data-notification]')).toBeVisible()
    await tabJusquaSelecteur(page, '[data-notification]')
    await page.keyboard.press('Enter')
    await expect(page.locator('[data-choix]').first()).toBeVisible()
    if ((await page.locator(`[data-marque="${marque}"]`).count()) > 0) return
    await page.locator('[data-qualite="aide"]').click()
    await page.getByRole('button', { name: 'Continuer', exact: true }).click()
  }
  throw new Error(`Aucune appli de marque ${marque} dans cette mission`)
}

/** Vérifie que le focus n'est pas retombé sur <body> (WCAG 2.4.3). */
export async function focusConserve(page: Page) {
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).not.toBe('BODY')
}

/** Ouvre l’île dont le nom accessible commence par `nom` depuis la carte. */
export async function ouvrirIle(page: Page, nom: string) {
  const echappe = nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  await page.getByRole('link', { name: new RegExp(`^${echappe}`) }).click()
  await expect(page.getByRole('heading', { name: nom, level: 1 })).toBeVisible()
}

/** Depuis la carte : ouvre l’île, puis la mission. */
export async function ouvrirMission(page: Page, ile: string, titre: string) {
  await ouvrirIle(page, ile)
  await page.getByRole('link', { name: titre }).click()
}

/**
 * Attend la fin des transitions et animations CSS en cours (sauf les boucles infinies), au plus 2 s.
 * Sans cette attente, axe peut mesurer une couleur intermédiaire, par exemple un bouton qui passe de « désactivé » à
 * « primaire » juste après un clic : le contraste mesuré n’est alors ni celui d’avant, ni celui d’après.
 */
export async function attendreFinDesTransitions(page: Page) {
  await page.evaluate(async () => {
    const finies = document
      .getAnimations()
      .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity)
      .map((a) => a.finished.catch(() => undefined))
    await Promise.race([Promise.all(finies), new Promise((r) => setTimeout(r, 2000))])
  })
}

/** Audit axe (WCAG 2.1 A et AA) de l’écran affiché, une fois les transitions terminées : aucune violation grave. */
export async function verifierA11y(page: Page, ecran: string) {
  await attendreFinDesTransitions(page)
  const resultat = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const graves = resultat.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
  expect(graves.map((v) => `${ecran} — ${v.id} : ${v.help} (${v.nodes.length})`)).toEqual([])
}

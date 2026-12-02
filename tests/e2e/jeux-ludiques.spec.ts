import { expect, test, type Page } from '@playwright/test'
import { choisirPersonnageSiDemande, verifierA11y } from './helpers'

/** Chaque jeu ludique, dans la mission qui l’utilise, avec un premier geste qui affiche son retour. */
const JEUX = [
  { mission: 'p-6e-parcours', titre: 'Téléphone jouable', geste: (p: Page) => p.getByRole('button', { name: 'colis-expres-livraison.info' }).click() },
  { mission: 'j-6e-parcours', titre: 'Arnaque ou pas ?', geste: (p: Page) => p.locator('.swipe .jeu-duo button').first().click() },
  { mission: 'c-6e-parcours', titre: 'Le coffre-fort', geste: (p: Page) => p.getByRole('button', { name: 'girafe', exact: true }).click() },
  { mission: 'v-6e-parcours', titre: 'Le puzzle de ton identité', geste: (p: Page) => p.getByRole('button', { name: 'Garder pour moi' }).click() },
  { mission: 'd-6e-parcours', titre: 'La loupe', geste: (p: Page) => p.getByRole('button', { name: 'La main qui salue' }).click() },
  { mission: 'a-6e-parcours', titre: 'Le videur', geste: (p: Page) => p.locator('.demande .choix button').first().click() },
  { mission: 'c-college-parcours', titre: 'Boîte aux lettres en rush', geste: (p: Page) => p.locator('.courrier .geste').first().click() },
] as const

/** Traverse les lieux par le choix « aide » jusqu’au jeu voulu. */
async function allerAuJeu(page: Page, titre: string) {
  const entete = page.getByRole('heading', { name: titre, exact: true })
  for (let i = 0; i < 100; i++) {
    if (await entete.isVisible()) return
    const aide = page.locator('[data-qualite="aide"]')
    const continuer = page.getByRole('button', { name: 'Continuer', exact: true })
    if (await aide.isVisible()) await aide.click()
    else if (await continuer.isVisible()) await continuer.click()
    else await page.waitForTimeout(100)
  }
  throw new Error(`Le jeu « ${titre} » n’est pas apparu`)
}

for (const jeu of JEUX) {
  test(`${jeu.titre} : jouable et sans défaut axe, en clair et en sombre`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'audit axe exécuté une fois, sous Chromium')
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto(`/#/mission/${jeu.mission}`)
      await page.evaluate(() => localStorage.clear())
      await page.reload()
      await choisirPersonnageSiDemande(page)
      await allerAuJeu(page, jeu.titre)
      await expect(page.getByRole('heading', { name: jeu.titre, exact: true })).toBeFocused()
      await verifierA11y(page, `${jeu.titre} (${scheme})`)
      await jeu.geste(page)
      await verifierA11y(page, `${jeu.titre}, après un geste (${scheme})`)
    }
  })
}

test('téléphone jouable : ouvrir un piège, puis réparer', async ({ page }) => {
  await page.goto('/#/mission/p-6e-parcours')
  await choisirPersonnageSiDemande(page)
  await allerAuJeu(page, 'Téléphone jouable')
  await page.getByRole('button', { name: 'Ouvrir' }).click()
  await expect(page.getByText('Pas de panique : ça se répare.')).toBeVisible()
  await page.getByRole('button', { name: /^Réparer :/ }).click()
  await expect(page.getByText('Réparé.', { exact: false })).toBeVisible()
})

test('swipe : la carte se glisse au doigt', async ({ page }) => {
  await page.goto('/#/mission/j-6e-parcours')
  await choisirPersonnageSiDemande(page)
  await allerAuJeu(page, 'Arnaque ou pas ?')
  const carte = page.locator('.carte-swipe')
  const boite = (await carte.boundingBox())!
  await page.mouse.move(boite.x + boite.width / 2, boite.y + boite.height / 2)
  await page.mouse.down()
  await page.mouse.move(boite.x + boite.width / 2 - 150, boite.y + boite.height / 2, { steps: 5 })
  await page.mouse.up()
  await expect(page.getByText('Carte 2 sur 8')).toBeVisible()
})

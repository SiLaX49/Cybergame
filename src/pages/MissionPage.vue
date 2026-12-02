<script setup lang="ts">
import { TITRES_MINIJEUX } from '@/minigames/titres'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { getLeviers, getMission, getTheme } from '@/content'
import { calculerBadges } from '@/engine/badges'
import {
  choixDuRun,
  demarrer,
  etapeCourante,
  reduire,
  resultatSurprise,
  RunError,
  type RunEvent,
  type RunState,
  vaVersReparation,
} from '@/engine/mission-runner'
import { aRepareUneErreur, octetsDuRun, type GainMission } from '@/engine/octets'
import { dateDuJour } from '@/engine/portefeuille'
import { aVenir, longueurRoute } from '@/engine/routes'
import FilStep from '@/mission/FilStep.vue'
import CheminIle from '@/mission/CheminIle.vue'
import FinMission from '@/mission/FinMission.vue'
import LieuStep from '@/mission/LieuStep.vue'
import MissionBarre from '@/mission/MissionBarre.vue'
import MinijeuStep from '@/mission/MinijeuStep.vue'
import ScenarioStep from '@/mission/ScenarioStep.vue'
import SensibleAvertissement from '@/mission/SensibleAvertissement.vue'
import { DECORS_EMOJI, EMOJI_MINIJEU } from '@/parcours/decors'
import ChoixPersonnage from '@/parcours/ChoixPersonnage.vue'
import { estIle } from '@/parcours/iles'
import ParcoursScene from '@/parcours/ParcoursScene.vue'
import type { PersonnageId } from '@/store/progress'
import { defiPour } from '@/profil/tableau'
import { useProgress } from '@/store/useProgress'
import BandeauAide from '@/ui/BandeauAide.vue'
import BandeauBrouillon from '@/ui/BandeauBrouillon.vue'
import Hulotte from '@/ui/Hulotte.vue'
import { contexteSensible } from '@/recovery/textes'

const route = useRoute()
const store = useProgress()

// La page est recréée à chaque changement d'URL (RouterView :key) : pas besoin de réagir à l'id.
const mission = getMission(String(route.params.id))
const theme = mission?.theme ? getTheme(mission.theme) : undefined
const sensible = theme?.sensible ?? false
const contexte = sensible ? contexteSensible(theme?.id) : undefined
const leviers = getLeviers()
const brouillon = mission?.relecture?.statut === 'a-relire'

const parcours = mission?.format === 'parcours'
const ile = theme && estIle(theme.id) ? theme.id : null
// Personnage et scène seulement pour un parcours sur une île ; sinon, la progression classique.
const surIle = parcours && !!ile
const longueur = mission ? longueurRoute(mission.etapes) : 0
const elementScene = (id: string | null, rang: number) => {
  const e = id ? mission?.etapes.find((x) => x.id === id) : undefined
  if (!e) return { id: `inconnu-${rang}`, nom: 'selon ton choix', emoji: '❔' }
  return e.type === 'lieu' ? { id: e.id, nom: e.lieu, emoji: DECORS_EMOJI[e.decor] } : { id: e.id, nom: e.type === 'minijeu' ? TITRES_MINIJEUX[e.jeu] : 'Mini-jeu', emoji: EMOJI_MINIJEU }
}
const personnageChoisi = ref<PersonnageId | null>(null)
const titreDepart = ref<HTMLElement | null>(null)
// Le titre de l’écran de départ reçoit le focus dès qu’il s’affiche (après l’avertissement éventuel).
watch(titreDepart, (el) => el?.focus())
function commencerParcours() {
  if (personnageChoisi.value) store.choisirPersonnage(personnageChoisi.value)
}

const mode = computed(() => store.etat.mode ?? 'solo')
const avertissementLu = ref(false)
const etat = ref<RunState | null>(mission ? demarrer(mission) : null)
/** La route jouée pour la scène : étapes déjà quittées, étape courante, puis à venir (« selon ton choix » tant qu’une bifurcation n’est pas décidée). */
const etapesScene = computed(() => {
  const e = etat.value
  if (!mission || !e) return []
  const ids: (string | null)[] = e.termine || !e.etapeId ? e.chemin : [...e.chemin, e.etapeId, ...aVenir(mission.etapes, e.etapeId)]
  return ids.slice(0, longueur).map((id, rang) => elementScene(id, rang))
})

const etape = computed(() => (mission && etat.value ? etapeCourante(mission, etat.value) : null))
const resultatEtape = computed(() => (etape.value && etat.value ? etat.value.resultats[etape.value.id] : undefined))
const resultatCourant = computed(() => (resultatEtape.value?.type === 'scenario' ? resultatEtape.value : undefined))
/** Le choix qui vient d’être fait ouvre la route de réparation : la réaction le dit et propose de continuer. */
const versReparation = computed(() => !!mission && !!etat.value && vaVersReparation(mission, etat.value))
const resultatLieu = computed(() => (resultatEtape.value?.type === 'lieu' ? resultatEtape.value : undefined))
/** Mode scène (plein écran, sans défilement de page) : l’étape montre le téléphone. Mêmes conditions que le gabarit. */
const scene = computed(
  () =>
    !!etat.value &&
    !etat.value.termine &&
    !(sensible && !avertissementLu.value) &&
    !(surIle && !store.etat.personnage) &&
    (etape.value?.type === 'scenario' || etape.value?.type === 'fil'),
)
/** Bouton « Indice » de la barre : scénario affiché, avant le choix, et au moins un passage à surligner. */
const indice = computed<'disponible' | 'joue' | undefined>(() => {
  const e = etape.value
  if (!scene.value || e?.type !== 'scenario' || etat.value?.phase !== 'situation' || !e.indices.some((i) => i.passage)) return undefined
  return etat.value.indiceUtilise ? 'joue' : 'disponible'
})

function envoyer(evenement: RunEvent) {
  if (!mission || !etat.value) return
  try {
    etat.value = reduire(mission, etat.value, evenement)
  } catch (e) {
    if (e instanceof RunError) return // événement périmé (double clic…) : ignoré
    throw e
  }
  if (etat.value.termine) enregistrer(etat.value)
}

/** Octets de la partie qui vient de finir (jamais en thème sensible : pas de récompense chiffrée). */
const gain = ref<(GainMission & { credites: number; defi: boolean }) | null>(null)

function enregistrer(fin: RunState) {
  if (!mission) return
  if (mission.type === 'rappel') store.enregistrerRappel(mission.id, resultatSurprise(fin))
  else store.enregistrerMission(mission.id, calculerBadges(fin), choixDuRun(fin))
  if (sensible) return
  const g = octetsDuRun(mission, fin)
  const credites = store.crediterMission(mission.id, g.total, aRepareUneErreur(mission, fin))
  const tranche = store.etat.tranche
  const defi = !!tranche && defiPour(tranche, dateDuJour())?.id === mission.id && store.releverDefi()
  gain.value = { ...g, credites, defi }
}

function recommencer() {
  gain.value = null
  if (mission) etat.value = demarrer(mission)
}
</script>

<template>
  <main class="conteneur mission" :class="{ 'mission--scene': scene, 'mission--brouillon': brouillon }">
    <template v-if="!mission || !etat">
      <MissionBarre titre="Cette mission n’existe plus" />
      <p>Elle a peut-être été renommée ou retirée.</p>
      <RouterLink class="btn" to="/carte">Retour à la carte</RouterLink>
    </template>
    <template v-else>
      <MissionBarre
        :titre="mission.titre"
        :etape="etat.termine || surIle ? undefined : etat.index + 1"
        :total="longueur"
        :indice="indice"
        @indice="envoyer({ type: 'indice' })"
      />
      <BandeauBrouillon v-if="brouillon" />
      <ParcoursScene
        v-if="surIle && ile && store.etat.personnage"
        :ile="ile"
        :etapes="etapesScene"
        :position="etat.termine ? longueur : etat.index"
        :personnage="store.etat.personnage"
      />
      <CheminIle v-if="mission.format === 'parcours' && !etat.termine" :mission="mission" :chemin="etat.chemin" :courante="etat.etapeId" />

      <SensibleAvertissement v-if="sensible && !avertissementLu" :theme="theme?.id" @commencer="avertissementLu = true" />
      <section v-else-if="surIle && !store.etat.personnage" class="choix-depart">
        <div class="depart-titre">
          <Hulotte expression="accueil" :taille="96" />
          <h2 ref="titreDepart" tabindex="-1">Avant de partir</h2>
        </div>
        <ChoixPersonnage v-model="personnageChoisi" />
        <button type="button" class="btn btn-primaire" :disabled="!personnageChoisi" @click="commencerParcours">C’est parti !</button>
      </section>
      <FinMission v-else-if="etat.termine" :mission="mission" :etat="etat" :leviers="leviers" :sensible="sensible" :gain="gain" @rejouer="recommencer" />
      <template v-else-if="etape">
        <ScenarioStep
          v-if="etape.type === 'scenario'"
          :key="etape.id"
          :scenario="etape"
          :phase="etat.phase ?? 'situation'"
          :resultat="resultatCourant"
          :mode="mode"
          :sensible="sensible"
          :leviers="leviers"
          :choix-id="etat.choixId"
          :indice-visible="etat.indiceUtilise"
          :contexte="contexte"
          @evenement="envoyer"
        />
        <MinijeuStep
          v-else-if="etape.type === 'minijeu'"
          :key="etape.id"
          :etape="etape"
          :chrono="store.etat.reglages.chrono && !sensible"
          @evenement="envoyer"
        />
        <LieuStep
          v-else-if="etape.type === 'lieu'"
          :key="etape.id"
          :lieu="etape"
          :phase="etat.phase ?? 'situation'"
          :resultat="resultatLieu"
          :mode="mode"
          :sensible="sensible"
          :leviers="leviers"
          :contexte="contexte"
          :vers-reparation="versReparation"
          @evenement="envoyer"
        />
        <FilStep v-else-if="etape.type === 'fil'" :key="etape.id" :fil="etape" @evenement="envoyer" />
      </template>

      <BandeauAide v-if="sensible && theme" :aides="theme.aides" />
    </template>
  </main>
</template>

<style scoped>
/*
 * Mode scène : barre, zone de jeu, bandeau d’aide ; la page ne défile pas.
 * Repli en flux si la place manque, si le texte est très grand ou l’interligne large
 * (les em des media queries ignorent la taille de police de la page), ou si les réglages sont ouverts.
 * Les étapes et le téléphone lisent les variables posées ici.
 */
@media (min-width: 48.001em) and (min-height: 34.001em) {
  :root:not([data-taille='tres-grand'], [data-interligne='large']) .mission--scene:not(:has(#panneau-reglages)) {
    height: 100svh;
    display: grid;
    grid-template-rows: auto 1fr auto;
    gap: 0.75rem;
    padding-block: 0.5rem;
    --scene-conteneur: size;
    --scene-defilement: auto;
    --tel-position: static;
    --tel-hauteur: min(100cqh - 1rem, 60rem);
    /* Plafonnée par la largeur de la grille (unités résolues sur `.telephone`) : le panneau garde au moins ~40 %. */
    --tel-largeur: min(clamp(30rem, (100cqh - 1rem) * 9 / 10, 46rem), 58cqw);
    max-width: 90rem;
  }
  /* Bandeau « Brouillon » (relecture) : une ligne de plus entre la barre et la zone de jeu. */
  :root:not([data-taille='tres-grand'], [data-interligne='large']) .mission--scene.mission--brouillon:not(:has(#panneau-reglages)) {
    grid-template-rows: auto auto 1fr auto;
  }
}
.mission { display: grid; gap: 1rem; align-content: start; }
.choix-depart { display: grid; gap: 1rem; justify-items: start; }
.depart-titre { display: flex; align-items: center; gap: 1rem; }
.depart-titre h2 { margin: 0; }
</style>

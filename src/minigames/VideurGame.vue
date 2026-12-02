<script setup lang="ts">
import { CircleCheck, ShieldCheck, ShieldX, TriangleAlert } from '@lucide/vue'
import { computed, nextTick, reactive, ref } from 'vue'
import type { PermissionsConfig } from '@/content/schema'
import ProgressionJeu, { type EtatPastille } from './ProgressionJeu.vue'
import type { ResultatMinijeu } from './useAnnonce'

type Decision = 'donner' | 'refuser'
type Permission = PermissionsConfig['apps'][number]['permissions'][number]

const props = defineProps<{ config: PermissionsConfig }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

const index = ref(0)
const decisions = reactive<Record<string, Decision>>({})
const reussites = ref(0)
const erreurs = ref(0)
const titre = ref<HTMLElement | null>(null)

const app = computed(() => props.config.apps[index.value]!)
const derniere = computed(() => index.value === props.config.apps.length - 1)
const cleDe = (appId: string, p: Permission) => `${appId}-${p.id}`
const cle = (p: Permission) => cleDe(app.value.id, p)
const juste = (p: Permission) => (decisions[cle(p)] === 'donner') === p.necessaire
const complet = computed(() => app.value.permissions.every((p) => decisions[cle(p)]))
const initiale = computed(() => (app.value.nom.match(/\p{L}/u)?.[0] ?? '#').toUpperCase())
/** Une pastille par client : réussi si tous ses badges sont bien décidés. */
const etats = computed<EtatPastille[]>(() =>
  props.config.apps.map((a) => {
    if (!a.permissions.every((p) => decisions[cleDe(a.id, p)])) return null
    return a.permissions.every((p) => (decisions[cleDe(a.id, p)] === 'donner') === p.necessaire) ? 'bon' : 'rate'
  }),
)

/** Chaque badge se décide d’un geste, avec un retour immédiat (pas de validation groupée). */
function decider(p: Permission, d: Decision) {
  if (decisions[cle(p)]) return
  decisions[cle(p)] = d
  if (juste(p)) reussites.value += 1
  else erreurs.value += 1
}
function suivante() {
  if (derniere.value) {
    emit('termine', { reussites: reussites.value, erreurs: erreurs.value })
    return
  }
  index.value += 1
  void nextTick(() => titre.value?.focus())
}
</script>

<template>
  <div class="jeu videur">
    <div class="jeu-scene entree jeu-principal">
      <!-- La porte et le cordon : décor. Le client est l’icône de l’appli, comme sur un écran d’accueil. -->
      <svg class="porte" viewBox="0 0 64 96" aria-hidden="true" focusable="false">
        <rect x="4" y="4" width="56" height="88" rx="6" fill="var(--surface)" stroke="var(--texte)" stroke-width="3" />
        <rect x="12" y="12" width="40" height="34" rx="3" fill="none" stroke="var(--bord-fort)" stroke-width="2" />
        <rect x="12" y="52" width="40" height="32" rx="3" fill="none" stroke="var(--bord-fort)" stroke-width="2" />
        <circle cx="48" cy="50" r="3" fill="var(--texte)" />
      </svg>
      <div :key="app.id" class="client jeu-entre">
        <span class="icone-appli" aria-hidden="true">{{ initiale }}</span>
        <div class="identite">
          <h3 ref="titre" tabindex="-1">{{ app.nom }} veut entrer</h3>
          <p>{{ app.description }}</p>
        </div>
      </div>
    </div>

    <div class="jeu-panneau">
    <p class="jeu-consigne">{{ config.consigne }}</p>
    <div class="jeu-statut">
      <ProgressionJeu :etats="etats" :courant="index" :libelle="`Client ${index + 1} sur ${config.apps.length}`" />
    </div>

    <ul class="jeu-liste">
      <li v-for="p in app.permissions" :key="cle(p)" class="demande" :data-etat="decisions[cle(p)] ? (juste(p) ? 'juste' : 'a-revoir') : 'attente'">
        <div class="ligne">
          <p class="libelle">Badge <strong>{{ p.libelle }}</strong></p>
          <div v-if="!decisions[cle(p)]" class="choix" role="group" :aria-label="`Badge ${p.libelle}`">
            <button type="button" class="btn" @click="decider(p, 'donner')"><ShieldCheck aria-hidden="true" class="icone-texte" /> Donner</button>
            <button type="button" class="btn" @click="decider(p, 'refuser')"><ShieldX aria-hidden="true" class="icone-texte" /> Refuser</button>
          </div>
          <span v-else class="decision">{{ decisions[cle(p)] === 'donner' ? 'Donné' : 'Refusé' }}</span>
        </div>
        <p v-if="decisions[cle(p)]" class="verdict" role="status">
          <component :is="juste(p) ? CircleCheck : TriangleAlert" aria-hidden="true" class="icone-texte" />
          <span>{{ juste(p) ? 'Bien vu' : p.necessaire ? 'Il en avait besoin' : 'Il n’en avait pas besoin' }} : {{ p.explication }}</span>
        </p>
      </li>
    </ul>
    <div class="jeu-actions">
      <button type="button" class="btn btn-primaire" :disabled="!complet" @click="suivante">
        {{ derniere ? 'Terminer le mini-jeu' : 'Client suivant' }}
      </button>
    </div>
    </div>
  </div>
</template>

<style scoped>
.entree { grid-template-columns: auto 1fr; align-items: center; justify-items: start; }
.porte { width: 3.5rem; height: auto; }
.client { display: flex; align-items: center; gap: 1rem; }
.icone-appli {
  display: grid; place-items: center; flex: none; width: 4rem; height: 4rem; border-radius: 1.125rem;
  font-family: var(--police-titres); font-size: 1.75rem; font-weight: 600;
  background: var(--primaire); color: var(--primaire-texte); box-shadow: var(--ombre-flottante);
}
.identite h3 { margin: 0 0 0.25rem; font-size: 1.125rem; }
.identite h3:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.identite p { margin: 0; color: var(--texte-doux); }
.demande {
  display: grid; gap: 0.5rem; padding: 0.75rem 1rem; background: var(--surface);
  border: 1px solid var(--bord); border-left: 4px solid var(--bord-fort); border-radius: var(--rayon);
  transition: border-color var(--duree-entree) var(--courbe);
}
.demande[data-etat='juste'] { border-left-color: var(--bon); }
.demande[data-etat='a-revoir'] { border-left-color: var(--aide); }
.ligne { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1rem; }
.libelle { margin: 0; }
.choix { display: flex; gap: 0.5rem; }
.choix .btn { box-shadow: none; }
.decision { font-size: 0.875rem; font-weight: 600; color: var(--texte-doux); }
.verdict { display: flex; gap: 0.5rem; align-items: flex-start; margin: 0; font-size: 0.9375rem; }
.verdict .icone-texte { flex: none; margin-top: 0.1875rem; }
.demande[data-etat='juste'] .verdict .icone-texte { color: var(--bon); }
.demande[data-etat='a-revoir'] .verdict .icone-texte { color: var(--aide); }
</style>

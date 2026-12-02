<script setup lang="ts">
import { Ban, CircleCheck, ExternalLink, Flag, Link, Trash2, TriangleAlert, Users, Wrench } from '@lucide/vue'
import { computed, nextTick, ref } from 'vue'
import type { TelephoneAction, TelephoneConfig } from '@/content/schema'
import ProgressionJeu, { type EtatPastille } from './ProgressionJeu.vue'
import type { ResultatMinijeu } from './useAnnonce'

const props = defineProps<{ config: TelephoneConfig }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

/** Les quatre gestes du bas de l’écran ; « Montrer à un adulte » a sa propre place, sous eux. */
const GESTES: { id: Exclude<TelephoneAction, 'montrer'>; libelle: string; icone: typeof Ban }[] = [
  { id: 'ouvrir', libelle: 'Ouvrir', icone: ExternalLink },
  { id: 'supprimer', libelle: 'Supprimer', icone: Trash2 },
  { id: 'bloquer', libelle: 'Bloquer', icone: Ban },
  { id: 'signaler', libelle: 'Signaler', icone: Flag },
]

const index = ref(0)
const inspecte = ref(false)
const action = ref<TelephoneAction | null>(null)
const repare = ref(false)
const reussites = ref(0)
const erreurs = ref(0)
const etats = ref<EtatPastille[]>(props.config.messages.map(() => null))
const retour = ref<HTMLElement | null>(null)
const ecran = ref<HTMLElement | null>(null)

const message = computed(() => props.config.messages[index.value]!)
const derniere = computed(() => index.value === props.config.messages.length - 1)
const initiale = computed(() => (message.value.de.match(/\p{L}/u)?.[0] ?? '#').toUpperCase())
/** Texte découpé autour du lien, pour en faire un bouton à inspecter. */
const morceaux = computed(() => {
  const { texte, lien } = message.value
  if (!lien) return { avant: texte, lien: null, apres: '' }
  const debut = texte.indexOf(lien.affiche)
  return { avant: texte.slice(0, debut), lien: lien.affiche, apres: texte.slice(debut + lien.affiche.length) }
})
/** Ouvrir est la seule action risquée sur un piège ; sur un vrai message, on peut l’ouvrir ou le montrer. */
const juste = computed(() => {
  if (!action.value) return false
  return message.value.piege ? action.value !== 'ouvrir' : action.value === 'ouvrir' || action.value === 'montrer'
})
const aReparer = computed(() => message.value.piege && action.value === 'ouvrir' && !repare.value)

function inspecter() {
  if (inspecte.value || action.value) return
  inspecte.value = true
  if (message.value.piege) reussites.value += 1
}
function agir(id: TelephoneAction) {
  if (action.value) return
  action.value = id
  if (juste.value) reussites.value += 1
  else erreurs.value += 1
  etats.value[index.value] = juste.value ? 'bon' : 'rate'
  void nextTick(() => retour.value?.focus())
}
function reparer() {
  repare.value = true
  reussites.value += 1
  etats.value[index.value] = 'repare'
  void nextTick(() => retour.value?.focus())
}
function suivant() {
  if (derniere.value) {
    emit('termine', { reussites: reussites.value, erreurs: erreurs.value })
    return
  }
  index.value += 1
  inspecte.value = false
  action.value = null
  repare.value = false
  void nextTick(() => ecran.value?.focus())
}
</script>

<template>
  <div class="jeu telephone-jeu">
    <div class="jeu-scene jeu-principal">
      <div ref="ecran" class="mini-telephone" tabindex="-1" role="group" :aria-label="`Téléphone : message de ${message.de} dans ${message.appNom}`">
        <span class="haut-parleur" aria-hidden="true" />
        <header class="entete">
          <span class="avatar" aria-hidden="true">{{ initiale }}</span>
          <span class="qui">
            <strong>{{ message.de }}</strong>
            <span class="appli">{{ message.appNom }}</span>
          </span>
        </header>
        <div class="fil">
          <p :key="message.id" class="bulle jeu-entre">
            {{ morceaux.avant
            }}<button
              v-if="morceaux.lien"
              type="button"
              class="lien"
              :aria-expanded="inspecte"
              :disabled="action !== null && !inspecte"
              @click="inspecter"
            >{{ morceaux.lien }}</button>{{ morceaux.apres }}
          </p>
          <p v-if="message.lien" class="astuce" :class="{ revelee: inspecte }">
            <Link aria-hidden="true" class="icone-texte" />
            <span v-if="!inspecte">Touche le lien pour voir où il mène, sans l’ouvrir</span>
            <span v-else>Adresse réelle : <strong class="adresse">{{ message.lien.reel }}</strong></span>
          </p>
        </div>
        <div class="gestes" role="group" aria-label="Que fais-tu de ce message ?">
          <button
            v-for="g in GESTES"
            :key="g.id"
            type="button"
            class="geste"
            :aria-pressed="action === g.id"
            :disabled="action !== null"
            @click="agir(g.id)"
          >
            <component :is="g.icone" aria-hidden="true" class="icone-geste" />
            <span>{{ g.libelle }}</span>
          </button>
        </div>
        <button type="button" class="geste montrer" :aria-pressed="action === 'montrer'" :disabled="action !== null" @click="agir('montrer')">
          <Users aria-hidden="true" class="icone-geste" />
          <span>Montrer à un adulte</span>
        </button>
      </div>
    </div>

    <div class="jeu-panneau">
    <p class="jeu-consigne">{{ config.consigne }}</p>
    <div class="jeu-statut">
      <ProgressionJeu :etats="etats" :courant="index" :libelle="`Message ${index + 1} sur ${config.messages.length}`" />
    </div>

    <div v-if="action" ref="retour" class="jeu-retour encadre" :class="juste || repare ? 'encadre-bon' : 'encadre-aide'" tabindex="-1">
      <p class="jeu-retour-titre">
        <template v-if="juste"><CircleCheck aria-hidden="true" class="icone-texte" /> Bon geste</template>
        <template v-else-if="message.piege && !repare"><TriangleAlert aria-hidden="true" class="icone-texte" /> C’était un piège. Pas de panique : ça se répare.</template>
        <template v-else-if="message.piege"><Wrench aria-hidden="true" class="icone-texte" /> Réparé. Réparer vite, c’est aussi un réflexe.</template>
        <template v-else>Ce message était sans danger. Tu pouvais l’ouvrir.</template>
      </p>
      <p>{{ message.explication }}</p>
    </div>
    <div v-if="action" class="jeu-actions">
      <button v-if="aReparer" type="button" class="btn btn-primaire" @click="reparer">
        <Wrench aria-hidden="true" class="icone-texte" /> Réparer : {{ message.reparation }}
      </button>
      <button v-else type="button" class="btn btn-primaire" @click="suivant">
        {{ derniere ? 'Terminer le mini-jeu' : 'Message suivant' }}
      </button>
    </div>
    </div>
  </div>
</template>

<style scoped>
.mini-telephone {
  position: relative; display: grid; gap: 0.75rem; width: min(100%, 22rem);
  padding: 2rem 0.75rem 0.75rem; border-radius: 2.5rem;
  background: var(--fond); border: 8px solid var(--bord-fort); box-shadow: var(--ombre-flottante);
}
.mini-telephone:focus-visible { outline: 3px solid var(--focus); outline-offset: 4px; }
.haut-parleur { position: absolute; top: 0.75rem; left: 50%; width: 3.5rem; height: 0.25rem; margin-left: -1.75rem; border-radius: 2px; background: var(--bord-fort); }
.entete { display: flex; align-items: center; gap: 0.75rem; padding: 0 0.25rem 0.75rem; border-bottom: 1px solid var(--bord); }
.avatar {
  display: grid; place-items: center; flex: none; width: 2.5rem; height: 2.5rem; border-radius: 50%;
  background: var(--surface-2); color: var(--texte); font-weight: 600; border: 1px solid var(--bord);
}
.qui { display: grid; line-height: 1.3; min-width: 0; }
.qui strong { font-weight: 600; overflow-wrap: anywhere; }
.appli { font-size: 0.8125rem; color: var(--texte-doux); }
.fil { display: grid; gap: 0.5rem; min-height: 7rem; align-content: start; }
.bulle {
  justify-self: start; max-width: 92%; margin: 0; padding: 0.75rem 1rem;
  background: var(--surface); border: 1px solid var(--bord); border-radius: 1.25rem 1.25rem 1.25rem 0.25rem;
}
.lien {
  font: inherit; font-weight: 600; color: var(--texte); background: none; border: none; padding: 0 0.125rem; min-height: 0;
  text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 0.2em; cursor: pointer; border-radius: 4px;
  overflow-wrap: anywhere;
}
.lien:focus-visible { outline: 3px solid var(--focus); }
.astuce { display: flex; gap: 0.5rem; align-items: flex-start; margin: 0; padding: 0 0.25rem; font-size: 0.875rem; color: var(--texte-doux); }
.astuce .icone-texte { flex: none; margin-top: 0.125rem; }
.astuce.revelee { color: var(--texte); }
.adresse { font-weight: 600; overflow-wrap: anywhere; }
.gestes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.25rem; }
.geste {
  display: grid; justify-items: center; gap: 0.25rem; min-height: 4rem; padding: 0.5rem 0.25rem;
  font: inherit; font-size: 0.8125rem; font-weight: 500; color: var(--texte);
  background: var(--surface); border: 1px solid var(--bord); border-radius: 1rem; cursor: pointer;
  transition: background-color var(--duree) var(--courbe), border-color var(--duree) var(--courbe), transform var(--duree) var(--courbe);
}
.geste:not(:disabled):active { transform: scale(0.96); }
@media (hover: hover) { .geste:not(:disabled):hover { background: var(--surface-2); border-color: var(--bord-fort); } }
.geste:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.geste:disabled { cursor: default; color: var(--texte-doux); }
.geste[aria-pressed='true'] { color: var(--texte); background: var(--surface-2); border: 2px solid var(--primaire); }
.montrer { grid-auto-flow: column; justify-content: center; align-items: center; gap: 0.5rem; min-height: 3rem; font-size: 0.9375rem; }
.icone-geste { width: 1.25rem; height: 1.25rem; }
</style>

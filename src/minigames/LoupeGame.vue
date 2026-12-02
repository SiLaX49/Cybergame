<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LoupeConfig } from '@/content/schema'
import LoupeImage from './LoupeImage.vue'
import { IMAGES_LOUPE } from './loupe-images'
import ProgressionJeu, { type EtatPastille } from './ProgressionJeu.vue'
import { insecables } from './typo'
import { useAnnonce, type ResultatMinijeu } from './useAnnonce'

const props = defineProps<{ config: LoupeConfig }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

const trouvees = ref<string[]>([])
const vides = ref<string[]>([])
const revele = ref(false)
const { message, annoncer } = useAnnonce()

const image = computed(() => IMAGES_LOUPE[props.config.image])
const zones = computed(() => image.value.zones.map((z) => ({ ...z, ...props.config.zones.find((c) => c.id === z.id)! })))
const anomalies = computed(() => zones.value.filter((z) => z.anomalie))
const fini = computed(() => revele.value || trouvees.value.length === anomalies.value.length)
/** Les détails cerclés, dans l’ordre où ils ont été trouvés, puis ceux révélés par la solution. */
const montrees = computed(() => [
  ...trouvees.value.map((id) => anomalies.value.find((z) => z.id === id)!),
  ...(revele.value ? anomalies.value.filter((z) => !trouvees.value.includes(z.id)) : []),
])
const numero = (id: string) => montrees.value.findIndex((z) => z.id === id) + 1
const etats = computed<EtatPastille[]>(() =>
  anomalies.value.map((_, i) => (i < trouvees.value.length ? 'bon' : revele.value ? 'rate' : null)),
)
const auteur = computed(() => image.value.titre.match(/« (.+) »/)?.[1] ?? '')

function examiner(z: (typeof zones.value)[number]) {
  if (fini.value || trouvees.value.includes(z.id) || vides.value.includes(z.id)) return
  if (z.anomalie) {
    trouvees.value.push(z.id)
    void annoncer(`Trouvé. ${z.libelle} : ${z.explication}`)
  } else {
    vides.value.push(z.id)
    void annoncer(`${z.libelle} : rien d’anormal ici.`)
  }
}
function reveler() {
  revele.value = true
  void annoncer('Voici tous les détails qui clochent.')
}
</script>

<template>
  <div class="jeu loupe">
    <figure class="publication jeu-principal">
      <figcaption class="entete">
        <span class="avatar" aria-hidden="true">{{ (auteur.match(/\p{L}/u)?.[0] ?? '#').toUpperCase() }}</span>
        <span>{{ insecables(image.titre) }}</span>
      </figcaption>
      <div class="zone-image">
        <LoupeImage :image="config.image" />
        <button
          v-for="z in zones"
          :key="z.id"
          type="button"
          class="zone"
          :class="{ cerclee: numero(z.id) > 0, vide: vides.includes(z.id) }"
          :style="{ left: `${z.x}%`, top: `${z.y}%`, width: `${z.l}%`, height: `${z.h}%` }"
          :aria-label="z.libelle"
          :aria-pressed="numero(z.id) > 0"
          @click="examiner(z)"
        >
          <span v-if="numero(z.id) > 0" class="repere" aria-hidden="true">{{ numero(z.id) }}</span>
        </button>
      </div>
    </figure>
    <div class="jeu-panneau">
    <p class="jeu-consigne">{{ config.consigne }}</p>
    <div class="jeu-statut">
      <ProgressionJeu :etats="etats" :courant="trouvees.length" :libelle="`Détails trouvés : ${trouvees.length} sur ${anomalies.length}`" />
    </div>

    <details class="description">
      <summary>Description de l’image, pour qui ne la voit pas</summary>
      <p>{{ config.description }}</p>
    </details>

    <p role="status" class="jeu-annonce" :class="{ 'encadre encadre-info': message }">{{ message }}</p>

    <div v-if="fini" class="jeu-retour encadre encadre-bon">
      <p class="jeu-retour-titre">{{ revele ? 'Les détails qui clochent' : 'Tout est trouvé' }}</p>
      <ol class="details">
        <li v-for="z in montrees" :key="z.id"><strong>{{ z.libelle }}</strong> : {{ z.explication }}</li>
      </ol>
    </div>
    <div class="jeu-actions">
      <button v-if="!fini" type="button" class="btn" @click="reveler">Voir la solution</button>
      <button
        v-else
        type="button"
        class="btn btn-primaire"
        @click="emit('termine', { reussites: trouvees.length, erreurs: vides.length + anomalies.length - trouvees.length })"
      >
        Terminer le mini-jeu
      </button>
    </div>
    </div>
  </div>
</template>

<style scoped>
.publication { justify-self: center; width: min(100%, 26rem); margin: 0; background: var(--surface); border: 1px solid var(--bord); border-radius: var(--rayon-carte); box-shadow: var(--ombre-carte); overflow: hidden; }
.entete { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1rem; font-weight: 600; }
.avatar { display: grid; place-items: center; flex: none; width: 2rem; height: 2rem; border-radius: 50%; background: var(--surface-2); border: 1px solid var(--bord); font-size: 0.875rem; }
.zone-image { position: relative; cursor: zoom-in; }
.zone-image :deep(.loupe-image) { border-radius: 0; }
.zone {
  position: absolute; padding: 0; min-height: 0; background: transparent; border: 2px solid transparent;
  border-radius: 12px; cursor: zoom-in; transition: border-color var(--duree) var(--courbe);
}
@media (hover: hover) { .zone:hover { border-color: var(--bord-fort); border-style: dashed; } }
.zone:focus-visible { outline: 3px solid var(--focus); outline-offset: 1px; }
.zone.cerclee { border: 3px solid var(--aide); border-radius: 50%; box-shadow: 0 0 0 2px var(--surface); animation: entoure var(--duree-entree) var(--courbe); }
.zone.vide { border: 2px dashed var(--texte-doux); }
.repere {
  position: absolute; top: -0.5rem; right: -0.5rem; display: grid; place-items: center; width: 1.5rem; height: 1.5rem;
  border-radius: 50%; background: var(--aide); color: var(--surface); font-size: 0.8125rem; font-weight: 600;
}
.description summary { cursor: pointer; font-weight: 600; }
.description p { margin: 0.5rem 0 0; }
.details { margin: 0.25rem 0 0; padding-left: 1.25rem; }
@keyframes entoure { from { transform: scale(1.25); opacity: 0; } to { transform: none; opacity: 1; } }
</style>

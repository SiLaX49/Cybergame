<script setup lang="ts">
import { Search } from '@lucide/vue'
import { computed, ref } from 'vue'
import type { LoupeConfig } from '@/content/schema'
import LoupeImage from './LoupeImage.vue'
import { IMAGES_LOUPE } from './loupe-images'
import { useAnnonce, type ResultatMinijeu } from './useAnnonce'

const props = defineProps<{ config: LoupeConfig }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

const trouvees = ref<string[]>([])
const vides = ref<string[]>([])
const revele = ref(false)
const { message, annoncer } = useAnnonce()

const image = computed(() => IMAGES_LOUPE[props.config.image])
const zones = computed(() =>
  image.value.zones.map((z) => ({ ...z, ...props.config.zones.find((c) => c.id === z.id)! })),
)
const anomalies = computed(() => zones.value.filter((z) => z.anomalie))
const fini = computed(() => revele.value || trouvees.value.length === anomalies.value.length)
const montrees = computed(() => anomalies.value.filter((z) => trouvees.value.includes(z.id) || revele.value))
const cerclee = (id: string) => trouvees.value.includes(id) || (revele.value && anomalies.value.some((z) => z.id === id))

function examiner(z: (typeof zones.value)[number]) {
  if (fini.value || trouvees.value.includes(z.id) || vides.value.includes(z.id)) return
  if (z.anomalie) {
    trouvees.value.push(z.id)
    void annoncer(`Trouvé ! ${z.libelle} : ${z.explication}`)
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
  <div class="loupe">
    <p class="consigne">{{ config.consigne }}</p>
    <p class="badge"><Search aria-hidden="true" class="icone-texte" /> Détails trouvés : {{ trouvees.length }} sur {{ anomalies.length }}</p>
    <figure class="cadre-image">
      <figcaption>{{ image.titre }}</figcaption>
      <div class="zone-image">
        <LoupeImage :image="config.image" />
        <button
          v-for="z in zones"
          :key="z.id"
          type="button"
          class="zone"
          :class="{ cerclee: cerclee(z.id), vide: vides.includes(z.id) }"
          :style="{ left: `${z.x}%`, top: `${z.y}%`, width: `${z.l}%`, height: `${z.h}%` }"
          :aria-label="z.libelle"
          :aria-pressed="cerclee(z.id)"
          @click="examiner(z)"
        />
      </div>
    </figure>
    <details class="description">
      <summary>Description de l’image (pour qui ne la voit pas)</summary>
      <p>{{ config.description }}</p>
    </details>
    <p role="status" class="annonce" :class="{ 'encadre encadre-info': message }">{{ message }}</p>
    <div v-if="fini" class="encadre encadre-bon">
      <p><strong>{{ revele ? 'Les détails qui clochent :' : 'Bravo, tout est trouvé !' }}</strong></p>
      <ul>
        <li v-for="z in montrees" :key="z.id"><strong>{{ z.libelle }}</strong> : {{ z.explication }}</li>
      </ul>
    </div>
    <div class="actions">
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
</template>

<style scoped>
.consigne { color: var(--texte-doux); }
.cadre-image { margin: 1rem auto; max-width: 26rem; }
.cadre-image figcaption { font-weight: 700; margin-bottom: 0.4rem; }
.zone-image { position: relative; cursor: zoom-in; }
.zone {
  position: absolute; padding: 0; min-height: 0; background: transparent; border: 2px solid transparent;
  border-radius: 12px; cursor: zoom-in;
}
.zone:hover { border-color: var(--bord-fort); border-style: dashed; }
.zone:focus-visible { outline: 3px solid var(--focus); outline-offset: 1px; }
.zone.cerclee { border: 4px solid var(--aide); border-radius: 50%; box-shadow: 0 0 0 3px var(--surface); }
.zone.vide { border: 2px dashed var(--texte-doux); }
.description { margin: 0.5rem 0; }
.description summary { cursor: pointer; font-weight: 600; }
.annonce:empty { display: none; }
</style>

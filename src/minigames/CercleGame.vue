<script setup lang="ts">
import { HeartHandshake } from '@lucide/vue'
import { computed, reactive } from 'vue'
import type { CercleConfig } from '@/content/schema'
import type { ResultatMinijeu } from './useAnnonce'

type Personne = CercleConfig['personnes'][number]
type Place = 'cercle' | 'dehors'

/** Thèmes sensibles : ni chrono, ni score affiché, ni fête ; des retours doux, jamais de « faux ». */
const props = defineProps<{ config: CercleConfig }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

const places = reactive<Record<string, Place>>({})
const complet = computed(() => props.config.personnes.every((p) => places[p.id]))
const dansLeCercle = computed(() => props.config.personnes.filter((p) => places[p.id] === 'cercle'))
const ajuste = (p: Personne) => (places[p.id] === 'cercle') === p.confiance
const initiale = (p: Personne) => (p.nom.match(/\p{L}/u)?.[0] ?? '#').toUpperCase()

function placer(p: Personne, place: Place) {
  if (!places[p.id]) places[p.id] = place
}
function terminer() {
  const reussites = props.config.personnes.filter(ajuste).length
  emit('termine', { reussites, erreurs: props.config.personnes.length - reussites })
}
</script>

<template>
  <div class="jeu cercle-jeu">
    <div class="jeu-scene jeu-principal">
      <div class="cercle-visuel" aria-hidden="true">
        <span class="centre"><HeartHandshake class="icone-centre" /></span>
        <span
          v-for="(p, i) in dansLeCercle"
          :key="p.id"
          class="membre"
          :style="{ '--angle': `${(i * 360) / Math.max(dansLeCercle.length, 1)}deg` }"
        >{{ initiale(p) }}</span>
      </div>
      <p class="legende" role="status">Dans ton cercle : {{ dansLeCercle.map((p) => p.nom).join(', ') || 'personne pour l’instant' }}</p>
    </div>

    <div class="jeu-panneau">
    <p class="jeu-consigne">{{ config.consigne }}</p>
    <p class="situation">{{ config.situation }}</p>

    <ul class="jeu-liste">
      <li v-for="p in config.personnes" :key="p.id" class="personne" :data-place="places[p.id] ?? 'attente'">
        <div class="ligne">
          <span class="avatar" aria-hidden="true">{{ initiale(p) }}</span>
          <p class="qui"><strong>{{ p.nom }}</strong><span>{{ p.role }}</span></p>
        </div>
        <div v-if="!places[p.id]" class="jeu-duo" role="group" :aria-label="p.nom">
          <button type="button" class="btn" @click="placer(p, 'cercle')">Je peux lui en parler</button>
          <button type="button" class="btn" @click="placer(p, 'dehors')">Pas pour ça</button>
        </div>
        <p v-else class="retour">
          <template v-if="ajuste(p)">{{ p.explication }}</template>
          <template v-else-if="p.confiance">Tu peux aussi compter sur {{ p.nom }}. {{ p.explication }}</template>
          <template v-else>Bonne intention, mais ce n’est pas la personne la mieux placée. {{ p.explication }}</template>
        </p>
      </li>
    </ul>
    <div class="jeu-actions">
      <button type="button" class="btn btn-primaire" :disabled="!complet" @click="terminer">Continuer</button>
    </div>
    </div>
  </div>
</template>

<style scoped>
.situation { padding: 1rem 1.25rem; background: var(--surface-2); border-radius: var(--rayon); }
.cercle-visuel { position: relative; width: 11rem; height: 11rem; border-radius: 50%; border: 2px dashed var(--bon); background: var(--surface); }
.centre { position: absolute; inset: 0; display: grid; place-items: center; }
.icone-centre { width: 2.5rem; height: 2.5rem; color: var(--bon); }
.membre {
  position: absolute; top: 50%; left: 50%; display: grid; place-items: center; width: 2.5rem; height: 2.5rem; margin: -1.25rem 0 0 -1.25rem;
  border-radius: 50%; font-weight: 600; background: var(--bon-fond); color: var(--texte); border: 2px solid var(--bon);
  transform: rotate(var(--angle)) translateY(-4.75rem) rotate(calc(-1 * var(--angle)));
  transition: transform var(--duree-entree) var(--courbe);
}
.legende { font-size: 0.875rem; color: var(--texte-doux); text-align: center; }
.personne { display: grid; gap: 0.75rem; padding: 1rem; background: var(--surface); border: 1px solid var(--bord); border-radius: var(--rayon); }
.personne[data-place='cercle'] { border-color: var(--bon); }
.ligne { display: flex; align-items: center; gap: 0.75rem; }
.avatar { display: grid; place-items: center; flex: none; width: 2.5rem; height: 2.5rem; border-radius: 50%; background: var(--surface-2); border: 1px solid var(--bord); font-weight: 600; }
.qui { display: grid; margin: 0; line-height: 1.3; }
.qui strong { font-weight: 600; }
.qui span { font-size: 0.875rem; color: var(--texte-doux); }
.retour { margin: 0; padding: 0.75rem 1rem; border-radius: var(--rayon); background: var(--surface-2); }
.personne[data-place='cercle'] .retour { background: var(--bon-fond); }
</style>

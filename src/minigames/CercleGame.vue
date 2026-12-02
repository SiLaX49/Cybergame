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

function placer(p: Personne, place: Place) {
  if (!places[p.id]) places[p.id] = place
}
function terminer() {
  const reussites = props.config.personnes.filter(ajuste).length
  emit('termine', { reussites, erreurs: props.config.personnes.length - reussites })
}
</script>

<template>
  <div class="cercle-jeu">
    <p class="consigne">{{ config.consigne }}</p>
    <p class="situation encadre encadre-doux">{{ config.situation }}</p>

    <div class="cercle-visuel" aria-hidden="true">
      <span class="coeur"><HeartHandshake class="icone-coeur" /></span>
      <span v-for="(p, i) in dansLeCercle" :key="p.id" class="membre" :style="{ '--angle': `${(i * 360) / Math.max(dansLeCercle.length, 1)}deg` }">
        {{ p.nom.charAt(0) }}
      </span>
    </div>
    <p class="visually-hidden" role="status">Dans ton cercle : {{ dansLeCercle.map((p) => p.nom).join(', ') || 'personne pour l’instant' }}.</p>

    <ul class="personnes">
      <li v-for="p in config.personnes" :key="p.id" class="personne carte">
        <p class="qui"><strong>{{ p.nom }}</strong> · {{ p.role }}</p>
        <div v-if="!places[p.id]" class="choix" role="group" :aria-label="p.nom">
          <button type="button" class="btn" @click="placer(p, 'cercle')">Je peux lui en parler</button>
          <button type="button" class="btn" @click="placer(p, 'dehors')">Pas pour ça</button>
        </div>
        <p v-else class="retour encadre" :class="ajuste(p) ? 'encadre-bon' : 'encadre-doux'">
          <template v-if="ajuste(p)">{{ p.explication }}</template>
          <template v-else-if="p.confiance">Tu peux aussi compter sur {{ p.nom }}. {{ p.explication }}</template>
          <template v-else>Bonne intention, mais ce n’est pas la personne la mieux placée. {{ p.explication }}</template>
        </p>
      </li>
    </ul>
    <div class="actions">
      <button type="button" class="btn btn-primaire" :disabled="!complet" @click="terminer">Continuer</button>
    </div>
  </div>
</template>

<style scoped>
.consigne { color: var(--texte-doux); }
.situation { margin: 1rem 0; }
.cercle-visuel { position: relative; width: 11rem; height: 11rem; margin: 1rem auto; border-radius: 50%; border: 3px dashed var(--bon); }
.coeur { position: absolute; inset: 0; display: grid; place-items: center; }
.icone-coeur { width: 2.5rem; height: 2.5rem; color: var(--bon); }
.membre {
  position: absolute; top: 50%; left: 50%; width: 2.4rem; height: 2.4rem; margin: -1.2rem 0 0 -1.2rem;
  display: grid; place-items: center; border-radius: 50%; font-weight: 800;
  background: var(--bon-fond); color: var(--texte); border: 2px solid var(--bon);
  transform: rotate(var(--angle)) translateY(-4.6rem) rotate(calc(-1 * var(--angle)));
}
.personnes { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 0.6rem; }
.qui { margin: 0 0 0.5rem; }
.choix { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
.retour { margin: 0; }
</style>

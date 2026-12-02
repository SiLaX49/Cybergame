<script setup lang="ts">
import { CircleCheck, DoorOpen, ShieldX, TriangleAlert } from '@lucide/vue'
import { computed, nextTick, reactive, ref } from 'vue'
import type { PermissionsConfig } from '@/content/schema'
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
const cle = (p: Permission) => `${app.value.id}-${p.id}`
const juste = (p: Permission) => (decisions[cle(p)] === 'donner') === p.necessaire
const complet = computed(() => app.value.permissions.every((p) => decisions[cle(p)]))
const initiale = computed(() => app.value.nom.trim().charAt(0).toUpperCase())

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
  <div class="videur">
    <p class="consigne">{{ config.consigne }}</p>
    <p class="badge">Client {{ index + 1 }} sur {{ config.apps.length }}</p>
    <div class="porte carte">
      <div class="client" aria-hidden="true">
        <span class="avatar">{{ initiale }}</span>
        <DoorOpen class="icone-porte" />
      </div>
      <div>
        <h3 ref="titre" tabindex="-1">{{ app.nom }} veut entrer</h3>
        <p>{{ app.description }}</p>
      </div>
    </div>
    <ul class="badges-demandes">
      <li v-for="p in app.permissions" :key="cle(p)" class="demande carte" :class="decisions[cle(p)] ? (juste(p) ? 'juste' : 'a-revoir') : ''">
        <p class="libelle">Il demande le badge <strong>{{ p.libelle }}</strong></p>
        <div v-if="!decisions[cle(p)]" class="choix" role="group" :aria-label="`Badge ${p.libelle}`">
          <button type="button" class="btn" @click="decider(p, 'donner')"><CircleCheck aria-hidden="true" class="icone-texte" /> Donner</button>
          <button type="button" class="btn" @click="decider(p, 'refuser')"><ShieldX aria-hidden="true" class="icone-texte" /> Refuser</button>
        </div>
        <p v-else class="verdict encadre" :class="juste(p) ? 'encadre-bon' : 'encadre-aide'" role="status">
          <component :is="juste(p) ? CircleCheck : TriangleAlert" aria-hidden="true" class="icone-texte" />
          <strong>{{ decisions[cle(p)] === 'donner' ? 'Donné' : 'Refusé' }}</strong>
          · {{ juste(p) ? 'bien vu' : p.necessaire ? 'il en avait besoin' : 'il n’en avait pas besoin' }} : {{ p.explication }}
        </p>
      </li>
    </ul>
    <div class="actions">
      <button type="button" class="btn btn-primaire" :disabled="!complet" @click="suivante">
        {{ derniere ? 'Terminer le mini-jeu' : 'Client suivant' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.consigne { color: var(--texte-doux); }
.porte { display: flex; gap: 1rem; align-items: center; margin: 1rem 0; }
.porte h3 { margin: 0 0 0.3rem; }
.porte p { margin: 0; }
.client { display: flex; flex-direction: column; align-items: center; gap: 0.3rem; flex: none; }
.avatar {
  display: grid; place-items: center; width: 3.5rem; height: 3.5rem; border-radius: 50%; font-size: 1.6rem; font-weight: 800;
  background: var(--primaire); color: var(--primaire-texte); animation: entree 0.4s ease-out;
}
.icone-porte { width: 1.6rem; height: 1.6rem; color: var(--texte-doux); }
.badges-demandes { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 0.6rem; }
.demande { border-left: 6px solid var(--bord-fort); }
.demande.juste { border-left-color: var(--bon); }
.demande.a-revoir { border-left-color: var(--aide); }
.libelle { margin: 0 0 0.5rem; }
.choix { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
.verdict { margin: 0; }
@keyframes entree { from { transform: translateX(-20px); opacity: 0; } to { transform: none; opacity: 1; } }
</style>

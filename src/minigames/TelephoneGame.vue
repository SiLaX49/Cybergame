<script setup lang="ts">
import { Ban, CircleCheck, ExternalLink, Flag, Link, Trash2, Users, Wrench } from '@lucide/vue'
import { computed, nextTick, ref } from 'vue'
import type { TelephoneAction, TelephoneConfig } from '@/content/schema'
import type { ResultatMinijeu } from './useAnnonce'

const props = defineProps<{ config: TelephoneConfig }>()
const emit = defineEmits<{ termine: [resultat: ResultatMinijeu] }>()

const ACTIONS: { id: TelephoneAction; libelle: string; icone: typeof Ban }[] = [
  { id: 'ouvrir', libelle: 'Ouvrir', icone: ExternalLink },
  { id: 'supprimer', libelle: 'Supprimer', icone: Trash2 },
  { id: 'bloquer', libelle: 'Bloquer', icone: Ban },
  { id: 'signaler', libelle: 'Signaler', icone: Flag },
  { id: 'montrer', libelle: 'Montrer à un adulte', icone: Users },
]

const index = ref(0)
const inspecte = ref(false)
const action = ref<TelephoneAction | null>(null)
const repare = ref(false)
const reussites = ref(0)
const erreurs = ref(0)
const retour = ref<HTMLElement | null>(null)
const ecran = ref<HTMLElement | null>(null)

const message = computed(() => props.config.messages[index.value]!)
const derniere = computed(() => index.value === props.config.messages.length - 1)
/** Texte découpé autour du lien, pour en faire un bouton « appui long ». */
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
  void nextTick(() => retour.value?.focus())
}
function reparer() {
  repare.value = true
  reussites.value += 1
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
  <div class="telephone-jeu">
    <p class="consigne">{{ config.consigne }}</p>
    <p class="badge">Message {{ index + 1 }} sur {{ config.messages.length }}</p>
    <div ref="ecran" class="mini-telephone" tabindex="-1" :aria-label="`Téléphone : message de ${message.de} dans ${message.appNom}`" role="group">
      <p class="entete"><strong>{{ message.de }}</strong> <span class="appli">{{ message.appNom }}</span></p>
      <p class="bulle">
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
      <p v-if="message.lien" class="astuce">
        <Link aria-hidden="true" class="icone-texte" />
        <template v-if="!inspecte">Touche le lien pour voir où il mène vraiment, sans l’ouvrir.</template>
        <template v-else>Adresse réelle : <strong class="adresse">{{ message.lien.reel }}</strong></template>
      </p>
      <div class="barre-actions" role="group" aria-label="Que fais-tu de ce message ?">
        <button
          v-for="a in ACTIONS"
          :key="a.id"
          type="button"
          class="action"
          :class="{ choisie: action === a.id }"
          :aria-pressed="action === a.id"
          :disabled="action !== null"
          @click="agir(a.id)"
        >
          <component :is="a.icone" aria-hidden="true" class="icone-action" />
          <span>{{ a.libelle }}</span>
        </button>
      </div>
    </div>

    <div v-if="action" ref="retour" class="retour encadre" :class="juste || repare ? 'encadre-bon' : 'encadre-aide'" tabindex="-1">
      <p v-if="juste"><CircleCheck aria-hidden="true" class="icone-texte" /> <strong>Bon geste !</strong></p>
      <p v-else-if="message.piege && !repare"><strong>Oups, c’était un piège.</strong> Pas de panique : ça se répare.</p>
      <p v-else-if="message.piege"><Wrench aria-hidden="true" class="icone-texte" /> <strong>Réparé !</strong> Réparer vite, c’est aussi un réflexe.</p>
      <p v-else><strong>Ce message était sans danger.</strong> Tu pouvais l’ouvrir.</p>
      <p>{{ message.explication }}</p>
    </div>
    <div class="actions">
      <button v-if="aReparer" type="button" class="btn btn-primaire" @click="reparer">
        <Wrench aria-hidden="true" class="icone-texte" /> Réparer : {{ message.reparation }}
      </button>
      <button v-else-if="action" type="button" class="btn btn-primaire" @click="suivant">
        {{ derniere ? 'Terminer le mini-jeu' : 'Message suivant' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.consigne { color: var(--texte-doux); }
.mini-telephone {
  max-width: 24rem; margin: 1rem auto; padding: 1rem; border-radius: 28px;
  border: 6px solid var(--bord-fort); background: var(--fond); box-shadow: var(--ombre-carte);
}
.entete { margin: 0 0 0.6rem; display: flex; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; }
.appli { color: var(--texte-doux); font-size: 0.9em; }
.bulle { background: var(--surface); border: 1px solid var(--bord); border-radius: 18px 18px 18px 4px; padding: 0.8rem 1rem; margin: 0; }
.lien {
  font: inherit; font-weight: 700; color: var(--texte); background: none; border: none; padding: 0.1em 0.15em;
  text-decoration: underline; cursor: pointer; border-radius: 4px; min-height: 0;
}
.lien:focus-visible { outline: 3px solid var(--focus); }
.astuce { font-size: 0.92em; color: var(--texte-doux); margin: 0.6rem 0; }
.adresse { color: var(--texte); word-break: break-all; }
.barre-actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(4.5rem, 1fr)); gap: 0.4rem; margin-top: 0.8rem; }
.action {
  display: flex; flex-direction: column; align-items: center; gap: 0.2rem; min-height: 64px; padding: 0.4rem;
  font: inherit; font-size: 0.85em; font-weight: 600; color: var(--texte); background: var(--surface);
  border: 2px solid var(--bord); border-radius: 14px; cursor: pointer;
}
.action:hover:not(:disabled) { border-color: var(--primaire); }
.action:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.action:disabled { cursor: default; opacity: 0.55; }
.action.choisie { opacity: 1; border-color: var(--primaire); box-shadow: inset 0 -4px 0 var(--primaire); }
.icone-action { width: 1.5rem; height: 1.5rem; }
.retour { margin: 1rem 0; }
.retour p { margin: 0.3rem 0; }
</style>

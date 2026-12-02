<script setup lang="ts">
import { Square, Volume2 } from '@lucide/vue'
import { onUnmounted, ref, watch } from 'vue'

/**
 * Lecture à voix haute par la synthèse vocale du navigateur (locale : aucune donnée ne quitte l’appareil).
 * Le bouton n’apparaît que si le navigateur sait lire.
 */
const props = defineProps<{ texte: string }>()

const synthese = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
const enCours = ref(false)

function arreter() {
  synthese?.cancel()
  enCours.value = false
}
function basculer() {
  if (!synthese) return
  if (enCours.value) {
    arreter()
    return
  }
  synthese.cancel()
  const enonce = new SpeechSynthesisUtterance(props.texte)
  enonce.lang = 'fr-FR'
  enonce.rate = 0.95
  enonce.onend = () => (enCours.value = false)
  enonce.onerror = () => (enCours.value = false)
  enCours.value = true
  synthese.speak(enonce)
}
// Le texte change (lieu suivant, version simplifiée) : on n’en lit pas un autre que celui affiché.
watch(() => props.texte, arreter)
onUnmounted(arreter)
</script>

<template>
  <button v-if="synthese" type="button" class="btn btn-discret lire" :aria-pressed="enCours" @click="basculer">
    <component :is="enCours ? Square : Volume2" aria-hidden="true" class="icone-texte" />
    {{ enCours ? 'Arrêter la lecture' : 'Écouter' }}
  </button>
</template>

<style scoped>
.lire { font-size: 0.95em; padding-inline: 0.25rem; }
</style>

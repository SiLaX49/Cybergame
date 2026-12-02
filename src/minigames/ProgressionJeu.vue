<script setup lang="ts">
/** État d’un élément du jeu : réussi, réparé après une erreur, à revoir, ou pas encore joué. */
export type EtatPastille = 'bon' | 'repare' | 'rate' | null

/**
 * Signature des jeux ludiques : une pastille par élément (message, carte, badge…), colorée selon le geste.
 * Décorative : le libellé visible dit la même chose en texte.
 */
defineProps<{ etats: EtatPastille[]; courant?: number; libelle: string }>()
</script>

<template>
  <div class="progression-jeu">
    <span class="libelle">{{ libelle }}</span>
    <ol class="pastilles" aria-hidden="true">
      <li v-for="(e, i) in etats" :key="i" class="pastille" :data-etat="e ?? 'a-venir'" :class="{ courante: i === courant && e === null }" />
    </ol>
  </div>
</template>

<style scoped>
.progression-jeu { display: flex; align-items: center; gap: 0.75rem; flex: 1 1 14rem; }
.libelle { white-space: nowrap; }
.pastilles { list-style: none; display: flex; gap: 4px; padding: 0; margin: 0; flex: 1; max-width: 16rem; }
.pastille {
  flex: 1; height: 8px; max-width: 2rem; border-radius: 4px; background: var(--bord);
  transition: background-color var(--duree-entree) var(--courbe), transform var(--duree-entree) var(--courbe);
}
.pastille.courante { background: var(--primaire); transform: scaleY(1.25); }
.pastille[data-etat='bon'] { background: var(--bon); }
.pastille[data-etat='repare'] { background: var(--aide); }
.pastille[data-etat='rate'] { background: var(--texte-doux); }
</style>

<script setup lang="ts">
import type { ImageLoupe } from './loupe-images'

/** Dessins de « La loupe ». Décoratifs pour les lecteurs d’écran : la description textuelle les double. */
defineProps<{ image: ImageLoupe }>()
</script>

<template>
  <svg viewBox="0 0 100 100" class="loupe-image" aria-hidden="true" focusable="false">
    <template v-if="image === 'portrait-ia'">
      <rect width="100" height="100" fill="var(--surface-2)" />
      <!-- Fenêtre : les montants se tordent (défaut typique d’une image générée). -->
      <rect x="71" y="7" width="24" height="38" rx="1.5" fill="var(--mer)" stroke="var(--bord-fort)" stroke-width="1.6" />
      <path d="M83 7 C 80 16, 87 22, 82 30 S 85 40, 83 45" fill="none" stroke="var(--bord-fort)" stroke-width="1.6" />
      <path d="M71 26 C 76 22, 80 31, 86 25 S 92 28, 95 24" fill="none" stroke="var(--bord-fort)" stroke-width="1.6" />
      <!-- Corps et tee-shirt -->
      <path d="M28 100 Q 28 52 50 49 Q 72 52 72 100 Z" fill="var(--primaire)" />
      <rect x="46" y="35" width="8" height="10" fill="var(--or-fond)" stroke="var(--bord-fort)" stroke-width="0.5" />
      <text x="50" y="75" text-anchor="middle" font-size="5.2" font-weight="700" fill="var(--primaire-texte)" font-family="var(--police-titres)">BNOJRU LÉOV</text>
      <!-- Bras levé et main à six doigts -->
      <path d="M32 58 Q 22 56 17 60" fill="none" stroke="var(--primaire)" stroke-width="6" stroke-linecap="round" />
      <g stroke="var(--bord-fort)" stroke-width="0.6" fill="var(--or-fond)">
        <rect x="8.5" y="41" width="2.6" height="10" rx="1.3" transform="rotate(-24 9.8 51)" />
        <rect x="11.5" y="39" width="2.6" height="11" rx="1.3" transform="rotate(-12 12.8 50)" />
        <rect x="14.5" y="38" width="2.6" height="12" rx="1.3" />
        <rect x="17.5" y="39" width="2.6" height="11" rx="1.3" transform="rotate(10 18.8 50)" />
        <rect x="20.5" y="41" width="2.6" height="10" rx="1.3" transform="rotate(22 21.8 51)" />
        <rect x="22.5" y="46" width="2.6" height="8" rx="1.3" transform="rotate(48 23.8 54)" />
        <ellipse cx="16" cy="55" rx="7" ry="6" />
      </g>
      <!-- Tête -->
      <ellipse cx="50" cy="13" rx="15" ry="10" fill="var(--texte-doux)" />
      <circle cx="50" cy="25" r="12" fill="var(--or-fond)" stroke="var(--bord-fort)" stroke-width="0.6" />
      <path d="M38 22 Q 40 10 50 11 Q 60 10 62 22 Q 56 15 50 16 Q 44 15 38 22 Z" fill="var(--texte-doux)" />
      <circle cx="45.5" cy="23" r="1.5" fill="var(--texte)" />
      <circle cx="54.5" cy="23" r="1.5" fill="var(--texte)" />
      <path d="M45.5 29.5 Q 50 32.5 54.5 29.5" fill="none" stroke="var(--texte)" stroke-width="0.9" stroke-linecap="round" />
      <!-- Boucles d’oreilles dépareillées -->
      <circle cx="37.6" cy="31" r="2" fill="var(--or)" />
      <path d="M62.4 28.5 L 65 33.5 L 59.8 33.5 Z" fill="var(--risque)" />
    </template>

    <template v-else-if="image === 'inondation-ia'">
      <rect width="100" height="62" fill="var(--surface-2)" />
      <circle cx="84" cy="10" r="5" fill="var(--or)" />
      <!-- Mairie et horloge à trois aiguilles qui coulent -->
      <path d="M30 22 L 50 8 L 70 22 Z" fill="var(--bord-fort)" />
      <rect x="32" y="22" width="36" height="38" fill="var(--surface)" stroke="var(--bord-fort)" stroke-width="1" />
      <rect x="37" y="30" width="7" height="9" fill="var(--mer)" />
      <rect x="56" y="30" width="7" height="9" fill="var(--mer)" />
      <rect x="46" y="44" width="8" height="16" fill="var(--bord-fort)" />
      <path d="M44 13 A 6 6 0 1 1 56 13 Q 54 21 51 17 Q 49 22 46 18 Q 44 17 44 13 Z" fill="var(--surface)" stroke="var(--texte)" stroke-width="0.8" />
      <path d="M50 13 L 50 9 M50 13 L 53.5 14.5 M50 13 L 46.5 11" stroke="var(--texte)" stroke-width="0.8" stroke-linecap="round" />
      <!-- Panneau aux lettres mélangées -->
      <rect x="14.5" y="34" width="1.4" height="26" fill="var(--bord-fort)" />
      <rect x="5" y="28" width="22" height="9" rx="1" fill="var(--primaire)" />
      <text x="16" y="34.3" text-anchor="middle" font-size="3.6" font-weight="700" fill="var(--primaire-texte)">RUE DLE MARIIE</text>
      <!-- Arbre -->
      <rect x="11" y="58" width="3" height="10" fill="var(--bord-fort)" />
      <circle cx="12.5" cy="54" r="8" fill="var(--bon)" />
      <!-- Voiture à moitié dans l’eau -->
      <path d="M73 64 L 75 56 Q 76 53 80 53 L 89 53 Q 92 53 93 56 L 96 64 Z" fill="var(--risque)" />
      <rect x="78" y="55.5" width="5" height="4" fill="var(--surface-2)" />
      <rect x="85" y="55.5" width="5" height="4" fill="var(--surface-2)" />
      <!-- Eau, et un reflet qui montre un clocher absent de la place -->
      <rect y="62" width="100" height="38" fill="var(--mer)" />
      <g opacity="0.55">
        <rect x="32" y="64" width="36" height="22" fill="var(--surface)" />
        <path d="M44 86 L 50 98 L 56 86 Z" fill="var(--bord-fort)" />
        <rect x="47" y="74" width="6" height="12" fill="var(--bord-fort)" />
      </g>
      <path d="M6 72 q 6 -2 12 0 M60 92 q 6 -2 12 0 M76 76 q 6 -2 12 0" fill="none" stroke="var(--surface)" stroke-width="0.8" stroke-linecap="round" />
    </template>
  </svg>
</template>

<style scoped>
.loupe-image { display: block; width: 100%; height: auto; border-radius: var(--rayon-carte); }
</style>

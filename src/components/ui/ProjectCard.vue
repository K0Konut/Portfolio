<script setup lang="ts">
import { useLocale } from '../../composables/useLocale'
import { entry, field } from '../../content/edit-state'
import type { ProjectSummary } from '../../content/types'
import BaseTag from '../ui/BaseTag.vue'
import DeviceFrame from './DeviceFrame.vue'

/* Carte de projet (design system § ProjectCard) : un seul lien, sur le titre, étendu à toute la carte.
   Au survol ou au focus, elle s'éclaircit ; pas d'ombre (design plat). Le conteneur fixe sa disposition :
   affiche collée (PosterGrid) ou tuile du bento (BentoGrid). */
defineProps<{ project: ProjectSummary }>()
const { toProject } = useLocale()
</script>

<template>
  <!-- Mode édition (architecture technique §4 bis) : la carte est une entrée, ses textes des zones -->
  <article class="card" v-bind="entry(project.id)">
    <DeviceFrame
      v-bind="field('capture', project.id)"
      :device="project.capture.device"
      :src="project.capture.src"
      :srcset="project.capture.srcset"
      sizes="(min-width: 768px) 50vw, 100vw"
      :label="project.capture.label ?? project.title"
    />
    <div class="body">
      <div class="tags" v-bind="field('type', project.id)">
        <BaseTag v-for="tag in project.tags" :key="tag">{{ tag }}</BaseTag>
      </div>
      <!-- La zone est le lien : en mode édition, sa pastille propose « Suivre le lien » -->
      <h3 class="display">
        <RouterLink :to="toProject(project)" v-bind="field('titre', project.id)">{{
          project.title
        }}</RouterLink>
      </h3>
      <p class="desc" v-bind="field('accroche', project.id)">{{ project.description }}</p>
      <p class="stack">{{ project.stack.join(' · ') }}</p>
    </div>
  </article>
</template>

<style scoped>
.card {
  position: relative;
  display: grid;
  gap: var(--space-4);
  align-content: start;
  padding: var(--space-5);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  transition:
    transform var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out);
}
.card:hover,
.card:focus-within {
  background: var(--color-surface-hover);
}
.card:has(a:focus-visible) {
  outline: var(--focus-width) solid var(--color-focus);
  outline-offset: var(--focus-offset);
}
.body {
  display: grid;
  gap: var(--space-3);
  align-content: start;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
h3 {
  margin-top: var(--space-1);
  /* Agrandi dans la grande cellule de BentoGrid */
  font-size: var(--card-title, var(--text-h3));
}
h3 a {
  color: inherit;
  text-decoration: none;
}
h3 a:focus-visible {
  outline: none;
}
h3 a::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
}
/* Mode édition : le lien ne couvre plus la carte, sinon un clic sur l'accroche modifierait le titre */
.card[data-dashility-entry] h3 a::after {
  content: none;
}
.desc {
  margin: 0;
  color: var(--color-text-muted);
}
.stack {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--color-text-subtle);
}
</style>

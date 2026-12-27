<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import StatBlock from '../../components/ui/StatBlock.vue'
import { editState, field } from '../../content/edit-state'
import { caseSections } from '../../content/projects'
import type { Project } from '../../content/types'

/* Corps d'une étude de cas, construit champ par champ (architecture technique §4) : une section par champ
   rempli, dans l'ordre du gabarit. Les textes riches viennent de Dashility, déjà filtrés (liste fermée de
   balises, texte échappé) : ils sont insérés tels quels. Mise en forme : EtudeDeCasPage (.prose). */
const props = defineProps<{ project: Project }>()
const { t } = useI18n()
// Calculé : en changeant de langue, la page garde la même instance (même slug)
const body = computed(() => props.project.body)
</script>

<template>
  <!-- Mode édition (architecture technique §4 bis) : chaque texte est une zone ; un groupe vide garde une
       zone, qui ouvre le panneau de Dashility pour y ajouter un élément -->
  <div class="prose">
    <template v-for="key in caseSections(project)" :key="key">
      <h2 :id="key">{{ t(`case.sections.${key}`) }}</h2>
      <!-- eslint-disable vue/no-v-html -->
      <div
        v-if="key === 'contexte' || key === 'besoin'"
        class="rich"
        v-bind="field(key, project.id)"
        v-html="body[key]"
      />
      <template v-else-if="key === 'methode'">
        <!-- Sans espace autour du texte : une saisie sur place reprend le contenu de la zone tel quel -->
        <p
          v-if="body.methodeIntro || editState.active"
          v-bind="field('methode_intro', project.id)"
          v-text="body.methodeIntro"
        />
        <ol>
          <li v-for="(item, i) in body.methode" :key="i">
            <strong v-bind="field(`methode.${i}.titre`, project.id)">{{ item.title }}</strong>
            <div
              class="rich"
              v-bind="field(`methode.${i}.description`, project.id)"
              v-html="item.html"
            />
          </li>
        </ol>
        <p v-if="editState.active && !body.methode.length" v-bind="field('methode', project.id)" />
      </template>
      <template v-else-if="key === 'choix'">
        <template v-for="(item, i) in body.choix" :key="i">
          <h3 v-bind="field(`choix.${i}.titre`, project.id)">{{ item.title }}</h3>
          <div
            class="rich"
            v-bind="field(`choix.${i}.description`, project.id)"
            v-html="item.html"
          />
          <small v-if="item.tradeOff">{{ t('case.tradeOff', { text: item.tradeOff }) }}</small>
        </template>
        <p v-if="editState.active && !body.choix.length" v-bind="field('choix', project.id)" />
      </template>
      <template v-else-if="key === 'resultats'">
        <div v-if="body.resultats.length" class="stats" v-bind="field('resultats', project.id)">
          <StatBlock v-for="(stat, i) in body.resultats" :key="i" v-bind="stat" :index="i" />
        </div>
        <p v-else-if="editState.active" v-bind="field('resultats', project.id)" />
        <div
          v-if="body.conclusion || editState.active"
          class="rich"
          v-bind="field('conclusion', project.id)"
          v-html="body.conclusion ?? ''"
        />
      </template>
      <template v-else>
        <ul>
          <li v-for="(item, i) in body[key as 'contraintes' | 'enseignements']" :key="i">
            <strong v-bind="field(`${key}.${i}.titre`, project.id)">{{ item.title }}</strong>
            <div
              class="rich"
              v-bind="field(`${key}.${i}.description`, project.id)"
              v-html="item.html"
            />
          </li>
        </ul>
        <p
          v-if="editState.active && !body[key as 'contraintes' | 'enseignements'].length"
          v-bind="field(key, project.id)"
        />
      </template>
      <!-- eslint-enable vue/no-v-html -->
    </template>
  </div>
</template>

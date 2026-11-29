<script setup lang="ts">
import { computed, type HTMLAttributes } from "vue";
import { cn } from "../lib/utils";

const props = defineProps<{ class?: HTMLAttributes["class"] }>();
const classes = computed(() =>
  cn("border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted", props.class),
);
</script>

<template>
  <tr data-slot="table-row" :class="classes">
    <slot />
  </tr>
</template>

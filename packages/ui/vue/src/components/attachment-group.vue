<script setup lang="ts">
import { computed, type HTMLAttributes } from "vue";
import { cn } from "../lib/utils";

const props = defineProps<{ class?: HTMLAttributes["class"] }>();
const classes = computed(() => cn("flex min-w-0 items-center gap-1", props.class));
</script>

<template>
  <div data-slot="attachment-group" :class="classes">
    <slot />
  </div>
</template>

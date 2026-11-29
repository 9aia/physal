<script setup lang="ts">
import { computed, type HTMLAttributes } from "vue";
import { cn } from "../lib/utils";

const props = defineProps<{ class?: HTMLAttributes["class"] }>();
const classes = computed(() => cn("flex flex-col gap-2 p-2", props.class));
</script>

<template>
  <div data-slot="sidebar-footer" data-sidebar="footer" :class="classes">
    <slot />
  </div>
</template>

<template>
  <main id="content" :class="$style.main" tabindex="-1">
    <slot />
  </main>
</template>

<style module lang="scss">
@use 'tools' as *;

.main {
  min-height: 100dvh;
}

.main:focus-visible {
  @include fs-focus-outline;
}
</style>

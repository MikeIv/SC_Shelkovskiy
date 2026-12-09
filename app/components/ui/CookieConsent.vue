<script setup lang="ts">
const { accepted, accept } = useCookieConsent()

/** Ссылка — тот же раздел политики, что у футера и согласий в формах. */
const policyHref = footerContacts.privacyHref

/**
 * Окно — только после гидрации. Серверный HTML статика собирает без cookie посетителя, поэтому
 * отрисованное на сервере окно расходилось бы с браузером (Vue: hydration mismatch) у тех, кто
 * уже согласился.
 */
const mounted = ref(false)

onMounted(() => {
  mounted.value = true
})
</script>

<template>
  <Teleport to="body">
    <aside
      v-if="mounted && !accepted"
      :class="$style.root"
      aria-label="Использование cookie"
    >
      <p :class="$style.text">
        Продолжая пользоваться сайтом, вы соглашаетесь с использованием
        <NuxtLink
          v-if="policyHref"
          :to="policyHref"
          :class="$style.term"
        >
          cookie
        </NuxtLink>
        <span v-else :class="$style.term">cookie</span>
      </p>
      <UiButton :class="$style.button" @click="accept">
        Хорошо
      </UiButton>
    </aside>
  </Teleport>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: fixed;
  bottom: var(--fs-space-4);
  left: 50%;
  z-index: z('notice');
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  width: calc(100% - var(--fs-space-4));
  max-width: rem(627);
  padding: var(--fs-space-3);
  border-radius: var(--fs-radius-3xl);
  background-color: var(--fs-color-white);
  box-shadow: 0 0 rem(80) rgba(172, 172, 172, 0.25);
  transform: translateX(-50%);

  @include from-tablet {
    flex-direction: row;
    align-items: center;
  }
}

.text {
  margin: 0;
  @include fs-type(var(--fs-font-sans), var(--fs-text-md-size), 400, 1.25);
}

.term {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: rem(2);

  &:focus-visible {
    @include fs-focus-outline;
  }
}

.button {
  @include from-tablet {
    flex: none;
  }
}
</style>

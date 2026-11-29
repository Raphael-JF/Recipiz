<template>
  <div id="form">
    <h1>Connexion</h1>
    <button @click="login">Se connecter avec Authelia</button>
    <RouterLink :to="{ path: '/register', query: { redirect: $route.query.redirect } }">
      Je n'ai pas de compte
    </RouterLink>
  </div>
</template>

<script>
export default {
  methods: {
    login() {
      const params = new URLSearchParams({ redirect: this.$route.query.redirect || '/' })
      window.location.assign('/api/auth/login?' + params)
    }
  }
}
</script>

<style scoped>
#form { display: flex; flex-direction: column; gap: 1rem; max-width: 380px; width: 100%; align-self: center; }
</style>

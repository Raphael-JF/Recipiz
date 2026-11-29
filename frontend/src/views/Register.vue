<template>
  <div id="form">
    <form @submit.prevent="register">
      <h1>Inscription</h1>
      <p v-if="error" role="alert">{{ error }}</p>
      <label>Nom d'utilisateur
        <input v-model.trim="username" required autofocus autocomplete="username"
          minlength="3" maxlength="30" pattern="[a-z0-9][a-z0-9_.\-]{2,29}" />
      </label>
      <label>Mot de passe
        <input v-model="password" type="password" required autocomplete="new-password"
          minlength="12" maxlength="128" />
      </label>
      <button :disabled="loading" type="submit">{{ loading ? 'Chargement...' : "S'inscrire" }}</button>
    </form>
    <RouterLink :to="{ path: '/login', query: { redirect: $route.query.redirect } }">J'ai déjà un compte</RouterLink>
    <p class="message">Conservez votre mot de passe : sans adresse e-mail, sa récupération ne sera pas automatique.</p>
  </div>
</template>

<script>
import api from '../services/api'
export default {
  data() { return { username: '', password: '', loading: false, error: '' } },
  methods: {
    async register() {
      if (this.loading) return
      this.loading = true
      this.error = ''
      try {
        await api.post('/auth/register', { username: this.username, password: this.password })
        this.password = ''
        this.$router.push({ path: '/login', query: { redirect: this.$route.query.redirect } })
      } catch (err) {
        this.error = err.response?.data?.error || 'Inscription indisponible.'
      } finally { this.loading = false }
    }
  }
}
</script>

<style scoped>
#form, form, label { display: flex; flex-direction: column; gap: .8rem; }
#form { width: 100%; max-width: 380px; align-self: center; }
input { width: 100%; box-sizing: border-box; padding: .7rem; border: 1px solid #888; border-radius: 5px; font: inherit; }
.message { font-size: .9rem; }
</style>

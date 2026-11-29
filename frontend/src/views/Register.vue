<template>
  <div id="form">
    <form @submit.prevent="register">
      <h1>Inscription</h1>
      <p v-if="error" role="alert">{{ error }}</p>
      <label>Nom d'utilisateur<input v-model.trim="username" required autocomplete="username" :disabled="sent" minlength="3" maxlength="30" /></label>
      <label>Adresse e-mail<input v-model.trim="email" type="email" required autocomplete="email" :disabled="sent" /></label>
      <template v-if="sent">
        <p>Un code de vérification a été envoyé à ton adresse e-mail.</p>
        <label>Code<input v-model.trim="code" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" /></label>
        <label>Mot de passe<input v-model="password" type="password" required autocomplete="new-password" minlength="12" maxlength="128" /></label>
      </template>
      <button :disabled="loading" type="submit">{{ sent ? "S'inscrire" : 'Envoyer le code' }}</button>
      <button v-if="sent" type="button" @click="sent = false; code = ''; password = ''">Changer d'adresse</button>
    </form>
    <RouterLink :to="{ path: '/login', query: { redirect: $route.query.redirect } }">J'ai déjà un compte</RouterLink>
  </div>
</template>

<script>
import api from '../services/api'
export default {
  data() { return { username: '', email: '', password: '', code: '', sent: false, loading: false, error: '' } },
  methods: {
    async register() {
      if (this.loading) return
      this.loading = true
      this.error = ''
      try {
        await api.post('/auth/register', {
          action: this.sent ? 'finish' : 'start',
          username: this.username, email: this.email,
          ...(this.sent ? { password: this.password, code: this.code } : {})
        })
        if (this.sent) {
          this.password = ''
          this.$router.push({ path: '/login', query: { redirect: this.$route.query.redirect } })
        } else this.sent = true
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
</style>

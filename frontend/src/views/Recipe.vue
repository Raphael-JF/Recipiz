<template>
  <p v-if="loading">Chargement...</p>
  <div v-else class="recipe-view">
    <section class="actions">
      <button id="back" class="secondary" @click="$router.push('/')">← Retour</button>
      <button v-if="canEdit" class="secondary" @click=editRecipe>
        <SquarePen :size="20" /> 
        <span>Modifier</span>
      </button>
      <DeleteButton v-if="canEdit" @click="deleteRecipe" doText />
    </section>

    <section>
      <h1>{{ recipe.title }}</h1>
      
      <div class="tags">
        <a v-for="(tag, index) in recipe.tags" 
          :key="index"
          :href="`/tag/${tag.tag_id}`"
        >
          {{ tag.name }}
        </a>
      </div>
    </section>
    
    <section>
      <p v-if="recipe.description">&laquo <i>{{ recipe.description }}</i> &raquo</p>
      <p v-else><i>Aucune description fournie</i></p>
    </section>

    <section>
      <h2>Ingrédients</h2>
      <IngredientList :ingredients="recipe.ingredients" link-ingredients />
    </section>

    <section>
      <h2>Instructions</h2>
      <p v-if="!recipe.instructions">Aucune instruction fournie</p>
      <ul v-else>
        <li v-for="(instruction, index) in recipe.instructions" :key="index">
          {{ instruction.text }}
        </li>
      </ul>
    </section>
  </div>
</template>

<script>
import api from '../services/api'
import { auth } from '../auth'
import IngredientList from '../components/IngredientList.vue'
import DeleteButton from '../components/DeleteButton.vue' 
import { SquarePen } from 'lucide-vue-next'

export default {
  components: {
    IngredientList,
    DeleteButton,
    SquarePen
  },
  data() {
    return {
      recipe: null,
      loading: true
    }
  },
  computed: {
    canEdit() {
      return !!auth.user_data && (auth.user_data.isAdmin || auth.user_data.user_id === this.recipe?.owner_id)
    }
  },
  methods: {
    async deleteRecipe() {
      if (!confirm('Supprimer cette recette ?')) return

      const id = this.$route.params.id
      await api.delete(`/recipes/${id}`)
      this.$router.push('/')
    },
    async editRecipe() {
        const id = this.$route.params.id
        this.$router.push(`/recipe/${id}/edit`)
      }
    },
  mounted() {
    const id = this.$route.params.id

    api.get(`/recipes/${id}`).then((res) => {
      this.recipe = res.data
      this.loading = false
    }).catch(() => {
      this.loading = false
      alert('Recette introuvable')
    })
  }
}
</script>

<style scoped>

.recipe-view {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}



#back {
  margin-right: auto;
}

.tags {
  display: flex;
  gap: 0.5rem;
}

.tags a {
  background-color: #e2e8f0;
  color: #1e293b;
  padding: 0.2rem 0.5rem;
  border-radius: 50rem;
  text-decoration: none;
}

.tags a:hover {
  background-color: #cbd5e1;
}
</style>

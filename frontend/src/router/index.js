import { createRouter, createWebHistory } from 'vue-router'
import { auth, fetchUser } from '@/auth'
import Recipes from '../views/Recipes.vue'
import EditRecipe from '../views/EditRecipe.vue'
import Recipe from '../views/Recipe.vue'
import { auth, fetchUser, login } from '@/auth'
// import Ingredient from '../views/Ingredient.vue'
import NotFound from '@/views/NotFound.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/:pathMatch(.*)*',
      name: 'NotFound',
      component: NotFound
    },
    { 
      path: '/', 
      name: "Recipes",
      component: Recipes
    },
    { 
      path: '/recipe/:id',
      name: 'ShowRecipe',
      component: Recipe 
    },
    {
      path: '/recipe/:id/edit',
      name: 'EditRecipe',
      component: EditRecipe,
      props: route => ({
        id: route.params.id
      }),
      meta: { 
        requiresAuth: true, 
        authRedirect: to => `/recipe/${to.params.id}`
      }
    },
    {
      path: '/recipe/new',
      name: 'NewRecipe',
      component: EditRecipe,
      props: {
        id: null
      },
      meta: { requiresAuth: true }
    },
    // { path: '/ingredients',
    //   name: 'Ingredients',
    //   component: Ingredients
    // },
    // { path: '/ingredients/:id', 
    //   name: 'ShowIngredient', 
    //   component: Ingredient 
    // }
  ]
})


router.beforeEach(async (to) => {
  if (!auth.loaded) {
    await fetchUser()
  }

  if (to.meta.requiresAuth && !auth.user_data) {
    login()
    return false
  }
})

export default router

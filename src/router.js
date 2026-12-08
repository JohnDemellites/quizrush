import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import HostBuilder from './views/HostBuilder.vue'
import HostRoom from './views/HostRoom.vue'
import JoinView from './views/JoinView.vue'
import ResultsView from './views/ResultsView.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/host', name: 'host', component: HostBuilder },
    { path: '/host/:code', name: 'host-room', component: HostRoom },
    { path: '/join', name: 'join', component: JoinView },
    { path: '/join/:code', name: 'join-code', component: JoinView },
    { path: '/results/:code', name: 'results', component: ResultsView },
  ],
})

<template>
  <main class="home">
    <section class="stage">
      <h1 class="logo">
        <img :src="logo" alt="QuizRush. Follow the trail to the chest." />
      </h1>
      <div class="actions">
        <router-link class="btn solid" to="/host">Host a hunt</router-link>
        <router-link class="btn join" to="/join">Join the hunt</router-link>
      </div>
    </section>
    <HunterMark class="home-hunter" />
  </main>
</template>

<script setup>
import HunterMark from '../components/HunterMark.vue'
import logo from '../assets/logo.png'
</script>

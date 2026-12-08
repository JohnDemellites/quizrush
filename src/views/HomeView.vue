<template>
  <main class="home">
    <section class="stage">
      <p class="brand">QuizRush</p>
      <h1>The room answers at once.</h1>
      <p class="lede">Write the questions, share one link, and let the clock pick the winner.</p>
      <div class="actions">
        <router-link class="btn solid" to="/host">Host a quiz</router-link>
        <router-link class="btn ghost" to="/join">Join a game</router-link>
      </div>
    </section>
    <div class="field" aria-hidden="true">
      <div class="slab coral"><ShapeMark name="triangle" /></div>
      <div class="slab cobalt"><ShapeMark name="diamond" /></div>
      <div class="slab sun"><ShapeMark name="circle" /></div>
      <div class="slab pine"><ShapeMark name="square" /></div>
    </div>
  </main>
</template>

<script setup>
import ShapeMark from '../components/ShapeMark.vue'
</script>

<template>
  <section class="standings">
    <h2>Full rankings</h2>
    <table>
      <thead>
        <tr>
          <th>Place</th>
          <th>Name</th>
          <th>Score</th>
          <th>Correct</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="player in players" :key="player.nickname">
          <td>{{ player.rank }}</td>
          <td>{{ player.nickname }}</td>
          <td>{{ player.score }}</td>
          <td>{{ player.correctCount || 0 }}/{{ questionCount }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<script setup>
defineProps({
  players: { type: Array, required: true },
  questionCount: { type: Number, required: true },
})
</script>

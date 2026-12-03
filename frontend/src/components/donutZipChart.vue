<!-- Doughnut chart of clients by zip code (dashboard) -->
<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { Chart, registerables, Colors } from 'chart.js';

Chart.register(...registerables, Colors);

const props = defineProps({
  label: { type: Array, default: () => [] },
  chartData: { type: Array, default: () => [] }
});

const canvas = ref(null);
let chart = null;

function render() {
  chart?.destroy();
  chart = new Chart(canvas.value, {
    type: 'doughnut',
    data: {
      labels: props.label,
      datasets: [{ borderWidth: 1, data: props.chartData }]
    },
    options: {
      plugins: {
        legend: { display: true, position: 'bottom' },
        title: { display: true, text: 'Clients by Zip Code' }
      },
      responsive: true,
      maintainAspectRatio: true
    }
  });
}

onMounted(render);
watch(() => [props.label, props.chartData], render);
onBeforeUnmount(() => chart?.destroy());
</script>

<template>
  <div class="w-1/2">
    <canvas ref="canvas" class="p-10" role="img" aria-label="Clients by zip code chart"></canvas>
  </div>
</template>

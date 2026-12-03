<!-- Bar chart of event attendance (dashboard) -->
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
  chart?.destroy(); // a canvas can only hold one chart
  chart = new Chart(canvas.value, {
    type: 'bar',
    data: {
      labels: props.label,
      datasets: [{ borderWidth: 1, data: props.chartData }]
    },
    options: {
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 1 } },
        x: { grid: { display: false } }
      },
      plugins: {
        legend: { display: false },
        title: { display: true, text: 'Attendance Chart' }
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
  <div>
    <canvas ref="canvas" class="p-10" role="img" aria-label="Event attendance bar chart"></canvas>
  </div>
</template>

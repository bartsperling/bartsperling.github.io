const bericht = document.querySelector('[role=status]');
try {
  await import('./start.js');
  bericht.remove();
} catch (fout) {
  bericht.textContent = 'Laden mislukt. Vernieuw de pagina om het opnieuw te proberen.';
  console.error(fout);
}

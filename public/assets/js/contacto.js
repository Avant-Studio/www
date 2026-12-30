// contacto.html#software, #web… llega con el asunto del correo ya puesto
(function () {
  const temas = { software: 'Software y digitalización', identidad: 'Identidad y branding', audiovisual: 'Audiovisual', web: 'Web', piloto: 'Avant Knowledge' };
  const pon = () => { const t = temas[location.hash.slice(1)]; if (t) document.querySelectorAll('[data-correo]').forEach(a => { a.href = 'mailto:hola@avantstudio.es?subject=' + encodeURIComponent('Consulta: ' + t); }); };
  pon(); addEventListener('hashchange', pon);
})();

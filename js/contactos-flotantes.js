(function () {
  'use strict';

  var grupo = document.querySelector('.grupo-contacto-whatsapp');
  var boton = grupo ? grupo.querySelector('.boton-whatsapp-flotante') : null;
  if (!grupo || !boton) { return; }

  var dispositivoConHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  var activarPorPuntero = false;
  var cerrarPorEscape = false;

  function establecerAbierto(abierto) {
    boton.setAttribute('aria-expanded', String(abierto));
    grupo.classList.toggle('is-open', abierto);
  }

  boton.addEventListener('pointerdown', function () {
    activarPorPuntero = true;
  });

  boton.addEventListener('pointerup', function () {
    window.setTimeout(function () { activarPorPuntero = false; }, 0);
  });

  boton.addEventListener('pointercancel', function () {
    activarPorPuntero = false;
  });

  boton.addEventListener('click', function () {
    if (dispositivoConHover.matches) {
      establecerAbierto(true);
      return;
    }
    establecerAbierto(boton.getAttribute('aria-expanded') !== 'true');
  });

  grupo.addEventListener('mouseenter', function () {
    if (dispositivoConHover.matches) { establecerAbierto(true); }
  });

  grupo.addEventListener('mouseleave', function () {
    if (dispositivoConHover.matches && !grupo.contains(document.activeElement)) {
      establecerAbierto(false);
    }
  });

  grupo.addEventListener('focusin', function (evento) {
    if (!activarPorPuntero && !cerrarPorEscape &&
        (dispositivoConHover.matches || evento.target.matches(':focus-visible'))) {
      establecerAbierto(true);
    }
  });

  grupo.addEventListener('focusout', function (evento) {
    if (!grupo.contains(evento.relatedTarget)) { establecerAbierto(false); }
  });

  document.addEventListener('click', function (evento) {
    if (!grupo.contains(evento.target)) { establecerAbierto(false); }
  });

  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && boton.getAttribute('aria-expanded') === 'true') {
      cerrarPorEscape = true;
      establecerAbierto(false);
      boton.focus({ preventScroll: true });
      cerrarPorEscape = false;
    }
  });
})();

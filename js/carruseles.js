/* ==========================================================================
   Sociedad de Fomento Villa San Luis — Carruseles
   - Instalaciones: carruseles de imágenes dentro de cada tarjeta
   - Salón: galería con scroll-snap nativo en tablet y mobile
   - Galería: desktop muestra anterior / actual / siguiente; mobile y tablet usan scroll-snap
   Funciona con teclado (← →) y deslizando el dedo en pantallas táctiles.
   ========================================================================== */
(function () {
  'use strict';

  var UMBRAL_SWIPE = 50; // px mínimos de desplazamiento horizontal para contar como swipe

  /* Reinicia la animación de entrada de la diapositiva que aparece */
  function animarEntrada(el) {
    el.classList.remove('carrusel-entrando');
    void el.offsetWidth; // fuerza reflow para poder repetir la animación
    el.classList.add('carrusel-entrando');
    el.addEventListener('animationend', function fin() {
      el.classList.remove('carrusel-entrando');
      el.removeEventListener('animationend', fin);
    });
  }

  /* Swipe táctil + flechas del teclado sobre el contenedor del carrusel */
  function agregarInteraccion(contenedor, anterior, siguiente) {
    var x0 = 0, y0 = 0, punteroActivo = null;

    function finalizarSwipe(x1, y1) {
      var dx = x1 - x0;
      var dy = y1 - y0;
      if (Math.abs(dx) > UMBRAL_SWIPE && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) { siguiente(); } else { anterior(); }
      }
    }

    if (window.PointerEvent) {
      contenedor.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'touch' || e.target.closest('button')) { return; }
        punteroActivo = e.pointerId;
        x0 = e.clientX;
        y0 = e.clientY;
      }, { passive: true });
      contenedor.addEventListener('pointerup', function (e) {
        if (e.pointerId !== punteroActivo) { return; }
        punteroActivo = null;
        finalizarSwipe(e.clientX, e.clientY);
      }, { passive: true });
      contenedor.addEventListener('pointercancel', function () { punteroActivo = null; }, { passive: true });
    } else {
      contenedor.addEventListener('touchstart', function (e) {
        if (e.target.closest('button')) { return; }
        x0 = e.changedTouches[0].clientX;
        y0 = e.changedTouches[0].clientY;
      }, { passive: true });
      contenedor.addEventListener('touchend', function (e) {
        if (e.changedTouches.length) { finalizarSwipe(e.changedTouches[0].clientX, e.changedTouches[0].clientY); }
      }, { passive: true });
    }

    contenedor.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { anterior(); }
      if (e.key === 'ArrowRight') { siguiente(); }
    });
  }

  function iniciarControlesScroll() {
    var configuraciones = {
      'controles-carrusel-salon': {
        pista: '.contenedor-cards-salon',
        diapositiva: '.card-salon'
      },
      'controles-carrusel-detalles': {
        pista: '.pista-cards-detalles-salon',
        diapositiva: '.card-detalle-salon',
        pasoTablet: 2
      },
      'controles-carrusel-galeria': {
        pista: '.carrusel-galeria ul',
        diapositiva: 'li'
      }
    };

    document.addEventListener('click', function (evento) {
      var boton = evento.target.closest('.boton-control-carrusel');
      var controles = boton ? boton.closest('.controles-carrusel') : null;
      var configuracion = null;

      if (controles) {
        Object.keys(configuraciones).some(function (clase) {
          if (!controles.classList.contains(clase)) { return false; }
          configuracion = configuraciones[clase];
          return true;
        });
      }

      if (!boton || !configuracion) { return; }

      if (controles.classList.contains('controles-carrusel-galeria') &&
          !window.matchMedia('(max-width: 1279px)').matches) {
        var carruselGaleria = controles.parentElement.querySelector('.carrusel-galeria');
        var flechaGaleria = carruselGaleria ? carruselGaleria.querySelector(
          boton.classList.contains('siguiente') ? '.flecha-der-carrusel' : '.flecha-izq-carrusel'
        ) : null;
        if (flechaGaleria) { flechaGaleria.click(); }
        return;
      }

      var pista = controles.parentElement.querySelector(configuracion.pista);
      var diapositivas = pista ? Array.prototype.slice.call(pista.querySelectorAll(configuracion.diapositiva)) : [];
      if (!pista || diapositivas.length < 2) { return; }

      var rectPista = pista.getBoundingClientRect();
      var paddingInicio = parseFloat(window.getComputedStyle(pista).paddingLeft) || 0;
      var inicio = rectPista.left + paddingInicio;
      var indiceActual = 0;
      var distancia = Infinity;

      diapositivas.forEach(function (diapositiva, indice) {
        var distanciaActual = Math.abs(diapositiva.getBoundingClientRect().left - inicio);
        if (distanciaActual < distancia) {
          distancia = distanciaActual;
          indiceActual = indice;
        }
      });

      var direccion = boton.classList.contains('siguiente') ? 1 : -1;
      var cantidad = configuracion.pasoTablet && window.matchMedia('(min-width: 768px) and (max-width: 1279px)').matches ?
        configuracion.pasoTablet : 1;
      var indiceInicio = cantidad > 1 ? Math.floor(indiceActual / cantidad) * cantidad : indiceActual;
      var indiceDestino = (indiceInicio + direccion * cantidad + diapositivas.length) % diapositivas.length;
      var rectDiapositiva = diapositivas[indiceDestino].getBoundingClientRect();
      var left = pista.scrollLeft + rectDiapositiva.left - rectPista.left - paddingInicio;
      var reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      pista.scrollTo({ left: left, behavior: reducir ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Instalaciones ---------- */
  function iniciarInstalaciones(carrusel) {
    var pista = carrusel.querySelector('.pista-imagenes-instalacion');
    var imagenes = pista ? Array.prototype.slice.call(pista.querySelectorAll('.imagen-card-instalaciones')) : [];
    var btnAnterior = carrusel.querySelector('.control-imagen-anterior');
    var btnSiguiente = carrusel.querySelector('.control-imagen-siguiente');
    var actual = 0;

    if (!pista || imagenes.length < 2 || !btnAnterior || !btnSiguiente) { return; }

    function irSlide(indice) {
      actual = (indice + imagenes.length) % imagenes.length;
      var left = actual * pista.clientWidth;
      actualizarControles();
      pista.scrollLeft = left;
    }

    function actualizarControles() {
      btnAnterior.hidden = actual === 0;
      btnSiguiente.hidden = actual === imagenes.length - 1;
    }

    pista.addEventListener('scroll', function () {
      actual = Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth));
      actualizarControles();
    }, { passive: true });

    actualizarControles();
    btnAnterior.addEventListener('click', function () { irSlide(actual - 1); });
    btnSiguiente.addEventListener('click', function () { irSlide(actual + 1); });
    carrusel.addEventListener('keydown', function (evento) {
      if (evento.key === 'ArrowLeft') {
        evento.preventDefault();
        irSlide(actual - 1);
      }
      if (evento.key === 'ArrowRight') {
        evento.preventDefault();
        irSlide(actual + 1);
      }
    });
  }

  /* ---------- Galería ---------- */
  function iniciarGaleria(carrusel) {
    var lista = carrusel.querySelector('ul');
    var items = Array.prototype.slice.call(carrusel.querySelectorAll('ul > li'));
    var btnAnterior = carrusel.querySelector('.flecha-izq-carrusel');
    var btnSiguiente = carrusel.querySelector('.flecha-der-carrusel');
    if (items.length < 2 || !lista) { return; }

    // En mobile y tablet la lista se desplaza de forma nativa, con snap por imagen.
    if (window.matchMedia('(max-width: 1279px)').matches) {
      var actualScroll = 0;
      items.forEach(function (item) { item.classList.remove('is-previa', 'is-siguiente'); });

      function indiceMasCercano() {
        var centroLista = lista.getBoundingClientRect().left + lista.clientWidth / 2;
        var masCercano = 0;
        var distanciaMinima = Infinity;
        items.forEach(function (item, indice) {
          var rect = item.getBoundingClientRect();
          var distancia = Math.abs(rect.left + rect.width / 2 - centroLista);
          if (distancia < distanciaMinima) {
            distanciaMinima = distancia;
            masCercano = indice;
          }
        });
        return masCercano;
      }

      function irImagen(indice) {
        actualScroll = (indice + items.length) % items.length;
        var reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var left = lista.scrollWidth - lista.clientWidth;
        if (actualScroll < items.length - 1) {
          var rectLista = lista.getBoundingClientRect();
          var rectItem = items[actualScroll].getBoundingClientRect();
          var paddingInicio = parseFloat(window.getComputedStyle(lista).paddingLeft) || 0;
          left = lista.scrollLeft + rectItem.left - rectLista.left - paddingInicio;
        }
        lista.scrollTo({ left: left, behavior: reducir ? 'auto' : 'smooth' });
      }
      lista.addEventListener('scroll', function () {
        actualScroll = indiceMasCercano();
      }, { passive: true });
      carrusel.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); irImagen(actualScroll - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); irImagen(actualScroll + 1); }
      });
      return;
    }

    if (!btnAnterior || !btnSiguiente) { return; }

    var actual = 0;
    function render() {
      var n = items.length;
      var previa = (actual - 1 + n) % n;
      var siguiente = (actual + 1) % n;
      items.forEach(function (li, i) {
        li.classList.toggle('is-activa', i === actual);
        li.classList.toggle('is-previa', i === previa);
        li.classList.toggle('is-siguiente', i === siguiente);
      });
      btnAnterior.hidden = actual === 0;
      btnSiguiente.hidden = actual === n - 1;
      animarEntrada(items[actual]);
    }
    function ir(indice) { actual = (indice + items.length) % items.length; render(); }
    function anterior() { ir(actual - 1); }
    function siguiente() { ir(actual + 1); }
    btnAnterior.addEventListener('click', anterior);
    btnSiguiente.addEventListener('click', siguiente);
    agregarInteraccion(carrusel, anterior, siguiente);
    render();
  }

    /* ---------- Montaje responsive ----------
     Los carruseles reorganizan el DOM según el ancho de pantalla. Para que
     el cambio de breakpoint (rotar el dispositivo, redimensionar la ventana)
     no deje la estructura vieja, se guarda una copia limpia de cada carrusel
     y se reconstruye cuando cambia el modo. */
  function montarResponsive(selector, iniciar, consultas) {
    var mqls = consultas.map(function (q) { return window.matchMedia(q); });

    function modoActual() {
      return mqls.map(function (m) { return m.matches ? '1' : '0'; }).join('');
    }

    document.querySelectorAll(selector).forEach(function (el) {
      var original = el.cloneNode(true); // copia limpia, antes de tocar el DOM
      var vigente = el;
      var modo = modoActual();
      iniciar(vigente);

      function reconstruir() {
        var nuevoModo = modoActual();
        if (nuevoModo === modo) { return; }
        modo = nuevoModo;
        var nuevo = original.cloneNode(true);
        vigente.parentNode.replaceChild(nuevo, vigente);
        vigente = nuevo;
        iniciar(vigente);
      }

      mqls.forEach(function (m) {
        if (m.addEventListener) { m.addEventListener('change', reconstruir); }
        else { m.addListener(reconstruir); } // Safari viejo
      });
    });
  }

  function iniciarModalSalon() {
    var pista = document.querySelector('.contenedor-cards-salon');
    var dialogo = document.querySelector('.modal-imagen-salon');
    var imagenAmpliada = dialogo ? dialogo.querySelector('.imagen-ampliada-salon') : null;
    var btnCerrar = dialogo ? dialogo.querySelector('.cerrar-modal-salon') : null;
    var btnAnterior = dialogo ? dialogo.querySelector('.imagen-modal-anterior') : null;
    var btnSiguiente = dialogo ? dialogo.querySelector('.imagen-modal-siguiente') : null;
    var imagenesActuales = [];
    var indiceActual = 0;
    var posicionScroll = null;

    if (!pista || !dialogo || !imagenAmpliada || !btnCerrar || !btnAnterior || !btnSiguiente ||
        typeof dialogo.showModal !== 'function') { return; }

    function restaurarScroll() {
      if (posicionScroll) {
        window.scrollTo(posicionScroll.x, posicionScroll.y);
      }
    }

    function actualizarImagen() {
      var imagen = imagenesActuales[indiceActual];
      imagenAmpliada.src = imagen.currentSrc || imagen.src;
      imagenAmpliada.alt = imagen.alt;
      btnAnterior.hidden = imagenesActuales.length < 2;
      btnSiguiente.hidden = imagenesActuales.length < 2;
      animarEntrada(imagenAmpliada);
    }

    function irImagen(indice) {
      indiceActual = (indice + imagenesActuales.length) % imagenesActuales.length;
      actualizarImagen();
    }

    function anterior() { irImagen(indiceActual - 1); }
    function siguiente() { irImagen(indiceActual + 1); }

    function grupoDeImagen(imagen) {
      var cardSalon = imagen.closest('.card-salon');
      if (cardSalon) {
        return {
          imagenes: Array.prototype.slice.call(pista.querySelectorAll('.card-salon img')),
          indice: Array.prototype.indexOf.call(pista.querySelectorAll('.card-salon img'), imagen)
        };
      }

      var pistaInstalacion = imagen.closest('.pista-imagenes-instalacion');
      if (pistaInstalacion) {
        var imagenesInstalacion = Array.prototype.slice.call(pistaInstalacion.querySelectorAll('.imagen-card-instalaciones'));
        return { imagenes: imagenesInstalacion, indice: imagenesInstalacion.indexOf(imagen) };
      }

      var galeria = imagen.closest('.seccion-galeria');
      if (galeria) {
        var imagenesGaleria = Array.prototype.slice.call(galeria.querySelectorAll('.img-galeria'));
        return { imagenes: imagenesGaleria, indice: imagenesGaleria.indexOf(imagen) };
      }

      var mediaIntroduccion = imagen.closest('.media-introduccion');
      if (mediaIntroduccion) {
        var imagenesIntroduccion = Array.prototype.slice.call(mediaIntroduccion.querySelectorAll('img'));
        return { imagenes: imagenesIntroduccion, indice: imagenesIntroduccion.indexOf(imagen) };
      }

      return { imagenes: [imagen], indice: 0 };
    }

    function abrirImagen(imagen) {
      var grupo = grupoDeImagen(imagen);
      if (grupo.indice < 0 || !grupo.imagenes.length) { return; }

      imagenesActuales = grupo.imagenes;
      indiceActual = grupo.indice;
      posicionScroll = { x: window.scrollX, y: window.scrollY };
      actualizarImagen();
      dialogo.showModal();
      btnCerrar.focus({ preventScroll: true });
      restaurarScroll();
    }

    function cerrarDialogo() {
      if (dialogo.open) { dialogo.close(); }
    }

    document.querySelectorAll(
      '.media-introduccion img, .imagen-card-instalaciones, .img-galeria'
    ).forEach(function (imagen) {
      imagen.tabIndex = 0;
      imagen.setAttribute('role', 'button');
      imagen.setAttribute('aria-label', 'Ampliar imagen: ' + imagen.alt);
    });

    document.addEventListener('click', function (evento) {
      var imagen = evento.target.closest(
        '.media-introduccion img, .card-salon img, .imagen-card-instalaciones, .img-galeria'
      );
      if (!imagen) { return; }

      evento.preventDefault();
      abrirImagen(imagen);
    });

    document.addEventListener('keydown', function (evento) {
      var imagen = evento.target.closest(
        '.media-introduccion img, .imagen-card-instalaciones, .img-galeria'
      );
      if (!imagen || (evento.key !== 'Enter' && evento.key !== ' ')) { return; }
      evento.preventDefault();
      abrirImagen(imagen);
    });

    btnAnterior.addEventListener('click', anterior);
    btnSiguiente.addEventListener('click', siguiente);
    btnCerrar.addEventListener('click', function () {
      cerrarDialogo();
    });

    agregarInteraccion(dialogo, anterior, siguiente);

    dialogo.addEventListener('keydown', function (evento) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        cerrarDialogo();
      }
    });

    dialogo.addEventListener('cancel', function (evento) {
      evento.preventDefault();
      cerrarDialogo();
    });

    dialogo.addEventListener('click', function (evento) {
      if (evento.target === dialogo) { cerrarDialogo(); }
    });

    dialogo.addEventListener('close', function () {
      restaurarScroll();
      posicionScroll = null;
      imagenesActuales = [];
      indiceActual = 0;
      imagenAmpliada.removeAttribute('src');
      imagenAmpliada.alt = '';
    });
  }

  function animarIntroduccion() {
    var seccion = document.querySelector('.seccion-introduccion');
    var elementos = seccion ? Array.prototype.slice.call(seccion.querySelectorAll(
      '.introduccion .eyebrow-seccion, .introduccion h2, .introduccion p, .media-introduccion .img-lateral-seccion, .media-introduccion .img-secundaria-introduccion'
    )) : [];
    var movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!seccion || !elementos.length || movimientoReducido || typeof window.IntersectionObserver !== 'function') { return; }

    elementos.forEach(function (elemento) {
      elemento.classList.add('elemento-scroll-pendiente');
    });

    var observer = new IntersectionObserver(function (entradas) {
      if (entradas.some(function (entrada) { return entrada.isIntersecting; })) {
        elementos.forEach(function (elemento) {
          elemento.classList.add('elemento-scroll-visible');
        });
        observer.unobserve(seccion);
      }
    }, { threshold: 0.15 });

    observer.observe(seccion);
  }

  function animarTitulosYDescripciones() {
    var tarjetas = '.card-quienes-somos, .card-instalaciones';
    var contenedoresTarjetas = tarjetas + ', .card-salon, .card-detalle-salon';
    var elementos = Array.prototype.slice.call(document.querySelectorAll(
      '.encabezado > .logo, .encabezado > .titulo-navbar, .encabezado .nav-bar .icono-menu, ' +
      '.hero .img-hero, .hero .hero-content .titulo-hero, .hero .hero-content .subtitulo-hero, .hero .hero-bottom .cta-scroll, ' +
      'main > section:not(.hero):not(.seccion-introduccion) .eyebrow-seccion, main > section:not(.hero):not(.seccion-introduccion) h2, ' +
      'main > section:not(.hero):not(.seccion-introduccion) h3, main > section:not(.hero):not(.seccion-introduccion) p, ' +
      tarjetas + ', main > section.seccion-salon .items-comodidades-salon, ' +
      'main > section.seccion-introduccion .historia-institucion, main > section.seccion-introduccion .pilar-introduccion, ' +
      'main > section.seccion-ubicacion .mapa-ubicacion, main > section.seccion-formulario .img-cuestionario, ' +
      'main > section.seccion-formulario form, .footer > .redes-footer, .footer > .menu-footer, ' +
      '.footer > .contacto-footer, .footer > .copyright'
    )).filter(function (elemento) {
      return elemento.matches(tarjetas) || !elemento.closest(contenedoresTarjetas);
    });
    var movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!elementos.length || movimientoReducido || typeof window.IntersectionObserver !== 'function') { return; }

    elementos.forEach(function (elemento) {
      elemento.classList.add('elemento-scroll-pendiente');
    });

    var observer = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) { return; }
        entrada.target.classList.add('elemento-scroll-visible');
        observer.unobserve(entrada.target);
      });
    }, { threshold: 0.15 });

    elementos.forEach(function (elemento) { observer.observe(elemento); });
  }

  function animarTarjetasDeCarrusel(contenedorSelector, tarjetasSelector) {
    var contenedor = document.querySelector(contenedorSelector);
    var tarjetas = contenedor ? Array.prototype.slice.call(contenedor.querySelectorAll(tarjetasSelector)) : [];
    var movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!contenedor || !tarjetas.length || movimientoReducido || typeof window.IntersectionObserver !== 'function') { return; }

    tarjetas.forEach(function (tarjeta) {
      tarjeta.classList.add('elemento-scroll-pendiente');
    });

    var observer = new IntersectionObserver(function (entradas) {
      if (entradas.some(function (entrada) { return entrada.isIntersecting; })) {
        tarjetas.forEach(function (tarjeta) {
          tarjeta.classList.add('elemento-scroll-visible');
        });
        observer.unobserve(contenedor);
      }
    }, { threshold: 0.15 });

    observer.observe(contenedor);
  }

  function animarCardsDetallesSalon() {
    var seccion = document.querySelector('.seccion-detalles-salon');
    var pista = seccion ? seccion.querySelector('.pista-cards-detalles-salon') : null;
    var escritorio = window.matchMedia('(min-width: 1280px)').matches;
    var movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!seccion || !pista || !escritorio || movimientoReducido || typeof window.IntersectionObserver !== 'function') { return; }

    pista.classList.add('cards-salon-apiladas');

    var observer = new IntersectionObserver(function (entradas) {
      if (entradas.some(function (entrada) {
        return entrada.isIntersecting && entrada.intersectionRatio >= 1;
      })) {
        pista.classList.add('cards-salon-reveladas');
        observer.disconnect();
      }
    }, { threshold: 1 });

    observer.observe(seccion);
  }

  document.querySelectorAll('.carrusel-imagenes-instalacion').forEach(iniciarInstalaciones);
  montarResponsive('.carrusel-galeria', iniciarGaleria, ['(max-width: 1279px)']);
  iniciarControlesScroll();
  iniciarModalSalon();
  animarIntroduccion();
  animarTitulosYDescripciones();
  animarTarjetasDeCarrusel('.carrusel-salon', '.card-salon');
  animarTarjetasDeCarrusel('.carrusel-detalles-salon', '.card-detalle-salon');
  animarTarjetasDeCarrusel('.carrusel-galeria', 'li');
  animarCardsDetallesSalon();
})();

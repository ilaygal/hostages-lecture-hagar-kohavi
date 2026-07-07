(function () {
  "use strict";

  const stage = document.getElementById("stage");
  const curEl = document.getElementById("cur");
  const totalEl = document.getElementById("total");
  const fill = document.getElementById("progress-fill");
  const prevBtn = document.getElementById("prev-btn");
  const nextBtn = document.getElementById("next-btn");
  const gridToggle = document.getElementById("grid-toggle");
  const gridOverlay = document.getElementById("grid-overlay");
  const gridClose = document.getElementById("grid-close");
  const gridContainer = document.getElementById("grid-container");

  let slides = [];
  let current = 0;

  function img(path) {
    return "images/" + path;
  }

  // Creates an empty placeholder; real content (and its image requests)
  // is deferred to fillSlideEl so we don't fetch all 70+ photos on load.
  function makeSlideShell(slide, i) {
    const el = document.createElement("div");
    el.className = "slide slide-" + slide.type;
    el.dataset.index = i;
    return el;
  }

  function fillSlideEl(el, slide) {
    if (el.dataset.filled) return;
    el.dataset.filled = "1";

    if (slide.type === "title") {
      el.style.backgroundImage = `url(${img(slide.bg)})`;
      el.innerHTML = `
        <div class="title-content">
          <h1>${slide.title}</h1>
          <div class="sub">${slide.subtitle}</div>
        </div>`;
    } else if (slide.type === "tagline") {
      el.style.backgroundImage = `url(${img(slide.bg)})`;
      el.innerHTML = `<div class="tagline-content"><p>${slide.text}</p></div>`;
    } else if (slide.type === "quote") {
      el.innerHTML = `
        <div class="quote-content">
          <p class="q">&#8220;${slide.text}&#8221;</p>
          <div class="author">${slide.author}</div>
          <div class="thanks">${slide.thanks}</div>
        </div>`;
    } else if (slide.type === "gallery") {
      const n = slide.images.length;
      const cols = Math.ceil(Math.sqrt(n));
      const wrap = document.createElement("div");
      wrap.className = "gallery-grid";
      wrap.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      slide.images.forEach((f) => {
        const im = document.createElement("img");
        im.src = img(f);
        im.alt = "";
        wrap.appendChild(im);
      });
      el.appendChild(wrap);
      if (slide.caption) {
        const cap = document.createElement("div");
        cap.className = "gallery-caption";
        cap.textContent = slide.caption;
        el.appendChild(cap);
      }
    } else {
      // plain image slide
      const bgLayer = document.createElement("div");
      bgLayer.className = "slide-image";
      bgLayer.style.backgroundImage = `url(${img(slide.bg)})`;
      bgLayer.style.position = "absolute";
      bgLayer.style.inset = "0";
      el.appendChild(bgLayer);
      if (slide.caption) {
        const cap = document.createElement("div");
        cap.className = "slide-caption";
        cap.innerHTML = `<span class="mark">${slide.caption}</span>`;
        el.appendChild(cap);
      }
    }
  }

  function ensureFilled(i) {
    const el = stage.children[i];
    if (el) fillSlideEl(el, slides[i]);
  }

  function render() {
    stage.innerHTML = "";
    slides.forEach((s, i) => {
      const el = makeSlideShell(s, i);
      stage.appendChild(el);
    });
    ensureFilled(current);
    ensureFilled(current + 1);
    ensureFilled(current - 1);
    stage.children[current].classList.add("active");
    updateChrome();
  }

  function updateChrome() {
    curEl.textContent = current + 1;
    totalEl.textContent = slides.length;
    fill.style.width = ((current + 1) / slides.length) * 100 + "%";
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current === slides.length - 1;
  }

  function goTo(i) {
    if (i < 0 || i >= slides.length) return;
    const prevActive = stage.querySelector(".slide.active");
    if (prevActive) prevActive.classList.remove("active");
    current = i;
    ensureFilled(current);
    ensureFilled(current + 1);
    ensureFilled(current - 1);
    const el = stage.children[current];
    if (el) el.classList.add("active");
    updateChrome();
  }

  function next() {
    goTo(current + 1);
  }
  function prev() {
    goTo(current - 1);
  }

  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);

  // Keyboard: RTL reading direction -> ArrowLeft advances, ArrowRight goes back
  window.addEventListener("keydown", (e) => {
    if (!gridOverlay.classList.contains("hidden")) {
      if (e.key === "Escape") closeGrid();
      return;
    }
    if (e.key === "ArrowLeft" || e.key === " ") next();
    else if (e.key === "ArrowRight") prev();
    else if (e.key.toLowerCase() === "g") openGrid();
    else if (e.key.toLowerCase() === "f") toggleFullscreen();
  });

  // Touch swipe
  let touchStartX = null;
  stage.addEventListener("touchstart", (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 50) {
      if (dx < 0) next(); // swipe left -> next (RTL)
      else prev();
    }
    touchStartX = null;
  });

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen();
    }
  }

  function openGrid() {
    buildGrid();
    gridOverlay.classList.remove("hidden");
  }
  function closeGrid() {
    gridOverlay.classList.add("hidden");
  }
  gridToggle.addEventListener("click", openGrid);
  gridClose.addEventListener("click", closeGrid);
  gridOverlay.addEventListener("click", (e) => {
    if (e.target === gridOverlay) closeGrid();
  });

  function buildGrid() {
    gridContainer.innerHTML = "";
    slides.forEach((s, i) => {
      const item = document.createElement("div");
      item.className = "grid-item";
      let thumb = null;
      if (s.bg) thumb = s.bg;
      else if (s.images && s.images.length) thumb = s.images[0];

      if (thumb) {
        const im = document.createElement("img");
        im.src = img(thumb);
        im.loading = "lazy";
        item.appendChild(im);
      } else {
        item.classList.add("text-tile");
        item.textContent = s.text || s.thanks || "";
      }
      const num = document.createElement("span");
      num.className = "num";
      num.textContent = i + 1;
      item.appendChild(num);
      item.addEventListener("click", () => {
        goTo(i);
        closeGrid();
      });
      gridContainer.appendChild(item);
    });
  }

  fetch("slides.json")
    .then((r) => r.json())
    .then((data) => {
      slides = data;
      render();
    });
})();

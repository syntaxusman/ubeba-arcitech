// Homepage motion: hero parallax, story sequence, map. Loaded only on the homepage,
// only without reduced motion. Animates transform and opacity only.
const load = (src) => new Promise((ok, fail) => {
  const s = document.createElement("script");
  s.src = src; s.onload = ok; s.onerror = () => fail(new Error(`Could not load ${src}`));
  document.head.append(s);
});

export async function start() {
  await load("/assets/vendor/gsap.min.js");
  await load("/assets/vendor/ScrollTrigger.min.js");
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  // Phones: the address bar showing or hiding must not re-measure the pinned story mid-scroll.
  ScrollTrigger.config({ ignoreMobileResize: true });

  // Light smooth scrolling on desktop pointers only. Phones keep native scroll.
  const desktop = matchMedia("(min-width: 60rem) and (pointer: fine)").matches;
  if (desktop) {
    try {
      await load("/assets/vendor/lenis.min.js");
      const lenis = new window.Lenis({ autoRaf: false, lerp: 0.14, anchors: true });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      window.ubebaScroll = { stop: () => lenis.stop(), start: () => lenis.start() };
      if (document.documentElement.classList.contains("is-locked")) lenis.stop();
    } catch (e) { console.warn(e); }
  }

  hero(gsap);
  story(gsap, ScrollTrigger);
  map(gsap);
  addEventListener("load", () => ScrollTrigger.refresh());
}

function hero(gsap) {
  // Three speeds, never more than 60px.
  document.querySelectorAll(".hero [data-depth]").forEach((el) => {
    gsap.to(el, {
      y: -60 * Number(el.dataset.depth), ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
    });
  });
}

function story(gsap, ScrollTrigger) {
  const story = document.querySelector(".story");
  const scenes = [...story.querySelectorAll(".scene")];
  const steps = [...story.querySelectorAll(".story-steps li")];
  story.classList.add("is-motion");
  gsap.set(scenes.slice(1), { autoAlpha: 0 });
  const q = (s) => story.querySelector(s);
  const setStep = (i) => steps.forEach((li, k) => (k === i ? li.setAttribute("aria-current", "step") : li.removeAttribute("aria-current")));
  setStep(0);

  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: story, start: "top top", end: "bottom bottom", scrub: 0.5,
      onUpdate: (st) => setStep(st.progress < 0.35 ? 0 : st.progress < 0.7 ? 1 : 2),
    },
  });
  // Inline the plant so each part can grow on its own.
  const plant = q(".farm-plant");
  const sym = document.getElementById("plant");
  if (plant && sym) {
    // the copied parts use the symbol's own coordinates, so take its viewBox too
    plant.setAttribute("viewBox", sym.getAttribute("viewBox"));
    plant.replaceChildren(...[...sym.childNodes].map((n) => n.cloneNode(true)));
  }
  const leaves = [...story.querySelectorAll(".farm-plant .g-leaf")];

  // 1. farm: the vine climbs and leafs out, the stem reaches down, the ube swells underground
  tl.fromTo(q(".g-vine"), { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.45 }, 0)
    .fromTo(leaves, { scale: 0, opacity: 0, transformOrigin: "50% 100%" }, { scale: 1, opacity: 1, duration: 0.25, stagger: 0.07 }, 0.08)
    .fromTo(q(".farm-label-up"), { opacity: 0, x: -12 }, { opacity: 1, x: 0, duration: 0.15 }, 0.25)
    .fromTo(q(".g-stem"), { scaleY: 0, transformOrigin: "50% 0%" }, { scaleY: 1, duration: 0.2 }, 0.55)
    .fromTo(q(".g-tuber"), { scale: 0.25, opacity: 0, transformOrigin: "50% 0%" }, { scale: 1, opacity: 1, duration: 0.4 }, 0.72)
    .fromTo(q(".farm-label-down"), { opacity: 0, x: -12 }, { opacity: 1, x: 0, duration: 0.15 }, 0.9)
  // 2. powder. One scene fully leaves before the next arrives, so text never overlaps.
    .to(scenes[0], { autoAlpha: 0, y: -30, duration: 0.25 }, 1.3)
    .fromTo(scenes[1], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 1.6)
    .fromTo(q(".proc-step:nth-child(1)"), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.2 }, 1.7)
    .fromTo(q(".proc-step:nth-child(2)"), { opacity: 0 }, { opacity: 1, duration: 0.15 }, 1.95)
    .fromTo(q(".p-s1"), { x: -70, rotate: -25 }, { x: 0, rotate: 0, duration: 0.25 }, 1.95)
    .fromTo(q(".p-s2"), { x: -90, rotate: -35 }, { x: 0, rotate: 0, duration: 0.25 }, 2.05)
    .fromTo(q(".proc-step:nth-child(3)"), { opacity: 0 }, { opacity: 1, duration: 0.15 }, 2.3)
    .fromTo(q(".p-powder"), { scaleY: 0.1, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.3 }, 2.3)
  // 3. kitchen
    .to(scenes[1], { autoAlpha: 0, y: -30, duration: 0.25 }, 2.85)
    .fromTo(scenes[2], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 3.15)
    .fromTo(q(".k-photo"), { scale: 0.9 }, { scale: 1, duration: 0.35 }, 3.15)
    .fromTo(q(".k-spoon"), { x: 80, y: -70, rotate: 0 }, { x: 0, y: 0, rotate: -24, duration: 0.35 }, 3.3)
    .to(q(".k-spoon"), { rotate: -48, duration: 0.25 }, 3.7)
    .to({}, { duration: 0.3 });
}

function map(gsap) {
  // Inline the map so each island can move on its own.
  const svg = document.querySelector(".map-ph");
  const sym = document.getElementById("map-ph");
  if (!svg || !sym) return;
  svg.replaceChildren(...[...sym.childNodes].map((n) => n.cloneNode(true)));
  const isles = svg.querySelectorAll(".isle");
  const pins = document.querySelectorAll(".pin");
  const tl = gsap.timeline({ scrollTrigger: { trigger: ".map", start: "top 90%", once: true } });
  tl.from(isles, { y: (i) => 18 + (i % 3) * 10, opacity: 0, duration: 0.6, stagger: 0.03, ease: "power3.out" })
    .from(pins, { y: -70, opacity: 0, duration: 0.6, stagger: 0.18, ease: "bounce.out" }, "-=0.3");
  gsap.to(".map-art", { y: -24, ease: "none", scrollTrigger: { trigger: ".map", start: "top bottom", end: "bottom top", scrub: true } });
}

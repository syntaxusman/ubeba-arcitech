// Homepage motion: hero parallax, story sequence, map. Loaded only on the homepage,
// only without reduced motion. Animates transform and opacity only.
const load = (src) => new Promise((ok, fail) => {
  const s = document.createElement("script");
  s.src = src; s.onload = ok; s.onerror = () => fail(new Error(`Could not load ${src}`));
  document.head.append(s);
});

export async function start() {
  await load("assets/vendor/gsap.min.js");
  await load("assets/vendor/ScrollTrigger.min.js");
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  // Phones: the address bar showing or hiding must not re-measure the pinned story mid-scroll.
  ScrollTrigger.config({ ignoreMobileResize: true });

  // Light smooth scrolling on desktop pointers only. Phones keep native scroll.
  const desktop = matchMedia("(min-width: 60rem) and (pointer: fine)").matches;
  if (desktop) {
    try {
      await load("assets/vendor/lenis.min.js");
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
      onUpdate: (st) => setStep(st.progress < 0.32 ? 0 : st.progress < 0.68 ? 1 : 2),
    },
  });
  // 1. farm: the ube settles under the soil, the vine sways
  tl.fromTo(q(".farm-ube"), { y: 40 }, { y: -6, duration: 1 }, 0)
    .fromTo(q(".farm-vine"), { rotate: -3 }, { rotate: 2, duration: 1, transformOrigin: "50% 100%" }, 0)
  // 2. cut to powder. One scene fully leaves before the next arrives, so text never overlaps.
    .to(scenes[0], { autoAlpha: 0, y: -30, duration: 0.25 }, 1)
    .fromTo(scenes[1], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 1.3)
    .fromTo(q(".p-fresh"), { x: -60, rotate: -20 }, { x: 0, rotate: 0, duration: 0.4 }, 1.3)
    .fromTo(q(".p-mid"), { x: -40, y: -20, rotate: -10 }, { x: 0, y: 0, rotate: 12, duration: 0.4 }, 1.45)
    .fromTo(q(".p-powder"), { scaleY: 0.1 }, { scaleY: 1, duration: 0.5, transformOrigin: "50% 100%" }, 1.6)
  // 3. into the cup
    .to(scenes[1], { autoAlpha: 0, y: -30, duration: 0.25 }, 2.4)
    .fromTo(scenes[2], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 2.7)
    .fromTo(q(".k-mug"), { y: 30 }, { y: 0, duration: 0.35 }, 2.7)
    .fromTo(q(".k-spoon"), { y: -100, x: -50, rotate: 30 }, { y: 0, x: 0, rotate: 0, duration: 0.45 }, 2.8)
    .to(q(".k-spoon"), { rotate: -28, duration: 0.25 }, 3.25)
    .to({}, { duration: 0.35 });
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

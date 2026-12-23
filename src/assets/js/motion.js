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
      trigger: story, start: "top top", end: "+=260%", pin: true, scrub: 0.5, anticipatePin: 1,
      onUpdate: (st) => setStep(st.progress < 0.36 ? 0 : st.progress < 0.72 ? 1 : 2),
    },
  });
  // 1. farm: the ube settles under the soil, the vine sways
  tl.fromTo(q(".farm-ube"), { y: 40 }, { y: -6, duration: 1 }, 0)
    .fromTo(q(".farm-vine"), { rotate: -3 }, { rotate: 2, duration: 1, transformOrigin: "50% 100%" }, 0)
  // 2. cut to powder
    .to(scenes[0], { autoAlpha: 0, y: -40, duration: 0.35 }, 1)
    .fromTo(scenes[1], { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 1.1)
    .fromTo(q(".p-fresh"), { x: -80, rotate: -25, opacity: 0 }, { x: 0, rotate: 0, opacity: 1, duration: 0.4 }, 1.25)
    .fromTo(q(".p-dried-a"), { scale: 1.25, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3 }, 1.55)
    .fromTo(q(".p-dried-b"), { scale: 1.25, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3 }, 1.7)
    .fromTo(q(".p-crumbs"), { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 }, 1.85)
    .fromTo(q(".p-powder"), { scaleY: 0.08, opacity: 0.2 }, { scaleY: 1, opacity: 1, duration: 0.45, transformOrigin: "50% 100%" }, 1.95)
  // 3. into the cup
    .to(scenes[1], { autoAlpha: 0, y: -40, duration: 0.35 }, 2.55)
    .fromTo(scenes[2], { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 2.65)
    .fromTo(q(".k-spoon"), { y: -120, x: -60, rotate: 30 }, { y: 0, x: 0, rotate: 0, duration: 0.45 }, 2.75)
    .to(q(".k-spoon"), { rotate: -28, duration: 0.25 }, 3.2)
    .fromTo(q(".k-mug"), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35 }, 2.7)
    .to({}, { duration: 0.3 });
  addEventListener("resize", () => ScrollTrigger.refresh());
}

function map(gsap) {
  // Inline the map so each island can move on its own.
  const svg = document.querySelector(".map-ph");
  const sym = document.getElementById("map-ph");
  if (!svg || !sym) return;
  svg.replaceChildren(...[...sym.childNodes].map((n) => n.cloneNode(true)));
  const isles = svg.querySelectorAll(".isle");
  const pins = document.querySelectorAll(".pin");
  const tl = gsap.timeline({ scrollTrigger: { trigger: ".map", start: "top 70%", once: true } });
  tl.from(isles, { y: (i) => 24 + (i % 3) * 14, opacity: 0, duration: 0.8, stagger: 0.05, ease: "power3.out" })
    .from(pins, { y: -70, opacity: 0, duration: 0.6, stagger: 0.18, ease: "bounce.out" }, "-=0.3");
  gsap.to(".map-art", { y: -40, ease: "none", scrollTrigger: { trigger: ".map", start: "top bottom", end: "bottom top", scrub: true } });
}

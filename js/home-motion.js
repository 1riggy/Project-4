const motionQuery = window.matchMedia("(min-width: 761px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
const driftBlocks = document.querySelectorAll("[data-cursor-drift]");
const influenceRadius = 280;
const maximumDrift = 14;
let pointerFrame = 0;
let pointerPosition = null;

const resetDrift = () => {
  driftBlocks.forEach((block) => {
    block.style.transform = "";
  });
};

const updateDrift = () => {
  pointerFrame = 0;

  if (!pointerPosition) {
    return;
  }

  driftBlocks.forEach((block) => {
    if (block.matches(":hover, :focus-within")) {
      block.style.transform = "";
      return;
    }

    const bounds = block.getBoundingClientRect();
    const offsetX = bounds.left + bounds.width / 2 - pointerPosition.x;
    const offsetY = bounds.top + bounds.height / 2 - pointerPosition.y;
    const distance = Math.hypot(offsetX, offsetY);

    if (distance === 0 || distance >= influenceRadius) {
      block.style.transform = "";
      return;
    }

    const strength = Math.min(maximumDrift, (1 - distance / influenceRadius) * maximumDrift);
    const translateX = (offsetX / distance) * strength;
    const translateY = (offsetY / distance) * strength;

    block.style.transform = `translate3d(${translateX}px, ${translateY}px, 0)`;
  });
};

const scheduleDriftUpdate = () => {
  if (!pointerFrame && pointerPosition) {
    pointerFrame = window.requestAnimationFrame(updateDrift);
  }
};

const handlePointerMove = (event) => {
  if (event.pointerType !== "mouse" && event.pointerType !== "pen") {
    return;
  }

  pointerPosition = { x: event.clientX, y: event.clientY };
  scheduleDriftUpdate();
};

const handlePointerLeave = () => {
  pointerPosition = null;
  resetDrift();
};

const handlePointerOut = (event) => {
  if (!event.relatedTarget) {
    handlePointerLeave();
  }
};

const enableDrift = () => {
  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("scroll", scheduleDriftUpdate, { passive: true });
  document.documentElement.addEventListener("pointerout", handlePointerOut);
  document.documentElement.addEventListener("mouseleave", handlePointerLeave);
};

const disableDrift = () => {
  window.removeEventListener("pointermove", handlePointerMove);
  window.removeEventListener("scroll", scheduleDriftUpdate);
  document.documentElement.removeEventListener("pointerout", handlePointerOut);
  document.documentElement.removeEventListener("mouseleave", handlePointerLeave);
  pointerPosition = null;

  if (pointerFrame) {
    window.cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
  }

  resetDrift();
};

if (motionQuery.matches) {
  enableDrift();
}

motionQuery.addEventListener("change", (event) => {
  if (event.matches) {
    enableDrift();
  } else {
    disableDrift();
  }
});

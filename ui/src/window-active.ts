import { Accessor, createSignal } from "solid-js";
import { makeEventListener } from "@solid-primitives/event-listener";

// Whether the page is visible and its window has the focus, that is whether the
// user can be using it.
export function createWindowActive(): Accessor<boolean> {
  const isActive = () => document.hasFocus() && !document.hidden;
  const [active, setActive] = createSignal(isActive());

  makeEventListener(window, "focus", () => setActive(isActive()));
  makeEventListener(window, "blur", () => setActive(false));
  makeEventListener(document, "visibilitychange", () => setActive(isActive()));

  return active;
}

import { Component } from "solid-js";

import { bannerButton } from "./SelectionBanner";

export const ListUpdatedBanner: Component<{ onReload: () => void }> = (props) => {
  return (
    <div
      role="status"
      class="fixed z-10 left-1/2 -translate-x-1/2 top-[calc(env(safe-area-inset-top)+1rem)] max-w-[calc(100vw-2rem)] px-4 py-2 rounded-3xl bg-[#333] text-white shadow-lg flex flex-wrap items-center justify-center gap-x-4 gap-y-2"
    >
      <span>This list was changed on another device.</span>
      {/* Keeping the focus in the editor lets it focus the same element again
          after the reload. */}
      <button type="button" class={bannerButton} onMouseDown={(ev) => ev.preventDefault()} onClick={props.onReload}>
        Reload
      </button>
    </div>
  );
};

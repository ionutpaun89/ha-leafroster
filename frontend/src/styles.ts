import { css } from "lit";
export const styles = css`
  :host {
    --bg: #fafbf8;
    --surface: #fff;
    --ink: #102d21;
    --muted: #52695d;
    --line: #dce7df;
    --accent: #217843;
    --on-accent: white;
    --mint: #ddf5e5;
    display: block;
    background: var(--bg);
    color: var(--ink);
    height: 100%;
    overflow: auto;
    font:
      16px/1.4 "Avenir Next",
      system-ui,
      sans-serif;
  }
  :host([dark]) {
    --bg: #101915;
    --surface: #1b2923;
    --ink: #fffaef;
    --muted: #bfd1c5;
    --line: #395144;
    --accent: #9df7ab;
    --on-accent: #102d21;
    --mint: #244934;
    color-scheme: dark;
  }
  * {
    box-sizing: border-box;
  }
  header {
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  header .row,
  main {
    max-width: 1180px;
    margin: auto;
    padding: 16px 4%;
  }
  main {
    padding-bottom: 110px;
  }
  .row,
  nav,
  b,
  button,
  .search,
  p {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .row {
    justify-content: space-between;
  }
  b {
    font-size: 23px;
    letter-spacing: -0.8px;
    margin-right: auto;
    gap: 5px;
  }
  b img {
    width: 32px;
  }
  button,
  input,
  textarea,
  select {
    color: inherit;
    font: inherit;
    border: 0;
    background: transparent;
    min-width: 0;
  }
  button {
    padding: 10px 14px;
    min-height: 44px;
    min-width: 44px;
    cursor: pointer;
    border-radius: 20px;
    justify-content: center;
    font-size: 15px;
    font-weight: 650;
    transition: background 0.16s;
  }
  button:hover,
  button[aria-pressed="true"] {
    background: var(--mint);
  }
  button:disabled {
    opacity: 0.55;
  }
  svg {
    width: 21px;
    height: 21px;
    flex: none;
  }
  button.primary {
    color: var(--on-accent);
    background: var(--accent);
    padding: 11px 20px;
    border-radius: 28px;
  }
  .primary:hover {
    filter: brightness(0.92);
  }
  h1 {
    font-size: clamp(28px, 4vw, 40px);
    letter-spacing: -1px;
    margin: 18px 0;
  }
  small {
    font-size: 0.76em;
    color: var(--muted);
  }
  .search,
  select,
  textarea,
  .chips button {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 16px;
    padding: 12px 16px;
  }
  .search {
    flex: 1;
    min-width: 0;
    color: var(--muted);
  }
  .search input {
    flex: 1;
    color: var(--ink);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 14px 2px 20px;
  }
  .chips button {
    flex: none;
    max-width: 100%;
    border-radius: 24px;
    padding: 7px 13px;
    gap: 8px;
    font-size: 14px;
    overflow-wrap: anywhere;
  }
  .chips .count {
    flex: none;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }
  @container (max-width: 640px) {
    .chips {
      flex-wrap: nowrap;
      overflow-x: auto;
      scrollbar-width: thin;
      padding-bottom: 12px;
      margin-bottom: 8px;
    }
  }
  .chips button[aria-pressed="true"] {
    background: var(--mint);
    border-color: transparent;
  }
  .grid,
  .rooms {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(224px, 100%), 1fr));
    gap: 20px;
  }
  .card,
  .room {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 21px;
    box-shadow: 0 4px 10px #132f2108;
    overflow: hidden;
    text-align: left;
    overflow-wrap: anywhere;
  }
  .card {
    padding: 0;
    display: block;
    align-self: start;
  }
  .photo {
    width: 100%;
    aspect-ratio: 1.13;
    background: var(--mint);
    display: grid;
    place-items: center;
    position: relative;
  }
  .photo img {
    position: absolute;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .photo svg {
    height: 36%;
    width: 36%;
    color: var(--accent);
  }
  .card:nth-child(3n + 2) .photo {
    background: #ffdfca;
    color: #774333;
  }
  .card:nth-child(3n) .photo {
    background: #ebe1fa;
    color: #604289;
  }
  .card:nth-child(3n + 2) svg,
  .card:nth-child(3n) svg {
    color: inherit;
  }
  .info {
    padding: 14px 16px;
  }
  strong {
    font-size: 18px;
  }
  p {
    font-size: 14px;
    font-weight: 500;
    gap: 6px;
    margin: 6px 0;
    color: var(--muted);
  }
  p svg {
    width: 17px;
  }
  [role="alert"] {
    color: var(--ink);
    padding: 14px;
    border: 2px solid #ee7859;
    border-radius: 16px;
  }
  .compact {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .compact .card {
    display: flex;
    padding: 8px;
    justify-content: start;
  }
  .compact .photo {
    width: 74px;
    border-radius: 14px;
    overflow: hidden;
    flex: none;
  }
  .rooms {
    grid-template-columns: repeat(auto-fill, minmax(min(305px, 100%), 1fr));
  }
  .room {
    padding: 22px;
    gap: 18px;
    justify-content: start;
  }
  .room div {
    flex: 1;
  }
  .empty {
    text-align: center;
    padding: 5vh 0;
  }
  .empty img {
    width: 180px;
  }
  .form {
    max-width: 650px;
    margin: auto;
  }
  .form label {
    display: block;
    margin: 18px 0;
    font-weight: 600;
  }
  textarea,
  select {
    display: block;
    width: 100%;
    margin-top: 5px;
    font-weight: 400;
  }
  textarea {
    min-height: 110px;
  }
  .batch fieldset {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--surface);
    margin: 0 0 15px;
    min-width: 0;
  }
  .batch select {
    width: auto;
    max-width: 100%;
    margin: 0;
  }
  .batch input:not([type="checkbox"]) {
    background: var(--bg);
    padding: 10px;
    border: 1px solid var(--line);
    border-radius: 10px;
  }
  .card[aria-pressed="true"] {
    outline: 3px solid var(--accent);
    outline-offset: -3px;
  }
  .card[aria-pressed="true"] .photo:after {
    content: "✓";
    position: absolute;
    top: 10px;
    right: 10px;
    padding: 4px 10px;
    background: var(--accent);
    color: var(--on-accent);
    border-radius: 50%;
  }
  .viewport {
    position: relative;
    container-type: inline-size;
    height: min(100dvh, var(--lr-visible-height, 100dvh));
    max-height: 100%;
  }
  .scroll {
    height: 100%;
    overflow: auto;
  }
  @container (max-width: 1080px) {
    .scroll {
      --nav-space: calc(
        68px +
          max(
            16px,
            var(--safe-area-inset-bottom, 0px),
            env(safe-area-inset-bottom, 0px)
          )
      );
      height: calc(100% - var(--nav-space));
    }
    nav {
      height: var(--nav-space);
      position: absolute;
      inset: auto 0 0;
      background: var(--surface);
      border-top: 1px solid var(--line);
      padding: 7px 4px calc(var(--nav-space) - 61px);
      z-index: 5;
      justify-content: space-evenly;
      gap: 0;
    }
    nav button {
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      padding: 6px;
      font-size: clamp(10px, 3cqw, 13px);
    }
    header .row {
      padding: 9px 3%;
      gap: 3px;
    }
    main {
      padding-top: 4px;
      padding-bottom: 24px;
    }
    .grid:not(.compact) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .photo {
      aspect-ratio: 1;
    }
    .info {
      padding: 10px;
    }
    strong {
      font-size: 16px;
    }
    .primary span {
      display: none;
    }
    button.primary {
      padding: 12px;
    }
  }
`;

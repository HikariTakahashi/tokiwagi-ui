import { connectSlider } from './slider-dom';

export function registerAstroSlider() {
  if (customElements.get('tkw-slider')) return;

  customElements.define('tkw-slider', class extends HTMLElement {
    private disconnect?: () => void;

    connectedCallback() {
      this.disconnect = connectSlider(this);
    }

    disconnectedCallback() {
      this.disconnect?.();
    }
  });
}

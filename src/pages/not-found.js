import { html } from '../core/html.js';
import { empty } from '../ui/components.js';

export const title = () => 'Not found';
export const render = () => html`<section class="container page">${empty('alert', 'This page wandered off', 'The link may be old, or the demo data was reset.', html`<a class="btn" href="#/">Back to home</a>`)}</section>`;

import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';
import { GeneralAiComponent } from './general-ai.component';

export const appShellEntryPoint = {
  async registerCustomElement(): Promise<void> {
    if (customElements.get('ln-generalai')) {
      return;
    }

    const app = await createApplication();
    const element = createCustomElement(GeneralAiComponent, { injector: app.injector });
    customElements.define('ln-generalai', element);
  },
};

import { Component } from '@angular/core';
import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';
import { SidebarHostComponent } from './sidebar-host.component';

@Component({
  selector: 'general-ai-content',
  imports: [SidebarHostComponent],
  template: `
    <h1>General AI</h1>
    <app-sidebar-host></app-sidebar-host>
  `,
})
class GeneralAiComponent {}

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

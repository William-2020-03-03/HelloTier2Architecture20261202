import { Component, provideZonelessChangeDetection } from '@angular/core';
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

const customElementName = 'ln-generalai';

export const appShellEntryPoint = {
  mountCustomElementVersion: 'version-1' as const,
  async mountCustomElementAsync(options: { version: 'version-1' }): Promise<{ customElementName: string }> {
    if (options.version !== 'version-1') {
      throw new Error(`Unsupported General AI mount version: ${options.version}`);
    }

    if (!customElements.get(customElementName)) {
      const app = await createApplication({
        providers: [provideZonelessChangeDetection()],
      });
      const element = createCustomElement(GeneralAiComponent, { injector: app.injector });
      customElements.define(customElementName, element);
    }

    return { customElementName };
  },
};

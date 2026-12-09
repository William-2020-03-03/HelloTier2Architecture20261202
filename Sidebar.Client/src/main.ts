import { HttpClient, provideHttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';
import { catchError, of } from 'rxjs';

@Component({
  selector: 'ai-sidebar-content',
  template: `
    <h2>AI Sidebar</h2>
    <p>{{ greeting() }}</p>
  `,
})
class SidebarComponent {
  protected readonly greeting = toSignal(
    inject(HttpClient).get('/f/sidebar/hello', { responseType: 'text' }).pipe(
      catchError(() => of('Could not load the greeting.')),
    ),
    { initialValue: 'Loading…' },
  );
}

const customElementName = 'ln-aisidebar';

export const sidebarEntryPoint = {
  async registerCustomElement(): Promise<void> {
    if (customElements.get(customElementName)) {
      return;
    }

    const app = await createApplication({ providers: [provideHttpClient()] });
    const element = createCustomElement(SidebarComponent, { injector: app.injector });
    customElements.define(customElementName, element);
  },
};

type SidebarMountResult =
  | { type: 'ok'; customElementName: string }
  | { type: 'error'; customElementName: string; error: unknown };

export async function mountZonelessCustomElementAsync(): Promise<SidebarMountResult> {
  try {
    await sidebarEntryPoint.registerCustomElement();
    return { type: 'ok', customElementName };
  } catch (error) {
    return { type: 'error', customElementName, error };
  }
}

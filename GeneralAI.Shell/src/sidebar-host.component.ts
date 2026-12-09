import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import type { OnInit } from '@angular/core';

interface SidebarRemote {
  mountZonelessCustomElementAsync(): Promise<
    { type: 'ok' } | { type: 'error'; error: unknown }
  >;
}

interface SidebarContainer {
  init(shareScope: Record<string, unknown>): void | Promise<void>;
  get(moduleName: string): Promise<() => SidebarRemote>;
}

interface LazyModuleRegistration {
  id: string;
  remoteEntry: string;
  exposedModule?: string | null;
}

type PageWindow = Window & { ln?: { lazyModules: LazyModuleRegistration[] } };
const federationShareScope: Record<string, unknown> = {};

@Component({
  selector: 'app-sidebar-host',
  template: `
    @if (sidebarReady()) {
      <ln-aisidebar></ln-aisidebar>
    }
  `,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SidebarHostComponent implements OnInit {
  protected readonly sidebarReady = signal(false);

  async ngOnInit(): Promise<void> {
    try {
      const sidebar = (window as PageWindow).ln?.lazyModules.find(module => module.id === 'lnaisidebar');
      if (!sidebar) {
        throw new Error('Sidebar is missing from window.ln.lazyModules.');
      }

      if (!sidebar.exposedModule) {
        throw new Error('Sidebar exposedModule is missing from window.ln.lazyModules.');
      }

      const container: SidebarContainer = await import(/* webpackIgnore: true */ sidebar.remoteEntry);
      await container.init(federationShareScope);
      const remote = (await container.get(sidebar.exposedModule))();
      const mountResult = await remote.mountZonelessCustomElementAsync();
      if (mountResult.type === 'error') {
        throw mountResult.error;
      }
      this.sidebarReady.set(true);
    } catch (error) {
      console.error('Unable to load AI Sidebar.', error);
    }
  }
}

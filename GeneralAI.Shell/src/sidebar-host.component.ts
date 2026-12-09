import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import type { OnInit } from '@angular/core';

interface SidebarRemote {
  sidebarEntryPoint: {
    registerCustomElement(): Promise<void>;
  };
}

type PageWindow = Window & { ln?: { lazyModules: { id: string; remoteEntry: string }[] } };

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

      const remote: SidebarRemote = await import(/* webpackIgnore: true */ sidebar.remoteEntry);
      await remote.sidebarEntryPoint.registerCustomElement();
      this.sidebarReady.set(true);
    } catch (error) {
      console.error('Unable to load AI Sidebar.', error);
    }
  }
}

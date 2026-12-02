import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import type { Routes } from '@angular/router';

interface LazyModuleRegistration {
  id: string;
  routePath: string | null;
  remoteEntry: string;
}

interface GeneralAiRemote {
  appShellEntryPoint: {
    registerCustomElement(): Promise<void>;
  };
}

@Component({
  selector: 'app-general-ai-host',
  template: '<ln-generalai></ln-generalai>',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
class GeneralAiHostComponent {}

export function createRoutes(): Routes {
  const appWindow = window as Window & { ln?: { lazyModules: LazyModuleRegistration[] } };
  const generalAi = appWindow.ln?.lazyModules.find((module) => module.id === 'lngeneralai');
  if (!generalAi?.routePath) {
    throw new Error('General AI route is missing from window.ln.lazyModules.');
  }

  return [{
    path: generalAi.routePath,
    pathMatch: 'full',
    loadComponent: async () => {
      const remote: GeneralAiRemote = await import(generalAi.remoteEntry);
      await remote.appShellEntryPoint.registerCustomElement();
      return GeneralAiHostComponent;
    },
  }];
}

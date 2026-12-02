import type { Routes } from '@angular/router';

interface LazyModuleRegistration {
  id: string;
  routePath: string | null;
  remoteEntry: string;
}

export function createRoutes(): Routes {
  const appWindow = window as Window & { ln?: { lazyModules: LazyModuleRegistration[] } };
  const generalAi = appWindow.ln?.lazyModules.find((module) => module.id === 'lngeneralai');
  if (!generalAi?.routePath) {
    throw new Error('General AI route is missing from window.ln.lazyModules.');
  }

  return [{
    path: generalAi.routePath,
    pathMatch: 'full',
    loadComponent: () => import('../../GeneralAI.Shell/src/general-ai.component')
      .then(({ GeneralAiComponent }) => GeneralAiComponent),
  }];
}

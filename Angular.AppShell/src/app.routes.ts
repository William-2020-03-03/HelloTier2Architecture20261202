import type { Routes } from '@angular/router';
import { GenericMicroFrontendHostComponent } from './generic-micro-frontend-host.component';

interface LazyModuleRegistration {
  id: string;
  routePath: string | null;
  remoteEntry: string;
  exposedModule?: string | null;
}

export function createRoutes(): Routes {
  const appWindow = window as Window & { ln?: { lazyModules: LazyModuleRegistration[] } };
  const generalAi = appWindow.ln?.lazyModules.find((module) => module.id === 'lngeneralai');
  if (!generalAi?.routePath) {
    throw new Error('General AI route is missing from window.ln.lazyModules.');
  }
  const { exposedModule } = generalAi;
  if (!exposedModule) {
    throw new Error('General AI exposedModule is missing from window.ln.lazyModules.');
  }

  return [{
    path: generalAi.routePath,
    pathMatch: 'full',
    component: GenericMicroFrontendHostComponent,
    data: { remoteModule: { remoteEntry: generalAi.remoteEntry, exposedModule } },
  }];
}

import { Component, DestroyRef, ElementRef, ErrorHandler, Injector, NgZone, Renderer2, inject } from '@angular/core';
import type { OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

interface RemoteModuleOptions {
  remoteEntry: string;
  exposedModule: string;
}

interface MountOptionsV1 {
  version: 'version-1';
  hostOptions: { ngZone: NgZone; router: Router; injector: Injector };
}

interface RemoteContainer {
  init(shareScope: Record<string, unknown>): void | Promise<void>;
  get(moduleName: string): Promise<() => {
    appShellEntryPoint: {
      mountCustomElementVersion: string;
      mountCustomElementAsync(options: MountOptionsV1): Promise<{ customElementName: string }>;
    };
  }>;
}

const federationShareScope: Record<string, unknown> = {};

@Component({
  selector: 'app-generic-micro-frontend-host',
  template: '',
})
export class GenericMicroFrontendHostComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly hostElement = inject(ElementRef<HTMLElement>);
  private readonly renderer = inject(Renderer2);
  private readonly destroyRef = inject(DestroyRef);
  private readonly errorHandler = inject(ErrorHandler);
  private readonly hostOptions = {
    ngZone: inject(NgZone),
    router: inject(Router),
    injector: inject(Injector),
  };

  async ngOnInit(): Promise<void> {
    try {
      const { remoteEntry, exposedModule } = this.route.snapshot.data['remoteModule'] as RemoteModuleOptions;
      const container: RemoteContainer = await import(remoteEntry);
      await container.init(federationShareScope);
      const { appShellEntryPoint } = (await container.get(exposedModule))();
      if (appShellEntryPoint.mountCustomElementVersion !== 'version-1') {
        throw new Error(`Unsupported mount version for ${exposedModule}: ${appShellEntryPoint.mountCustomElementVersion}`);
      }

      const { customElementName } = await appShellEntryPoint.mountCustomElementAsync({
        version: 'version-1',
        hostOptions: this.hostOptions,
      });
      if (!this.destroyRef.destroyed) {
        const element = this.renderer.createElement(customElementName);
        this.renderer.appendChild(this.hostElement.nativeElement, element);
      }
    } catch (error) {
      this.errorHandler.handleError(error);
    }
  }
}

import { Component } from '@angular/core';
import { SidebarHostComponent } from './sidebar-host.component';

@Component({
  selector: 'general-ai-content',
  imports: [SidebarHostComponent],
  template: `
    <h1>General AI</h1>
    <app-sidebar-host></app-sidebar-host>
  `,
})
export class GeneralAiComponent {}

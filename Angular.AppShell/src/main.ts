import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';
import { createRoutes } from './app.routes';

bootstrapApplication(AppComponent, {
  providers: [provideRouter(createRoutes())],
}).catch((error) => console.error(error));

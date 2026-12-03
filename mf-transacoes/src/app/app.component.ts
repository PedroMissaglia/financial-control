import { Component } from '@angular/core';

import { TransacoesListComponent } from './transacoes-list.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [TransacoesListComponent],
  template: `
    <main class="app">
      <mf-transacoes-list />
    </main>
  `,
  styles: `
    .app {
      max-width: 72rem;
      margin: 0 auto;
      padding: 1.5rem;
    }
  `,
})
export class AppComponent {}

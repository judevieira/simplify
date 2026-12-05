import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from './layout/sidebar';

/**
 * Estrutura de toda tela: menu lateral à esquerda, conteúdo à direita.
 * No celular, o menu fica escondido e abre pelo botão de hambúrguer.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Sidebar],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(document:keydown.escape)': 'menuOpen.set(false)' },
})
export class App {
  protected readonly menuOpen = signal(false);
}

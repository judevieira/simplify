import { Component, inject, output, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ChatStore } from '../chat/chat-store';
import { ConversationStore } from '../core/conversation-store';
import { Conversation } from '../core/history-api';
import { Session } from '../core/session';
import { DeleteAccountDialog } from './delete-account-dialog';
import { DeleteConversationDialog } from './delete-conversation-dialog';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, DeleteAccountDialog, DeleteConversationDialog],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  protected readonly session = inject(Session);
  protected readonly conversations = inject(ConversationStore);
  private readonly chat = inject(ChatStore);
  private readonly router = inject(Router);

  protected readonly profileMenuOpen = signal(false);
  protected readonly deleteDialogOpen = signal(false);
  protected readonly accountDeleted = signal(false);

  /** Avisa o App para fechar o menu (no celular). */
  readonly closeMenu = output<void>();

  /** Limpa o fio e volta para "/", mesmo se já estiver lá. */
  protected newConversation(): void {
    this.chat.reset();
    this.closeMenu.emit();
    void this.router.navigateByUrl('/');
  }

  protected toggleProfileMenu(): void {
    this.profileMenuOpen.update((open) => !open);
  }

  protected logout(): void {
    this.profileMenuOpen.set(false);
    this.session.logout();
    this.newConversation();
  }

  protected openDeleteDialog(): void {
    this.profileMenuOpen.set(false);
    this.deleteDialogOpen.set(true);
  }

  protected onAccountDeleted(): void {
    this.deleteDialogOpen.set(false);
    this.session.logout();
    this.accountDeleted.set(true);
    this.newConversation();
  }

  /** Conversa escolhida na lixeira, esperando a confirmação. */
  protected readonly conversationToDelete = signal<Conversation | null>(null);

  /** Se a conversa apagada estava aberta na tela, volta para uma conversa nova. */
  protected onConversationDeleted(conversationId: string): void {
    this.conversationToDelete.set(null);
    if (this.chat.conversationId() === conversationId) {
      this.newConversation();
    }
  }
}

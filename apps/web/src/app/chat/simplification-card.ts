import { Component, computed, input, output } from '@angular/core';
import { SimplificationReply } from './thread';

/**
 * Resultado da tradução nas quatro seções da RN-03 (RF-07): a Tradução Cidadã
 * Direta em destaque, o Resumo, Ações e Prazos e o Glossário (fechado).
 * Embaixo: aviso de IA (RF-10), métricas (RNF-04, RNF-07) e avaliação (RF-14).
 */
@Component({
  selector: 'app-simplification-card',
  templateUrl: './simplification-card.html',
  styleUrl: './simplification-card.css',
})
export class SimplificationCard {
  readonly reply = input.required<SimplificationReply>();
  readonly rate = output<boolean>();

  protected readonly result = computed(() => this.reply().result);
  protected readonly canRate = computed(() => this.reply().documentId !== null);

  /** "41 → 63": facilidade de leitura antes e depois, se as duas existirem. */
  protected readonly readability = computed(() => {
    const { originalReadability, simplifiedReadability } = this.reply().metrics;
    if (originalReadability === null || simplifiedReadability === null) {
      return null;
    }
    return `${Math.round(originalReadability)} → ${Math.round(simplifiedReadability)}`;
  });

  protected readonly characters = computed(() => {
    const { originalChars, simplifiedChars } = this.reply().metrics;
    return `${formatNumber(originalChars)} → ${formatNumber(simplifiedChars)}`;
  });
}

function formatNumber(value: number): string {
  return value.toLocaleString('pt-BR');
}

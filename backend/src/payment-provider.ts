/**
 * Contrato neutro para adaptadores de pagamento do DuckDols.
 *
 * Nenhum provedor está implementado ou ativo. Um adaptador concreto só pode
 * ser adicionado após o responsável adulto escolher o provedor e a equipe
 * seguir a documentação oficial de checkout e webhooks desse provedor.
 *
 * Não implemente uma verificação genérica de assinatura: cada provedor define
 * seu próprio formato, algoritmo, cabeçalhos e regras contra replay.
 */

export type PaymentCurrency = "BRL";

export interface CreateCheckoutInput {
  /** ID interno criado pelo backend; nunca fornecido pelo navegador. */
  orderId: string;
  /** Valor inteiro em centavos, calculado a partir do catálogo do servidor. */
  amountCents: number;
  currency: PaymentCurrency;
  /** Chave estável para impedir cobranças duplicadas. */
  idempotencyKey: string;
  /** URL HTTPS pública do backend para webhooks, sem segredos na URL. */
  webhookUrl: string;
  /** URLs HTTPS para retorno visual; retorno não confirma pagamento. */
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutSession {
  providerCheckoutId: string;
  checkoutUrl: string;
  expiresAt?: string;
}

export interface VerifiedPaymentEvent {
  providerEventId: string;
  providerPaymentId: string;
  orderId: string;
  amountCents: number;
  currency: PaymentCurrency;
  status: "paid" | "failed" | "cancelled" | "refunded" | "chargeback";
}

/**
 * O adaptador deve verificar a assinatura do corpo bruto usando as regras
 * oficiais do provedor e rejeitar eventos inválidos ou fora da janela válida.
 */
export interface PaymentProviderAdapter {
  readonly providerName: string;

  createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession>;

  verifyWebhook(input: {
    rawBody: Buffer;
    headers: Record<string, string | string[] | undefined>;
  }): Promise<VerifiedPaymentEvent>;
}

/** Falha fechada: não existe provedor ativo neste repositório. */
export function getConfiguredPaymentMode(
  env: NodeJS.ProcessEnv = process.env,
): "disabled" {
  // Até a implementação e revisão de um adaptador real, nunca habilitar produção.
  if (env.PAYMENTS_MODE !== "disabled") {
    throw new Error(
      "Pagamentos reais permanecem bloqueados: nenhum provedor foi configurado e revisado.",
    );
  }
  return "disabled";
}

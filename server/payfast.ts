import crypto from 'crypto';

export interface PayFastConfig {
  merchantId: string;
  merchantKey: string;
  passphrase: string;
  sandbox: boolean;
}

export interface PayFastPaymentData {
  merchant_id: string;
  merchant_key: string;
  return_url: string;
  cancel_url: string;
  notify_url: string;
  name_first: string;
  name_last?: string;
  email_address: string;
  m_payment_id: string;
  amount: string;
  item_name: string;
  item_description?: string;
}

export class PayFastService {
  private config: PayFastConfig;

  constructor(config: PayFastConfig) {
    this.config = config;
  }

  /**
   * Get merchant ID
   */
  getMerchantId(): string {
    return this.config.merchantId;
  }

  /**
   * Get merchant key
   */
  getMerchantKey(): string {
    return this.config.merchantKey;
  }

  /**
   * Check if sandbox mode
   */
  isSandbox(): boolean {
    return this.config.sandbox;
  }

  /**
   * Generate PayFast signature for data validation
   */
  generateSignature(data: Record<string, any>, passphrase?: string): string {
    // Create parameter string
    let pfOutput = '';
    for (const key in data) {
      if (data.hasOwnProperty(key) && key !== 'signature') {
        if (data[key] !== '' && data[key] !== null && data[key] !== undefined) {
          pfOutput += `${key}=${encodeURIComponent(data[key].toString().trim()).replace(/%20/g, '+')}&`;
        }
      }
    }

    // Remove last ampersand
    let getString = pfOutput.slice(0, -1);
    
    // Add passphrase if provided
    const passphraseToUse = passphrase || this.config.passphrase;
    if (passphraseToUse) {
      getString += `&passphrase=${encodeURIComponent(passphraseToUse.trim()).replace(/%20/g, '+')}`;
    }

    return crypto.createHash('md5').update(getString).digest('hex');
  }

  /**
   * Prepare payment data for PayFast
   */
  preparePaymentData(paymentData: PayFastPaymentData): PayFastPaymentData & { signature: string } {
    const data = {
      ...paymentData,
      merchant_id: this.config.merchantId,
      merchant_key: this.config.merchantKey,
    };

    const signature = this.generateSignature(data);

    return {
      ...data,
      signature,
    };
  }

  /**
   * Validate PayFast ITN (Instant Transaction Notification) data
   */
  validateSignature(data: Record<string, any>, receivedSignature: string): boolean {
    const calculatedSignature = this.generateSignature(data);
    return calculatedSignature === receivedSignature;
  }

  /**
   * Get PayFast payment URL
   */
  getPaymentUrl(): string {
    return this.config.sandbox 
      ? 'https://sandbox.payfast.co.za/eng/process'
      : 'https://www.payfast.co.za/eng/process';
  }

  /**
   * Generate merchant payment ID
   */
  generateMerchantPaymentId(auctionId: string, userId: string): string {
    const timestamp = Date.now();
    return `auction-${auctionId}-${userId}-${timestamp}`;
  }
}

// Default configuration from environment variables
export function createPayFastService(): PayFastService {
  const isProduction = process.env.NODE_ENV === 'production';
  
  // In production, require all PayFast credentials
  if (isProduction) {
    if (!process.env.PAYFAST_MERCHANT_ID || !process.env.PAYFAST_MERCHANT_KEY || !process.env.PAYFAST_PASSPHRASE) {
      throw new Error(
        'PayFast credentials are required in production. ' +
        'Please set PAYFAST_MERCHANT_ID, PAYFAST_MERCHANT_KEY, and PAYFAST_PASSPHRASE environment variables.'
      );
    }
  }
  
  const config: PayFastConfig = {
    // Use sandbox defaults in development, require env vars in production
    merchantId: process.env.PAYFAST_MERCHANT_ID || '10000100', // Sandbox default
    merchantKey: process.env.PAYFAST_MERCHANT_KEY || '46f0cd694581a', // Sandbox default
    passphrase: process.env.PAYFAST_PASSPHRASE || 'jt7NOE43FZPn', // Sandbox default
    sandbox: !isProduction,
  };

  return new PayFastService(config);
}

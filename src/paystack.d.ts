declare module "@paystack/inline-js" {
  type TransactionResult = {
    id: number;
    reference: string;
    message: string;
  };

  type TransactionOptions = {
    key: string;
    email: string;
    amount: number;
    onSuccess?: (transaction: TransactionResult) => void | Promise<void>;
    onCancel?: () => void;
    onError?: (error: { message: string }) => void;
  };

  export default class PaystackPop {
    newTransaction(options: TransactionOptions): unknown;
  }
}
